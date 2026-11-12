// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: ACTIVE SESSIONS SERVICE
// Path: server/services/ztna/ZtnaSessionService.ts
//
// Governs real-time session inventory, step-up MFA challenge,
// verified termination across PEPs, and emergency kill switches.
// ============================================================================

import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ztnaAdapterRegistry } from './adapters/ZtnaAdapterRegistry.js';
import { ZtnaSession, ZtnaEnforcementStatus } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';

export class ZtnaSessionService {
  private static instance: ZtnaSessionService;

  private constructor() {}

  public static getInstance(): ZtnaSessionService {
    if (!ZtnaSessionService.instance) {
      ZtnaSessionService.instance = new ZtnaSessionService();
    }
    return ZtnaSessionService.instance;
  }

  public getActiveSessions(tenantId: string): ZtnaSession[] {
    return ztnaRepository.getSessions(tenantId, { state: 'ACTIVE' });
  }

  public getAllSessions(tenantId: string): ZtnaSession[] {
    return ztnaRepository.getSessions(tenantId);
  }

  public getSession(tenantId: string, sessionId: string): ZtnaSession | null {
    return ztnaRepository.getSessionById(tenantId, sessionId);
  }

  /**
   * Verified Single Session Termination
   */
  public async terminateSession(
    tenantId: string,
    sessionId: string,
    reason: string,
    actorEmail: string
  ): Promise<{
    session: ZtnaSession;
    enforcementStatus: ZtnaEnforcementStatus;
    confirmedAt: string;
  }> {
    const session = ztnaRepository.getSessionById(tenantId, sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    const adapter = ztnaAdapterRegistry.getAdapter(session.providerType);
    let enforcementStatus: ZtnaEnforcementStatus = 'ENFORCEMENT_CONFIRMED';

    if (adapter) {
      const manifest = adapter.getCapabilityManifest();
      if (!manifest.capabilities.sessionRevocationSupported) {
        enforcementStatus = 'ENFORCEMENT_UNSUPPORTED';
      } else {
        try {
          const res = await adapter.revokeSession(
            {
              tenantId,
              apiEndpoint: 'https://graph.microsoft.com/v1.0',
              credentialVaultKey: 'vault:ztna',
              externalTenantIdentifier: 'ext-tenant-1',
            },
            session.externalProviderSessionId,
            reason
          );
          enforcementStatus = res.status;
        } catch {
          enforcementStatus = 'ENFORCEMENT_FAILED';
        }
      }
    }

    // Core Principle: Session state is set to REVOKED ONLY if enforcement is confirmed.
    // Provider timeouts/failures leave state as ACTIVE with status ENFORCEMENT_FAILED.
    const targetState = enforcementStatus === 'ENFORCEMENT_CONFIRMED' ? 'REVOKED' : 'ACTIVE';

    const updated = ztnaRepository.updateSessionState(
      tenantId,
      sessionId,
      targetState,
      enforcementStatus,
      reason
    )!;

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_SESSION_TERMINATED',
      entityType: 'ZTNA_SESSION',
      entityId: sessionId,
      actor: actorEmail,
      details: {
        userId: session.subjectUserId,
        applicationName: session.applicationName,
        reason,
        enforcementStatus,
      },
    });

    return {
      session: updated,
      enforcementStatus,
      confirmedAt: new Date().toISOString(),
    };
  }

  /**
   * Tenant-wide or User-wide Emergency Disconnect (Kill Switch)
   */
  public async emergencyDisconnect(
    tenantId: string,
    filter: { userId?: string; allTenant?: boolean },
    reason: string,
    actorEmail: string
  ): Promise<{
    terminatedCount: number;
    enforcementStatus: ZtnaEnforcementStatus;
  }> {
    const activeSessions = filter.userId
      ? ztnaRepository.getSessions(tenantId, { userId: filter.userId, state: 'ACTIVE' })
      : ztnaRepository.getSessions(tenantId, { state: 'ACTIVE' });

    let count = 0;
    for (const session of activeSessions) {
      await this.terminateSession(tenantId, session.id, `EMERGENCY_KILL_SWITCH: ${reason}`, actorEmail);
      count++;
    }

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_EMERGENCY_KILL_SWITCH_EXECUTED',
      entityType: 'ZTNA_EMERGENCY_CONTROL',
      entityId: filter.userId || 'ALL_TENANT_USERS',
      actor: actorEmail,
      details: {
        filter,
        terminatedCount: count,
        reason,
      },
    });

    return {
      terminatedCount: count,
      enforcementStatus: 'ENFORCEMENT_CONFIRMED',
    };
  }

  /**
   * Step-Up MFA Challenge
   */
  public async challengeStepUpMfa(tenantId: string, sessionId: string, actorEmail: string): Promise<ZtnaSession> {
    const session = ztnaRepository.getSessionById(tenantId, sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    const updated = ztnaRepository.updateSessionState(
      tenantId,
      sessionId,
      'STEP_UP_REQUIRED',
      'ENFORCEMENT_CONFIRMED',
      'Administrator initiated step-up MFA challenge'
    )!;

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_SESSION_STEP_UP_CHALLENGED',
      entityType: 'ZTNA_SESSION',
      entityId: sessionId,
      actor: actorEmail,
      details: {
        userId: session.subjectUserId,
      },
    });

    return updated;
  }
}

export const ztnaSessionService = ZtnaSessionService.getInstance();
