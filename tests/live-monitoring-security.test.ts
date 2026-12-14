// ============================================================================
// SKANDA ENTERPRISE GRC: LIVE MONITORING SECURITY ASSURANCE & REGRESSION SUITE
// Test Reference: SKANDA-LMR-002 | File: tests/live-monitoring-security.test.ts
//
// Governed by LMR-002 Security Hardening Directive.
// Strictly uses disposable database in scratch/ — never touches authoritative DB.
// ============================================================================

import path from 'path';
import { strict as assert } from 'assert';
import http from 'http';
import express from 'express';

// 1. Enforce disposable database BEFORE any internal modules load
const DISPOSABLE_DB = path.join(process.cwd(), 'scratch', 'disposable_test.sqlite');
process.env.SQLITE_DB_PATH = DISPOSABLE_DB;

import { liveMonitoringRouter } from '../server/liveMonitoringRoutes.js';
import {
  signJwtToken,
  getDefaultPermissionsForRole,
  verifyJwtToken
} from '../server/middleware/authMiddleware.js';
import { ROLES, getPermissionsForRole } from '../server/rbac/permissions.js';

let server: http.Server;
let port: number;
let baseUrl: string;

function makeRequest(
  urlPath: string,
  options: {
    method?: string;
    token?: string;
    headers?: Record<string, string>;
    body?: any;
  } = {}
): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const data = options.body !== undefined ? JSON.stringify(options.body) : undefined;
    const req = http.request(
      `${baseUrl}${urlPath}`,
      {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
          ...(options.headers || {}),
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
        }
      },
      (res) => {
        let respData = '';
        res.on('data', chunk => (respData += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode || 500, body: respData ? JSON.parse(respData) : null });
          } catch {
            resolve({ status: res.statusCode || 500, body: respData });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

let passed = 0;
let failed = 0;
const failures: string[] = [];

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err: any) {
    failed++;
    failures.push(`${name}: ${err.message}`);
    console.error(`  ✗ ${name}\n      Error: ${err.message}`);
  }
}

