// ============================================================================
// SKANDA ZTNA — POLICY DECISION POINT TESTS (unit + regression)
// Regression IDs refer to docs/ztna/04-defect-register.md.
// ============================================================================
import './ztna/env.js';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, ALLOW_MANAGED_RULE, ADMIN, ADMIN2, denyUnknownCase } from './ztna/helpers.js';
import { ztnaPolicyEngine, mostRestrictive, evaluateConditions, ipInCidr, validatePolicyRules } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaPolicyService } from '../server/services/ztna/ZtnaPolicyService.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { ztnaIdentityService } from '../server/services/ztna/ZtnaIdentityService.js';
import { sqliteManager } from '../server/db/sqliteManager.js';

function setup(opts: { publish?: boolean } = {}) {
  const t = newTenant('pdp');
  enableZtna(t);
  addIdentity(t, 'u1');
  addDevice(t, 'd1', 'u1');
  const app = addApp(t);
  if (opts.publish !== false) publishPolicy(t, [app.id]);
  return { t, app };
}

test('ZTNA-001: no published policy ⇒ DENY (deny by default)', async () => {
  const { t, app } = setup({ publish: false });
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'IN' });
  assert.equal(d.decision, 'DENY');
  assert.ok(d.reasons.some(r => r.includes('deny by default')));
});

test('ZTNA-001: published policy whose rule does not match ⇒ DENY', async () => {
  const { t, app } = setup({ publish: false });
  publishPolicy(t, [app.id], [{ ...ALLOW_MANAGED_RULE, conditions: { allowedUserGroups: ['grp-finance-only'] } }]);
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' });
  assert.equal(d.decision, 'DENY');
});

test('Healthy user + compliant bound device + matching rule ⇒ ALLOW with obligations and trace', async () => {
  const { t, app } = setup();
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'IN' });
  assert.equal(d.decision, 'ALLOW', d.reasons.join(' | '));
  assert.equal(d.obligations.maxSessionDurationMinutes, 240);
  assert.ok(d.trace && d.trace.length > 5);
  assert.ok(d.trace!.every(e => ['PASS', 'FAIL', 'NOT_EVALUATED', 'INFO'].includes(e.result)));
  assert.equal(d.policyVersion, 1);
});

test('ZTNA-002: suspended account with HIGH risk stays DENY (no downgrade to STEP_UP)', async () => {
  const { t, app } = setup();
  const idn = ztnaRepository.getIdentityLinkByUserId(t, 'u1')!;
  ztnaRepository.upsertIdentityLink(t, { ...idn, accountStatus: 'SUSPENDED', identityRiskLevel: 'HIGH', currentRiskScore: 80 });
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' });
  assert.equal(d.decision, 'DENY');
});

test('ZTNA-002: unknown identity + stale device stays DENY (no downgrade to REMEDIATION)', async () => {
  const { t, app } = setup();
  const dev = ztnaRepository.getDevicePostureByDeviceId(t, 'd1')!;
  ztnaRepository.upsertDevicePosture(t, { ...dev, sourceAttestationTimestamp: new Date(Date.now() - 10 * 3600e3).toISOString() });
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'ghost', applicationId: app.id, deviceId: 'd1' });
  assert.equal(d.decision, 'DENY');
});

test('Stale device telemetry ⇒ REQUIRE_DEVICE_REMEDIATION for a known user', async () => {
  const { t, app } = setup();
  const dev = ztnaRepository.getDevicePostureByDeviceId(t, 'd1')!;
  ztnaRepository.upsertDevicePosture(t, { ...dev, sourceAttestationTimestamp: new Date(Date.now() - 10 * 3600e3).toISOString() });
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' });
  assert.equal(d.decision, 'REQUIRE_DEVICE_REMEDIATION');
});

test('Missing device for non-public app ⇒ DENY; device bound to another user ⇒ DENY', async () => {
  const { t, app } = setup();
  addIdentity(t, 'u2');
  assert.equal((await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id })).decision, 'DENY');
  assert.equal((await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u2', applicationId: app.id, deviceId: 'd1' })).decision, 'DENY');
});

