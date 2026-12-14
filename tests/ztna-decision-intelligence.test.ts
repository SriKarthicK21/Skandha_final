// ============================================================================
// SKANDA ZTNA — ACCESS DECISION INTELLIGENCE (P1 item 7) — functional, consistency,
// replay-isolation, API, analytics and security tests. Disposable DB, synthetic data.
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import http from 'http';
import express from 'express';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { DECISION_CORPUS } from './ztna/decisionCorpus.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, mintToken, ALLOW_MANAGED_RULE, ADMIN, ADMIN2, ADMIN3, denyUnknownCase } from './ztna/helpers.js';
import { sqliteManager } from '../server/db/sqliteManager.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { ztnaDecisionRepository, parseDecisionRecord } from '../server/repositories/ZtnaDecisionRepository.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaPolicyService } from '../server/services/ztna/ZtnaPolicyService.js';
import { ztnaRouter } from '../server/ztnaRoutes.js';
import { resetDecisionRateLimits } from '../server/ztnaDecisionRoutes.js';
import { REASON_REGISTRY, sanitizeText, EXPLANATION_TEMPLATE_VERSION } from '../server/services/ztna/decision/ZtnaDecisionReasonRegistry.js';
import { ztnaDecisionExplanationService, buildExplanation, checkExplanationConsistency, OUTCOME_SUPPORT } from '../server/services/ztna/decision/ZtnaDecisionExplanationService.js';
import { ztnaDecisionReplayService } from '../server/services/ztna/decision/ZtnaDecisionReplayService.js';
import { enterpriseAuditService } from '../server/services/EnterpriseAuditService.js';
import { ZtnaPolicyRule, ZtnaAccessDecision } from '../src/types/ztnaTypes.js';

const db = () => sqliteManager.getDb() as any;
const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const tick = () => new Promise(r => setImmediate(r));
const corpusDecisions: Array<{ id: string; tenantId: string; decisionId: string }> = [];
const emittedCodes = new Set<string>();

// ── HTTP harness ─────────────────────────────────────────────────────────────
const app = express();
app.use(express.json());
app.use('/api/v1/ztna', ztnaRouter);
const server = http.createServer(app);
let base = '';
const now = () => Math.floor(Date.now() / 1000);
const ALL = ['ztna.viewer', 'ztna.analyst', 'ztna.policy_admin', 'ztna.session_admin', 'ztna.approver', 'ztna.integration_admin'];
const tok = (tenantId: string, perms: string[], stepUp = false, userId = 'inv-1') =>
  mintToken({ tenantId, userId, email: `${userId}@x.test`, permissions: perms, ...(stepUp ? { amr: ['pwd', 'mfa'], authTime: now() } : {}) });
async function call(method: string, p: string, token?: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(`${base}/api/v1/ztna${p}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
  const text = await res.text();
  let json: any = null; try { json = JSON.parse(text); } catch { /* empty */ }
  return { status: res.status, body: json, text };
}
const tableCounts = () => Object.fromEntries((db().prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND (name LIKE 'ztna_%' OR name = 'platform_audit_ledger')`).all() as any[]).map(r => [r.name, (db().prepare(`SELECT COUNT(*) AS c FROM ${r.name}`).get() as any).c]));

test('setup: HTTP server', async () => {
  await new Promise<void>(r => server.listen(0, '127.0.0.1', () => r()));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
});

