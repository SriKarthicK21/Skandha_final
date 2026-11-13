// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: IDENTITY INTELLIGENCE SERVICE
// Path: server/services/ztna/ZtnaIdentityService.ts
//
// Aligned with NIST SP 800-207 (Control Plane Identity Attributes)
// Handles IdP sync, risk signal evaluation, user lifecycle, and instant deprovision triggers.
// ============================================================================

import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ZtnaIdentityLink } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { outboxBrokerService } from '../OutboxBrokerService.js';
import crypto from 'crypto';
import { ZtnaError, ZtnaActor, sameActor } from './ZtnaErrors.js';
import { reqString, reqEnum, reqBool, stringArray } from './ZtnaValidation.js';
import { ztnaSessionService, BulkEnforcementSummary } from './ZtnaSessionService.js';

export interface IdentityRiskSignalInput {
  userId: string;
  signalType: 'IMPOSSIBLE_TRAVEL' | 'LEAKED_CREDENTIALS' | 'ANOMALOUS_TOKEN_USAGE' | 'SUSPICIOUS_IP_ACTIVITY';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  details: string;
  source: string;
}

export class ZtnaIdentityService {
  private static instance: ZtnaIdentityService;

  private constructor() {}

  public static getInstance(): ZtnaIdentityService {
    if (!ZtnaIdentityService.instance) {
      ZtnaIdentityService.instance = new ZtnaIdentityService();
    }
    return ZtnaIdentityService.instance;
  }

  public getIdentities(tenantId: string): ZtnaIdentityLink[] {
    return ztnaRepository.getIdentityLinks(tenantId);
  }

  public getIdentity(tenantId: string, userId: string): ZtnaIdentityLink | null {
    return ztnaRepository.getIdentityLinkByUserId(tenantId, userId);
  }

