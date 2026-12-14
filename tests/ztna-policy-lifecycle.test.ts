// ============================================================================
// SKANDA ZTNA — POLICY LIFECYCLE & SAFE ROLLOUT TESTS (P1 item 6, ADR-009)
// DRAFT → SIMULATE → MONITOR (shadow) → ENFORCE → RETIRED, versions, lint,
// per-policy test cases, rollback, diff and what-if replay.
// ============================================================================
import './ztna/env.js';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, ALLOW_MANAGED_RULE, ADMIN, ADMIN2, ADMIN3, denyUnknownCase } from './ztna/helpers.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaPolicyService, diffRules } from '../server/services/ztna/ZtnaPolicyService.js';
import { lintPolicy } from '../server/services/ztna/ZtnaPolicyLint.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { ZtnaPolicyRule } from '../src/types/ztnaTypes.js';

const DENY_ALL_RULE: ZtnaPolicyRule = { ruleId: 'r-deny-eng', name: 'Deny engineering', description: '', priority: 1, effect: 'DENY', conditions: { allowedUserGroups: ['grp-eng'] }, obligations: {} };

function setup() {
  const t = newTenant('life');
  enableZtna(t);
  addIdentity(t, 'u1');
  addDevice(t, 'd1', 'u1');
  const app = addApp(t);
  return { t, app };
}
const allowCase = (appId: string) => ({ name: 'Managed engineer allowed', request: { userId: 'u1', applicationId: appId, deviceId: 'd1' }, expectedDecision: 'ALLOW' as const });
const req = (t: string, appId: string) => ({ tenantId: t, userId: 'u1', applicationId: appId, deviceId: 'd1' });

function toMonitor(t: string, id: string) {
  ztnaPolicyService.transition(t, id, 'SIMULATE', ADMIN, 'ready to simulate');
  return ztnaPolicyService.transition(t, id, 'MONITOR', ADMIN2, 'shadow evaluate');
}

test('Lifecycle gates: reason required, allowed-from enforced, every transition recorded with evidence and audit', () => {
  const { t, app } = setup();
  const d = ztnaPolicyService.createDraft(t, { name: 'Gates', applicationIds: [app.id], rules: [ALLOW_MANAGED_RULE], testCases: [allowCase(app.id)] }, ADMIN);
  assert.throws(() => ztnaPolicyService.transition(t, d.id, 'SIMULATE', ADMIN, ''), /reason/);
  assert.throws(() => ztnaPolicyService.transition(t, d.id, 'MONITOR', ADMIN2, 'skip simulate'), /Cannot move a DRAFT policy to MONITOR/);
  assert.throws(() => ztnaPolicyService.transition(t, d.id, 'BOGUS' as any, ADMIN2, 'bogus target'), /targetStatus/);
  toMonitor(t, d.id);
  const enforced = ztnaPolicyService.transition(t, d.id, 'ENFORCE', ADMIN3, 'shadow results reviewed');
  assert.equal(enforced.status, 'ENFORCE');
  assert.equal(enforced.publishedByUserId, ADMIN3.userId);
  const hist = ztnaPolicyService.history(t, d.id);
  assert.deepEqual(hist.map(h => h.toStatus), ['ENFORCE', 'MONITOR', 'SIMULATE']);
  assert.equal(hist[0].evidence?.testsPassed, 1);
  assert.equal(hist[0].evidence?.testsTotal, 1);
  assert.equal(hist[0].actorUserId, ADMIN3.userId);
});

test('Test cases: none ⇒ MONITOR blocked; failing case ⇒ blocked; malformed cases rejected at authoring', () => {
  const { t, app } = setup();
  const none = ztnaPolicyService.createDraft(t, { name: 'No tests', applicationIds: [app.id], rules: [ALLOW_MANAGED_RULE] }, ADMIN);
  ztnaPolicyService.transition(t, none.id, 'SIMULATE', ADMIN, 'ready to simulate');
  assert.throws(() => ztnaPolicyService.transition(t, none.id, 'MONITOR', ADMIN2, 'no tests'), /At least one test case/);
  const wrong = ztnaPolicyService.createDraft(t, { name: 'Wrong expectation', applicationIds: [app.id], rules: [ALLOW_MANAGED_RULE], testCases: [{ ...allowCase(app.id), expectedDecision: 'DENY' }] }, ADMIN);
  const run1 = ztnaPolicyService.runTests(t, wrong.id);
  assert.equal(run1.passed, 0); assert.equal(run1.results[0].actualDecision, 'ALLOW');
  ztnaPolicyService.transition(t, wrong.id, 'SIMULATE', ADMIN, 'ready to simulate');
  assert.throws(() => ztnaPolicyService.transition(t, wrong.id, 'MONITOR', ADMIN2, 'failing test'), /Test cases failing/);
  assert.throws(() => ztnaPolicyService.createDraft(t, { name: 'Bad tc', applicationIds: [app.id], rules: [ALLOW_MANAGED_RULE], testCases: [{ name: 'x', request: {}, expectedDecision: 'ALLOW' }] }, ADMIN), /testCases\[0\]/);
  assert.throws(() => ztnaPolicyService.createDraft(t, { name: 'Bad tc2', applicationIds: [app.id], rules: [ALLOW_MANAGED_RULE], testCases: [{ ...allowCase(app.id), expectedDecision: 'MAYBE' }] }, ADMIN), /expectedDecision/);
  // Running tests never records decisions.
  assert.equal(ztnaRepository.getDecisions(t).length, 0);
});

