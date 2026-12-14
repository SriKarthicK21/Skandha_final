// ============================================================================
// SKANDA ZTNA — HTTP ROUTE SECURITY SUITE (P0 item 2)
// Exercises the real Express router end-to-end:
//  - 401 without a token on EVERY route (enumerated from the router stack)
//  - 403 without the required permission on EVERY route
//  - 403 ZTNA_FEATURE_DISABLED on every route except /flags when the module is off
//  - step-up MFA on every high-impact route (missing / stale / valid)
//  - cross-tenant denial on every :id route and list isolation
//  - tenantId / actor injection via body is ignored
//  - webhook signature, timestamp-window and replay over HTTP; self-approval blocked
// ============================================================================
import './ztna/env.js';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'http';
import crypto from 'crypto';
import { test, run } from './ztna/harness.js';
import { mintToken, enableZtna, addIdentity, addDevice, addApp, publishPolicy, addSession, ALLOW_MANAGED_RULE } from './ztna/helpers.js';
import { ztnaRouter } from '../server/ztnaRoutes.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { signWebhook } from '../server/services/ztna/ZtnaSecurityEventPipeline.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';

const ALL_PERMS = ['ztna.viewer', 'ztna.analyst', 'ztna.policy_admin', 'ztna.session_admin', 'ztna.approver', 'ztna.integration_admin'];

const ROUTE_PERMISSION: Record<string, string> = {
  'GET /overview': 'ztna.viewer', 'GET /applications': 'ztna.viewer', 'POST /applications': 'ztna.policy_admin',
  'GET /applications/:id/health': 'ztna.viewer', 'GET /connectors': 'ztna.viewer', 'POST /connectors/enroll': 'ztna.integration_admin',
  'GET /identities': 'ztna.viewer', 'POST /identities/sync': 'ztna.policy_admin', 'POST /identities/:id/lifecycle': 'ztna.session_admin',
  'GET /devices': 'ztna.viewer', 'POST /devices/telemetry': 'ztna.policy_admin', 'GET /policies': 'ztna.viewer',
  'GET /policies/:id/versions': 'ztna.viewer', 'POST /policies': 'ztna.policy_admin', 'POST /policies/:id/publish': 'ztna.policy_admin',
  'PUT /policies/:id': 'ztna.policy_admin', 'POST /policies/:id/transition': 'ztna.policy_admin', 'POST /policies/:id/rollback': 'ztna.policy_admin',
  'GET /policies/:id/lint': 'ztna.viewer', 'GET /policies/:id/diff': 'ztna.viewer', 'GET /policies/:id/transitions': 'ztna.viewer',
  'POST /policies/:id/test': 'ztna.analyst', 'POST /policies/:id/what-if': 'ztna.analyst',
  'POST /evaluate': 'ztna.analyst', 'POST /simulate': 'ztna.analyst', 'GET /decisions': 'ztna.viewer', 'GET /sessions': 'ztna.viewer',
  'POST /sessions/emergency-disconnect': 'ztna.session_admin', 'POST /sessions/:id/terminate': 'ztna.session_admin',
  'POST /sessions/:id/challenge-mfa': 'ztna.session_admin', 'GET /access-requests': 'ztna.viewer', 'POST /access-requests': 'ztna.viewer',
  'POST /access-requests/:id/approve-sponsor': 'ztna.approver', 'POST /access-requests/:id/approve-security': 'ztna.approver',
  'POST /access-requests/:id/reject': 'ztna.approver', 'POST /events/webhook': 'ztna.integration_admin', 'GET /events': 'ztna.viewer',
  'GET /providers/manifests': 'ztna.viewer', 'POST /providers/test': 'ztna.integration_admin', 'GET /enforcement/actions': 'ztna.viewer',
  'POST /enforcement/reconcile': 'ztna.session_admin', 'GET /drift-findings': 'ztna.viewer', 'GET /slo': 'ztna.viewer',
  'GET /compliance': 'ztna.viewer', 'POST /compliance/export-pack': 'ztna.integration_admin', 'GET /flags': 'ztna.viewer',
  'PUT /flags': 'ztna.integration_admin',
  // P1 item 7 — Access Decision Intelligence (interim mapping onto existing permissions; see ADR-010)
  'GET /decisions/meta': 'ztna.viewer', 'GET /decisions/explorer': 'ztna.analyst', 'GET /decisions/analytics': 'ztna.viewer',
  'POST /decisions/compare': 'ztna.analyst', 'GET /decisions/:id': 'ztna.analyst', 'GET /decisions/:id/explanation': 'ztna.analyst',
  'GET /decisions/:id/timeline': 'ztna.analyst', 'GET /decisions/:id/policy-trace': 'ztna.analyst', 'GET /decisions/:id/evidence': 'ztna.analyst',
  'GET /decisions/:id/replays': 'ztna.analyst', 'POST /decisions/:id/replay': 'ztna.policy_admin',
};
const STEP_UP_ROUTES = new Set([
  'POST /connectors/enroll', 'POST /identities/:id/lifecycle', 'POST /policies/:id/publish', 'POST /policies/:id/transition', 'POST /policies/:id/rollback', 'POST /sessions/emergency-disconnect',
  'POST /sessions/:id/terminate', 'POST /sessions/:id/challenge-mfa', 'POST /access-requests/:id/approve-sponsor',
  'POST /access-requests/:id/approve-security', 'PUT /flags', 'POST /decisions/:id/replay',
]);

