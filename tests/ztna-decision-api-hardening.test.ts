// ============================================================================
// SKANDA ZTNA — P1 item 7 production hardening (SKANDA-ZTNA-P1-I7-PROD-001), WS-J.
// Declared semantics (directive §4 WS-J.1, WS-E.3):
//  - Another tenant's decision returns the same status, body and headers as a missing
//    decision on every :id route. Timing is MEASURED and reported, not asserted (it cannot
//    be guaranteed to be zero).
//  - Every item-7 route answers with X-Correlation-Id (valid inbound echoed, otherwise
//    generated), including refusals produced by the route.
//  - Reading decision evidence writes exactly one audit-ledger record with identifiers only;
//    a refused or missing read writes none. Evidence reads are rate limited.
// Disposable DB (tests/ztna/env.ts), SYNTHETIC data only.
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import http from 'http';
import crypto from 'crypto';
import express from 'express';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, mintToken } from './ztna/helpers.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaRouter } from '../server/ztnaRoutes.js';
import { resetDecisionRateLimits } from '../server/ztnaDecisionRoutes.js';
import { sqliteManager } from '../server/db/sqliteManager.js';

const app = express();
app.use(express.json());
app.use('/api/v1/ztna', ztnaRouter);
const server = http.createServer(app);
let base = '';
const nowS = () => Math.floor(Date.now() / 1000);
async function call(method: string, p: string, token?: string, body?: unknown, headers: Record<string, string> = {}) {
  const t0 = process.hrtime.bigint();
  const res = await fetch(`${base}/api/v1/ztna${p}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
  const text = await res.text();
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const h: Record<string, string> = {}; res.headers.forEach((v, k) => { h[k] = v; });
  return { status: res.status, text, headers: h, ms };
}
const VOLATILE = new Set(['date', 'x-correlation-id', 'keep-alive', 'connection']);
const stable = (h: Record<string, string>) => Object.fromEntries(Object.entries(h).filter(([k]) => !VOLATILE.has(k)).sort());
const ledgerCount = (action: string) => Number((sqliteManager.getDb() as any).prepare(`SELECT COUNT(*) AS c FROM platform_audit_ledger WHERE action = ?`).get(action)?.c ?? 0);
const ledgerRows = (action: string) => (sqliteManager.getDb() as any).prepare(`SELECT * FROM platform_audit_ledger WHERE action = ?`).all(action) as any[];

let A = '', B = '', idA = '';
const tok = (tenant: string, perms: string[], stepUp = false) =>
  mintToken({ tenantId: tenant, userId: `inv-${tenant.slice(-4)}`, email: `inv@x.invalid`, permissions: perms, ...(stepUp ? { amr: ['pwd', 'mfa'], authTime: nowS() } : {}) });

test('setup', async () => {
  await new Promise<void>(r => server.listen(0, '127.0.0.1', () => r()));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  A = newTenant('apiA'); enableZtna(A); B = newTenant('apiB'); enableZtna(B);
  for (const t of [A, B]) { addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1'); }
  const appA = addApp(A, 'A App'); publishPolicy(A, [appA.id]);
  idA = (await ztnaPolicyEngine.evaluateAccess({ tenantId: A, userId: 'u1', applicationId: appA.id, deviceId: 'd1', country: 'IN' } as any)).decisionId;
});

test("Cross-tenant: another tenant's decision is byte-identical (status, body, headers) to a missing one on every :id route", async () => {
  resetDecisionRateLimits();
  const missing = `dec-${crypto.randomUUID()}`;
  const analystB = tok(B, ['ztna.viewer', 'ztna.analyst']);
  const adminB = tok(B, ['ztna.viewer', 'ztna.analyst', 'ztna.policy_admin'], true);
  const routes: Array<[string, (id: string) => string, string]> = [
    ['GET', id => `/decisions/${id}`, analystB], ['GET', id => `/decisions/${id}/explanation`, analystB],
    ['GET', id => `/decisions/${id}/timeline`, analystB], ['GET', id => `/decisions/${id}/policy-trace`, analystB],
    ['GET', id => `/decisions/${id}/evidence`, analystB], ['GET', id => `/decisions/${id}/replays`, analystB],
    ['POST', id => `/decisions/${id}/replay`, adminB],
  ];
  for (const [m, p, t] of routes) {
    const other = await call(m, p(idA), t, {}, { 'idempotency-key': crypto.randomUUID() });
    const none = await call(m, p(missing), t, {}, { 'idempotency-key': crypto.randomUUID() });
    assert.equal(other.status, 404, `${m} ${p('<A>')}`);
    assert.equal(other.status, none.status, `${m} status`);
    assert.equal(other.text, none.text, `${m} ${p('<id>')} body`);
    assert.deepEqual(stable(other.headers), stable(none.headers), `${m} ${p('<id>')} headers`);
  }
});

test('Cross-tenant timing: measured (interleaved, 200 pairs), reported, not asserted', async () => {
  resetDecisionRateLimits();
  const analystB = tok(B, ['ztna.viewer', 'ztna.analyst']);
  const a: number[] = [], b: number[] = [];
  for (let i = 0; i < 20; i++) { await call('GET', `/decisions/${idA}`, analystB); await call('GET', `/decisions/dec-${crypto.randomUUID()}`, analystB); } // warm-up
  for (let i = 0; i < 200; i++) {
    const order = i % 2 === 0;
    const x = order ? await call('GET', `/decisions/${idA}`, analystB) : null;
    const y = await call('GET', `/decisions/dec-${crypto.randomUUID()}`, analystB);
    const x2 = order ? x! : await call('GET', `/decisions/${idA}`, analystB);
    a.push(x2.ms); b.push(y.ms);
  }
  const q = (arr: number[], p: number) => { const s = [...arr].sort((u, v) => u - v); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const out = { pairs: 200, otherTenant: { p50: +q(a, .5).toFixed(3), p95: +q(a, .95).toFixed(3) }, missing: { p50: +q(b, .5).toFixed(3), p95: +q(b, .95).toFixed(3) }, p50DeltaMs: +(q(a, .5) - q(b, .5)).toFixed(3) };
  console.log('TIMING_JSON ' + JSON.stringify(out));
});

test('Correlation id on every item-7 route, including route refusals; valid inbound echoed, invalid replaced', async () => {
  resetDecisionRateLimits();
  const analyst = tok(A, ['ztna.viewer', 'ztna.analyst']);
  const viewer = tok(A, ['ztna.viewer']);
  const paths: Array<[string, string, string]> = [
    ['GET', '/decisions/meta', viewer], ['GET', '/decisions/analytics', viewer], ['GET', '/decisions/explorer', analyst],
    ['POST', '/decisions/compare', analyst], ['GET', `/decisions/${idA}`, analyst], ['GET', `/decisions/${idA}/explanation`, analyst],
    ['GET', `/decisions/${idA}/timeline`, analyst], ['GET', `/decisions/${idA}/policy-trace`, analyst], ['GET', `/decisions/${idA}/evidence`, analyst],
    ['GET', `/decisions/${idA}/replays`, analyst], ['POST', `/decisions/${idA}/replay`, viewer /* refused 403 */],
  ];
  assert.equal(paths.length, 11, 'the 11 item-7 routes');
  for (const [m, p, t] of paths) {
    const r = await call(m, p, t);
    assert.match(r.headers['x-correlation-id'] || '', /^zdc-[0-9a-f-]{36}$/, `${m} ${p} (${r.status})`);
  }
  const echo = await call('GET', '/decisions/meta', viewer, undefined, { 'x-correlation-id': 'corr-test-12345678' });
  assert.equal(echo.headers['x-correlation-id'], 'corr-test-12345678');
  const bad = await call('GET', '/decisions/meta', viewer, undefined, { 'x-correlation-id': '<script>alert(1)</script>' });
  assert.match(bad.headers['x-correlation-id'], /^zdc-/);
});

test('Evidence read: exactly one audit record with identifiers only; refused and missing reads record nothing', async () => {
  resetDecisionRateLimits();
  const analyst = tok(A, ['ztna.viewer', 'ztna.analyst']);
  const before = ledgerCount('ZTNA_DECISION_EVIDENCE_READ');
  const r = await call('GET', `/decisions/${idA}/evidence`, analyst, undefined, { 'x-correlation-id': 'corr-evidence-0001' });
  assert.equal(r.status, 200);
  assert.equal(ledgerCount('ZTNA_DECISION_EVIDENCE_READ'), before + 1);
  const row = ledgerRows('ZTNA_DECISION_EVIDENCE_READ').pop();
  assert.equal(row.tenant_id ?? row.tenantId, A);
  assert.ok(JSON.stringify(row).includes(idA));
  assert.ok(JSON.stringify(row).includes('corr-evidence-0001'), 'correlation id carried into the ledger');
  const evidenceBody = JSON.parse(r.text).data;
  // Content-bearing evidence values (identifiers such as decisionId are expected in the ledger).
  const content: string[] = [evidenceBody.decisionDigest, evidenceBody.inputDigest, evidenceBody.explanationDigest, evidenceBody.redaction,
    ...(evidenceBody.items || []).flatMap((it: any) => [it.summary, it.source, it.digest])].filter((v: unknown) => typeof v === 'string' && (v as string).length > 8);
  assert.ok(content.length > 0, 'evidence has content to check');
  for (const v of content) assert.ok(!JSON.stringify(row).includes(v), 'no evidence content in the ledger');
  await call('GET', `/decisions/${idA}/evidence`, tok(A, ['ztna.viewer'])); // 403
  await call('GET', `/decisions/dec-${crypto.randomUUID()}/evidence`, analyst); // 404
  await call('GET', `/decisions/${idA}/evidence`, tok(B, ['ztna.viewer', 'ztna.analyst'])); // cross-tenant 404
  assert.equal(ledgerCount('ZTNA_DECISION_EVIDENCE_READ'), before + 1, 'no record for refused / missing / cross-tenant reads');
});

test('Evidence reads are rate limited (60 per minute per bucket)', async () => {
  resetDecisionRateLimits();
  const analyst = tok(A, ['ztna.viewer', 'ztna.analyst']);
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await call('GET', `/decisions/${idA}/evidence`, analyst)).status;
  assert.equal(last, 429);
});

test('teardown', async () => { await new Promise<void>(r => server.close(() => r())); });

run('ztna-decision-api-hardening');