// ── Phase 3: reason-code registry is exhaustive over the engine ─────────────
test('Registry ⇔ engine: every code the engine source can emit has an entry, and vice versa', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'server/services/ztna/ZtnaPolicyEngine.ts'), 'utf8');
  const body = src.slice(src.indexOf('public decide('), src.indexOf('public evaluateWithPolicySet('));
  const codes = new Set<string>();
  for (const m of body.matchAll(/restrict\('[A-Z_]+', (?:'[^']*'|`[^`]*`), '([A-Z_]+)'/g)) codes.add(m[1]);
  assert.equal((body.match(/restrict\(/g) || []).length, [...body.matchAll(/restrict\('[A-Z_]+', (?:'[^']*'|`[^`]*`), '([A-Z_]+)'/g)].length, 'every restrict() call carries a code');
  for (const m of body.matchAll(/code: (?:[^,{}]*?\? )?'([A-Z_]+)'(?: : '([A-Z_]+)')?/g)) { codes.add(m[1]); if (m[2]) codes.add(m[2]); }
  assert.deepEqual([...codes].sort(), Object.keys(REASON_REGISTRY).sort());
  for (const d of Object.values(REASON_REGISTRY)) {
    assert.ok(d.template && d.remediation && d.outcomes.length, d.code);
    for (const slot of d.template.match(/\{([a-zA-Z]+)\}/g) || []) assert.ok(d.params.includes(slot.slice(1, -1)), `${d.code} slot ${slot}`);
  }
});

test('Golden corpus: every case recorded with structured reasons; every emitted code is registered', async () => {
  for (const c of DECISION_CORPUS) {
    const req = c.setup();
    const d = await ztnaPolicyEngine.evaluateAccess(req);
    assert.equal(d.decision, c.expected.decision, c.id);
    assert.equal(d.reasonDetails!.length, d.reasons.length, c.id);
    d.reasonDetails!.forEach((r, i) => { assert.ok(REASON_REGISTRY[r.code], `${c.id} unregistered ${r.code}`); assert.equal(r.text, d.reasons[i]); emittedCodes.add(r.code); });
    assert.equal(d.recordSchemaVersion, 2);
    assert.equal(d.inputDigest, sha(JSON.stringify(d.inputSnapshot)));
    assert.ok(!JSON.stringify(d.inputSnapshot).includes('@'), 'no e-mail in the input snapshot');
    corpusDecisions.push({ id: c.id, tenantId: req.tenantId, decisionId: d.decisionId });
  }
  assert.deepEqual([...emittedCodes].sort(), Object.keys(REASON_REGISTRY).sort(), 'every registry code is reachable by the corpus');
});

test('Explanations built asynchronously for every corpus decision; consistency invariants hold; deterministic', async () => {
  await tick(); await tick();
  const outcomes = new Set<string>();
  for (const c of corpusDecisions) {
    let v = ztnaDecisionExplanationService.getExplanation(c.tenantId, c.decisionId)!;
    if (v.status !== 'EXPLANATION_BUILT') { ztnaDecisionExplanationService.sweep(c.tenantId); v = ztnaDecisionExplanationService.getExplanation(c.tenantId, c.decisionId)!; }
    assert.equal(v.status, 'EXPLANATION_BUILT', c.id);
    const row = ztnaDecisionRepository.getDecision(c.tenantId, c.decisionId)!;
    const rec = parseDecisionRecord(row)!;
    assert.deepEqual(checkExplanationConsistency(rec, v.explanation!), [], c.id);
    assert.deepEqual(buildExplanation(rec, sha(row.recordJson!)), v.explanation, `${c.id} deterministic re-render`);
    assert.equal(v.explanation!.templateVersion, EXPLANATION_TEMPLATE_VERSION);
    outcomes.add(rec.decision);
  }
  assert.deepEqual([...outcomes].sort(), [...OUTCOME_SUPPORT.emittedByPdp].sort(), 'every PDP-emitted outcome has a structured explanation');
  assert.deepEqual(OUTCOME_SUPPORT.notSupported.map(n => n.outcome).sort(), ['PENDING_APPROVAL', 'QUARANTINED', 'REVOKED']);
});

test('Generated corpus (seeded, 150 decisions): consistency invariants hold for every explanation', async () => {
  let seed = 7;
  const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const t = newTenant('gen'); enableZtna(t);
  const appIds = [addApp(t, 'App A').id, addApp(t, 'App B', 'PUBLIC').id, addApp(t, 'App C', 'INTERNAL').id];
  const rules: ZtnaPolicyRule[] = [
    { ...ALLOW_MANAGED_RULE, conditions: { allowedUserGroups: ['grp-eng'], maxIdentityRiskScore: 60 } },
    { ruleId: 'r-geo', name: 'Geo', description: '', priority: 1, effect: 'DENY', conditions: { allowedCountries: ['IN', 'SG'] }, obligations: {} },
    { ruleId: 'r-ro', name: 'Read only', description: '', priority: 5, effect: 'ALLOW_RESTRICTED', conditions: { allowedUserGroups: ['grp-ro'] }, obligations: {} },
  ];
  publishPolicy(t, [appIds[0], appIds[2]], rules);
  for (let u = 0; u < 6; u++) { addIdentity(t, `g${u}`, { groups: u % 2 ? ['grp-eng'] : ['grp-ro'] }); addDevice(t, `gd${u}`, `g${u}`, { isEncrypted: u !== 3 }); }
  const lvls = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  for (let i = 0; i < 150; i++) {
    const u = rnd(7);
    if (u < 6 && rnd(4) === 0) { const idn = ztnaRepository.getIdentityLinkByUserId(t, `g${u}`)!; ztnaRepository.upsertIdentityLink(t, { ...idn, identityRiskLevel: lvls[rnd(4)] as any, currentRiskScore: rnd(100) }); }
    await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: u < 6 ? `g${u}` : 'ghost', applicationId: rnd(5) === 0 ? 'app-missing' : appIds[rnd(3)], deviceId: rnd(6) === 0 ? undefined : `gd${rnd(6)}`, country: ['IN', 'US', 'SG', undefined][rnd(4)] as any });
  }
  await tick(); ztnaDecisionExplanationService.sweep(t, 500);
  const rows = ztnaDecisionRepository.listDecisions(t, { fromIso: '2000-01-01', toIso: '2999-01-01', limit: 500 });
  assert.equal(rows.length, 150);
  for (const r of rows) {
    const v = ztnaDecisionExplanationService.getExplanation(t, r.id)!;
    assert.equal(v.status, 'EXPLANATION_BUILT');
    assert.deepEqual(checkExplanationConsistency(parseDecisionRecord(r)!, v.explanation!), [], r.id);
  }
});

test('Seeded defects are detected by the consistency checker (discrimination)', () => {
  const c = corpusDecisions.find(x => x.id === 'G21')!;
  const row = ztnaDecisionRepository.getDecision(c.tenantId, c.decisionId)!;
  const rec = parseDecisionRecord(row)!;
  const good = buildExplanation(rec, sha(row.recordJson!));
  assert.deepEqual(checkExplanationConsistency(rec, good), []);
  const mutate = (f: (e: any) => void) => { const e = JSON.parse(JSON.stringify(good)); f(e); return checkExplanationConsistency(rec, e); };
  assert.ok(mutate(e => { e.reasons[0].code = 'IDENTITY_RISK_CRITICAL'; }).some(v => v.startsWith('REASON_NOT_IN_RECORD')));
  assert.ok(mutate(e => { e.decision.outcome = 'ALLOW'; }).some(v => v.startsWith('OUTCOME_MISMATCH')));
  assert.ok(mutate(e => { e.signals[0].status = 'VERIFIED'; }).some(v => v.startsWith('VERIFIED_WITHOUT')));
  assert.ok(mutate(e => { e.decision.decidingPolicyId = 'pol-other'; }).some(v => v.startsWith('DECIDING_POLICY')));
  assert.ok(mutate(e => { e.reasons.pop(); }).some(v => v.startsWith('REASON_COUNT')));
  assert.ok(mutate(e => { e.reasons[0].recordedText = 'invented reason'; }).some(v => v.startsWith('REASON_TEXT_NOT_IN_RECORD')));
});

test('Signals: no signal is VERIFIED (no provider integrated); session MFA is UNAVAILABLE, never passed or failed (ZTNA-011)', () => {
  for (const c of corpusDecisions) {
    const ex = ztnaDecisionExplanationService.getExplanation(c.tenantId, c.decisionId)!.explanation!;
    assert.ok(!ex.signals.some(s => s.status === 'VERIFIED'), c.id);
    const mfa = ex.signals.find(s => s.signal === 'authentication.mfa_session')!;
    assert.equal(mfa.status, 'UNAVAILABLE');
    assert.equal(ex.stages.find(s => s.stage === 'AUTHENTICATION_MFA')!.state, 'NOT_IMPLEMENTED');
    assert.equal(ex.stages.find(s => s.stage === 'ENFORCEMENT')!.state, 'NOT_IMPLEMENTED');
  }
  const g01 = ztnaDecisionExplanationService.getExplanation(corpusDecisions[0].tenantId, corpusDecisions[0].decisionId)!.explanation!;
  assert.equal(g01.signals.find(s => s.signal === 'device.posture')!.status, 'NOT_VERIFIED', 'passed check on a platform record is NOT_VERIFIED');
  const g13 = corpusDecisions.find(x => x.id === 'G13')!;
  assert.equal(ztnaDecisionExplanationService.getExplanation(g13.tenantId, g13.decisionId)!.explanation!.signals.find(s => s.signal === 'device.posture')!.status, 'FAILED');
  const g22 = corpusDecisions.find(x => x.id === 'G22')!;
  const pub = ztnaDecisionExplanationService.getExplanation(g22.tenantId, g22.decisionId)!.explanation!;
  assert.equal(pub.signals.find(s => s.signal === 'device.posture')!.status, 'NOT_APPLICABLE');
  assert.equal(pub.stages.find(s => s.stage === 'DEVICE_POSTURE')!.state, 'NOT_APPLICABLE');
});

test('ZTNA-011 trace: strong amr/auth_time on the caller token do not reach the PDP input; MFA stays UNAVAILABLE', async () => {
  const g = corpusDecisions[0];
  const t = g.tenantId;
  const appId = ztnaRepository.getApplications(t)[0].id;
  const res = await call('POST', '/evaluate', tok(t, ['ztna.analyst'], true), { userId: 'u1', applicationId: appId, deviceId: 'd1', amr: ['mfa'], mfaVerified: true });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.evaluatedContext.identity.mfaVerified, false, 'body-supplied MFA claims are ignored');
  assert.ok(!JSON.stringify(res.body.data.inputSnapshot).includes('amr'));
  await tick();
  const ex = ztnaDecisionExplanationService.getExplanation(t, res.body.data.decisionId)!.explanation!;
  assert.equal(ex.signals.find(s => s.signal === 'authentication.mfa_session')!.status, 'UNAVAILABLE');
});

test('Policy trace: unreached rules NOT_EVALUATED (FIRST_APPLICABLE); conflict reported with DENY winner; non-applicable policy listed', async () => {
  const g20 = corpusDecisions.find(x => x.id === 'G20')!;
  const pt = ztnaDecisionExplanationService.getExplanation(g20.tenantId, g20.decisionId)!.explanation!.policyTrace;
  const rules = pt.policies[0].rules;
  assert.equal(rules.find(r => r.ruleId === 'r-first')!.status, 'MATCHED');
  assert.equal(rules.find(r => r.ruleId === 'r-second')!.status, 'NOT_EVALUATED');
  assert.match(rules.find(r => r.ruleId === 'r-second')!.note!, /FIRST_APPLICABLE/);
  const g21 = corpusDecisions.find(x => x.id === 'G21')!;
  const ex21 = ztnaDecisionExplanationService.getExplanation(g21.tenantId, g21.decisionId)!.explanation!;
  assert.equal(ex21.conflicts[0].winner, 'DENY');
  assert.equal(ex21.policyTrace.policies.filter(p => p.status === 'DECIDING').length, 1);
  assert.ok(ex21.policyTrace.policies.some(p => p.status === 'MATCHED_NOT_DECIDING' && /did not decide/.test(p.whyNotDeciding || '')));
  // Policy for another application: NOT_APPLICABLE, never "unmatched".
  const t = newTenant('pt'); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const a1 = addApp(t, 'One'), a2 = addApp(t, 'Two');
  publishPolicy(t, [a1.id]); publishPolicy(t, [a2.id]);
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: a1.id, deviceId: 'd1' });
  await tick();
  const pols = ztnaDecisionExplanationService.getExplanation(t, d.decisionId)!.explanation!.policyTrace.policies;
  assert.deepEqual(pols.map(p => p.status).sort(), ['DECIDING', 'NOT_APPLICABLE']);
});

test('Injection: user-controlled names are treated as data (control/bidi stripped, length capped, no markup rendering)', async () => {
  const t = newTenant('inj'); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const a = addApp(t, 'App');
  const evil = '<img src=x onerror=alert(1)>‮gnp.exe\u0007' + 'A'.repeat(400);
  const draft = ztnaPolicyService.createDraft(t, { name: 'Evil policy', applicationIds: [a.id], rules: [{ ...ALLOW_MANAGED_RULE, name: evil, ruleId: 'r-evil' }], testCases: [denyUnknownCase(a.id)] }, ADMIN);
  ztnaPolicyService.transition(t, draft.id, 'SIMULATE', ADMIN, 'injection fixture'); ztnaPolicyService.transition(t, draft.id, 'MONITOR', ADMIN2, 'injection fixture'); ztnaPolicyService.transition(t, draft.id, 'ENFORCE', ADMIN2, 'injection fixture');
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: a.id, deviceId: 'd1' });
  await tick();
  const ex = ztnaDecisionExplanationService.getExplanation(t, d.decisionId)!.explanation!;
  const s = JSON.stringify(ex);
  assert.ok(!/[\u0000-\u001F‪-‮⁦-⁩]/.test(ex.reasons.map(r => r.text).join('')));
  const permit = ex.reasons.find(r => r.code === 'POLICY_PERMIT_RULE_MATCHED')!;
  assert.ok(String(permit.params.ruleName).length <= 160);
  assert.ok(permit.text.includes('<img src=x'), 'markup kept as literal text (rendered as text by the UI)');
  assert.equal(sanitizeText('a‮b\u0000c'), 'abc');
  assert.ok(!s.includes('‮'));
});

