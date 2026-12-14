/**
 * SKANDA UCME: API & DOMAIN SERVICES INTEGRATION TEST SUITE
 * Stage UCME-1C Checkpoints 1C-1 through 1C-4
 *
 * Verifies:
 * 1. RequestContext & PolicyRegistry (RBAC/ABAC and Four-Eyes policy enforcement).
 * 2. DtoSerializer & License-aware content redaction (RESTRICTED_COMMERCIAL vs PUBLIC_DOMAIN).
 * 3. Framework & Requirements repository (Versions, requirements, pagination, category filter).
 * 4. Business Activity domain (20 categories, validation, optimistic locking 409 conflict).
 * 5. Unified Control domain (SK-{CAT}-{SEQ} atomic allocation, content version bump, retirement).
 * 6. Control Mapping domain (6 relationships, semantic validation, four-eyes check, concurrency precondition).
 * 7. Independent Applicability domain (propose, approve, four-eyes check, review due date).
 * 8. Tenant Control Overrides & 3-way version diff (adoption, local divergence, audit ledger).
 * 9. Mathematical Readiness engine computation.
 * 10. Durable Audit Ledger cryptographic hash chain & tamper detection.
 */

import { extractRequestContext } from '../../server/services/controlMapping/context/RequestContext';
import { PolicyRegistry, AuthorizationError } from '../../server/services/controlMapping/policies/PolicyRegistry';
import { DtoSerializer } from '../../server/services/controlMapping/serializers/DtoSerializer';
import { frameworkRequirementRepository } from '../../server/services/controlMapping/frameworkRequirementRepository';
import { businessActivityRepository } from '../../server/services/controlMapping/businessActivityRepository';
import { unifiedControlRepository } from '../../server/services/controlMapping/unifiedControlRepository';
import { controlMappingRepository } from '../../server/services/controlMapping/controlMappingRepository';
import { applicabilityRepository } from '../../server/services/controlMapping/applicabilityRepository';
import { tenantControlOverrideRepository } from '../../server/services/controlMapping/tenantControlOverrideRepository';
import { auditLedger } from '../../server/services/controlMapping/audit/AuditLedger';
import { computeFrameworkReadiness } from '../../server/services/controlMapping/readinessEngine';
import type { RequestContext } from '../../server/services/controlMapping/context/RequestContext';
import type { FrameworkVersion, Implementation, Evidence, ApplicabilityDecision } from '../../server/services/controlMapping/types';

let total = 0;
let passed = 0;

function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`✓ PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`✗ FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

