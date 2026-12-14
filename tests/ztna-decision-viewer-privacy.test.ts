// ============================================================================
// SKANDA ZTNA — P1 item 7 production hardening (SKANDA-ZTNA-P1-I7-PROD-001)
// WS-E viewer narrowing (G05) and WS-D/J fail-closed checks for every decision route.
//
// Declared semantics (directive §4 WS-E.3, owner-confirmed "as stated"):
//  - A principal holding only ztna.viewer cannot retrieve e-mail addresses (or the
//    identity e-mail, source IP or input snapshot) through any endpoint, query parameter,
//    sort or filter, error message or explanation text.
//  - Unknown or malformed roles, and principals with an empty permission claim, fail
//    closed on every decision route (directive §7.2).
//  - Narrowing only: no route grants anything new; analyst/admin access is unchanged.
// Disposable DB (tests/ztna/env.ts), SYNTHETIC data only. Canary values below are fake.
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import http from 'http';
import express from 'express';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, mintToken, ADMIN } from './ztna/helpers.js';
import { ztnaIdentityService } from '../server/services/ztna/ZtnaIdentityService.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaRouter } from '../server/ztnaRoutes.js';
import { resetDecisionRateLimits } from '../server/ztnaDecisionRoutes.js';
import { ztnaDecisionExplanationService } from '../server/services/ztna/decision/ZtnaDecisionExplanationService.js';

// Synthetic canaries. The subject id is deliberately e-mail shaped: ZTNA user ids are free text.
const CANARY_SUBJECT = 'canary.subject@corp-canary.example';
const CANARY_PLAIN = 'u-canary-plain';
const CANARY_IP = '203.0.113.77'; // RFC 5737 documentation range
const FORBIDDEN = ['@', 'corp-canary.example', 'tenant.test', CANARY_IP];

const app = express();
app.use(express.json());
app.use('/api/v1/ztna', ztnaRouter);
const server = http.createServer(app);
let base = '';
const now = () => Math.floor(Date.now() / 1000);

async function call(method: string, p: string, token?: string, body?: unknown) {
  const res = await fetch(`${base}/api/v1/ztna${p}`, {
    method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });
  return { status: res.status, text: await res.text() };
}
function assertNoPersonalData(label: string, text: string) {
  for (const f of FORBIDDEN) assert.ok(!text.includes(f), `${label}: response contains forbidden value '${f === '@' ? '@ (e-mail marker)' : f}'`);
}

let T = '';
let decisionIds: string[] = [];
const viewer = () => mintToken({ tenantId: T, userId: 'v-1', email: 'viewer@x.invalid', permissions: ['ztna.viewer'] });
const analyst = () => mintToken({ tenantId: T, userId: 'a-1', email: 'analyst@x.invalid', permissions: ['ztna.viewer', 'ztna.analyst'] });

test('setup: HTTP server and synthetic decisions with e-mail-shaped subject and canary IP', async () => {
  await new Promise<void>(r => server.listen(0, '127.0.0.1', () => r()));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  T = newTenant('viewerpriv'); enableZtna(T);
  ztnaIdentityService.syncUserFromIdp(T, { userId: CANARY_SUBJECT, email: CANARY_SUBJECT, idpProvider: 'ENTRA_ID', externalSubjectId: 'ext-canary', mfaEnrolled: true, groups: ['grp-eng'], assignedRoles: [] } as any, ADMIN, 'MANUAL_API');
  addIdentity(T, CANARY_PLAIN);
  addDevice(T, 'dev-c1', CANARY_SUBJECT); addDevice(T, 'dev-c2', CANARY_PLAIN);
  const a = addApp(T, 'Canary App');
  publishPolicy(T, [a.id]);
  for (const [userId, deviceId] of [[CANARY_SUBJECT, 'dev-c1'], [CANARY_PLAIN, 'dev-c2'], ['unknown-subject@corp-canary.example', undefined]] as const) {
    const d = await ztnaPolicyEngine.evaluateAccess({ tenantId: T, userId, applicationId: a.id, deviceId, sourceIp: CANARY_IP, country: 'IN' } as any);
    decisionIds.push(d.decisionId);
  }
  ztnaDecisionExplanationService.sweep(T, 50);
  // Precondition: the canaries really are in the stored records (otherwise the test proves nothing).
  const adminView = await call('GET', '/decisions', mintToken({ tenantId: T, userId: 'adm', email: 'adm@x.invalid', permissions: ['ztna.viewer'] }));
  assert.equal(adminView.status, 200);
});

test('Precondition: stored decision records contain the canaries (identity e-mail and source IP)', async () => {
  const { ztnaRepository } = await import('../server/repositories/ZtnaRepository.js');
  const raw = JSON.stringify(ztnaRepository.getDecisions(T, 50));
  assert.ok(raw.includes('corp-canary.example'), 'records carry the e-mail-shaped subject');
  assert.ok(raw.includes(CANARY_IP), 'records carry the source IP');
});

test('Viewer: GET /decisions returns only the allowlisted summary fields, with no personal data', async () => {
  resetDecisionRateLimits();
  const r = await call('GET', '/decisions', viewer());
  assert.equal(r.status, 200);
  assertNoPersonalData('GET /decisions', r.text);
  const items = JSON.parse(r.text).data as any[];
  assert.equal(items.length, 3, 'tenant-scoped list still returns every decision (narrowing, not hiding)');
  const allowed = new Set(['decisionId', 'decision', 'evaluatedAt', 'evaluationLatencyMs', 'reasons', 'subjectUserId', 'applicationId', 'isSimulation']);
  for (const it of items) for (const k of Object.keys(it)) assert.ok(allowed.has(k), `unexpected field '${k}' in viewer decision summary`);
  for (const it of items) { assert.ok(typeof it.subjectUserId === 'string' && it.subjectUserId.length > 0); assert.ok(Array.isArray(it.reasons)); }
});