test('SIMULATE and MONITOR are never enforced; MONITOR records a shadow evaluation on real decisions', async () => {
  const { t, app } = setup();
  const d = ztnaPolicyService.createDraft(t, { name: 'Shadow', applicationIds: [app.id], rules: [ALLOW_MANAGED_RULE], testCases: [allowCase(app.id)] }, ADMIN);
  ztnaPolicyService.transition(t, d.id, 'SIMULATE', ADMIN, 'ready to simulate');
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'DENY');
  ztnaPolicyService.transition(t, d.id, 'MONITOR', ADMIN2, 'shadow evaluate');
  const dec = await ztnaPolicyEngine.evaluateAccess(req(t, app.id));
  assert.equal(dec.decision, 'DENY', 'MONITOR must not grant access');
  assert.equal(dec.shadowEvaluations?.length, 1);
  assert.deepEqual(dec.shadowEvaluations![0], { policyId: d.id, version: 1, decision: 'ALLOW', differsFromEnforced: true });
  const stored = ztnaRepository.getDecisions(t)[0];
  assert.equal(stored.shadowEvaluations?.[0].decision, 'ALLOW');
  ztnaPolicyService.transition(t, d.id, 'ENFORCE', ADMIN2, 'shadow results reviewed');
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'ALLOW');
});

test('Versioning: editing an enforced policy creates v2 in DRAFT while v1 stays enforced; promoting v2 replaces it', async () => {
  const { t, app } = setup();
  const p = publishPolicy(t, [app.id], [ALLOW_MANAGED_RULE], [allowCase(app.id)]);
  assert.equal(p.enforcedVersion, 1);
  const v2 = ztnaPolicyService.updateDraft(t, p.id, { rules: [{ ...ALLOW_MANAGED_RULE, conditions: { ...ALLOW_MANAGED_RULE.conditions, allowedUserGroups: ['grp-finance'] } }], testCases: [{ ...allowCase(app.id), expectedDecision: 'DENY' }] }, ADMIN3);
  assert.equal(v2.currentVersion, 2); assert.equal(v2.status, 'DRAFT'); assert.equal(v2.enforcedVersion, 1);
  assert.equal(v2.authorUserId, ADMIN3.userId, 'editor becomes author of the new version');
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'ALLOW', 'v1 still enforced');
  // Editing v2 while still DRAFT and unfrozen edits in place.
  const v2b = ztnaPolicyService.updateDraft(t, p.id, { description: 'tightened' }, ADMIN3);
  assert.equal(v2b.currentVersion, 2);
  ztnaPolicyService.transition(t, p.id, 'SIMULATE', ADMIN3, 'ready to simulate');
  assert.throws(() => ztnaPolicyService.transition(t, p.id, 'MONITOR', ADMIN3, 'self approve v2'), /Separation of duties/);
  ztnaPolicyService.transition(t, p.id, 'MONITOR', ADMIN, 'original author may approve v2');
  const mon = await ztnaPolicyEngine.evaluateAccess(req(t, app.id));
  assert.equal(mon.decision, 'ALLOW', 'v1 still enforced during v2 MONITOR');
  assert.equal(mon.shadowEvaluations?.[0].decision, 'DENY');
  const e2 = ztnaPolicyService.transition(t, p.id, 'ENFORCE', ADMIN2, 'v2 approved');
  assert.equal(e2.enforcedVersion, 2);
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'DENY');
  assert.deepEqual(ztnaRepository.getPolicyVersions(t, p.id).map(v => v.versionNumber).sort(), [1, 2]);
});

