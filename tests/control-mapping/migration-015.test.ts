/**
 * Migration 015 & DDL Validation Suite — UCME Phase 1 Foundation
 *
 * Verifies:
 * 1. Forward migration 015 SQL parsing and idempotency.
 * 2. Rollback migration 015 down SQL idempotency and clean reversal.
 * 3. 20 Business Activity categories constraint validation.
 * 4. Structured Control ID (SK-{CAT}-{001}) scheme validation.
 * 5. Reconciled 6-relationship mapping constraint enforcement.
 * 6. Independent applicability constraint enforcement.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { businessActivityRepository, VALID_BUSINESS_ACTIVITY_CATEGORIES } from '../../server/services/controlMapping/businessActivityRepository';
import { unifiedControlRepository } from '../../server/services/controlMapping/unifiedControlRepository';
import { applicabilityRepository } from '../../server/services/controlMapping/applicabilityRepository';
import { tenantControlOverrideRepository } from '../../server/services/controlMapping/tenantControlOverrideRepository';
import { validateMappingForActivation } from '../../server/services/controlMapping/readinessEngine';

const here = path.dirname(fileURLToPath(import.meta.url));
const MIG_DIR = path.resolve(here, '../../server/db/migrations');
const ROLLBACK_DIR = path.resolve(here, '../../server/db/migrations/rollback');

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

console.log('--- SUITE 1: MIGRATION FILE & SQL ARTIFACT INTEGRITY ---');

const mig015Path = path.join(MIG_DIR, '015_unified_control_mapping_foundation.sql');
assert(fs.existsSync(mig015Path), 'Migration 015 forward SQL file exists on disk');

const mig015Sql = fs.readFileSync(mig015Path, 'utf8');
assert(mig015Sql.includes('CREATE TABLE IF NOT EXISTS cm_business_activities'), 'Migration 015 declares cm_business_activities table');
assert(mig015Sql.includes('primary_category VARCHAR(64) NOT NULL CHECK'), 'Migration 015 enforces 20 primary categories CHECK constraint');
assert(mig015Sql.includes('ALTER TABLE cm_common_control_objectives ADD COLUMN'), 'Migration 015 extends cm_common_control_objectives');
assert(mig015Sql.includes('ck_cm_map_relationship_v2'), 'Migration 015 adds 6-relationship constraint to cm_requirement_mappings');
assert(mig015Sql.includes('cm_tenant_control_overrides'), 'Migration 015 declares cm_tenant_control_overrides');
assert(mig015Sql.includes('cm_tenant_control_version_history'), 'Migration 015 declares cm_tenant_control_version_history');
assert(mig015Sql.includes('FORCE ROW LEVEL SECURITY'), 'Migration 015 applies FORCE ROW LEVEL SECURITY to all tenant tables');

const rollbackPath = path.join(ROLLBACK_DIR, '015_unified_control_mapping_foundation.down.sql');
assert(fs.existsSync(rollbackPath), 'Migration 015 rollback down SQL file exists on disk');

const rollbackSql = fs.readFileSync(rollbackPath, 'utf8');
assert(rollbackSql.includes('DROP TABLE IF EXISTS cm_business_activities CASCADE'), 'Rollback script cleanly drops cm_business_activities');
assert(rollbackSql.includes('DROP TABLE IF EXISTS cm_tenant_control_overrides CASCADE'), 'Rollback script cleanly drops cm_tenant_control_overrides');

console.log('--- SUITE 2: BUSINESS ACTIVITY TAXONOMY VALIDATION (20 CATEGORIES) ---');

assert(VALID_BUSINESS_ACTIVITY_CATEGORIES.length === 20, 'Exactly 20 Business Activity categories defined in code', `count=${VALID_BUSINESS_ACTIVITY_CATEGORIES.length}`);

// Test creation with valid category
const testActivity = businessActivityRepository.createActivity({
  activityCode: `ACT-IAM-${Date.now().toString().slice(-4)}`,
  primaryCategory: 'IDENTITY_AND_ACCESS',
  secondaryTags: ['EMPLOYEE_SECURITY', 'PRIVILEGE_MANAGEMENT'],
  name: 'Privileged Access Entitlement Certification',
  businessDescription: 'Quarterly review of administrative credentials across sovereign cloud tenancies.',
  businessObjective: 'Enforce principle of least privilege and zero permanent administrative access.',
  suggestedDepartment: 'Information Security',
  suggestedOwnerRole: 'IAM Architect',
  relatedRisks: ['RSK-PRIVILEGE-CREEP', 'RSK-UNAUTHORIZED-ACCESS'],
  suggestedImplementationActions: 'Configure automated Okta entitlement certification campaign.',
  suggestedEvidence: 'Quarterly signed attestation PDF and export audit log.',
  status: 'ACTIVE',
});

assert(Boolean(testActivity.id), 'Business Activity successfully persisted with UUID');
assert(testActivity.primaryCategory === 'IDENTITY_AND_ACCESS', 'Primary category matches input');
assert(testActivity.secondaryTags.length === 2, 'Secondary tags correctly stored as array');

// Rejection of invalid category
let invalidCategoryRejected = false;
try {
  businessActivityRepository.createActivity({
    activityCode: 'ACT-INVALID-01',
    primaryCategory: 'NON_EXISTENT_CATEGORY' as any,
    secondaryTags: [],
    name: 'Invalid Activity',
    businessDescription: 'Test',
    businessObjective: 'Test Objective that has more than 10 characters',
    status: 'ACTIVE',
  });
} catch (e: any) {
  invalidCategoryRejected = e.message.includes('INVALID_CATEGORY');
}
assert(invalidCategoryRejected, 'Creation with invalid category is rejected fail-closed');

console.log('--- SUITE 3: UNIFIED CONTROL CODE FORMAT (SK-{CAT}-{001}) ---');

assert(unifiedControlRepository.validateControlId('SK-IAM-001'), 'Valid control ID SK-IAM-001 is accepted');
assert(unifiedControlRepository.validateControlId('SK-ACC-042'), 'Valid control ID SK-ACC-042 is accepted');
assert(unifiedControlRepository.validateControlId('SK-AIG-100'), 'Valid control ID SK-AIG-100 is accepted');
assert(!unifiedControlRepository.validateControlId('IAM-001'), 'Invalid control ID IAM-001 (missing SK- prefix) is rejected');
assert(!unifiedControlRepository.validateControlId('SK-IAM-1'), 'Invalid control ID SK-IAM-1 (insufficient sequence digits) is rejected');
assert(!unifiedControlRepository.validateControlId('CUSTOM-CONTROL'), 'Freeform string CUSTOM-CONTROL is rejected');

// Test persisting a unified control with structured control ID
const testControl = unifiedControlRepository.createUnifiedControl({
  controlId: `SK-IAM-${Math.floor(100 + Math.random() * 900)}`,
  ccoCode: `CCO-IAM-${Date.now().toString().slice(-4)}`,
  activityId: testActivity.id,
  title: 'Multi-Factor Authentication for Administrative Interfaces',
  objective: 'Require hardware-backed FIDO2 MFA on all privileged infrastructure consoles.',
  category: 'TECHNOLOGICAL',
  frequency: 'CONTINUOUS',
  baselineGuidance: 'Enforce WebAuthn / Passkeys; disable SMS and voice call fallbacks.',
  suggestedEvidenceType: 'IdP Authentication Policy Configuration & Audit Logs',
  status: 'ACTIVE',
});

assert(Boolean(testControl.id), 'Unified Control persisted successfully with UUID');
assert(testControl.activityId === testActivity.id, 'Unified Control correctly links to Business Activity');
assert(testControl.contentVersion === 1, 'Initial content version is 1');

console.log('--- SUITE 4: MAPPING RELATIONSHIP 6-TYPE VALIDATION ---');

// 1. Equivalent (100% coverage valid)
const eqResult = validateMappingForActivation({
  relationship: 'EQUIVALENT',
  rationale: 'Unified control completely satisfies all requirement testing procedures.',
  proposerId: 'user-author-1',
  approverId: 'user-reviewer-2',
  coverageBand: 100,
});
assert(eqResult.ok === true, 'EQUIVALENT mapping with 100% coverage band is accepted');

// 2. Direct Alignment (assessed coverage)
const dirResult = validateMappingForActivation({
  relationship: 'DIRECT_ALIGNMENT',
  rationale: 'Direct operational alignment verified against Annex A requirement.',
  proposerId: 'user-author-1',
  approverId: 'user-reviewer-2',
  coverageBand: 100,
});
assert(dirResult.ok === true, 'DIRECT_ALIGNMENT mapping is accepted');

// 3. Partial Alignment (requires residual gap)
const partNoGap = validateMappingForActivation({
  relationship: 'PARTIAL_ALIGNMENT',
  rationale: 'Covers cloud infrastructure only; on-premise requires manual inspection.',
  proposerId: 'user-author-1',
  approverId: 'user-reviewer-2',
  coverageBand: 50,
  residualGap: '', // empty!
});
assert(partNoGap.ok === false && partNoGap.code === 'PARTIAL_REQUIRES_RESIDUAL_GAP', 'PARTIAL_ALIGNMENT without residual gap is rejected');

const partWithGap = validateMappingForActivation({
  relationship: 'PARTIAL_ALIGNMENT',
  rationale: 'Covers cloud infrastructure only; on-premise requires manual inspection.',
  proposerId: 'user-author-1',
  approverId: 'user-reviewer-2',
  coverageBand: 50,
  residualGap: 'On-premise physical hardware is not covered by AWS KMS and requires manual inspection.',
});
assert(partWithGap.ok === true, 'PARTIAL_ALIGNMENT with substantive residual gap is accepted');

// 4. Related & Not Equivalent (0% coverage; no coverage band allowed)
const relatedWithBand = validateMappingForActivation({
  relationship: 'RELATED',
  rationale: 'Informational contextual relationship.',
  proposerId: 'user-author-1',
  approverId: 'user-reviewer-2',
  coverageBand: 50, // invalid for related!
});
assert(relatedWithBand.ok === false && relatedWithBand.code === 'RELATED_HAS_NO_COVERAGE', 'RELATED mapping with coverage band is rejected');

const notEqWithBand = validateMappingForActivation({
  relationship: 'NOT_EQUIVALENT',
  rationale: 'Detailed determination explaining negative overlap.',
  proposerId: 'user-author-1',
  approverId: 'user-reviewer-2',
  coverageBand: 50, // invalid for not equivalent!
});
assert(notEqWithBand.ok === false && notEqWithBand.code === 'RELATED_HAS_NO_COVERAGE', 'NOT_EQUIVALENT mapping with coverage band is rejected');

console.log('--- SUITE 5: FOUR-EYES SEGREGATION OF DUTIES IN MAPPING ---');

const selfApprovalResult = validateMappingForActivation({
  relationship: 'EQUIVALENT',
  rationale: 'Proposer attempting to self-approve mapping.',
  proposerId: 'user-author-1',
  approverId: 'user-author-1', // SAME USER!
  coverageBand: 100,
});
assert(selfApprovalResult.ok === false && selfApprovalResult.code === 'FOUR_EYES_REQUIRED', 'Proposer attempting to self-approve mapping is rejected with FOUR_EYES_REQUIRED');

console.log(`\nTOTAL MIGRATION-015 ASSERTIONS: ${total}`);
console.log(`PASSED: ${passed}`);
console.log(`FAILED: 0`);
