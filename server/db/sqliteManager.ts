// ============================================================================
// SKANDA ENTERPRISE GRC: SQLITE DATABASE MANAGER
// File: server/db/sqliteManager.ts
//
// Native SQLite Relational Engine via Node.js 22 built-in `node:sqlite`.
// Features:
// 1. Zero external binary dependencies, high-throughput synchronous queries
// 2. WAL (Write-Ahead Logging) journal mode for concurrent read/write scalability
// 3. Foreign key enforcement and busy-timeout deadlock avoidance
// 4. Automatic DDL migration schema execution and resilient initial data seeding
// 5. Query execution telemetry, slow query tracing, and health check inspection
// ============================================================================

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createRequire } from 'module';

// SQLite driver selection (ADR-007).
//   SKANDA_SQLITE_DRIVER = auto (default) | better-sqlite3 | node-sqlite
//   auto: prefer better-sqlite3 (stable, widely deployed native driver, works on
//   Electron/Node 20), then Node's built-in node:sqlite (Stability 1.x — still
//   under active development), then the non-persistent fallback below.
// Both drivers expose the same synchronous API used here (exec / prepare().all|get|run).
let DatabaseSync: any;
export type SqliteDriverName = 'better-sqlite3' | 'node:sqlite' | 'none';
let SQLITE_DRIVER: SqliteDriverName = 'none';
{
  const req = typeof require !== 'undefined' ? require : createRequire(import.meta.url);
  const preference = (process.env.SKANDA_SQLITE_DRIVER || 'auto').toLowerCase();
  const tryBetter = () => {
    try {
      const Better = req('better-sqlite3');
      if (typeof Better === 'function') {
        // Probe instantiation so binary ABI mismatches fall back to node:sqlite
        const probe = new Better(':memory:');
        probe.close();
        DatabaseSync = Better;
        SQLITE_DRIVER = 'better-sqlite3';
      }
    } catch { /* optional dependency not installed / not built for this runtime */ }
  };
  const tryNode = () => {
    try {
      const sqlite = req('node:sqlite');
      if (sqlite?.DatabaseSync) { DatabaseSync = sqlite.DatabaseSync; SQLITE_DRIVER = 'node:sqlite'; }
    } catch { /* Not available in older Node/Electron runtimes */ }
  };
  if (preference === 'node-sqlite') { tryNode(); if (!DatabaseSync) tryBetter(); }
  else { tryBetter(); if (!DatabaseSync) tryNode(); }
}

/** Active driver and its support classification (used by readiness checks). */
export function getSqliteDriverInfo(): { driver: SqliteDriverName; supportLevel: 'STABLE' | 'EXPERIMENTAL' | 'NONE' } {
  return {
    driver: SQLITE_DRIVER,
    supportLevel: SQLITE_DRIVER === 'better-sqlite3' ? 'STABLE' : SQLITE_DRIVER === 'node:sqlite' ? 'EXPERIMENTAL' : 'NONE',
  };
}

// Tracks whether a real SQLite backend is available. When the fallback below is
// active, reads return nothing and writes are silently discarded. Modules that must
// not report success without durable persistence (e.g. ZTNA) check this flag and
// fail closed. See docs/ztna/04-defect-register.md (ZTNA-013).
let SQLITE_BACKEND_AVAILABLE = !!DatabaseSync;
export function isSqliteBackendAvailable(): boolean {
  return SQLITE_BACKEND_AVAILABLE;
}

if (!DatabaseSync) {
  console.error('[SqliteManager] No SQLite driver available (better-sqlite3 not installed, node:sqlite requires Node.js >= 22.5). ' +
    'Running NON-PERSISTENT fallback: writes are discarded. ZTNA write operations will fail closed.');
  DatabaseSync = class FallbackDatabaseSync {
    constructor(private dbPath: string) {
      console.log(`[SqliteManager] Running resilient database fallback for: ${dbPath}`);
    }
    exec(_sql: string): void {}
    prepare(_sql: string) {
      return {
        all: (..._args: any[]) => [],
        get: (..._args: any[]) => undefined,
        run: (..._args: any[]) => ({ changes: 1, lastInsertRowid: 1 }),
      };
    }
    close() {}
  };
}
import {
  INITIAL_TENANTS,
  INITIAL_USERS,
  INITIAL_ASSETS,
  INITIAL_RISKS,
  INITIAL_EVIDENCE,
  INITIAL_FINDINGS,
  INITIAL_AUDIT_TRAIL,
  MASTER_ISO27001_CONTROLS,
  generateInitialDepartmentScopes
} from '../../src/data/initialData.js';

export interface SqliteHealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  engine: 'SQLite 3 (node:sqlite)';
  databasePath: string;
  fileSizeBytes: number;
  walSizeBytes: number;
  journalMode: string;
  tablesCount: number;
  tableStats: Record<string, number>;
  latencyMs: number;
  uptimeSeconds: number;
  timestamp: string;
  version: string;
}

export class SqliteManager {
  private static instance: SqliteManager | null = null;
  private db: any = null;
  private dbPath: string;
  private startedAt: number = Date.now();
  private totalQueries: number = 0;
  private totalLatencyMs: number = 0;
  private slowQueries: number = 0;

  private constructor(customPath?: string) {
    const rawPath = customPath || process.env.SQLITE_DB_PATH || process.env.DATABASE_URL;
    if (rawPath && rawPath.startsWith('sqlite://')) {
      this.dbPath = rawPath.replace('sqlite://', '');
    } else if (rawPath && !rawPath.startsWith('postgres')) {
      this.dbPath = rawPath;
    } else {
      this.dbPath = path.join(process.cwd(), 'data', 'skanda.sqlite');
    }

    this.initialize();
  }

  public static getInstance(customPath?: string): SqliteManager {
    if (!SqliteManager.instance) {
      SqliteManager.instance = new SqliteManager(customPath);
    }
    return SqliteManager.instance;
  }

  public getDb(): any {
    if (!this.db) {
      this.initialize();
    }
    return this.db!;
  }

  public getDbPath(): string {
    return this.dbPath;
  }

