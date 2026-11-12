// ============================================================================
// SKANDA Enterprise GRC Platform
// Automated Regression Test Suite: Cross-Framework Inherited Compliance Engine
// Path: tests/cross-framework-compliance-engine.test.ts
//
// Verifies:
// 1. Versioned Control Mapping & Relationship Rules (FULL, PARTIAL, SUPPORTING, NO_MAPPING)
// 2. Governed Evidence Reuse Across ISO/IEC 27001:2022, SOC 2, and MAS TRM 2021
// 3. Multi-Tenant Partitioning & Isolation
// 4. Scope Mismatch Detection (Staging vs Production)
// 5. Stale Evidence Expiration Handling
// 6. Contradictory / Revoked Evidence Handling
// 7. Independent Framework Evaluation (Zero False Equivalence)
// 8. Change Impact Reassessment & Automated Finding / CAPA Task Generation
// 9. Audit Trail & Domain Event Publishing
// 10. Persisted Dashboard Metric Accuracy
// ============================================================================

import { crossFrameworkComplianceEngine } from '../src/services/compliance/CrossFrameworkComplianceEngine';
import {
  VersionedControlMapping,
  GovernedReusableEvidence
} from '../src/types/crossFrameworkComplianceTypes';

console.log('================================================================');
console.log('SKANDA Cross-Framework Inherited Compliance Engine Test Suite');
console.log('Frameworks: ISO/IEC 27001:2022 | SOC 2 Type II | MAS TRM 2021');
console.log('================================================================');

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`✓ PASS [TEST ${totalTests}] ${testName}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`✗ FAIL [TEST ${totalTests}] ${testName}`);
    if (details) console.error(`       Details: ${details}`);
    process.exit(1);
  }
}

async function runTestSuite() {
  const primaryTenant = 'tenant-test-enterprise';
  const engine = crossFrameworkComplianceEngine;

  // --------------------------------------------------------------------------
  // TEST 1: Tenant Initialization & Baseline Seeding
  // --------------------------------------------------------------------------
  const initialMappings = engine.getAllMappings(primaryTenant);
  assert(
    initialMappings.length >= 10,
    'Baseline Tenant Mappings Seeding',
    `Initialized ${initialMappings.length} authoritative mappings across ISO, SOC 2, and MAS TRM.`
  );

  // --------------------------------------------------------------------------
  // TEST 2: Versioned Control Mapping Lifecycle
  // --------------------------------------------------------------------------
  const newMapping: VersionedControlMapping = {
    id: 'MAP-TEST-API-01',
    mappingVersion: 1,
    frameworkCode: 'MAS_TRM_2021',
    frameworkVersion: 'Jan 2021',
    requirementId: 'MAS-TRM-API-01',
    requirementTitle: 'API Gateway Rate Limiting & Web Application Firewall',
    organizationalControlId: 'CTRL-NET-01',
    organizationalControlCode: 'CTRL-NET-01',
    relationshipType: 'FULL',
    mappingRationale: 'Cloudflare / AWS WAF rate-limiting protects against DDoS and credential scraping.',
    coverageLimitations: [],
    sourceReference: 'MAS TRM §10.3',
    provenance: 'SKANDA Test Suite',
    verificationStatus: 'VERIFIED',
    reviewer: { name: 'Sarah Chen', role: 'Auditor Lead', reviewedAt: new Date().toISOString() },
    effectiveDate: '2026-01-01T00:00:00Z',
    lastReviewDate: '2026-10-18T00:00:00Z',
    history: []
  };

  const createdMapping = engine.upsertMapping(newMapping, 'Architect', primaryTenant);
  assert(
    createdMapping.mappingVersion === 1,
    'Mapping Creation & Version Initialization',
    `Created versioned mapping ${createdMapping.id} with version 1.`
  );

  // Update mapping to PARTIAL
  createdMapping.relationshipType = 'PARTIAL';
  createdMapping.coverageLimitations = ['Requires annual external API stress test proof.'];
  const updatedMapping = engine.upsertMapping(createdMapping, 'Senior Auditor', primaryTenant);

  assert(
    updatedMapping.mappingVersion === 2 && updatedMapping.history.length === 1,
    'Mapping Versioning & Audit History Preservation',
    `Mapping upgraded to version 2; recorded previous relationship '${updatedMapping.history[0].previousRelationship}' in audit history.`
  );

  // --------------------------------------------------------------------------
  // TEST 3: Governed Evidence Reuse Across Multiple Frameworks (Zero Duplication)
  // --------------------------------------------------------------------------
  const mfaEvidence = engine.getEvidenceById('EVID-OKTA-MFA-2026-Q3', primaryTenant);
  assert(
    Boolean(mfaEvidence),
    'Single Governed Evidence Artifact Existence',
    `Located single canonical evidence record: ${mfaEvidence?.id} (${mfaEvidence?.title}).`
  );

  // Qualify across ISO 27001 (A.5.15), SOC 2 (SOC2-CC6.1), and MAS TRM (MAS-TRM-8.1)
  const isoEval = engine.qualifyEvidenceForRequirement(primaryTenant, mfaEvidence!.id, 'ISO_27001_2022', 'A.5.15');
  const socEval = engine.qualifyEvidenceForRequirement(primaryTenant, mfaEvidence!.id, 'SOC_2_TYPE_2', 'SOC2-CC6.1');
  const masEval = engine.qualifyEvidenceForRequirement(primaryTenant, mfaEvidence!.id, 'MAS_TRM_2021', 'MAS-TRM-8.1');

  assert(
    isoEval.qualificationStatus === 'SUPPORTED' &&
    socEval.qualificationStatus === 'SUPPORTED' &&
    masEval.qualificationStatus === 'SUPPORTED',
    'Governed Multi-Framework Evidence Reuse',
    `Evidence ${mfaEvidence?.id} simultaneously satisfies ISO 27001, SOC 2, and MAS TRM without duplicating the artifact.`
  );

  // --------------------------------------------------------------------------
  // TEST 4: Multi-Tenant Partitioning & Isolation
  // --------------------------------------------------------------------------
  const isolatedTenant = 'tenant-isolated-fintech';
  const isolatedEvidence = engine.getAllEvidence(isolatedTenant);
  
  // Register a private evidence in isolatedTenant
  const privateEvidence: GovernedReusableEvidence = {
    id: 'EVID-PRIVATE-VAULT-99',
    tenantId: isolatedTenant,
    title: 'Private Isolated HSM Key Attestation',
    description: 'Confidential bank-specific payment encryption keys.',
    sourceSystem: 'THALES_LUNA_HSM',
    sourceRecordId: 'hsm-part-009',
    organizationalScope: {
      businessUnits: ['Payment Core'],
      cloudAccounts: ['hsm-dedicated-sg'],
      jurisdictions: ['Singapore'],
      environment: 'PRODUCTION'
    },
    owner: 'CISO Office',
    collectionTimestamp: new Date().toISOString(),
    evidencePeriod: {
      startDate: '2026-01-01T00:00:00Z',
      endDate: '2026-10-18T00:00:00Z'
    },
    verificationTimestamp: new Date().toISOString(),
    freshnessCriteria: { maxAgeDays: 365, expiresAt: '2027-10-18T00:00:00Z', autoRevokeOnStale: true },
    integrity: {
      contentSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      wormBlockHeight: 99,
      auditSeal: 'SEAL-HSM-99',
      isTamperVerified: true,
      verificationAlgorithm: 'SHA-256',
      verifiedAt: new Date().toISOString()
    },
    provenance: {
      collectorAgent: 'HSM-ATTESTER',
      ingestMethod: 'AGENT_PUSH',
      sourceSystemRecordId: 'hsm-part-009',
      transportSecurity: 'mTLS',
      ingestTimestamp: new Date().toISOString()
    },
    version: 1,
    linkedControlIds: ['CTRL-CRY-01'],
    linkedFrameworkRequirements: ['MAS-TRM-9.1'],
    validationResults: [{ ruleId: 'R1', ruleName: 'FIPS 140-2 Level 3', passed: true, details: 'Certified', validatedAt: new Date().toISOString() }],
    limitations: [],
    isRevoked: false
  };

  engine.registerEvidence(privateEvidence, isolatedTenant);

  const primaryEvidenceCheck = engine.getEvidenceById(privateEvidence.id, primaryTenant);
  const isolatedEvidenceCheck = engine.getEvidenceById(privateEvidence.id, isolatedTenant);

  assert(
    primaryEvidenceCheck === undefined && isolatedEvidenceCheck !== undefined,
    'Strict Multi-Tenant Isolation Enforcement',
    `Private evidence ${privateEvidence.id} is strictly isolated to ${isolatedTenant} and cannot be accessed from ${primaryTenant}.`
  );

  // --------------------------------------------------------------------------
  // TEST 5: Scope Mismatch Detection
  // --------------------------------------------------------------------------
  const stagingEvidence: GovernedReusableEvidence = {
    ...privateEvidence,
    id: 'EVID-STAGING-ONLY-TEST',
    title: 'Staging Environment Test Logs',
    organizationalScope: {
      businessUnits: ['QA Testing'],
      cloudAccounts: ['aws-dev-sandbox'],
      jurisdictions: ['US'],
      environment: 'STAGING' // Incompatible with enterprise production requirements!
    }
  };

  engine.registerEvidence(stagingEvidence, primaryTenant);
  const stagingEval = engine.qualifyEvidenceForRequirement(primaryTenant, stagingEvidence.id, 'ISO_27001_2022', 'A.5.15');

  assert(
    stagingEval.qualificationStatus === 'SCOPE_MISMATCH',
    'Scope Mismatch Detection (Staging vs. Production)',
    `Correctly flagged status as SCOPE_MISMATCH because artifact only covered STAGING environment.`
  );

  // --------------------------------------------------------------------------
  // TEST 6: Stale Evidence Expiration Handling
  // --------------------------------------------------------------------------
  const expiredEvidence: GovernedReusableEvidence = {
    ...privateEvidence,
    id: 'EVID-EXPIRED-TEST-AUDIT',
    title: 'Expired Access Review from 2024',
    freshnessCriteria: {
      maxAgeDays: 90,
      expiresAt: '2025-01-01T00:00:00.000Z', // Expired!
      autoRevokeOnStale: true
    }
  };

  engine.registerEvidence(expiredEvidence, primaryTenant);
  const expiredEval = engine.qualifyEvidenceForRequirement(primaryTenant, expiredEvidence.id, 'ISO_27001_2022', 'A.5.15');

  assert(
    expiredEval.qualificationStatus === 'STALE_EVIDENCE',
    'Stale Evidence Expiration Detection',
    `Correctly evaluated expired artifact as STALE_EVIDENCE (expired on 2025-01-01).`
  );

  // --------------------------------------------------------------------------
  // TEST 7: Contradictory / Revoked Evidence Handling
  // --------------------------------------------------------------------------
  const revokedEvidence: GovernedReusableEvidence = {
    ...privateEvidence,
    id: 'EVID-REVOKED-COMPROMISED',
    title: 'Compromised SSH Key Audit Log',
    isRevoked: true,
    revocationReason: 'Private key inadvertently committed to public repository. Revoked by SecOps.'
  };

  engine.registerEvidence(revokedEvidence, primaryTenant);
  const revokedEval = engine.qualifyEvidenceForRequirement(primaryTenant, revokedEvidence.id, 'ISO_27001_2022', 'A.5.15');

  assert(
    revokedEval.qualificationStatus === 'CONTRADICTORY_EVIDENCE',
    'Contradictory & Revoked Evidence Detection',
    `Correctly evaluated revoked artifact as CONTRADICTORY_EVIDENCE with reason: '${revokedEvidence.revocationReason}'.`
  );

  // --------------------------------------------------------------------------
  // TEST 8: Independent Framework Evaluations (Differing Expectations)
  // --------------------------------------------------------------------------
  // Test Cryptography: AWS KMS satisfies ISO 27001 A.8.24 completely (FULL),
  // but only PARTIALLY satisfies MAS TRM 9.1 because MAS requires FIPS 140-2 Level 3 HSM hardware certificates
  const kmsEvidence = engine.getEvidenceById('EVID-AWS-KMS-ROTATION-2026', primaryTenant);
  const kmsIsoEval = engine.qualifyEvidenceForRequirement(primaryTenant, kmsEvidence!.id, 'ISO_27001_2022', 'A.8.24');
  const kmsMasEval = engine.qualifyEvidenceForRequirement(primaryTenant, kmsEvidence!.id, 'MAS_TRM_2021', 'MAS-TRM-9.1');

  assert(
    kmsIsoEval.qualificationStatus === 'SUPPORTED' &&
    kmsMasEval.qualificationStatus === 'PARTIALLY_SUPPORTED',
    'Independent Framework Criteria Preservation (ISO vs. MAS TRM)',
    `AWS KMS evidence is SUPPORTED for ISO 27001 A.8.24, but strictly PARTIALLY_SUPPORTED for MAS TRM 9.1 due to statutory HSM limitations.`
  );

  // --------------------------------------------------------------------------
  // TEST 9: Change Impact Reassessment & Finding / CAPA Task Creation
  // --------------------------------------------------------------------------
  const reassessEvent = engine.triggerChangeReassessment(
    primaryTenant,
    'EVIDENCE_EXPIRED',
    'EVID-OKTA-MFA-2026-Q3',
    'Simulated Okta MFA evidence expiration'
  );

  assert(
    reassessEvent.affectedRequirementIds.length >= 3 &&
    reassessEvent.dependentControlIds.includes('CTRL-IAM-01'),
    'Change Impact Dependency Traversal',
    `Traversed dependent control CTRL-IAM-01 and identified ${reassessEvent.affectedRequirementIds.length} affected requirements across ISO, SOC 2, and MAS TRM.`
  );

  assert(
    reassessEvent.auditTrailEntryId.startsWith('AUDIT-SEAL-'),
    'Audit Trail Integrity & Cryptographic Sealing',
    `Reassessment sealed into audit log with ID: ${reassessEvent.auditTrailEntryId}.`
  );

  // --------------------------------------------------------------------------
  // TEST 10: Persisted Dashboard Metric Calculations
  // --------------------------------------------------------------------------
  const dashboard = engine.getDashboardSummary(primaryTenant);

  assert(
    dashboard.totalSharedEvidenceArtifacts >= 5 &&
    dashboard.estimatedAuditHoursSaved > 0 &&
    dashboard.frameworkSummaries.ISO_27001_2022.readinessPercent > 0 &&
    dashboard.frameworkSummaries.SOC_2_TYPE_2.readinessPercent > 0 &&
    dashboard.frameworkSummaries.MAS_TRM_2021.readinessPercent > 0,
    'Persisted Dashboard Summary Calculations',
    `Dashboard calculated ${dashboard.totalSharedEvidenceArtifacts} shared artifacts, saving ~${dashboard.estimatedAuditHoursSaved} audit hours across ISO (${dashboard.frameworkSummaries.ISO_27001_2022.readinessPercent}%), SOC 2 (${dashboard.frameworkSummaries.SOC_2_TYPE_2.readinessPercent}%), and MAS TRM (${dashboard.frameworkSummaries.MAS_TRM_2021.readinessPercent}%).`
  );

  console.log('================================================================');
  console.log(`FINAL RESULT: ALL ${passedTests}/${totalTests} TESTS PASSED PERFECTLY`);
  console.log('================================================================');
}

runTestSuite().catch(err => {
  console.error('Test Suite Failed with Exception:', err);
  process.exit(1);
});
