// ============================================================================
// SKANDA ENTERPRISE GRC: RELEASE 1 GOVERNANCE FOUNDATION TEST SUITE
// File: tests/governance-foundation.test.ts
//
// Tests:
// 1. SoAGovernanceEngine: Deterministic canonical hashing & baseline diff
// 2. SoAGovernanceEngine: Dual-custody exclusion sign-off (CISO + Legal/DPO)
// 3. CapaLifecycleEngine: Clause 10.2(c) closed-loop effectiveness evaluation
// 4. ManagementReviewEngine: Clause 9.3 live metric aggregation & SHA-256 seal
// ============================================================================

import assert from 'assert';
import { soaGovernanceEngine, SoAControlPayload } from '../server/services/SoAGovernanceEngine.js';
import { capaLifecycleEngine } from '../server/services/CapaLifecycleEngine.js';
import { managementReviewEngine } from '../server/services/ManagementReviewEngine.js';

const TENANT_ID = 'tenant_test_release1';

async function runTestSuite() {
  console.log('=== SKANDA GRC: RELEASE 1 GOVERNANCE FOUNDATION VERIFICATION ===\n');

  // --------------------------------------------------------------------------
  // TEST 1: Deterministic Canonical Hashing & Sort Invariance
  // --------------------------------------------------------------------------
  console.log('[TEST 1] Testing Deterministic Canonical SoA Serialization & SHA-256 Hashing...');

  const sampleControlsA: SoAControlPayload[] = [
    {
      controlCode: 'A.5.15',
      title: 'Access Control',
      theme: 'Organizational',
      applicable: true,
      justification: 'Mandatory access control policy enforced via Okta and RBAC.',
      implementationStatus: 'Implemented',
      linkedRiskIds: ['RSK-IAM-01'],
      linkedEvidenceIds: ['EV-OKTA-LOGS']
    },
    {
      controlCode: 'A.8.28',
      title: 'Secure Coding',
      theme: 'Technological',
      applicable: true,
      justification: 'Automated CI/CD security gating via SAST/Snyk.',
      implementationStatus: 'Implemented',
      linkedRiskIds: ['RSK-APP-02'],
      linkedEvidenceIds: ['EV-GITHUB-RULES']
    }
  ];

  // Identical payload in reversed order
  const sampleControlsB: SoAControlPayload[] = [sampleControlsA[1], sampleControlsA[0]];

  const canonicalA = soaGovernanceEngine.generateCanonicalRepresentation(TENANT_ID, 'v1.0', sampleControlsA);
  const canonicalB = soaGovernanceEngine.generateCanonicalRepresentation(TENANT_ID, 'v1.0', sampleControlsB);

  assert.strictEqual(canonicalA, canonicalB, 'Sort-order invariance failed: canonical strings must match');

  const hashA = soaGovernanceEngine.computeCanonicalHash(canonicalA);
  const hashB = soaGovernanceEngine.computeCanonicalHash(canonicalB);

  assert.strictEqual(hashA, hashB, 'Deterministic SHA-256 hashing failed');
  assert.strictEqual(hashA.length, 64, 'SHA-256 hash must be 64 hexadecimal characters');
  console.log(`✓ Canonical hash verified: ${hashA.substring(0, 16)}...`);

  // --------------------------------------------------------------------------
  // TEST 2: Dynamic Baseline Delta (Diff Engine)
  // --------------------------------------------------------------------------
  console.log('\n[TEST 2] Testing Dynamic Baseline Diff Engine...');

  const targetControls: SoAControlPayload[] = [
    {
      ...sampleControlsA[0],
      applicable: false, // Changed from included to excluded
      justification: 'Exclusion requested due to complete outsourcing.',
      exclusionRationaleType: 'OUTSOURCED_NO_DIRECT_CONTROL'
    },
    {
      ...sampleControlsA[1],
      justification: 'Updated justification with SonarQube QG certification.' // Modified text
    },
    {
      controlCode: 'A.5.7',
      title: 'Threat Intelligence',
      theme: 'Organizational',
      applicable: true,
      justification: 'FS-ISAC live feed integration.',
      implementationStatus: 'Implemented'
    }
  ];

  const diffs = soaGovernanceEngine.computeBaselineDiff(sampleControlsA, targetControls);

  assert.strictEqual(diffs.length, 3, `Expected 3 diffs, got ${diffs.length}`);
  const a515Diff = diffs.find(d => d.controlCode === 'A.5.15');
  assert.ok(a515Diff && a515Diff.changeType === 'STATUS_CHANGED', 'A.5.15 must be flagged as STATUS_CHANGED');

  const a828Diff = diffs.find(d => d.controlCode === 'A.8.28');
  assert.ok(a828Diff && a828Diff.changeType === 'JUSTIFICATION_CHANGED', 'A.8.28 must be flagged as JUSTIFICATION_CHANGED');

  const a57Diff = diffs.find(d => d.controlCode === 'A.5.7');
  assert.ok(a57Diff && a57Diff.changeType === 'ADDED', 'A.5.7 must be flagged as ADDED');

  console.log(`✓ Dynamic diff calculated: ${diffs.length} control variations accurately detected.`);

  // --------------------------------------------------------------------------
  // TEST 3: Dual-Custody Control Exclusion Workflow
  // --------------------------------------------------------------------------
  console.log('\n[TEST 3] Testing Dual-Custody Exclusion Approval (Clause 6.1.3)...');

  const exclReq = soaGovernanceEngine.requestControlExclusion(TENANT_ID, {
    controlCode: 'A.8.11',
    justification: 'No non-production environments host PII or customer data.',
    exclusionRationaleType: 'NOT_APPLICABLE_TO_OPERATIONS',
    requestedBy: 'Senior Cloud Architect'
  });

  assert.strictEqual(exclReq.status, 'PENDING');

  // First sign-off: CISO
  const cisoSign = soaGovernanceEngine.recordExclusionSignoff(TENANT_ID, exclReq.approvalId, {
    role: 'CISO',
    name: 'Dr. Alexis Vance, CISO',
    signatureNote: 'Risk assessment accepted.'
  });

  assert.strictEqual(cisoSign.status, 'PENDING', 'Status must remain PENDING until legal signs');
  assert.strictEqual(cisoSign.cisoSigned, true);
  assert.strictEqual(cisoSign.legalSigned, false);

  // Second sign-off: Legal / DPO
  const legalSign = soaGovernanceEngine.recordExclusionSignoff(TENANT_ID, exclReq.approvalId, {
    role: 'LEGAL_DPO',
    name: 'Rachel Zane, General Counsel',
    signatureNote: 'Statutory compliance concurred.'
  });

  assert.strictEqual(legalSign.status, 'APPROVED', 'Status must transition to APPROVED after dual signatures');
  assert.strictEqual(legalSign.legalSigned, true);
  console.log(`✓ Dual-custody exclusion sign-off completed: Approval ID ${exclReq.approvalId} ratified.`);

  // --------------------------------------------------------------------------
  // TEST 4: Clause 10.2(c) Closed-Loop CAPA & Effectiveness Review
  // --------------------------------------------------------------------------
  console.log('\n[TEST 4] Testing Closed-Loop CAPA & Root Cause Analysis (Clause 10)...');

  // Record 5-Whys RCA
  const rcaResult = capaLifecycleEngine.recordRca(TENANT_ID, 'FND-2026-088', {
    method: '5_WHYS',
    fiveWhysSteps: [
      { level: 1, question: 'Why was MFA not enforced on admin user?', answer: 'User was placed in legacy bypass group.' },
      { level: 2, question: 'Why was bypass group active?', answer: 'Created for automated load test 6 months ago.' },
      { level: 3, question: 'Why was it not decommissioned?', answer: 'No expiration date or ticket linked.' },
      { level: 4, question: 'Why was there no expiration?', answer: 'Manual group creation lacked automated TTL.' },
      { level: 5, question: 'Root Cause:', answer: 'Lack of automated group provisioning governance in IAM policy.' }
    ],
    rootCauseStatement: 'Manual IAM group provisioning permitted indefinite bypass without automated TTL.',
    conductedBy: 'Elena Rostova, Lead Auditor'
  });

  assert.strictEqual(rcaResult.status, 'RCA_COMPLETED');
  console.log(`✓ Root Cause Analysis recorded: RCA ID ${rcaResult.rcaId}`);

  // Test Effectiveness Review (Ineffective scenario: triggers reopening)
  const ineffectiveEval = capaLifecycleEngine.evaluateEffectiveness(TENANT_ID, {
    capaId: 'CAPA-088',
    findingId: 'FND-2026-088',
    evaluatedBy: 'Lead Auditor',
    isEffective: false,
    recurrenceObserved: true,
    evaluationNotes: 'Bypass group recurred during follow-up audit sampling.'
  });

  assert.strictEqual(ineffectiveEval.resolution, 'REOPENED_FOR_REMEDATION', 'Ineffective CAPA must reopen finding');
  assert.ok(ineffectiveEval.reopenedCapaId, 'Must generate linked reopened CAPA tracking ID');
  console.log(`✓ Ineffective CAPA handled properly: Resolution "${ineffectiveEval.resolution}" with linked reopen ID.`);

  // Test Effective scenario
  const effectiveEval = capaLifecycleEngine.evaluateEffectiveness(TENANT_ID, {
    capaId: 'CAPA-089',
    findingId: 'FND-2026-088',
    evaluatedBy: 'Lead Auditor',
    isEffective: true,
    recurrenceObserved: false,
    evaluationNotes: 'Automated Terraform guardrail deployed; zero recurring bypasses found.'
  });

  assert.strictEqual(effectiveEval.resolution, 'CLOSED_VERIFIED', 'Effective CAPA must close finding with verification');
  console.log(`✓ Effective CAPA closure ratified: Resolution "${effectiveEval.resolution}".`);

  // --------------------------------------------------------------------------
  // TEST 5: Clause 9.3 Management Review Meeting Engine & Digital Sealing
  // --------------------------------------------------------------------------
  console.log('\n[TEST 5] Testing Clause 9.3 Management Review Meeting & Digital Seal...');

  const review = managementReviewEngine.createReview(TENANT_ID, {
    meetingTitle: 'Annual Executive ISMS Management Review FY2026',
    meetingDate: '2026-10-15',
    chairPerson: 'Marcus Vance (CEO)',
    decisionsAndImprovements: 'Approved budget for automated cloud drift detection.',
    resourceNeedsAllocated: '$65,000 security tooling allocation ratified.'
  });

  assert.strictEqual(review.status, 'Scheduled');
  assert.strictEqual(review.agendaItems.length, 7, 'ISO 9.3 7-part agenda must be initialized');

  // Add action item
  const action = managementReviewEngine.addActionItem(TENANT_ID, review.id, {
    actionText: 'Deploy automated MFA group TTL policy',
    owner: 'Arun Krishnan',
    dueDate: '2026-11-15',
    priority: 'High'
  });
  assert.strictEqual(action.status, 'Open');

  // Seal review
  const seal = managementReviewEngine.signOffReview(TENANT_ID, review.id, {
    name: 'Marcus Vance',
    role: 'Chief Executive Officer',
    conclusions: 'The ISMS continues to demonstrate suitability, adequacy, and effectiveness.'
  });

  assert.strictEqual(seal.signoffHash.length, 64, 'Sign-off seal must be a 64-char SHA-256 hash');
  console.log(`✓ Management review sealed: Hash ${seal.signoffHash.substring(0, 16)}...`);

  console.log('\n================================================================');
  console.log('ALL 5 GOVERNANCE FOUNDATION TESTS PASSED WITH 100% CONFORMANCE!');
  console.log('================================================================\n');
}

runTestSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
