// ============================================================================
// SKANDA ZTNA — DECISION INTELLIGENCE REPOSITORY (P1 item 7, ADR-010)
// Path: server/repositories/ZtnaDecisionRepository.ts
//
// Read model and append-only stores for access-decision explainability.
//  - ztna_decisions (existing, owned by ZtnaRepository) stays the single decision
//    table. This module adds, additively and idempotently (ensureSchema path approved
//    for item 7): investigation indexes, a (tenant_id, id) unique key so children can
//    carry composite tenant-safe foreign keys, and append-only triggers.
//  - ztna_decision_explanations  — deterministic explanation per decision/template version
//  - ztna_decision_reasons       — indexable structured reasons (analytics)
//  - ztna_decision_replays       — append-only replay records
// Every query is tenant-scoped. Rollback script: docs/ztna/migrations/ztna_decision_intelligence_rollback.sql
// ============================================================================

import { sqliteManager, isSqliteBackendAvailable } from '../db/sqliteManager.js';
import { ztnaRepository } from './ZtnaRepository.js';
import { ZtnaError } from '../services/ztna/ZtnaErrors.js';
import { guardedEnsureSchema, objectsInDdl } from '../services/ztna/ZtnaSchemaGuard.js';
import { ZtnaAccessDecision } from '../../src/types/ztnaTypes.js';

export const DECISION_INTELLIGENCE_SCHEMA_VERSION = 1;

export const DECISION_INTELLIGENCE_DDL = `
  CREATE UNIQUE INDEX IF NOT EXISTS ux_ztna_decisions_tenant_id ON ztna_decisions(tenant_id, id);
  CREATE INDEX IF NOT EXISTS idx_ztna_decisions_keyset ON ztna_decisions(tenant_id, evaluated_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS idx_ztna_decisions_outcome ON ztna_decisions(tenant_id, decision, evaluated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_ztna_decisions_app ON ztna_decisions(tenant_id, application_id, evaluated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_ztna_decisions_subject ON ztna_decisions(tenant_id, subject_user_id, evaluated_at DESC);
  CREATE INDEX IF NOT EXISTS idx_ztna_decisions_policy ON ztna_decisions(tenant_id, matched_policy_id, evaluated_at DESC);

  CREATE TRIGGER IF NOT EXISTS trg_ztna_decisions_no_update BEFORE UPDATE ON ztna_decisions
    BEGIN SELECT RAISE(ABORT, 'ztna_decisions is append-only'); END;
  CREATE TRIGGER IF NOT EXISTS trg_ztna_decisions_no_delete BEFORE DELETE ON ztna_decisions
    BEGIN SELECT RAISE(ABORT, 'ztna_decisions is append-only'); END;

  CREATE TABLE IF NOT EXISTS ztna_decision_explanations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    decision_id TEXT NOT NULL,
    schema_version INTEGER NOT NULL,
    template_version TEXT NOT NULL,
    evaluator_version TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('BUILT', 'FAILED')),
    explanation_json TEXT,
    error_code TEXT,
    decision_digest TEXT NOT NULL,
    explanation_digest TEXT,
    ledger_record_id TEXT,
    ledger_integrity_hash TEXT,
    decision_evaluated_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE (tenant_id, decision_id, template_version, status),
    FOREIGN KEY (tenant_id, decision_id) REFERENCES ztna_decisions(tenant_id, id)
  );
  CREATE INDEX IF NOT EXISTS idx_ztna_dexpl_decision ON ztna_decision_explanations(tenant_id, decision_id);
  CREATE INDEX IF NOT EXISTS idx_ztna_dexpl_coverage ON ztna_decision_explanations(tenant_id, template_version, status, decision_evaluated_at);
  CREATE TRIGGER IF NOT EXISTS trg_ztna_dexpl_no_update BEFORE UPDATE ON ztna_decision_explanations
    BEGIN SELECT RAISE(ABORT, 'ztna_decision_explanations is append-only'); END;
  CREATE TRIGGER IF NOT EXISTS trg_ztna_dexpl_no_delete BEFORE DELETE ON ztna_decision_explanations
    BEGIN SELECT RAISE(ABORT, 'ztna_decision_explanations is append-only'); END;

  CREATE TABLE IF NOT EXISTS ztna_decision_reasons (
    tenant_id TEXT NOT NULL,
    decision_id TEXT NOT NULL,
    seq INTEGER NOT NULL,
    code TEXT NOT NULL,
    outcome TEXT NOT NULL,
    evaluated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, decision_id, seq),
    FOREIGN KEY (tenant_id, decision_id) REFERENCES ztna_decisions(tenant_id, id)
  );
  CREATE INDEX IF NOT EXISTS idx_ztna_dreason_code ON ztna_decision_reasons(tenant_id, code, evaluated_at DESC);
  CREATE TRIGGER IF NOT EXISTS trg_ztna_dreason_no_update BEFORE UPDATE ON ztna_decision_reasons
    BEGIN SELECT RAISE(ABORT, 'ztna_decision_reasons is append-only'); END;
  CREATE TRIGGER IF NOT EXISTS trg_ztna_dreason_no_delete BEFORE DELETE ON ztna_decision_reasons
    BEGIN SELECT RAISE(ABORT, 'ztna_decision_reasons is append-only'); END;

  CREATE TABLE IF NOT EXISTS ztna_decision_replays (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    decision_id TEXT NOT NULL,
    mode TEXT NOT NULL,
    result TEXT NOT NULL CHECK (result IN ('MATCH', 'MISMATCH', 'NOT_REPLAYABLE')),
    reason_code TEXT,
    record_json TEXT NOT NULL,
    idempotency_key TEXT NOT NULL,
    requested_by TEXT NOT NULL,
    evaluator_version TEXT NOT NULL,
    ledger_record_id TEXT,
    created_at TEXT NOT NULL,
    UNIQUE (tenant_id, idempotency_key),
    FOREIGN KEY (tenant_id, decision_id) REFERENCES ztna_decisions(tenant_id, id)
  );
  CREATE INDEX IF NOT EXISTS idx_ztna_dreplay_decision ON ztna_decision_replays(tenant_id, decision_id, created_at);
  CREATE TRIGGER IF NOT EXISTS trg_ztna_dreplay_no_update BEFORE UPDATE ON ztna_decision_replays
    BEGIN SELECT RAISE(ABORT, 'ztna_decision_replays is append-only'); END;
  CREATE TRIGGER IF NOT EXISTS trg_ztna_dreplay_no_delete BEFORE DELETE ON ztna_decision_replays
    BEGIN SELECT RAISE(ABORT, 'ztna_decision_replays is append-only'); END;
`;