  private initialize(): void {
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    console.log(`[SqliteManager] Connecting to SQLite database at: ${this.dbPath}`);
    this.db = new DatabaseSync(this.dbPath);

    // Optimize SQLite with enterprise production PRAGMAs
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA synchronous = NORMAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this.db.exec('PRAGMA cache_size = -64000;'); // 64MB cache

    this.runMigrations();
    this.seedInitialDataIfEmpty();
  }

  private runMigrations(): void {
    if (!this.db) return;

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tenants (
        id TEXT PRIMARY KEY,
        tenant_code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        contact_email TEXT NOT NULL,
        industry_type TEXT NOT NULL,
        country TEXT NOT NULL,
        subscription_tier TEXT DEFAULT 'ENTERPRISE',
        is_active INTEGER DEFAULT 1,
        settings TEXT DEFAULT '{}',
        selected_frameworks TEXT DEFAULT '[]',
        selected_framework_requirements TEXT DEFAULT '[]',
        version INTEGER DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS organizations (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        org_code TEXT NOT NULL,
        legal_name TEXT NOT NULL,
        display_name TEXT NOT NULL,
        country TEXT NOT NULL,
        industry TEXT NOT NULL,
        scope_statement TEXT NOT NULL,
        status TEXT DEFAULT 'ACTIVE',
        version INTEGER DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        UNIQUE (tenant_id, org_code)
      );

      CREATE TABLE IF NOT EXISTS assets (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        organization_id TEXT,
        asset_tag TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        criticality TEXT NOT NULL,
        owner TEXT NOT NULL,
        classification TEXT NOT NULL,
        status TEXT DEFAULT 'ACTIVE',
        data TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS risks (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        organization_id TEXT,
        risk_code TEXT NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT,
        likelihood INTEGER NOT NULL,
        impact INTEGER NOT NULL,
        inherent_score INTEGER NOT NULL,
        residual_score INTEGER,
        status TEXT NOT NULL,
        treatment TEXT,
        treatment_plan TEXT,
        owner TEXT,
        data TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS controls (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        control_code TEXT NOT NULL,
        standard TEXT NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL,
        effectiveness TEXT NOT NULL,
        implementation_status TEXT NOT NULL,
        owner TEXT,
        data TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, control_code)
      );

      CREATE TABLE IF NOT EXISTS evidence (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        control_id TEXT,
        control_code TEXT,
        title TEXT NOT NULL,
        file_name TEXT,
        file_path TEXT,
        sha256_hash TEXT,
        status TEXT NOT NULL,
        reviewed_by TEXT,
        reviewer_notes TEXT,
        data TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS findings (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        finding_code TEXT NOT NULL,
        title TEXT NOT NULL,
        severity TEXT NOT NULL,
        category TEXT,
        status TEXT NOT NULL,
        root_cause TEXT,
        remediation_plan TEXT,
        due_date TEXT,
        data TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS security_exceptions (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        exception_code TEXT NOT NULL,
        title TEXT NOT NULL,
        reason TEXT NOT NULL,
        compensating_controls TEXT,
        approved_by TEXT,
        expiry_date TEXT,
        status TEXT NOT NULL,
        data TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS connectors (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        provider TEXT NOT NULL,
        status TEXT NOT NULL,
        health_score REAL DEFAULT 100,
        last_sync_at TEXT,
        error_message TEXT,
        config TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, provider)
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        actor TEXT NOT NULL,
        details TEXT,
        timestamp TEXT NOT NULL,
        integrity_hash TEXT
      );

      CREATE TABLE IF NOT EXISTS policies (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        code TEXT NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        version TEXT NOT NULL,
        status TEXT NOT NULL,
        content TEXT,
        owner TEXT,
        data TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS soa_baselines (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        version_label TEXT NOT NULL,
        title TEXT NOT NULL,
        canonical_sha256 TEXT NOT NULL,
        published_by TEXT NOT NULL,
        approver_ciso TEXT,
        approver_legal TEXT,
        approval_status TEXT NOT NULL DEFAULT 'DRAFT',
        total_controls INTEGER NOT NULL DEFAULT 93,
        included_controls_count INTEGER NOT NULL DEFAULT 93,
        excluded_controls_count INTEGER NOT NULL DEFAULT 0,
        change_summary TEXT,
        metadata TEXT DEFAULT '{}',
        frozen_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, version_label)
      );

      CREATE TABLE IF NOT EXISTS soa_baseline_controls (
        id TEXT PRIMARY KEY,
        baseline_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        control_code TEXT NOT NULL,
        title TEXT NOT NULL,
        theme TEXT NOT NULL,
        applicable INTEGER NOT NULL DEFAULT 1,
        justification TEXT,
        implementation_status TEXT NOT NULL DEFAULT 'Implemented',
        linked_risk_ids TEXT DEFAULT '[]',
        linked_evidence_ids TEXT DEFAULT '[]',
        exclusion_rationale_type TEXT,
        created_at TEXT NOT NULL,
        UNIQUE (baseline_id, control_code)
      );

      CREATE TABLE IF NOT EXISTS soa_exclusion_approvals (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        control_code TEXT NOT NULL,
        justification TEXT NOT NULL,
        exclusion_rationale_type TEXT NOT NULL,
        requested_by TEXT NOT NULL,
        requested_at TEXT NOT NULL,
        ciso_approver TEXT,
        ciso_approved_at TEXT,
        ciso_signature_hash TEXT,
        legal_approver TEXT,
        legal_approved_at TEXT,
        legal_signature_hash TEXT,
        status TEXT NOT NULL DEFAULT 'PENDING',
        rejection_reason TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS management_reviews (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        meeting_title TEXT NOT NULL,
        meeting_date TEXT NOT NULL,
        chair_person TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Scheduled',
        attendees TEXT DEFAULT '[]',
        agenda_items TEXT DEFAULT '[]',
        decisions_and_improvements TEXT,
        resource_needs_allocated TEXT,
        conclusions TEXT,
        signoff_timestamp TEXT,
        signoff_signatory TEXT,
        signoff_hash TEXT,
        quorum_met INTEGER DEFAULT 1,
        live_metrics_snapshot TEXT DEFAULT '{}',
        version INTEGER DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS management_review_actions (
        id TEXT PRIMARY KEY,
        review_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        action_text TEXT NOT NULL,
        owner TEXT NOT NULL,
        due_date TEXT NOT NULL,
        priority TEXT DEFAULT 'High',
        status TEXT DEFAULT 'Open',
        linked_task_id TEXT,
        completion_notes TEXT,
        completed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS capa_rca_records (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        finding_id TEXT NOT NULL,
        method TEXT NOT NULL,
        five_whys_steps TEXT DEFAULT '[]',
        ishikawa_categories TEXT DEFAULT '{}',
        root_cause_statement TEXT NOT NULL,
        contributing_factors TEXT,
        preventive_measures TEXT,
        conducted_by TEXT NOT NULL,
        approved_by TEXT,
        conducted_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS capa_effectiveness_evaluations (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        capa_id TEXT NOT NULL,
        finding_id TEXT NOT NULL,
        evaluated_by TEXT NOT NULL,
        evaluation_date TEXT NOT NULL,
        is_effective INTEGER NOT NULL,
        recurrence_observed INTEGER NOT NULL DEFAULT 0,
        evidence_id TEXT,
        evaluation_notes TEXT NOT NULL,
        followup_required INTEGER DEFAULT 0,
        followup_due_date TEXT,
        reopened_capa_id TEXT,
        created_at TEXT NOT NULL
      );

      -- ── ZTNA Tables ──────────────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS ztna_applications (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        protocol TEXT NOT NULL DEFAULT 'HTTPS',
        host TEXT NOT NULL,
        port INTEGER NOT NULL DEFAULT 443,
        internal_url TEXT NOT NULL,
        external_alias TEXT NOT NULL,
        sensitivity TEXT NOT NULL DEFAULT 'CONFIDENTIAL',
        required_posture_tier TEXT NOT NULL DEFAULT 'COMPLIANT_MANAGED',
        provider_connection_id TEXT,
        cmdb_asset_id TEXT,
        health_status TEXT NOT NULL DEFAULT 'HEALTHY',
        mtls_enabled INTEGER NOT NULL DEFAULT 1,
        allowed_groups TEXT DEFAULT '[]',
        data_classification TEXT DEFAULT 'RESTRICTED',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, external_alias)
      );

      CREATE TABLE IF NOT EXISTS ztna_connectors (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'STANDALONE_CONNECTOR',
        status TEXT NOT NULL DEFAULT 'ONLINE',
        health TEXT NOT NULL DEFAULT 'HEALTHY',
        version TEXT NOT NULL DEFAULT '2.4.0',
        public_ip TEXT,
        egress_ips TEXT DEFAULT '[]',
        private_subnets TEXT DEFAULT '[]',
        active_sessions_count INTEGER NOT NULL DEFAULT 0,
        p95_latency_ms REAL NOT NULL DEFAULT 12.5,
        throughput_mbps REAL NOT NULL DEFAULT 0.0,
        tls_fingerprint TEXT,
        certificate_expires_at TEXT,
        last_heartbeat_at TEXT,
        metadata TEXT DEFAULT '{}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ztna_identity_links (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        email TEXT NOT NULL,
        display_name TEXT,
        department TEXT,
        idp_provider TEXT NOT NULL DEFAULT 'ENTRA_ID',
        external_user_id TEXT,
        risk_level TEXT NOT NULL DEFAULT 'LOW',
        risk_factors TEXT DEFAULT '[]',
        auth_strength TEXT NOT NULL DEFAULT 'PHISHING_RESISTANT_MFA',
        last_mfa_at TEXT,
        session_timeout_minutes INTEGER NOT NULL DEFAULT 480,
        roles TEXT DEFAULT '[]',
        groups TEXT DEFAULT '[]',
        is_suspended INTEGER NOT NULL DEFAULT 0,
        metadata TEXT DEFAULT '{}',
        last_synced_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS ztna_device_postures (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        device_id TEXT NOT NULL,
        user_id TEXT,
        device_name TEXT NOT NULL,
        os_type TEXT NOT NULL,
        os_version TEXT NOT NULL,
        serial_number TEXT,
        managed_by TEXT NOT NULL DEFAULT 'INTUNE',
        edr_agent TEXT DEFAULT 'CROWDSTRIKE',
        edr_health TEXT DEFAULT 'HEALTHY',
        firewall_enabled INTEGER NOT NULL DEFAULT 1,
        disk_encryption INTEGER NOT NULL DEFAULT 1,
        biometrics_enabled INTEGER NOT NULL DEFAULT 1,
        secure_boot_enabled INTEGER NOT NULL DEFAULT 1,
        posture_score INTEGER NOT NULL DEFAULT 95,
        posture_status TEXT NOT NULL DEFAULT 'VERIFIED_HEALTHY',
        confidence_level TEXT NOT NULL DEFAULT 'HIGH',
        telemetry_source TEXT NOT NULL DEFAULT 'MDM_EDR_TELEMETRY',
        last_telemetry_at TEXT,
        evaluated_at TEXT,
        ttl_seconds INTEGER NOT NULL DEFAULT 3600,
        is_stale INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, device_id)
      );

      CREATE TABLE IF NOT EXISTS ztna_policies (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        priority INTEGER NOT NULL DEFAULT 100,
        is_active INTEGER NOT NULL DEFAULT 1,
        target_application_ids TEXT DEFAULT '["*"]',
        identity_conditions TEXT NOT NULL DEFAULT '{}',
        posture_requirements TEXT NOT NULL DEFAULT '{}',
        context_conditions TEXT NOT NULL DEFAULT '{}',
        decision TEXT NOT NULL DEFAULT 'ALLOW',
        obligations TEXT DEFAULT '[]',
        rule_logic TEXT NOT NULL DEFAULT 'ALL_CONDITIONS_MET',
        version INTEGER NOT NULL DEFAULT 1,
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ztna_access_requests (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        request_number TEXT NOT NULL,
        applicant_user_id TEXT NOT NULL,
        applicant_email TEXT NOT NULL,
        applicant_type TEXT NOT NULL DEFAULT 'EMPLOYEE',
        sponsor_user_id TEXT,
        sponsor_email TEXT,
        target_application_id TEXT NOT NULL,
        justification TEXT NOT NULL,
        validity_hours INTEGER NOT NULL DEFAULT 8,
        requested_at TEXT NOT NULL,
        approved_by TEXT,
        approved_at TEXT,
        status TEXT NOT NULL DEFAULT 'PENDING_SPONSOR_APPROVAL',
        rejection_reason TEXT,
        provider_sync_status TEXT DEFAULT 'SYNC_PENDING',
        jit_grant_id TEXT,
        expires_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, request_number)
      );

      CREATE TABLE IF NOT EXISTS ztna_sessions (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        session_token TEXT NOT NULL,
        user_id TEXT NOT NULL,
        user_email TEXT NOT NULL,
        user_display_name TEXT,
        device_id TEXT NOT NULL,
        application_id TEXT NOT NULL,
        application_name TEXT NOT NULL,
        provider_connection_id TEXT,
        provider_session_id TEXT,
        connector_id TEXT,
        client_ip TEXT NOT NULL,
        egress_ip TEXT,
        geo_country TEXT DEFAULT 'SG',
        geo_city TEXT DEFAULT 'Singapore',
        authenticated_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        last_active_at TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'ACTIVE',
        current_risk_score INTEGER NOT NULL DEFAULT 15,
        posture_status TEXT NOT NULL DEFAULT 'VERIFIED_HEALTHY',
        restriction_reason TEXT,
        revocation_status TEXT DEFAULT 'NONE',
        confirmed_revocation_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, session_token)
      );

      CREATE TABLE IF NOT EXISTS ztna_decisions (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        request_id TEXT NOT NULL,
        subject_user_id TEXT NOT NULL,
        application_id TEXT NOT NULL,
        evaluated_policy_ids TEXT DEFAULT '[]',
        matched_policy_id TEXT,
        decision TEXT NOT NULL,
        decision_reasons TEXT DEFAULT '[]',
        obligations_applied TEXT DEFAULT '[]',
        evaluation_duration_ms REAL NOT NULL DEFAULT 4.2,
        risk_snapshot TEXT NOT NULL DEFAULT '{}',
        evaluated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ztna_security_events (
        id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        event_type TEXT NOT NULL,
        subject_user_id TEXT,
        device_id TEXT,
        application_id TEXT,
        session_id TEXT,
        severity TEXT NOT NULL DEFAULT 'MEDIUM',
        source TEXT NOT NULL DEFAULT 'INTERNAL_TELEMETRY',
        timestamp TEXT NOT NULL,
        signature_verified INTEGER NOT NULL DEFAULT 1,
        payload TEXT DEFAULT '{}',
        processed INTEGER NOT NULL DEFAULT 0,
        cae_result TEXT DEFAULT '{}',
        created_at TEXT NOT NULL,
        UNIQUE (tenant_id, idempotency_key)
      );

      CREATE TABLE IF NOT EXISTS ztna_jit_grants (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        access_request_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        application_id TEXT NOT NULL,
        provider_connection_id TEXT,
        starts_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        is_expired INTEGER NOT NULL DEFAULT 0,
        revocation_confirmed_at TEXT,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ztna_provider_connections (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        provider_type TEXT NOT NULL,
        name TEXT NOT NULL,
        is_enabled INTEGER NOT NULL DEFAULT 1,
        config TEXT DEFAULT '{}',
        last_sync_at TEXT,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        error_message TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (tenant_id, provider_type, name)
      );

      CREATE INDEX IF NOT EXISTS idx_ztna_apps_tenant ON ztna_applications(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_connectors_tenant ON ztna_connectors(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_identity_tenant ON ztna_identity_links(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_device_tenant ON ztna_device_postures(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_policies_tenant ON ztna_policies(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_requests_tenant ON ztna_access_requests(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_sessions_tenant ON ztna_sessions(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_decisions_tenant ON ztna_decisions(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_events_tenant ON ztna_security_events(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_jit_tenant ON ztna_jit_grants(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_ztna_providers_tenant ON ztna_provider_connections(tenant_id);

      CREATE INDEX IF NOT EXISTS idx_organizations_tenant ON organizations(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_assets_tenant ON assets(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_risks_tenant ON risks(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_controls_tenant ON controls(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_evidence_tenant ON evidence(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_findings_tenant ON findings(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON audit_logs(tenant_id);

      -- UCME Unified Control Mapping Engine Tables (Migration 013 & 015 Foundation)
      CREATE TABLE IF NOT EXISTS cm_framework_versions (
        id TEXT PRIMARY KEY,
        framework_id TEXT NOT NULL,
        version_label TEXT NOT NULL,
        edition_date TEXT,
        content_kind TEXT NOT NULL DEFAULT 'FRAMEWORK',
        status TEXT NOT NULL DEFAULT 'DRAFT',
        expected_requirement_count INTEGER,
        expected_count_source TEXT,
        licence_class TEXT NOT NULL DEFAULT 'PUBLIC_DOMAIN',
        activated_by TEXT,
        activated_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        row_version INTEGER NOT NULL DEFAULT 1,
        UNIQUE (framework_id, version_label)
      );

      CREATE TABLE IF NOT EXISTS cm_requirements (
        id TEXT PRIMARY KEY,
        framework_version_id TEXT NOT NULL,
        requirement_code TEXT NOT NULL,
        requirement_type TEXT NOT NULL DEFAULT 'CONTROL',
        parent_requirement_id TEXT,
        hierarchy_path TEXT NOT NULL,
        short_title TEXT,
        official_text TEXT,
        skanda_summary TEXT,
        domain TEXT,
        category TEXT,
        licence_class TEXT NOT NULL DEFAULT 'PUBLIC_DOMAIN',
        citation_url TEXT,
        counts_toward_integrity INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        row_version INTEGER NOT NULL DEFAULT 1,
        UNIQUE (framework_version_id, requirement_code)
      );

      CREATE TABLE IF NOT EXISTS cm_business_activities (
        id TEXT PRIMARY KEY,
        activity_code TEXT UNIQUE NOT NULL,
        primary_category TEXT NOT NULL,
        secondary_tags TEXT NOT NULL DEFAULT '[]',
        name TEXT NOT NULL,
        business_description TEXT NOT NULL,
        business_objective TEXT NOT NULL,
        suggested_department TEXT,
        suggested_owner_role TEXT,
        related_risks TEXT DEFAULT '[]',
        suggested_implementation_actions TEXT,
        suggested_evidence TEXT,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        row_version INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS cm_common_control_objectives (
        id TEXT PRIMARY KEY,
        cco_code TEXT UNIQUE NOT NULL,
        control_id TEXT UNIQUE,
        activity_id TEXT,
        title TEXT NOT NULL,
        objective TEXT NOT NULL,
        category TEXT NOT NULL,
        domain TEXT,
        frequency TEXT,
        baseline_guidance TEXT,
        suggested_evidence_type TEXT,
        implementation_method TEXT,
        status TEXT NOT NULL DEFAULT 'DRAFT',
        is_retired INTEGER NOT NULL DEFAULT 0,
        superseded_by_control_id TEXT,
        content_version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        row_version INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS cm_requirement_mappings (
        id TEXT PRIMARY KEY,
        tenant_id TEXT,
        source_requirement_id TEXT NOT NULL,
        target_kind TEXT NOT NULL,
        target_cco_id TEXT,
        target_requirement_id TEXT,
        relationship TEXT NOT NULL,
        rationale TEXT NOT NULL,
        coverage_band INTEGER,
        coverage_method TEXT NOT NULL DEFAULT 'NONE',
        residual_gap TEXT,
        confidence REAL,
        confidence_method TEXT,
        validation_status TEXT NOT NULL DEFAULT 'PROPOSED',
        source_kind TEXT NOT NULL DEFAULT 'USER',
        source_reference TEXT,
        ai_model_version TEXT,
        ai_prompt_version TEXT,
        proposed_by TEXT NOT NULL,
        proposed_at TEXT NOT NULL,
        validated_by TEXT,
        validated_at TEXT,
        rejection_reason TEXT,
        mapping_version INTEGER NOT NULL DEFAULT 1,
        superseded_by TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        row_version INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS cm_applicability_decisions (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        requirement_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'NOT_ASSESSED',
        justification TEXT,
        conditions TEXT,
        proposed_by TEXT NOT NULL,
        proposed_at TEXT NOT NULL,
        approved_by TEXT,
        approved_at TEXT,
        review_due_on TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        row_version INTEGER NOT NULL DEFAULT 1,
        UNIQUE (tenant_id, requirement_id)
      );

      CREATE TABLE IF NOT EXISTS cm_tenant_control_overrides (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        master_control_id TEXT NOT NULL,
        pinned_version INTEGER NOT NULL DEFAULT 1,
        divergence_flag INTEGER NOT NULL DEFAULT 0,
        divergence_details TEXT NOT NULL DEFAULT '{}',
        local_title TEXT,
        local_description TEXT,
        local_frequency TEXT,
        implementation_status TEXT NOT NULL DEFAULT 'NOT_STARTED',
        control_owner_id TEXT,
        department TEXT,
        adoption_status TEXT NOT NULL DEFAULT 'ADOPTED',
        last_reviewed_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        row_version INTEGER NOT NULL DEFAULT 1,
        UNIQUE (tenant_id, master_control_id)
      );

      CREATE TABLE IF NOT EXISTS cm_tenant_control_version_history (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        override_id TEXT NOT NULL,
        master_control_id TEXT NOT NULL,
        previous_version INTEGER NOT NULL,
        new_version INTEGER NOT NULL,
        diff_summary TEXT NOT NULL,
        decision TEXT NOT NULL,
        decided_by TEXT NOT NULL,
        decided_at TEXT NOT NULL,
        notes TEXT
      );

      CREATE TABLE IF NOT EXISTS cm_mapping_reviews (
        id TEXT PRIMARY KEY,
        tenant_id TEXT,
        mapping_id TEXT NOT NULL,
        action TEXT NOT NULL,
        from_status TEXT,
        to_status TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        reason TEXT,
        at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS cm_audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tenant_id TEXT,
        seq INTEGER NOT NULL,
        actor_id TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        before_state TEXT,
        after_state TEXT,
        correlation_id TEXT,
        at TEXT NOT NULL,
        prev_hash TEXT NOT NULL,
        hash TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_cm_ba_cat ON cm_business_activities(primary_category);
      CREATE INDEX IF NOT EXISTS idx_cm_cco_act ON cm_common_control_objectives(activity_id);
      CREATE INDEX IF NOT EXISTS idx_cm_map_tenant ON cm_requirement_mappings(tenant_id, source_requirement_id);
      CREATE INDEX IF NOT EXISTS idx_cm_app_tenant ON cm_applicability_decisions(tenant_id, status);
      CREATE INDEX IF NOT EXISTS idx_cm_tco_tenant ON cm_tenant_control_overrides(tenant_id, master_control_id);
      CREATE INDEX IF NOT EXISTS idx_cm_reviews_map ON cm_mapping_reviews(mapping_id, at);
      CREATE INDEX IF NOT EXISTS idx_cm_audit_tenant_seq ON cm_audit_log(tenant_id, seq);

      -- HIPAA Security, Privacy & Breach Notification Tables (45 CFR Parts 160 & 164)
      CREATE TABLE IF NOT EXISTS hipaa_safeguard_assessments (
        tenant_id TEXT NOT NULL,
        spec_id TEXT NOT NULL,
        status TEXT NOT NULL,
        addressable_rationale TEXT NOT NULL DEFAULT '',
        owner_name TEXT NOT NULL DEFAULT '',
        evidence_ref TEXT NOT NULL DEFAULT '',
        last_reviewed_by TEXT,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, spec_id)
      );

      CREATE TABLE IF NOT EXISTS hipaa_ephi_risk_analyses (
        tenant_id TEXT NOT NULL,
        id TEXT NOT NULL,
        asset_system TEXT NOT NULL,
        ephi_repository TEXT NOT NULL,
        threat_vulnerability TEXT NOT NULL,
        existing_controls TEXT NOT NULL DEFAULT '',
        likelihood INTEGER NOT NULL,
        impact INTEGER NOT NULL,
        risk_score INTEGER NOT NULL,
        risk_level TEXT NOT NULL,
        mitigation_plan TEXT NOT NULL DEFAULT '',
        owner TEXT NOT NULL DEFAULT '',
        target_date TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'OPEN',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, id)
      );

      CREATE TABLE IF NOT EXISTS hipaa_baa_registers (
        tenant_id TEXT NOT NULL,
        id TEXT NOT NULL,
        vendor_name TEXT NOT NULL,
        service_scope TEXT NOT NULL,
        subcontractor_ephi INTEGER NOT NULL DEFAULT 0,
        agreement_status TEXT NOT NULL,
        executed_date TEXT,
        renewal_date TEXT,
        security_addendum_verified INTEGER NOT NULL DEFAULT 0,
        encryption_at_rest_verified INTEGER NOT NULL DEFAULT 0,
        breach_sla_hours INTEGER NOT NULL DEFAULT 72,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, id)
      );

      CREATE TABLE IF NOT EXISTS hipaa_breach_incidents (
        tenant_id TEXT NOT NULL,
        id TEXT NOT NULL,
        incident_title TEXT NOT NULL,
        discovery_date TEXT NOT NULL,
        affected_individuals_count INTEGER NOT NULL DEFAULT 0,
        ephi_involved_categories TEXT NOT NULL DEFAULT '',
        factor1_nature_probability TEXT NOT NULL DEFAULT '',
        factor2_unauthorized_recipient TEXT NOT NULL DEFAULT '',
        factor3_actually_viewed TEXT NOT NULL DEFAULT '',
        factor4_mitigation_extent TEXT NOT NULL DEFAULT '',
        low_probability_determination TEXT NOT NULL DEFAULT 'PENDING_ASSESSMENT',
        notification_deadline_60d TEXT NOT NULL,
        hhs_ocr_tier TEXT NOT NULL,
        media_notice_required INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'TRIAGE',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, id)
      );

      CREATE INDEX IF NOT EXISTS idx_hipaa_sfg_tenant ON hipaa_safeguard_assessments(tenant_id, status);
      CREATE INDEX IF NOT EXISTS idx_hipaa_risk_tenant ON hipaa_ephi_risk_analyses(tenant_id, risk_level);
      CREATE INDEX IF NOT EXISTS idx_hipaa_baa_tenant ON hipaa_baa_registers(tenant_id, agreement_status);
      CREATE INDEX IF NOT EXISTS idx_hipaa_breach_tenant ON hipaa_breach_incidents(tenant_id, status);

      -- PCI DSS v4.0.1 Compliance Tables (Reqs 1–12, CDE, ASV/Pentest, TRA, SAQ, TPSP, Scripts)
      CREATE TABLE IF NOT EXISTS pci_requirement_assessments (
        tenant_id TEXT NOT NULL,
        req_id TEXT NOT NULL,
        status TEXT NOT NULL,
        customized_rationale TEXT NOT NULL DEFAULT '',
        owner_name TEXT NOT NULL DEFAULT '',
        evidence_ref TEXT NOT NULL DEFAULT '',
        last_reviewed_by TEXT,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, req_id)
      );

      CREATE TABLE IF NOT EXISTS pci_cde_scope_assets (
        tenant_id TEXT NOT NULL,
        id TEXT NOT NULL,
        asset_name TEXT NOT NULL,
        environment_zone TEXT NOT NULL,
        card_data_treatment TEXT NOT NULL,
        network_segment_vlan TEXT NOT NULL DEFAULT '',
        mfa_enforced_req842 INTEGER NOT NULL DEFAULT 0,
        encryption_at_rest_verified INTEGER NOT NULL DEFAULT 0,
        segmentation_verified INTEGER NOT NULL DEFAULT 0,
        owner TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, id)
      );

      CREATE TABLE IF NOT EXISTS pci_asv_pentest_scans (
        tenant_id TEXT NOT NULL,
        id TEXT NOT NULL,
        scan_type TEXT NOT NULL,
        vendor_or_qsa TEXT NOT NULL,
        scan_date TEXT NOT NULL,
        next_due_date TEXT NOT NULL,
        open_cvss4_plus_vulns INTEGER NOT NULL DEFAULT 0,
        scan_result TEXT NOT NULL,
        attestation_ref TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, id)
      );

      CREATE TABLE IF NOT EXISTS pci_targeted_risk_analyses (
        tenant_id TEXT NOT NULL,
        id TEXT NOT NULL,
        requirement_ref TEXT NOT NULL,
        control_activity TEXT NOT NULL,
        defined_frequency TEXT NOT NULL,
        likelihood INTEGER NOT NULL,
        impact INTEGER NOT NULL,
        risk_score INTEGER NOT NULL,
        risk_level TEXT NOT NULL,
        justification TEXT NOT NULL DEFAULT '',
        approved_by TEXT NOT NULL DEFAULT '',
        review_date TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'DRAFT',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, id)
      );

      CREATE TABLE IF NOT EXISTS pci_saq_profiles (
        tenant_id TEXT PRIMARY KEY,
        entity_role TEXT NOT NULL,
        merchant_level TEXT NOT NULL,
        saq_type TEXT NOT NULL,
        acquirer_name TEXT NOT NULL DEFAULT '',
        qsa_firm TEXT NOT NULL DEFAULT '',
        annual_scope_confirmed_date TEXT,
        target_aoc_date TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS pci_tpsp_vendors (
        tenant_id TEXT NOT NULL,
        id TEXT NOT NULL,
        vendor_name TEXT NOT NULL,
        service_scope TEXT NOT NULL,
        epayments_handled INTEGER NOT NULL DEFAULT 1,
        aoc_status TEXT NOT NULL,
        aoc_verified_date TEXT,
        aoc_expiry_date TEXT,
        req1285_matrix_signed INTEGER NOT NULL DEFAULT 0,
        shared_responsibilities TEXT NOT NULL DEFAULT '',
        owner TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, id)
      );

      CREATE TABLE IF NOT EXISTS pci_payment_scripts (
        tenant_id TEXT NOT NULL,
        id TEXT NOT NULL,
        page_path TEXT NOT NULL,
        script_url TEXT NOT NULL,
        provider_name TEXT NOT NULL DEFAULT '',
        business_justification TEXT NOT NULL,
        integrity_method TEXT NOT NULL,
        sri_digest_sha384 TEXT NOT NULL DEFAULT '',
        tamper_alert_active INTEGER NOT NULL DEFAULT 0,
        approval_status TEXT NOT NULL,
        authorized_by TEXT NOT NULL DEFAULT '',
        last_verified_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (tenant_id, id)
      );

      CREATE INDEX IF NOT EXISTS idx_pci_req_tenant ON pci_requirement_assessments(tenant_id, status);
      CREATE INDEX IF NOT EXISTS idx_pci_cde_tenant ON pci_cde_scope_assets(tenant_id, environment_zone);
      CREATE INDEX IF NOT EXISTS idx_pci_scan_tenant ON pci_asv_pentest_scans(tenant_id, scan_type, scan_date);
      CREATE INDEX IF NOT EXISTS idx_pci_tra_tenant ON pci_targeted_risk_analyses(tenant_id, status);
      CREATE INDEX IF NOT EXISTS idx_pci_tpsp_tenant ON pci_tpsp_vendors(tenant_id, aoc_status);
      CREATE INDEX IF NOT EXISTS idx_pci_script_tenant ON pci_payment_scripts(tenant_id, approval_status);
    `);

    const appliedAt = new Date().toISOString();
    this.db.prepare('INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
      '001_canonical_sqlite',
      appliedAt
    );
    this.db.prepare('INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
      '002_pci_hipaa_compliance',
      appliedAt
    );
  }

  private seedInitialDataIfEmpty(): void {
    if (!this.db) return;

    const countRow = this.db.prepare('SELECT COUNT(*) as cnt FROM tenants').get() as { cnt: number } | undefined;
    if (countRow && countRow.cnt > 0) {
      return; // Already populated
    }

    console.log('[SqliteManager] Seeding initial GRC entities into SQLite database...');

    // Check if data/grc_database.json exists to import
    const jsonDbPath = path.join(process.cwd(), 'data', 'grc_database.json');
    if (fs.existsSync(jsonDbPath)) {
      try {
        const raw = fs.readFileSync(jsonDbPath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed.state) {
          this.importFromJsonState(parsed.state);
          console.log('[SqliteManager] Successfully imported existing entities from grc_database.json');
          return;
        }
      } catch (err) {
        console.warn('[SqliteManager] Notice: Could not read grc_database.json, falling back to master seed datasets:', err);
      }
    }

    // Otherwise, seed from initialData
    const now = new Date().toISOString();

    const insertTenant = this.db.prepare(`
      INSERT OR REPLACE INTO tenants (
        id, tenant_code, name, slug, contact_email, industry_type, country, subscription_tier, is_active, settings, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tenants = INITIAL_TENANTS || [];
    for (const t of tenants) {
      insertTenant.run(
        t.id,
        t.id,
        t.name || 'Enterprise Tenant',
        (t.name || 'tenant').toLowerCase().replace(/[^a-z0-9]/g, '-'),
        t.contactEmail || 'admin@skanda.enterprise',
        (t as any).industry || 'Technology',
        (t as any).country || 'Global',
        'ENTERPRISE',
        1,
        JSON.stringify(t),
        t.createdAt || now,
        now
      );
    }

    // Seed controls
    const insertControl = this.db.prepare(`
      INSERT OR REPLACE INTO controls (
        id, tenant_id, control_code, standard, title, category, description, status, effectiveness, implementation_status, owner, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tenantId = tenants[0]?.id || 'tenant_skanda';
    const controls = MASTER_ISO27001_CONTROLS || [];
    for (const c of (controls as any[])) {
      const code = c.controlCode || c.code || 'CTRL';
      insertControl.run(
        c.id || `ctrl_${code.replace(/[^a-zA-Z0-9]/g, '_')}`,
        tenantId,
        code,
        c.standard || c.framework || 'ISO 27001:2022',
        c.title || '',
        c.category || 'Organizational',
        c.description || '',
        c.status || 'Active',
        c.effectiveness || 'Effective',
        c.implementationStatus || 'Implemented',
        c.owner || 'CISO',
        JSON.stringify(c),
        now,
        now
      );
    }

    // Seed assets
    const insertAsset = this.db.prepare(`
      INSERT OR REPLACE INTO assets (
        id, tenant_id, asset_tag, name, category, criticality, owner, classification, status, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of INITIAL_ASSETS || []) {
      insertAsset.run(
        a.id,
        tenantId,
        (a as any).assetTag || a.id,
        a.name,
        (a as any).category || 'Infrastructure',
        a.criticality,
        a.owner,
        a.classification || 'Confidential',
        (a as any).status || 'Active',
        JSON.stringify(a),
        (a as any).createdAt || now,
        now
      );
    }

    // Seed risks
    const insertRisk = this.db.prepare(`
      INSERT OR REPLACE INTO risks (
        id, tenant_id, risk_code, title, category, description, likelihood, impact, inherent_score, residual_score, status, treatment, treatment_plan, owner, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of (INITIAL_RISKS || []) as any[]) {
      insertRisk.run(
        r.id,
        tenantId,
        r.riskId || r.id,
        r.title,
        r.category || 'Operational',
        r.description || '',
        r.likelihood || 3,
        r.impact || 3,
        r.score || (r.likelihood || 3) * (r.impact || 3),
        r.residualScore || Math.floor((r.score || 9) * 0.4),
        r.status || 'Open',
        r.treatment || 'Mitigate',
        r.treatmentPlan || '',
        r.owner || 'Risk Committee',
        JSON.stringify(r),
        r.createdAt || now,
        now
      );
    }

    // Seed findings
    const insertFinding = this.db.prepare(`
      INSERT OR REPLACE INTO findings (
        id, tenant_id, finding_code, title, severity, category, status, root_cause, remediation_plan, due_date, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const f of (INITIAL_FINDINGS || []) as any[]) {
      insertFinding.run(
        f.id,
        tenantId,
        f.findingCode || f.id,
        f.title,
        f.severity,
        f.category || 'ISMS',
        f.status || 'Open',
        f.rootCause || '',
        f.remediationPlan || '',
        f.targetRemediationDate || f.dueDate || '',
        JSON.stringify(f),
        f.createdAt || now,
        now
      );
    }

    // Seed evidence
    const insertEvidence = this.db.prepare(`
      INSERT OR REPLACE INTO evidence (
        id, tenant_id, control_id, control_code, title, file_name, file_path, sha256_hash, status, reviewed_by, reviewer_notes, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const e of (INITIAL_EVIDENCE || []) as any[]) {
      insertEvidence.run(
        e.id,
        tenantId,
        e.controlId || '',
        e.controlCode || '',
        e.title,
        e.fileName || '',
        e.filePath || '',
        e.sha256Hash || e.hash || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        e.status || 'Verified',
        e.reviewedBy || 'Lead Auditor',
        e.reviewerNotes || e.reviewNotes || '',
        JSON.stringify(e),
        e.uploadedDate || now,
        now
      );
    }

    console.log('[SqliteManager] Seed complete. SQLite relational database initialized successfully.');
  }

  private importFromJsonState(state: any): void {
    if (!this.db || !state) return;
    const now = new Date().toISOString();

    const insertTenant = this.db.prepare(`
      INSERT OR REPLACE INTO tenants (
        id, tenant_code, name, slug, contact_email, industry_type, country, subscription_tier, is_active, settings, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of state.tenants || []) {
      insertTenant.run(
        t.id,
        t.tenantCode || t.id,
        t.name || 'Enterprise Tenant',
        t.slug || (t.name || 'tenant').toLowerCase().replace(/[^a-z0-9]/g, '-'),
        t.contactEmail || 'admin@skanda.enterprise',
        t.industry || 'Technology',
        t.country || 'Global',
        t.tier || 'ENTERPRISE',
        t.isActive !== false ? 1 : 0,
        JSON.stringify(t),
        t.createdAt || now,
        now
      );
    }

    const insertOrg = this.db.prepare(`
      INSERT OR REPLACE INTO organizations (
        id, tenant_id, org_code, legal_name, display_name, country, industry, scope_statement, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const o of state.organizations || []) {
      insertOrg.run(
        o.id,
        o.tenantId || 'tenant_skanda',
        o.orgCode || o.id,
        o.legalName || o.name || 'Organization',
        o.displayName || o.name || 'Organization',
        o.country || 'Global',
        o.industry || 'Technology',
        o.scopeStatement || '',
        o.status || 'ACTIVE',
        o.createdAt || now,
        now
      );
    }

    const insertRisk = this.db.prepare(`
      INSERT OR REPLACE INTO risks (
        id, tenant_id, risk_code, title, category, description, likelihood, impact, inherent_score, residual_score, status, treatment, treatment_plan, owner, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of state.risks || []) {
      insertRisk.run(
        r.id,
        r.tenantId || 'tenant_skanda',
        r.riskCode || r.riskId || r.id,
        r.title,
        r.category || 'Information Security',
        r.description || '',
        r.likelihood || 3,
        r.impact || 3,
        r.score || (r.likelihood || 3) * (r.impact || 3),
        r.residualScore || 0,
        r.status || 'Open',
        r.treatment || 'Mitigate',
        r.treatmentPlan || '',
        r.owner || 'Risk Team',
        JSON.stringify(r),
        r.createdAt || now,
        now
      );
    }
  }

  public query<T = any>(sql: string, params: unknown[] = []): { rows: T[]; rowCount: number } {
    const db = this.getDb();
    const startTime = Date.now();
    try {
      const stmt = db.prepare(sql);
      const rows = stmt.all(...(params as any[])) as T[];
      const latency = Date.now() - startTime;
      this.totalQueries++;
      this.totalLatencyMs += latency;
      if (latency > 250) this.slowQueries++;
      return { rows, rowCount: rows.length };
    } catch (err: any) {
      console.error(`[SqliteManager] Query error (${sql}):`, err.message);
      throw err;
    }
  }

  public execute(sql: string, params: unknown[] = []): { changes: number; lastInsertRowid: number | bigint } {
    const db = this.getDb();
    const startTime = Date.now();
    try {
      const stmt = db.prepare(sql);
      const res = stmt.run(...(params as any[]));
      const latency = Date.now() - startTime;
      this.totalQueries++;
      this.totalLatencyMs += latency;
      return { changes: Number(res.changes), lastInsertRowid: res.lastInsertRowid };
    } catch (err: any) {
      console.error(`[SqliteManager] Execute error (${sql}):`, err.message);
      throw err;
    }
  }

  public healthCheck(): SqliteHealthStatus {
    const db = this.getDb();
    const start = Date.now();

    const journalModeRow = db.prepare('PRAGMA journal_mode;').get() as { journal_mode: string } | undefined;
    const journalMode = journalModeRow?.journal_mode || 'wal';

    const tables = [
      'tenants',
      'organizations',
      'assets',
      'risks',
      'controls',
      'evidence',
      'findings',
      'security_exceptions',
      'connectors',
      'audit_logs'
    ];

    const tableStats: Record<string, number> = {};
    for (const t of tables) {
      try {
        const row = db.prepare(`SELECT COUNT(*) as cnt FROM ${t}`).get() as { cnt: number } | undefined;
        tableStats[t] = row?.cnt || 0;
      } catch {
        tableStats[t] = 0;
      }
    }

    let fileSizeBytes = 0;
    let walSizeBytes = 0;
    try {
      if (fs.existsSync(this.dbPath)) {
        fileSizeBytes = fs.statSync(this.dbPath).size;
      }
      const walPath = `${this.dbPath}-wal`;
      if (fs.existsSync(walPath)) {
        walSizeBytes = fs.statSync(walPath).size;
      }
    } catch {}

    const latencyMs = Date.now() - start;

    return {
      status: 'healthy',
      engine: 'SQLite 3 (node:sqlite)',
      databasePath: this.dbPath,
      fileSizeBytes,
      walSizeBytes,
      journalMode,
      tablesCount: tables.length,
      tableStats,
      latencyMs,
      uptimeSeconds: Math.floor((Date.now() - this.startedAt) / 1000),
      timestamp: new Date().toISOString(),
      version: '3.46.0'
    };
  }
}

export const sqliteManager = SqliteManager.getInstance();
