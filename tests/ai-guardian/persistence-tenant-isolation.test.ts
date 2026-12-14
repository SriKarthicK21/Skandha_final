/**
 * Gate 3b-2 WS-4/WS-5 — tenant boundary on the shared guard and the persistence blob.
 *
 * The persistence routes live inline in server.ts, which cannot be imported without
 * starting the process (O-23). What ships in them is therefore tested as its parts:
 *   - the reserved-key guard (server/lib/persistenceKeyGuard.ts) that the save route calls;
 *   - the ONE mismatch guard (server/lib/tenantGuard.ts) that the AI routes and the
 *     legacy routers both mount, exercised over HTTP with real tokens.
 * The routes' own authentication is verified live on :3000 in the gate smoke test.
 */
import express from 'express';
import http from 'http';

import { authenticateTenant, signJwtToken } from '../../server/middleware/authMiddleware';
import { rejectTenantMismatch } from '../../server/lib/tenantGuard';
import { findForbiddenPersistenceKey } from '../../server/lib/persistenceKeyGuard';

let total = 0;
let passed = 0;

function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`\u2713 PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`\u2717 FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

async function run() {
  console.log('\n--- SUITE 1: RESERVED AI GUARDIAN KEYS CANNOT ENTER THE BLOB ---');

  {
    assert(
      findForbiddenPersistenceKey({ tenants: [], risks: [] }) === null,
      'An ordinary state payload is accepted'
    );
    assert(
      findForbiddenPersistenceKey({ aig_events: [] }) === 'aig_events',
      'A top-level aig_ key is detected'
    );
    assert(
      findForbiddenPersistenceKey({ state: { nested: { 'ai_guardian_policies': [] } } }) === 'ai_guardian_policies',
      'A nested ai_guardian_ key is detected'
    );
    assert(
      findForbiddenPersistenceKey({ 'AI-Guardian-Reveal': 1 }) === 'AI-Guardian-Reveal',
      'Detection is case-insensitive'
    );
    assert(
      findForbiddenPersistenceKey({ list: [{ aig_policy_rules: [] }] }) === 'aig_policy_rules',
      'Keys inside arrays are inspected'
    );
    assert(
      findForbiddenPersistenceKey({ data: 'aig_events looks like a key but is a value' }) === null,
      'Values are never mistaken for keys'
    );
    assert(
      findForbiddenPersistenceKey({
        a: { b: { c: { d: { e: { f: { g: { aig_deep: 1 } } } } } } },
      }) === null,
      'Above the depth limit the walk stops instead of scanning without bound'
    );
  }

  console.log('\n--- SUITE 2: THE SHARED MISMATCH GUARD ---');

  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.post(
    '/api/legacy-example',
    authenticateTenant,
    rejectTenantMismatch({ action: 'TENANT_MISMATCH_BLOCKED' }),
    (req, res) => {
      res.json({ success: true, tenantId: req.tenantContext?.tenantId });
    }
  );

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const base = `http://127.0.0.1:${port}`;

  const tokenB = signJwtToken({ userId: 'user-b', email: 'b@tenant-b.test', tenantId: 'tenant_b', role: 'CISO' });
  const auth = { Authorization: `Bearer ${tokenB}`, 'Content-Type': 'application/json' };

  {
    const res = await fetch(`${base}/api/legacy-example`, { method: 'POST', body: '{}' });
    assert(res.status === 401, 'Anonymous call -> 401', `status=${res.status}`);
  }

  {
    const res = await fetch(`${base}/api/legacy-example`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ tenantId: 'tenant_b', payload: 1 }),
    });
    const body = await res.json();
    assert(
      res.status === 200 && body.tenantId === 'tenant_b',
      'A body tenant that MATCHES the token is accepted',
      `status=${res.status}`
    );
  }

  {
    const res = await fetch(`${base}/api/legacy-example`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ tenantId: 'tenant_a', payload: 1 }),
    });
    const body = await res.json();
    assert(
      res.status === 403 && body.code === 'TENANT_MISMATCH_BLOCKED',
      'Tenant B token + tenant A in the body -> 403 TENANT_MISMATCH_BLOCKED',
      `status=${res.status} code=${body.code}`
    );
  }

  {
    const res = await fetch(`${base}/api/legacy-example?tenantId=tenant_a`, {
      method: 'POST',
      headers: auth,
      body: '{}',
    });
    assert(res.status === 403, 'Tenant B token + tenant A in the query -> 403', `status=${res.status}`);
  }

  {
    const res = await fetch(`${base}/api/legacy-example`, {
      method: 'POST',
      headers: { ...auth, 'x-tenant-id': 'tenant_a' },
      body: '{}',
    });
    const body = await res.json().catch(() => ({}));
    assert(
      res.status === 403,
      'Tenant B token + tenant A in the header -> 403',
      `status=${res.status} code=${body.code}`
    );
  }

  {
    const res = await fetch(`${base}/api/legacy-example`, {
      method: 'POST',
      headers: auth,
      body: '{}',
    });
    const body = await res.json();
    assert(
      res.status === 200 && body.tenantId === 'tenant_b',
      'Tenant B never receives tenant A context: it is answered with its own tenant',
      `tenantId=${body.tenantId}`
    );
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));

  console.log(`\nTOTAL PERSISTENCE / GUARD ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  if (passed !== total) process.exit(1);
  process.exit(0);
}

run().catch((err) => {
  console.error('SUITE ERROR:', err?.message || err);
  process.exit(1);
});