async function runSuite() {
  console.log('\n--- SUITE 1: REQUEST CONTEXT & RBAC POLICY REGISTRY ---');

  // Test extraction from Express Request
  const mockReq: any = {
    headers: {
      'x-correlation-id': 'corr-12345',
      'x-licence-entitlements': 'iso-27001, soc-2',
    },
    tenantContext: {
      userId: 'user-ciso-01',
      email: 'ciso@acme-corp.com',
      tenantId: 'tenant-acme-1',
      orgId: 'org-acme-main',
      role: 'CISO',
      permissions: ['control.read', 'control.manage'],
      isPlatformAdmin: false,
    },
  };

  const ctxCiso = extractRequestContext(mockReq);
  assert(ctxCiso.tenantId === 'tenant-acme-1', 'RequestContext extracts tenantId from verified token');
  assert(ctxCiso.role === 'CISO', 'RequestContext derives normalized CISO role');
  assert(ctxCiso.licenceEntitlements['iso-27001'] === true, 'RequestContext parses license entitlements header');
  assert(ctxCiso.correlationId === 'corr-12345', 'RequestContext preserves correlation ID');

  // RBAC policy tests
  const ctxAdmin: RequestContext = { ...ctxCiso, userId: 'user-admin-01', role: 'PLATFORM_ADMIN', isPlatformAdmin: true };
  const ctxAuditor: RequestContext = { ...ctxCiso, userId: 'user-auditor-01', role: 'AUDITOR', isPlatformAdmin: false };
  const ctxOwner: RequestContext = { ...ctxCiso, userId: 'user-owner-01', role: 'CONTROL_OWNER', isPlatformAdmin: false };

  // Master libraries management
  PolicyRegistry.assertCanManageMasterLibraries(ctxAdmin);
  assert(true, 'Platform admin is authorized to manage master libraries');

  let adminForbidden = false;
  try {
    PolicyRegistry.assertCanManageMasterLibraries(ctxCiso);
  } catch (err: any) {
    adminForbidden = err instanceof AuthorizationError && err.statusCode === 403;
  }
  assert(adminForbidden, 'Non-platform admin is forbidden from managing master libraries');

  // Proposing mapping
  PolicyRegistry.assertCanProposeMapping(ctxCiso);
  assert(true, 'CISO is authorized to propose control mappings');

  let auditorProposeForbidden = false;
  try {
    PolicyRegistry.assertCanProposeMapping(ctxAuditor);
  } catch (err: any) {
    auditorProposeForbidden = err instanceof AuthorizationError && err.statusCode === 403;
  }
  assert(auditorProposeForbidden, 'Auditor is forbidden from proposing control mappings');

  // Four-Eyes validation policy
  let fourEyesViolated = false;
  try {
    PolicyRegistry.assertCanValidateMapping(ctxCiso, 'user-ciso-01'); // Same proposer!
  } catch (err: any) {
    fourEyesViolated = err instanceof AuthorizationError && err.code === 'FOUR_EYES_VIOLATION';
  }
  assert(fourEyesViolated, 'PolicyRegistry enforces Four-Eyes segregation (proposer cannot validate)');

  PolicyRegistry.assertCanValidateMapping(ctxCiso, 'user-grc-proposer-99');
  assert(true, 'Independent reviewer passes Four-Eyes validation check');


  console.log('\n--- SUITE 2: DTO SERIALIZER & LICENSE-AWARE REDACTION ---');

  const rawReqRestricted = {
    id: 'req-iso-a515',
    framework_version_id: 'fw-iso27001-2022',
    framework_code: 'iso-27001',
    requirement_code: 'A.5.15',
    title: 'Access Control',
    official_text: 'Rules to control physical and logical access to information shall be established.',
    paraphrase_summary: 'Establish and maintain access control rules for information systems.',
    domain: 'Organizational controls',
    category: 'IDENTITY_AND_ACCESS',
    licence_class: 'RESTRICTED_COMMERCIAL',
  };

  // Caller WITHOUT entitlement
  const ctxUnlicensed: RequestContext = { ...ctxCiso, licenceEntitlements: {}, isPlatformAdmin: false };
  const serializedRedacted = DtoSerializer.serializeRequirement(rawReqRestricted, ctxUnlicensed, 'iso-27001');
  assert(serializedRedacted.isRedacted === true, 'Requirement marked as redacted for unlicensed tenant');
  assert(serializedRedacted.officialText === null, 'Official text is completely redacted (null) for unlicensed tenant');
  assert(serializedRedacted.paraphraseSummary.length > 0, 'Paraphrase summary remains accessible');
  assert(serializedRedacted.redactionNotice !== undefined, 'Redaction notice explains commercial copyright terms');

  // Caller WITH entitlement
  const ctxLicensed: RequestContext = { ...ctxCiso, licenceEntitlements: { 'iso-27001': true }, isPlatformAdmin: false };
  const serializedLicensed = DtoSerializer.serializeRequirement(rawReqRestricted, ctxLicensed, 'iso-27001');
  assert(serializedLicensed.isRedacted === false, 'Requirement is unredacted for entitled tenant');
  assert(serializedLicensed.officialText !== null, 'Official text is visible for entitled tenant');

  // Public domain requirement is never redacted
  const rawReqPublic = { ...rawReqRestricted, licence_class: 'PUBLIC_DOMAIN' };
  const serializedPublic = DtoSerializer.serializeRequirement(rawReqPublic, ctxUnlicensed, 'nist-csf');
  assert(serializedPublic.isRedacted === false, 'PUBLIC_DOMAIN requirement is never redacted even without licence');


  console.log('\n--- SUITE 3: FRAMEWORK & REQUIREMENT REPOSITORY ---');

  const fwList = frameworkRequirementRepository.listFrameworkVersions();
  assert(fwList.length >= 4, 'Canonical seeded frameworks loaded (ISO 27001, SOC 2, ISO 42001, NIST CSF)');

  const iso27001 = frameworkRequirementRepository.getFrameworkVersion('fw-iso27001-2022');
  assert(iso27001?.frameworkId === 'iso-27001', 'ISO 27001:2022 version retrieved');
  assert(iso27001?.licenceClass === 'RESTRICTED_COMMERCIAL', 'ISO 27001 correctly classified as RESTRICTED_COMMERCIAL');

  const isoReqs = frameworkRequirementRepository.listRequirements('fw-iso27001-2022');
  assert(isoReqs.length >= 5, 'Seeded ISO 27001 requirements retrieved');

  const a515 = frameworkRequirementRepository.getRequirement('req-iso-27001-a-5-15');
  assert(a515?.requirementCode === 'A.5.15', 'Requirement A.5.15 retrieved by ID');

  // Create custom framework version (Platform Admin)
  const verTag = '2026.' + Date.now().toString().slice(-4);
  const customFw = frameworkRequirementRepository.createFrameworkVersion({
    frameworkId: 'custom-internal-soc',
    versionLabel: verTag,
    contentKind: 'CRITERIA',
    licenceClass: 'PUBLIC_DOMAIN',
    status: 'ACTIVE',
  });
  assert(customFw.id === `fw-custom-internal-soc-${verTag}`, 'Custom framework version created with composite ID');


  console.log('\n--- SUITE 4: BUSINESS ACTIVITY DOMAIN & OPTIMISTIC CONCURRENCY ---');

  const testActCode = 'ACT-CHG-' + Date.now().toString().slice(-4);
  const act = businessActivityRepository.createActivity({
    activityCode: testActCode,
    primaryCategory: 'CHANGE_MANAGEMENT',
    name: 'Production Change Governance',
    businessObjective: 'Enforce peer-reviewed, tested, and approved deployments to production systems.',
    businessDescription: 'Production change management process',
    secondaryTags: [],
    status: 'ACTIVE',
    suggestedDepartment: 'Engineering',
  });
  assert(act.primaryCategory === 'CHANGE_MANAGEMENT', 'Business activity created with valid category');

  // Invalid category rejection
  let invalidCategoryRejected = false;
  try {
    businessActivityRepository.createActivity({
      activityCode: 'ACT-INVALID',
      primaryCategory: 'NON_EXISTENT_CATEGORY' as any,
      name: 'Bad Activity',
      businessObjective: 'Invalid category test objective.',
      businessDescription: 'Bad',
      secondaryTags: [],
      status: 'ACTIVE',
    });
  } catch (err: any) {
    invalidCategoryRejected = err.message.includes('INVALID_CATEGORY');
  }
  assert(invalidCategoryRejected, 'Creation with invalid category is rejected fail-closed');

  // Update with optimistic locking
  const updatedAct = businessActivityRepository.updateActivity(act.id, {
    name: 'Production Change Governance v2',
  }, 1); // expected row_version = 1
  assert(updatedAct.name === 'Production Change Governance v2', 'Activity updated with matching row_version');

  // Mismatched row_version throws 409 CONFLICT
  let conflictCaught = false;
  try {
    businessActivityRepository.updateActivity(act.id, {
      name: 'Conflicting Change',
    }, 1); // Row version is now 2!
  } catch (err: any) {
    conflictCaught = err.statusCode === 409 || err.code === 'OPTIMISTIC_LOCK_CONFLICT';
  }
  assert(conflictCaught, 'Mismatched row_version triggers 409 CONFLICT optimistic lock error');


  console.log('\n--- SUITE 5: UNIFIED CONTROLS DOMAIN & ATOMIC SK-ID ALLOCATION ---');

  const nextCtrlId = unifiedControlRepository.allocateNextControlId('IDENTITY_AND_ACCESS');
  assert(/^SK-IAM-\d{3,4}$/.test(nextCtrlId), `Atomic control ID allocated matching pattern: ${nextCtrlId}`);

  const ctrl = unifiedControlRepository.createUnifiedControl({
    controlId: nextCtrlId,
    ccoCode: nextCtrlId,
    activityId: act.id,
    title: 'Automated Account Deprovisioning',
    objective: 'Automatically revoke access within 24 hours of employee departure.',
    category: 'IDENTITY_AND_ACCESS',
    frequency: 'CONTINUOUS',
    status: 'ACTIVE',
  });
  assert(ctrl.contentVersion === 1, 'Unified control starts at content version 1');

  // Update control increments contentVersion
  const ctrlV2 = unifiedControlRepository.incrementVersion(ctrl.id, {
    objective: 'Automatically revoke access within 12 hours of employee departure.',
  }, 1);
  assert(ctrlV2.contentVersion === 2, 'Updating control increments content version (v1 -> v2)');

  // Retire control
  const retiredCtrl = unifiedControlRepository.retireControl(ctrl.id, 'SK-IAM-999');
  assert(retiredCtrl.isRetired === true, 'Control marked as retired');
  assert(retiredCtrl.supersededByControlId === 'SK-IAM-999', 'Retirement records supersededByControlId');


  console.log('\n--- SUITE 6: CONTROL MAPPINGS DOMAIN & FOUR-EYES APPROVAL ---');

  const testTenant = 'tenant-test-' + Date.now();
  const mapping = controlMappingRepository.proposeMapping({
    tenantId: testTenant,
    sourceRequirementId: 'req-iso-27001-a-5-15',
    targetKind: 'CCO',
    targetCcoId: ctrl.id,
    relationship: 'DIRECT_ALIGNMENT',
    coverageBand: 80,
    rationale: 'Direct alignment for automated identity revocation covering 80% of access control scope.',
    proposedBy: 'proposer-user-42',
  }, { ...ctxCiso, userId: 'proposer-user-42', tenantId: testTenant });

  assert(mapping.validationStatus === 'PROPOSED', 'Mapping initially proposed with PROPOSED status');

  // Four-Eyes rejection: Proposer attempting to validate their own mapping
  let proposerSelfValidateFailed = false;
  try {
    controlMappingRepository.validateMapping({
      mappingId: mapping.id,
      tenantId: testTenant,
      action: 'VALIDATE',
      validatedBy: 'proposer-user-42', // SAME user!
      validatedByRole: 'CISO',
    }, { ...ctxCiso, userId: 'proposer-user-42', tenantId: testTenant });
  } catch (err: any) {
    proposerSelfValidateFailed = err.message.includes('FOUR_EYES_VIOLATION');
  }
  assert(proposerSelfValidateFailed, 'Proposer cannot self-validate mapping (FOUR_EYES_VIOLATION)');

  // Independent reviewer validates mapping
  const validatedMapping = controlMappingRepository.validateMapping({
    mappingId: mapping.id,
    tenantId: testTenant,
    action: 'VALIDATE',
    validatedBy: 'independent-ciso-99', // Independent actor!
    validatedByRole: 'CISO',
    reason: 'Verified alignment against ISO 27001:2022 clause A.5.15.',
    expectedRowVersion: 1,
  }, { ...ctxCiso, userId: 'independent-ciso-99', tenantId: testTenant });

  assert(validatedMapping.validationStatus === 'VALIDATED', 'Independent reviewer validates mapping');
  assert(validatedMapping.validatedBy === 'independent-ciso-99', 'Audit trail records validator identity');


  console.log('\n--- SUITE 7: INDEPENDENT APPLICABILITY DETERMINATIONS ---');

  const reqId = 'req-iso-27001-a-8-2';
  const appDecision = applicabilityRepository.proposeApplicability({
    tenantId: testTenant,
    requirementId: reqId,
    status: 'NOT_APPLICABLE',
    justification: 'Organization does not maintain or operate on-premise hardware infrastructure.',
    proposedBy: 'proposer-user-42',
    reviewDueOn: '2027-11-18T00:00:00.000Z',
  });
  assert(appDecision.status === 'NOT_APPLICABLE_PENDING_APPROVAL', 'N/A proposal transitions to pending approval');

  // Approver cannot be proposer
  let appSelfApproveFailed = false;
  try {
    applicabilityRepository.approveNotApplicable({
      tenantId: testTenant,
      requirementId: reqId,
      approvedBy: 'proposer-user-42', // SAME actor
      reviewDueOn: '2027-11-18T00:00:00.000Z',
    });
  } catch (err: any) {
    appSelfApproveFailed = err.message.includes('FOUR_EYES_VIOLATION');
  }
  assert(appSelfApproveFailed, 'Proposer cannot self-approve Not-Applicable decision');

  const approvedApp = applicabilityRepository.approveNotApplicable({
    tenantId: testTenant,
    requirementId: reqId,
    approvedBy: 'independent-ciso-99',
    reviewDueOn: '2027-11-18T00:00:00.000Z',
  });
  assert(approvedApp.status === 'NOT_APPLICABLE', 'Independent approver validates NOT_APPLICABLE determination');


  console.log('\n--- SUITE 8: TENANT CONTROL OVERRIDES & 3-WAY VERSION DIFF ---');

  const adopted = tenantControlOverrideRepository.adoptMasterControl(testTenant, ctrl.id, {
    department: 'DevOps',
    localFrequency: 'DAILY',
  });
  assert(adopted.pinnedVersion === 2, 'Adopted control is pinned to current master version 2');

  // Local customization triggers divergence
  const customized = tenantControlOverrideRepository.setOverrideCustomization(testTenant, ctrl.id, {
    localTitle: 'Acme Automated Account Deprovisioning (Okta + SCIM)',
  });
  assert(customized.divergenceFlag === true, 'Local title customization flags divergence');

  // Bump master version to 3
  unifiedControlRepository.incrementVersion(ctrl.id, {
    title: 'Automated Account Deprovisioning v3',
    objective: 'Automatically revoke access within 4 hours of employee departure with instant SSO session revocation.',
  });

  const diff = tenantControlOverrideRepository.checkVersionDiff(testTenant, ctrl.id);
  assert(diff.hasUpdate === true, 'Version diff detects master update (v2 -> v3)');
  assert(diff.isDivergent === true, 'Version diff detects local custom title');
  assert(diff.fieldDiffs.title !== undefined, 'Diff identifies title divergence between master and tenant');

  // Apply upgrade decision
  const upgraded = tenantControlOverrideRepository.applyUpgradeDecision(
    testTenant,
    ctrl.id,
    'ADOPTED',
    'independent-ciso-99',
    'Accepted upstream v3 objective while retaining Okta + SCIM title.'
  );
  assert(upgraded.pinnedVersion === 3, 'Upgrade decision advances pinned version to 3');


  console.log('\n--- SUITE 9: MATHEMATICAL READINESS ENGINE CALCULATION ---');

  const fwObj: FrameworkVersion = {
    code: 'test-fw',
    version: '2026',
    requirements: [
      { id: 'req-1', kind: 'CONTROL', title: 'R1' },
      { id: 'req-2', kind: 'CONTROL', title: 'R2' },
    ],
  };

  const appList: ApplicabilityDecision[] = [
    {
      requirementId: 'req-1',
      status: 'APPLICABLE',
    },
    {
      requirementId: 'req-2',
      status: 'NOT_APPLICABLE',
      justification: 'Not applicable to cloud-native systems with zero local infrastructure.',
      proposedBy: 'proposer-1',
      approvedBy: 'auditor-1',
      approvedAt: '2026-11-18T00:00:00.000Z',
      reviewDate: '2027-11-18T00:00:00.000Z',
    },
  ];

  const testEvidence: Evidence[] = [
    {
      id: 'ev-1',
      status: 'APPROVED',
      validFrom: '2026-01-01T00:00:00.000Z',
      validUntil: '2027-01-01T00:00:00.000Z',
      approvedBy: 'auditor-1',
    },
  ];

  const testMappings: any[] = [
    {
      id: 'map-1',
      requirementId: 'req-1',
      implementationId: 'impl-1',
      relationship: 'EQUIVALENT',
      coverageBand: 100,
      validationStatus: 'VALIDATED',
      rationale: 'Full equivalent coverage',
      proposerId: 'proposer-1',
      approverId: 'approver-2',
      evidenceIds: ['ev-1'],
      evidenceSufficient: true,
    },
  ];

  const implList: Implementation[] = [
    {
      id: 'impl-1',
      controlId: 'cco-1',
      status: 'IMPLEMENTED',
      effectiveness: 'EFFECTIVE',
      ownerId: 'owner-1',
      assessedBy: 'assessor-2',
    },
  ];

  const readiness = computeFrameworkReadiness({
    framework: fwObj,
    mappings: testMappings,
    applicability: appList,
    implementations: implList,
    evidence: testEvidence,
    asOf: '2026-11-18T00:00:00.000Z',
  });

  assert(readiness.denominator === 1, 'Validated Not-Applicable requirement excluded from denominator (2 - 1 = 1)');
  assert(readiness.counts.covered === 1, 'Fully covered requirement credited');
  assert(readiness.readinessPercent === 100, 'Readiness is 100% (1 covered ÷ 1 applicable)');


  console.log('\n--- SUITE 10: DURABLE AUDIT LEDGER & HASH CHAIN VERIFICATION ---');

  const auditCheck = auditLedger.verifyAuditChain(testTenant);
  assert(auditCheck.intact === true, `Cryptographic audit chain is fully intact (${auditCheck.verifiedCount} events verified)`);
  assert(auditCheck.verifiedCount >= 4, 'Multiple mutations (mapping propose/validate, applicability, overrides) recorded');

  // Verify global audit chain as well
  const globalAuditCheck = auditLedger.verifyAuditChain(null);
  assert(globalAuditCheck.intact === true, 'Global audit chain is intact');

  console.log(`\nTOTAL API & DOMAIN SERVICES ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
}

runSuite().catch((err) => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