/** Applies the additive schema atomically (SQLite DDL is transactional): all objects or none. */
/**
 * Aggregation support (Phase 8 finding Z7-F-05): a VIRTUAL generated column exposing the
 * decision-time identity risk level, plus covering indexes so dashboard aggregates are
 * index-only instead of parsing record_json for every row.
 */
export const DECISION_ANALYTICS_DDL = `
  CREATE INDEX IF NOT EXISTS idx_ztna_decisions_agg ON ztna_decisions(tenant_id, evaluated_at, decision, matched_policy_id, application_id);
  CREATE INDEX IF NOT EXISTS idx_ztna_decisions_risk ON ztna_decisions(tenant_id, evaluated_at, di_identity_risk_level);
  CREATE INDEX IF NOT EXISTS idx_ztna_dreason_agg ON ztna_decision_reasons(tenant_id, evaluated_at, code, outcome);
`;

export function applyDecisionIntelligenceSchema(db: any): void {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(DECISION_INTELLIGENCE_DDL);
    const cols = new Set((db.prepare(`PRAGMA table_xinfo(ztna_decisions)`).all() as any[]).map(c => c.name));
    if (!cols.has('di_identity_risk_level')) {
      db.exec(`ALTER TABLE ztna_decisions ADD COLUMN di_identity_risk_level TEXT GENERATED ALWAYS AS (CASE WHEN json_extract(record_json, '$.recordSchemaVersion') >= 2 THEN coalesce(json_extract(record_json, '$.inputSnapshot.identity.identityRiskLevel'), 'NOT_RECORDED') END) VIRTUAL`);
    }
    db.exec(DECISION_ANALYTICS_DDL);
    db.exec('COMMIT');
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch { /* already rolled back */ }
    throw err;
  }
}

export interface DecisionRow {
  id: string;
  tenantId: string;
  decision: string;
  subjectUserId: string;
  applicationId: string;
  matchedPolicyId: string | null;
  evaluatedAt: string;
  recordJson: string | null;
}