test('HIGH identity risk with otherwise-permitted request ⇒ STEP_UP_AUTHENTICATION', async () => {
  const { t, app } = setup({ publish: false });
  publishPolicy(t, [app.id], [{ ...ALLOW_MANAGED_RULE, conditions: { requireDiskEncryption: true } }]);
  const idn = ztnaRepository.getIdentityLinkByUserId(t, 'u1')!;
  ztnaRepository.upsertIdentityLink(t, { ...idn, identityRiskLevel: 'HIGH', currentRiskScore: 80 });
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' });
  assert.equal(d.decision, 'STEP_UP_AUTHENTICATION');
});

test('DENY rule overrides ALLOW rule (deny-overrides); DENY rule semantics = deny unless conditions met', async () => {
  const { t, app } = setup({ publish: false });
  publishPolicy(t, [app.id], [
    ALLOW_MANAGED_RULE,
    { ruleId: 'r-geo', name: 'Block outside IN', description: '', priority: 1, effect: 'DENY', conditions: { allowedCountries: ['IN'] } },
  ]);
  assert.equal((await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'IN' })).decision, 'ALLOW');
  assert.equal((await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'US' })).decision, 'DENY');
  // Unknown country fails closed for the DENY rule's predicate.
  assert.equal((await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' })).decision, 'DENY');
});

test('Old evaluateRule bug: disallowedCountries on an ALLOW rule no longer matches the disallowed country', () => {
  const r = evaluateConditions({ disallowedCountries: ['RU'] }, { identity: null, device: null, app: null, sourceIp: null, country: 'RU', deviceFreshnessSeconds: null });
  assert.equal(r[0].satisfied, false);
});

test('Condition predicates fail closed on unknown values (risk, patch age, IP)', () => {
  const ctx = { identity: null, device: null, app: null, sourceIp: null, country: null, deviceFreshnessSeconds: null };
  const r = evaluateConditions({ maxIdentityRiskScore: 50, maxPatchAgeDays: 30, allowedIpRanges: ['10.0.0.0/8'] }, ctx);
  assert.ok(r.every(p => !p.satisfied));
  assert.equal(ipInCidr('10.1.2.3', '10.0.0.0/8'), true);
  assert.equal(ipInCidr('11.1.2.3', '10.0.0.0/8'), false);
  assert.equal(ipInCidr('not-an-ip', '10.0.0.0/8'), false);
});

test('mostRestrictive is monotonic', () => {
  assert.equal(mostRestrictive('ALLOW', 'DENY'), 'DENY');
  assert.equal(mostRestrictive('DENY', 'ALLOW'), 'DENY');
  assert.equal(mostRestrictive('STEP_UP_AUTHENTICATION', 'REQUIRE_DEVICE_REMEDIATION'), 'REQUIRE_DEVICE_REMEDIATION');
});

test('Simulation uses the same path, is labelled, and is NOT written to the decision ledger', async () => {
  const { t, app } = setup();
  const before = ztnaRepository.getDecisions(t).length;
  const sim = await ztnaPolicyEngine.simulateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' });
  assert.equal(sim.simulation, true);
  assert.equal(sim.decision.isSimulation, true);
  assert.ok(sim.decision.machineReadableCode.endsWith('_SIMULATED'));
  assert.equal(ztnaRepository.getDecisions(t).length, before);
  assert.throws(() => ztnaRepository.recordDecision(t, sim.decision), /Simulated decisions/);
});

test('ZTNA-008: authored rules are persisted exactly and hashed; leaving DRAFT freezes an immutable version', async () => {
  const { t, app } = setup({ publish: false });
  const draft = ztnaPolicyService.createDraft(t, { name: 'Exact rules', applicationIds: [app.id], rules: [ALLOW_MANAGED_RULE], testCases: [denyUnknownCase(app.id)] }, ADMIN);
  const reloaded = ztnaRepository.getPolicyById(t, draft.id)!;
  assert.deepEqual(reloaded.rules[0].conditions, ALLOW_MANAGED_RULE.conditions);
  assert.equal(reloaded.status, 'DRAFT');
  assert.match(reloaded.hashSignature, /^[0-9a-f]{64}$/);
  assert.equal(ztnaRepository.getPolicyVersions(t, draft.id).length, 0);
  ztnaPolicyService.transition(t, draft.id, 'SIMULATE', ADMIN, 'Freeze for simulation');
  ztnaPolicyService.transition(t, draft.id, 'MONITOR', ADMIN2, 'Shadow before enforce');
  const pub = ztnaPolicyService.publish(t, draft.id, ADMIN2);
  assert.equal(pub.status, 'ENFORCE');
  assert.equal(pub.enforcedVersion, 1);
  const versions = ztnaRepository.getPolicyVersions(t, draft.id);
  assert.equal(versions.length, 1);
  assert.equal(versions[0].hashSignature, reloaded.hashSignature);
});

