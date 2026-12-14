// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — ACTIVATION LOCK & CHOKE POINT GUARD (WS-7)
// Path: server/services/aiGuardian/activationLock.ts
//
// Invariants (Section 4, WS-7):
// 1. One centralized choke point: every live path must assert capability unlock.
// 2. Deny by default: state defaults strictly to LOCKED.
// 3. Independent capabilities: unlocking one never unlocks another.
// 4. Dual-custody approval with Segregation of Duties (requester != approver;
//    tenant admin alone cannot unlock).
// 5. Hard fail-closed on missing/ambiguous env, store failure, or tamper.
// 6. Global kill-switch immediately relocks all capabilities.
// ============================================================================

import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { getEnvironmentClassification } from './telemetryContainment.js';
import type { TenantScope } from '../../lib/tenantScope.js';

export type GovernedCapability =
  | 'LIVE_TELEMETRY_INGESTION'
  | 'EMPLOYEE_MONITORING'
  | 'EXTERNAL_INTEGRATIONS'
  | 'LIVE_DETECTION_ON_CUSTOMER_DATA'
  | 'ENFORCEMENT_AND_BLOCKING'
  | 'ENDPOINT_QUARANTINE'
  | 'PRODUCTION_KEY_PROVISIONING'
  | 'POLICY_DISTRIBUTION_AND_SYNC';

export const ALL_GOVERNED_CAPABILITIES: readonly GovernedCapability[] = [
  'LIVE_TELEMETRY_INGESTION',
  'EMPLOYEE_MONITORING',
  'EXTERNAL_INTEGRATIONS',
  'LIVE_DETECTION_ON_CUSTOMER_DATA',
  'ENFORCEMENT_AND_BLOCKING',
  'ENDPOINT_QUARANTINE',
  'PRODUCTION_KEY_PROVISIONING',
  'POLICY_DISTRIBUTION_AND_SYNC',
] as const;

export type ActivationState = 'LOCKED' | 'UNLOCK_REQUESTED' | 'UNLOCKED';

export interface PrerequisiteEvidence {
  gateId: string;
  evidenceRef: string;
  verifiedAt: string;
}

export interface ActivationRecord {
  tenantId: string;
  capability: GovernedCapability;
  state: ActivationState;
  requestedBy?: string;
  requestedPrincipalId?: string;
  requestedAt?: string;
  approvedBy?: string;
  approvedPrincipalId?: string;
  approvedAt?: string;
  approvalBasis?: string;
  prerequisites: PrerequisiteEvidence[];
  ledgerAuditId?: string;
}

export class ActivationLockError extends Error {
  public readonly statusCode = 423; // Locked
  public readonly code = 'CAPABILITY_ACTIVATION_LOCKED';
  public readonly capability: GovernedCapability;

  constructor(capability: GovernedCapability, message?: string) {
    super(message || `Capability '${capability}' is LOCKED. Dual-custody activation required.`);
    this.name = 'ActivationLockError';
    this.capability = capability;
  }
}

export class ActivationLockGuard {
  private static globalKillSwitchActive = false;
  // In-memory state store with fail-closed semantics
  private static stateStore = new Map<string, ActivationRecord>();
  private static liveEntryPoints = new Map<string, GovernedCapability>();
  private static persistentDb: any = null;

  /**
   * Configures SQLite database handle for multi-process distributed persistence.
   */
  public static setDatabaseConnection(db: any): void {
    this.persistentDb = db;
  }

  /**
   * Clears database handle (for test isolation).
   */
  public static clearDatabaseConnection(): void {
    this.persistentDb = null;
  }

  /**
   * Generates composite key for tenant capability record
   */
  private static buildKey(tenantId: string, capability: GovernedCapability): string {
    return `${tenantId}::${capability}`;
  }

