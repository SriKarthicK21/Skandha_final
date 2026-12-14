// ============================================================================
// SKANDA ZTNA — DECISION INTELLIGENCE SCHEMA REHEARSAL (P1 item 7, Phase 2)
// Disposable database only (tests/ztna/env.ts sets SQLITE_DB_PATH to a temp dir).
// Atomic apply, failure atomicity, constraints, foreign keys, append-only triggers,
// index use (query plans) and rollback with before/after schema comparison.
// ============================================================================
import './ztna/env.js';
import { TEST_DB_DIR } from './ztna/env.js';
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { sqliteManager } from '../server/db/sqliteManager.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { ztnaDecisionRepository, applyDecisionIntelligenceSchema } from '../server/repositories/ZtnaDecisionRepository.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy } from './ztna/helpers.js';

process.env.SKANDA_ZTNA_EXPLAIN_ON_DECISION = 'off';
const db = () => sqliteManager.getDb() as any;
const schema = () => [
  ...(db().prepare(`SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name`).all() as any[]).map(r => `${r.type}|${r.name}|${r.sql}`),
  ...(db().prepare(`PRAGMA table_xinfo(ztna_decisions)`).all() as any[]).map(c => `col|${c.name}|${c.type}|${c.hidden}`),
];
const OBJECTS = ['idx_ztna_decisions_agg', 'idx_ztna_decisions_risk', 'idx_ztna_dreason_agg', 'ztna_decision_explanations', 'ztna_decision_reasons', 'ztna_decision_replays', 'ux_ztna_decisions_tenant_id', 'idx_ztna_decisions_keyset', 'trg_ztna_decisions_no_update'];
const exists = (name: string) => !!db().prepare(`SELECT 1 FROM sqlite_master WHERE name = ?`).get(name);
let baseSchema: string[] = [];
let tA = '', tB = '', decA = '', decB = '';

test('Path override honoured: the disposable database is in the temp directory', () => {
  ztnaRepository.getDecisions('__probe__', 1);
  const file = (db().prepare('PRAGMA database_list').all() as any[]).find(d => d.name === 'main')?.file;
  assert.ok(String(file).startsWith(TEST_DB_DIR), String(file));
  assert.equal(path.basename(String(file)), 'ztna-test.sqlite');
  assert.equal(Number((db().prepare('PRAGMA foreign_keys').get() as any).foreign_keys), 1, 'foreign keys enforced on this connection');
});

test('Failure atomicity: a failing statement mid-migration leaves no partial schema', () => {
  baseSchema = schema();
  db().exec(`CREATE VIEW ztna_decision_replays AS SELECT 1 AS x`); // makes a later CREATE INDEX fail
  assert.throws(() => applyDecisionIntelligenceSchema(db()));
  for (const o of OBJECTS.filter(o => o !== 'ztna_decision_replays')) assert.equal(exists(o), false, `${o} must not exist after a failed apply`);
  db().exec(`DROP VIEW ztna_decision_replays`);
  assert.deepEqual(schema(), baseSchema);
});

test('Apply: objects, idempotent re-apply', () => {
  ztnaDecisionRepository.ensureSchema();
  for (const o of OBJECTS) assert.ok(exists(o), o);
  applyDecisionIntelligenceSchema(db()); // second apply is a no-op
  assert.ok(exists('trg_ztna_dreplay_no_delete'));
});

