// ============================================================================
// SKANDA ENTERPRISE GRC: POLICY & PROCEDURE GENERATION REPRODUCTION TEST
// Reference: SKANDA-PPG-001 | File: tests/policy-procedure-reproduction.test.ts
//
// Governed by Policy & Procedure Generation Remediation Directive (v2)
// Strictly uses disposable database in scratch/ — never touches authoritative DB.
// ============================================================================

import path from 'path';
import { strict as assert } from 'assert';
import http from 'http';
import express from 'express';

// 1. Enforce disposable database
const DISPOSABLE_DB = path.join(process.cwd(), 'scratch', 'disposable_test.sqlite');
process.env.SQLITE_DB_PATH = DISPOSABLE_DB;
process.env.SKANDA_DEV_AUTH_BYPASS = '1';

import { policyGenerationRouter } from '../server/policyGenerationRoutes.js';
import { policyGovernanceRouter } from '../server/policyGovernanceRoutes.js';
import { policyGovernanceEngine } from '../server/services/PolicyGovernanceEngine.js';
import { signJwtToken, getDefaultPermissionsForRole } from '../server/middleware/authMiddleware.js';

let server: http.Server;
let baseUrl: string;

function makeRequest(
  urlPath: string,
  options: {
    method?: string;
    token?: string;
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

async function runReproduction() {
  console.log('\n============================================================');
  console.log('SKANDA POLICY & PROCEDURE GENERATION REPRODUCTION TEST');
  console.log('============================================================\n');

  const app = express();
  app.use(express.json());
  app.use('/api/v1/ai', policyGenerationRouter);
  app.use('/api/v1/policy-governance', policyGovernanceRouter);

  await new Promise<void>(resolve => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  const adminToken = signJwtToken(
    {
      userId: 'admin-test-1',
      email: 'admin@acme.test',
      tenantId: 'tenant-repro-1',
      orgId: 'org-1',
      role: 'SUPER_ADMIN',
      permissions: getDefaultPermissionsForRole('SUPER_ADMIN')
    },
    3600
  );

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Generation Crash when Live LLM Key is Unset (PPG-F-01)
    // -------------------------------------------------------------------------
    console.log('[REPRO-1] Testing generation behavior when GEMINI_API_KEY is not set...');
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const genRes = await makeRequest('/api/v1/ai/generate-policy', {
      method: 'POST',
      token: adminToken,
      body: {
        policyType: 'Information Security Policy',
        policyCode: 'POL-ISMS-01',
        isoClause: 'ISO 27001:2022 Clause 5.2',
        companyName: 'Acme Financial Solutions',
        industry: 'FinTech'
      }
    });

    console.log(`  Result status: ${genRes.status}, error: ${genRes.body?.error}`);
    assert.strictEqual(genRes.status, 200, 'Generation must not crash when key is absent; fallback to template/stub required.');
    assert.ok(genRes.body?.data?.documentId, 'Expected persisted documentId in response.');
    console.log('  VERIFIED FIX PPG-F-01: /api/v1/ai/generate-policy succeeds safely without crash.\n');

    // -------------------------------------------------------------------------
    // TEST 2: Missing Procedure Generation Endpoint (PPG-F-02)
    // -------------------------------------------------------------------------
    console.log('[REPRO-2] Testing procedure generation endpoint...');
    const procRes = await makeRequest('/api/v1/ai/generate-procedure', {
      method: 'POST',
      token: adminToken,
      body: {
        procedureType: 'Access Provisioning Procedure',
        procedureCode: 'SOP-IAM-01',
        isoClause: 'ISO 27001:2022 Clause A.5.15',
        companyName: 'Acme Financial Solutions'
      }
    });

    console.log(`  Result status: ${procRes.status}`);
    assert.strictEqual(procRes.status, 200, 'Procedure generation endpoint must exist and return 200 OK.');
    assert.ok(Array.isArray(procRes.body?.data?.steps), 'Procedure must return structured executable steps.');
    assert.ok(procRes.body.data.steps.length >= 5, 'Procedure must return at least 5 structured steps.');
    console.log('  VERIFIED FIX PPG-F-02: /api/v1/ai/generate-procedure exists and returns structured steps.\n');

    // -------------------------------------------------------------------------
    // TEST 3: Publication Quality Gate does not block NEEDS_CLIENT_INPUT (PPG-F-04)
    // -------------------------------------------------------------------------
    console.log('[REPRO-3] Testing publication quality gate with NEEDS_CLIENT_INPUT placeholder...');
    const placeholderDoc = policyGovernanceEngine.createDocument({
      tenantId: 'tenant-repro-1',
      code: 'POL-TEST-PLACEHOLDER',
      title: 'Test Policy with Unresolved Placeholders',
      type: 'POLICY',
      departmentId: 'DEP-1',
      departmentName: 'Security',
      processId: 'PROC-1',
      processName: 'Access',
      ownerEmail: 'ciso@acme.test',
      ownerRole: 'CISO',
      authorEmail: 'admin@acme.test',
      authorRole: 'Admin',
      frameworkCodes: ['ISO_27001_2022'],
      linkedControlCodes: ['A.5.15'],
      content: {
        purpose: 'This is a valid purpose statement that meets the minimum length requirement.',
        scope: 'This is a valid scope statement that meets the minimum length requirement for enterprise.',
        rolesAndResponsibilities: [{ role: 'CISO', mandate: 'Governance', r: true, a: true, c: true, i: true }],
        mandatoryRequirements: ['All users must authenticate using NEEDS_CLIENT_INPUT_MFA_TOOL.'],
        requirementsOrSteps: [{ stepNumber: 1, actor: 'Admin', system: 'IAM', action: 'Provision user with NEEDS_CLIENT_INPUT_ROLE', expectedOutput: 'Done' }]
      } as any
    });

    // Manually set status to APPROVED to test publication gate
    placeholderDoc.status = 'APPROVED';
    const gateResult = policyGovernanceEngine.validatePublicationQualityGate(placeholderDoc);
    console.log(`  Gate result passed: ${gateResult.passed}, blockers: ${JSON.stringify(gateResult.blockers)}`);
    assert.strictEqual(gateResult.passed, false, 'validatePublicationQualityGate must fail when open placeholders exist.');
    assert.ok(gateResult.blockers.some(b => b.includes('NEEDS_CLIENT_INPUT')), 'Blockers must explicitly cite unresolved placeholders.');
    console.log('  VERIFIED FIX PPG-F-04: validatePublicationQualityGate strictly blocks publication when placeholders exist.\n');

    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;

  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

runReproduction().catch(console.error);