  /**
   * Records an identity received from an IdP sync. Through the admin API this is a
   * MANUAL_API submission and is labelled as such; it is not an IdP attestation.
   */
  public syncUserFromIdp(tenantId: string, body: any, actor: ZtnaActor, recordSource: 'IDP_SYNC' | 'MANUAL_API' = 'MANUAL_API'): ZtnaIdentityLink {
    const userId = reqString(body, 'userId', { max: 200 });
    const email = reqString(body, 'email', { max: 320 });
    if (!/^[^@\s]+@[^@\s]+$/.test(email)) throw new ZtnaError('VALIDATION_ERROR', "'email' is not a valid address");
    const idpProvider = reqEnum(body, 'idpProvider', ['ENTRA_ID', 'OKTA', 'GOOGLE_WORKSPACE', 'GENERIC_OIDC'] as const);
    const externalSubjectId = reqString(body, 'externalSubjectId', { max: 200 });
    const mfaEnrolled = reqBool(body, 'mfaEnrolled');
    const existing = ztnaRepository.getIdentityLinkByUserId(tenantId, userId);
    const now = new Date().toISOString();
    const link = ztnaRepository.upsertIdentityLink(tenantId, {
      id: existing?.id || `idp-link-${crypto.randomUUID()}`,
      tenantId,
      userId,
      userEmail: email,
      idpProvider,
      externalSubjectId,
      // Lifecycle status is never reset by a sync; a new identity starts ACTIVE.
      accountStatus: existing?.accountStatus || 'ACTIVE',
      mfaEnrolled,
      mfaMethods: stringArray(body, 'mfaMethods', 20),
      lastAuthenticationAt: existing?.lastAuthenticationAt ?? null,
      currentRiskScore: existing?.currentRiskScore ?? 0,
      identityRiskLevel: existing?.identityRiskLevel || 'LOW',
      identityRiskReasons: existing?.identityRiskReasons || [],
      assignedRoles: stringArray(body, 'assignedRoles'),
      groups: stringArray(body, 'groups'),
      isPrivileged: body?.isPrivileged === true,
      recordSource,
      updatedAt: now,
    });

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_IDENTITY_SYNCED',
      entity: 'ZTNA_IDENTITY',
      entityId: link.id,
      actor: actor.email,
      actorRole: 'ZTNA_POLICY_ADMIN',
      previousState: existing || undefined,
      newState: { userId, idpProvider, mfaEnrolled, recordSource },
    });
    return link;
  }

  public ingestRiskSignal(tenantId: string, input: IdentityRiskSignalInput): {
    updatedIdentity: ZtnaIdentityLink;
    requiresRevocation: boolean;
  } {
    const identity = ztnaRepository.getIdentityLinkByUserId(tenantId, input.userId);
    if (!identity) {
      throw new Error(`Identity record for user ${input.userId} not found in tenant ${tenantId}`);
    }

    const reasons = Array.from(new Set([...identity.identityRiskReasons, `${input.signalType}: ${input.details}`]));
    let newScore = identity.currentRiskScore;
    let newLevel: ZtnaIdentityLink['identityRiskLevel'] = identity.identityRiskLevel;

    if (input.severity === 'CRITICAL') {
      newScore = Math.max(newScore, 90);
      newLevel = 'CRITICAL';
    } else if (input.severity === 'HIGH') {
      newScore = Math.max(newScore, 75);
      newLevel = 'HIGH';
    } else if (input.severity === 'MEDIUM') {
      newScore = Math.max(newScore, 50);
      newLevel = 'MEDIUM';
    }

    const updated = ztnaRepository.upsertIdentityLink(tenantId, {
      ...identity,
      currentRiskScore: newScore,
      identityRiskLevel: newLevel,
      identityRiskReasons: reasons,
    });

    const requiresRevocation = newLevel === 'HIGH' || newLevel === 'CRITICAL';

    // Transactional outbox event
    outboxBrokerService.enqueueEvent({
      tenantId,
      eventType: 'ZTNA_IDENTITY_RISK_ELEVATED',
      aggregateType: 'ZTNA_IDENTITY',
      aggregateId: updated.id,
      payload: {
        userId: updated.userId,
        riskLevel: newLevel,
        riskScore: newScore,
        requiresRevocation,
        signal: input,
      },
    });

    return {
      updatedIdentity: updated,
      requiresRevocation,
    };
  }

  /**
   * Suspends or deprovisions a user in SKANDA (decision state) and requests
   * termination of their live sessions at the provider. Sessions are only marked
   * TERMINATED once the provider confirms (ZTNA-007).
   */
  public async suspendOrDeprovisionUser(tenantId: string, userId: string, action: 'SUSPEND' | 'DEPROVISION' | 'TERMINATE', actor: ZtnaActor): Promise<{
    identity: ZtnaIdentityLink;
    enforcement: BulkEnforcementSummary;
  }> {
    const identity = ztnaRepository.getIdentityLinkByUserId(tenantId, userId);
    if (!identity) throw new ZtnaError('NOT_FOUND', 'Identity not found');
    if (sameActor({ userId: identity.userId, email: identity.userEmail }, actor)) {
      throw new ZtnaError('SOD_VIOLATION', 'Administrators cannot change their own lifecycle state');
    }
    const updatedStatus: ZtnaIdentityLink['accountStatus'] = action === 'SUSPEND' ? 'SUSPENDED' : 'TERMINATED';
    const updated = ztnaRepository.upsertIdentityLink(tenantId, { ...identity, accountStatus: updatedStatus });
    const sessions = ztnaRepository.getSessions(tenantId, { userId });
    const enforcement = await ztnaSessionService.enforceOnSessions(tenantId, sessions, 'TERMINATE_SESSION', `User ${action} by ${actor.email}`, actor.email);

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: `ZTNA_USER_${action}`,
      entity: 'ZTNA_IDENTITY',
      entityId: userId,
      actor: actor.email,
      actorRole: 'ZTNA_POLICY_ADMIN',
      previousState: { accountStatus: identity.accountStatus },
      newState: { accountStatus: updatedStatus, ...enforcement, results: undefined },
      result: enforcement.overallStatus === 'ENFORCEMENT_CONFIRMED' || enforcement.overallStatus === 'NO_SESSIONS' ? 'SUCCESS' : 'FAILURE',
    });
    return { identity: updated, enforcement };
  }
}

export const ztnaIdentityService = ZtnaIdentityService.getInstance();