test('Viewer: every query variant (limit, sort, filter, unknown keys) on viewer routes leaks nothing', async () => {
  resetDecisionRateLimits();
  const variants = [
    '/decisions?limit=500', '/decisions?limit=abc', '/decisions?limit=-1', `/decisions?userId=${encodeURIComponent(CANARY_SUBJECT)}`,
    '/decisions?sort=email', `/decisions?filter=${encodeURIComponent('email:' + CANARY_SUBJECT)}`, '/decisions?fields=evaluatedContext',
    '/decisions/meta', '/decisions/analytics', '/decisions/analytics?from=not-a-date', '/decisions/analytics?groupBy=subject',
    `/decisions/analytics?${encodeURIComponent(CANARY_SUBJECT)}=1`, `/decisions/analytics?from=${encodeURIComponent(CANARY_SUBJECT)}`,
  ];
  for (const v of variants) {
    const r = await call('GET', v, viewer());
    assert.ok(r.status < 500, `${v}: ${r.status}`);
    assertNoPersonalData(`GET ${v}`, r.text);
  }
});

test('Viewer: analyst/admin decision routes refuse (403) and the refusal leaks nothing', async () => {
  resetDecisionRateLimits();
  const id = decisionIds[0];
  const routes: Array<[string, string, unknown?]> = [
    ['GET', `/decisions/explorer?userId=${encodeURIComponent(CANARY_SUBJECT)}`], ['POST', '/decisions/compare', { decisionIds: [id] }],
    ['GET', `/decisions/${id}`], ['GET', `/decisions/${id}/explanation`], ['GET', `/decisions/${id}/timeline`],
    ['GET', `/decisions/${id}/policy-trace`], ['GET', `/decisions/${id}/evidence`], ['GET', `/decisions/${id}/replays`],
    ['POST', `/decisions/${id}/replay`, {}],
  ];
  for (const [m, p, b] of routes) {
    const r = await call(m, p, viewer(), b);
    assert.equal(r.status, 403, `${m} ${p}`);
    assertNoPersonalData(`${m} ${p}`, r.text);
  }
});

test('Unknown, malformed and empty-permission principals fail closed on all 12 decision routes', async () => {
  resetDecisionRateLimits();
  const id = decisionIds[0];
  const routes: Array<[string, string, unknown?]> = [
    ['GET', '/decisions'], ['GET', '/decisions/meta'], ['GET', '/decisions/analytics'], ['GET', '/decisions/explorer'],
    ['POST', '/decisions/compare', {}], ['GET', `/decisions/${id}`], ['GET', `/decisions/${id}/explanation`], ['GET', `/decisions/${id}/timeline`],
    ['GET', `/decisions/${id}/policy-trace`], ['GET', `/decisions/${id}/evidence`], ['GET', `/decisions/${id}/replays`], ['POST', `/decisions/${id}/replay`, {}],
  ];
  // mintToken always sets a permissions claim; build claim-less tokens to exercise the role-default path.
  const crypto = await import('crypto');
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const roleOnly = (role: string) => {
    const n = now();
    const p = { iss: process.env.JWT_ISSUER || 'skanda-grc-auth', aud: process.env.JWT_AUDIENCE || 'skanda-grc-api', sub: 'x-1', email: 'x@x.invalid', tenantId: T, orgId: 'org', role, iat: n, nbf: n - 5, exp: n + 600 };
    const i = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(p)}`;
    return `${i}.${crypto.createHmac('sha256', process.env.JWT_SECRET as string).update(i).digest('base64url')}`;
  };
  const principals: Array<[string, string]> = [
    ['unknown role, no claim', roleOnly('NOT_A_ROLE')], ['empty role, no claim', roleOnly('')],
    ['padded admin role, no claim', roleOnly(' SUPER_ADMIN')], ['control-char role, no claim', roleOnly('SUPER_ADMIN\u0000')],
    ['empty permission claim', mintToken({ tenantId: T, userId: 'e-1', email: 'e@x.invalid', permissions: [] })],
    ['look-alike permission', mintToken({ tenantId: T, userId: 'l-1', email: 'l@x.invalid', permissions: ['ztna.viewer ', 'ZTNA.VIEWER', 'ztna.*'] })],
  ];
  for (const [label, tk] of principals) {
    for (const [m, p, b] of routes) {
      const r = await call(m, p, tk, b);
      assert.ok(r.status === 401 || r.status === 403, `${label}: ${m} ${p} returned ${r.status}`);
      assertNoPersonalData(`${label} ${m} ${p}`, r.text);
    }
  }
});

test('Narrowing only: an analyst still reads the full decision detail (unchanged access)', async () => {
  resetDecisionRateLimits();
  const r = await call('GET', `/decisions/${decisionIds[0]}`, analyst());
  assert.equal(r.status, 200);
  assert.equal(JSON.parse(r.text).data.decisionId, decisionIds[0]);
});

test('teardown', async () => { await new Promise<void>(r => server.close(() => r())); });

run('ztna-decision-viewer-privacy');
