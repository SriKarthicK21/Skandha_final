// ============================================================================
// SKANDA ZTNA — VERIFIED ENFORCEMENT SERVICE (Policy Administrator → PEP)
// Path: server/services/ztna/ZtnaEnforcementService.ts
//
// Single path for every enforcement command SKANDA sends to a provider.
// ADR-006 (docs/ztna/adr/ADR-006-verified-enforcement-loop.md):
//
//   decision → ENFORCEMENT_REQUESTED → provider call (bounded by timeout)
//            → provider says CONFIRMED synchronously        → ENFORCEMENT_CONFIRMED
//            → provider accepted / unknown → follow-up read → ENFORCEMENT_CONFIRMED
//                                                          or stays REQUESTED (reconciliation)
//            → timeout / error                             → ENFORCEMENT_FAILED
//            → no connection / adapter / capability        → ENFORCEMENT_UNSUPPORTED
//
// Session state changes ONLY on ENFORCEMENT_CONFIRMED. Every outcome is persisted
// (ztna_enforcement_actions) with latency timestamps and audited.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ztnaAdapterRegistry } from './adapters/ZtnaAdapterRegistry.js';
import { ProviderConnectionConfig } from './adapters/IZtnaProviderAdapter.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import {
  ZtnaSession,
  ZtnaEnforcementAction,
  ZtnaEnforcementActionType,
  ZtnaDriftFinding,
} from '../../../src/types/ztnaTypes.js';

export interface EnforcementRequestOptions {
  actionType: ZtnaEnforcementActionType;
  reason: string;
  initiatedBy: string;
  correlationId?: string;
  /** When triggered by an inbound event: the time SKANDA received it (for SLO measurement). */
  eventReceivedAt?: string;
  /** When a policy decision preceded the command. */
  decidedAt?: string;
}

/** Session state to apply once (and only once) the provider has confirmed the action. */
const CONFIRMED_TARGET_STATE: Partial<Record<ZtnaEnforcementActionType, ZtnaSession['state']>> = {
  REVOKE_SESSION: 'REVOKED',
  TERMINATE_SESSION: 'TERMINATED',
  DEPROVISION_JIT_ACCESS: 'REVOKED',
  RESTRICT_SESSION: 'RESTRICTED',
  REQUIRE_REAUTHENTICATION: 'STEP_UP_REQUIRED',
};

/** Actions that map onto the adapter's revokeSession contract. Others have no adapter contract yet. */
const REVOCATION_ACTIONS = new Set<ZtnaEnforcementActionType>(['REVOKE_SESSION', 'TERMINATE_SESSION', 'DEPROVISION_JIT_ACCESS']);

export class ZtnaEnforcementService {
  private static instance: ZtnaEnforcementService;
  /** Provider call timeout (ms). Overridable for tests via setProviderTimeoutMs. */
  private providerTimeoutMs = Number(process.env.SKANDA_ZTNA_PROVIDER_TIMEOUT_MS || 10000);
  /** A REQUESTED action unconfirmed after this window becomes ENFORCEMENT_FAILED during reconciliation. */
  private confirmationWindowMs = Number(process.env.SKANDA_ZTNA_CONFIRMATION_WINDOW_MS || 5 * 60 * 1000);

  private constructor() {}

  public static getInstance(): ZtnaEnforcementService {
    if (!ZtnaEnforcementService.instance) ZtnaEnforcementService.instance = new ZtnaEnforcementService();
    return ZtnaEnforcementService.instance;
  }

  public setProviderTimeoutMs(ms: number): void { this.providerTimeoutMs = ms; }
  public setConfirmationWindowMs(ms: number): void { this.confirmationWindowMs = ms; }

