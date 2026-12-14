// ============================================================================
// SKANDA ZTNA — finding Z7P-F-11 regression: exactly one audit-ledger entry per logical
// operation when several OPERATING-SYSTEM PROCESSES share one SQLite database.
// Declared semantics (production assurance directive §5.3/§5.7):
//  - explanation: exactly one BUILT row and exactly one ZTNA_DECISION_EXPLAINED ledger entry per
//    (tenant, decision, template version); no ledger entry without its row;
//  - replay: exactly one replay row and one ZTNA_DECISION_REPLAYED ledger entry per tenant-scoped
//    idempotency key; concurrent callers with the same key get the same replay (never an error);
//  - the hash chain verifies; no cross-tenant reference.
// Scope: SQLite on one host (the tested driver is reported). Not a distributed guarantee.
// Requires the platform audit service's atomic in-transaction hook; without it this suite FAILS
// (that is the open defect, not a test problem).
// Disposable DB (tests/ztna/env.ts), SYNTHETIC data only.
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { TEST_DB_DIR } from './ztna/env.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy } from './ztna/helpers.js';
import { sqliteManager, getSqliteDriverInfo } from '../server/db/sqliteManager.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaDecisionExplanationService } from '../server/services/ztna/decision/ZtnaDecisionExplanationService.js';
import { ztnaDecisionRepository } from '../server/repositories/ZtnaDecisionRepository.js';
import { enterpriseAuditService } from '../server/services/EnterpriseAuditService.js';

const PROCS = Number(process.env.LEDGER_TEST_PROCS || 4);
const N = Number(process.env.LEDGER_TEST_N || 400);
const db = () => sqliteManager.getDb() as any;
const tsx = path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');

async function runChildren(mode: 'sweep' | 'replay', tenant: string, decisionId = ''): Promise<string[]> {
  const go = path.join(TEST_DB_DIR, `go-${mode}-${Date.now()}`);
  const env = { ...process.env, LEDGER_TEST_MODE: mode, LEDGER_TEST_TENANT: tenant, LEDGER_TEST_DECISION: decisionId, LEDGER_TEST_GO: go, SKANDA_ZTNA_JOBS: 'off' };
  const kids = Array.from({ length: PROCS }, () => spawn(process.execPath, [tsx, path.join('tests', 'ztna', 'ledgerConcurrencyChild.ts')], { env, cwd: process.cwd() }));
  const outputs = kids.map(k => new Promise<string>(resolve => { let o = ''; k.stdout.on('data', d => o += d); k.stderr.on('data', d => o += d); k.on('close', () => resolve(o)); }));
  // Readiness handshake: release all children together once every one has loaded (max 90 s).
  const readyCount = () => fs.readdirSync(TEST_DB_DIR).filter(f => f.startsWith(path.basename(go) + '.ready-')).length;
  const t0 = Date.now();
  while (readyCount() < PROCS && Date.now() - t0 < 90000) await new Promise(r => setTimeout(r, 20));
  assert.equal(readyCount(), PROCS, 'all children loaded before the race');
  fs.writeFileSync(go, '1');
  return Promise.all(outputs);
}

function explainInvariants(tenant: string) {
  const ledger = (db().prepare(`SELECT record_json FROM platform_audit_ledger WHERE tenant_id = ? AND action = 'ZTNA_DECISION_EXPLAINED'`).all(tenant) as any[]).map(r => JSON.parse(r.record_json));
  const perKey = new Map<string, number>();
  for (const j of ledger) { const k = `${j.entityId}|${j.newState?.templateVersion}`; perKey.set(k, (perKey.get(k) || 0) + 1); }
  const built = db().prepare(`SELECT decision_id, ledger_record_id FROM ztna_decision_explanations WHERE tenant_id = ? AND status = 'BUILT'`).all(tenant) as any[];
  const rowLedger = new Set(built.map(b => b.ledger_record_id));
  return {
    built: built.length,
    distinctDecisionsBuilt: new Set(built.map(b => b.decision_id)).size,
    ledgerEntries: ledger.length,
    duplicatedKeys: [...perKey.values()].filter(n => n > 1).length,
    orphanLedgerEntries: ledger.filter(j => !rowLedger.has(j.id)).length,
    rowsWithoutLedger: built.filter(b => !ledger.some(j => j.id === b.ledger_record_id)).length,
  };
}

