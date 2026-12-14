// ============================================================================
// SKANDA ZTNA — production assurance Phase 4: adversarial API tests (negative tests through
// the API, not the UI). Complements ztna-security-verification (authn/authz/tenant isolation on
// every route) with token tampering, mass assignment, concurrent policy modification, resource
// limits, injection, identifier manipulation and metadata leakage.
// Declared semantics: OWASP API Security Top 10 (2023) expectations; findings are reported, not
// silenced — tests marked OBSERVE record platform behaviour outside Item 7's boundary.
// Disposable DB (tests/ztna/env.ts), SYNTHETIC data only.
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import http from 'http';
import crypto from 'crypto';
import express from 'express';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, mintToken, ALLOW_MANAGED_RULE } from './ztna/helpers.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaRouter } from '../server/ztnaRoutes.js';
import { resetDecisionRateLimits } from '../server/ztnaDecisionRoutes.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';

const app = express();
app.use(express.json());
app.use('/api/v1/ztna', ztnaRouter);
const server = http.createServer(app);
let base = '';
const observations: Record<string, unknown> = {};
const nowS = () => Math.floor(Date.now() / 1000);
async function call(method: string, p: string, token?: string, body?: unknown, raw = false) {
  const res = await fetch(`${base}/api/v1/ztna${p}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: method === 'GET' ? undefined : (raw ? (body as string) : JSON.stringify(body ?? {})) });
  return { status: res.status, text: await res.text() };
}
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
function signed(header: Record<string, unknown>, payload: Record<string, unknown>, secret = process.env.JWT_SECRET as string) {
  const i = `${b64(header)}.${b64(payload)}`;
  return `${i}.${crypto.createHmac('sha256', secret).update(i).digest('base64url')}`;
}
let A = '', B = '', idA = '';
const claims = (over: Record<string, unknown> = {}) => ({ iss: process.env.JWT_ISSUER || 'skanda-grc-auth', aud: process.env.JWT_AUDIENCE || 'skanda-grc-api', sub: 'adv-1', email: 'adv@x.invalid', tenantId: A, orgId: 'org', role: 'CUSTOM', permissions: ['ztna.viewer', 'ztna.analyst', 'ztna.policy_admin'], iat: nowS(), nbf: nowS() - 5, exp: nowS() + 600, ...over });

test('setup', async () => {
  await new Promise<void>(r => server.listen(0, '127.0.0.1', () => r()));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  A = newTenant('advA'); enableZtna(A); B = newTenant('advB'); enableZtna(B);
  addIdentity(A, 'u1'); addDevice(A, 'd1', 'u1');
  const a = addApp(A); publishPolicy(A, [a.id]);
  idA = (await ztnaPolicyEngine.evaluateAccess({ tenantId: A, userId: 'u1', applicationId: a.id, deviceId: 'd1' } as any)).decisionId;
});

test('API2 token tampering: alg none, HS512 header, tampered payload, expired, not-yet-valid, wrong iss/aud ⇒ 401', async () => {
  resetDecisionRateLimits();
  const good = signed({ alg: 'HS256', typ: 'JWT' }, claims());
  assert.equal((await call('GET', `/decisions/${idA}`, good)).status, 200, 'control: a valid token works');
  const [h, p] = good.split('.');
  const bad: Array<[string, string]> = [
    ['alg none', `${b64({ alg: 'none', typ: 'JWT' })}.${p}.`],
    ['HS512 header', signed({ alg: 'HS512', typ: 'JWT' }, claims())],
    ['tampered payload (tenant B) with original signature', `${h}.${b64(claims({ tenantId: B }))}.${good.split('.')[2]}`],
    ['wrong secret', signed({ alg: 'HS256', typ: 'JWT' }, claims(), crypto.randomBytes(48).toString('hex'))],
    ['expired', signed({ alg: 'HS256', typ: 'JWT' }, claims({ exp: nowS() - 10 }))],
    ['not yet valid', signed({ alg: 'HS256', typ: 'JWT' }, claims({ nbf: nowS() + 600 }))],
    ['wrong issuer', signed({ alg: 'HS256', typ: 'JWT' }, claims({ iss: 'evil' }))],
    ['wrong audience', signed({ alg: 'HS256', typ: 'JWT' }, claims({ aud: 'other-api' }))],
  ];
  for (const [label, t] of bad) assert.equal((await call('GET', `/decisions/${idA}`, t)).status, 401, label);
});

test('OBSERVE (platform authMiddleware): a validly signed token WITHOUT an exp claim', async () => {
  resetDecisionRateLimits();
  const c: any = claims(); delete c.exp;
  const r = await call('GET', `/decisions/${idA}`, signed({ alg: 'HS256', typ: 'JWT' }, c));
  observations.tokenWithoutExpStatus = r.status; // expectation (declared): 401; recorded as a platform finding if 200
  assert.ok([200, 401].includes(r.status));
});

test('API3/API6 mass assignment: tenantId, status, enforcedVersion and author fields in policy bodies are ignored', async () => {
  const admin = signed({ alg: 'HS256', typ: 'JWT' }, claims());
  const appId = ztnaRepository.getApplications(A)[0].id;
  const r = await call('POST', '/policies', admin, { name: 'Mass assign', applicationIds: [appId], rules: [ALLOW_MANAGED_RULE], tenantId: B, status: 'ENFORCE', enforcedVersion: 9, authorUserId: 'someone-else', hashSignature: 'x', testCases: [{ name: 'deny unknown', request: { userId: 'nobody-x', applicationId: appId }, expectedDecision: 'DENY' }] });
  assert.ok(r.status === 201 || r.status === 200, r.text.slice(0, 200));
  const pol = JSON.parse(r.text).data;
  assert.equal(pol.tenantId ?? A, A); assert.equal(ztnaRepository.getPolicyById(B, pol.id), null, 'not created in tenant B');
  assert.notEqual(pol.status, 'ENFORCE'); assert.notEqual(pol.enforcedVersion, 9); assert.equal(pol.authorUserId, 'adv-1');
  const u = await call('PUT', `/policies/${pol.id}`, admin, { name: 'Mass assign 2', applicationIds: [appId], rules: [ALLOW_MANAGED_RULE], status: 'ENFORCE', enforcedVersion: 7, testCases: [{ name: 'deny unknown', request: { userId: 'nobody-x', applicationId: appId }, expectedDecision: 'DENY' }] });
  assert.equal(u.status, 200, u.text.slice(0, 200));
  const after = ztnaRepository.getPolicyById(A, pol.id)!;
  assert.notEqual(after.status, 'ENFORCE'); assert.notEqual(after.enforcedVersion, 7);
});

test('Concurrent policy modification: 10 parallel edits leave a consistent policy (no mixed state); lost-update behaviour recorded', async () => {
  const admin = signed({ alg: 'HS256', typ: 'JWT' }, claims());
  const appId = ztnaRepository.getApplications(A)[0].id;
  const c = JSON.parse((await call('POST', '/policies', admin, { name: 'Concurrent', applicationIds: [appId], rules: [ALLOW_MANAGED_RULE], testCases: [{ name: 'deny unknown', request: { userId: 'nobody-y', applicationId: appId }, expectedDecision: 'DENY' }] })).text).data;
  const rs = await Promise.all(Array.from({ length: 10 }, (_, i) => call('PUT', `/policies/${c.id}`, admin, { name: `Edit ${i}`, applicationIds: [appId], rules: [{ ...ALLOW_MANAGED_RULE, ruleId: `r-${i}` }], testCases: [{ name: 'deny unknown', request: { userId: 'nobody-y', applicationId: appId }, expectedDecision: 'DENY' }] })));
  assert.ok(rs.every(r => r.status === 200));
  const final = ztnaRepository.getPolicyById(A, c.id)!;
  const i = Number(String(final.name).replace('Edit ', ''));
  assert.equal(final.rules[0].ruleId, `r-${i}`, 'name and rules come from the same edit (no torn write)');
  observations.concurrentPolicyEdits = { accepted: rs.length, optimisticConcurrencyControl: false, note: 'last writer wins; no If-Match / expected-version check' };
});

test('API4 resource limits: page size, analytics window and oversized filters are bounded', async () => {
  resetDecisionRateLimits();
  const t = signed({ alg: 'HS256', typ: 'JWT' }, claims());
  assert.equal((await call('GET', '/decisions/explorer?limit=101', t)).status, 400);
  assert.equal((await call('GET', '/decisions/explorer?limit=0', t)).status, 400);
  assert.equal((await call('GET', `/decisions/explorer?userId=${'x'.repeat(5000)}`, t)).status < 500, true);
  const from = new Date(Date.now() - 400 * 86400e3).toISOString();
  assert.equal((await call('GET', `/decisions/analytics?from=${from}`, t)).status, 400, 'window cap');
  assert.equal((await call('GET', '/decisions?limit=100000', t)).status, 200);
  assert.ok(JSON.parse((await call('GET', '/decisions?limit=100000', t)).text).data.length <= 500, 'list clamp');
});

test('Injection and identifier manipulation: SQL-ish filters and path tricks are rejected without leaks', async () => {
  resetDecisionRateLimits();
  const t = signed({ alg: 'HS256', typ: 'JWT' }, claims());
  for (const q of ["reasonCode=' OR 1=1--", 'decision=ALLOW%27%20OR%201%3D1', 'cursor=eyJhIjoiJyBPUiAxPTEifQ', 'policyId=%00', 'from=2026-01-01T00:00:00Z%27']) {
    const r = await call('GET', `/decisions/explorer?${q}`, t);
    assert.ok(r.status === 400 || r.status === 200, `${q}: ${r.status}`);
    assert.ok(!/SQLITE|syntax error|\.ts:\d+|\n\s+at /i.test(r.text), `${q} leaks internals`);
  }
  for (const id of ['..%2F..%2Fpolicies', '%2e%2e', 'x'.repeat(300), `${idA}%00`, `${idA}' OR '1'='1`]) {
    const r = await call('GET', `/decisions/${id}`, t);
    assert.ok([400, 404].includes(r.status), `${id.slice(0, 20)}: ${r.status}`);
    assert.ok(!/SQLITE|\.ts:\d+/i.test(r.text));
  }
});

test('Decision metadata leakage: /decisions/meta is identical across tenants (static registry only)', async () => {
  resetDecisionRateLimits();
  const a = await call('GET', '/decisions/meta', signed({ alg: 'HS256', typ: 'JWT' }, claims()));
  const b = await call('GET', '/decisions/meta', signed({ alg: 'HS256', typ: 'JWT' }, claims({ tenantId: B })));
  assert.equal(a.status, 200); assert.equal(a.text, b.text);
});

test('Report observations', () => { console.log('OBSERVATIONS_JSON ' + JSON.stringify(observations)); });
test('teardown', async () => { await new Promise<void>(r => server.close(() => r())); });
run('ztna-decision-adversarial');