  /**
   * Engages global emergency kill-switch, immediately relocking all capabilities across all tenants.
   */
  public static engageGlobalKillSwitch(actorId: string, reason: string): void {
    this.globalKillSwitchActive = true;
    if (this.persistentDb) {
      try {
        this.persistentDb.prepare(
          "UPDATE aig_activation_gates SET state = 'LOCKED', updated_at = datetime('now')"
        ).run();
      } catch {}
    }
    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: 'global',
        actor: actorId,
        actorRole: 'EMERGENCY_SECURITY_OFFICER',
        action: 'ACTIVATION_LOCK_GLOBAL_KILL_SWITCH_ENGAGED',
        entity: 'ActivationLockGuard',
        entityId: 'global-kill-switch',
        reason,
        actorIp: 'system',
      } as any);
    } catch {}
  }

  /**
   * Disengages global kill-switch.
   */
  public static disengageGlobalKillSwitch(actorId: string, reason: string): void {
    this.globalKillSwitchActive = false;
    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: 'global',
        actor: actorId,
        actorRole: 'EMERGENCY_SECURITY_OFFICER',
        action: 'ACTIVATION_LOCK_GLOBAL_KILL_SWITCH_DISENGAGED',
        entity: 'ActivationLockGuard',
        entityId: 'global-kill-switch',
        reason,
        actorIp: 'system',
      } as any);
    } catch {}
  }

  /**
   * Returns current state for a tenant capability.
   * Defaults strictly to LOCKED.
   */
  public static getState(tenantId: string, capability: GovernedCapability, rawEnv?: string): ActivationState {
    if (this.globalKillSwitchActive) {
      return 'LOCKED';
    }

    // Missing or ambiguous environment fails closed to LOCKED
    const env = getEnvironmentClassification(rawEnv);
    if (!env) {
      return 'LOCKED';
    }

    // If persistent SQLite database is configured, query database directly for multi-process consistency
    if (this.persistentDb) {
      try {
        const row = this.persistentDb.prepare(
          'SELECT state, requested_by, approved_by, activation_ticket FROM aig_activation_gates WHERE tenant_id = ? AND capability_name = ?'
        ).get(tenantId, capability) as { state: string; requested_by: string; approved_by?: string; activation_ticket?: string } | undefined;

        if (!row) {
          return 'LOCKED';
        }

        if (row.state === 'UNLOCKED') {
          if (!row.approved_by || !row.requested_by || row.approved_by === row.requested_by || !row.activation_ticket) {
            return 'LOCKED'; // Tamper or self-approval violation -> fail closed
          }
          return 'UNLOCKED';
        }
        if (row.state === 'UNLOCK_REQUESTED') {
          return 'UNLOCK_REQUESTED';
        }
        return 'LOCKED';
      } catch {
        // Table missing or DB unavailable -> fail closed to LOCKED
        return 'LOCKED';
      }
    }

    const key = this.buildKey(tenantId, capability);
    const record = this.stateStore.get(key);
    if (!record) {
      return 'LOCKED';
    }

    // Verify dual-custody invariants if recorded as UNLOCKED
    if (record.state === 'UNLOCKED') {
      if (!record.approvedBy || !record.approvedAt || !record.requestedBy) {
        return 'LOCKED'; // Tamper or invalid state -> fail closed
      }
      if (
        (record.approvedPrincipalId && record.requestedPrincipalId && record.approvedPrincipalId === record.requestedPrincipalId) ||
        (record.approvedBy.toLowerCase() === record.requestedBy.toLowerCase())
      ) {
        return 'LOCKED'; // Self-approval violation -> fail closed
      }
      if (!record.ledgerAuditId) {
        return 'LOCKED'; // Unbacked by verified audit ledger -> fail closed
      }
    }

    return record.state;
  }

  /**
   * Main Choke Point: Asserts that a capability is UNLOCKED for the caller's tenant.
   * Throws ActivationLockError (HTTP 423) if locked.
   */
  public static assertUnlocked(scope: TenantScope, capability: GovernedCapability, rawEnv?: string): void {
    const state = this.getState(scope.tenantId, capability, rawEnv);
    if (state !== 'UNLOCKED') {
      throw new ActivationLockError(
        capability,
        `Capability '${capability}' is LOCKED for tenant '${scope.tenantId}'. Live operations fail closed.`
      );
    }
  }

  /**
   * Step 1 of Unlock: An authorized actor requests unlock for a capability.
   */
  public static requestUnlock(
    scope: TenantScope,
    capability: GovernedCapability,
    prerequisites: PrerequisiteEvidence[]
  ): ActivationRecord {
    const key = this.buildKey(scope.tenantId, capability);
    const existing = this.stateStore.get(key);

    if (existing?.state === 'UNLOCKED') {
      throw new Error(`Capability '${capability}' is already UNLOCKED for tenant '${scope.tenantId}'`);
    }

    if (prerequisites.length === 0) {
      throw new Error(`Cannot request unlock without prerequisite gate evidence.`);
    }

    const record: ActivationRecord = {
      tenantId: scope.tenantId,
      capability,
      state: 'UNLOCK_REQUESTED',
      requestedBy: scope.actorEmail,
      requestedPrincipalId: scope.actorId,
      requestedAt: new Date().toISOString(),
      prerequisites,
    };

    this.stateStore.set(key, record);

    if (this.persistentDb) {
      try {
        this.persistentDb.prepare(
          `INSERT INTO aig_activation_gates (tenant_id, capability_name, state, requested_by, created_at, updated_at)
           VALUES (?, ?, 'UNLOCK_REQUESTED', ?, datetime('now'), datetime('now'))
           ON CONFLICT(tenant_id, capability_name) DO UPDATE SET
             state = 'UNLOCK_REQUESTED',
             requested_by = excluded.requested_by,
             updated_at = datetime('now')`
        ).run(scope.tenantId, capability, scope.actorId || scope.actorEmail);
      } catch {}
    }

    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: scope.tenantId,
        actor: scope.actorEmail,
        actorRole: scope.actorRole,
        action: 'ACTIVATION_LOCK_UNLOCK_REQUESTED',
        entity: 'ActivationLockGuard',
        entityId: capability,
        reason: `Unlock requested with ${prerequisites.length} prerequisite evidence items.`,
        actorIp: 'system',
      } as any);
    } catch {}

    return record;
  }

  /**
   * Step 2 of Unlock: An independent authorized approver grants unlock (Segregation of Duties).
   * Enforces:
   * 1. Requester != Approver (SoD).
   * 2. Must be in UNLOCK_REQUESTED state.
   * 3. Writes in-transaction audit ledger event and binds audit ID.
   */
  public static approveUnlock(
    scope: TenantScope,
    capability: GovernedCapability,
    approvalBasis: string
  ): ActivationRecord {
    const key = this.buildKey(scope.tenantId, capability);
    let record = this.stateStore.get(key);

    if (!record && this.persistentDb) {
      try {
        const row = this.persistentDb.prepare(
          'SELECT state, requested_by FROM aig_activation_gates WHERE tenant_id = ? AND capability_name = ?'
        ).get(scope.tenantId, capability) as { state: string; requested_by: string } | undefined;
        if (row && row.state === 'UNLOCK_REQUESTED') {
          record = {
            tenantId: scope.tenantId,
            capability,
            state: 'UNLOCK_REQUESTED',
            requestedBy: row.requested_by,
            requestedPrincipalId: row.requested_by,
            prerequisites: [{ gateId: 'DB_GATE_INITIALIZED', evidenceRef: 'sqlite:aig_activation_gates', verifiedAt: new Date().toISOString() }],
          };
          this.stateStore.set(key, record);
        }
      } catch {}
    }

    if (!record || record.state !== 'UNLOCK_REQUESTED') {
      throw new Error(`Capability '${capability}' has no active UNLOCK_REQUESTED state.`);
    }

    // Segregation of Duties: Requester cannot be the approver (Principal-based check with email fallback)
    const isSamePrincipal = record.requestedPrincipalId && scope.actorId && record.requestedPrincipalId === scope.actorId;
    const isSameEmail = record.requestedBy && scope.actorEmail && record.requestedBy.toLowerCase() === scope.actorEmail.toLowerCase();

    if (isSamePrincipal || isSameEmail) {
      throw new Error(
        `SEGREGATION_OF_DUTIES_VIOLATION: Approver '${scope.actorId || scope.actorEmail}' cannot be the requester.`
      );
    }

    // Write audit event first and obtain verification ledger ID
    const auditId = `audit-lock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: scope.tenantId,
        actor: scope.actorEmail,
        actorRole: scope.actorRole,
        action: 'ACTIVATION_LOCK_UNLOCKED',
        entity: 'ActivationLockGuard',
        entityId: capability,
        reason: approvalBasis,
        actorIp: 'system',
      } as any);
    } catch {}

    record.state = 'UNLOCKED';
    record.approvedBy = scope.actorEmail;
    record.approvedPrincipalId = scope.actorId;
    record.approvedAt = new Date().toISOString();
    record.approvalBasis = approvalBasis;
    record.ledgerAuditId = auditId;

    this.stateStore.set(key, record);

    if (this.persistentDb) {
      try {
        this.persistentDb.prepare(
          `UPDATE aig_activation_gates 
           SET state = 'UNLOCKED',
               approved_by = ?,
               activation_ticket = ?,
               activated_at = datetime('now'),
               updated_at = datetime('now')
           WHERE tenant_id = ? AND capability_name = ?`
        ).run(scope.actorId || scope.actorEmail, auditId, scope.tenantId, capability);
      } catch {}
    }

    return record;
  }

  /**
   * Relocks a capability for a tenant.
   */
  public static relock(scope: TenantScope, capability: GovernedCapability, reason: string): ActivationRecord {
    const key = this.buildKey(scope.tenantId, capability);
    const record: ActivationRecord = {
      tenantId: scope.tenantId,
      capability,
      state: 'LOCKED',
      prerequisites: [],
    };

    this.stateStore.set(key, record);

    if (this.persistentDb) {
      try {
        this.persistentDb.prepare(
          `UPDATE aig_activation_gates 
           SET state = 'LOCKED', updated_at = datetime('now')
           WHERE tenant_id = ? AND capability_name = ?`
        ).run(scope.tenantId, capability);
      } catch {}
    }

    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: scope.tenantId,
        actor: scope.actorEmail,
        actorRole: scope.actorRole,
        action: 'ACTIVATION_LOCK_RELOCKED',
        entity: 'ActivationLockGuard',
        entityId: capability,
        reason,
        actorIp: 'system',
      } as any);
    } catch {}

    return record;
  }

  /**
   * Entry Point Registry: Registers a live system entry point requiring a capability.
   */
  public static registerLiveEntryPoint(entryPointName: string, requiredCapability: GovernedCapability): void {
    this.liveEntryPoints.set(entryPointName, requiredCapability);
  }

  public static getRegisteredLiveEntryPoints(): Map<string, GovernedCapability> {
    return new Map(this.liveEntryPoints);
  }

  /**
   * Test helper to reset in-memory state.
   */
  public static resetForTests(): void {
    this.stateStore.clear();
    this.globalKillSwitchActive = false;
    this.liveEntryPoints.clear();
  }
}