function routerRoutes(): Array<{ method: string; path: string }> {
  const out: Array<{ method: string; path: string }> = [];
  for (const layer of (ztnaRouter as any).stack) {
    if (!layer.route) continue;
    for (const m of Object.keys(layer.route.methods)) out.push({ method: m.toUpperCase(), path: layer.route.path });
  }
  return out;
}

const app = express();
app.use(express.json());
app.use('/api/v1/ztna', ztnaRouter);
const server = http.createServer(app);
let base = '';

async function call(method: string, path: string, token?: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(`${base}/api/v1/ztna${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });
  let json: any = null;
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, body: json };
}

const now = () => Math.floor(Date.now() / 1000);
const TENANT_A = `http-a-${crypto.randomUUID()}`;
const TENANT_B = `http-b-${crypto.randomUUID()}`;
const TENANT_OFF = `http-off-${crypto.randomUUID()}`;
const tok = (tenantId: string, userId: string, perms: string[], stepUp = false, authTime?: number) =>
  mintToken({ tenantId, userId, email: `${userId}@x.test`, permissions: perms, ...(stepUp ? { amr: ['pwd', 'mfa'], authTime: authTime ?? now() } : {}) });

const fixtures: Record<string, string> = {};
function concretePath(p: string, id: string) { return p.replace(':id', id); }
function idFor(path: string): string {
  if (path.startsWith('/applications')) return fixtures.appId;
  if (path.startsWith('/identities')) return fixtures.userId;
  if (path.startsWith('/policies')) return fixtures.policyId;
  if (path.startsWith('/sessions')) return fixtures.sessionId;
  if (path.startsWith('/access-requests')) return fixtures.requestId;
  if (path.startsWith('/decisions')) return fixtures.decisionId;
  return 'none';
}

test('setup: start server and create tenant A fixtures (no seeded data)', async () => {
  await new Promise<void>(r => server.listen(0, '127.0.0.1', () => r()));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  enableZtna(TENANT_A); enableZtna(TENANT_B);
  addIdentity(TENANT_A, 'victim'); addDevice(TENANT_A, 'dv', 'victim');
  const a = addApp(TENANT_A); fixtures.appId = a.id; fixtures.userId = 'victim';
  fixtures.policyId = publishPolicy(TENANT_A, [a.id]).id;
  fixtures.sessionId = addSession(TENANT_A, { userId: 'victim', applicationId: a.id }).id;
  const req = await call('POST', '/access-requests', tok(TENANT_A, 'applicant', ['ztna.viewer']), { targetApplicationId: a.id, requestedDurationHours: 1, justification: 'Fixture access request' });
  assert.equal(req.status, 201, JSON.stringify(req.body));
  fixtures.requestId = req.body.data.id;
  fixtures.decisionId = (await ztnaPolicyEngine.evaluateAccess({ tenantId: TENANT_A, userId: 'victim', applicationId: a.id, deviceId: 'dv' })).decisionId;
});

test('Route inventory matches the permission matrix (no unreviewed routes)', () => {
  const routes = routerRoutes().map(r => `${r.method} ${r.path}`).sort();
  assert.deepEqual(routes, Object.keys(ROUTE_PERMISSION).sort());
});

test('401 without a bearer token on every route', async () => {
  for (const r of routerRoutes()) {
    const res = await call(r.method, concretePath(r.path, idFor(r.path)));
    assert.equal(res.status, 401, `${r.method} ${r.path}`);
  }
});

test('401 with a forged / wrong-secret token on every route', async () => {
  const forged = tok(TENANT_A, 'admin', ALL_PERMS).replace(/\.[^.]+$/, '.' + crypto.randomBytes(32).toString('base64url'));
  for (const r of routerRoutes()) {
    assert.equal((await call(r.method, concretePath(r.path, idFor(r.path)), forged)).status, 401, `${r.method} ${r.path}`);
  }
});

test('403 PERMISSION_DENIED on every route for a token holding every OTHER ztna permission', async () => {
  for (const r of routerRoutes()) {
    const key = `${r.method} ${r.path}`;
    const perms = ALL_PERMS.filter(p => p !== ROUTE_PERMISSION[key]);
    const res = await call(r.method, concretePath(r.path, idFor(r.path)), tok(TENANT_A, 'limited', perms, true));
    assert.equal(res.status, 403, key);
    assert.equal(res.body.code, 'PERMISSION_DENIED', key);
  }
});

test('403 ZTNA_FEATURE_DISABLED on every route except /flags when the module is disabled (default)', async () => {
  const t = tok(TENANT_OFF, 'admin', ALL_PERMS, true);
  for (const r of routerRoutes()) {
    const res = await call(r.method, concretePath(r.path, 'x'), t, r.path === '/flags' && r.method === 'PUT' ? { simulatorEnabled: false } : {});
    if (r.path === '/flags') assert.notEqual(res.body?.code, 'ZTNA_FEATURE_DISABLED');
    else assert.equal(res.body?.code, 'ZTNA_FEATURE_DISABLED', `${r.method} ${r.path}`);
  }
});

test('Step-up MFA: every high-impact route rejects missing amr, stale auth_time; accepts fresh strong auth', async () => {
  for (const key of STEP_UP_ROUTES) {
    const [method, path] = key.split(' ');
    const p = concretePath(path, idFor(path));
    const noAmr = await call(method, p, tok(TENANT_B, 'admin-b', ALL_PERMS));
    assert.equal(noAmr.body?.code, 'STEP_UP_REQUIRED', `${key} without amr`);
    const stale = await call(method, p, tok(TENANT_B, 'admin-b', ALL_PERMS, true, now() - 3600));
    assert.equal(stale.body?.code, 'STEP_UP_REQUIRED', `${key} stale auth_time`);
    const fresh = await call(method, p, tok(TENANT_B, 'admin-b', ALL_PERMS, true));
    assert.notEqual(fresh.body?.code, 'STEP_UP_REQUIRED', `${key} fresh`);
  }
});

test('Cross-tenant: every :id route with tenant A IDs under a tenant B admin token returns 404 and changes nothing', async () => {
  const t = tok(TENANT_B, 'admin-b', ALL_PERMS, true);
  const bodies: Record<string, unknown> = {
    'POST /identities/:id/lifecycle': { action: 'SUSPEND' }, 'POST /sessions/:id/terminate': { reason: 'cross tenant attempt' },
    'POST /access-requests/:id/reject': { reason: 'cross tenant attempt' },
  };
  for (const r of routerRoutes().filter(x => x.path.includes(':id'))) {
    const key = `${r.method} ${r.path}`;
    const res = await call(r.method, concretePath(r.path, idFor(r.path)), t, bodies[key] || {});
    assert.equal(res.status, 404, `${key} → ${res.status} ${JSON.stringify(res.body)}`);
  }
  assert.equal(ztnaRepository.getSessionById(TENANT_A, fixtures.sessionId)!.state, 'ACTIVE');
  assert.equal(ztnaRepository.getIdentityLinkByUserId(TENANT_A, 'victim')!.accountStatus, 'ACTIVE');
  assert.equal(ztnaRepository.getAccessRequestById(TENANT_A, fixtures.requestId)!.status, 'PENDING_SPONSOR_APPROVAL');
});

test('Cross-tenant: tenant B list endpoints never return tenant A records', async () => {
  const t = tok(TENANT_B, 'viewer-b', ['ztna.viewer']);
  for (const p of ['/applications', '/identities', '/devices', '/policies', '/sessions', '/access-requests', '/decisions', '/events', '/enforcement/actions', '/drift-findings']) {
    const res = await call('GET', p, t);
    assert.equal(res.status, 200, p);
    const text = JSON.stringify(res.body.data);
    for (const id of Object.values(fixtures)) assert.ok(!text.includes(id), `${p} leaked ${id}`);
  }
});

test('Cross-tenant/ZTNA-006: tenantId in request body is ignored by /evaluate and /simulate', async () => {
  const t = tok(TENANT_B, 'analyst-b', ['ztna.analyst']);
  const res = await call('POST', '/evaluate', t, { tenantId: TENANT_A, userId: 'victim', applicationId: fixtures.appId, deviceId: 'dv' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.tenantId, TENANT_B);
  assert.equal(res.body.data.decision, 'DENY');
  assert.equal(ztnaRepository.getDecisions(TENANT_A).some(d => d.decisionId === res.body.data.decisionId), false);
});

test('ZTNA-012: token without email/sub cannot perform actor-attributed writes (401)', async () => {
  const t = mintToken({ tenantId: TENANT_A, userId: '', email: '', permissions: ALL_PERMS });
  const res = await call('POST', '/policies', t, { name: 'x', applicationIds: ['*'], rules: [] });
  assert.equal(res.status, 401);
});

test('ZTNA-009 over HTTP: applicant identity comes from the token; self-approval is blocked', async () => {
  const applicant = tok(TENANT_A, 'applicant', ALL_PERMS, true);
  const create = await call('POST', '/access-requests', applicant, { targetApplicationId: fixtures.appId, requestedDurationHours: 2, justification: 'Self approval attempt', applicantEmail: 'someone-else@x.test', applicantUserId: 'someone-else', status: 'APPROVED' });
  assert.equal(create.status, 201);
  assert.equal(create.body.data.applicantUserId, 'applicant');
  assert.equal(create.body.data.status, 'PENDING_SPONSOR_APPROVAL');
  const self = await call('POST', `/access-requests/${create.body.data.id}/approve-sponsor`, applicant);
  assert.equal(self.status, 403); assert.equal(self.body.code, 'SOD_VIOLATION');
  const skip = await call('POST', `/access-requests/${create.body.data.id}/approve-security`, tok(TENANT_A, 'sec', ALL_PERMS, true));
  assert.equal(skip.status, 409);
});

test('Policy lifecycle over HTTP: author cannot self-approve (403 SOD); another admin promotes to ENFORCE (200)', async () => {
  const author = tok(TENANT_A, 'author', ALL_PERMS, true);
  const reviewer = tok(TENANT_A, 'reviewer', ALL_PERMS, true);
  const draft = await call('POST', '/policies', author, {
    name: 'HTTP policy', applicationIds: [fixtures.appId], rules: [ALLOW_MANAGED_RULE],
    testCases: [{ name: 'unknown denied', request: { userId: 'nobody', applicationId: fixtures.appId }, expectedDecision: 'DENY' }],
  });
  assert.equal(draft.status, 201, JSON.stringify(draft.body));
  const id = draft.body.data.id;
  const early = await call('POST', `/policies/${id}/publish`, reviewer);
  assert.equal(early.status, 409, JSON.stringify(early.body));
  const sim = await call('POST', `/policies/${id}/transition`, author, { targetStatus: 'SIMULATE', reason: 'ready for simulation' });
  assert.equal(sim.status, 200, JSON.stringify(sim.body));
  const noReason = await call('POST', `/policies/${id}/transition`, reviewer, { targetStatus: 'MONITOR' });
  assert.equal(noReason.status, 400);
  const self = await call('POST', `/policies/${id}/transition`, author, { targetStatus: 'MONITOR', reason: 'self approval' });
  assert.equal(self.status, 403); assert.equal(self.body.code, 'SOD_VIOLATION');
  const mon = await call('POST', `/policies/${id}/transition`, reviewer, { targetStatus: 'MONITOR', reason: 'independent approval' });
  assert.equal(mon.status, 200, JSON.stringify(mon.body));
  const selfPub = await call('POST', `/policies/${id}/publish`, author);
  assert.equal(selfPub.status, 403); assert.equal(selfPub.body.code, 'SOD_VIOLATION');
  const ok = await call('POST', `/policies/${id}/publish`, reviewer, { reason: 'shadow results reviewed' });
  assert.equal(ok.status, 200); assert.equal(ok.body.data.status, 'ENFORCE'); assert.equal(ok.body.data.enforcedVersion, 1);
  const hist = await call('GET', `/policies/${id}/transitions`, author);
  assert.deepEqual(hist.body.data.map((x: any) => x.toStatus), ['ENFORCE', 'MONITOR', 'SIMULATE']); // newest first
});

test('Webhook over HTTP: bad signature 401, stale timestamp 401, missing key 400, replay deduplicated, valid 202', async () => {
  const t = tok(TENANT_A, 'svc', ['ztna.integration_admin']);
  const payload = { eventType: 'IDENTITY_RISK_ELEVATED', userId: 'victim', severity: 'HIGH' };
  const body = JSON.stringify(payload);
  const ts = String(now());
  const key = crypto.randomUUID();
  const sig = signWebhook(process.env.ZTNA_WEBHOOK_SECRET!, ts, key, body);
  const h = (o: Record<string, string>) => ({ 'x-ztna-timestamp': ts, 'idempotency-key': key, 'x-ztna-signature': sig, ...o });
  assert.equal((await call('POST', '/events/webhook', t, payload, h({ 'x-ztna-signature': 'a'.repeat(64) }))).status, 401);
  assert.equal((await call('POST', '/events/webhook', t, payload, h({ 'x-ztna-timestamp': String(now() - 1000) }))).status, 401);
  const noKey = await call('POST', '/events/webhook', t, payload, { 'x-ztna-timestamp': ts, 'x-ztna-signature': sig });
  assert.equal(noKey.status, 400);
  const ok = await call('POST', '/events/webhook', t, payload, h({}));
  assert.equal(ok.status, 202, JSON.stringify(ok.body));
  const replay = await call('POST', '/events/webhook', t, payload, h({}));
  assert.equal(replay.status, 200); assert.equal(replay.body.data.duplicate, true);
  const viewer = await call('POST', '/events/webhook', tok(TENANT_A, 'v', ['ztna.viewer']), payload, h({}));
  assert.equal(viewer.status, 403);
});

test('Errors never leak internals (no SQL / stack in responses)', async () => {
  const res = await call('POST', '/policies', tok(TENANT_A, 'author2', ALL_PERMS), { name: 'x' });
  assert.equal(res.status, 400);
  assert.ok(!/SELECT|INSERT|at .*\.ts:/i.test(JSON.stringify(res.body)));
});

test('teardown', async () => { await new Promise<void>(r => server.close(() => r())); });

run('ZTNA HTTP Route Security');