test('Enforcement independence: evaluation returns before the explanation exists; a build failure is EXPLANATION_FAILED and never changes the decision', async () => {
  const g = corpusDecisions[0];
  const t = g.tenantId; const appId = ztnaRepository.getApplications(t)[0].id;
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: appId, deviceId: 'd1', country: 'IN' });
  assert.equal(d.decision, 'ALLOW');
  assert.equal(ztnaDecisionExplanationService.getExplanation(t, d.decisionId)!.status, 'EXPLANATION_PENDING', 'not built synchronously');
  await tick();
  assert.equal(ztnaDecisionExplanationService.getExplanation(t, d.decisionId)!.status, 'EXPLANATION_BUILT');
  // Force a build failure (simulated fault in the explanation store).
  const orig = ztnaDecisionRepository.insertExplanation.bind(ztnaDecisionRepository);
  (ztnaDecisionRepository as any).insertExplanation = (row: any, reasons: any, at: string) => { if (row.status === 'BUILT') throw Object.assign(new Error('fault'), { code: 'SIMULATED_STORE_FAULT' }); return orig(row, reasons, at); };
  // Z7P-F-11 remediation: the atomic path writes through insertExplanationInCurrentTransaction; inject the same fault there.
  const origTx = (ztnaDecisionRepository as any).insertExplanationInCurrentTransaction?.bind(ztnaDecisionRepository);
  if (origTx) (ztnaDecisionRepository as any).insertExplanationInCurrentTransaction = (row: any, reasons: any, at: string) => { if (row.status === 'BUILT') throw Object.assign(new Error('fault'), { code: 'SIMULATED_STORE_FAULT' }); return origTx(row, reasons, at); };
  try {
    const d2 = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: appId, deviceId: 'd1', country: 'IN' });
    assert.equal(d2.decision, 'ALLOW', 'decision unaffected');
    await tick();
    const v = ztnaDecisionExplanationService.getExplanation(t, d2.decisionId)!;
    assert.equal(v.status, 'EXPLANATION_FAILED');
    assert.equal(v.errorCode, 'SIMULATED_STORE_FAULT');
    assert.equal(ztnaRepository.getDecisions(t, 500).filter(x => x.decisionId === d2.decisionId).length, 1, 'decision still recorded exactly once');
  } finally { (ztnaDecisionRepository as any).insertExplanation = orig; if (origTx) (ztnaDecisionRepository as any).insertExplanationInCurrentTransaction = origTx; }
});