export interface ExplanationRow {
  id: string; tenantId: string; decisionId: string; schemaVersion: number; templateVersion: string; evaluatorVersion: string;
  status: 'BUILT' | 'FAILED'; explanationJson: string | null; errorCode: string | null; decisionDigest: string;
  explanationDigest: string | null; ledgerRecordId: string | null; ledgerIntegrityHash: string | null; createdAt: string;
}

export interface ReplayRow {
  id: string; tenantId: string; decisionId: string; mode: string; result: 'MATCH' | 'MISMATCH' | 'NOT_REPLAYABLE';
  reasonCode: string | null; record: any; idempotencyKey: string; requestedBy: string; evaluatorVersion: string;
  ledgerRecordId: string | null; createdAt: string;
}

export interface DecisionListFilter {
  decision?: string;
  applicationId?: string;
  userId?: string;
  policyId?: string;
  reasonCode?: string;
  fromIso: string;
  toIso: string;
  cursor?: { evaluatedAt: string; id: string } | null;
  limit: number;
}

const mapDecision = (r: any): DecisionRow => ({
  id: r.id, tenantId: r.tenant_id, decision: r.decision, subjectUserId: r.subject_user_id, applicationId: r.application_id,
  matchedPolicyId: r.matched_policy_id ?? null, evaluatedAt: r.evaluated_at, recordJson: r.record_json ?? null,
});
const mapExplanation = (r: any): ExplanationRow => ({
  id: r.id, tenantId: r.tenant_id, decisionId: r.decision_id, schemaVersion: r.schema_version, templateVersion: r.template_version,
  evaluatorVersion: r.evaluator_version, status: r.status, explanationJson: r.explanation_json, errorCode: r.error_code,
  decisionDigest: r.decision_digest, explanationDigest: r.explanation_digest, ledgerRecordId: r.ledger_record_id,
  ledgerIntegrityHash: r.ledger_integrity_hash, createdAt: r.created_at,
});
const mapReplay = (r: any): ReplayRow => ({
  id: r.id, tenantId: r.tenant_id, decisionId: r.decision_id, mode: r.mode, result: r.result, reasonCode: r.reason_code,
  record: JSON.parse(r.record_json), idempotencyKey: r.idempotency_key, requestedBy: r.requested_by,
  evaluatorVersion: r.evaluator_version, ledgerRecordId: r.ledger_record_id, createdAt: r.created_at,
});

export class ZtnaDecisionRepository {
  private static instance: ZtnaDecisionRepository;
  private ready = false;
  public static getInstance(): ZtnaDecisionRepository {
    if (!ZtnaDecisionRepository.instance) ZtnaDecisionRepository.instance = new ZtnaDecisionRepository();
    return ZtnaDecisionRepository.instance;
  }

  /**
   * Item-7 schema. L9 database safety guard: created only when explicitly enabled for an allowlisted,
   * non-production database (SKANDA_ZTNA_SCHEMA_AUTOCREATE + SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST); otherwise
   * verified read-only, failing safely (503) when anything is missing. Never applied implicitly.
   */
  public ensureSchema(): void {
    if (this.ready) return;
    if (!isSqliteBackendAvailable()) throw new ZtnaError('PERSISTENCE_UNAVAILABLE', 'Decision intelligence requires the SQLite backend');
    // The base ZTNA schema (ztna_decisions.record_json) must exist first (itself guarded).
    ztnaRepository.getDecisions('__schema_probe__', 1);
    const db: any = sqliteManager.getDb();
    guardedEnsureSchema({
      label: 'ZTNA decision-intelligence schema',
      db,
      dbPath: String((sqliteManager as any).dbPath || ''),
      objects: [...objectsInDdl(DECISION_INTELLIGENCE_DDL), ...objectsInDdl(DECISION_ANALYTICS_DDL)],
      columns: { ztna_decisions: ['di_identity_risk_level'] },
      create: () => applyDecisionIntelligenceSchema(db),
    });
    this.ready = true;
  }

  private rows<T = any>(sql: string, params: unknown[] = []): T[] {
    this.ensureSchema();
    return sqliteManager.query<T>(sql, params).rows;
  }

