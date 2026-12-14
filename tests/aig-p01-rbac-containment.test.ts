// ============================================================================
// SKANDA ENTERPRISE GRC: AI GUARDIAN P0.1 RBAC SECURITY CONTAINMENT TEST SUITE
// Test Reference: SKANDA-AIG-P0.1 | File: tests/aig-p01-rbac-containment.test.ts
//
// Strictly uses disposable database in scratch/ — never touches authoritative DB.
// Reproduces regressions before containment (RED) and asserts containment (GREEN).
// ============================================================================

import path from 'path';
import { strict as assert } from 'assert';
import http from 'http';
import express, { Request, Response } from 'express';
import fs from 'fs';

// Enforce disposable database
const DISPOSABLE_DB = path.join(process.cwd(), 'scratch', 'disposable_test.sqlite');
process.env.SQLITE_DB_PATH = DISPOSABLE_DB;

// Ensure disposable db file exists
if (!fs.existsSync(DISPOSABLE_DB)) {
  fs.copyFileSync(path.join(process.cwd(), 'data', 'skanda.sqlite'), DISPOSABLE_DB);
}

import { requirePermission } from '../server/middleware/rbacMiddleware.js';
import { getDefaultPermissionsForRole } from '../server/middleware/authMiddleware.js';
import { ROLES, mapLegacyRoleToCanonical } from '../server/rbac/permissions.js';

async function runContainmentTests() {
  console.log('============================================================');
  console.log('SKANDA AIG-P0.1 RBAC SECURITY CONTAINMENT REGRESSION SUITE');
  console.log('============================================================');

  let passed = 0;
  let failed = 0;

  // TEST 1: Client Session Preservation on HTTP 403
  console.log('\n[SUITE 1] Session Integrity on HTTP 401 vs 403');
  try {
    const clientCode = fs.readFileSync(
      path.join(process.cwd(), 'src', 'services', 'liveMonitoring', 'liveMonitoringApiClient.ts'),
      'utf-8'
    );
    // The regression is: if (res.status === 401 || res.status === 403) { clearMonitoringSession(); }
    // Secure behavior: clearMonitoringSession MUST ONLY be called on 401, never on 403.
    const has403Clearing = /res\.status\s*===\s*401\s*\|\|\s*res\.status\s*===\s*403/.test(clientCode);
    assert.strictEqual(
      has403Clearing,
      false,
      'REGRESSION REPRODUCED: liveMonitoringApiClient clears session on HTTP 403 Forbidden! Must clear strictly on 401.'
    );
    console.log('  ✓ Client preserves session on HTTP 403 and restricts eviction strictly to 401');
    passed++;
  } catch (err: any) {
    console.log(`  ✗ FAIL [TEST 1]: ${err.message}`);
    failed++;
  }

  // TEST 2: Permission Identifier Information Leakage in 403 Responses
  console.log('\n[SUITE 2] Permission Identifier Information Leakage Defense');
  try {
    const app = express();
    app.use(express.json());
    // Simulate authenticated user without 'control.manage'
    app.use((req: any, _res, next) => {
      req.tenantContext = {
        userId: 'auditor@test.com',
        role: 'AUDITOR',
        tenantId: 'tenant-test',
        permissions: ['audit.control.read']
      };
      next();
    });
    app.get('/test-guarded', requirePermission('control.manage'), (_req, res) => {
      res.json({ ok: true });
    });

    const srv = app.listen(0);
    const port = (srv.address() as any).port;

    const res = await new Promise<{ status: number; body: any }>((resolve) => {
      http.get(`http://127.0.0.1:${port}/test-guarded`, (httpRes) => {
        let raw = '';
        httpRes.on('data', chunk => raw += chunk);
        httpRes.on('end', () => {
          try {
            resolve({ status: httpRes.statusCode || 500, body: JSON.parse(raw) });
          } catch {
            resolve({ status: httpRes.statusCode || 500, body: raw });
          }
        });
      });
    });
    srv.close();

    assert.strictEqual(res.status, 403, 'Expected HTTP 403 Forbidden');
    // Leaking requiredPermission in JSON body discloses internal permission model
    assert.strictEqual(
      res.body.requiredPermission,
      undefined,
      `REGRESSION REPRODUCED: 403 response leaks requiredPermission: '${res.body.requiredPermission}'. Must not expose permission name to client.`
    );
    assert.strictEqual(
      /Missing required permission 'control\.manage'/.test(res.body.error),
      false,
      `REGRESSION REPRODUCED: 403 error string leaks permission identifier in: '${res.body.error}'.`
    );
    console.log('  ✓ 403 response does not leak internal requiredPermission identifier');
    passed++;
  } catch (err: any) {
    console.log(`  ✗ FAIL [TEST 2]: ${err.message}`);
    failed++;
  }

  // TEST 3: Development Token Endpoint Fail-Closed Environment Check
  console.log('\n[SUITE 3] Development Token Endpoint Fail-Closed Verification');
  try {
    const routesCode = fs.readFileSync(
      path.join(process.cwd(), 'server', 'liveMonitoringRoutes.ts'),
      'utf-8'
    );
    const serverCode = fs.readFileSync(
      path.join(process.cwd(), 'server.ts'),
      'utf-8'
    );
    // In production, /dev/session-token MUST be disabled and excluded from public paths
    const serverExcludesFromPublicInProd = /process\.env\.NODE_ENV\s*!==\s*'production'/.test(serverCode);
    assert.strictEqual(
      serverExcludesFromPublicInProd,
      true,
      'server.ts must exclude /dev/session-token from PUBLIC_API_PATHS when in production'
    );

    const routesDisablesInProd = /isProduction\s*\|\|\s*!devOptIn/.test(routesCode);
    assert.strictEqual(
      routesDisablesInProd,
      true,
      'liveMonitoringRoutes.ts must return 404 when isProduction or !devOptIn'
    );

    console.log('  ✓ /dev/session-token is excluded from public paths and fails closed in production');
    passed++;
  } catch (err: any) {
    console.log(`  ✗ FAIL [TEST 3]: ${err.message}`);
    failed++;
  }

  // TEST 4: Role Normalization & Least Privilege
  console.log('\n[SUITE 4] Role Normalization & Least Privilege Defaults');
  try {
    const employeePerms = getDefaultPermissionsForRole('EMPLOYEE');
    assert.strictEqual(employeePerms.length, 0, 'EMPLOYEE must fail closed with 0 permissions');

    const vendorPerms = getDefaultPermissionsForRole('VENDOR');
    assert.strictEqual(vendorPerms.length, 0, 'VENDOR must fail closed with 0 permissions');

    const unknownPerms = getDefaultPermissionsForRole('UNKNOWN_ROLE_ABC');
    assert.strictEqual(unknownPerms.length, 0, 'UNKNOWN_ROLE must fail closed with 0 permissions');

    console.log('  ✓ EMPLOYEE, VENDOR, and UNKNOWN roles fail closed with zero default permissions');
    passed++;
  } catch (err: any) {
    console.log(`  ✗ FAIL [TEST 4]: ${err.message}`);
    failed++;
  }

  console.log('\n============================================================');
  console.log(`CONTAINMENT TEST SUMMARY: Passed: ${passed} | Failed: ${failed}`);
  console.log('============================================================');

  if (failed > 0) {
    process.exitCode = 1;
  }
}

runContainmentTests().catch(err => {
  console.error('Test suite error:', err);
  process.exit(1);
});
