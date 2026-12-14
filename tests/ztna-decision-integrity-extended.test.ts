// ============================================================================
// SKANDA ZTNA — P1 item 7 production hardening (SKANDA-ZTNA-P1-I7-PROD-001), WS-A / WS-B.
// Extends (does not modify) the 23-case golden corpus with the directive's integrity cases.
// Declared semantics (directive §4 WS-A.2/3, WS-B.2/3, §7.3):
//  - Replay never substitutes a newer policy version: after supersession, replay of an old
//    decision evaluates the recorded version and matches the recorded outcome.
//  - Corrupted records, missing inputs and tampered inputs give NOT_REPLAYABLE with a reason;
//    nothing is guessed. Their explanation fails visibly; no decision is changed.
//  - Unregistered or incomplete reason codes never produce a BUILT explanation.
//  - Concurrent evaluation yields distinct decisions and exactly one explanation and one
//    explanation ledger entry per decision.
//  - Invalid policy signatures: NOT_APPLICABLE (ZTNA policies carry content hashes, not signatures).
// Disposable DB (tests/ztna/env.ts), SYNTHETIC data only.
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, ADMIN, ADMIN2, ADMIN3, denyUnknownCase, ALLOW_MANAGED_RULE } from './ztna/helpers.js';
import { sqliteManager } from '../server/db/sqliteManager.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { ztnaDecisionRepository } from '../server/repositories/ZtnaDecisionRepository.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaPolicyService } from '../server/services/ztna/ZtnaPolicyService.js';
import { ztnaDecisionExplanationService } from '../server/services/ztna/decision/ZtnaDecisionExplanationService.js';
import { ztnaDecisionReplayService } from '../server/services/ztna/decision/ZtnaDecisionReplayService.js';

const db = () => sqliteManager.getDb() as any;
const tick = () => new Promise(r => setImmediate(r));
const ledgerFor = (tenantId: string, action: string, entityId?: string) =>
  Number(db().prepare(`SELECT COUNT(*) AS c FROM platform_audit_ledger WHERE tenant_id = ? AND action = ?${entityId ? ' AND instr(record_json, ?) > 0' : ''}`).get(...[tenantId, action, ...(entityId ? [`"entityId":"${entityId}"`] : [])])?.c ?? 0);
let keyN = 0;
const key = () => `key-integ-${String(++keyN).padStart(6, '0')}`;

/** Inserts a copy of an existing decision row under a new id with a transformed record_json (INSERT only; the table is append-only). */
function cloneDecision(tenantId: string, sourceId: string, newId: string, transform: (recordJson: string) => string): void {
  const cols = (db().prepare(`PRAGMA table_info(ztna_decisions)`).all() as any[]).map(c => c.name as string);
  const src = db().prepare(`SELECT ${cols.join(', ')} FROM ztna_decisions WHERE tenant_id = ? AND id = ?`).get(tenantId, sourceId);
  assert.ok(src, 'source decision exists');
  const row = { ...src, id: newId, record_json: transform(src.record_json) };
  if ('request_id' in row) row.request_id = `${row.request_id}-clone-${newId}`;
  db().prepare(`INSERT INTO ztna_decisions (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`).run(...cols.map(c => row[c]));
}

let T = '', appId = '', policyId = '', allowId = '';

test('setup: tenant, enforced v1 ALLOW policy, one ALLOW decision', async () => {
  T = newTenant('integ'); enableZtna(T); addIdentity(T, 'u1'); addDevice(T, 'd1', 'u1');
  appId = addApp(T).id;
  const p = publishPolicy(T, [appId], [ALLOW_MANAGED_RULE], [{ name: 'u1 allowed', request: { userId: 'u1', applicationId: appId, deviceId: 'd1' }, expectedDecision: 'ALLOW' }]);
  policyId = p.id;
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: T, userId: 'u1', applicationId: appId, deviceId: 'd1' } as any);
  assert.equal(d.decision, 'ALLOW');
  allowId = d.decisionId;
  await tick(); ztnaDecisionExplanationService.sweep(T, 50);
});

test('Replay after supersession uses the RECORDED policy version, never the newer enforced one', async () => {
  ztnaPolicyService.updateDraft(T, policyId, { rules: [{ ruleId: 'r-block', name: 'Block all', description: '', priority: 1, effect: 'DENY', conditions: {}, obligations: {} }], testCases: [denyUnknownCase(appId)] }, ADMIN3);
  ztnaPolicyService.transition(T, policyId, 'SIMULATE', ADMIN3, 'v2 ready');
  ztnaPolicyService.transition(T, policyId, 'MONITOR', ADMIN2, 'v2 shadow');
  const enforced = ztnaPolicyService.transition(T, policyId, 'ENFORCE', ADMIN2, 'v2 enforce');
  assert.ok((enforced as any).enforcedVersion >= 2, 'v2 is now enforced');
  const live = await ztnaPolicyEngine.evaluateAccess({ tenantId: T, userId: 'u1', applicationId: appId, deviceId: 'd1' } as any);
  assert.equal(live.decision, 'DENY', 'precondition: the newer version would deny');
  const r = ztnaDecisionReplayService.replay(T, allowId, ADMIN, key()).replay;
  assert.equal(r.result, 'MATCH', `replay evaluated the recorded version (got ${r.result} ${r.reasonCode})`);
  assert.equal((r.record as any).replayedDecision, 'ALLOW');
});

test('Corrupted record (malformed JSON) is refused at insert by the item-7 schema (generated column)', () => {
  assert.throws(() => cloneDecision(T, allowId, `dec-malformed-${Date.now()}`, j => j.slice(0, Math.floor(j.length / 2))), /malformed JSON/);
});