test('Idempotent processing: redelivery creates no second explanation, reason set or ledger entry; conflicting digest rejected and recorded', async () => {
  const c = corpusDecisions[1];
  const ledger0 = enterpriseAuditService.health().ledgerRecords!;
  assert.equal(ztnaDecisionExplanationService.buildAndStore(c.tenantId, c.decisionId).status, 'ALREADY_BUILT');
  assert.equal(ztnaDecisionExplanationService.buildAndStore(c.tenantId, c.decisionId).status, 'ALREADY_BUILT');
  ztnaDecisionExplanationService.sweep(c.tenantId);
  assert.equal(enterpriseAuditService.health().ledgerRecords, ledger0);
  assert.equal(ztnaDecisionRepository.getExplanations(c.tenantId, c.decisionId).length, 1);
  const reasons = (db().prepare(`SELECT COUNT(*) AS n FROM ztna_decision_reasons WHERE tenant_id = ? AND decision_id = ?`).get(c.tenantId, c.decisionId) as any).n;
  assert.equal(reasons, parseDecisionRecord(ztnaDecisionRepository.getDecision(c.tenantId, c.decisionId)!)!.reasons.length);
  // Conflict: a stored explanation bound to a different decision digest (simulated) is never overwritten.
  const t = c.tenantId; const appId = ztnaRepository.getApplications(t)[0]?.id || 'x';
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: appId, deviceId: 'd1' });
  ztnaDecisionRepository.insertExplanation({ id: 'dex-sim', tenantId: t, decisionId: d.decisionId, schemaVersion: 1, templateVersion: EXPLANATION_TEMPLATE_VERSION, evaluatorVersion: 'x', status: 'BUILT', explanationJson: '{}', errorCode: null, decisionDigest: 'f'.repeat(64), explanationDigest: null, ledgerRecordId: null, ledgerIntegrityHash: null, createdAt: new Date().toISOString() }, [], d.evaluatedAt);
  assert.equal(ztnaDecisionExplanationService.buildAndStore(t, d.decisionId).status, 'CONFLICT');
  assert.ok(enterpriseAuditService.getAuditLogs(t, 50).some((r: any) => r.action === 'ZTNA_DECISION_EXPLANATION_CONFLICT' && r.entityId === d.decisionId));
});