test(`Driver under test is reported (scope of every guarantee below)`, () => {
  console.log('DRIVER ' + JSON.stringify(getSqliteDriverInfo()));
});

for (const rep of [1, 2]) {
  test(`Explanations: ${PROCS} processes sweep ${N} pending decisions concurrently (rep ${rep}) ⇒ one row and one ledger entry per decision`, async () => {
    const t = newTenant(`lc${rep}`); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
    const a = addApp(t).id; publishPolicy(t, [a]);
    ztnaDecisionRepository.ensureSchema(); // item-7 tables exist before the race (lazy schema)
    const orig = ztnaDecisionExplanationService.buildAndStore.bind(ztnaDecisionExplanationService);
    // Leave explanations pending: the PDP's post-record hook (setImmediate) must stay a no-op in this
    // parent until the children have raced, otherwise the parent builds everything first.
    (ztnaDecisionExplanationService as any).buildAndStore = () => ({ status: 'SKIPPED' });
    let outs: string[] = [];
    try {
      for (let i = 0; i < N; i++) await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: a, deviceId: 'd1' } as any);
      await new Promise(r => setImmediate(r));
      const pending = Number(db().prepare(`SELECT COUNT(*) c FROM ztna_decisions d WHERE d.tenant_id = ? AND NOT EXISTS (SELECT 1 FROM ztna_decision_explanations e WHERE e.tenant_id = d.tenant_id AND e.decision_id = d.id)`).get(t).c);
      assert.equal(pending, N, 'precondition: every decision is still pending before the race');
      outs = await runChildren('sweep', t);
    } finally { (ztnaDecisionExplanationService as any).buildAndStore = orig; }
    assert.ok(outs.every(o => o.includes('CHILD_RESULT')), 'every child completed: ' + outs.filter(o => !o.includes('CHILD_RESULT')).map(o => o.slice(-300)).join(' | '));
    const inv = explainInvariants(t);
    console.log('INVARIANTS ' + JSON.stringify(inv));
    assert.equal(inv.distinctDecisionsBuilt, N); assert.equal(inv.built, N);
    assert.equal(inv.duplicatedKeys, 0, 'no logical key has two ledger entries');
    assert.equal(inv.orphanLedgerEntries, 0, 'no ledger entry without its explanation row');
    assert.equal(inv.rowsWithoutLedger, 0, 'no explanation row without its ledger entry');
    assert.equal(inv.ledgerEntries, N);
  });
}

test(`Replays: ${PROCS} processes × 3 shared idempotency keys ⇒ 3 rows, 3 ledger entries, no errors`, async () => {
  const t = newTenant('lcr'); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const a = addApp(t).id; publishPolicy(t, [a]);
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: a, deviceId: 'd1' } as any);
  const outs = await runChildren('replay', t, d.decisionId);
  const results = outs.flatMap(o => { const m = o.match(/CHILD_RESULT (.*)/); return m ? JSON.parse(m[1]) : ['NO_RESULT']; });
  assert.ok(!results.some((r: string) => r.startsWith('ERR') || r === 'NO_RESULT'), JSON.stringify(results));
  assert.equal(results.filter((r: string) => r === 'NEW').length, 3, 'exactly one NEW per key');
  const rows = Number(db().prepare('SELECT COUNT(*) c FROM ztna_decision_replays WHERE tenant_id = ?').get(t).c);
  const ledger = Number(db().prepare(`SELECT COUNT(*) c FROM platform_audit_ledger WHERE tenant_id = ? AND action = 'ZTNA_DECISION_REPLAYED'`).get(t).c);
  assert.equal(rows, 3); assert.equal(ledger, 3);
});

test('Hash chain verifies after all concurrent appends; no cross-tenant reference', () => {
  assert.equal(enterpriseAuditService.verifyAuditChainIntegrity().valid, true);
  const x = Number(db().prepare('SELECT COUNT(*) c FROM ztna_decision_explanations e JOIN ztna_decisions d ON d.id = e.decision_id WHERE e.tenant_id <> d.tenant_id').get().c);
  assert.equal(x, 0);
});

run('ztna-decision-ledger-concurrency');
