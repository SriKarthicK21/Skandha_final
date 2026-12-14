// ============================================================================
// SKANDA ENTERPRISE GRC: COMPREHENSIVE POLICY & PROCEDURE GENERATION TEST SUITE
// Reference: SKANDA-PPG-001 | File: tests/policy-procedure-generation.test.ts
//
// Governed by Policy and Procedure Generation Remediation Directive (v2)
// Strictly uses disposable test database in scratch/ — never touches authoritative DB.
// ============================================================================

import path from 'path';
import { strict as assert } from 'assert';
import http from 'http';
import express from 'express';

// 1. Enforce disposable database
const DISPOSABLE_DB = path.join(process.cwd(), 'scratch', 'disposable_test.sqlite');
process.env.SQLITE_DB_PATH = DISPOSABLE_DB;
process.env.SKANDA_DEV_AUTH_BYPASS = '1';
process.env.SKANDA_LLM_STUB = '1';

import { policyGenerationRouter } from '../server/policyGenerationRoutes.js';
import { policyGovernanceRouter } from '../server/policyGovernanceRoutes.js';
import { policyGovernanceEngine } from '../server/services/PolicyGovernanceEngine.js';
import { enterpriseDocumentationEngine } from '../server/services/EnterpriseDocumentationEngine.js';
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