test('Rollback: restores a previously enforced version (audited); never-enforced versions and bad input rejected', async () => {
  const { t, app } = setup();
  const p = publishPolicy(t, [app.id], [ALLOW_MANAGED_RULE], [allowCase(app.id)]);
  ztnaPolicyService.updateDraft(t, p.id, { rules: [DENY_ALL_RULE], testCases: [denyUnknownCase(app.id)] }, ADMIN3);
  ztnaPolicyService.transition(t, p.id, 'SIMULATE', ADMIN3, 'ready to simulate');
  ztnaPolicyService.transition(t, p.id, 'MONITOR', ADMIN, 'shadow');
  ztnaPolicyService.transition(t, p.id, 'ENFORCE', ADMIN, 'enforce v2');
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'DENY');
  assert.throws(() => ztnaPolicyService.rollback(t, p.id, 1, ADMIN2, ''), /reason/);
  assert.throws(() => ztnaPolicyService.rollback(t, p.id, 2, ADMIN2, 'already enforced'), /already enforced/);
  assert.throws(() => ztnaPolicyService.rollback(t, p.id, 9, ADMIN2, 'missing version'), /no frozen snapshot/);
  const rb = ztnaPolicyService.rollback(t, p.id, 1, ADMIN2, 'v2 blocked engineers');
  assert.equal(rb.enforcedVersion, 1);
  assert.equal(rb.status, 'DRAFT', 'rolled-back current version must go through the lifecycle again');
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'ALLOW', 'v1 snapshot enforced');
  assert.equal(ztnaPolicyService.history(t, p.id)[0].toStatus, 'ROLLBACK');
  // v3 drafted and frozen but never enforced cannot be a rollback target.
  ztnaPolicyService.updateDraft(t, p.id, { description: 'v3' }, ADMIN3);
  ztnaPolicyService.transition(t, p.id, 'SIMULATE', ADMIN3, 'freeze v3');
  assert.throws(() => ztnaPolicyService.rollback(t, p.id, 3, ADMIN2, 'try never enforced'), /never enforced/);
});

test('RETIRED: removes the policy from enforcement (deny by default) and requires a reason', async () => {
  const { t, app } = setup();
  const p = publishPolicy(t, [app.id], [ALLOW_MANAGED_RULE], [allowCase(app.id)]);
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'ALLOW');
  const r = ztnaPolicyService.transition(t, p.id, 'RETIRED', ADMIN2, 'application decommissioned');
  assert.equal(r.status, 'RETIRED'); assert.equal(r.enforcedVersion, null);
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'DENY');
});

test('Lint: empty, overly broad, high-sensitivity without device/MFA, conflicts, duplicates, unreachable, wildcard, no tests', () => {
  const { t } = setup();
  const crit = addApp(t, 'Core Banking', 'CRITICAL');
  const codes = (p: any) => lintPolicy(t, p).map(f => `${f.severity}:${f.code}`);
  assert.ok(codes({ rules: [], applicationIds: [crit.id], ruleCombiningAlgorithm: 'DENY_OVERRIDES' }).includes('ERROR:EMPTY_RULES'));
  const broad: ZtnaPolicyRule = { ruleId: 'b', name: 'Open', description: '', priority: 1, effect: 'ALLOW', conditions: {}, obligations: {} };
  const c1 = codes({ rules: [broad], applicationIds: [crit.id], ruleCombiningAlgorithm: 'DENY_OVERRIDES' });
  for (const c of ['ERROR:OVERLY_BROAD_ALLOW', 'ERROR:HIGH_SENSITIVITY_MISSING_DEVICE', 'ERROR:HIGH_SENSITIVITY_MISSING_MFA', 'WARNING:NO_TEST_CASES']) assert.ok(c1.includes(c), c);
  const good: ZtnaPolicyRule = { ...ALLOW_MANAGED_RULE, conditions: { ...ALLOW_MANAGED_RULE.conditions, requiredAssuranceLevels: ['MFA'] } };
  assert.deepEqual(lintPolicy(t, { rules: [good], applicationIds: [crit.id], ruleCombiningAlgorithm: 'DENY_OVERRIDES', testCases: [{ id: 'tc1', ...denyUnknownCase(crit.id) }] }).filter(f => f.severity === 'ERROR'), []);
  const c2 = codes({ rules: [good, { ...good, ruleId: 'dup' }, { ...good, ruleId: 'deny', effect: 'DENY' }], applicationIds: ['*'], ruleCombiningAlgorithm: 'DENY_OVERRIDES' });
  for (const c of ['WARNING:WILDCARD_TARGET', 'DUPLICATE_RULES', 'CONFLICTING_RULES']) assert.ok(c2.some(x => x.endsWith(c)), c);
  const c3 = codes({ rules: [{ ...broad, priority: 1 }, { ...good, ruleId: 'later', priority: 5 }], applicationIds: ['app-missing'], ruleCombiningAlgorithm: 'FIRST_APPLICABLE' });
  assert.ok(c3.includes('ERROR:UNKNOWN_APPLICATION'));
  assert.ok(c3.some(x => x.endsWith('UNREACHABLE_RULE')));
  // Lint ERRORs block the first promotion.
  const d = ztnaPolicyService.createDraft(t, { name: 'Broad critical', applicationIds: [crit.id], rules: [broad] }, ADMIN);
  assert.throws(() => ztnaPolicyService.transition(t, d.id, 'SIMULATE', ADMIN2, 'try broad'), /Lint errors block promotion/);
});