test('ZTNA-008: legacy policy rows (no persisted rules) are surfaced but never evaluated or publishable', async () => {
  const { t, app } = setup({ publish: false });
  sqliteManager.execute(
    `INSERT INTO ztna_policies (id, tenant_id, name, is_active, target_application_ids, decision, created_by, created_at, updated_at)
     VALUES (?, ?, 'legacy', 1, '["*"]', 'ALLOW', 'someone', ?, ?)`,
    [`pol-legacy-${t}`, t, new Date().toISOString(), new Date().toISOString()]
  );
  const legacy = ztnaRepository.getPolicyById(t, `pol-legacy-${t}`)!;
  assert.equal(legacy.legacyUnverified, true);
  assert.equal(legacy.rules.length, 0);
  assert.equal((await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' })).decision, 'DENY');
  assert.throws(() => ztnaPolicyService.publish(t, legacy.id, ADMIN2), /Legacy policy/);
});

test('Separation of duties: policy author cannot promote own version; publish only from MONITOR; empty or invalid rules rejected', () => {
  const { t, app } = setup({ publish: false });
  const draft = ztnaPolicyService.createDraft(t, { name: 'SoD', applicationIds: [app.id], rules: [ALLOW_MANAGED_RULE], testCases: [denyUnknownCase(app.id)] }, ADMIN);
  assert.throws(() => ztnaPolicyService.publish(t, draft.id, ADMIN2), /Cannot move a DRAFT policy to ENFORCE/);
  ztnaPolicyService.transition(t, draft.id, 'SIMULATE', ADMIN, 'Freeze for simulation');
  assert.throws(() => ztnaPolicyService.transition(t, draft.id, 'MONITOR', ADMIN, 'self approval'), /Separation of duties/);
  ztnaPolicyService.transition(t, draft.id, 'MONITOR', ADMIN2, 'independent approval');
  assert.throws(() => ztnaPolicyService.publish(t, draft.id, ADMIN), /Separation of duties/);
  const empty = ztnaPolicyService.createDraft(t, { name: 'Empty', applicationIds: [app.id], rules: [] }, ADMIN);
  assert.throws(() => ztnaPolicyService.transition(t, empty.id, 'SIMULATE', ADMIN2, 'try empty'), /EMPTY_RULES/);
  assert.ok(validatePolicyRules([{ ruleId: 'x', name: 'x', priority: 1, effect: 'MAYBE', conditions: { bogus: 1 } }]).length >= 2);
  assert.throws(() => ztnaPolicyService.createDraft(t, { name: 'Bad app', applicationIds: ['app-other-tenant'], rules: [] }, ADMIN), /not registered/);
});

test('ZTNA-016: TERMINATED identity reads back as TERMINATED and is denied', async () => {
  const { t, app } = setup();
  const idn = ztnaRepository.getIdentityLinkByUserId(t, 'u1')!;
  ztnaRepository.upsertIdentityLink(t, { ...idn, accountStatus: 'TERMINATED' });
  assert.equal(ztnaIdentityService.getIdentity(t, 'u1')!.accountStatus, 'TERMINATED');
  assert.equal((await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' })).decision, 'DENY');
});

test('Cross-tenant: tenant B cannot evaluate against tenant A objects', async () => {
  const a = setup();
  const b = newTenant('pdp-b');
  enableZtna(b);
  const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: b, userId: 'u1', applicationId: a.app.id, deviceId: 'd1' });
  assert.equal(d.decision, 'DENY');
  assert.equal(ztnaRepository.getDecisions(a.t).some(x => x.decisionId === d.decisionId), false);
});

run('ZTNA Policy Decision Point');