async function runTestSuite() {
  console.log('\n============================================================');
  console.log('SKANDA POLICY & PROCEDURE GENERATION COMPREHENSIVE TEST SUITE');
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

  const tenantA = 'tenant-ppg-alpha';
  const tenantB = 'tenant-ppg-beta';

  const authorTokenA = signJwtToken(
    {
      userId: 'usr-author-a',
      email: 'lead-author@alpha.internal',
      tenantId: tenantA,
      orgId: 'org-alpha',
      role: 'ADMIN',
      permissions: getDefaultPermissionsForRole('ADMIN')
    },
    3600
  );

  const cisoTokenA = signJwtToken(
    {
      userId: 'usr-ciso-a',
      email: 'ciso@alpha.internal',
      tenantId: tenantA,
      orgId: 'org-alpha',
      role: 'CISO',
      permissions: getDefaultPermissionsForRole('CISO')
    },
    3600
  );

  const authorTokenB = signJwtToken(
    {
      userId: 'usr-author-b',
      email: 'lead-author@beta.internal',
      tenantId: tenantB,
      orgId: 'org-beta',
      role: 'ADMIN',
      permissions: getDefaultPermissionsForRole('ADMIN')
    },
    3600
  );

  let passedTests = 0;
  let totalTests = 0;

  function recordPass(testName: string) {
    totalTests++;
    passedTests++;
    console.log(`  [PASS] Test ${totalTests}: ${testName}`);
  }

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Policy Generation End-to-End & Persistence in Register
    // -------------------------------------------------------------------------
    console.log('[STAGE-2/3] Testing Policy Generation with Persistence...');
    const genPolicyRes = await makeRequest('/api/v1/ai/generate-policy', {
      method: 'POST',
      token: authorTokenA,
      body: {
        policyType: 'Access Control Policy',
        policyCode: 'POL-ACC-01',
        isoClause: 'ISO 27001:2022 Clause A.5.15',
        companyName: 'Alpha FinTech Solutions',
        industry: 'FinTech',
        country: 'Singapore',
        cloudProvider: 'AWS',
        identityProvider: 'Microsoft Entra ID',
        mdmProvider: 'Microsoft Intune',
        vulnerabilityTool: 'Snyk & Trivy',
        departments: ['Engineering', 'Security', 'Operations'],
        dataClassifications: ['Public', 'Internal', 'Confidential', 'Restricted PII'],
        cisoName: 'Jane Doe',
        ceoName: 'John Smith'
      }
    });

    assert.equal(genPolicyRes.status, 200, 'Expected 200 OK for policy generation');
    assert.ok(genPolicyRes.body?.data?.documentId, 'Expected persisted documentId in response');
    assert.equal(genPolicyRes.body?.data?.version, '1.0.0-DRAFT');
    assert.equal(genPolicyRes.body?.data?.status, 'DRAFT');
    assert.ok(Array.isArray(genPolicyRes.body?.data?.traceableStatements), 'Expected traceable statements array');
    assert.ok(genPolicyRes.body?.data?.traceableStatements.length >= 3, 'Expected at least 3 traceable statements');
    assert.ok(genPolicyRes.body?.data?.qualityEvaluation, 'Expected 12-dimension quality evaluation');
    assert.ok(genPolicyRes.body?.data?.raw.includes('## 1. PURPOSE'));
    assert.ok(genPolicyRes.body?.data?.raw.includes('## 7. CONTROLS MAPPING'));
    assert.ok(genPolicyRes.body?.data?.raw.includes('## APPENDIX B: EVIDENCE REQUIREMENTS FOR STAGE 2 AUDIT'));

    // Verify persistence in PolicyGovernanceEngine
    const persistedDoc = policyGovernanceEngine.getDocument(genPolicyRes.body.data.documentId, tenantA);
    assert.ok(persistedDoc, 'Document must be present in PolicyGovernanceEngine repository');
    assert.equal(persistedDoc?.tenantId, tenantA);
    assert.equal(persistedDoc?.code, 'POL-ACC-01');
    assert.equal(persistedDoc?.status, 'DRAFT');
    recordPass('Policy Generation produces full 12-section document and persists to register with DRAFT status');

    // -------------------------------------------------------------------------
    // TEST 2: Procedure Generation End-to-End with Executable Steps
    // -------------------------------------------------------------------------
    console.log('[STAGE-2/3] Testing Procedure Generation with Executable Steps...');
    const genProcRes = await makeRequest('/api/v1/ai/generate-procedure', {
      method: 'POST',
      token: authorTokenA,
      body: {
        procedureType: 'Privileged Access Provisioning Procedure',
        procedureCode: 'SOP-IAM-02',
        isoClause: 'ISO 27001:2022 Clause A.5.15 & A.5.18',
        companyName: 'Alpha FinTech Solutions',
        industry: 'FinTech',
        cloudProvider: 'AWS',
        identityProvider: 'Microsoft Entra ID',
        ownerRole: 'IAM Operations Lead'
      }
    });

    assert.equal(genProcRes.status, 200, 'Expected 200 OK for procedure generation');
    assert.ok(genProcRes.body?.data?.documentId, 'Expected persisted documentId in procedure response');
    assert.equal(genProcRes.body?.data?.status, 'DRAFT');
    assert.equal(genProcRes.body?.data?.version, '1.0.0-DRAFT');
    assert.ok(Array.isArray(genProcRes.body?.data?.steps), 'Expected steps array');
    assert.ok(genProcRes.body?.data?.steps.length >= 5, 'Expected at least 5 structured steps');

    const firstStep = genProcRes.body.data.steps[0];
    assert.ok(firstStep.stepNumber === 1);
    assert.ok(firstStep.actor, 'Step must have responsible actor');
    assert.ok(firstStep.system, 'Step must have target system');
    assert.ok(firstStep.action, 'Step must have action description');
    assert.ok(firstStep.expectedOutput, 'Step must have expected output');
    assert.ok(firstStep.evidenceProduced, 'Step must specify evidence produced');
    assert.ok(firstStep.policyRequirementRef, 'Step must link to policy requirement ref');

    const persistedProc = policyGovernanceEngine.getDocument(genProcRes.body.data.documentId, tenantA);
    assert.ok(persistedProc, 'Procedure must be persisted in PolicyGovernanceEngine repository');
    assert.equal(persistedProc?.type, 'PROCEDURE');
    recordPass('Procedure Generation produces structured steps with evidence specifications and persists as PROCEDURE');

    // -------------------------------------------------------------------------
    // TEST 3: Idempotency & Duplicate Draft Detection
    // -------------------------------------------------------------------------
    console.log('[STAGE-3] Testing Idempotency & Duplicate Draft Prevention...');
    const dupRes = await makeRequest('/api/v1/ai/generate-policy', {
      method: 'POST',
      token: authorTokenA,
      body: {
        policyType: 'Access Control Policy',
        policyCode: 'POL-ACC-01',
        companyName: 'Alpha FinTech Solutions',
        industry: 'FinTech'
      }
    });

    assert.equal(dupRes.status, 200);
    assert.equal(dupRes.body?.isExistingDraft, true, 'Should detect existing draft and return it');
    assert.equal(dupRes.body?.data?.documentId, genPolicyRes.body.data.documentId, 'Should return same documentId');
    recordPass('Duplicate generation within active draft lifecycle returns existing draft without creating duplicate records');

    // -------------------------------------------------------------------------
    // TEST 4: Missing Context & NEEDS_CLIENT_INPUT Handling
    // -------------------------------------------------------------------------
    console.log('[STAGE-3/4] Testing Missing Context & NEEDS_CLIENT_INPUT Detection...');
    const missingCtxRes = await makeRequest('/api/v1/ai/generate-policy', {
      method: 'POST',
      token: authorTokenA,
      body: {
        policyType: 'Vulnerability Management Policy',
        policyCode: 'POL-VUL-99',
        companyName: 'Alpha FinTech Solutions',
        industry: 'FinTech'
        // Deliberately omitted cloudProvider, identityProvider, mdmProvider, vulnerabilityTool
      }
    });

    assert.equal(missingCtxRes.status, 200);
    assert.ok(missingCtxRes.body?.data?.openPlaceholders.length > 0, 'Should detect open NEEDS_CLIENT_INPUT placeholders');
    assert.ok(
      missingCtxRes.body?.data?.openPlaceholders.some((p: string) => p.includes('NEEDS_CLIENT_INPUT')),
      'Placeholders must follow NEEDS_CLIENT_INPUT schema'
    );

    const missingCtxDoc = policyGovernanceEngine.getDocument(missingCtxRes.body.data.documentId, tenantA);
    assert.ok(missingCtxDoc);
    // Attempt publication quality gate on document with open placeholders
    missingCtxDoc.status = 'APPROVED';
    const gateResult = policyGovernanceEngine.validatePublicationQualityGate(missingCtxDoc);
    assert.equal(gateResult.passed, false, 'Publication quality gate MUST fail when NEEDS_CLIENT_INPUT items remain');
    assert.ok(
      gateResult.blockers.some(b => b.includes('NEEDS_CLIENT_INPUT')),
      'Blockers must explain unresolved client input placeholders'
    );
    recordPass('Missing organizational context inserts NEEDS_CLIENT_INPUT placeholders and blocks publication gate');

    // -------------------------------------------------------------------------
    // TEST 5: Workflow, Approval Matrix & Segregation of Duties
    // -------------------------------------------------------------------------
    console.log('[STAGE-5] Testing Approval Segregation of Duties...');
    const targetDoc = policyGovernanceEngine.getDocument(genPolicyRes.body.data.documentId, tenantA)!;

    // 5a. Author cannot approve own document
    assert.throws(
      () => {
        policyGovernanceEngine.approveDocument({
          documentId: targetDoc.id,
          actorEmail: 'lead-author@alpha.internal', // Author email
          actorRole: 'ADMIN',
          approvalComment: 'Self approval attempt'
        });
      },
      /SEGREGATION_OF_DUTIES_VIOLATION/,
      'Author cannot approve own document'
    );

    // 5b. AI agent cannot approve document
    assert.throws(
      () => {
        policyGovernanceEngine.approveDocument({
          documentId: targetDoc.id,
          actorEmail: 'ai-agent@skanda.internal',
          actorRole: 'AI_AGENT',
          approvalComment: 'Automated AI approval attempt'
        });
      },
      /UNAUTHORIZED_APPROVAL/,
      'AI Agent cannot approve governance document'
    );

    // 5c. Authorized CISO approves document
    const approvedDoc = policyGovernanceEngine.approveDocument({
      documentId: targetDoc.id,
      actorEmail: 'ciso@alpha.internal',
      actorRole: 'CISO',
      approvalComment: 'Formally approved following architecture review.'
    });
    assert.equal(approvedDoc.status, 'APPROVED');
    assert.ok(approvedDoc.versions[approvedDoc.versions.length - 1].approvedBy === 'ciso@alpha.internal');
    recordPass('Segregation of duties strictly enforced: author and AI blocked from approving; CISO authorization succeeds');

    // -------------------------------------------------------------------------
    // TEST 6: Multi-Tenant Security & Retrieval Isolation
    // -------------------------------------------------------------------------
    console.log('[STAGE-6] Testing Multi-Tenant Data Isolation...');
    const tenantBDocs = policyGovernanceEngine.getDocuments(tenantB);
    assert.ok(
      !tenantBDocs.some(d => d.id === genPolicyRes.body.data.documentId),
      'Tenant B must not see Tenant A policy documents'
    );

    const crossTenantGet = policyGovernanceEngine.getDocument(genPolicyRes.body.data.documentId, tenantB);
    assert.equal(crossTenantGet, undefined, 'Direct document lookup by wrong tenant must return undefined');
    recordPass('Multi-tenant isolation verified: tenant B cannot query or access tenant A governance documents');

    // -------------------------------------------------------------------------
    // TEST 7: Export & Draft Watermark Rendering
    // -------------------------------------------------------------------------
    console.log('[STAGE-7] Testing Export & Draft Watermark Callouts...');
    const mockConsultingDoc: any = {
      metadata: {
        documentId: 'DOC-POL-TEST',
        title: 'Enterprise Cryptography Policy',
        version: '1.0.0-DRAFT',
        status: 'DRAFT',
        documentOwner: 'ciso@alpha.internal',
        approver: 'Executive Committee',
        effectiveDate: '2026-11-24',
        classification: 'CONFIDENTIAL',
        reviewTrigger: 'ANNUAL',
        documentType: 'POLICY'
      },
      purpose: 'Governs cryptographic controls.',
      scope: {
        statement: 'All enterprise workloads.',
        inScopeLocations: ['Singapore', 'AWS ap-southeast-1'],
        inScopeSystemsAndServices: ['KMS', 'Vault'],
        documentedExclusions: []
      },
      termsAndDefinitions: [
        { term: 'KMS', definition: 'Key Management Service' },
        { term: 'AES-256', definition: 'Advanced Encryption Standard with 256-bit key' }
      ],
      revisionHistory: [
        { version: '1.0.0-DRAFT', date: '2026-11-24', summaryOfChange: 'Initial draft', preparedBy: 'Admin', approvalStatus: 'DRAFT' }
      ]
    };

    const exportedMd = enterpriseDocumentationEngine.exportToMarkdown(mockConsultingDoc);
    assert.ok(
      exportedMd.includes('⚠️ DRAFT – NOT APPROVED'),
      'Markdown export of unapproved draft must include prominent draft warning callout'
    );

    const docxBuffer = await enterpriseDocumentationEngine.exportToDocx(mockConsultingDoc);
    assert.ok(Buffer.isBuffer(docxBuffer), 'Export to DOCX must return a valid Buffer');
    assert.ok(docxBuffer.length > 1000, 'DOCX Buffer must contain valid document archive bytes');

    // Also verify export of the actual generated policy document from Test 1
    const generatedExportDoc: any = {
      metadata: {
        documentId: persistedDoc!.id,
        title: persistedDoc!.title,
        version: persistedDoc!.currentVersion,
        status: persistedDoc!.status,
        documentOwner: persistedDoc!.ownerEmail,
        approver: 'Unassigned',
        effectiveDate: new Date().toISOString().split('T')[0],
        classification: 'INTERNAL',
        reviewTrigger: 'ANNUAL',
        documentType: persistedDoc!.type
      },
      purpose: (persistedDoc!.content as any).purpose || 'Enterprise access control mandate.',
      scope: {
        statement: (persistedDoc!.content as any).scope || 'Enterprise systems.',
        inScopeLocations: ['Global'],
        inScopeSystemsAndServices: ['Microsoft Entra ID'],
        documentedExclusions: []
      },
      termsAndDefinitions: [],
      revisionHistory: [
        { version: persistedDoc!.currentVersion, date: new Date().toISOString().split('T')[0], summaryOfChange: 'Generated draft', preparedBy: persistedDoc!.authorEmail, approvalStatus: persistedDoc!.status }
      ]
    };
    const genMd = enterpriseDocumentationEngine.exportToMarkdown(generatedExportDoc);
    assert.ok(genMd.includes('⚠️ DRAFT – NOT APPROVED'), 'Generated draft markdown export must contain draft warning');
    const genDocx = await enterpriseDocumentationEngine.exportToDocx(generatedExportDoc);
    assert.ok(Buffer.isBuffer(genDocx) && genDocx.length > 1000, 'Generated draft DOCX export must be valid archive');

    recordPass('Export rendering embeds DRAFT – NOT APPROVED callout banner and produces valid DOCX package');

    console.log(`\n============================================================`);
    console.log(`ALL ${totalTests} TESTS PASSED SUCCESSFULLY! (${passedTests}/${totalTests})`);
    console.log(`============================================================\n`);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}

runTestSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
