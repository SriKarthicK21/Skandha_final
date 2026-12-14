/**
 * Tenant boundary regression suite — tenant records (CM-P0-05, CM-P0-06).
 *
 * Before the fix, any authenticated user could:
 *  - list every tenant with full records and readiness (GET /api/v1/tenants);
 *  - read any tenant by id (GET /api/v1/tenants/:id);
 *  - overwrite any tenant with arbitrary fields (PUT /api/v1/tenants/:id).
 *
 * The suite runs against a synthetic two-tenant data file in a temporary
 * working directory. Repository data is never read or written.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';

let total = 0;
let passed = 0;
function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`✓ PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`✗ FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

const SYNTHETIC = {
  state: {
    tenants: [
      { id: 'tenant_A', name: 'Tenant A', controls: [{ controlCode: 'A.5.1', applicable: true, implementationStatus: 'Implemented' }], soaBaselineLocked: false, note: 'A-ONLY' },
      { id: 'tenant_B', name: 'Tenant B', controls: [{ controlCode: 'A.5.15', applicable: true, implementationStatus: 'Audited' }], soaBaselineLocked: true, note: 'B-CONFIDENTIAL' },
    ],
    organizations: [], evidence: [], findings: [], risks: [], auditTrail: [],
  },
};

async function run() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skanda-tenant-records-'));
  fs.mkdirSync(path.join(tmp, 'data'));
  const dbFile = path.join(tmp, 'data', 'grc_database.json');
  fs.writeFileSync(dbFile, JSON.stringify(SYNTHETIC));
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'tenant-records-test-secret-0123456789abcdef';
  process.chdir(tmp);

  const express = (await import('express')).default;
  const { apiV1Router } = await import('../../server/apiV1Routes');
  const { signJwtToken } = await import('../../server/middleware/authMiddleware');
  const { readAuditLog } = await import('../../server/rbac/authorizationService');

  const app = express();
  app.use(express.json());
  app.use('/api/v1', apiV1Router);
  const server = http.createServer(app);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const port = (server.address() as any).port;

  const tok = (tenantId: string, role: string) =>
    signJwtToken({ userId: `u-${tenantId}-${role}`, email: `${role}@${tenantId}.test`, tenantId, orgId: `org_${tenantId}`, role });
  const viewerA = tok('tenant_A', 'EXECUTIVE_VIEWER');
  const adminA = tok('tenant_A', 'GRC_ADMINISTRATOR');
  const platform = tok('platform', 'PLATFORM_ADMIN');

  const call = async (method: string, p: string, token: string, body?: unknown) => {
    const r = await fetch(`http://127.0.0.1:${port}${p}`, {
      method,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await r.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch { /* keep text */ }
    return { status: r.status, json, text };
  };
  const fileState = () => JSON.parse(fs.readFileSync(dbFile, 'utf8')).state.tenants;

  console.log('--- SUITE 1: READ ISOLATION ---');
  let r = await call('GET', '/api/v1/tenants', viewerA);
  assert(r.status === 200 && r.json.count === 1 && r.json.tenants[0].id === 'tenant_A',
    'Tenant user listing tenants sees only their own tenant', `count=${r.json?.count} scope=${r.json?.scope}`);
  assert(!r.text.includes('B-CONFIDENTIAL'), 'Tenant list response contains no field of another tenant');

  r = await call('GET', '/api/v1/tenants/tenant_B', viewerA);
  assert(r.status === 404 && !r.text.includes('B-CONFIDENTIAL'),
    'Reading another tenant by id answers 404 without leaking data', `status=${r.status}`);

  r = await call('GET', '/api/v1/tenants/tenant_A', viewerA);
  assert(r.status === 200 && r.json.tenant.id === 'tenant_A', 'Reading own tenant by id still works');

  r = await call('GET', '/api/v1/tenants', platform);
  assert(r.status === 200 && r.json.count === 2 && r.json.scope === 'platform', 'Platform administrator still lists all tenants');

  console.log('\n--- SUITE 2: WRITE ISOLATION ---');
  r = await call('PUT', '/api/v1/tenants/tenant_B', adminA, { name: 'PWNED' });
  assert(r.status === 404 && fileState()[1].name === 'Tenant B',
    'Tenant administrator cannot update another tenant (404, file unchanged)', `status=${r.status}`);

  r = await call('PUT', '/api/v1/tenants/tenant_A', viewerA, { name: 'Viewer edit' });
  assert(r.status === 403 && fileState()[0].name === 'Tenant A',
    'Viewer without tenant-settings permission cannot update own tenant', `status=${r.status} code=${r.json?.code}`);

  r = await call('PUT', '/api/v1/tenants/tenant_A', adminA, { name: 'Tenant A Ltd', soaBaselineLocked: true, controls: [], isDemo: true });
  assert(r.status === 400 && JSON.stringify(r.json.rejectedFields.sort()) === JSON.stringify(['controls', 'isDemo', 'soaBaselineLocked']),
    'Mass assignment of protected fields is rejected and listed', `rejected=${JSON.stringify(r.json?.rejectedFields)}`);
  assert(fileState()[0].name === 'Tenant A' && fileState()[0].controls.length === 1,
    'A rejected update writes nothing');

  r = await call('PUT', '/api/v1/tenants/tenant_A', adminA, { name: 42 });
  assert(r.status === 400 && r.json.invalidFields.includes('name'), 'Wrong field type is rejected');

  r = await call('PUT', '/api/v1/tenants/tenant_A', adminA, { name: 'Tenant A Ltd', selectedFrameworks: ['ISO/IEC 27001:2022'] });
  assert(r.status === 200 && fileState()[0].name === 'Tenant A Ltd' && fileState()[0].controls.length === 1,
    'Tenant administrator can update allow-listed fields on own tenant');

  r = await call('PUT', '/api/v1/tenants/tenant_B', platform, { isDemo: true });
  assert(r.status === 200 && fileState()[1].isDemo === true, 'Platform administrator can set platform-only fields');

  console.log('\n--- SUITE 3: SECURITY EVENTS ---');
  await new Promise((res) => setTimeout(res, 700));
  const events = readAuditLog(500).filter((e: any) => e.action === 'tenancy.cross_tenant_access' && e.result === 'DENY');
  assert(events.length === 2 && events.every((e: any) => e.actor.tenantId === 'tenant_A' && e.target?.resourceId === 'tenant_B'),
    'Each cross-tenant attempt is recorded as a security event', `events=${events.length}`);
  const trail = JSON.parse(fs.readFileSync(dbFile, 'utf8')).state.auditTrail;
  assert(trail.some((e: any) => e.actor === 'GRC_ADMINISTRATOR@tenant_A.test' && e.tenantId === 'tenant_A'),
    'Audit trail records the authenticated actor, not a default');

  await new Promise<void>((resolve) => server.close(() => resolve()));
  console.log(`\nTOTAL TENANT-RECORD ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  process.exit(passed === total ? 0 : 1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