test('Audit integrity: every built explanation has a ledger entry binding the decision digest; chain verifies', () => {
  const v = enterpriseAuditService.verifyAuditChainIntegrity();
  assert.equal(v.valid, true); assert.equal(v.source, 'DURABLE_LEDGER');
  const c = corpusDecisions[2];
  const row = ztnaDecisionRepository.getDecision(c.tenantId, c.decisionId)!;
  const ex = ztnaDecisionRepository.getExplanations(c.tenantId, c.decisionId)[0];
  const led = enterpriseAuditService.getAuditLogs(c.tenantId, 200).find((r: any) => r.id === ex.ledgerRecordId) as any;
  assert.equal(led.action, 'ZTNA_DECISION_EXPLAINED');
  assert.equal(led.newState.decisionDigest, sha(row.recordJson!));
  assert.equal(led.newState.explanationDigest, ex.explanationDigest);
  assert.equal(ex.explanationDigest, sha(ex.explanationJson!));
});

// ── Phase 4: replay ──────────────────────────────────────────────────────────
test('Replay MATCH for every corpus decision (recorded inputs + recorded policy versions)', () => {
  for (const c of corpusDecisions) {
    const r = ztnaDecisionReplayService.replay(c.tenantId, c.decisionId, ADMIN3, `k-match-${c.id}-${crypto.randomUUID()}`);
    assert.equal(r.replay.result, 'MATCH', `${c.id} ${JSON.stringify(r.replay.record.differences)}`);
  }
});

test('Replay is isolated: only one replay row and one ledger entry are written; no decision, enforcement, session or outbox change', async () => {
  await tick();
  const c = corpusDecisions[0];
  const before = tableCounts();
  const outBefore = JSON.stringify(ztnaRepository.getEnforcementActions(c.tenantId));
  ztnaDecisionReplayService.replay(c.tenantId, c.decisionId, ADMIN3, `k-iso-${crypto.randomUUID()}`);
  await tick(); await tick();
  const after = tableCounts();
  const changed = Object.keys(after).filter(k => after[k] !== before[k]);
  assert.deepEqual(changed.sort(), ['platform_audit_ledger', 'ztna_decision_replays']);
  assert.equal(after.platform_audit_ledger - before.platform_audit_ledger, 1);
  assert.equal(after.ztna_decision_replays - before.ztna_decision_replays, 1);
  assert.equal(JSON.stringify(ztnaRepository.getEnforcementActions(c.tenantId)), outBefore);
});

test('Replay NOT_REPLAYABLE: legacy record, unknown evaluator version, missing policy snapshot — never guessed', async () => {
  const c = corpusDecisions[0];
  const rec = parseDecisionRecord(ztnaDecisionRepository.getDecision(c.tenantId, c.decisionId)!)!;
  const insert = (r: ZtnaAccessDecision) => { const id = `dec-${crypto.randomUUID()}`; ztnaRepository.recordDecision(c.tenantId, { ...r, decisionId: id }); return id; };
  const legacy = { ...rec } as any; delete legacy.inputSnapshot; delete legacy.policySet; delete legacy.reasonDetails; delete legacy.inputDigest; legacy.recordSchemaVersion = undefined;
  const results = [
    ['NO_RECORDED_INPUTS', insert(legacy)],
    ['EVALUATOR_VERSION_UNAVAILABLE', insert({ ...rec, engineVersion: 'skanda-pdp-1.0.0' })],
    ['POLICY_SNAPSHOT_MISSING', insert({ ...rec, policySet: rec.policySet!.map(p => ({ ...p, version: 99 })) })],
    ['POLICY_SNAPSHOT_HASH_MISMATCH', insert({ ...rec, policySet: rec.policySet!.map(p => ({ ...p, contentHash: '0'.repeat(64) })) })],
    ['INPUT_DIGEST_MISMATCH', insert({ ...rec, inputDigest: '1'.repeat(64) })],
  ];
  for (const [code, id] of results) {
    const r = ztnaDecisionReplayService.replay(c.tenantId, id, ADMIN3, `k-nr-${crypto.randomUUID()}`);
    assert.equal(r.replay.result, 'NOT_REPLAYABLE', code); assert.equal(r.replay.reasonCode, code);
  }
  // Legacy records still get an explanation (with stated limitations) — via the outbox sweep.
  ztnaDecisionExplanationService.sweep(c.tenantId, 500);
  const lv = ztnaDecisionExplanationService.getExplanation(c.tenantId, results[0][1])!;
  assert.equal(lv.status, 'EXPLANATION_BUILT');
  assert.ok(lv.explanation!.limitations.some(l => l.startsWith('RECORD_SCHEMA_V1')));
  assert.ok(lv.explanation!.reasons.every(r => r.code === null));
});

