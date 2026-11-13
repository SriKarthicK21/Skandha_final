// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: CONTINUOUS ACCESS EVALUATION (CAE) SERVICE
// Path: server/services/ztna/ZtnaContinuousAccessEvaluationService.ts
//
// Re-evaluates affected sessions when a verified security event arrives.
// Fixes ZTNA-004:
//  - honours the tenant's caeEnabled flag;
//  - an event must name a subject (session, user or device); events without a
//    subject never fan out to every session in the tenant;
//  - enforcement goes through ZtnaEnforcementService, so session state changes
//    only after provider confirmation (failures leave the session ACTIVE).
// SKANDA-side decision state (identity status, device quarantine) is updated
// deterministically so that subsequent PDP decisions deny.
// ============================================================================

import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ztnaSessionService, BulkEnforcementSummary } from './ZtnaSessionService.js';
import { ztnaFeatureFlagService } from './ZtnaFeatureFlagService.js';
import {
  ZtnaSecurityEvent,
  ZtnaEnforcementActionType,
  ZtnaEnforcementStatus,
  ZtnaSession,
} from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';

export interface CaeEvaluationOutcome {
  actionRequired: boolean;
  actionType?: ZtnaEnforcementActionType;
  enforcementStatus?: ZtnaEnforcementStatus;
  affectedSessionIds: string[];
  evaluatedAt: string;
  details?: Record<string, any>;
  enforcement?: BulkEnforcementSummary;
}

const EVENT_ACTIONS: Partial<Record<ZtnaSecurityEvent['eventType'], ZtnaEnforcementActionType>> = {
  USER_TERMINATED: 'TERMINATE_SESSION',
  USER_ACCOUNT_DISABLED: 'TERMINATE_SESSION',
  ADMIN_EMERGENCY_REVOCATION: 'TERMINATE_SESSION',
  JIT_GRANT_EXPIRED: 'REVOKE_SESSION',
  DEVICE_EDR_COMPROMISED: 'REVOKE_SESSION',
  DEVICE_NON_COMPLIANT: 'RESTRICT_SESSION',
  IMPOSSIBLE_TRAVEL_DETECTED: 'REQUIRE_REAUTHENTICATION',
  IDENTITY_RISK_ELEVATED: 'REQUIRE_REAUTHENTICATION',
  MFA_REVOKED: 'REQUIRE_REAUTHENTICATION',
};

export class ZtnaContinuousAccessEvaluationService {
  private static instance: ZtnaContinuousAccessEvaluationService;

  private constructor() {}

  public static getInstance(): ZtnaContinuousAccessEvaluationService {
    if (!ZtnaContinuousAccessEvaluationService.instance) {
      ZtnaContinuousAccessEvaluationService.instance = new ZtnaContinuousAccessEvaluationService();
    }
    return ZtnaContinuousAccessEvaluationService.instance;
  }

  private candidateSessions(tenantId: string, event: ZtnaSecurityEvent): ZtnaSession[] {
    const live = (s: ZtnaSession) => s.state !== 'REVOKED' && s.state !== 'TERMINATED' && s.state !== 'EXPIRED';
    if (event.sessionId) {
      const s = ztnaRepository.getSessionById(tenantId, event.sessionId);
      return s && live(s) ? [s] : [];
    }
    if (event.subjectUserId) return ztnaRepository.getSessions(tenantId, { userId: event.subjectUserId }).filter(live);
    if (event.deviceId) return ztnaRepository.getSessions(tenantId, { deviceId: event.deviceId }).filter(live);
    return [];
  }

  /** Deterministic SKANDA-side state changes so subsequent decisions deny. */
  private applyDecisionState(tenantId: string, event: ZtnaSecurityEvent): string[] {
    const changes: string[] = [];
    if ((event.eventType === 'USER_ACCOUNT_DISABLED' || event.eventType === 'USER_TERMINATED') && event.subjectUserId) {
      const identity = ztnaRepository.getIdentityLinkByUserId(tenantId, event.subjectUserId);
      if (identity) {
        ztnaRepository.upsertIdentityLink(tenantId, {
          ...identity,
          accountStatus: event.eventType === 'USER_TERMINATED' ? 'TERMINATED' : 'DISABLED',
        });
        changes.push(`identity:${identity.userId}:${event.eventType}`);
      }
    }
    if (event.eventType === 'DEVICE_EDR_COMPROMISED' && event.deviceId) {
      if (ztnaRepository.setDevicePostureStatus(tenantId, event.deviceId, 'QUARANTINED', `EDR compromise event ${event.eventId}`)) {
        changes.push(`device:${event.deviceId}:QUARANTINED`);
      }
    }
    if (event.eventType === 'DEVICE_NON_COMPLIANT' && event.deviceId) {
      if (ztnaRepository.setDevicePostureStatus(tenantId, event.deviceId, 'NON_COMPLIANT', `Non-compliance event ${event.eventId}`)) {
        changes.push(`device:${event.deviceId}:NON_COMPLIANT`);
      }
    }
    return changes;
  }

  public async evaluateSecurityEvent(tenantId: string, event: ZtnaSecurityEvent, opts?: { eventReceivedAt?: string }): Promise<CaeEvaluationOutcome> {
    const now = new Date().toISOString();
    if (!ztnaFeatureFlagService.isCaeEnabled(tenantId)) {
      return { actionRequired: false, affectedSessionIds: [], evaluatedAt: now, details: { note: 'CAE disabled for tenant (feature flag caeEnabled=false); event recorded only' } };
    }
    if (!event.sessionId && !event.subjectUserId && !event.deviceId) {
      return { actionRequired: false, affectedSessionIds: [], evaluatedAt: now, details: { note: 'Event names no subject (session, user or device); no tenant-wide fan-out is performed' } };
    }

    const stateChanges = this.applyDecisionState(tenantId, event);
    const actionType = EVENT_ACTIONS[event.eventType];
    if (!actionType) {
      return { actionRequired: false, affectedSessionIds: [], evaluatedAt: now, details: { note: `No CAE action defined for ${event.eventType}`, stateChanges } };
    }

    const sessions = this.candidateSessions(tenantId, event);
    if (sessions.length === 0) {
      return { actionRequired: false, actionType, affectedSessionIds: [], evaluatedAt: now, details: { note: 'No live sessions matched the event subject', stateChanges } };
    }

    const decidedAt = new Date().toISOString();
    const enforcement = await ztnaSessionService.enforceOnSessions(
      tenantId, sessions, actionType, `CAE: ${event.eventType} (${event.eventId})`, 'system:cae_engine',
      { eventReceivedAt: opts?.eventReceivedAt, decidedAt, correlationId: event.eventId }
    );

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_CAE_EVALUATED',
      entity: 'ZTNA_SECURITY_EVENT',
      entityId: event.eventId,
      actor: 'system:cae_engine',
      actorRole: 'SYSTEM_SERVICE',
      correlationId: event.eventId,
      result: enforcement.overallStatus === 'ENFORCEMENT_CONFIRMED' ? 'SUCCESS' : 'FAILURE',
      newState: { eventType: event.eventType, actionType, stateChanges, ...enforcement, results: undefined },
    });

    return {
      actionRequired: true,
      actionType,
      enforcementStatus: enforcement.overallStatus === 'NO_SESSIONS' ? undefined : enforcement.overallStatus,
      affectedSessionIds: sessions.map(s => s.id),
      evaluatedAt: now,
      details: { stateChanges },
      enforcement,
    };
  }
}

export const ztnaContinuousAccessEvaluationService = ZtnaContinuousAccessEvaluationService.getInstance();
