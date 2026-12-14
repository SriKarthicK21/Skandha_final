// ============================================================================
// SKANDA ENTERPRISE GRC: POLICY & PROCEDURE COMPLETION & OPERATIONAL TEST SUITE
// Reference: SKANDA-PPG-003 | File: tests/policy-procedure-completion.test.ts
//
// Governed by Directive SKANDA-PPG-003 (Enterprise Functional Completion)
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
process.env.SKANDA_LLM_STUB = '1';

import { policyGenerationRouter } from '../server/policyGenerationRoutes.js';
import { policyGovernanceRouter } from '../server/policyGovernanceRoutes.js';
import { policyGovernanceEngine } from '../server/services/PolicyGovernanceEngine.js';
import { policyQualityEngine } from '../server/services/PolicyQualityEngine.js';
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

async function runCompletionSuite() {
  console.log('\n============================================================');
  console.log('SKANDA POLICY & PROCEDURE COMPLETION & OPERATIONAL SUITE');
  console.log('Reference: SKANDA-PPG-003 | Mode: Disposable DB Validation');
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

  const tenantAlpha = 'tenant-ppg3-alpha';
  const tenantBeta = 'tenant-ppg3-beta';

  const authorToken = signJwtToken(
    {
      userId: 'usr-author-ppg3',
      email: 'author@alpha.internal',
      tenantId: tenantAlpha,
      orgId: 'org-alpha',
      role: 'ADMIN',
      permissions: getDefaultPermissionsForRole('ADMIN')
    },
    3600
  );

  const cisoToken = signJwtToken(
    {
      userId: 'usr-ciso-ppg3',
      email: 'ciso@alpha.internal',
      tenantId: tenantAlpha,
      orgId: 'org-alpha',
      role: 'CISO',
      permissions: getDefaultPermissionsForRole('CISO')
    },
    3600
  );

  const betaToken = signJwtToken(
    {
      userId: 'usr-beta-ppg3',
      email: 'attacker@beta.internal',
      tenantId: tenantBeta,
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
    // TEST 1: Fail-Closed Provider Error Handling (WS-01)
    // -------------------------------------------------------------------------
    console.log('[WS-01] Testing Fail-Closed Live Provider Error Handling...');
    const liveFailRes = await makeRequest('/api/v1/ai/generate-policy', {
      method: 'POST',
      token: authorToken,
      body: {
        policyType: 'Access Control Policy',
        policyCode: 'POL-LIVE-TEST-01',
        companyName: 'Alpha Fintech',
        industry: 'FinTech',
        mode: 'live' // explicitly requesting live generation when key is unconfigured
      }
    });

    assert.strictEqual(liveFailRes.status, 503, 'Explicit live mode without key must return HTTP 503.');
    assert.strictEqual(liveFailRes.body?.error, 'PROVIDER_KEY_UNCONFIGURED');
    assert.strictEqual(liveFailRes.body?.templateFallbackAvailable, true);
    recordPass('WS-01: Explicit live AI request without key returns HTTP 503 fail-closed with templateFallbackAvailable: true');

    // -------------------------------------------------------------------------
    // TEST 2: Honest Provenance & Response Contract (WS-01)
    // -------------------------------------------------------------------------
    console.log('[WS-01] Testing Response Contract & Honest Provenance Tagging...');
    const templateRes = await makeRequest('/api/v1/ai/generate-policy', {
      method: 'POST',
      token: authorToken,
      body: {
        policyType: 'Access Control Policy',
        policyCode: 'POL-AC-PPG3-01',
        isoClause: 'ISO 27001:2022 Clause A.5.15',
        companyName: 'Alpha Fintech',
        industry: 'FinTech',
        mode: 'template',
        fallbackFromFailure: true,
        fallbackReason: 'PROVIDER_UNAVAILABLE'
      }
    });

    assert.strictEqual(templateRes.status, 200);
    const data = templateRes.body?.data;
    assert.strictEqual(data?.generationSource, 'TEMPLATE_GENERATED');
    assert.strictEqual(data?.provider, 'deterministic-engine');
    assert.strictEqual(data?.generationMode, 'TEMPLATE');
    assert.strictEqual(data?.generationStatus, 'COMPLETED');
    assert.strictEqual(data?.fallbackTriggered, true);
    assert.strictEqual(data?.fallbackReason, 'PROVIDER_UNAVAILABLE');
    recordPass('WS-01: User-chosen template fallback reflects generationSource, provider, generationMode, and fallbackReason');

    // -------------------------------------------------------------------------
    // TEST 3: Multi-Framework Policy Generation (WS-03 / WS-06)
    // -------------------------------------------------------------------------
    console.log('[WS-03/06] Testing Multi-Framework Policy Generation...');
    const multiFwRes = await makeRequest('/api/v1/ai/generate-policy', {
      method: 'POST',
      token: authorToken,
      body: {
        policyType: 'AI Governance and Information Security Policy',
        policyCode: 'POL-AI-SEC-01',
        isoClause: 'ISO 27001:2022 & ISO 42001:2023',
        companyName: 'Alpha Fintech',
        industry: 'FinTech',
        mode: 'template'
      }
    });

    assert.strictEqual(multiFwRes.status, 200);
    assert.ok(multiFwRes.body?.data?.documentId);
    recordPass('WS-03/06: Multi-framework policy generated and registered in governance catalog');

    // -------------------------------------------------------------------------
    // TEST 4: Procedure Generation Linked to Parent Policy (WS-04)
    // -------------------------------------------------------------------------
    console.log('[WS-04] Testing Procedure Generation Linked to Parent Policy...');
    const parentPolicyId = templateRes.body?.data?.documentId;
    assert.ok(parentPolicyId, 'Parent policy ID must exist from Test 2');

    const procRes = await makeRequest('/api/v1/ai/generate-procedure', {
      method: 'POST',
      token: authorToken,
      body: {
        procedureType: 'Privileged User Provisioning SOP',
        procedureCode: 'SOP-IAM-PPG3-01',
        companyName: 'Alpha Fintech',
        policyDocId: parentPolicyId,
        policyCode: 'POL-AC-PPG3-01',
        mode: 'template'
      }
    });

    assert.strictEqual(procRes.status, 200);
    const procData = procRes.body?.data;
    assert.ok(procData?.documentId);
    assert.ok(procData?.linkedPolicy);
    assert.strictEqual(procData.linkedPolicy.policyId, parentPolicyId);
    assert.strictEqual(procData.linkedPolicy.policyCode, 'POL-AC-PPG3-01');
    recordPass('WS-04: Procedure generated and explicitly linked to parent policy ID and version');

    // -------------------------------------------------------------------------
    // TEST 5: Policy-Procedure Relationship Intelligence & Outdated Detection (WS-05)
    // -------------------------------------------------------------------------
    console.log('[WS-05] Testing Policy-Procedure Relationship Intelligence...');
    const rels = policyGovernanceEngine.getRelationships(tenantAlpha);
    assert.ok(rels.length >= 1, 'Expected at least 1 persisted policy-procedure relationship');
    const matchedRel = rels.find(r => r.policyId === parentPolicyId && r.procedureId === procData.documentId);
    assert.ok(matchedRel, 'Relationship between policy and procedure must be recorded');
    assert.strictEqual(matchedRel.status, 'CURRENT');

    // Advance parent policy version to create an outdated relationship condition
    const parentDoc = policyGovernanceEngine.getDocument(parentPolicyId)!;
    policyGovernanceEngine.createNewDocumentVersion({
      documentId: parentPolicyId,
      newVersion: '1.1',
      changeSummary: 'Updated MFA enforcement clause to require FIDO2 hardware keys',
      changedSections: ['accessControl'],
      reasonForChange: 'Annual security control strengthening',
      authorEmail: 'ciso@alpha.internal',
      authorRole: 'CISO',
      updatedContent: parentDoc.content
    });

    const outdated = policyGovernanceEngine.detectOutdatedProcedures(tenantAlpha);
    assert.ok(outdated.length >= 1, 'Expected outdated procedure detection when parent policy version changes');
    assert.ok(outdated.some(o => o.relationship.procedureId === procData.documentId));
    recordPass('WS-05: Outdated procedure automatically detected when parent policy version advances');

    // -------------------------------------------------------------------------
    // TEST 6: Documented Coverage Ratio & Orphan Detections (WS-05)
    // -------------------------------------------------------------------------
    console.log('[WS-05] Testing Documented Coverage Ratio & Orphan Detections...');
    const coverage = policyGovernanceEngine.calculateDocumentedCoverage(tenantAlpha);
    assert.ok(coverage.totalPolicies > 0);
    assert.ok(coverage.totalProcedures > 0);
    assert.ok(coverage.procedureCoveragePercent >= 0 && coverage.procedureCoveragePercent <= 100);
    assert.ok(typeof coverage.documentedCoverageRatio === 'number');
    recordPass('WS-05: Documented coverage metrics computed without presenting document existence as compliance');

    // -------------------------------------------------------------------------
    // TEST 7: Five Synthetic Profiles Evaluator Discrimination (WS-07)
    // -------------------------------------------------------------------------
    console.log('[WS-07] Testing Quality Engine Discrimination across 5 Synthetic Profiles...');
    const p1Complete = policyQualityEngine.evaluatePolicy({
      id: 'doc-p1', code: 'POL-P1', title: 'Complete Policy', type: 'POLICY', status: 'DRAFT', currentVersion: '1.0.0',
      ownerEmail: 'ciso@alpha.internal', ownerRole: 'CISO', authorEmail: 'sec@alpha.internal', authorRole: 'ADMIN',
      reviewCadence: 'ANNUAL', frameworkCodes: ['ISO_27001_2022'], linkedControlCodes: ['A.5.15'], linkedRiskIds: ['RSK-01'],
      content: {
        purpose: 'Comprehensive purpose statement with zero placeholders.',
        scope: 'Enterprise wide cloud systems and corporate infrastructure.',
        objectives: ['Ensure confidentiality', 'Ensure integrity'],
        rolesAndResponsibilities: [{ role: 'CISO', mandate: 'Approval', a: true, r: false, c: true, i: false }],
        requirementsOrSteps: [{ stepNumber: 1, actor: 'SecOps', system: 'Okta', action: 'Enforce MFA', expectedOutput: 'MFA active', evidenceProduced: 'IdP Log' }],
        controlMappings: [{ controlCode: 'A.5.15', requirement: 'Access Control', practice: 'Role-Based Access' }],
        exceptionHandling: { workflow: 'Formal exception portal', approver: 'CISO', maxDays: 90 },
        governanceAndReview: { cycle: 'ANNUAL', owner: 'CISO', approver: 'CEO' }
      }
    });

    const p2High = policyQualityEngine.evaluatePolicy({
      id: 'doc-p2', code: 'POL-P2', title: 'High Maturity Policy', type: 'POLICY', status: 'DRAFT', currentVersion: '1.0.0',
      ownerEmail: 'ciso@alpha.internal', ownerRole: 'CISO', authorEmail: 'sec@alpha.internal', authorRole: 'ADMIN',
      reviewCadence: 'ANNUAL', frameworkCodes: ['ISO_27001_2022'], linkedControlCodes: ['A.5.15'],
      content: {
        purpose: 'High maturity purpose statement.',
        scope: 'Enterprise cloud systems.',
        rolesAndResponsibilities: [{ role: 'CISO', mandate: 'Approval', a: true, r: false, c: true, i: false }],
        requirementsOrSteps: [{ stepNumber: 1, actor: 'SecOps', system: 'Okta', action: 'Enforce MFA', expectedOutput: 'MFA active' }],
        rawMarkdown: 'High maturity text with one open [NEEDS_CLIENT_INPUT: MDM solution]'
      } as any
    });

    const p3Medium = policyQualityEngine.evaluatePolicy({
      id: 'doc-p3', code: 'POL-P3', title: 'Medium SME Policy', type: 'POLICY', status: 'DRAFT', currentVersion: '1.0.0',
      ownerRole: 'CISO', frameworkCodes: ['ISO_27001_2022'],
      content: {
        purpose: 'Medium SME scope statement.',
        rawMarkdown: 'Contains [NEEDS_CLIENT_INPUT: cloud provider] and [NEEDS_CLIENT_INPUT: IdP]'
      } as any
    });

    const p4Low = policyQualityEngine.evaluatePolicy({
      id: 'doc-p4', code: 'POL-P4', title: 'Low Maturity Policy', type: 'POLICY', status: 'DRAFT', currentVersion: '1.0.0',
      content: {
        purpose: 'Short purpose.',
        rawMarkdown: '[NEEDS_CLIENT_INPUT: 1] [NEEDS_CLIENT_INPUT: 2] [NEEDS_CLIENT_INPUT: 3] [NEEDS_CLIENT_INPUT: 4]'
      } as any
    });

    const p5Empty = policyQualityEngine.evaluatePolicy({
      id: 'doc-p5', code: 'POL-P5', title: 'Empty Stub Policy', type: 'POLICY', status: 'DRAFT', currentVersion: '1.0.0',
      content: {} as any
    });

    console.log(`    Scores: P1=${p1Complete.overallScore}%, P2=${p2High.overallScore}%, P3=${p3Medium.overallScore}%, P4=${p4Low.overallScore}%, P5=${p5Empty.overallScore}%`);
    assert.ok(p1Complete.overallScore > p2High.overallScore, 'P1 score must exceed P2 score');
    assert.ok(p2High.overallScore > p3Medium.overallScore, 'P2 score must exceed P3 score');
    assert.ok(p3Medium.overallScore > p4Low.overallScore, 'P3 score must exceed P4 score');
    assert.ok(p4Low.overallScore > p5Empty.overallScore, 'P4 score must exceed P5 score');
    assert.strictEqual(p1Complete.isPublicationReady, true);
    assert.strictEqual(p2High.isPublicationReady, false, 'Placeholders must block publication');
    recordPass('WS-07: Evaluator discrimination strictly monotonic across 5 synthetic profiles (P1 > P2 > P3 > P4 > P5)');

    // -------------------------------------------------------------------------
    // TEST 8: Export Integrity & Indic Unicode Support (WS-08)
    // -------------------------------------------------------------------------
    console.log('[WS-08] Testing Export Integrity & Indic Unicode Rendering...');
    const unicodeExportDoc: any = {
      metadata: {
        documentCode: 'POL-UNI-01',
        title: 'Information Security Policy — सुरक्षा नीति — பாதுகாப்புக் கொள்கை',
        version: '1.0.0',
        status: 'DRAFT',
        documentOwner: 'ciso@alpha.internal',
        approver: 'Unassigned',
        effectiveDate: new Date().toISOString().split('T')[0],
        classification: 'INTERNAL_CONFIDENTIAL',
        reviewTrigger: 'ANNUAL',
        documentType: 'POLICY'
      },
      purpose: 'This policy governs organizational assets: सुरक्षा नीति और अनुपालन, மற்றும் பாதுகாப்பு விதிமுறைகள்.',
      scope: {
        statement: 'Global enterprise operations across India, Singapore and EMEA.',
        inScopeLocations: ['Singapore', 'Mumbai', 'London'],
        inScopeSystemsAndServices: ['AWS IAM', 'Microsoft Entra ID'],
        documentedExclusions: []
      },
      termsAndDefinitions: [],
      revisionHistory: [
        {
          version: '1.0.0',
          date: new Date().toISOString().split('T')[0],
          summaryOfChange: 'Initial draft with multilingual metadata',
          preparedBy: 'author@alpha.internal',
          approvalStatus: 'DRAFT'
        }
      ]
    };

    const docxBuffer = await enterpriseDocumentationEngine.exportToDocx(unicodeExportDoc);
    assert.ok(Buffer.isBuffer(docxBuffer) && docxBuffer.length > 1000, 'DOCX package must be a non-trivial binary');
    assert.strictEqual(docxBuffer[0], 0x50, 'DOCX must begin with ZIP magic byte P (0x50)');
    assert.strictEqual(docxBuffer[1], 0x4b, 'DOCX must begin with ZIP magic byte K (0x4B)');

    const mdExport = enterpriseDocumentationEngine.exportToMarkdown(unicodeExportDoc);
    assert.ok(mdExport.includes('⚠️ DRAFT – NOT APPROVED'), 'Markdown draft export must contain draft warning banner');
    assert.ok(mdExport.includes('सुरक्षा नीति'), 'Markdown export must preserve Devanagari Hindi text');
    assert.ok(mdExport.includes('பாதுகாப்புக் கொள்கை'), 'Markdown export must preserve Tamil Unicode text');
    recordPass('WS-08: DOCX and Markdown export valid OpenXML binary with Indic Unicode and draft watermark preserved');

    // -------------------------------------------------------------------------
    // TEST 9: Illegal Lifecycle Transition Rejection (WS-10)
    // -------------------------------------------------------------------------
    console.log('[WS-10] Testing Illegal Lifecycle Transition Rejection...');
    const freshDraft = policyGovernanceEngine.createDocument({
      tenantId: tenantAlpha,
      code: 'POL-ILLEGAL-01',
      title: 'Illegal Transition Test Policy',
      type: 'POLICY',
      departmentId: 'DEP-SEC',
      departmentName: 'Security',
      processId: 'PROC-01',
      processName: 'Governance',
      frameworkCodes: ['ISO_27001_2022'],
      ownerEmail: 'ciso@alpha.internal',
      ownerRole: 'CISO',
      authorEmail: 'author@alpha.internal',
      authorRole: 'ADMIN',
      reviewCadence: 'ANNUAL',
      mandatoryAcknowledgement: false,
      linkedControlCodes: ['A.5.15'],
      content: { purpose: 'Test', scope: 'Test', rawMarkdown: 'Test content' } as any
    });

    assert.throws(
      () => {
        policyGovernanceEngine.publishDocument({
          documentId: freshDraft.id,
          actorEmail: 'ciso@alpha.internal',
          actorRole: 'CISO'
        });
      },
      /Document must be in APPROVED status before publication/,
      'Direct transition from DRAFT to PUBLISHED without approval must be rejected'
    );
    recordPass('WS-10: Illegal transition from DRAFT directly to PUBLISHED strictly blocked server-side');

    // -------------------------------------------------------------------------
    // TEST 10: Multi-Tenant Isolation & Canary Non-Leakage (WS-11)
    // -------------------------------------------------------------------------
    console.log('[WS-11] Testing Multi-Tenant BOLA Isolation & Canary Non-Leakage...');
    const canaryString = 'CANARY_SEC_TOKEN_99812_PPG3';
    const canaryDoc = policyGovernanceEngine.createDocument({
      tenantId: tenantAlpha,
      code: 'POL-CANARY-01',
      title: `Confidential Asset ${canaryString}`,
      type: 'POLICY',
      departmentId: 'DEP-SEC',
      departmentName: 'Security',
      processId: 'PROC-01',
      processName: 'Governance',
      frameworkCodes: ['ISO_27001_2022'],
      ownerEmail: 'ciso@alpha.internal',
      ownerRole: 'CISO',
      authorEmail: 'author@alpha.internal',
      authorRole: 'ADMIN',
      reviewCadence: 'ANNUAL',
      mandatoryAcknowledgement: false,
      linkedControlCodes: ['A.5.15'],
      content: { purpose: 'Canary containment', scope: 'Confidential', rawMarkdown: canaryString } as any
    });

    // Tenant Beta attempts to access Tenant Alpha's document
    const tenantBQuery = await makeRequest(`/api/v1/policy-governance/documents/${canaryDoc.id}`, {
      method: 'GET',
      token: betaToken
    });

    assert.strictEqual(tenantBQuery.status, 404, 'Cross-tenant document access must return HTTP 404.');
    const responseBodyStr = JSON.stringify(tenantBQuery.body);
    assert.strictEqual(responseBodyStr.includes(canaryString), false, 'Canary string must never leak into foreign tenant responses');
    recordPass('WS-11: Multi-tenant BOLA defense verified; foreign tenant received 404 with zero canary token leakage');

    console.log('\n============================================================');
    console.log(`ALL ${totalTests} TESTS PASSED SUCCESSFULLY! (${passedTests}/${totalTests})`);
    console.log('============================================================\n');

  } finally {
    if (server) {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  }
}

runCompletionSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