test('Replay MISMATCH detected with field-level differences (SIMULATED evaluator drift record)', () => {
  const c = corpusDecisions.find(x => x.id === 'G02')!; // recorded DENY
  const rec = parseDecisionRecord(ztnaDecisionRepository.getDecision(c.tenantId, c.decisionId)!)!;
  const id = `dec-${crypto.randomUUID()}`;
  ztnaRepository.recordDecision(c.tenantId, { ...rec, decisionId: id, decision: 'ALLOW' }); // what a drifted evaluator would have recorded
  const r = ztnaDecisionReplayService.replay(c.tenantId, id, ADMIN3, `k-mm-${crypto.randomUUID()}`);
  assert.equal(r.replay.result, 'MISMATCH');
  assert.deepEqual(r.replay.record.differences.map((d: any) => d.field), ['decision']);
  assert.match(r.replay.record.cause, /EVALUATOR_DRIFT/);
});

test('Replay over HTTP: step-up, idempotency key, no caller inputs, 404 cross-tenant, rate limit', async () => {
  resetDecisionRateLimits();
  const c = corpusDecisions[0];
  const admin = tok(c.tenantId, ['ztna.policy_admin', 'ztna.analyst'], true, 'adm-1');
  const p = `/decisions/${c.decisionId}/replay`;
  assert.equal((await call('POST', p, tok(c.tenantId, ['ztna.policy_admin'], false))).body.code, 'STEP_UP_REQUIRED');
  assert.equal((await call('POST', p, admin)).status, 400, 'Idempotency-Key required');
  assert.equal((await call('POST', p, admin, { inputs: { decision: 'ALLOW' } }, { 'idempotency-key': 'key-inputs-1' })).status, 400, 'no caller-supplied inputs');
  const first = await call('POST', p, admin, {}, { 'idempotency-key': 'key-http-0001' });
  assert.equal(first.status, 201); assert.equal(first.body.data.result, 'MATCH');
  const again = await call('POST', p, admin, {}, { 'idempotency-key': 'key-http-0001' });
  assert.equal(again.status, 200); assert.equal(again.body.data.id, first.body.data.id); assert.equal(again.body.idempotentReplay, true);
  const other = corpusDecisions[1];
  assert.equal((await call('POST', `/decisions/${other.decisionId}/replay`, tok(other.tenantId, ['ztna.policy_admin'], true, 'adm-1'), {}, { 'idempotency-key': 'key-http-0001' })).status, 201, 'keys are per tenant');
  const foreign = await call('POST', p, tok(other.tenantId, ['ztna.policy_admin'], true), {}, { 'idempotency-key': 'key-foreign-01' });
  assert.equal(foreign.status, 404);
  const missing = await call('POST', `/decisions/dec-${crypto.randomUUID()}/replay`, tok(other.tenantId, ['ztna.policy_admin'], true), {}, { 'idempotency-key': 'key-foreign-02' });
  assert.equal(missing.status, 404); assert.deepEqual(missing.body, foreign.body, 'foreign and nonexistent are indistinguishable');
  let limited = 0;
  for (let i = 0; i < 12; i++) if ((await call('POST', p, admin, {}, { 'idempotency-key': `key-rl-${i}-xxxx` })).status === 429) limited++;
  assert.ok(limited >= 1, 'rate limit applies');
  resetDecisionRateLimits();
});

test('Policy-change comparison: substitutes a selected version on recorded inputs; bounded; tenant-scoped', async () => {
  const t = newTenant('cmp'); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const a = addApp(t);
  const p = publishPolicy(t, [a.id], [ALLOW_MANAGED_RULE], [{ name: 'u1 allowed', request: { userId: 'u1', applicationId: a.id, deviceId: 'd1' }, expectedDecision: 'ALLOW' }]);
  for (let i = 0; i < 5; i++) await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: a.id, deviceId: 'd1' });
  ztnaPolicyService.updateDraft(t, p.id, { rules: [{ ruleId: 'r-block', name: 'Block', description: '', priority: 1, effect: 'DENY', conditions: {}, obligations: {} }], testCases: [denyUnknownCase(a.id)] }, ADMIN3);
  ztnaPolicyService.transition(t, p.id, 'SIMULATE', ADMIN3, 'freeze v2');
  const cmp = ztnaDecisionReplayService.compareWithPolicyVersion(t, { policyId: p.id, version: 2, windowHours: 1 });
  assert.equal(cmp.compared, 5); assert.equal(cmp.changedCount, 5); assert.deepEqual(cmp.transitions, { 'ALLOW→DENY': 5 });
  const same = ztnaDecisionReplayService.compareWithPolicyVersion(t, { policyId: p.id, version: 1, windowHours: 1 });
  assert.equal(same.changedCount, 0);
  assert.throws(() => ztnaDecisionReplayService.compareWithPolicyVersion(t, { policyId: p.id, version: 2, windowHours: 1, limit: 3 }), /more than 3 decisions/);
  assert.throws(() => ztnaDecisionReplayService.compareWithPolicyVersion(corpusDecisions[0].tenantId, { policyId: p.id, version: 2 }), /Policy not found/);
  assert.equal(ztnaRepository.getDecisions(t, 500).length, 5, 'comparison records nothing');
});