test('Diff: rule-level added / removed / changed between versions; enforced vs current by default', () => {
  const { t, app } = setup();
  const p = publishPolicy(t, [app.id], [ALLOW_MANAGED_RULE], [allowCase(app.id)]);
  ztnaPolicyService.updateDraft(t, p.id, { rules: [{ ...ALLOW_MANAGED_RULE, priority: 20, conditions: { ...ALLOW_MANAGED_RULE.conditions, maxIdentityRiskScore: 30 } }, DENY_ALL_RULE] }, ADMIN3);
  const d = ztnaPolicyService.diff(t, p.id, 'enforced', 'current');
  assert.equal(d.from, 1); assert.equal(d.to, 2);
  assert.deepEqual(d.rules.map(r => `${r.change}:${r.ruleId}`).sort(), ['ADDED:r-deny-eng', 'CHANGED:r-allow-managed']);
  const changed = d.rules.find(r => r.change === 'CHANGED')!;
  assert.deepEqual(changed.fields!.map(f => f.field).sort(), ['conditions.maxIdentityRiskScore', 'priority']);
  assert.deepEqual(diffRules([DENY_ALL_RULE], []).map(r => r.change), ['REMOVED']);
  assert.throws(() => ztnaPolicyService.diff(t, p.id, '7', 'current'), /Version 7 not found/);
});

test('What-if: replays recorded decisions against the candidate; simulation only, nothing recorded', async () => {
  const { t, app } = setup();
  addIdentity(t, 'u2', { groups: ['grp-finance'] });
  const p = publishPolicy(t, [app.id], [ALLOW_MANAGED_RULE], [allowCase(app.id)]);
  for (let i = 0; i < 3; i++) await ztnaPolicyEngine.evaluateAccess(req(t, app.id));
  await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u2', applicationId: app.id });
  await ztnaPolicyEngine.simulateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', isSimulation: true });
  const recordedBefore = ztnaRepository.getDecisions(t).length;
  assert.equal(recordedBefore, 4);
  ztnaPolicyService.updateDraft(t, p.id, { rules: [DENY_ALL_RULE] }, ADMIN3);
  const w = ztnaPolicyService.whatIf(t, p.id, { windowHours: 1 });
  assert.equal(w.simulation, true);
  assert.equal(w.replayed, 4);
  assert.equal(w.changed, 3);
  assert.deepEqual(w.transitions, { 'ALLOW→DENY': 3 });
  assert.deepEqual(w.baselineOutcomes, { ALLOW: 3, DENY: 1 });
  assert.deepEqual(w.candidateOutcomes, { DENY: 4 });
  assert.equal(w.baselineDriftFromRecorded, 0);
  assert.match(w.caveat, /SIMULATION ONLY/);
  assert.equal(ztnaRepository.getDecisions(t).length, recordedBefore, 'what-if must not record decisions');
  assert.equal((await ztnaPolicyEngine.evaluateAccess(req(t, app.id))).decision, 'ALLOW', 'what-if must not change enforcement');
});

test('Tenant isolation: lifecycle operations on another tenant\'s policy are NOT_FOUND', () => {
  const a = setup();
  const b = setup();
  const p = publishPolicy(a.t, [a.app.id], [ALLOW_MANAGED_RULE], [allowCase(a.app.id)]);
  for (const fn of [
    () => ztnaPolicyService.transition(b.t, p.id, 'RETIRED', ADMIN2, 'cross tenant'),
    () => ztnaPolicyService.rollback(b.t, p.id, 1, ADMIN2, 'cross tenant'),
    () => ztnaPolicyService.updateDraft(b.t, p.id, { description: 'x' }, ADMIN2),
    () => ztnaPolicyService.runTests(b.t, p.id),
    () => ztnaPolicyService.whatIf(b.t, p.id),
    () => ztnaPolicyService.diff(b.t, p.id, 'enforced', 'current'),
    () => ztnaPolicyService.history(b.t, p.id),
  ]) assert.throws(fn, /Policy not found/);
  assert.equal(ztnaRepository.getPolicyById(a.t, p.id)!.status, 'ENFORCE');
});

run('ztna-policy-lifecycle');
