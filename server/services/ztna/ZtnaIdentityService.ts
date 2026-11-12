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

  public syncUserFromIdp(tenantId: string, userData: {
    userId: string;
    email: string;
    idpProvider: 'ENTRA_ID' | 'OKTA' | 'GOOGLE_WORKSPACE';
    externalSubjectId: string;
    mfaEnrolled: boolean;
    assignedRoles: string[];
    groups: string[];
    isPrivileged?: boolean;
  }): ZtnaIdentityLink {
    const existing = ztnaRepository.getIdentityLinkByUserId(tenantId, userData.userId);
    const link = ztnaRepository.upsertIdentityLink(tenantId, {
      ...existing,
      ...userData,
      userEmail: userData.email,
      accountStatus: existing?.accountStatus || 'ACTIVE',
      lastAuthenticationAt: new Date().toISOString(),
    });

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'IDENTITY_SYNCED_FROM_IDP',
      entityType: 'ZTNA_IDENTITY',
      entityId: link.id,
      actor: 'system:idp_sync',
      details: {
        userId: userData.userId,
        idpProvider: userData.idpProvider,
        mfaEnrolled: userData.mfaEnrolled,
      },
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

  public suspendOrDeprovisionUser(tenantId: string, userId: string, action: 'SUSPEND' | 'DEPROVISION', actorEmail: string): {
    identity: ZtnaIdentityLink;
    revokedSessionCount: number;
  } {
    const identity = ztnaRepository.getIdentityLinkByUserId(tenantId, userId);
    if (!identity) {
      throw new Error(`User ${userId} not found in tenant ${tenantId}`);
    }

    const updatedStatus = action === 'SUSPEND' ? 'SUSPENDED' : 'TERMINATED';
    const updated = ztnaRepository.upsertIdentityLink(tenantId, {
      ...identity,
      accountStatus: updatedStatus,
    });

    // Immediately locate and terminate all active sessions for this user
    const activeSessions = ztnaRepository.getSessions(tenantId, { userId, state: 'ACTIVE' });
    let count = 0;
    for (const session of activeSessions) {
      ztnaRepository.updateSessionState(
        tenantId,
        session.id,
        'REVOKED',
        'ENFORCEMENT_INITIATED',
        `User ${action.toLowerCase()}ed by ${actorEmail}`
      );
      count++;
    }

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: `USER_${action}ED_ZTNA_REVOCATION`,
      entityType: 'ZTNA_USER_LIFECYCLE',
      entityId: userId,
      actor: actorEmail,
      details: {
        userId,
        action,
        revokedSessionCount: count,
      },
    });

    return {
      identity: updated,
      revokedSessionCount: count,
    };
  }
}

export const ztnaIdentityService = ZtnaIdentityService.getInstance();