// ── Phase 5: API ─────────────────────────────────────────────────────────────
test('Explorer: keyset pagination is complete and ordered; filters validated; tenant-scoped', async () => {
  resetDecisionRateLimits();
  const t = newTenant('exp'); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const a = addApp(t); publishPolicy(t, [a.id]);
  for (let i = 0; i < 60; i++) await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: i % 3 === 0 ? 'ghost' : 'u1', applicationId: a.id, deviceId: 'd1' });
  await tick(); ztnaDecisionExplanationService.sweep(t, 500);
  const k = tok(t, ['ztna.analyst']);
  const seen: string[] = []; let cursor: string | null = null; let pages = 0;
  do {
    const r: any = await call('GET', `/decisions/explorer?limit=25${cursor ? `&cursor=${cursor}` : ''}`, k);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    seen.push(...r.body.data.items.map((x: any) => x.decisionId)); cursor = r.body.data.nextCursor; pages++;
    for (const it of r.body.data.items) assert.ok(!JSON.stringify(it).includes('@'), 'no e-mail in list rows');
  } while (cursor && pages < 10);
  assert.equal(pages, 3); assert.equal(seen.length, 60); assert.equal(new Set(seen).size, 60);
  const sqlIds = (db().prepare(`SELECT id FROM ztna_decisions WHERE tenant_id = ? ORDER BY evaluated_at DESC, id DESC`).all(t) as any[]).map(r => r.id);
  assert.deepEqual(seen, sqlIds);
  const deny = await call('GET', '/decisions/explorer?decision=DENY&limit=100', k);
  assert.equal(deny.body.data.items.length, (db().prepare(`SELECT COUNT(*) AS c FROM ztna_decisions WHERE tenant_id = ? AND decision = 'DENY'`).get(t) as any).c);
  const byReason = await call('GET', '/decisions/explorer?reasonCode=IDENTITY_NOT_REGISTERED&limit=100', k);
  assert.equal(byReason.body.data.items.length, 20);
  for (const bad of ['decision=MAYBE', 'reasonCode=NOPE', 'limit=101', 'limit=0', 'cursor=@@@', 'userId=a%20b', 'from=2020-01-01&to=2021-01-01T00:00:00Z', 'sort=evil', 'from=garbage']) {
    const r = await call('GET', `/decisions/explorer?${bad}`, k);
    assert.equal(r.status, 400, bad); assert.ok(!/at .*\.ts|SELECT|sqlite/i.test(r.text), `${bad} leaks internals`);
  }
  const other = await call('GET', '/decisions/explorer?limit=100', tok(corpusDecisions[0].tenantId, ['ztna.analyst']));
  assert.ok(!other.body.data.items.some((x: any) => seen.includes(x.decisionId)), 'no cross-tenant rows');
});

test('Analytics equal independent SQL counts; unavailable metrics are not zero', async () => {
  resetDecisionRateLimits();
  const t = corpusDecisions[0].tenantId;
  const r = await call('GET', '/decisions/analytics', tok(t, ['ztna.viewer']));
  assert.equal(r.status, 200);
  const m = r.body.data.metrics;
  const sqlTotal = (db().prepare(`SELECT COUNT(*) AS c FROM ztna_decisions WHERE tenant_id = ?`).get(t) as any).c;
  const sqlDeny = (db().prepare(`SELECT COUNT(*) AS c FROM ztna_decisions WHERE tenant_id = ? AND decision = 'DENY'`).get(t) as any).c;
  assert.equal(m.decisionsTotal.value, sqlTotal);
  assert.equal(m.deniedByPolicy.value, sqlDeny);
  const sqlReasons = db().prepare(`SELECT code, COUNT(*) AS c FROM ztna_decision_reasons WHERE tenant_id = ? GROUP BY code`).all(t) as any[];
  for (const s of sqlReasons) assert.equal(m.byReason.value.filter((x: any) => x.key === s.code).reduce((a: number, x: any) => a + x.count, 0), s.c, s.code);
  assert.equal(m.byGateway.available, false); assert.equal(m.byGateway.value, undefined);
  assert.equal(m.pendingApprovals.available, false);
  assert.equal(m.explanationCoverage.value.total, sqlTotal);
  assert.ok(r.body.data.dictionary.length >= 9);
  assert.ok(!JSON.stringify(r.body).includes('subject_user_id') && !JSON.stringify(m).includes('u1@'), 'no per-user data in analytics');
});