test('Decisions recorded through the real engine (two tenants)', async () => {
  tA = newTenant('sch'); tB = newTenant('sch');
  for (const t of [tA, tB]) { enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1'); const a = addApp(t); publishPolicy(t, [a.id]); }
  const appA = ztnaRepository.getApplications(tA)[0].id, appB = ztnaRepository.getApplications(tB)[0].id;
  decA = (await ztnaPolicyEngine.evaluateAccess({ tenantId: tA, userId: 'u1', applicationId: appA, deviceId: 'd1' })).decisionId;
  decB = (await ztnaPolicyEngine.evaluateAccess({ tenantId: tB, userId: 'u1', applicationId: appB, deviceId: 'd1' })).decisionId;
});

test('Foreign keys: a child row cannot reference another tenant\'s decision', () => {
  const ins = (tenant: string, dec: string) => db().prepare(`INSERT INTO ztna_decision_reasons (tenant_id, decision_id, seq, code, outcome, evaluated_at) VALUES (?, ?, 0, 'X', 'DENY', ?)`).run(tenant, dec, new Date().toISOString());
  assert.throws(() => ins(tB, decA), /FOREIGN KEY/);
  assert.throws(() => ins(tA, 'dec-does-not-exist'), /FOREIGN KEY/);
  assert.throws(() => db().prepare(`INSERT INTO ztna_decision_replays (id, tenant_id, decision_id, mode, result, record_json, idempotency_key, requested_by, evaluator_version, created_at) VALUES ('r1', ?, ?, 'M', 'MATCH', '{}', 'k-12345678', 'u', 'v', 'now')`).run(tB, decA), /FOREIGN KEY/);
});

test('Constraints: result/status CHECKs and per-tenant idempotency key uniqueness', () => {
  const rp = (id: string, key: string, result = 'MATCH') => db().prepare(`INSERT INTO ztna_decision_replays (id, tenant_id, decision_id, mode, result, record_json, idempotency_key, requested_by, evaluator_version, created_at) VALUES (?, ?, ?, 'M', ?, '{}', ?, 'u', 'v', 'now')`).run(id, tA, decA, result, key);
  assert.throws(() => rp('r-bad', 'key-aaaa-1', 'MAYBE'), /CHECK/);
  rp('r-ok', 'key-aaaa-2');
  assert.throws(() => rp('r-dup', 'key-aaaa-2'), /UNIQUE/);
  assert.throws(() => db().prepare(`INSERT INTO ztna_decision_explanations (id, tenant_id, decision_id, schema_version, template_version, evaluator_version, status, decision_digest, decision_evaluated_at, created_at) VALUES ('e1', ?, ?, 1, 't', 'v', 'DRAFT', 'd', 'now', 'now')`).run(tA, decA), /CHECK/);
});

test('Append-only: UPDATE and DELETE rejected on decisions, explanations, reasons and replays', () => {
  for (const [table, where] of [['ztna_decisions', `id = '${decA}'`], ['ztna_decision_replays', `id = 'r-ok'`]]) {
    assert.throws(() => db().exec(`UPDATE ${table} SET tenant_id = tenant_id WHERE ${where}`), /append-only/, table);
    assert.throws(() => db().exec(`DELETE FROM ${table} WHERE ${where}`), /append-only/, table);
  }
  db().prepare(`INSERT INTO ztna_decision_reasons (tenant_id, decision_id, seq, code, outcome, evaluated_at) VALUES (?, ?, 9, 'X', 'DENY', 'now')`).run(tA, decA);
  assert.throws(() => db().exec(`UPDATE ztna_decision_reasons SET code = 'Y'`), /append-only/);
  assert.throws(() => db().exec(`DELETE FROM ztna_decision_reasons`), /append-only/);
  db().prepare(`INSERT INTO ztna_decision_explanations (id, tenant_id, decision_id, schema_version, template_version, evaluator_version, status, decision_digest, decision_evaluated_at, created_at) VALUES ('e2', ?, ?, 1, 't', 'v', 'FAILED', 'd', 'now', 'now')`).run(tA, decA);
  assert.throws(() => db().exec(`UPDATE ztna_decision_explanations SET status = 'BUILT'`), /append-only/);
  assert.throws(() => db().exec(`DELETE FROM ztna_decision_explanations`), /append-only/);
});

test('Query plans: investigation queries use the new indexes', () => {
  const plan = (sql: string, p: unknown[]) => ztnaDecisionRepository.explainPlan(sql, p).join(' | ');
  const base = `SELECT id FROM ztna_decisions d WHERE d.tenant_id = ? AND d.evaluated_at >= ? AND d.evaluated_at <= ?`;
  const lo = '2000-01-01', hi = '2999-01-01';
  assert.match(plan(`${base} ORDER BY d.evaluated_at DESC, d.id DESC LIMIT 26`, [tA, lo, hi]), /idx_ztna_decisions_keyset/);
  assert.match(plan(`${base} AND d.decision = ? ORDER BY d.evaluated_at DESC, d.id DESC LIMIT 26`, [tA, lo, hi, 'DENY']), /idx_ztna_decisions_(outcome|keyset)/);
  assert.match(plan(`${base} AND d.application_id = ? ORDER BY d.evaluated_at DESC LIMIT 26`, [tA, lo, hi, 'x']), /idx_ztna_decisions_(app|keyset)/);
  assert.match(plan(`${base} AND d.subject_user_id = ? ORDER BY d.evaluated_at DESC LIMIT 26`, [tA, lo, hi, 'u1']), /idx_ztna_decisions_(subject|keyset)/);
  assert.match(plan(`SELECT code, COUNT(*) FROM ztna_decision_reasons WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? GROUP BY code`, [tA, lo, hi]), /idx_ztna_dreason_(code|agg)|sqlite_autoindex_ztna_decision_reasons/);
  // Dashboard aggregates are index-only (Z7-F-05): covering indexes, no record_json parsing.
  assert.match(plan(`SELECT di_identity_risk_level AS key, COUNT(*) FROM ztna_decisions INDEXED BY idx_ztna_decisions_risk WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? AND di_identity_risk_level IS NOT NULL GROUP BY key`, [tA, lo, hi]), /USING (COVERING )?INDEX idx_ztna_decisions_risk/);
  assert.match(plan(`SELECT matched_policy_id, decision, COUNT(*) FROM ztna_decisions INDEXED BY idx_ztna_decisions_agg WHERE tenant_id = ? AND evaluated_at >= ? AND evaluated_at <= ? GROUP BY matched_policy_id, decision`, [tA, lo, hi]), /COVERING INDEX idx_ztna_decisions_agg/);
  assert.doesNotMatch(plan(`${base} ORDER BY d.evaluated_at DESC, d.id DESC LIMIT 26`, [tA, lo, hi]), /SCAN d\b(?! USING)/);
});

test('Rollback: rollback script restores the pre-migration schema exactly; data in ztna_decisions untouched', () => {
  const before = (db().prepare(`SELECT COUNT(*) AS c FROM ztna_decisions`).get() as any).c;
  const sql = fs.readFileSync(path.join(process.cwd(), 'docs/ztna/migrations/ztna_decision_intelligence_rollback.sql'), 'utf8');
  db().exec(sql);
  assert.deepEqual(schema(), baseSchema);
  assert.equal((db().prepare(`SELECT COUNT(*) AS c FROM ztna_decisions`).get() as any).c, before);
  // Re-apply after rollback works (forward again).
  applyDecisionIntelligenceSchema(db());
  for (const o of OBJECTS) assert.ok(exists(o), o);
});

run('ztna-decision-schema');