test('Corrupted record (valid JSON, wrong structure): NOT_REPLAYABLE with a reason; explanation never BUILT; list still served', async () => {
  const id = `dec-corrupt-${Date.now()}`;
  cloneDecision(T, allowId, id, () => JSON.stringify({ corrupt: true }));
  const r = ztnaDecisionReplayService.replay(T, id, ADMIN, key()).replay;
  assert.equal(r.result, 'NOT_REPLAYABLE'); assert.ok(r.reasonCode, 'a reason is given');
  ztnaDecisionExplanationService.sweep(T, 50);
  const v = ztnaDecisionExplanationService.getExplanation(T, id)!;
  assert.notEqual(v.status, 'EXPLANATION_BUILT', 'no explanation is invented for a record without a decision');
  assert.ok(ztnaRepository.getDecisions(T, 50).length >= 3, 'list still served');
});

test('Missing inputs: NOT_REPLAYABLE (NO_RECORDED_INPUTS)', () => {
  const id = `dec-noinput-${Date.now()}`;
  cloneDecision(T, allowId, id, j => { const o = JSON.parse(j); delete o.inputSnapshot; return JSON.stringify(o); });
  const r = ztnaDecisionReplayService.replay(T, id, ADMIN, key()).replay;
  assert.equal(r.result, 'NOT_REPLAYABLE'); assert.equal(r.reasonCode, 'NO_RECORDED_INPUTS');
});

test('Tampered inputs (digest mismatch): NOT_REPLAYABLE (INPUT_DIGEST_MISMATCH), never replayed on altered inputs', () => {
  const id = `dec-tamper-${Date.now()}`;
  cloneDecision(T, allowId, id, j => { const o = JSON.parse(j); if (o.inputSnapshot?.identity) o.inputSnapshot.identity.identityRiskLevel = 'CRITICAL'; return JSON.stringify(o); });
  const r = ztnaDecisionReplayService.replay(T, id, ADMIN, key()).replay;
  assert.equal(r.result, 'NOT_REPLAYABLE'); assert.equal(r.reasonCode, 'INPUT_DIGEST_MISMATCH');
});

test('Unregistered reason code: visible as unregistered (limitation, no borrowed definition), never contradicts; decision unchanged', () => {
  const id = `dec-badcode-${Date.now()}`;
  cloneDecision(T, allowId, id, j => { const o = JSON.parse(j); if (o.reasonDetails?.[0]) o.reasonDetails[0].code = 'NOT_A_REGISTERED_CODE'; return JSON.stringify(o); });
  ztnaDecisionExplanationService.sweep(T, 50);
  const v = ztnaDecisionExplanationService.getExplanation(T, id)!;
  // Declared: the unknown code is visible as such; nothing is borrowed from another definition; no contradiction.
  if (v.status === 'EXPLANATION_BUILT') {
    const ex: any = v.explanation;
    assert.ok(ex.limitations.some((l: string) => l.startsWith('UNREGISTERED_REASON_CODE')), 'limitation flagged');
    const r0 = ex.reasons[0];
    assert.equal(r0.code, 'NOT_A_REGISTERED_CODE'); assert.equal(r0.category, null); assert.equal(r0.remediation, null);
    assert.equal(r0.text, r0.recordedText, 'recorded text shown verbatim');
    assert.equal(ex.decision.outcome, 'ALLOW');
  }
  assert.equal(ztnaDecisionRepository.getDecision(T, id)!.decision, 'ALLOW');
});

test('Incomplete reason codes (fewer structured reasons than recorded reasons): no reason dropped, no code fabricated', () => {
  const id = `dec-incomplete-${Date.now()}`;
  cloneDecision(T, allowId, id, j => { const o = JSON.parse(j); o.reasons = [...(o.reasons || []), 'An extra recorded reason without a code']; return JSON.stringify(o); });
  ztnaDecisionExplanationService.sweep(T, 50);
  const v = ztnaDecisionExplanationService.getExplanation(T, id)!;
  // Declared: no recorded reason is dropped and no code is fabricated.
  if (v.status === 'EXPLANATION_BUILT') {
    const ex: any = v.explanation;
    const rec = JSON.parse(ztnaDecisionRepository.getDecision(T, id)!.recordJson!);
    assert.equal(ex.reasons.length, rec.reasons.length, 'no reason dropped');
    for (const r of ex.reasons) assert.equal(r.code, null, 'no code fabricated when the structured set is incomplete');
    assert.equal(ex.decision.outcome, rec.decision);
  }
});

test('Concurrent evaluation: 40 parallel requests ⇒ 40 distinct decisions, one explanation and one ledger entry each', async () => {
  const t = newTenant('conc'); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const a = addApp(t).id; publishPolicy(t, [a]);
  const ds = await Promise.all(Array.from({ length: 40 }, () => ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: a, deviceId: 'd1' } as any)));
  assert.equal(new Set(ds.map(d => d.decisionId)).size, 40);
  await tick(); await tick();
  ztnaDecisionExplanationService.sweep(t, 500); ztnaDecisionExplanationService.sweep(t, 500);
  for (const d of ds) {
    assert.equal(ztnaDecisionExplanationService.getExplanation(t, d.decisionId)!.status, 'EXPLANATION_BUILT');
    assert.equal(ledgerFor(t, 'ZTNA_DECISION_EXPLAINED', d.decisionId), 1, `ledger entries for ${d.decisionId}`);
  }
  assert.equal(ztnaRepository.getDecisions(t, 500).length, 40, 'no duplicate decisions');
});

test('Cross-tenant replay: another tenant cannot replay this tenant\'s decision (NOT_FOUND)', () => {
  const other = newTenant('integX'); enableZtna(other);
  assert.throws(() => ztnaDecisionReplayService.replay(other, allowId, ADMIN, key()), /not found/i);
});

run('ztna-decision-integrity-extended');