test('Detail, explanation, timeline, policy trace and evidence endpoints agree with the database; no secrets or e-mail', async () => {
  const c = corpusDecisions.find(x => x.id === 'G17')!;
  const k = tok(c.tenantId, ['ztna.analyst']);
  const row = ztnaDecisionRepository.getDecision(c.tenantId, c.decisionId)!;
  const det = await call('GET', `/decisions/${c.decisionId}`, k);
  assert.equal(det.body.data.decision, row.decision); assert.equal(det.body.data.explanationStatus, 'EXPLANATION_BUILT');
  const ex = await call('GET', `/decisions/${c.decisionId}/explanation`, k);
  assert.deepEqual(ex.body.data.explanation, JSON.parse(ztnaDecisionRepository.getExplanations(c.tenantId, c.decisionId)[0].explanationJson!));
  const tl = await call('GET', `/decisions/${c.decisionId}/timeline`, k);
  const states = Object.fromEntries(tl.body.data.stages.map((s: any) => [s.stage, s.execution]));
  assert.equal(states.AUTHENTICATION_MFA, 'NOT_AVAILABLE_IN_DEPLOYMENT');
  assert.equal(states.POLICY_EVALUATION, 'EXECUTED_FAILED');
  assert.ok(tl.body.data.events.some((e: any) => e.type === 'LEDGER_ENTRY'));
  const pt = await call('GET', `/decisions/${c.decisionId}/policy-trace`, k);
  assert.equal(pt.body.data.policyTrace.policies[0].status, 'DECIDING');
  const ev = await call('GET', `/decisions/${c.decisionId}/evidence`, k);
  assert.equal(ev.body.data.decisionDigest, sha(row.recordJson!));
  assert.deepEqual(ev.body.data.danglingReferences, []);
  for (const r of [det, ex, tl, pt, ev]) {
    assert.ok(!r.text.includes('@tenant.test'), 'no e-mail'); assert.ok(!/Bearer |eyJ[A-Za-z0-9_-]{10,}/.test(r.text), 'no tokens');
  }
  assert.equal((await call('GET', `/decisions/${c.decisionId}/explanation`, tok(c.tenantId, ['ztna.viewer']))).status, 403, 'explanation detail needs ztna.analyst');
});

test('Evidence masks network identifiers and flags dangling references', async () => {
  const t = newTenant('evd'); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const a = addApp(t);
  publishPolicy(t, [a.id], [{ ...ALLOW_MANAGED_RULE, conditions: { ...ALLOW_MANAGED_RULE.conditions, allowedIpRanges: ['203.0.113.0/24'] } }]);
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: a.id, deviceId: 'd1', sourceIp: '203.0.113.77' });
  const ev = ztnaDecisionExplanationService.getEvidence(t, d.decisionId)!;
  const s = JSON.stringify(ev.items);
  assert.ok(!s.includes('203.0.113.77')); assert.ok(s.includes('203.0.x.x'));
  const id = `dec-${crypto.randomUUID()}`;
  ztnaRepository.recordDecision(t, { ...d, decisionId: id, policySet: d.policySet!.map(p => ({ ...p, version: 42 })) });
  assert.deepEqual(ztnaDecisionExplanationService.getEvidence(t, id)!.danglingReferences, [`policy:${d.policySet![0].policyId}@v42`]);
});

test('Canary: a secret-like identity attribute never appears in explanation, timeline, evidence, explorer or logs', async () => {
  const t = newTenant('can'); enableZtna(t);
  const canary = `CANARY-${crypto.randomUUID()}`;
  addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const idn = ztnaRepository.getIdentityLinkByUserId(t, 'u1')!;
  ztnaRepository.upsertIdentityLink(t, { ...idn, userEmail: `${canary}@tenant.test`, externalSubjectId: canary } as any);
  const a = addApp(t); publishPolicy(t, [a.id]);
  const logs: string[] = []; const ol = console.log, oe = console.error, ow = console.warn;
  console.log = (...x: any[]) => { logs.push(x.join(' ')); }; console.error = console.log; console.warn = console.log;
  try {
    const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: a.id, deviceId: 'd1' });
    await tick();
    const k = tok(t, ['ztna.analyst', 'ztna.viewer']);
    resetDecisionRateLimits();
    const bodies = await Promise.all([`/decisions/${d.decisionId}/explanation`, `/decisions/${d.decisionId}/timeline`, `/decisions/${d.decisionId}/evidence`, `/decisions/explorer`, `/decisions/analytics`, `/decisions/${d.decisionId}/policy-trace`].map(p => call('GET', p, k)));
    for (const b of bodies) { assert.equal(b.status, 200); assert.ok(!b.text.includes(canary), 'canary leaked in response'); }
    const exRow = ztnaDecisionRepository.getExplanations(t, d.decisionId)[0];
    assert.ok(!exRow.explanationJson!.includes(canary), 'canary stored in explanation');
    assert.ok(!JSON.stringify(parseDecisionRecord(ztnaDecisionRepository.getDecision(t, d.decisionId)!)!.inputSnapshot).includes(canary), 'canary in input snapshot');
  } finally { console.log = ol; console.error = oe; console.warn = ow; }
  assert.ok(!logs.join('\n').includes(canary), 'canary in logs');
});

test('Webhook regression (other team): signed tenant webhooks still accepted/rejected as before', async () => {
  // Read-only regression guard: the WS-1 suite (tests/ai-guardian/ws1-webhook-security.test.ts) is run separately;
  // here we only assert this item did not alter the pipeline module.
  const src = fs.readFileSync(path.join(process.cwd(), 'server/services/ztna/ZtnaSecurityEventPipeline.ts'), 'utf8');
  assert.ok(!src.includes('ztnaDecision'), 'pipeline not modified by item 7');
});

run('ztna-decision-intelligence');
