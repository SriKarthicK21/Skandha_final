// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS (ZTNA) REPOSITORY
// Path: server/repositories/ZtnaRepository.ts
//
// Tenant-isolated persistence for all ZTNA entities (SQLite via node:sqlite).
//
// Rules enforced here (see docs/ztna/04-defect-register.md):
//  - Every query is scoped by tenant_id taken from the caller (never from data).
//  - No sample, seeded or fabricated values. Unknown data is returned as null /
//    'UNKNOWN' / 'UNVERIFIED', and fail-closed booleans default to false.
//  - Canonical domain records are stored as JSON (record_json) alongside the
//    indexed columns used for filtering, so what is read back is exactly what
//    was written. Legacy rows (pre-hardening) are mapped as LEGACY_UNVERIFIED.
//  - Writes fail closed (PERSISTENCE_UNAVAILABLE) when no durable SQLite backend
//    is available, instead of silently succeeding.
// ============================================================================

import crypto from 'crypto';
import { sqliteManager, isSqliteBackendAvailable, getSqliteDriverInfo } from '../db/sqliteManager.js';
import { ZtnaError } from '../services/ztna/ZtnaErrors.js';
import { guardedEnsureSchema, objectsInDdl } from '../services/ztna/ZtnaSchemaGuard.js';
import { enterpriseAuditService } from '../services/EnterpriseAuditService.js';
import {
  ZtnaApplication,
  ZtnaConnector,
  ZtnaIdentityLink,
  DevicePostureRecord,
  ZtnaPolicy,
  ZtnaPolicyVersion,
  ZtnaAccessRequest,
  ZtnaSession,
  ZtnaAccessDecision,
  ZtnaSecurityEvent,
  ZtnaProviderConnection,
  ZtnaOverviewKpis,
  ZtnaEnforcementAction,
  ZtnaDriftFinding,
  ZtnaProviderType,
  ZtnaPolicyTransition,
} from '../../src/types/ztnaTypes.js';

const ADDITIVE_COLUMNS: Record<string, Array<[string, string]>> = {
  ztna_applications: [['record_json', 'TEXT']],
  ztna_connectors: [['record_json', 'TEXT']],
  ztna_identity_links: [['record_json', 'TEXT']],
  ztna_device_postures: [['record_json', 'TEXT']],
  ztna_policies: [['record_json', 'TEXT'], ['status', 'TEXT']],
  ztna_access_requests: [['record_json', 'TEXT']],
  ztna_sessions: [['record_json', 'TEXT'], ['provider_type', 'TEXT'], ['enforcement_status', 'TEXT']],
  ztna_decisions: [['record_json', 'TEXT']],
};