  // ── Decisions (read only) ─────────────────────────────────────────────────
  public getDecision(tenantId: string, decisionId: string): DecisionRow | null {
    const r = this.rows(`SELECT * FROM ztna_decisions WHERE tenant_id = ? AND id = ?`, [tenantId, decisionId])[0];
    return r ? mapDecision(r) : null;
  }

  /** Keyset pagination, newest first. Every filter is a bound parameter on an indexed column. */
  public listDecisions(tenantId: string, f: DecisionListFilter): DecisionRow[] {
    const where: string[] = ['d.tenant_id = ?', 'd.evaluated_at >= ?', 'd.evaluated_at <= ?'];
    const params: unknown[] = [tenantId, f.fromIso, f.toIso];
    if (f.decision) { where.push('d.decision = ?'); params.push(f.decision); }
    if (f.applicationId) { where.push('d.application_id = ?'); params.push(f.applicationId); }
    if (f.userId) { where.push('d.subject_user_id = ?'); params.push(f.userId); }
    if (f.policyId) { where.push('d.matched_policy_id = ?'); params.push(f.policyId); }
    if (f.reasonCode) { where.push('EXISTS (SELECT 1 FROM ztna_decision_reasons r WHERE r.tenant_id = d.tenant_id AND r.decision_id = d.id AND r.code = ?)'); params.push(f.reasonCode); }
    if (f.cursor) { where.push('(d.evaluated_at < ? OR (d.evaluated_at = ? AND d.id < ?))'); params.push(f.cursor.evaluatedAt, f.cursor.evaluatedAt, f.cursor.id); }
    params.push(f.limit);
    return this.rows(
      `SELECT d.id, d.tenant_id, d.decision, d.subject_user_id, d.application_id, d.matched_policy_id, d.evaluated_at, d.record_json
       FROM ztna_decisions d WHERE ${where.join(' AND ')} ORDER BY d.evaluated_at DESC, d.id DESC LIMIT ?`, params,
    ).map(mapDecision);
  }

  /** Decisions that have neither a BUILT nor a FAILED explanation for the template version (outbox sweep). */
  public pendingExplanationIds(tenantId: string, templateVersion: string, limit: number): string[] {
    return this.rows<{ id: string }>(
      `SELECT d.id FROM ztna_decisions d WHERE d.tenant_id = ? AND d.record_json IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM ztna_decision_explanations e WHERE e.tenant_id = d.tenant_id AND e.decision_id = d.id AND e.template_version = ?)
       ORDER BY d.evaluated_at DESC LIMIT ?`, [tenantId, templateVersion, Math.min(Math.max(limit, 1), 1000)],
    ).map(r => r.id);
  }

  // ── Explanations ──────────────────────────────────────────────────────────
  public getExplanations(tenantId: string, decisionId: string): ExplanationRow[] {
    return this.rows(`SELECT * FROM ztna_decision_explanations WHERE tenant_id = ? AND decision_id = ? ORDER BY created_at ASC`, [tenantId, decisionId]).map(mapExplanation);
  }

  /** Inserts the explanation and its reason rows atomically. Returns false if this (decision, template, status) already exists. */
  public insertExplanation(row: ExplanationRow, reasons: Array<{ code: string; outcome: string }>, evaluatedAt: string): boolean {
    this.ensureSchema();
    const db: any = sqliteManager.getDb();
    db.exec('BEGIN IMMEDIATE');
    try {
      const inserted = this.insertExplanationInCurrentTransaction(row, reasons, evaluatedAt);
      db.exec(inserted ? 'COMMIT' : 'ROLLBACK');
      return inserted;
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch { /* already rolled back */ }
      throw err;
    }
  }