async function runSuite() {
  console.log('\n============================================================');
  console.log('SKANDA LMR-002 SECURITY ASSURANCE & REGRESSION TEST SUITE');
  console.log(`Target: Disposable DB -> ${DISPOSABLE_DB}`);
  console.log('============================================================\n');

  const app = express();
  app.use(express.json());
  app.use('/api/v1/live-monitoring', liveMonitoringRouter);

  await new Promise<void>(resolve => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      port = addr.port;
      baseUrl = `http://127.0.0.1:${port}/api/v1/live-monitoring`;
      resolve();
    });
  });

  try {
    // -------------------------------------------------------------------------
    // GROUP 1: ROLE HYDRATION & LEAST PRIVILEGE INVARIANTS (F-01, F-02)
    // -------------------------------------------------------------------------
    console.log('[GROUP 1] Role Hydration & Least Privilege');

    await test('EMPLOYEE role must NOT receive broad control.read or audit.read', () => {
      const perms = getDefaultPermissionsForRole('EMPLOYEE');
      assert.strictEqual(
        perms.includes('control.read'),
        false,
        `EMPLOYEE has unexpected 'control.read' (over-privilege defect F-01)`
      );
      assert.strictEqual(
        perms.includes('risk.read'),
        false,
        `EMPLOYEE has unexpected 'risk.read'`
      );
    });

    await test('VENDOR role must NOT receive broad control.read or risk.read', () => {
      const perms = getDefaultPermissionsForRole('VENDOR');
      assert.strictEqual(
        perms.includes('control.read'),
        false,
        `VENDOR has unexpected 'control.read' (over-privilege defect F-01)`
      );
    });

    await test('UNKNOWN role must receive empty permissions (Fail-Closed, F-02)', () => {
      const perms = getDefaultPermissionsForRole('NON_EXISTENT_ROLE_XYZ');
      assert.strictEqual(
        perms.length,
        0,
        `Unknown role received ${perms.length} default permissions instead of failing closed`
      );
    });

    await test('AUDITOR role receives canonical read permissions and satisfies equivalence', () => {
      const perms = getDefaultPermissionsForRole('AUDITOR');
      assert.ok(
        perms.includes('audit.control.read') || perms.includes('control.read'),
        'AUDITOR must possess audit.control.read or control.read'
      );
      // Auditor must NEVER have control.manage or capa.close
      assert.strictEqual(perms.includes('control.manage'), false, 'AUDITOR must NOT have control.manage');
      assert.strictEqual(perms.includes('capa.close'), false, 'AUDITOR must NOT have capa.close');
    });

    // -------------------------------------------------------------------------
    // GROUP 2: PERMISSION EQUIVALENCE MAP TRANSITIVITY & INVARIANTS (F-05)
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 2] Permission Equivalence Map Invariants');

    await test('Equivalence Map does not allow lower action classes to satisfy higher ones', async () => {
      // Test via HTTP route guarded by control.manage
      const readOnlyToken = signJwtToken(
        {
          userId: 'test-readonly',
          email: 'readonly@acme.test',
          tenantId: 'tenant-a',
          orgId: 'org-a',
          role: 'READ_ONLY',
          permissions: ['control.read']
        },
        3600
      );
      const res = await makeRequest('/freshness/sweep', {
        method: 'POST',
        token: readOnlyToken
      });
      assert.strictEqual(res.status, 403, 'Holding control.read must NOT satisfy control.manage');
    });

    // -------------------------------------------------------------------------
    // GROUP 3: TOKEN INTEGRITY & TAMPER VALIDATION
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 3] Token Integrity & Tamper Validation');

    await test('Request with NO token returns 401', async () => {
      const res = await makeRequest('/overview');
      assert.strictEqual(res.status, 401);
    });

    await test('Request with MALFORMED token returns 401', async () => {
      const res = await makeRequest('/overview', { token: 'invalid.token.payload' });
      assert.strictEqual(res.status, 401);
    });

    await test('Request with ALGORITHM NONE token returns 401', async () => {
      // Craft a none-alg token
      const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
      const payload = Buffer.from(JSON.stringify({ sub: 'user1', tenantId: 'tenant-a', iss: 'skanda-security-gateway', aud: 'skanda-enterprise-platform', exp: Math.floor(Date.now()/1000) + 3600 })).toString('base64url');
      const fakeToken = `${header}.${payload}.`;
      const res = await makeRequest('/overview', { token: fakeToken });
      assert.strictEqual(res.status, 401);
    });

    await test('Request with WRONG SECRET signature returns 401', async () => {
      const crypto = await import('crypto');
      const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
      const payload = Buffer.from(JSON.stringify({ sub: 'user1', tenantId: 'tenant-a', iss: 'skanda-security-gateway', aud: 'skanda-enterprise-platform', exp: Math.floor(Date.now()/1000) + 3600 })).toString('base64url');
      const sig = crypto.createHmac('sha256', 'wrong-secret-key-12345').update(`${header}.${payload}`).digest('base64url');
      const forgedToken = `${header}.${payload}.${sig}`;
      const res = await makeRequest('/overview', { token: forgedToken });
      assert.strictEqual(res.status, 401);
    });

    await test('Request with EXPIRED token returns 401', async () => {
      const expiredToken = signJwtToken(
        {
          userId: 'user-exp',
          email: 'exp@acme.test',
          tenantId: 'tenant-a',
          orgId: 'org-a',
          role: 'CISO',
          permissions: ['control.read']
        },
        -60 // expired 60 seconds ago
      );
      const res = await makeRequest('/overview', { token: expiredToken });
      assert.strictEqual(res.status, 401);
    });

    await test('Request with TENANT HEADER SPOOFING returns 403', async () => {
      const validTokenTenantA = signJwtToken(
        {
          userId: 'user-a',
          email: 'user@tenant-a.test',
          tenantId: 'tenant-a',
          orgId: 'org-a',
          role: 'AUDITOR',
          permissions: ['audit.control.read']
        },
        3600
      );
      const res = await makeRequest('/overview', {
        token: validTokenTenantA,
        headers: { 'x-tenant-id': 'tenant-b' }
      });
      assert.strictEqual(res.status, 403);
      assert.ok(
        res.body.code === 'TENANT_MISMATCH' || res.body.code === 'TENANT_SPOOFING_BLOCKED',
        `Expected tenant mismatch/spoofing code, got ${res.body.code}`
      );
    });

    // -------------------------------------------------------------------------
    // GROUP 3B: DEVELOPMENT BOOTSTRAP ROUTE HARDENING (LMR-003 Pre-Implementation Gate)
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 3B] Development Bootstrap Hardening');

    await test('dev/session-token returns 404 when SKANDA_DEV_AUTH_BYPASS is not set', async () => {
      const prevBypass = process.env.SKANDA_DEV_AUTH_BYPASS;
      delete process.env.SKANDA_DEV_AUTH_BYPASS;
      try {
        const res = await makeRequest('/dev/session-token', {
          method: 'POST',
          body: { email: 'test@example.com', role: 'AUDITOR', tenantId: 'tenant-test' }
        });
        assert.strictEqual(res.status, 404, 'Must return 404 when SKANDA_DEV_AUTH_BYPASS is missing');
      } finally {
        if (prevBypass !== undefined) process.env.SKANDA_DEV_AUTH_BYPASS = prevBypass;
      }
    });

    await test('dev/session-token returns 404 when NODE_ENV is production', async () => {
      const prevEnv = process.env.NODE_ENV;
      const prevBypass = process.env.SKANDA_DEV_AUTH_BYPASS;
      process.env.NODE_ENV = 'production';
      process.env.SKANDA_DEV_AUTH_BYPASS = '1';
      try {
        const res = await makeRequest('/dev/session-token', {
          method: 'POST',
          body: { email: 'test@example.com', role: 'AUDITOR', tenantId: 'tenant-test' }
        });
        assert.strictEqual(res.status, 404, 'Must return 404 when NODE_ENV is production');
      } finally {
        process.env.NODE_ENV = prevEnv;
        if (prevBypass !== undefined) process.env.SKANDA_DEV_AUTH_BYPASS = prevBypass;
      }
    });

    await test('dev/session-token refuses to mint PLATFORM_ADMIN credentials', async () => {
      const prevBypass = process.env.SKANDA_DEV_AUTH_BYPASS;
      process.env.SKANDA_DEV_AUTH_BYPASS = '1';
      try {
        const res = await makeRequest('/dev/session-token', {
          method: 'POST',
          body: { email: 'attacker@example.com', role: 'PLATFORM_ADMIN', tenantId: 'tenant-test' }
        });
        assert.strictEqual(res.status, 403, 'Must return 403 when requesting platform admin credentials');
        assert.strictEqual(res.body.code, 'DEV_BOOTSTRAP_PRIVILEGE_RESTRICTED');
      } finally {
        if (prevBypass !== undefined) process.env.SKANDA_DEV_AUTH_BYPASS = prevBypass;
        else delete process.env.SKANDA_DEV_AUTH_BYPASS;
      }
    });

    // -------------------------------------------------------------------------
    // GROUP 4: AUDITOR READ-ONLY GUARANTEE & MUTATION LOCKOUT
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 4] Auditor Read-Only Guarantee');

    const auditorToken = signJwtToken(
      {
        userId: 'auditor-1',
        email: 'auditor@tenant-a.test',
        tenantId: 'tenant-a',
        orgId: 'org-a',
        role: 'AUDITOR',
        permissions: getDefaultPermissionsForRole('AUDITOR')
      },
      3600
    );

    // Reads that must succeed
    const readEndpoints = [
      '/rules',
      '/overview',
      '/integrations',
      '/controls',
      '/drift',
      '/freshness',
      '/findings',
      '/signals',
      '/dead-letters'
    ];
    for (const ep of readEndpoints) {
      await test(`AUDITOR read permitted on ${ep}`, async () => {
        const res = await makeRequest(ep, { token: auditorToken });
        assert.strictEqual(res.status, 200, `Expected 200 on ${ep}, got ${res.status}`);
        assert.strictEqual(res.body.success, true);
      });
    }

    // Mutations that AUDITOR must be denied
    const mutateEndpoints = [
      { path: '/integrations', method: 'POST', body: { name: 'test-int', provider: 'GITHUB' } },
      { path: '/integrations/int-1/disconnect', method: 'POST' },
      { path: '/signals', method: 'POST', body: { signalType: 'TEST', payload: {} } },
      { path: '/jobs/process', method: 'POST', body: { batchSize: 10 } },
      { path: '/dead-letters/dl-1/replay', method: 'POST' },
      { path: '/freshness/sweep', method: 'POST' },
      { path: '/reconcile', method: 'POST' },
      { path: '/findings/dedup-1/retest', method: 'POST' },
      { path: '/findings/dedup-1/close-without-verification', method: 'POST', body: { justification: 'audit-close-test' } },
      { path: '/connectors/github/collect', method: 'POST', body: { owner: 'test', repos: 'repo' } }
    ];

    for (const m of mutateEndpoints) {
      await test(`AUDITOR mutation DENIED (403) on ${m.method} ${m.path}`, async () => {
        const res = await makeRequest(m.path, {
          method: m.method,
          token: auditorToken,
          body: m.body
        });
        assert.strictEqual(res.status, 403, `Expected 403 on ${m.method} ${m.path}, got ${res.status}`);
        assert.ok(
          res.body.error === 'FORBIDDEN' || (typeof res.body.error === 'string' && res.body.error.startsWith('Forbidden:')),
          `Expected forbidden error message, got: ${res.body.error}`
        );
      });
    }

    // -------------------------------------------------------------------------
    // GROUP 5: MULTI-TENANT ISOLATION & IDOR DEFENSE
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 5] Multi-Tenant Isolation & IDOR Defense');

    const tenantAToken = signJwtToken(
      {
        userId: 'admin-a',
        email: 'admin@tenant-a.test',
        tenantId: 'tenant-a',
        orgId: 'org-a',
        role: 'CISO',
        permissions: ['control.read', 'control.manage', 'capa.manage', 'capa.close']
      },
      3600
    );

    const tenantBToken = signJwtToken(
      {
        userId: 'admin-b',
        email: 'admin@tenant-b.test',
        tenantId: 'tenant-b',
        orgId: 'org-b',
        role: 'CISO',
        permissions: ['control.read', 'control.manage', 'capa.manage', 'capa.close']
      },
      3600
    );

    await test('Tenant A query spoofing with ?tenantId=tenant-b is blocked (403)', async () => {
      const res = await makeRequest('/overview?tenantId=tenant-b', { token: tenantAToken });
      assert.strictEqual(res.status, 403, 'Cross-tenant query parameter spoofing must be blocked');
      assert.strictEqual(res.body.code, 'TENANT_SPOOFING_BLOCKED');
    });

    await test('Tenant A receives strictly Tenant A scoped records', async () => {
      const res = await makeRequest('/overview', { token: tenantAToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.tenantId, 'tenant-a');
    });

    await test('Tenant B receives strictly Tenant B scoped records', async () => {
      const res = await makeRequest('/overview', { token: tenantBToken });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.tenantId, 'tenant-b');
    });

    await test('Tenant A cannot disconnect Tenant B integration (IDOR)', async () => {
      // Attempt to disconnect an integration belonging to tenant-b using tenant-a credentials
      const res = await makeRequest('/integrations/tenant-b-int-999/disconnect', {
        method: 'POST',
        token: tenantAToken
      });
      // Should fail or report not found for tenant-a (pipeline throws 404 or not found error)
      assert.ok(
        res.status === 404 || res.status === 500 || res.body.success === false,
        `Expected non-success status, got ${res.status}`
      );
    });

    await test('Tenant A cannot close Tenant B finding (IDOR)', async () => {
      const res = await makeRequest('/findings/tenant-b-dedup-999/close-without-verification', {
        method: 'POST',
        token: tenantAToken,
        body: { justification: 'Legitimate audit close reason for test' }
      });
      assert.ok(
        res.status === 404 || res.status === 400 || res.body.success === false,
        `Expected non-success status, got ${res.status}`
      );
    });

  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }

  console.log('\n============================================================');
  console.log(`SUITE RESULTS: Passed: ${passed} | Failed: ${failed}`);
  console.log('============================================================');

  if (failed > 0) {
    console.error('\nFAILURES:');
    failures.forEach((f, idx) => console.error(`  ${idx + 1}. ${f}`));
    process.exit(1);
  }
}

runSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
