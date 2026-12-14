// ============================================================================
// SKANDA ENTERPRISE GRC: LIVE MONITORING RBAC & PERMISSION COMPATIBILITY TEST
// Path: tests/live-monitoring-rbac.test.ts
// ============================================================================

import path from 'path';

// Enforce disposable database in scratch location before any server imports
process.env.SQLITE_DB_PATH = path.join(process.cwd(), 'scratch', 'disposable_test.sqlite');
process.env.SKANDA_DEV_AUTH_BYPASS = '1';

import { strict as assert } from 'assert';
import http from 'http';
import express from 'express';
import { liveMonitoringRouter } from '../server/liveMonitoringRoutes.js';
import { signJwtToken, getDefaultPermissionsForRole } from '../server/middleware/authMiddleware.js';

let server: http.Server;
let port: number;
let baseUrl: string;

function makeRequest(path: string, token?: string, method: string = 'GET', body?: any): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : undefined;
    const req = http.request(
      `${baseUrl}${path}`,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        },
      },
      (res) => {
        let respData = '';
        res.on('data', (chunk) => (respData += chunk));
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

async function runTests() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/live-monitoring', liveMonitoringRouter);

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      port = addr.port;
      baseUrl = `http://127.0.0.1:${port}/api/v1/live-monitoring`;
      resolve();
    });
  });

  console.log(`[TestServer] Running on ${baseUrl}`);
  let passed = 0;
  let failed = 0;

  async function check(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      passed++;
      console.log(`  ✓ ${name}`);
    } catch (err: any) {
      failed++;
      console.error(`  ✗ ${name}: ${err.message}`);
    }
  }

  try {
    // 1. Session token minting
    let auditorToken = '';
    await check('POST /dev/session-token issues token for role AUDITOR with control.read', async () => {
      const res = await makeRequest('/dev/session-token', undefined, 'POST', {
        email: 'auditor@skanda.security',
        role: 'AUDITOR',
        tenantId: 'tenant-acme',
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.body.success);
      auditorToken = res.body.data.token;
      assert.ok(auditorToken.length > 0);
    });

    // 2. Health check (public tenant check)
    await check('GET /health succeeds for AUDITOR', async () => {
      const res = await makeRequest('/health', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 3. Rules registry
    await check('GET /rules succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/rules', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data));
    });

    // 4. Overview
    await check('GET /overview succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/overview', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 5. Integrations
    await check('GET /integrations succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/integrations', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 6. Controls
    await check('GET /controls succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/controls', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 7. Drift
    await check('GET /drift succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/drift', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 8. Freshness
    await check('GET /freshness succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/freshness', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 9. Findings
    await check('GET /findings succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/findings', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 10. Signals
    await check('GET /signals succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/signals', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 11. Dead-letters
    await check('GET /dead-letters succeeds for AUDITOR (requires control.read)', async () => {
      const res = await makeRequest('/dead-letters', auditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 12. Read-only enforcement: AUDITOR cannot perform write/manage operations
    await check('POST /freshness/sweep FAILS (403) for AUDITOR (control.manage restricted)', async () => {
      const res = await makeRequest('/freshness/sweep', auditorToken, 'POST');
      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.body.code, 'PERMISSION_DENIED');
    });

    // 13. CISO can perform write/manage operations
    const cisoToken = signJwtToken({
      userId: 'ciso@skanda.security',
      email: 'ciso@skanda.security',
      tenantId: 'tenant-acme',
      role: 'CISO',
      permissions: getDefaultPermissionsForRole('CISO'),
    });

    await check('POST /freshness/sweep SUCCEEDS (200) for CISO', async () => {
      const res = await makeRequest('/freshness/sweep', cisoToken, 'POST');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    // 14. Token with only canonical 'audit.control.read' also satisfies 'control.read' via equivalence
    const canonicalOnlyAuditorToken = signJwtToken({
      userId: 'legacy-auditor@skanda.security',
      email: 'legacy-auditor@skanda.security',
      tenantId: 'tenant-acme',
      role: 'INTERNAL_AUDITOR',
      permissions: ['audit.control.read', 'evidence.read'], // strictly canonical only, NO control.read literal
    });

    await check('GET /overview succeeds with canonical audit.control.read via equivalence map', async () => {
      const res = await makeRequest('/overview', canonicalOnlyAuditorToken);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });

    console.log(`\n==========================================`);
    console.log(`LIVE MONITORING RBAC TEST RESULTS:`);
    console.log(`  Passed: ${passed}`);
    console.log(`  Failed: ${failed}`);
    console.log(`==========================================`);

    if (failed > 0) process.exit(1);
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