  /**
   * Ledger-concurrency remediation (SKANDA-ZTNA production assurance, finding Z7P-F-11):
   * the same idempotency check and insert as insertExplanation, but WITHOUT transaction
   * control, for use inside a write transaction the caller already holds (the durable audit
   * ledger's append transaction). Returns false when the logical key
   * (tenant, decision, template version, status) already exists; the caller then aborts.
   */
  public insertExplanationInCurrentTransaction(row: ExplanationRow, reasons: Array<{ code: string; outcome: string }>, evaluatedAt: string): boolean {
    const db: any = sqliteManager.getDb();
    {
      const exists = db.prepare(`SELECT 1 FROM ztna_decision_explanations WHERE tenant_id = ? AND decision_id = ? AND template_version = ? AND status = ?`)
        .get(row.tenantId, row.decisionId, row.templateVersion, row.status);
      if (exists) return false;
      db.prepare(
        `INSERT INTO ztna_decision_explanations (id, tenant_id, decision_id, schema_version, template_version, evaluator_version, status,
          explanation_json, error_code, decision_digest, explanation_digest, ledger_record_id, ledger_integrity_hash, decision_evaluated_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(row.id, row.tenantId, row.decisionId, row.schemaVersion, row.templateVersion, row.evaluatorVersion, row.status,
        row.explanationJson, row.errorCode, row.decisionDigest, row.explanationDigest, row.ledgerRecordId, row.ledgerIntegrityHash, evaluatedAt, row.createdAt);
      if (row.status === 'BUILT') {
        const hasReasons = db.prepare(`SELECT 1 FROM ztna_decision_reasons WHERE tenant_id = ? AND decision_id = ? LIMIT 1`).get(row.tenantId, row.decisionId);
        if (!hasReasons) {
          const ins = db.prepare(`INSERT INTO ztna_decision_reasons (tenant_id, decision_id, seq, code, outcome, evaluated_at) VALUES (?, ?, ?, ?, ?, ?)`);
          reasons.forEach((r, i) => ins.run(row.tenantId, row.decisionId, i, r.code, r.outcome, evaluatedAt));
        }
      }
      return true;
    }
  }

  // ── Replays ───────────────────────────────────────────────────────────────
  public getReplayByKey(tenantId: string, key: string): ReplayRow | null {
    const r = this.rows(`SELECT * FROM ztna_decision_replays WHERE tenant_id = ? AND idempotency_key = ?`, [tenantId, key])[0];
    return r ? mapReplay(r) : null;
  }
  public getReplays(tenantId: string, decisionId: string): ReplayRow[] {
    return this.rows(`SELECT * FROM ztna_decision_replays WHERE tenant_id = ? AND decision_id = ? ORDER BY created_at ASC`, [tenantId, decisionId]).map(mapReplay);
  }
  /**
   * Z7P-F-11 remediation: idempotency check and insert for a replay, WITHOUT transaction
   * control (caller holds the ledger's write transaction). Returns the existing row for the
   * tenant-scoped idempotency key instead of inserting when one is already present.
   */
  public insertReplayIfAbsentInCurrentTransaction(row: ReplayRow): { inserted: boolean; existing: ReplayRow | null } {
    const db: any = sqliteManager.getDb();
    const prior = db.prepare(`SELECT * FROM ztna_decision_replays WHERE tenant_id = ? AND idempotency_key = ?`).get(row.tenantId, row.idempotencyKey);
    if (prior) return { inserted: false, existing: mapReplay(prior) };
    db.prepare(
      `INSERT INTO ztna_decision_replays (id, tenant_id, decision_id, mode, result, reason_code, record_json, idempotency_key, requested_by, evaluator_version, ledger_record_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(row.id, row.tenantId, row.decisionId, row.mode, row.result, row.reasonCode, JSON.stringify(row.record), row.idempotencyKey, row.requestedBy, row.evaluatorVersion, row.ledgerRecordId, row.createdAt);
    return { inserted: true, existing: null };
  }

  public insertReplay(row: ReplayRow): void {
    this.ensureSchema();
    sqliteManager.execute(
      `INSERT INTO ztna_decision_replays (id, tenant_id, decision_id, mode, result, reason_code, record_json, idempotency_key, requested_by, evaluator_version, ledger_record_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [row.id, row.tenantId, row.decisionId, row.mode, row.result, row.reasonCode, JSON.stringify(row.record), row.idempotencyKey, row.requestedBy, row.evaluatorVersion, row.ledgerRecordId, row.createdAt],
    );
  }

  // ── Analytics (aggregate, tenant-scoped) ──────────────────────────────────
  public countByOutcome(tenantId: string, fromIso: string, toIso: string): Array<{ key: string; count: number }> {
    return this.rows(`SELECT decision AS key, COUNT(*) AS count FROM ztna_decisions WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? GROUP BY decision ORDER BY count DESC`, [tenantId, fromIso, toIso]);
  }
  public countByReason(tenantId: string, fromIso: string, toIso: string): Array<{ key: string; outcome: string; count: number }> {
    return this.rows(`SELECT code AS key, outcome, COUNT(*) AS count FROM ztna_decision_reasons INDEXED BY idx_ztna_dreason_agg WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? GROUP BY code, outcome ORDER BY count DESC`, [tenantId, fromIso, toIso]);
  }
  public countByPolicy(tenantId: string, fromIso: string, toIso: string): Array<{ key: string; decision: string; count: number }> {
    return this.rows(`SELECT matched_policy_id AS key, decision, COUNT(*) AS count FROM ztna_decisions INDEXED BY idx_ztna_decisions_agg WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? GROUP BY matched_policy_id, decision ORDER BY count DESC LIMIT 200`, [tenantId, fromIso, toIso]);
  }
  public countByApplication(tenantId: string, fromIso: string, toIso: string): Array<{ key: string; decision: string; count: number }> {
    return this.rows(`SELECT application_id AS key, decision, COUNT(*) AS count FROM ztna_decisions INDEXED BY idx_ztna_decisions_agg WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? GROUP BY application_id, decision ORDER BY count DESC LIMIT 200`, [tenantId, fromIso, toIso]);
  }
  public trend(tenantId: string, fromIso: string, toIso: string, bucketChars: number): Array<{ bucket: string; decision: string; count: number }> {
    return this.rows(`SELECT substr(evaluated_at, 1, ?) AS bucket, decision, COUNT(*) AS count FROM ztna_decisions INDEXED BY idx_ztna_decisions_agg WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? GROUP BY bucket, decision ORDER BY bucket ASC`, [bucketChars, tenantId, fromIso, toIso]);
  }
  public riskDistribution(tenantId: string, fromIso: string, toIso: string): Array<{ key: string | null; count: number }> {
    return this.rows(`SELECT di_identity_risk_level AS key, COUNT(*) AS count FROM ztna_decisions INDEXED BY idx_ztna_decisions_risk WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? AND di_identity_risk_level IS NOT NULL GROUP BY key ORDER BY count DESC`, [tenantId, fromIso, toIso]);
  }
  /** Index-only counts (idx_ztna_dexpl_coverage) — no per-decision subqueries (Z7-F-05). */
  public explanationCoverage(tenantId: string, fromIso: string, toIso: string, templateVersion: string): { total: number; built: number; failed: number } {
    const total = Number(this.rows<any>(`SELECT COUNT(*) AS c FROM ztna_decisions INDEXED BY idx_ztna_decisions_agg WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ?`, [tenantId, fromIso, toIso])[0]?.c || 0);
    const built = Number(this.rows<any>(`SELECT COUNT(*) AS c FROM ztna_decision_explanations WHERE tenant_id = ? AND template_version = ? AND status = 'BUILT' AND decision_evaluated_at >= ? AND decision_evaluated_at <= ?`, [tenantId, templateVersion, fromIso, toIso])[0]?.c || 0);
    const failed = Number(this.rows<any>(
      `SELECT COUNT(*) AS c FROM ztna_decision_explanations f WHERE f.tenant_id = ? AND f.template_version = ? AND f.status = 'FAILED' AND f.decision_evaluated_at >= ? AND f.decision_evaluated_at <= ?
       AND NOT EXISTS (SELECT 1 FROM ztna_decision_explanations b WHERE b.tenant_id = f.tenant_id AND b.decision_id = f.decision_id AND b.template_version = f.template_version AND b.status = 'BUILT')`,
      [tenantId, templateVersion, fromIso, toIso])[0]?.c || 0);
    return { total, built, failed };
  }

  /** EXPLAIN QUERY PLAN for evidence (tests only). */
  public explainPlan(sql: string, params: unknown[]): string[] {
    return this.rows<any>(`EXPLAIN QUERY PLAN ${sql}`, params).map(r => String(r.detail));
  }
}

export const ztnaDecisionRepository = ZtnaDecisionRepository.getInstance();

/** Parses a stored decision record (tenant re-asserted from the row, never from JSON). */
export function parseDecisionRecord(row: DecisionRow): ZtnaAccessDecision | null {
  if (!row.recordJson) return null;
  try { return { ...(JSON.parse(row.recordJson) as ZtnaAccessDecision), tenantId: row.tenantId }; } catch { return null; }
}
