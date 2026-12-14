/**
 * Tenant boundary regression suite — API authentication gate and tenant authority.
 *
 * Cycle 1 (P0). Every assertion here failed against the pre-fix code:
 *
 *  - the global gate was OFF whenever NODE_ENV was not exactly "production",
 *    so `GET /api/v1/grc/evidence` answered an anonymous caller with another
 *    tenant's evidence;
 *  - `resolveTenantId()` in the dashboard, v1, framework and governance routers
 *    preferred a client-supplied `x-tenant-id`/`?tenantId=` over the token and
 *    fell back to a hard-coded tenant;
 *  - `POST /api/v1/context/organization` wrote a process-global active tenant
 *    from an unauthenticated, body-supplied value.
 *
 * The routers are mounted directly here, without server.ts, so the suite proves
 * the routers fail closed on their own rather than relying on the global gate.
 */
import express from 'express';
import http from 'http';

import { resolveApiAuthPolicy } from '../../server/lib/apiAuthPolicy';
import { dashboardRouter } from '../../server/dashboardRoutes';
import { frameworkFactoryRouter } from '../../server/frameworkFactoryRoutes';
import { governanceFoundationRouter } from '../../server/governanceFoundationRoutes';
import { apiV1Router } from '../../server/apiV1Routes';
import { signJwtToken } from '../../server/middleware/authMiddleware';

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
  console.log('\n--- SUITE 1: THE GATE IS SECURE BY DEFAULT ---');
  {
    const unset = resolveApiAuthPolicy({});
    assert(unset.enforce === true, 'No NODE_ENV and no opt-out -> gate ENFORCED', unset.reason);

    const devUnset = resolveApiAuthPolicy({ NODE_ENV: 'development' });
    assert(devUnset.enforce === true, 'NODE_ENV=development without an opt-out -> gate ENFORCED', devUnset.reason);

    const staging = resolveApiAuthPolicy({ NODE_ENV: 'staging' });
    assert(staging.enforce === true, 'NODE_ENV=staging -> gate ENFORCED (this was the leak path)', staging.reason);

    const devOptOut = resolveApiAuthPolicy({ NODE_ENV: 'development', SKANDA_ENFORCE_AUTH: '0' });
    assert(
      devOptOut.enforce === false && Boolean(devOptOut.warning),
      'An explicit local opt-out is honoured in development and warns',
      devOptOut.reason
    );

    const prodOptOut = resolveApiAuthPolicy({ NODE_ENV: 'production', SKANDA_ENFORCE_AUTH: '0' });
    assert(
      prodOptOut.enforce === true && Boolean(prodOptOut.warning),
      'Production ignores an opt-out and keeps the gate ENFORCED',
      prodOptOut.reason
    );
  }

  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use('/api/v1/dashboard', dashboardRouter);
  app.use('/api/v1/frameworks', frameworkFactoryRouter);
  app.use('/api/v1/governance-foundation', governanceFoundationRouter);
  app.use('/api/v1', apiV1Router);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const base = `http://127.0.0.1:${port}`;

  const tokenA = signJwtToken({ userId: 'user-a', email: 'a@tenant-a.test', tenantId: 'tenant_a', role: 'CISO' });
  const tokenB = signJwtToken({ userId: 'user-b', email: 'b@tenant-b.test', tenantId: 'tenant_b', role: 'CISO' });

  console.log('\n--- SUITE 2: DASHBOARD ROUTER IS FAIL-CLOSED ---');
  {
    const res = await fetch(`${base}/api/v1/dashboard/executive-metrics`);
    const body: any = await res.json();
    assert(
      res.status === 401 && body?.code === 'AUTH_TOKEN_MISSING',
      'Anonymous dashboard read -> 401 (previously 200 with tenant_skanda data)',
      `status=${res.status} code=${body?.code}`
    );
  }
  {
    const res = await fetch(`${base}/api/v1/dashboard/executive-metrics`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    const body: any = await res.json();
    assert(
      res.status === 200 && body?.tenantId === 'tenant_b',
      'Dashboard data is computed for the token tenant',
      `status=${res.status} tenantId=${body?.tenantId}`
    );
  }
  {
    const res = await fetch(`${base}/api/v1/dashboard/executive-metrics?tenantId=tenant_a`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    const body: any = await res.json();
    assert(
      res.status === 403 && body?.code === 'TENANT_SPOOFING_BLOCKED',
      'A query tenant that contradicts the token is refused (403)',
      `status=${res.status} code=${body?.code}`
    );
  }

  console.log('\n--- SUITE 3: FRAMEWORK AND GOVERNANCE ROUTERS ARE FAIL-CLOSED ---');
  {
    const res = await fetch(`${base}/api/v1/frameworks`);
    assert(res.status === 401, 'Anonymous framework catalogue read -> 401', `status=${res.status}`);
  }
  {
    const res = await fetch(`${base}/api/v1/governance-foundation/soa/baselines`);
    assert(res.status === 401, 'Anonymous SoA baseline read -> 401', `status=${res.status}`);
  }

  console.log('\n--- SUITE 4: NO PROCESS-GLOBAL ACTIVE TENANT ---');
  {
    const res = await fetch(`${base}/api/v1/health`);
    const body: any = await res.json();
    assert(
      res.status === 200 && body?.activeContext === null,
      'The public health probe discloses no tenant context',
      `status=${res.status} activeContext=${JSON.stringify(body?.activeContext)}`
    );
  }
  {
    const res = await fetch(`${base}/api/v1/context`);
    assert(res.status === 401, 'Anonymous context read -> 401', `status=${res.status}`);
  }
  {
    const res = await fetch(`${base}/api/v1/context`, { headers: { Authorization: `Bearer ${tokenB}` } });
    const body: any = await res.json();
    assert(
      res.status === 200 && body?.context?.activeTenantId === 'tenant_b',
      'Context reports the caller’s own tenant',
      `status=${res.status} tenant=${body?.context?.activeTenantId}`
    );
  }
  {
    const res = await fetch(`${base}/api/v1/context/organization`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ organizationId: 'org-acme-primary' }),
    });
    assert(res.status === 401, 'Anonymous context switch -> 401', `status=${res.status}`);
  }
  {
    // This deployment stores no organisations at all (state.organizations is
    // empty in data/grc_database.json), so an authenticated selection can only
    // resolve to "not found". The cross-tenant 403 branch is therefore not
    // exercised here; it is recorded as a coverage gap in the findings register.
    const res = await fetch(`${base}/api/v1/context/organization`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ organizationId: 'org-acme-primary', tenantId: 'tenant_skanda' }),
    });
    assert(
      res.status === 404,
      'An authenticated selection of an unknown organisation returns 404 and no tenant data',
      `status=${res.status}`
    );
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));

  console.log(`\nTOTAL TENANT-BOUNDARY ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  if (passed !== total) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
