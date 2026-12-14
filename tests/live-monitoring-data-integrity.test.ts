// ============================================================================
// SKANDA ENTERPRISE GRC: LIVE MONITORING DATA INTEGRITY & EVENT LIFECYCLE SUITE
// Test Reference: SKANDA-LMR-003 | File: tests/live-monitoring-data-integrity.test.ts
//
// Governed by LMR-003 Directive (Stage LMR-003F: Security, Resilience & Integrity)
// Strictly uses disposable database in scratch/ — never touches authoritative DB.
// ============================================================================

import path from 'path';
import { strict as assert } from 'assert';
import http from 'http';
import express from 'express';

// 1. Enforce disposable database BEFORE any internal modules load
const DISPOSABLE_DB = path.join(process.cwd(), 'scratch', 'disposable_test.sqlite');
process.env.SQLITE_DB_PATH = DISPOSABLE_DB;
process.env.SKANDA_DEV_AUTH_BYPASS = '1';

import { liveMonitoringRouter } from '../server/liveMonitoringRoutes.js';
import { signJwtToken, getDefaultPermissionsForRole } from '../server/middleware/authMiddleware.js';
import { LiveMonitoringPipeline } from '../server/services/liveMonitoring/LiveMonitoringPipeline.js';
import { normalizeInboundSignal } from '../server/services/liveMonitoring/signalNormalization.js';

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
  console.log('SKANDA LMR-003 DATA INTEGRITY, TELEMETRY & LIFECYCLE SUITE');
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

  const cisoTokenTenantA = signJwtToken(
    {
      userId: 'ciso-a',
      email: 'ciso@tenant-a.test',
      tenantId: 'tenant-a',
      orgId: 'org-a',
      role: 'CISO',
      permissions: getDefaultPermissionsForRole('CISO')
    },
    3600
  );

  const cisoTokenTenantB = signJwtToken(
    {
      userId: 'ciso-b',
      email: 'ciso@tenant-b.test',
      tenantId: 'tenant-b',
      orgId: 'org-b',
      role: 'CISO',
      permissions: getDefaultPermissionsForRole('CISO')
    },
    3600
  );

  const auditorTokenTenantA = signJwtToken(
    {
      userId: 'auditor-a',
      email: 'auditor@tenant-a.test',
      tenantId: 'tenant-a',
      orgId: 'org-a',
      role: 'AUDITOR',
      permissions: getDefaultPermissionsForRole('AUDITOR')
    },
    3600
  );

  const pipeline = LiveMonitoringPipeline.getInstance();

  try {
    // -------------------------------------------------------------------------
    // GROUP 1: CANONICAL EVENT CONTRACT & PRIVACY BOUNDARY (Section 5.4)
    // -------------------------------------------------------------------------
    console.log('[GROUP 1] Canonical Event Contract & Privacy Boundary');

    await test('Class A data rejection: raw_prompt is rejected by normalization', () => {
      const canaryPrompt = 'CANARY_PROMPT_VERY_SENSITIVE_LEAK_12345';
      const result = normalizeInboundSignal(
        {
          providerEventId: 'evt-prompt-test',
          providerEventType: 'ai.prompt.submit',
          resourceRef: 'ai-gateway-1',
          sourceObservedAt: new Date().toISOString(),
          payload: {
            raw_prompt: canaryPrompt,
            model: 'gpt-4'
          }
        },
        {
          tenantId: 'tenant-a',
          integrationId: 'int-a-1',
          connectorId: 'conn-1',
          provider: 'AZURE_OPENAI',
          resourceScope: ['*'],
          signatureVerification: 'HMAC_SHA256_VERIFIED' as const,
          receivedFromUntrustedChannel: false
        }
      );

      assert.strictEqual(result.accepted, false);
      assert.strictEqual(result.processingStatus, 'REJECTED_MALFORMED');
      assert.ok(result.rejectionReason?.includes('Class A data'), 'Must identify Class A data');
    });

    await test('Class A data rejection: matched_value is rejected by normalization', () => {
      const canaryMatched = 'CANARY_MATCHED_CREDIT_CARD_4111222233334444';
      const result = normalizeInboundSignal(
        {
          providerEventId: 'evt-dlp-test',
          providerEventType: 'dlp.match',
          resourceRef: 'endpoint-1',
          sourceObservedAt: new Date().toISOString(),
          payload: {
            matched_value: canaryMatched,
            detector: 'CREDIT_CARD'
          }
        },
        {
          tenantId: 'tenant-a',
          integrationId: 'int-a-1',
          connectorId: 'conn-1',
          provider: 'ENDPOINT_DLP',
          resourceScope: ['*'],
          signatureVerification: 'HMAC_SHA256_VERIFIED' as const,
          receivedFromUntrustedChannel: false
        }
      );

      assert.strictEqual(result.accepted, false);
      assert.strictEqual(result.processingStatus, 'REJECTED_MALFORMED');
    });

    await test('Class A data rejection: clipboard_content is rejected by normalization', () => {
      const result = normalizeInboundSignal(
        {
          providerEventId: 'evt-clip-test',
          providerEventType: 'clipboard.read',
          resourceRef: 'laptop-1',
          sourceObservedAt: new Date().toISOString(),
          payload: {
            clipboard_content: 'Confidential corporate strategy memo',
            app: 'browser'
          }
        },
        {
          tenantId: 'tenant-a',
          integrationId: 'int-a-1',
          connectorId: 'conn-1',
          provider: 'OS_AGENT',
          resourceScope: ['*'],
          signatureVerification: 'HMAC_SHA256_VERIFIED' as const,
          receivedFromUntrustedChannel: false
        }
      );

      assert.strictEqual(result.accepted, false);
      assert.strictEqual(result.processingStatus, 'REJECTED_MALFORMED');
    });

    // -------------------------------------------------------------------------
    // GROUP 2: PERSISTENCE, IDEMPOTENCY & TAMPER PREVENTION (Section 6.2)
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 2] Persistence, Idempotency & Tamper Prevention');

    // Register integration for tenant A
    const intA = await pipeline.registerIntegration({
      tenantId: 'tenant-a',
      connectorId: 'conn-integrity-1',
      provider: 'GITHUB',
      displayName: 'GitHub Production Repo',
      monitoringMode: 'SCHEDULED_POLLING',
      capabilities: {
        supportsWebhookPush: false,
        supportsScheduledPolling: true,
        supportsIncrementalSync: false,
        supportsPagination: false,
        supportsAssetDiscovery: false,
        supportsConfigurationState: true,
        supportsVulnerabilityFeed: false,
        requestedScopes: ['AUDIT_LOG_STREAM']
      }
    });

    await test('Duplicate delivery with IDENTICAL payload is accepted and suppressed', async () => {
      const observationTime = '2026-11-24T10:00:00.000Z';
      const rawInput = {
        providerEventId: 'gh-evt-001',
        providerEventType: 'branch_protection.enforce',
        resourceRef: 'org/repo-main',
        sourceObservedAt: observationTime,
        payload: { enforced: true, branch: 'main' }
      };

      const binding = {
        tenantId: 'tenant-a',
        integrationId: intA.id,
        connectorId: intA.connectorId,
        provider: intA.provider,
        resourceScope: ['*'],
        signatureVerification: 'HMAC_SHA256_VERIFIED' as const,
        receivedFromUntrustedChannel: false
      };

      // First delivery
      const res1 = await pipeline.ingestSignal({ binding, input: rawInput });
      assert.strictEqual(res1.accepted, true, 'First ingest must be accepted');
      assert.strictEqual(res1.duplicate, false, 'First ingest must not be duplicate');

      // Second delivery (identical payload)
      const res2 = await pipeline.ingestSignal({ binding, input: rawInput });
      assert.strictEqual(res2.accepted, true, 'Duplicate delivery must be accepted');
      assert.strictEqual(res2.duplicate, true, 'Duplicate delivery must be flagged as duplicate');
      assert.strictEqual(res2.signalId, res1.signalId, 'Signal ID must match existing record');
    });

    await test('Conflicting payload with EXISTING idempotency key is REJECTED (tamper defense)', async () => {
      const observationTime = '2026-11-24T10:05:00.000Z';
      const rawInput1 = {
        providerEventId: 'gh-evt-002',
        providerEventType: 'repository.visibility',
        resourceRef: 'org/repo-sec',
        sourceObservedAt: observationTime,
        payload: { private: true, default_branch: 'main' }
      };

      const binding = {
        tenantId: 'tenant-a',
        integrationId: intA.id,
        connectorId: intA.connectorId,
        provider: intA.provider,
        resourceScope: ['*'],
        signatureVerification: 'HMAC_SHA256_VERIFIED' as const,
        receivedFromUntrustedChannel: false
      };

      // Ingest original
      const res1 = await pipeline.ingestSignal({ binding, input: rawInput1 });
      assert.strictEqual(res1.accepted, true);

      // Attempt conflicting payload with same provider event, resource and time
      const rawInputConflict = {
        providerEventId: 'gh-evt-002',
        providerEventType: 'repository.visibility',
        resourceRef: 'org/repo-sec',
        sourceObservedAt: observationTime,
        payload: { private: false, default_branch: 'compromised' } // Conflicting state!
      };

      const conflictOutcome = await pipeline.ingestSignal({ binding, input: rawInputConflict });
      // The pipeline rejects conflicting payload for existing idempotency key
      assert.strictEqual(conflictOutcome.accepted, false, 'Conflicting payload must be rejected');
      assert.strictEqual(conflictOutcome.processingStatus, 'REJECTED_MALFORMED');
      assert.ok(
        conflictOutcome.reason?.includes('Conflicting payload'),
        'Rejection reason must indicate conflicting payload'
      );
    });

    // -------------------------------------------------------------------------
    // GROUP 3: MULTI-TENANT ISOLATION ACROSS ALL DATA LAYERS (Section 2.1 & 10.1)
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 3] Multi-Tenant Isolation Across All Data Layers');

    const intB = await pipeline.registerIntegration({
      tenantId: 'tenant-b',
      connectorId: 'conn-integrity-2',
      provider: 'AWS',
      displayName: 'AWS Security Hub',
      monitoringMode: 'SCHEDULED_POLLING',
      capabilities: {
        supportsWebhookPush: false,
        supportsScheduledPolling: true,
        supportsIncrementalSync: false,
        supportsPagination: false,
        supportsAssetDiscovery: false,
        supportsConfigurationState: true,
        supportsVulnerabilityFeed: false,
        requestedScopes: ['AUDIT_LOG_STREAM']
      }
    });

    await test('Tenant B cannot read Tenant A integrations', async () => {
      const res = await makeRequest('/integrations', { token: cisoTokenTenantB });
      assert.strictEqual(res.status, 200);
      const integrations = res.body.data?.integrations || [];
      const hasTenantAInt = integrations.some((i: any) => i.id === intA.id || i.tenantId === 'tenant-a');
      assert.strictEqual(hasTenantAInt, false, 'Tenant B received Tenant A integration (CROSS-TENANT LEAK)');
    });

    await test('Tenant B cannot read Tenant A signals', async () => {
      const res = await makeRequest('/signals', { token: cisoTokenTenantB });
      assert.strictEqual(res.status, 200);
      const signals = res.body.data?.items || [];
      const hasTenantASignal = signals.some((s: any) => s.tenantId === 'tenant-a');
      assert.strictEqual(hasTenantASignal, false, 'Tenant B received Tenant A signal');
    });

    await test('Cross-tenant IDOR: Tenant B cannot disconnect Tenant A integration', async () => {
      const res = await makeRequest(`/integrations/${intA.id}/disconnect`, {
        method: 'POST',
        token: cisoTokenTenantB
      });
      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.error, 'NOT_FOUND');
      assert.ok(
        res.body.message?.includes('not found'),
        'Tenant B must receive not found error when attempting to disconnect Tenant A resource'
      );
    });

    // -------------------------------------------------------------------------
    // GROUP 4: AUDITOR READ-ONLY VERIFICATION & DASHBOARD FIDELITY (Section 9.2)
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 4] Auditor Read-Only Guarantee & Dashboard Fidelity');

    await test('AUDITOR can read overview and all summary metrics truthfully', async () => {
      const res = await makeRequest('/overview', { token: auditorTokenTenantA });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      const data = res.body.data;
      assert.ok(data.integrations !== undefined, 'Integrations overview must be present');
      assert.ok(data.controls !== undefined, 'Controls overview must be present');
      assert.ok(data.findings !== undefined, 'Findings overview must be present');
      assert.ok(data.pipeline !== undefined, 'Pipeline overview must be present');
      // Latency disclaimer must be explicit
      assert.ok(data.latencyDisclaimer, 'Latency disclaimer must be present');
    });

    await test('AUDITOR cannot perform mutating actions', async () => {
      const res = await makeRequest('/freshness/sweep', {
        method: 'POST',
        token: auditorTokenTenantA
      });
      assert.strictEqual(res.status, 403, 'Auditor must be forbidden from sweeping freshness');
      assert.strictEqual(res.body.code, 'PERMISSION_DENIED');
    });

    // -------------------------------------------------------------------------
    // GROUP 5: SEMANTICS & TRUTHFUL COMPUTABILITY (Section 6.1 & 7.1)
    // -------------------------------------------------------------------------
    console.log('\n[GROUP 5] Semantics & Truthful Computability');

    await test('Health check returns operational pipeline state and storage type', async () => {
      const res = await makeRequest('/health', { token: auditorTokenTenantA });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.pipeline, 'LIVE_MONITORING');
      assert.ok(res.body.data.storageType, 'Storage type must be reported');
    });

    await test('Sum of classes invariant: distinct control states are strictly partitioned', async () => {
      const res = await makeRequest('/overview', { token: auditorTokenTenantA });
      const ctrl = res.body.data.controls;
      const sumOfClasses =
        ctrl.compliant +
        ctrl.nonCompliant +
        ctrl.partiallyCompliant +
        ctrl.unknown +
        ctrl.stale +
        ctrl.notEvaluated +
        ctrl.notApplicable;
      assert.strictEqual(
        sumOfClasses,
        ctrl.total,
        `Sum of control classes (${sumOfClasses}) must equal total evaluated controls (${ctrl.total})`
      );
    });

  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }

  console.log('\n============================================================');
  console.log(`LMR-003 DATA INTEGRITY SUITE: Passed: ${passed} | Failed: ${failed}`);
  console.log('============================================================\n');

  if (failed > 0) {
    console.error('Failures:\n' + failures.join('\n'));
    process.exit(1);
  }
}

runSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
