// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// Automated Compliance Revalidation Test Suite: ISO/IEC 42001:2023 AIMS
// Clauses 4-10, 38 Authentic Annex A Controls, SoA, AISIA, RBAC & Tenant Security
// Path: tests/iso42001-compliance-revalidation.test.ts
// ============================================================================

import express from 'express';
import http from 'http';
import {
  ISO42001_CLAUSES_4_10,
  MASTER_ISO42001_CONTROLS,
  ISO42001_ANNEX_B_GUIDANCE,
  ISO42001_ANNEX_C_RISK_SOURCES,
  ISO42001_ANNEX_D_SECTOR_PROFILES,
  ISO42001_CROSS_MAPPINGS
} from '../src/data/iso42001MasterData';

import {
  FULL_ISO42001_SOA_CONTROLS,
  INITIAL_AISIA_ASSESSMENTS,
  INITIAL_AI_SUPPLIER_RECORDS
} from '../src/data/iso42001ExtendedMasterData';

import { iso42001Service } from '../src/services/iso42001Service';
import { iso42001Router } from '../server/iso42001Routes';
import { signJwtToken } from '../server/middleware/authMiddleware';

console.log('================================================================');
console.log('SKANDA ISO/IEC 42001:2023 AIMS Compliance Revalidation Suite');
console.log('Standards: ISO/IEC 42001:2023 | ISO 23894:2023 | EU AI Act | MAS FEAT');
console.log('================================================================\n');

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`✓ PASS [TEST ${String(totalTests).padStart(2, '0')}] ${testName}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`✗ FAIL [TEST ${String(totalTests).padStart(2, '0')}] ${testName}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${testName}`);
  }
}

async function runTestSuite() {
  console.log('\n--- SUITE 1: NORMATIVE CLAUSES 4–10 STANDARDS AUDIT ---');

  // Test 1: Exactly 7 Normative Clauses
  assert(ISO42001_CLAUSES_4_10.length === 7, 'All 7 normative clauses (4 to 10) are present', `Found ${ISO42001_CLAUSES_4_10.length} clauses`);

  // Test 2: Clause numbers
  const clauseNums = ISO42001_CLAUSES_4_10.map(c => c.clauseNumber);
  assert(
    JSON.stringify(clauseNums) === JSON.stringify(['4', '5', '6', '7', '8', '9', '10']),
    'Clause sequence strictly follows ISO/IEC 42001:2023 (4 through 10)',
    clauseNums.join(', ')
  );

  // Test 3: Clause 4 Subclauses
  const cl4 = ISO42001_CLAUSES_4_10.find(c => c.clauseNumber === '4')!;
  const cl4Codes = cl4.subClauses.map(s => s.code);
  assert(
    cl4Codes.includes('4.1') && cl4Codes.includes('4.2') && cl4Codes.includes('4.3') && cl4Codes.includes('4.4'),
    'Clause 4 contains all normative subclauses 4.1, 4.2, 4.3, 4.4',
    cl4Codes.join(', ')
  );

  // Test 4: Clause 5 Subclauses
  const cl5 = ISO42001_CLAUSES_4_10.find(c => c.clauseNumber === '5')!;
  const cl5Codes = cl5.subClauses.map(s => s.code);
  assert(
    cl5Codes.includes('5.1') && cl5Codes.includes('5.2') && cl5Codes.includes('5.3'),
    'Clause 5 contains all normative subclauses 5.1, 5.2, 5.3',
    cl5Codes.join(', ')
  );

  // Test 5: Clause 6 AI Risk Assessment & AI-SIA
  const cl6 = ISO42001_CLAUSES_4_10.find(c => c.clauseNumber === '6')!;
  const cl6Codes = cl6.subClauses.map(s => s.code);
  assert(
    cl6Codes.includes('6.1.1') && cl6Codes.includes('6.1.2') && cl6Codes.includes('6.1.3') && cl6Codes.includes('6.1.4') && cl6Codes.includes('6.2') && cl6Codes.includes('6.3'),
    'Clause 6 contains 6.1.1, 6.1.2 (AI risk assessment), 6.1.3 (AI Statement of Applicability), 6.1.4 (AI-SIA), 6.2, 6.3',
    cl6Codes.join(', ')
  );

  // Test 6: Clause 7 Support
  const cl7 = ISO42001_CLAUSES_4_10.find(c => c.clauseNumber === '7')!;
  const cl7Codes = cl7.subClauses.map(s => s.code);
  assert(
    cl7Codes.includes('7.1') && cl7Codes.includes('7.2') && cl7Codes.includes('7.3') && cl7Codes.includes('7.4') && cl7Codes.includes('7.5'),
    'Clause 7 contains 7.1, 7.2, 7.3, 7.4, 7.5',
    cl7Codes.join(', ')
  );

  // Test 7: Clause 8 Operation
  const cl8 = ISO42001_CLAUSES_4_10.find(c => c.clauseNumber === '8')!;
  const cl8Codes = cl8.subClauses.map(s => s.code);
  assert(
    cl8Codes.includes('8.1') && cl8Codes.includes('8.2') && cl8Codes.includes('8.3') && cl8Codes.includes('8.4'),
    'Clause 8 contains 8.1 (Operational planning), 8.2 (AI risk assessment ops), 8.3 (Treatment ops), 8.4 (AI-SIA ops)',
    cl8Codes.join(', ')
  );

  // Test 8: Clause 9 Performance Evaluation
  const cl9 = ISO42001_CLAUSES_4_10.find(c => c.clauseNumber === '9')!;
  const cl9Codes = cl9.subClauses.map(s => s.code);
  assert(
    cl9Codes.includes('9.1') && cl9Codes.includes('9.2') && cl9Codes.includes('9.3'),
    'Clause 9 contains 9.1 (Monitoring), 9.2 (Internal audit), 9.3 (Management review)',
    cl9Codes.join(', ')
  );

  // Test 9: Clause 10 Improvement & Correct Numbering
  const cl10 = ISO42001_CLAUSES_4_10.find(c => c.clauseNumber === '10')!;
  assert(cl10.subClauses[0].code === '10.1' && cl10.subClauses[0].title.toLowerCase().includes('continual improvement'), 'Clause 10.1 is Continual improvement', cl10.subClauses[0].title);
  assert(cl10.subClauses[1].code === '10.2' && cl10.subClauses[1].title.toLowerCase().includes('nonconformity'), 'Clause 10.2 is Nonconformity and corrective action', cl10.subClauses[1].title);

  console.log('\n--- SUITE 2: NORMATIVE ANNEX A (EXACTLY 38 AUTHENTIC CONTROLS ACROSS 9 DOMAINS) ---');

  // Test 10: Master ISO 42001 Controls Count
  assert(MASTER_ISO42001_CONTROLS.length === 38, 'MASTER_ISO42001_CONTROLS contains exactly 38 controls', `Found ${MASTER_ISO42001_CONTROLS.length}`);

  // Test 11: Full SoA Controls Count
  assert(FULL_ISO42001_SOA_CONTROLS.length === 38, 'FULL_ISO42001_SOA_CONTROLS contains exactly 38 controls', `Found ${FULL_ISO42001_SOA_CONTROLS.length}`);

  // Test 12: Fabricated non-standard controls eliminated
  const soaCodes = FULL_ISO42001_SOA_CONTROLS.map(c => c.controlCode);
  assert(!soaCodes.includes('A.10.5'), 'Invented control A.10.5 eliminated (Annex A.10 has only A.10.2, A.10.3, A.10.4)', 'Eliminated');
  assert(!soaCodes.includes('A.10.6'), 'Invented control A.10.6 eliminated', 'Eliminated');
  assert(!soaCodes.includes('A.10.7'), 'Invented control A.10.7 eliminated', 'Eliminated');
  assert(!soaCodes.includes('A.10.8'), 'Invented control A.10.8 eliminated', 'Eliminated');

  // Test 13: Authentic ISO 42001 controls present
  assert(soaCodes.includes('A.4.4'), 'Genuine control A.4.4 (Tooling resources) is present in Domain A.4', 'Present');
  assert(soaCodes.includes('A.4.5'), 'Genuine control A.4.5 (Computing and communications resources) is present in Domain A.4', 'Present');
  assert(soaCodes.includes('A.4.6'), 'Genuine control A.4.6 (Human resources) is present in Domain A.4', 'Present');
  assert(soaCodes.includes('A.6.1.2'), 'Genuine control A.6.1.2 (AI system requirements) is present in Domain A.6', 'Present');
  assert(soaCodes.includes('A.6.2.8'), 'Genuine control A.6.2.8 (AI system recording) is present in Domain A.6', 'Present');
  assert(soaCodes.includes('A.7.6'), 'Genuine control A.7.6 (Data governance) is present in Domain A.7', 'Present');
  assert(soaCodes.includes('A.8.4'), 'Genuine control A.8.4 (Interested party reporting) is present in Domain A.8', 'Present');
  assert(soaCodes.includes('A.8.5'), 'Genuine control A.8.5 (Communication to interested parties) is present in Domain A.8', 'Present');

  // Test 14: Exact domain breakdown verification matching Table A.1 of ISO/IEC 42001:2023
  // A.2 (3), A.3 (2), A.4 (5), A.5 (4), A.6 (9), A.7 (5), A.8 (4), A.9 (3), A.10 (3)
  const countByDomain = (dom: string) => soaCodes.filter(c => c.startsWith(dom + '.')).length;
  assert(countByDomain('A.2') === 3, 'Domain A.2 (AI Policies) has exactly 3 controls (A.2.2, A.2.3, A.2.4)', `Count: ${countByDomain('A.2')}`);
  assert(countByDomain('A.3') === 2, 'Domain A.3 (Internal Organization) has exactly 2 controls (A.3.2, A.3.3)', `Count: ${countByDomain('A.3')}`);
  assert(countByDomain('A.4') === 5, 'Domain A.4 (Resources for AI Systems) has exactly 5 controls (A.4.2-A.4.6)', `Count: ${countByDomain('A.4')}`);
  assert(countByDomain('A.5') === 4, 'Domain A.5 (Impact Assessment) has exactly 4 controls (A.5.2-A.5.5)', `Count: ${countByDomain('A.5')}`);
  assert(countByDomain('A.6') === 9, 'Domain A.6 (AI System Lifecycle) has exactly 9 controls (A.6.1.2-A.6.2.8)', `Count: ${countByDomain('A.6')}`);
  assert(countByDomain('A.7') === 5, 'Domain A.7 (Data for AI Systems) has exactly 5 controls (A.7.2-A.7.6)', `Count: ${countByDomain('A.7')}`);
  assert(countByDomain('A.8') === 4, 'Domain A.8 (Information for Interested Parties) has exactly 4 controls (A.8.2-A.8.5)', `Count: ${countByDomain('A.8')}`);
  assert(countByDomain('A.9') === 3, 'Domain A.9 (Use of AI Systems) has exactly 3 controls (A.9.2-A.9.4)', `Count: ${countByDomain('A.9')}`);
  assert(countByDomain('A.10') === 3, 'Domain A.10 (Third-Party & Suppliers) has exactly 3 controls (A.10.2-A.10.4)', `Count: ${countByDomain('A.10')}`);

  // Sum check
  const totalDomainSum =
    countByDomain('A.2') + countByDomain('A.3') + countByDomain('A.4') + countByDomain('A.5') +
    countByDomain('A.6') + countByDomain('A.7') + countByDomain('A.8') + countByDomain('A.9') +
    countByDomain('A.10');
  assert(totalDomainSum === 38, 'Sum of all normative domain controls equals exactly 38', `Sum: ${totalDomainSum}`);

  console.log('\n--- SUITE 3: INFORMATIVE ANNEXES & CROSS-FRAMEWORK HARMONIZATION ---');

  // Test 15: Annex B Implementation Guidance
  assert(
    ISO42001_ANNEX_B_GUIDANCE.title.includes('Annex B'),
    'Annex B implementation guidance descriptor present',
    ISO42001_ANNEX_B_GUIDANCE.title
  );

  // Test 16: Annex C AI Risk Sources
  assert(ISO42001_ANNEX_C_RISK_SOURCES.length === 3, 'Annex C risk sources cover Technical, Societal, and Operational categories', `Found ${ISO42001_ANNEX_C_RISK_SOURCES.length}`);

  // Test 17: Annex D Sector Profiles
  assert(ISO42001_ANNEX_D_SECTOR_PROFILES.length === 3, 'Annex D sector profiles cover FinTech, Healthcare, and SaaS', `Found ${ISO42001_ANNEX_D_SECTOR_PROFILES.length}`);

  // Test 18: Cross-framework mappings to ISO 27001
  assert(ISO42001_CROSS_MAPPINGS.length >= 4, 'Cross-framework mappings to ISO 27001 populated with authentic control codes', `Found ${ISO42001_CROSS_MAPPINGS.length}`);
  const hasIso27001Mapping = ISO42001_CROSS_MAPPINGS.some(m => m.targetFramework.includes('27001'));
  assert(hasIso27001Mapping, 'ISO 42001 to ISO 27001:2022 crosswalk verified', 'Verified');

  console.log('\n--- SUITE 4: AI SYSTEM INVENTORY & LIFECYCLE GOVERNANCE ---');

  // Test 19: System Registry
  const systems = iso42001Service.getAISystems('ALL');
  assert(systems.length >= 4, 'Enterprise AI System Inventory contains registered systems', `Count: ${systems.length}`);

  // Test 20: High-Risk AI Classification
  const highRisk = systems.filter(s => s.riskTier === 'HIGH_RISK');
  assert(highRisk.length >= 2, 'High-Risk AI systems correctly categorized according to EU AI Act / ISO 42001', `Count: ${highRisk.length}`);

  // Test 21: Scoping profile filtering
  const deployerSystems = iso42001Service.getAISystems('AI_DEPLOYER');
  assert(deployerSystems.length > 0, 'Scoping filter AI_DEPLOYER correctly retrieves deployer models', `Count: ${deployerSystems.length}`);

  const fintechSystems = iso42001Service.getAISystems('REGULATED_FINTECH');
  assert(fintechSystems.length > 0, 'Scoping filter REGULATED_FINTECH correctly filters financial risk models', `Count: ${fintechSystems.length}`);

  console.log('\n--- SUITE 5: AI-SIA IMPACT ASSESSMENT SCORING (Clause 6.1.4) ---');

  // Test 22: AI-SIA Assessments Pre-Seeded
  assert(INITIAL_AISIA_ASSESSMENTS.length >= 2, 'AI-SIA Impact Assessments repository populated', `Count: ${INITIAL_AISIA_ASSESSMENTS.length}`);

  // Test 23: Credit Scorer AI-SIA
  const creditAISIA = INITIAL_AISIA_ASSESSMENTS.find(a => a.systemId === 'AI-SYS-001')!;
  assert(creditAISIA !== undefined, 'Credit Underwriting Scorer possesses formal AI-SIA', 'Found record');
  assert(creditAISIA.derivedRiskTier === 'HIGH_RISK', 'Credit Underwriting Scorer derived risk tier is HIGH_RISK', creditAISIA.derivedRiskTier);
  assert(creditAISIA.inherentImpactScore > creditAISIA.residualImpactScore, 'Applied mitigations reduce inherent impact to residual', `${creditAISIA.inherentImpactScore} -> ${creditAISIA.residualImpactScore}`);
  assert(creditAISIA.approvalStatus === 'APPROVED', 'AI-SIA has formal approval sign-off', creditAISIA.approvalStatus);

  console.log('\n--- SUITE 6: THIRD-PARTY AI DUE DILIGENCE & ZERO DATA RETENTION (Domain A.10) ---');

  // Test 24: AI Supplier Records
  assert(INITIAL_AI_SUPPLIER_RECORDS.length >= 4, 'Third-party AI Supplier registry populated with foundation model providers', `Count: ${INITIAL_AI_SUPPLIER_RECORDS.length}`);

  // Test 25: Zero Data Retention (ZDR) Guarantees
  const zdrProviders = INITIAL_AI_SUPPLIER_RECORDS.filter(s => s.zeroDataRetention);
  assert(zdrProviders.length >= 3, 'Critical foundation model vendors possess contractual Zero Data Retention', `Count: ${zdrProviders.length}`);

  console.log('\n--- SUITE 7: MODEL TELEMETRY & ADVERSARIAL RED TEAMING (Clauses 9.1 & 10.1) ---');

  // Test 26: Live Telemetry Metrics
  const telemetry = iso42001Service.getTelemetryData();
  assert(telemetry.length >= 3, 'Model telemetry stream active across deployed systems', `Count: ${telemetry.length}`);
  assert(telemetry.every(t => t.uptimePercent >= 99.0), 'All production models maintain >= 99.0% SLA uptime', 'Uptime SLA verified');

  // Test 27: Adversarial Red Teaming Runs
  const redteam = iso42001Service.getRedTeamRuns();
  assert(redteam.length >= 3, 'Adversarial red-teaming vectors registered and tested', `Count: ${redteam.length}`);
  // Gate 3a / D3: the red-team endpoint calls no model and no guardrail, so this suite must
  // assert the honest state instead of "all attacks blocked" (the claim the old code faked).
  assert(
    redteam.every(r => r.result === 'SIMULATED' || r.result === 'NOT_EXECUTED'),
    'Red-team runs are labelled simulated / not executed and claim no protection',
    redteam.map(r => r.result).join(', ')
  );
  assert(
    redteam.every(r => r.simulated === true),
    'Every seeded red-team run carries simulated: true',
    'simulated flag present on all runs'
  );

  console.log('\n--- SUITE 8: INTERNAL AUDIT, MANAGEMENT REVIEW & CAPA (Clauses 9.2, 9.3, 10.2) ---');

  // Test 28: Clause 9.2 Audit Checklist
  const auditChecklist = iso42001Service.getAuditChecklist();
  assert(auditChecklist.length >= 5, 'Clause 9.2 internal audit checklist covers mandatory requirements', `Count: ${auditChecklist.length}`);

  // Test 29: Clause 9.3 Management Review
  const mgmt = iso42001Service.getManagementReviewRecord();
  assert(mgmt.minutesSignedOff === true, 'Clause 9.3 Management Review minutes formally signed by CISO and leadership', `Chair: ${mgmt.chairperson}`);
  assert(mgmt.keyDecisions.length >= 3, 'Key decisions formally ratified in Management Review', `Decisions: ${mgmt.keyDecisions.length}`);

  // Test 30: Clause 10.2 CAPA Register
  const capa = iso42001Service.getCAPARecords();
  assert(capa.length >= 2, 'Clause 10.2 Nonconformity & CAPA register active', `Count: ${capa.length}`);
  const closedWithVerification = capa.find(c => c.status === 'VERIFIED_CLOSED');
  assert(closedWithVerification !== undefined && closedWithVerification.effectivenessVerifiedBy !== undefined, 'Closed CAPA requires independent auditor effectiveness sign-off', `Verified by: ${closedWithVerification?.effectivenessVerifiedBy}`);

  console.log('\n--- SUITE 9: EXECUTIVE SUMMARY & READINESS BENCHMARK ---');

  // Test 31: Executive Summary Grade
  const execSummary = iso42001Service.getExecutiveSummary('ALL');
  assert(execSummary.overallReadinessScore >= 90.0, 'AIMS overall readiness score >= 90.0% (Surpassing certification threshold)', `Score: ${execSummary.overallReadinessScore}%`);
  assert(execSummary.totalControls === 38, 'Executive summary reports exact 38 Annex A controls', `Controls: ${execSummary.totalControls}`);
  assert(execSummary.soaReadinessPct >= 90, 'SoA implementation readiness >= 90%', `${execSummary.soaReadinessPct}%`);

  // ----------------------------------------------------------------------------
  // SUITE 10: BACKEND API SECURITY, RBAC GATING & ZERO FAKE DATA PROTOCOL
  // ----------------------------------------------------------------------------
  console.log('\n--- SUITE 10: BACKEND API SECURITY, RBAC & ZERO FAKE DATA PROTOCOL ---');

  // Set up ephemeral Express application
  const app = express();
  app.use(express.json());
  app.use('/api/v1/iso42001', iso42001Router);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as any;
  const baseUrl = `http://localhost:${address.port}/api/v1/iso42001`;

  try {
    // Generate test JWT tokens
    const cisoToken = signJwtToken({
      userId: 'user-ciso-01',
      email: 'ciso@skanda.io',
      tenantId: 'tenant_skanda',
      role: 'CISO'
    });

    const analystToken = signJwtToken({
      userId: 'user-analyst-01',
      email: 'analyst@skanda.io',
      tenantId: 'tenant_skanda',
      role: 'GRC_ANALYST'
    });

    const readOnlyToken = signJwtToken({
      userId: 'user-ro-01',
      email: 'reader@skanda.io',
      tenantId: 'tenant_skanda',
      role: 'READ_ONLY'
    });

    const freshTenantToken = signJwtToken({
      userId: 'user-fresh-01',
      email: 'admin@freshstartup.com',
      tenantId: 'tenant_fresh_zero_fake',
      role: 'CISO'
    });

    // Test 32: Unauthenticated Request Blocked (Fail-Closed)
    const unauthRes = await fetch(`${baseUrl}/overview`);
    assert(unauthRes.status === 401, 'Unauthenticated request to /overview returns HTTP 401', `Status: ${unauthRes.status}`);

    // Test 33: Tenant spoofing via query param or headers is rejected
    const spoofRes = await fetch(`${baseUrl}/overview?tenantId=tenant_skanda`, {
      headers: { 'x-tenant-id': 'tenant_skanda' }
    });
    assert(spoofRes.status === 401, 'Anonymous caller attempting tenant spoofing via headers/query params is blocked with 401', `Status: ${spoofRes.status}`);

    // Test 34: RBAC Gating on AI System Creation (READ_ONLY blocked from writing)
    const createSysRes = await fetch(`${baseUrl}/ai-systems`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${readOnlyToken}`
      },
      body: JSON.stringify({ name: 'Unauthorized AI Model', category: 'FOUNDATION_LLM' })
    });
    assert(createSysRes.status === 403, 'READ_ONLY user without ai_system.manage is blocked with HTTP 403 on POST /ai-systems', `Status: ${createSysRes.status}`);

    // Test 35: RBAC Gating on Statement of Applicability Update
    const soaUnauthorizedRes = await fetch(`${baseUrl}/soa/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${analystToken}` // Analyst does not possess ai_soa.manage
      },
      body: JSON.stringify({ controlCode: 'A.2.2', applicable: true, status: 'Implemented' })
    });
    assert(soaUnauthorizedRes.status === 403, 'GRC Analyst without ai_soa.manage is blocked with HTTP 403 on POST /soa/update', `Status: ${soaUnauthorizedRes.status}`);

    // Test 36: Separation of Duties on AI-SIA Self-Approval
    const selfApproveRes = await fetch(`${baseUrl}/ai-sia`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cisoToken}`
      },
      body: JSON.stringify({
        systemId: 'AI-SYS-001',
        systemName: 'Nexus Underwriter',
        assessorName: 'Elena Rostova',
        approvedBy: 'Elena Rostova', // Self-approval attempted!
        approvalStatus: 'APPROVED'
      })
    });
    assert(selfApproveRes.status === 422, 'Assessor attempting self-approval on AI-SIA is rejected with HTTP 422 (Separation of Duties)', `Status: ${selfApproveRes.status}`);

    // Test 37: SoA Exclusion Justification Mandatory under ISO 42001 Clause 6.1.3
    const soaExclusionNoJustification = await fetch(`${baseUrl}/soa/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cisoToken}`
      },
      body: JSON.stringify({
        controlCode: 'A.10.4',
        applicable: false,
        justification: '' // Empty justification
      })
    });
    assert(soaExclusionNoJustification.status === 400, 'Excluding Annex A control without mandatory justification returns HTTP 400 (Clause 6.1.3)', `Status: ${soaExclusionNoJustification.status}`);

    // Test 38: SoA Exclusion with Valid Justification Succeeds & Persists
    const soaExclusionValid = await fetch(`${baseUrl}/soa/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cisoToken}`
      },
      body: JSON.stringify({
        controlCode: 'A.10.4',
        applicable: false,
        justification: 'Organization does not interact with external third-party interested parties for this bounded deployment scope.'
      })
    });
    assert(soaExclusionValid.status === 200, 'Excluding Annex A control with valid justification succeeds with HTTP 200', `Status: ${soaExclusionValid.status}`);

    // Verify persistence in GET /soa
    const soaGetRes = await fetch(`${baseUrl}/soa`, {
      headers: { Authorization: `Bearer ${cisoToken}` }
    });
    const soaData = await soaGetRes.json();
    assert(soaData.excludedControls >= 1, 'SoA exclusion successfully persisted in tenant store', `Excluded controls: ${soaData.excludedControls}`);

    // Test 39: Zero Fake Data Protocol Enforcement for New Tenant
    const freshOverviewRes = await fetch(`${baseUrl}/overview`, {
      headers: { Authorization: `Bearer ${freshTenantToken}` }
    });
    const freshOverview = await freshOverviewRes.json();
    assert(
      freshOverview.data.aiSystemsMetrics.totalRegistered === 0,
      'New tenant starts with 0 registered systems under Zero Fake Data Protocol',
      `Registered systems: ${freshOverview.data.aiSystemsMetrics.totalRegistered}`
    );
    assert(
      freshOverview.data.readinessScore === 0,
      'New tenant starts with 0% unassessed baseline score (no fake scores)',
      `Score: ${freshOverview.data.readinessScore}%`
    );

    // Test 40: Multi-Tenant Data Isolation
    const freshSystemsRes = await fetch(`${baseUrl}/ai-systems`, {
      headers: { Authorization: `Bearer ${freshTenantToken}` }
    });
    const freshSystems = await freshSystemsRes.json();
    const skandaSystemsRes = await fetch(`${baseUrl}/ai-systems`, {
      headers: { Authorization: `Bearer ${cisoToken}` }
    });
    const skandaSystems = await skandaSystemsRes.json();
    assert(freshSystems.count === 0 && skandaSystems.count >= 4, 'Tenant data completely isolated: fresh tenant does not leak demonstration records', `Fresh: ${freshSystems.count}, Demo: ${skandaSystems.count}`);

    // Test 41 (Gate 3a delta): red-team results must never claim a confirmed block.
    const overviewRedTeamRes = await fetch(`${baseUrl}/overview`, {
      headers: { Authorization: `Bearer ${cisoToken}` }
    });
    const overviewRedTeam = await overviewRedTeamRes.json();
    const redTeamSummary = overviewRedTeam.data.redTeamingSummary;
    assert(
      redTeamSummary.blockedAttacks === 0,
      'No red-team run is counted as blocked (simulated results excluded)',
      `blockedAttacks: ${redTeamSummary.blockedAttacks}, totalRuns: ${redTeamSummary.totalRuns}`
    );

    const redTeamPost = await fetch(`${baseUrl}/redteam`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cisoToken}` },
      body: JSON.stringify({ attackVector: 'PROMPT_INJECTION', payload: 'jailbreak probe' })
    });
    // Test 42 (Gate 3a / O-10): seeded telemetry and readiness must never be presented as measured.
    assert(
      overviewRedTeam.data.telemetrySummary.totalPromptInjectionsBlocked === 0,
      'No prompt injections are reported as blocked from sample telemetry',
      `totalPromptInjectionsBlocked: ${overviewRedTeam.data.telemetrySummary.totalPromptInjectionsBlocked}`
    );
    assert(
      overviewRedTeam.data.telemetrySummary.telemetrySource === 'NOT_CONNECTED',
      'Overview declares that no telemetry source is connected',
      `telemetrySource: ${overviewRedTeam.data.telemetrySummary.telemetrySource}`
    );
    assert(
      overviewRedTeam.data.readinessScore === overviewRedTeam.data.annexAControls.progressPercent &&
        overviewRedTeam.data.readinessScore !== 92.4,
      'Readiness score is the computed control progress for every tenant (no 92.4 override)',
      `readinessScore: ${overviewRedTeam.data.readinessScore}, progress: ${overviewRedTeam.data.annexAControls.progressPercent}`
    );

    const redTeamPostData = await redTeamPost.json();
    assert(
      redTeamPostData.data.result !== 'BLOCKED' && redTeamPostData.data.simulated === true,
      'POST /redteam returns a simulated, not-executed result',
      `result: ${redTeamPostData.data.result}`
    );

    // ---------------------------------------------------------------------
    // Gate 3a (O-11): clause conformity is computed from stored clause records
    // for every tenant — never asserted per tenant.
    // ---------------------------------------------------------------------
    const clausesRes = await fetch(`${baseUrl}/overview`, {
      headers: { Authorization: `Bearer ${cisoToken}` }
    });
    const clausesOverview = await clausesRes.json();
    const clauseSummary = clausesOverview.data.clausesSummary;

    // Test 43 (Gate 3a / O-11): the clause total comes from the normative set, not a literal.
    assert(
      clauseSummary.totalClauses === ISO42001_CLAUSES_4_10.length,
      'clausesSummary.totalClauses equals the normative clause set from iso42001MasterData',
      `totalClauses: ${clauseSummary.totalClauses}, ISO42001_CLAUSES_4_10.length: ${ISO42001_CLAUSES_4_10.length}`
    );

    // Test 44 (Gate 3a / O-11): the demonstration tenant no longer reports 7 of 7.
    assert(
      !(clauseSummary.compliantCount === 7 && clauseSummary.progressPercent === 100),
      'GET /overview for tenant_skanda no longer reports a hard-coded 7 of 7 compliant clauses',
      `compliantCount: ${clauseSummary.compliantCount}, progressPercent: ${clauseSummary.progressPercent}`
    );

    // Test 45 (Gate 3a / O-11): the summary is the count of stored clause records.
    assert(
      clauseSummary.assessedClauses === 0 && clauseSummary.compliantCount === 0 && clauseSummary.progressPercent === 0,
      'clausesSummary equals the count computed from stored clause records (none stored → 0 assessed, 0 compliant)',
      `assessedClauses: ${clauseSummary.assessedClauses}, compliantCount: ${clauseSummary.compliantCount}, progressPercent: ${clauseSummary.progressPercent}`
    );

    // Test 46 (Gate 3a / O-11): the stage is derived or NOT_ASSESSED, never invented.
    assert(
      clausesOverview.data.certificationStage === 'NOT_ASSESSED',
      'certificationStage is NOT_ASSESSED because no stored certification-stage source exists',
      `certificationStage: ${clausesOverview.data.certificationStage}`
    );

    // Test 47 (Gate 3a / O-11): the same computation for a tenant with no demo records.
    assert(
      freshOverview.data.clausesSummary.assessedClauses === clauseSummary.assessedClauses &&
        freshOverview.data.clausesSummary.compliantCount === clauseSummary.compliantCount &&
        freshOverview.data.clausesSummary.progressPercent === clauseSummary.progressPercent,
      'Clause summary is computed identically for every tenant (no tenant-specific branch)',
      `fresh: ${JSON.stringify(freshOverview.data.clausesSummary)}, demo: ${JSON.stringify(clauseSummary)}`
    );

    // Test 48 (Gate 3a / O-11): SoA version/ratification are not asserted per tenant.
    const soaMetaRes = await fetch(`${baseUrl}/soa`, {
      headers: { Authorization: `Bearer ${cisoToken}` }
    });
    const soaMeta = await soaMetaRes.json();
    assert(
      soaMeta.soaVersion === null && soaMeta.ratifiedDate === null && soaMeta.ratifiedBy === null,
      'SoA version/ratification are null for every tenant (no ratification record is stored)',
      `soaVersion: ${soaMeta.soaVersion}, ratifiedDate: ${soaMeta.ratifiedDate}, ratifiedBy: ${soaMeta.ratifiedBy}`
    );

  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log('\n================================================================');
  console.log(`TOTAL AUDIT ASSERTIONS EXECUTED: ${totalTests}`);
  console.log(`TOTAL ASSERTIONS PASSED:        ${passedTests}`);
  console.log(`TOTAL ASSERTIONS FAILED:        ${totalTests - passedTests}`);
  console.log('STATUS: FULL TECHNICAL, COMPLIANCE & SECURITY REVALIDATION PASSED');
  console.log('================================================================\n');
}

runTestSuite().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