  private withTimeout<T>(p: Promise<T>, label: string): Promise<T> {
    let timer: NodeJS.Timeout;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${this.providerTimeoutMs}ms`)), this.providerTimeoutMs);
    });
    return Promise.race([p, timeout]).finally(() => clearTimeout(timer)) as Promise<T>;
  }

  private connectionConfig(tenantId: string, session: ZtnaSession): ProviderConnectionConfig | null {
    const conn = ztnaRepository.getActiveProviderConnection(tenantId, session.providerType);
    if (!conn || !conn.apiEndpoint || !conn.credentialVaultKey || !conn.tenantExternalIdentifier) return null;
    return {
      tenantId,
      apiEndpoint: conn.apiEndpoint,
      credentialVaultKey: conn.credentialVaultKey,
      externalTenantIdentifier: conn.tenantExternalIdentifier,
    };
  }

  /**
   * Requests enforcement for one session and records the verified outcome.
   * Never throws for provider problems: they become FAILED / UNSUPPORTED outcomes.
   */
  public async enforceOnSession(tenantId: string, session: ZtnaSession, opts: EnforcementRequestOptions): Promise<ZtnaEnforcementAction> {
    const requestedAt = new Date().toISOString();
    let action: ZtnaEnforcementAction = ztnaRepository.insertEnforcementAction(tenantId, {
      actionId: `enf-${crypto.randomUUID()}`,
      correlationId: opts.correlationId || `corr-${crypto.randomUUID()}`,
      tenantId,
      sessionId: session.id,
      subjectUserId: session.subjectUserId,
      applicationId: session.applicationId,
      providerType: session.providerType,
      actionType: opts.actionType,
      initiatedBy: opts.initiatedBy,
      mandatoryReason: opts.reason,
      requestedAt,
      status: 'ENFORCEMENT_REQUESTED',
      eventReceivedAt: opts.eventReceivedAt,
      decidedAt: opts.decidedAt,
      confirmationMethod: 'NONE',
    });
    ztnaRepository.updateSessionEnforcement(tenantId, session.id, {
      enforcementStatus: 'ENFORCEMENT_REQUESTED',
      actionId: action.actionId,
      reason: opts.reason,
    });

    const finish = (patch: Partial<ZtnaEnforcementAction>): ZtnaEnforcementAction => {
      action = ztnaRepository.saveEnforcementAction(tenantId, { ...action, ...patch });
      const confirmed = action.status === 'ENFORCEMENT_CONFIRMED';
      ztnaRepository.updateSessionEnforcement(tenantId, session.id, {
        state: confirmed ? CONFIRMED_TARGET_STATE[action.actionType] : undefined,
        enforcementStatus: action.status,
        actionId: action.actionId,
        reason: opts.reason,
        failureReason: confirmed ? undefined : action.errorMessage,
      });
      enterpriseAuditService.recordAuditLog({
        tenantId,
        action: `ZTNA_ENFORCEMENT_${action.status}`,
        entity: 'ZTNA_SESSION',
        entityId: session.id,
        actor: opts.initiatedBy,
        actorRole: opts.initiatedBy.startsWith('system:') ? 'SYSTEM_SERVICE' : 'ZTNA_ADMIN',
        reason: opts.reason,
        correlationId: action.correlationId,
        result: confirmed ? 'SUCCESS' : 'FAILURE',
        newState: {
          actionId: action.actionId,
          actionType: action.actionType,
          providerType: action.providerType,
          status: action.status,
          errorMessage: action.errorMessage,
        },
      });
      return action;
    };

    if (!REVOCATION_ACTIONS.has(opts.actionType)) {
      return finish({ status: 'ENFORCEMENT_UNSUPPORTED', errorMessage: `No provider adapter contract exists for ${opts.actionType}; SKANDA decision recorded but not enforced.` });
    }
    const adapter = ztnaAdapterRegistry.getAdapter(session.providerType);
    if (!adapter) {
      return finish({ status: 'ENFORCEMENT_UNSUPPORTED', errorMessage: `No adapter registered for provider '${session.providerType}'.` });
    }
    const manifest = adapter.getCapabilityManifest();
    if (!manifest.capabilities.sessionRevocationSupported) {
      return finish({ status: 'ENFORCEMENT_UNSUPPORTED', errorMessage: `Provider '${session.providerType}' adapter does not support session revocation (${manifest.verificationStatus}).` });
    }
    const config = this.connectionConfig(tenantId, session);
    if (!config) {
      return finish({ status: 'ENFORCEMENT_UNSUPPORTED', errorMessage: `No active, fully configured provider connection for '${session.providerType}' in this tenant.` });
    }

    try {
      const res = await this.withTimeout(adapter.revokeSession(config, session.externalProviderSessionId, opts.reason), 'Provider revocation');
      const ackAt = new Date().toISOString();
      if (res.status === 'ENFORCEMENT_CONFIRMED') {
        return finish({ status: 'ENFORCEMENT_CONFIRMED', providerAcknowledgedAt: ackAt, confirmedAt: res.confirmedAt || ackAt, confirmationMethod: 'PROVIDER_SYNCHRONOUS', rawProviderResponse: res.details });
      }
      if (res.status === 'ENFORCEMENT_FAILED' || res.status === 'ENFORCEMENT_UNSUPPORTED') {
        return finish({ status: res.status, providerAcknowledgedAt: ackAt, errorMessage: res.errorMessage || 'Provider did not apply the action', rawProviderResponse: res.details });
      }
      // Accepted but not confirmed: attempt one follow-up read now; otherwise reconciliation continues.
      action = ztnaRepository.saveEnforcementAction(tenantId, { ...action, providerAcknowledgedAt: ackAt, rawProviderResponse: res.details });
      return await this.followUp(tenantId, session, action, opts) ;
    } catch (err: any) {
      return finish({ status: 'ENFORCEMENT_FAILED', errorMessage: `Provider call failed: ${String(err?.message || err).slice(0, 300)}` });
    }

  }

  /** Follow-up confirmation read for an action in ENFORCEMENT_REQUESTED. */
  private async followUp(tenantId: string, session: ZtnaSession, action: ZtnaEnforcementAction, opts: EnforcementRequestOptions): Promise<ZtnaEnforcementAction> {
    const adapter = ztnaAdapterRegistry.getAdapter(session.providerType);
    const config = this.connectionConfig(tenantId, session);
    let result: 'CONFIRMED' | 'NOT_YET_CONFIRMED' | 'UNSUPPORTED' = 'UNSUPPORTED';
    let observedAt = new Date().toISOString();
    if (adapter?.confirmSessionRevocation && config) {
      try {
        const r = await this.withTimeout(adapter.confirmSessionRevocation(config, session.externalProviderSessionId), 'Provider confirmation read');
        result = r.result;
        observedAt = r.observedAt;
      } catch {
        result = 'NOT_YET_CONFIRMED';
      }
    }
    if (result === 'CONFIRMED') {
      const saved = ztnaRepository.saveEnforcementAction(tenantId, { ...action, status: 'ENFORCEMENT_CONFIRMED', confirmedAt: observedAt, confirmationMethod: 'FOLLOW_UP_READ' });
      ztnaRepository.updateSessionEnforcement(tenantId, session.id, { state: CONFIRMED_TARGET_STATE[saved.actionType], enforcementStatus: 'ENFORCEMENT_CONFIRMED', actionId: saved.actionId, reason: opts.reason });
      enterpriseAuditService.recordAuditLog({
        tenantId, action: 'ZTNA_ENFORCEMENT_ENFORCEMENT_CONFIRMED', entity: 'ZTNA_SESSION', entityId: session.id,
        actor: opts.initiatedBy, actorRole: 'SYSTEM_SERVICE', reason: opts.reason, correlationId: saved.correlationId,
        newState: { actionId: saved.actionId, confirmationMethod: 'FOLLOW_UP_READ' },
      });
      return saved;
    }
    // Still pending: remains ENFORCEMENT_REQUESTED (session state unchanged); reconciliation will resolve it.
    return ztnaRepository.saveEnforcementAction(tenantId, { ...action, status: 'ENFORCEMENT_REQUESTED' });
  }

  /**
   * Reconciliation: re-checks REQUESTED actions, times out stale ones as FAILED and
   * raises drift findings. Read-only towards providers.
   */
  public async reconcile(tenantId: string): Promise<{ checked: number; confirmed: number; failed: number; stillPending: number; findings: ZtnaDriftFinding[] }> {
    const pending = ztnaRepository.getEnforcementActions(tenantId, { status: 'ENFORCEMENT_REQUESTED', limit: 1000 });
    const findings: ZtnaDriftFinding[] = [];
    let confirmed = 0, failed = 0, stillPending = 0;
    for (const action of pending) {
      const session = action.sessionId ? ztnaRepository.getSessionById(tenantId, action.sessionId) : null;
      if (!session) continue;
      const after = await this.followUp(tenantId, session, action, { actionType: action.actionType, reason: action.mandatoryReason, initiatedBy: 'system:ztna_reconciliation' });
      if (after.status === 'ENFORCEMENT_CONFIRMED') { confirmed++; continue; }
      const ageMs = Date.now() - new Date(action.requestedAt).getTime();
      if (ageMs > this.confirmationWindowMs) {
        const failedAction = ztnaRepository.saveEnforcementAction(tenantId, {
          ...after,
          status: 'ENFORCEMENT_FAILED',
          errorMessage: `Provider did not confirm the action within ${Math.round(this.confirmationWindowMs / 1000)}s`,
        });
        ztnaRepository.updateSessionEnforcement(tenantId, session.id, { enforcementStatus: 'ENFORCEMENT_FAILED', actionId: failedAction.actionId, failureReason: failedAction.errorMessage });
        findings.push(this.raiseFinding(tenantId, {
          findingType: 'REVOCATION_UNCONFIRMED_TIMEOUT', severity: 'HIGH', sessionId: session.id,
          enforcementActionId: action.actionId, providerType: session.providerType,
          detail: `${action.actionType} for session ${session.id} was not confirmed by ${session.providerType}; session must be treated as still active.`,
        }));
        failed++;
      } else {
        stillPending++;
      }
    }

    // Compare SKANDA terminal states with provider-observed sessions where the provider supports visibility.
    const revoked = ztnaRepository.getSessions(tenantId).filter(s => s.state === 'REVOKED' || s.state === 'TERMINATED');
    const byProvider = new Map<string, ZtnaSession[]>();
    for (const s of revoked) byProvider.set(s.providerType, [...(byProvider.get(s.providerType) || []), s]);
    for (const [providerType, sessions] of byProvider) {
      const adapter = ztnaAdapterRegistry.getAdapter(providerType as any);
      const config = this.connectionConfig(tenantId, sessions[0]);
      if (!adapter || !config || !adapter.getCapabilityManifest().capabilities.sessionVisibility) continue;
      try {
        const active = await this.withTimeout(adapter.getActiveSessions(config), 'Provider session read');
        const activeIds = new Set(active.map(a => a.externalProviderSessionId).filter(Boolean) as string[]);
        for (const s of sessions) {
          if (activeIds.has(s.externalProviderSessionId)) {
            findings.push(this.raiseFinding(tenantId, {
              findingType: 'REVOKED_IN_SKANDA_ACTIVE_AT_PROVIDER', severity: 'CRITICAL', sessionId: s.id,
              providerType: s.providerType, detail: `Session ${s.id} is ${s.state} in SKANDA but still active at ${providerType}.`,
            }));
          }
        }
      } catch (err: any) {
        findings.push(this.raiseFinding(tenantId, {
          findingType: 'PROVIDER_STATE_UNAVAILABLE', severity: 'MEDIUM', providerType: providerType as any,
          detail: `Could not read provider session state: ${String(err?.message || err).slice(0, 200)}`,
        }));
      }
    }

    return { checked: pending.length, confirmed, failed, stillPending, findings };
  }

  private raiseFinding(tenantId: string, f: Omit<ZtnaDriftFinding, 'id' | 'tenantId' | 'detectedAt' | 'status'>): ZtnaDriftFinding {
    const finding = ztnaRepository.insertDriftFinding(tenantId, {
      ...f, id: `drift-${crypto.randomUUID()}`, tenantId, detectedAt: new Date().toISOString(), status: 'OPEN',
    });
    enterpriseAuditService.recordAuditLog({
      tenantId, action: 'ZTNA_DRIFT_FINDING_RAISED', entity: 'ZTNA_DRIFT_FINDING', entityId: finding.id,
      actor: 'system:ztna_reconciliation', actorRole: 'SYSTEM_SERVICE', newState: finding,
    });
    return finding;
  }
}

export const ztnaEnforcementService = ZtnaEnforcementService.getInstance();