const NEW_TABLES_DDL = `
  CREATE TABLE IF NOT EXISTS ztna_policy_versions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    policy_id TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    record_json TEXT NOT NULL,
    hash_signature TEXT NOT NULL,
    published_by TEXT NOT NULL,
    published_at TEXT NOT NULL,
    UNIQUE (tenant_id, policy_id, version_number)
  );
  CREATE TABLE IF NOT EXISTS ztna_policy_transitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    policy_id TEXT NOT NULL,
    version INTEGER NOT NULL,
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    actor TEXT NOT NULL,
    at TEXT NOT NULL,
    record_json TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ztna_pol_trans ON ztna_policy_transitions(tenant_id, policy_id);
  CREATE TABLE IF NOT EXISTS ztna_feature_flags (
    tenant_id TEXT PRIMARY KEY,
    flags_json TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ztna_enforcement_actions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    session_id TEXT,
    subject_user_id TEXT,
    provider_type TEXT,
    action_type TEXT NOT NULL,
    status TEXT NOT NULL,
    requested_at TEXT NOT NULL,
    confirmed_at TEXT,
    record_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ztna_enf_tenant_status ON ztna_enforcement_actions(tenant_id, status);
  CREATE TABLE IF NOT EXISTS ztna_drift_findings (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    finding_type TEXT NOT NULL,
    status TEXT NOT NULL,
    record_json TEXT NOT NULL,
    detected_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ztna_drift_tenant ON ztna_drift_findings(tenant_id, status);
`;

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || raw.length === 0) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Canonical JSON (sorted keys) for stable hashing of policy content. */
export function canonicalJson(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (typeof value === 'object') {
    const keys = Object.keys(value as Record<string, unknown>).filter(k => (value as any)[k] !== undefined).sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson((value as any)[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

export function percentile(values: number[], p: number): number | null {
  const sorted = values.filter(v => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const rank = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.min(Math.max(rank, 0), sorted.length - 1)];
}

export class ZtnaRepository {
  private static instance: ZtnaRepository;
  private schemaReady = false;

  private constructor() {}

  public static getInstance(): ZtnaRepository {
    if (!ZtnaRepository.instance) {
      ZtnaRepository.instance = new ZtnaRepository();
    }
    return ZtnaRepository.instance;
  }

  // --------------------------------------------------------------------------
  // INFRASTRUCTURE
  // --------------------------------------------------------------------------
  /** Additive, idempotent schema upgrade for ZTNA-owned tables only. */
  public ensureSchema(): void {
    if (this.schemaReady) return;
    if (!isSqliteBackendAvailable()) return; // nothing to migrate on the non-persistent fallback
    const db: any = sqliteManager.getDb();
    // L9 database safety guard: create only when explicitly enabled for an allowlisted, non-production
    // database; otherwise verify read-only and fail safely (503) if anything is missing.
    guardedEnsureSchema({
      label: 'ZTNA base schema',
      db,
      dbPath: String((sqliteManager as any).dbPath || ''),
      objects: objectsInDdl(NEW_TABLES_DDL),
      columns: Object.fromEntries(Object.entries(ADDITIVE_COLUMNS).map(([t, cols]) => [t, cols.map(([c]) => c)])),
      create: () => {
        db.exec(NEW_TABLES_DDL);
        for (const [table, cols] of Object.entries(ADDITIVE_COLUMNS)) {
          const existing = new Set((db.prepare(`PRAGMA table_info(${table})`).all() as any[]).map(c => c.name));
          for (const [col, type] of cols) {
            if (!existing.has(col)) {
              db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
            }
          }
        }
      },
    });
    this.schemaReady = true;
  }

  public isPersistent(): boolean {
    return isSqliteBackendAvailable();
  }

  /**
   * ADR-007 storage policy: in production ZTNA writes require a STABLE SQLite driver
   * (better-sqlite3). The experimental node:sqlite driver is accepted in production
   * only with explicit operator acceptance (SKANDA_ALLOW_EXPERIMENTAL_SQLITE=1).
   */
  public storageStatus(): { durable: boolean; driver: string; supportLevel: string; acceptedForWrites: boolean; reason?: string } {
    const info = getSqliteDriverInfo();
    if (!isSqliteBackendAvailable()) {
      return { durable: false, driver: info.driver, supportLevel: info.supportLevel, acceptedForWrites: false, reason: 'No SQLite driver available' };
    }
    if (process.env.NODE_ENV === 'production' && !enterpriseAuditService.health().durable) {
      return { durable: true, driver: info.driver, supportLevel: info.supportLevel, acceptedForWrites: false, reason: 'Production requires a durable audit ledger (ADR-008)' };
    }
    if (process.env.NODE_ENV === 'production' && info.supportLevel !== 'STABLE' && process.env.SKANDA_ALLOW_EXPERIMENTAL_SQLITE !== '1') {
      return { durable: true, driver: info.driver, supportLevel: info.supportLevel, acceptedForWrites: false, reason: 'Production requires the stable better-sqlite3 driver (or explicit SKANDA_ALLOW_EXPERIMENTAL_SQLITE=1)' };
    }
    return { durable: true, driver: info.driver, supportLevel: info.supportLevel, acceptedForWrites: true };
  }

  private assertWritable(): void {
    const st = this.storageStatus();
    if (!st.acceptedForWrites) {
      throw new ZtnaError('PERSISTENCE_UNAVAILABLE', `ZTNA persistence is not accepted for writes: ${st.reason}. The change was not applied.`);
    }
    this.ensureSchema();
  }

  private queryRows<T = any>(sql: string, params: unknown[] = []): T[] {
    this.ensureSchema();
    const res = sqliteManager.query<T>(sql, params);
    return res && Array.isArray(res.rows) ? res.rows : [];
  }

  private queryRow<T = any>(sql: string, params: unknown[] = []): T | null {
    const rows = this.queryRows<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  private exec(sql: string, params: unknown[]): void {
    this.assertWritable();
    sqliteManager.execute(sql, params);
  }

  // --------------------------------------------------------------------------
  // APPLICATIONS
  // --------------------------------------------------------------------------
  public getApplications(tenantId: string): ZtnaApplication[] {
    return this.queryRows<any>(
      `SELECT * FROM ztna_applications WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    ).map(r => this.mapApplicationRow(r));
  }

  public getApplicationById(tenantId: string, appId: string): ZtnaApplication | null {
    const row = this.queryRow<any>(`SELECT * FROM ztna_applications WHERE tenant_id = ? AND id = ?`, [tenantId, appId]);
    return row ? this.mapApplicationRow(row) : null;
  }

  /** Caller (service layer) is responsible for validating the record. */
  public createApplication(tenantId: string, app: ZtnaApplication): ZtnaApplication {
    const record: ZtnaApplication = { ...app, tenantId };
    this.exec(
      `INSERT INTO ztna_applications (
        id, tenant_id, name, description, protocol, host, port, internal_url, external_alias,
        sensitivity, required_posture_tier, provider_connection_id, cmdb_asset_id,
        health_status, mtls_enabled, allowed_groups, data_classification, is_active,
        created_at, updated_at, record_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id, tenantId, record.name, record.description, record.protocol,
        record.internalHostOrIp, record.internalPort,
        `${record.protocol.toLowerCase()}://${record.internalHostOrIp}:${record.internalPort}`,
        record.externalAliasUrl || record.id,
        record.sensitivity, record.requiredDevicePostureProfileId || 'UNSPECIFIED',
        record.providerConnectionId || null, record.assetId || null,
        record.healthCheckResult, 0, JSON.stringify(record.approvedGroupIds || []),
        record.dataClassification, 1, record.createdAt, record.updatedAt, JSON.stringify(record),
      ]
    );
    return record;
  }

  public updateApplication(tenantId: string, appId: string, updates: Partial<ZtnaApplication>): ZtnaApplication | null {
    const existing = this.getApplicationById(tenantId, appId);
    if (!existing) return null;
    const now = new Date().toISOString();
    const merged: ZtnaApplication = { ...existing, ...updates, id: existing.id, tenantId, updatedAt: now };
    this.exec(
      `UPDATE ztna_applications SET name = ?, description = ?, sensitivity = ?, health_status = ?,
         allowed_groups = ?, data_classification = ?, updated_at = ?, record_json = ?
       WHERE tenant_id = ? AND id = ?`,
      [
        merged.name, merged.description, merged.sensitivity, merged.healthCheckResult,
        JSON.stringify(merged.approvedGroupIds || []), merged.dataClassification, now,
        JSON.stringify(merged), tenantId, appId,
      ]
    );
    return merged;
  }

  // --------------------------------------------------------------------------
  // CONNECTORS
  // --------------------------------------------------------------------------
  public getConnectors(tenantId: string): ZtnaConnector[] {
    return this.queryRows<any>(
      `SELECT * FROM ztna_connectors WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    ).map(r => this.mapConnectorRow(r));
  }

  public getConnectorById(tenantId: string, connectorId: string): ZtnaConnector | null {
    const row = this.queryRow<any>(`SELECT * FROM ztna_connectors WHERE tenant_id = ? AND id = ?`, [tenantId, connectorId]);
    return row ? this.mapConnectorRow(row) : null;
  }

  /** Stores the connector and the SHA-256 hash of its one-time enrollment token (never the token itself). */
  public createConnector(tenantId: string, conn: ZtnaConnector, enrollmentTokenHash: string): ZtnaConnector {
    const record: ZtnaConnector = { ...conn, tenantId };
    this.exec(
      `INSERT INTO ztna_connectors (
        id, tenant_id, name, type, status, health, version, public_ip, tls_fingerprint,
        certificate_expires_at, last_heartbeat_at, metadata, created_at, updated_at, record_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id, tenantId, record.name, 'STANDALONE_CONNECTOR', record.status, 'UNKNOWN',
        record.version, record.outboundIpAddress, record.certificateThumbprint,
        record.certificateExpiresAt, record.lastHeartbeatAt,
        JSON.stringify({ enrollmentTokenSha256: enrollmentTokenHash, enrollmentTokenConsumed: false }),
        record.createdAt, record.updatedAt, JSON.stringify(record),
      ]
    );
    return record;
  }

  // --------------------------------------------------------------------------
  // IDENTITY LINKS
  // --------------------------------------------------------------------------
  public getIdentityLinks(tenantId: string): ZtnaIdentityLink[] {
    return this.queryRows<any>(
      `SELECT * FROM ztna_identity_links WHERE tenant_id = ? ORDER BY updated_at DESC`,
      [tenantId]
    ).map(r => this.mapIdentityRow(r));
  }

  public getIdentityLinkByUserId(tenantId: string, userId: string): ZtnaIdentityLink | null {
    const row = this.queryRow<any>(`SELECT * FROM ztna_identity_links WHERE tenant_id = ? AND user_id = ?`, [tenantId, userId]);
    return row ? this.mapIdentityRow(row) : null;
  }

  /** Persists a complete identity record (validated by the service layer). */
  public upsertIdentityLink(tenantId: string, link: ZtnaIdentityLink): ZtnaIdentityLink {
    const existing = this.getIdentityLinkByUserId(tenantId, link.userId);
    const now = new Date().toISOString();
    const record: ZtnaIdentityLink = { ...link, id: existing ? existing.id : link.id, tenantId, updatedAt: now };
    const suspended = record.accountStatus === 'ACTIVE' ? 0 : 1;
    if (existing) {
      this.exec(
        `UPDATE ztna_identity_links SET email = ?, risk_level = ?, risk_factors = ?, roles = ?, groups = ?,
           is_suspended = ?, last_synced_at = ?, updated_at = ?, record_json = ?
         WHERE tenant_id = ? AND user_id = ?`,
        [
          record.userEmail, record.identityRiskLevel, JSON.stringify(record.identityRiskReasons),
          JSON.stringify(record.assignedRoles), JSON.stringify(record.groups), suspended, now, now,
          JSON.stringify(record), tenantId, record.userId,
        ]
      );
    } else {
      this.exec(
        `INSERT INTO ztna_identity_links (
          id, tenant_id, user_id, email, display_name, idp_provider, external_user_id, risk_level,
          risk_factors, auth_strength, last_mfa_at, roles, groups, is_suspended, metadata,
          last_synced_at, created_at, updated_at, record_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id, tenantId, record.userId, record.userEmail, null, record.idpProvider,
          record.externalSubjectId, record.identityRiskLevel, JSON.stringify(record.identityRiskReasons),
          record.mfaEnrolled ? 'MFA_ENROLLED' : 'NO_MFA_ENROLLED', record.lastAuthenticationAt,
          JSON.stringify(record.assignedRoles), JSON.stringify(record.groups), suspended, '{}',
          now, now, now, JSON.stringify(record),
        ]
      );
    }
    return record;
  }

  // --------------------------------------------------------------------------
  // DEVICE POSTURE
  // --------------------------------------------------------------------------
  public getDevicePostures(tenantId: string): DevicePostureRecord[] {
    return this.queryRows<any>(
      `SELECT * FROM ztna_device_postures WHERE tenant_id = ? ORDER BY updated_at DESC`,
      [tenantId]
    ).map(r => this.mapDeviceRow(r));
  }

  public getDevicePostureByDeviceId(tenantId: string, deviceId: string): DevicePostureRecord | null {
    const row = this.queryRow<any>(`SELECT * FROM ztna_device_postures WHERE tenant_id = ? AND device_id = ?`, [tenantId, deviceId]);
    return row ? this.mapDeviceRow(row) : null;
  }

  /** Persists a complete, already-evaluated posture record (validated by the service layer). */
  public upsertDevicePosture(tenantId: string, posture: DevicePostureRecord): DevicePostureRecord {
    const existing = this.getDevicePostureByDeviceId(tenantId, posture.deviceId);
    const now = new Date().toISOString();
    const record: DevicePostureRecord = {
      ...posture,
      id: existing ? existing.id : posture.id,
      tenantId,
      createdAt: existing ? existing.createdAt : posture.createdAt,
      updatedAt: now,
    };
    if (existing) {
      this.exec(
        `UPDATE ztna_device_postures SET user_id = ?, device_name = ?, os_type = ?, os_version = ?,
           disk_encryption = ?, edr_health = ?, posture_status = ?, telemetry_source = ?,
           last_telemetry_at = ?, evaluated_at = ?, ttl_seconds = ?, is_stale = 0, updated_at = ?, record_json = ?
         WHERE tenant_id = ? AND device_id = ?`,
        [
          record.userId, record.deviceHostname, record.osName, record.osVersion,
          record.isEncrypted ? 1 : 0, record.endpointProtectionActive ? 'HEALTHY' : 'NOT_ACTIVE',
          record.postureStatus, record.telemetrySource, record.sourceAttestationTimestamp, now,
          record.freshnessTtlSeconds, now, JSON.stringify(record), tenantId, record.deviceId,
        ]
      );
    } else {
      this.exec(
        `INSERT INTO ztna_device_postures (
          id, tenant_id, device_id, user_id, device_name, os_type, os_version, serial_number,
          managed_by, edr_agent, edr_health, firewall_enabled, disk_encryption, biometrics_enabled,
          secure_boot_enabled, posture_score, posture_status, confidence_level, telemetry_source,
          last_telemetry_at, evaluated_at, ttl_seconds, is_stale, created_at, updated_at, record_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id, tenantId, record.deviceId, record.userId, record.deviceHostname, record.osName,
          record.osVersion, record.hardwareSerial, record.deviceType, 'UNKNOWN',
          record.endpointProtectionActive ? 'HEALTHY' : 'NOT_ACTIVE', 0, record.isEncrypted ? 1 : 0, 0, 0,
          0, record.postureStatus, record.recordSource === 'MDM_EDR_INTEGRATION' ? 'ATTESTED' : 'SUBMITTED',
          record.telemetrySource, record.sourceAttestationTimestamp, now, record.freshnessTtlSeconds, 0,
          record.createdAt, now, JSON.stringify(record),
        ]
      );
    }
    return record;
  }

  /** Updates only SKANDA-side posture status (e.g. CAE quarantine on a verified EDR event). */
  public setDevicePostureStatus(tenantId: string, deviceId: string, status: DevicePostureRecord['postureStatus'], reason: string): DevicePostureRecord | null {
    const existing = this.getDevicePostureByDeviceId(tenantId, deviceId);
    if (!existing) return null;
    const now = new Date().toISOString();
    const record: DevicePostureRecord = {
      ...existing,
      postureStatus: status,
      failedConditions: Array.from(new Set([...(existing.failedConditions || []), reason])),
      updatedAt: now,
    };
    this.exec(
      `UPDATE ztna_device_postures SET posture_status = ?, updated_at = ?, record_json = ? WHERE tenant_id = ? AND device_id = ?`,
      [status, now, JSON.stringify(record), tenantId, deviceId]
    );
    return record;
  }

  // --------------------------------------------------------------------------
  // POLICIES (versioned, rules persisted exactly as authored)
  // --------------------------------------------------------------------------
  public getPolicies(tenantId: string): ZtnaPolicy[] {
    return this.queryRows<any>(
      `SELECT * FROM ztna_policies WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    ).map(r => this.mapPolicyRow(r));
  }

  public getPolicyById(tenantId: string, policyId: string): ZtnaPolicy | null {
    const row = this.queryRow<any>(`SELECT * FROM ztna_policies WHERE tenant_id = ? AND id = ?`, [tenantId, policyId]);
    return row ? this.mapPolicyRow(row) : null;
  }

  public static hashPolicyContent(p: Pick<ZtnaPolicy, 'rules' | 'ruleCombiningAlgorithm' | 'applicationIds'>): string {
    return crypto
      .createHash('sha256')
      .update(canonicalJson({ rules: p.rules, ruleCombiningAlgorithm: p.ruleCombiningAlgorithm, applicationIds: p.applicationIds }))
      .digest('hex');
  }

  /** Inserts a new DRAFT policy. Validation of rules happens in the service layer. */
  public insertPolicy(tenantId: string, policy: ZtnaPolicy): ZtnaPolicy {
    const record: ZtnaPolicy = { ...policy, tenantId, hashSignature: ZtnaRepository.hashPolicyContent(policy) };
    this.exec(
      `INSERT INTO ztna_policies (
        id, tenant_id, name, description, priority, is_active, target_application_ids,
        identity_conditions, posture_requirements, context_conditions, decision,
        obligations, rule_logic, version, created_by, created_at, updated_at, record_json, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id, tenantId, record.name, record.description, 100,
        record.status === 'PUBLISHED' ? 1 : 0, JSON.stringify(record.applicationIds),
        '{}', '{}', '{}', 'SEE_RECORD_JSON', '{}', record.ruleCombiningAlgorithm,
        record.currentVersion, record.authorUserId, record.createdAt, record.updatedAt,
        JSON.stringify(record), record.status,
      ]
    );
    return record;
  }

  /** Persists the full policy record (lifecycle stage, rules, versions, test cases). */
  public savePolicy(tenantId: string, policy: ZtnaPolicy): ZtnaPolicy {
    const now = new Date().toISOString();
    const record: ZtnaPolicy = { ...policy, tenantId, updatedAt: now, hashSignature: ZtnaRepository.hashPolicyContent(policy) };
    this.exec(
      `UPDATE ztna_policies SET name = ?, description = ?, is_active = ?, target_application_ids = ?, rule_logic = ?,
         version = ?, status = ?, updated_at = ?, record_json = ? WHERE tenant_id = ? AND id = ?`,
      [
        record.name, record.description, record.enforcedVersion ? 1 : 0, JSON.stringify(record.applicationIds),
        record.ruleCombiningAlgorithm, record.currentVersion, record.status, now, JSON.stringify(record), tenantId, record.id,
      ]
    );
    return record;
  }

  /** Stores an immutable snapshot of a policy version (once per version; later calls are no-ops). */
  public ensurePolicyVersionSnapshot(tenantId: string, policy: ZtnaPolicy, actorUserId: string): void {
    if (this.getPolicyVersionSnapshot(tenantId, policy.id, policy.currentVersion)) return;
    const snapshot: ZtnaPolicy = { ...policy, tenantId, hashSignature: ZtnaRepository.hashPolicyContent(policy) };
    this.exec(
      `INSERT INTO ztna_policy_versions (id, tenant_id, policy_id, version_number, record_json, hash_signature, published_by, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [`polv-${crypto.randomUUID()}`, tenantId, policy.id, policy.currentVersion, JSON.stringify(snapshot), snapshot.hashSignature, actorUserId, new Date().toISOString()]
    );
  }

  public getPolicyVersionSnapshot(tenantId: string, policyId: string, version: number): ZtnaPolicy | null {
    const row = this.queryRow<any>(
      `SELECT record_json FROM ztna_policy_versions WHERE tenant_id = ? AND policy_id = ? AND version_number = ?`,
      [tenantId, policyId, version]
    );
    return row ? parseJson<ZtnaPolicy | null>(row.record_json, null) : null;
  }

  public insertPolicyTransition(tenantId: string, t: ZtnaPolicyTransition): ZtnaPolicyTransition {
    const record = { ...t, tenantId };
    this.exec(
      `INSERT INTO ztna_policy_transitions (id, tenant_id, policy_id, version, from_status, to_status, actor, at, record_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.id, tenantId, record.policyId, record.version, record.fromStatus, record.toStatus, record.actorUserId, record.at, JSON.stringify(record)]
    );
    return record;
  }

  public getPolicyTransitions(tenantId: string, policyId: string): ZtnaPolicyTransition[] {
    return this.queryRows<any>(
      `SELECT record_json FROM ztna_policy_transitions WHERE tenant_id = ? AND policy_id = ? ORDER BY at DESC, rowid DESC`,
      [tenantId, policyId]
    ).map(r => parseJson<ZtnaPolicyTransition>(r.record_json, null as any)).filter(Boolean);
  }

  public getPolicyVersions(tenantId: string, policyId: string): ZtnaPolicyVersion[] {
    return this.queryRows<any>(
      `SELECT * FROM ztna_policy_versions WHERE tenant_id = ? AND policy_id = ? ORDER BY version_number DESC`,
      [tenantId, policyId]
    ).map(r => {
      const p = parseJson<ZtnaPolicy>(r.record_json, null as any);
      return {
        id: r.id,
        policyId: r.policy_id,
        tenantId: r.tenant_id,
        versionNumber: r.version_number,
        rules: p?.rules || [],
        ruleCombiningAlgorithm: p?.ruleCombiningAlgorithm || 'DENY_OVERRIDES',
        publishedByUserId: r.published_by,
        publishedAt: r.published_at,
        hashSignature: r.hash_signature,
        changeSummary: '',
      };
    });
  }

  // --------------------------------------------------------------------------
  // SESSIONS
  // --------------------------------------------------------------------------
  public getSessions(tenantId: string, filter?: { state?: string; userId?: string; deviceId?: string; applicationId?: string }): ZtnaSession[] {
    let sql = `SELECT * FROM ztna_sessions WHERE tenant_id = ?`;
    const params: any[] = [tenantId];
    if (filter?.state) { sql += ` AND state = ?`; params.push(filter.state); }
    if (filter?.userId) { sql += ` AND user_id = ?`; params.push(filter.userId); }
    if (filter?.deviceId) { sql += ` AND device_id = ?`; params.push(filter.deviceId); }
    if (filter?.applicationId) { sql += ` AND application_id = ?`; params.push(filter.applicationId); }
    sql += ` ORDER BY last_active_at DESC`;
    return this.queryRows<any>(sql, params).map(r => this.mapSessionRow(r));
  }

  public getSessionById(tenantId: string, sessionId: string): ZtnaSession | null {
    const row = this.queryRow<any>(`SELECT * FROM ztna_sessions WHERE tenant_id = ? AND id = ?`, [tenantId, sessionId]);
    return row ? this.mapSessionRow(row) : null;
  }

  /**
   * Records a session observed at a provider (provider sync / tests). All identifying
   * fields are mandatory: nothing is defaulted or invented.
   */
  public createSession(tenantId: string, s: Omit<ZtnaSession, 'tenantId' | 'createdAt' | 'id' | 'lastEvaluatedAt' | 'sessionRiskLevel' | 'enforcementStatus'> & { id?: string; enforcementStatus?: ZtnaSession['enforcementStatus'] }): ZtnaSession {
    const required: Array<keyof typeof s> = ['subjectUserId', 'subjectUserEmail', 'applicationId', 'applicationName', 'providerType', 'externalProviderSessionId', 'sourceIp', 'startedAt', 'expiresAt'];
    for (const k of required) {
      if (s[k] === undefined || s[k] === null || s[k] === '') {
        throw new ZtnaError('VALIDATION_ERROR', `Session field '${String(k)}' is required`);
      }
    }
    const now = new Date().toISOString();
    const record: ZtnaSession = {
      ...s,
      id: s.id || `sess-${crypto.randomUUID()}`,
      tenantId,
      sessionRiskLevel: s.sessionRiskScore < 25 ? 'LOW' : s.sessionRiskScore < 60 ? 'MEDIUM' : s.sessionRiskScore < 85 ? 'HIGH' : 'CRITICAL',
      lastEvaluatedAt: now,
      enforcementStatus: s.enforcementStatus || 'NOT_REQUESTED',
      createdAt: now,
      updatedAt: now,
    };
    this.exec(
      `INSERT INTO ztna_sessions (
        id, tenant_id, session_token, user_id, user_email, user_display_name, device_id,
        application_id, application_name, provider_connection_id, provider_session_id, client_ip,
        egress_ip, geo_country, geo_city, authenticated_at, expires_at, last_active_at, state,
        current_risk_score, posture_status, restriction_reason, revocation_status,
        confirmed_revocation_at, created_at, updated_at, record_json, provider_type, enforcement_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id, tenantId, `${record.providerType}:${record.externalProviderSessionId}`, record.subjectUserId,
        record.subjectUserEmail, null, record.deviceId || '', record.applicationId, record.applicationName,
        null, record.externalProviderSessionId, record.sourceIp, null, record.sourceCountry || null, null,
        record.startedAt, record.expiresAt, record.lastActivityAt || now, record.state,
        record.sessionRiskScore, 'UNVERIFIED', null, record.enforcementStatus, null, now, now,
        JSON.stringify(record), record.providerType, record.enforcementStatus,
      ]
    );
    return record;
  }

  /**
   * Updates session enforcement bookkeeping. `state` is only changed when explicitly
   * supplied — callers pass a terminal state ONLY after provider confirmation.
   */
  public updateSessionEnforcement(
    tenantId: string,
    sessionId: string,
    update: { state?: ZtnaSession['state']; enforcementStatus: ZtnaSession['enforcementStatus']; reason?: string; actionId?: string; failureReason?: string }
  ): ZtnaSession | null {
    const existing = this.getSessionById(tenantId, sessionId);
    if (!existing) return null;
    const now = new Date().toISOString();
    const record: ZtnaSession = {
      ...existing,
      state: update.state || existing.state,
      enforcementStatus: update.enforcementStatus,
      enforcementActionId: update.actionId || existing.enforcementActionId,
      enforcementFailureReason: update.failureReason,
      lastEvaluatedAt: now,
      updatedAt: now,
    };
    const terminal = record.state === 'REVOKED' || record.state === 'TERMINATED';
    this.exec(
      `UPDATE ztna_sessions SET state = ?, restriction_reason = ?, revocation_status = ?, enforcement_status = ?,
         confirmed_revocation_at = ?, updated_at = ?, record_json = ?
       WHERE tenant_id = ? AND id = ?`,
      [
        record.state, update.reason || null, record.enforcementStatus, record.enforcementStatus,
        terminal && update.state ? now : null, now, JSON.stringify(record), tenantId, sessionId,
      ]
    );
    return record;
  }

  // --------------------------------------------------------------------------
  // ACCESS REQUESTS & JIT
  // --------------------------------------------------------------------------
  public getAccessRequests(tenantId: string): ZtnaAccessRequest[] {
    return this.queryRows<any>(
      `SELECT * FROM ztna_access_requests WHERE tenant_id = ? ORDER BY requested_at DESC`,
      [tenantId]
    ).map(r => this.mapAccessRequestRow(r));
  }

  public getAccessRequestById(tenantId: string, requestId: string): ZtnaAccessRequest | null {
    const row = this.queryRow<any>(`SELECT * FROM ztna_access_requests WHERE tenant_id = ? AND id = ?`, [tenantId, requestId]);
    return row ? this.mapAccessRequestRow(row) : null;
  }

  public insertAccessRequest(tenantId: string, req: ZtnaAccessRequest): ZtnaAccessRequest {
    const record: ZtnaAccessRequest = { ...req, tenantId };
    this.exec(
      `INSERT INTO ztna_access_requests (
        id, tenant_id, request_number, applicant_user_id, applicant_email, applicant_type,
        sponsor_user_id, sponsor_email, target_application_id, justification, validity_hours,
        requested_at, approved_by, approved_at, status, rejection_reason, provider_sync_status,
        expires_at, created_at, updated_at, record_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id, tenantId, record.requestNumber, record.applicantUserId, record.applicantEmail,
        record.applicantType, record.sponsorUserId || null, record.sponsorEmail || null,
        record.targetApplicationId, record.justification, record.requestedDurationHours,
        record.requestedAt, null, null, record.status, null, record.providerSyncStatus || null,
        null, record.createdAt, record.updatedAt, JSON.stringify(record),
      ]
    );
    return record;
  }

  /** Persists a full access-request record after a validated state transition. */
  public saveAccessRequest(tenantId: string, req: ZtnaAccessRequest): ZtnaAccessRequest {
    const now = new Date().toISOString();
    const record: ZtnaAccessRequest = { ...req, tenantId, updatedAt: now };
    this.exec(
      `UPDATE ztna_access_requests SET status = ?, approved_by = ?, approved_at = ?, rejection_reason = ?,
         provider_sync_status = ?, expires_at = ?, updated_at = ?, record_json = ?
       WHERE tenant_id = ? AND id = ?`,
      [
        record.status, record.securityApprovedBy || null, record.securityApprovedAt || null,
        record.rejectionReason || null, record.providerSyncStatus || null, record.expiresAt || null,
        now, JSON.stringify(record), tenantId, record.id,
      ]
    );
    return record;
  }

  // --------------------------------------------------------------------------
  // DECISIONS
  // --------------------------------------------------------------------------
  public recordDecision(tenantId: string, decision: ZtnaAccessDecision): void {
    if (decision.isSimulation) {
      throw new ZtnaError('VALIDATION_ERROR', 'Simulated decisions must never be written to the decision ledger');
    }
    this.exec(
      `INSERT INTO ztna_decisions (
        id, tenant_id, request_id, subject_user_id, application_id, evaluated_policy_ids,
        matched_policy_id, decision, decision_reasons, obligations_applied, evaluation_duration_ms,
        risk_snapshot, evaluated_at, record_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        decision.decisionId, tenantId, decision.correlationId, decision.subjectUserId, decision.applicationId,
        JSON.stringify([decision.policyId]), decision.policyId, decision.decision,
        JSON.stringify(decision.reasons), JSON.stringify(decision.obligations),
        decision.evaluationLatencyMs, JSON.stringify(decision.evaluatedContext), decision.evaluatedAt,
        JSON.stringify({ ...decision, tenantId }),
      ]
    );
  }

  public getDecisions(tenantId: string, limit: number = 50): ZtnaAccessDecision[] {
    const safeLimit = Math.min(Math.max(Math.floor(Number(limit) || 50), 1), 500);
    return this.queryRows<any>(
      `SELECT * FROM ztna_decisions WHERE tenant_id = ? ORDER BY evaluated_at DESC LIMIT ?`,
      [tenantId, safeLimit]
    ).map(r => {
      const rec = parseJson<ZtnaAccessDecision | null>(r.record_json, null);
      if (rec) return { ...rec, tenantId: r.tenant_id };
      return {
        decisionId: r.id,
        correlationId: r.request_id,
        tenantId: r.tenant_id,
        subjectUserId: r.subject_user_id,
        applicationId: r.application_id,
        policyId: r.matched_policy_id || 'NONE',
        policyVersion: 0,
        engineVersion: 'LEGACY_UNVERIFIED',
        decision: r.decision,
        obligations: parseJson(r.obligations_applied, {}),
        reasons: parseJson(r.decision_reasons, []),
        machineReadableCode: `DEC_${r.decision}`,
        evaluatedContext: parseJson(r.risk_snapshot, {} as any),
        evaluationLatencyMs: r.evaluation_duration_ms,
        evaluatedAt: r.evaluated_at,
        expiresAt: r.evaluated_at,
      };
    });
  }

  /** Recorded (non-simulated) decisions since a time, oldest first (for what-if replay). */
  public getDecisionsSince(tenantId: string, sinceIso: string, limit: number): ZtnaAccessDecision[] {
    const safe = Math.min(Math.max(Math.floor(limit) || 1, 1), 5000);
    return this.queryRows<any>(
      `SELECT record_json FROM ztna_decisions WHERE tenant_id = ? AND evaluated_at >= ? AND record_json IS NOT NULL ORDER BY evaluated_at DESC LIMIT ?`,
      [tenantId, sinceIso, safe]
    ).map(r => parseJson<ZtnaAccessDecision | null>(r.record_json, null)).filter((d): d is ZtnaAccessDecision => !!d && !d.isSimulation);
  }

  // --------------------------------------------------------------------------
  // SECURITY EVENTS
  // --------------------------------------------------------------------------
  public hasSecurityEvent(tenantId: string, idempotencyKey: string): boolean {
    return !!this.queryRow<any>(
      `SELECT id FROM ztna_security_events WHERE tenant_id = ? AND idempotency_key = ?`,
      [tenantId, idempotencyKey]
    );
  }

  /** Returns false when the (tenant, idempotency key) pair already exists. */
  public recordSecurityEvent(tenantId: string, event: ZtnaSecurityEvent): boolean {
    this.assertWritable();
    const res = sqliteManager.execute(
      `INSERT OR IGNORE INTO ztna_security_events (
        id, event_id, tenant_id, idempotency_key, event_type, subject_user_id,
        device_id, application_id, session_id, severity, source, timestamp,
        signature_verified, payload, processed, cae_result, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(), event.eventId, tenantId, event.idempotencyKey, event.eventType,
        event.subjectUserId || null, event.deviceId || null, event.applicationId || null,
        event.sessionId || null, event.severity, event.source, event.timestamp,
        event.signatureVerified ? 1 : 0, JSON.stringify(event.payload || {}), event.processed ? 1 : 0,
        JSON.stringify(event.continuousAccessEvaluationResult || {}), new Date().toISOString(),
      ]
    );
    return Number(res.changes) > 0;
  }

  public markSecurityEventProcessed(tenantId: string, eventId: string, result: ZtnaSecurityEvent['continuousAccessEvaluationResult']): void {
    this.exec(
      `UPDATE ztna_security_events SET processed = 1, cae_result = ? WHERE tenant_id = ? AND event_id = ?`,
      [JSON.stringify(result || {}), tenantId, eventId]
    );
  }

  public getSecurityEvents(tenantId: string, limit: number = 50): ZtnaSecurityEvent[] {
    const safeLimit = Math.min(Math.max(Math.floor(Number(limit) || 50), 1), 500);
    return this.queryRows<any>(
      `SELECT * FROM ztna_security_events WHERE tenant_id = ? ORDER BY timestamp DESC LIMIT ?`,
      [tenantId, safeLimit]
    ).map(r => ({
      eventId: r.event_id,
      tenantId: r.tenant_id,
      idempotencyKey: r.idempotency_key,
      eventType: r.event_type,
      subjectUserId: r.subject_user_id,
      deviceId: r.device_id,
      applicationId: r.application_id,
      sessionId: r.session_id,
      severity: r.severity,
      source: r.source,
      timestamp: r.timestamp,
      signatureVerified: r.signature_verified === 1,
      payload: parseJson(r.payload, {}),
      processed: r.processed === 1,
      continuousAccessEvaluationResult: parseJson(r.cae_result, undefined as any),
    }));
  }

  // --------------------------------------------------------------------------
  // PROVIDER CONNECTIONS (no fabricated defaults)
  // --------------------------------------------------------------------------
  public getProviderConnections(tenantId: string): ZtnaProviderConnection[] {
    return this.queryRows<any>(
      `SELECT * FROM ztna_provider_connections WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    ).map(r => {
      const config = parseJson<any>(r.config, {});
      return {
        id: r.id,
        tenantId: r.tenant_id,
        providerType: r.provider_type,
        name: r.name,
        status: r.status,
        apiEndpoint: config.apiEndpoint ?? null,
        credentialVaultKey: config.vaultKey ?? null,
        tenantExternalIdentifier: config.externalId ?? null,
        capabilityManifest: null,
        isEnabled: r.is_enabled === 1,
        lastSyncAt: r.last_sync_at || null,
        lastHeartbeatAt: null,
        isProductionReady: false,
        circuitBreakerTripped: false,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
  }

  public getActiveProviderConnection(tenantId: string, providerType: ZtnaProviderType): ZtnaProviderConnection | null {
    return this.getProviderConnections(tenantId).find(
      c => c.providerType === providerType && c.isEnabled !== false && c.status === 'ACTIVE'
    ) || null;
  }

  /** Registers a provider connection. Credentials are referenced by vault key only, never stored in plaintext. */
  public upsertProviderConnection(tenantId: string, conn: { id?: string; providerType: ZtnaProviderType; name: string; apiEndpoint: string; vaultKey: string; externalId: string; status: ZtnaProviderConnection['status']; isEnabled: boolean }): ZtnaProviderConnection {
    const now = new Date().toISOString();
    const id = conn.id || `prov-${crypto.randomUUID()}`;
    this.exec(
      `INSERT INTO ztna_provider_connections (id, tenant_id, provider_type, name, is_enabled, config, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(tenant_id, provider_type, name) DO UPDATE SET is_enabled = excluded.is_enabled,
         config = excluded.config, status = excluded.status, updated_at = excluded.updated_at`,
      [id, tenantId, conn.providerType, conn.name, conn.isEnabled ? 1 : 0,
        JSON.stringify({ apiEndpoint: conn.apiEndpoint, vaultKey: conn.vaultKey, externalId: conn.externalId }),
        conn.status, now, now]
    );
    return this.getProviderConnections(tenantId).find(c => c.providerType === conn.providerType && c.name === conn.name)!;
  }

  // --------------------------------------------------------------------------
  // FEATURE FLAGS (persisted per tenant)
  // --------------------------------------------------------------------------
  public getFeatureFlagsRow(tenantId: string): { flags: Record<string, unknown>; updatedBy: string; updatedAt: string } | null {
    const row = this.queryRow<any>(`SELECT * FROM ztna_feature_flags WHERE tenant_id = ?`, [tenantId]);
    if (!row) return null;
    return { flags: parseJson(row.flags_json, {}), updatedBy: row.updated_by, updatedAt: row.updated_at };
  }

  public saveFeatureFlagsRow(tenantId: string, flags: Record<string, unknown>, updatedBy: string): void {
    const now = new Date().toISOString();
    this.exec(
      `INSERT INTO ztna_feature_flags (tenant_id, flags_json, updated_by, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(tenant_id) DO UPDATE SET flags_json = excluded.flags_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
      [tenantId, JSON.stringify(flags), updatedBy, now]
    );
  }

  public getTenantsWithFeatureFlags(): string[] {
    return this.queryRows<any>(`SELECT tenant_id FROM ztna_feature_flags`, []).map(r => r.tenant_id);
  }

  // --------------------------------------------------------------------------
  // ENFORCEMENT ACTIONS & DRIFT FINDINGS
  // --------------------------------------------------------------------------
  public insertEnforcementAction(tenantId: string, a: ZtnaEnforcementAction): ZtnaEnforcementAction {
    const record = { ...a, tenantId, updatedAt: a.updatedAt || a.requestedAt };
    this.exec(
      `INSERT INTO ztna_enforcement_actions (id, tenant_id, session_id, subject_user_id, provider_type, action_type, status, requested_at, confirmed_at, record_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [record.actionId, tenantId, record.sessionId || null, record.subjectUserId || null, record.providerType || null,
        record.actionType, record.status, record.requestedAt, record.confirmedAt || null, JSON.stringify(record), record.updatedAt]
    );
    return record;
  }

  public saveEnforcementAction(tenantId: string, a: ZtnaEnforcementAction): ZtnaEnforcementAction {
    const now = new Date().toISOString();
    const record = { ...a, tenantId, updatedAt: now };
    this.exec(
      `UPDATE ztna_enforcement_actions SET status = ?, confirmed_at = ?, record_json = ?, updated_at = ? WHERE tenant_id = ? AND id = ?`,
      [record.status, record.confirmedAt || null, JSON.stringify(record), now, tenantId, record.actionId]
    );
    return record;
  }

  public getEnforcementActions(tenantId: string, filter?: { status?: string; sessionId?: string; sinceIso?: string; limit?: number }): ZtnaEnforcementAction[] {
    let sql = `SELECT record_json FROM ztna_enforcement_actions WHERE tenant_id = ?`;
    const params: any[] = [tenantId];
    if (filter?.status) { sql += ` AND status = ?`; params.push(filter.status); }
    if (filter?.sessionId) { sql += ` AND session_id = ?`; params.push(filter.sessionId); }
    if (filter?.sinceIso) { sql += ` AND requested_at >= ?`; params.push(filter.sinceIso); }
    sql += ` ORDER BY requested_at DESC LIMIT ?`;
    params.push(Math.min(Math.max(Math.floor(filter?.limit || 200), 1), 5000));
    return this.queryRows<any>(sql, params).map(r => parseJson<ZtnaEnforcementAction>(r.record_json, null as any)).filter(Boolean);
  }

  public getEnforcementActionById(tenantId: string, actionId: string): ZtnaEnforcementAction | null {
    const row = this.queryRow<any>(`SELECT record_json FROM ztna_enforcement_actions WHERE tenant_id = ? AND id = ?`, [tenantId, actionId]);
    return row ? parseJson<ZtnaEnforcementAction>(row.record_json, null as any) : null;
  }

  public insertDriftFinding(tenantId: string, f: ZtnaDriftFinding): ZtnaDriftFinding {
    const record = { ...f, tenantId };
    this.exec(
      `INSERT INTO ztna_drift_findings (id, tenant_id, finding_type, status, record_json, detected_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [record.id, tenantId, record.findingType, record.status, JSON.stringify(record), record.detectedAt]
    );
    return record;
  }

  public getDriftFindings(tenantId: string, status?: 'OPEN' | 'RESOLVED'): ZtnaDriftFinding[] {
    const rows = status
      ? this.queryRows<any>(`SELECT record_json FROM ztna_drift_findings WHERE tenant_id = ? AND status = ? ORDER BY detected_at DESC`, [tenantId, status])
      : this.queryRows<any>(`SELECT record_json FROM ztna_drift_findings WHERE tenant_id = ? ORDER BY detected_at DESC`, [tenantId]);
    return rows.map(r => parseJson<ZtnaDriftFinding>(r.record_json, null as any)).filter(Boolean);
  }

  // --------------------------------------------------------------------------
  // OVERVIEW KPIS (all computed from stored data; no constants)
  // --------------------------------------------------------------------------
  public getOverviewKpis(tenantId: string): ZtnaOverviewKpis {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const count = (sql: string, params: unknown[]) => Number(this.queryRow<{ cnt: number }>(sql, params)?.cnt || 0);

    const devices = this.getDevicePostures(tenantId);
    const nowMs = Date.now();
    const isFreshCompliant = (d: DevicePostureRecord) => {
      const age = (nowMs - new Date(d.sourceAttestationTimestamp).getTime()) / 1000;
      return d.postureStatus === 'COMPLIANT' && Number.isFinite(age) && age <= d.freshnessTtlSeconds;
    };
    const verifiedDevices = devices.filter(isFreshCompliant).length;
    const latencies = this.queryRows<{ ms: number }>(
      `SELECT evaluation_duration_ms AS ms FROM ztna_decisions WHERE tenant_id = ? AND evaluated_at >= ?`,
      [tenantId, since]
    ).map(r => Number(r.ms));
    const heartbeatCutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    return {
      protectedApplications: count(`SELECT COUNT(*) AS cnt FROM ztna_applications WHERE tenant_id = ?`, [tenantId]),
      activeSessions: count(`SELECT COUNT(*) AS cnt FROM ztna_sessions WHERE tenant_id = ? AND state = 'ACTIVE'`, [tenantId]),
      activeUsers: count(`SELECT COUNT(DISTINCT user_id) AS cnt FROM ztna_sessions WHERE tenant_id = ? AND state = 'ACTIVE'`, [tenantId]),
      verifiedDevices,
      untrustedDevices: devices.length - verifiedDevices,
      accessRequests24h: count(`SELECT COUNT(*) AS cnt FROM ztna_access_requests WHERE tenant_id = ? AND requested_at >= ?`, [tenantId, since]),
      grantedRequests24h: count(`SELECT COUNT(*) AS cnt FROM ztna_access_requests WHERE tenant_id = ? AND status IN ('APPROVED','PROVISIONED') AND approved_at >= ?`, [tenantId, since]),
      deniedRequests24h: count(`SELECT COUNT(*) AS cnt FROM ztna_access_requests WHERE tenant_id = ? AND status = 'REJECTED' AND updated_at >= ?`, [tenantId, since]),
      highRiskAttempts24h: count(`SELECT COUNT(*) AS cnt FROM ztna_security_events WHERE tenant_id = ? AND severity IN ('HIGH','CRITICAL') AND timestamp >= ?`, [tenantId, since]),
      activeSecurityIncidents: null,
      connectedGateways: count(`SELECT COUNT(*) AS cnt FROM ztna_connectors WHERE tenant_id = ? AND status = 'ONLINE' AND last_heartbeat_at >= ?`, [tenantId, heartbeatCutoff]),
      policyViolations24h: count(`SELECT COUNT(*) AS cnt FROM ztna_decisions WHERE tenant_id = ? AND decision = 'DENY' AND evaluated_at >= ?`, [tenantId, since]),
      p95EvaluationLatencyMs: percentile(latencies, 95),
      decisionsMeasured24h: latencies.length,
      computedAt: new Date().toISOString(),
    };
  }

  // --------------------------------------------------------------------------
  // ROW MAPPERS — record_json is authoritative; legacy rows are marked unverified
  // and never fabricate values.
  // --------------------------------------------------------------------------
  private mapApplicationRow(r: any): ZtnaApplication {
    const rec = parseJson<ZtnaApplication | null>(r.record_json, null);
    if (rec) return { ...rec, id: r.id, tenantId: r.tenant_id };
    return {
      id: r.id,
      tenantId: r.tenant_id,
      assetId: r.cmdb_asset_id || undefined,
      name: r.name,
      description: r.description || '',
      resourceType: 'INTERNAL_WEB_APP',
      environment: 'PRODUCTION',
      internalHostOrIp: r.host,
      internalPort: r.port,
      protocol: r.protocol,
      externalAliasUrl: r.external_alias,
      sensitivity: r.sensitivity,
      dataClassification: 'UNCLASSIFIED',
      businessOwner: 'UNASSIGNED',
      technicalOwner: 'UNASSIGNED',
      department: 'UNASSIGNED',
      providerConnectionId: r.provider_connection_id || '',
      assignedConnectorIds: [],
      requiredIdentityAssurance: 'MFA_REQUIRED',
      requiredDevicePostureProfileId: r.required_posture_tier,
      approvedGroupIds: parseJson(r.allowed_groups, []),
      enforcementStatus: 'UNVERIFIED',
      lastHealthCheckAt: null,
      healthCheckResult: 'UNKNOWN',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapConnectorRow(r: any): ZtnaConnector {
    const rec = parseJson<ZtnaConnector | null>(r.record_json, null);
    if (rec) return { ...rec, id: r.id, tenantId: r.tenant_id, status: r.status, lastHeartbeatAt: r.last_heartbeat_at || rec.lastHeartbeatAt || null };
    return {
      id: r.id,
      tenantId: r.tenant_id,
      providerConnectionId: '',
      name: r.name,
      version: r.version,
      deploymentLocation: 'UNKNOWN',
      hostPlatform: 'LINUX_CONTAINER',
      // Legacy rows were created as ONLINE without any heartbeat; never report that as online.
      status: r.last_heartbeat_at ? r.status : 'PENDING_ENROLLMENT',
      outboundIpAddress: r.public_ip || null,
      isMutualTlsActive: false,
      certificateThumbprint: r.tls_fingerprint || null,
      certificateExpiresAt: r.certificate_expires_at || null,
      lastHeartbeatAt: r.last_heartbeat_at || null,
      activeWorkloadCount: 0,
      cpuUtilizationPercent: null,
      memoryUtilizationPercent: null,
      enrolledBy: 'UNKNOWN',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapIdentityRow(r: any): ZtnaIdentityLink {
    const rec = parseJson<ZtnaIdentityLink | null>(r.record_json, null);
    if (rec) return { ...rec, id: r.id, tenantId: r.tenant_id };
    return {
      id: r.id,
      tenantId: r.tenant_id,
      userId: r.user_id,
      userEmail: r.email,
      idpProvider: r.idp_provider,
      externalSubjectId: r.external_user_id || '',
      // Legacy rows cannot distinguish SUSPENDED from TERMINATED: anything flagged is treated as SUSPENDED.
      accountStatus: r.is_suspended === 1 ? 'SUSPENDED' : 'ACTIVE',
      mfaEnrolled: false,
      mfaMethods: [],
      lastAuthenticationAt: r.last_mfa_at || null,
      currentRiskScore: 100,
      identityRiskLevel: r.risk_level || 'HIGH',
      identityRiskReasons: [...parseJson<string[]>(r.risk_factors, []), 'LEGACY_UNVERIFIED: record predates verified identity sync'],
      assignedRoles: parseJson(r.roles, []),
      groups: parseJson(r.groups, []),
      isPrivileged: false,
      recordSource: 'LEGACY_UNVERIFIED',
      updatedAt: r.updated_at,
    };
  }

  private mapDeviceRow(r: any): DevicePostureRecord {
    const rec = parseJson<DevicePostureRecord | null>(r.record_json, null);
    if (rec) return { ...rec, id: r.id, tenantId: r.tenant_id };
    return {
      id: r.id,
      tenantId: r.tenant_id,
      deviceId: r.device_id,
      hardwareSerial: r.serial_number || '',
      userId: r.user_id || '',
      deviceHostname: r.device_name,
      osName: r.os_type,
      osVersion: r.os_version,
      deviceType: 'BYOD',
      telemetrySource: r.telemetry_source,
      sourceAttestationTimestamp: r.last_telemetry_at || r.updated_at,
      freshnessTtlSeconds: r.ttl_seconds,
      isStale: r.is_stale === 1,
      isEncrypted: false,
      endpointProtectionActive: false,
      edrAgentVersion: null,
      edrDefinitionFresh: false,
      patchLevelDaysOld: null,
      jailbrokenOrRooted: r.posture_status === 'QUARANTINED',
      // Legacy statuses (e.g. VERIFIED_HEALTHY from table defaults) were never attested.
      postureStatus: r.posture_status === 'QUARANTINED' ? 'QUARANTINED' : 'UNVERIFIED',
      failedConditions: ['LEGACY_UNVERIFIED: posture record predates attested telemetry ingestion'],
      recordSource: 'LEGACY_UNVERIFIED',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapPolicyRow(r: any): ZtnaPolicy {
    const rec = parseJson<ZtnaPolicy | null>(r.record_json, null);
    if (rec) {
      const status = ((r.status as ZtnaPolicy['status']) || rec.status);
      // Pre-lifecycle rows: PUBLISHED behaves as ENFORCE of the current version.
      if (status === 'PUBLISHED') return { ...rec, id: r.id, tenantId: r.tenant_id, status: 'ENFORCE', enforcedVersion: rec.enforcedVersion ?? rec.currentVersion };
      return { ...rec, id: r.id, tenantId: r.tenant_id, status };
    }
    // Legacy rows never persisted their rules; they are surfaced but never evaluated.
    return {
      id: r.id,
      tenantId: r.tenant_id,
      name: r.name,
      description: r.description || '',
      applicationIds: parseJson(r.target_application_ids, []),
      currentVersion: r.version,
      status: 'DRAFT',
      ruleCombiningAlgorithm: 'DENY_OVERRIDES',
      authorUserId: r.created_by,
      hashSignature: '',
      rules: [],
      legacyUnverified: true,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapSessionRow(r: any): ZtnaSession {
    const rec = parseJson<ZtnaSession | null>(r.record_json, null);
    if (rec) {
      return {
        ...rec,
        id: r.id,
        tenantId: r.tenant_id,
        state: r.state,
        enforcementStatus: (r.enforcement_status as ZtnaSession['enforcementStatus']) || rec.enforcementStatus,
      };
    }
    return {
      id: r.id,
      tenantId: r.tenant_id,
      subjectUserId: r.user_id,
      subjectUserEmail: r.user_email,
      applicationId: r.application_id,
      applicationName: r.application_name,
      providerType: (r.provider_type as ZtnaProviderType) || ('UNKNOWN' as ZtnaProviderType),
      externalProviderSessionId: r.provider_session_id || r.session_token,
      deviceId: r.device_id || undefined,
      deviceHostname: undefined,
      sourceIp: r.client_ip,
      sourceCountry: r.geo_country || 'UNKNOWN',
      state: r.state,
      authMethod: 'UNKNOWN',
      mfaVerified: false,
      startedAt: r.authenticated_at,
      lastActivityAt: r.last_active_at,
      expiresAt: r.expires_at,
      sessionRiskScore: r.current_risk_score,
      sessionRiskLevel: r.current_risk_score < 25 ? 'LOW' : r.current_risk_score < 60 ? 'MEDIUM' : 'HIGH',
      lastEvaluatedAt: r.updated_at,
      // Legacy rows defaulted to ENFORCEMENT_CONFIRMED without any provider call; do not repeat that claim.
      enforcementStatus: r.revocation_status === 'NONE' || !r.revocation_status ? 'NOT_REQUESTED' : 'ENFORCEMENT_UNSUPPORTED',
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  private mapAccessRequestRow(r: any): ZtnaAccessRequest {
    const rec = parseJson<ZtnaAccessRequest | null>(r.record_json, null);
    if (rec) return { ...rec, id: r.id, tenantId: r.tenant_id };
    return {
      id: r.id,
      tenantId: r.tenant_id,
      requestNumber: r.request_number,
      applicantUserId: r.applicant_user_id,
      applicantEmail: r.applicant_email,
      applicantType: r.applicant_type,
      sponsorUserId: r.sponsor_user_id,
      sponsorEmail: r.sponsor_email,
      targetApplicationId: r.target_application_id,
      targetApplicationName: '',
      justification: r.justification,
      requestedDurationHours: r.validity_hours,
      devicePostureRequired: true,
      status: r.status,
      requestedAt: r.requested_at,
      approvedBy: r.approved_by,
      approvedAt: r.approved_at,
      rejectionReason: r.rejection_reason,
      expiresAt: r.expires_at,
      providerSyncStatus: r.provider_sync_status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }
}

export const ztnaRepository = ZtnaRepository.getInstance();
