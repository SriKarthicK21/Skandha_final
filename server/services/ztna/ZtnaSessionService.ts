// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: ACTIVE SESSIONS SERVICE
// Path: server/services/ztna/ZtnaSessionService.ts
//
// Session inventory and administrative session actions. Every action that
// changes access is routed through ZtnaEnforcementService, so a session is only
// marked REVOKED / TERMINATED / STEP_UP_REQUIRED after provider confirmation
// (ZTNA-007). Results report per-session enforcement status, never a blanket
// "confirmed".
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ztnaEnforcementService } from './ZtnaEnforcementService.js';
import { ZtnaSession, ZtnaEnforcementStatus, ZtnaEnforcementAction, ZtnaEnforcementActionType } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { ZtnaError, ZtnaActor } from './ZtnaErrors.js';

const ACTIONABLE_STATES = new Set<ZtnaSession['state']>(['ACTIVE', 'RESTRICTED', 'STEP_UP_REQUIRED', 'RE_EVALUATING', 'REVOCATION_PENDING']);

export interface BulkEnforcementSummary {
  targetedSessions: number;
  confirmed: number;
  requested: number;
  failed: number;
  unsupported: number;
  /** ENFORCEMENT_CONFIRMED only if at least one session was targeted and every one was confirmed. */
  overallStatus: ZtnaEnforcementStatus | 'NO_SESSIONS';
  results: Array<{ sessionId: string; status: ZtnaEnforcementStatus; actionId: string; error?: string }>;
}

export function summarizeEnforcement(actions: ZtnaEnforcementAction[]): BulkEnforcementSummary {
  const by = (s: ZtnaEnforcementStatus) => actions.filter(a => a.status === s).length;
  const summary: BulkEnforcementSummary = {
    targetedSessions: actions.length,
    confirmed: by('ENFORCEMENT_CONFIRMED'),
    requested: by('ENFORCEMENT_REQUESTED'),
    failed: by('ENFORCEMENT_FAILED'),
    unsupported: by('ENFORCEMENT_UNSUPPORTED'),
    overallStatus: 'NO_SESSIONS',
    results: actions.map(a => ({ sessionId: a.sessionId || '', status: a.status, actionId: a.actionId, error: a.errorMessage })),
  };
  if (actions.length > 0) {
    summary.overallStatus = summary.confirmed === actions.length ? 'ENFORCEMENT_CONFIRMED'
      : summary.failed > 0 ? 'ENFORCEMENT_FAILED'
      : summary.requested > 0 ? 'ENFORCEMENT_REQUESTED'
      : 'ENFORCEMENT_UNSUPPORTED';
  }
  return summary;
}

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

  private requireActionableSession(tenantId: string, sessionId: string): ZtnaSession {
    const session = ztnaRepository.getSessionById(tenantId, sessionId);
    if (!session) throw new ZtnaError('NOT_FOUND', 'Session not found');
    if (!ACTIONABLE_STATES.has(session.state)) {
      throw new ZtnaError('INVALID_STATE', `Session is ${session.state}; no further enforcement action is possible`);
    }
    return session;
  }

  private validateReason(reason: unknown): string {
    if (typeof reason !== 'string' || reason.trim().length < 5 || reason.length > 500) {
      throw new ZtnaError('VALIDATION_ERROR', 'A reason of 5–500 characters is mandatory for session actions');
    }
    return reason.trim();
  }

  /** Requests termination at the provider; the session becomes TERMINATED only on confirmation. */
  public async terminateSession(tenantId: string, sessionId: string, reason: unknown, actor: ZtnaActor): Promise<{ session: ZtnaSession; enforcement: ZtnaEnforcementAction }> {
    const why = this.validateReason(reason);
    const session = this.requireActionableSession(tenantId, sessionId);
    const enforcement = await ztnaEnforcementService.enforceOnSession(tenantId, session, {
      actionType: 'TERMINATE_SESSION', reason: why, initiatedBy: actor.email,
    });
    return { session: ztnaRepository.getSessionById(tenantId, sessionId)!, enforcement };
  }

  /** Requests re-authentication at the provider. No adapter contract exists yet → UNSUPPORTED, state unchanged. */
  public async challengeStepUpMfa(tenantId: string, sessionId: string, actor: ZtnaActor): Promise<{ session: ZtnaSession; enforcement: ZtnaEnforcementAction }> {
    const session = this.requireActionableSession(tenantId, sessionId);
    const enforcement = await ztnaEnforcementService.enforceOnSession(tenantId, session, {
      actionType: 'REQUIRE_REAUTHENTICATION', reason: 'Administrator-initiated step-up MFA challenge', initiatedBy: actor.email,
    });
    return { session: ztnaRepository.getSessionById(tenantId, sessionId)!, enforcement };
  }

  /** Bulk enforcement over a set of sessions; reports per-session outcome. */
  public async enforceOnSessions(tenantId: string, sessions: ZtnaSession[], actionType: ZtnaEnforcementActionType, reason: string, initiatedBy: string, extra?: { eventReceivedAt?: string; decidedAt?: string; correlationId?: string }): Promise<BulkEnforcementSummary> {
    const actions: ZtnaEnforcementAction[] = [];
    for (const session of sessions) {
      if (!ACTIONABLE_STATES.has(session.state)) continue;
      actions.push(await ztnaEnforcementService.enforceOnSession(tenantId, session, {
        actionType, reason, initiatedBy, eventReceivedAt: extra?.eventReceivedAt, decidedAt: extra?.decidedAt, correlationId: extra?.correlationId,
      }));
    }
    return summarizeEnforcement(actions);
  }

  /** User-wide or tenant-wide emergency disconnect. Explicit scope is mandatory. */
  public async emergencyDisconnect(tenantId: string, filter: { userId?: unknown; allTenant?: unknown }, reason: unknown, actor: ZtnaActor): Promise<BulkEnforcementSummary> {
    const why = this.validateReason(reason);
    const userId = typeof filter.userId === 'string' && filter.userId.trim() ? filter.userId.trim() : undefined;
    const allTenant = filter.allTenant === true;
    if (!userId && !allTenant) {
      throw new ZtnaError('VALIDATION_ERROR', 'Specify either userId or allTenant=true for an emergency disconnect');
    }
    if (userId && allTenant) {
      throw new ZtnaError('VALIDATION_ERROR', 'userId and allTenant are mutually exclusive');
    }
    const correlationId = `kill-${crypto.randomUUID()}`;
    const sessions = ztnaRepository.getSessions(tenantId, userId ? { userId } : undefined).filter(s => ACTIONABLE_STATES.has(s.state));
    const summary = await this.enforceOnSessions(tenantId, sessions, 'TERMINATE_SESSION', `EMERGENCY_DISCONNECT: ${why}`, actor.email, { correlationId });

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_EMERGENCY_DISCONNECT_REQUESTED',
      entity: 'ZTNA_EMERGENCY_CONTROL',
      entityId: userId || 'ALL_TENANT_SESSIONS',
      actor: actor.email,
      actorRole: 'ZTNA_SESSION_ADMIN',
      reason: why,
      correlationId,
      result: summary.overallStatus === 'ENFORCEMENT_CONFIRMED' ? 'SUCCESS' : 'FAILURE',
      newState: { ...summary, results: undefined },
    });
    return summary;
  }
}

export const ztnaSessionService = ZtnaSessionService.getInstance();
