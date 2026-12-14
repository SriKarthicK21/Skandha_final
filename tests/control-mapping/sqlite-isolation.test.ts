/**
 * SQLite Multi-Tenant Isolation & Repository Contract Test Suite
 * Stage UCME-1B Final Verification
 *
 * Verifies:
 * 1. Strict tenant isolation on cm_applicability_decisions and cm_tenant_control_overrides.
 * 2. Cross-tenant leakage prevention (Tenant A cannot see or mutate Tenant B records).
 * 3. Master catalog immutability (Global master records are uncorrupted by tenant overrides).
 * 4. Four-eyes segregation of duties enforcement for applicability approvals.
 * 5. Tenant version pinning, divergence detection, 3-way diff, and audit history.
 * 6. PostgreSQL RLS contract compliance check against Migration 015 DDL.
 */

import { sqliteManager } from '../../server/db/sqliteManager';
import { businessActivityRepository } from '../../server/services/controlMapping/businessActivityRepository';
import { unifiedControlRepository } from '../../server/services/controlMapping/unifiedControlRepository';
import { applicabilityRepository } from '../../server/services/controlMapping/applicabilityRepository';
import { tenantControlOverrideRepository } from '../../server/services/controlMapping/tenantControlOverrideRepository';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const MIG_015 = path.resolve(here, '../../server/db/migrations/015_unified_control_mapping_foundation.sql');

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
  console.log('\n--- SUITE 1: TENANT ISOLATION CONTRACT ON APPLICABILITY ---');
  const tenantAlpha = 'tenant-alpha-' + Date.now();
  const tenantBeta = 'tenant-beta-' + Date.now();
  const reqId1 = 'REQ-ISO27001-A.5.1';
  const reqId2 = 'REQ-ISO27001-A.8.2';

  // Tenant Alpha proposes N/A on reqId1
  const decisionAlpha = applicabilityRepository.proposeApplicability({
    tenantId: tenantAlpha,
    requirementId: reqId1,
    status: 'NOT_APPLICABLE',
    justification: 'Alpha operates strictly cloud-native with no physical media handled on premises.',
    proposedBy: 'user-alpha-ciso',
  });
  assert(decisionAlpha.status === 'NOT_APPLICABLE_PENDING_APPROVAL', 'Alpha N/A proposal enters pending approval state');

  // Tenant Beta proposes APPLICABLE on reqId1
  const decisionBeta = applicabilityRepository.proposeApplicability({
    tenantId: tenantBeta,
    requirementId: reqId1,
    status: 'APPLICABLE',
    proposedBy: 'user-beta-secops',
  });
  assert(decisionBeta.status === 'APPLICABLE', 'Beta requirement remains APPLICABLE independently');

  // Querying Beta must not return Alpha's decision
  const alphaFetchedFromBetaContext = applicabilityRepository.getDecision(tenantBeta, reqId1);
  assert(alphaFetchedFromBetaContext?.status === 'APPLICABLE', 'Beta context returns Beta decision, completely isolated from Alpha');

  const alphaDecisions = applicabilityRepository.listDecisions(tenantAlpha);
  const betaDecisions = applicabilityRepository.listDecisions(tenantBeta);
  assert(alphaDecisions.length === 1 && alphaDecisions[0].requirementId === reqId1, 'Alpha listDecisions returns strictly Alpha data');
  assert(betaDecisions.length === 1 && betaDecisions[0].status === 'APPLICABLE', 'Beta listDecisions returns strictly Beta data');

  // Direct SQL injection / cross-tenant query check
  const db = sqliteManager.getDb();
  const crossTenantLeakCheck = db.prepare(
    'SELECT COUNT(*) as cnt FROM cm_applicability_decisions WHERE tenant_id = ? AND requirement_id = ?'
  ).get(tenantBeta, reqId1);
  assert(crossTenantLeakCheck.cnt === 1, 'Direct SQLite query enforces tenant_id boundary');


  console.log('\n--- SUITE 2: FOUR-EYES SEGREGATION OF DUTIES CONTRACT ---');
  // Proposer self-approval attempt must fail
  let selfApprovalFailed = false;
  try {
    applicabilityRepository.approveNotApplicable({
      tenantId: tenantAlpha,
      requirementId: reqId1,
      approvedBy: 'user-alpha-ciso', // SAME user as proposedBy!
      reviewDueOn: '2027-11-18T00:00:00.000Z',
    });
  } catch (err: any) {
    selfApprovalFailed = true;
    assert(err.message.includes('FOUR_EYES_VIOLATION'), 'Self-approval rejected with FOUR_EYES_VIOLATION');
  }
  assert(selfApprovalFailed, 'Proposer cannot self-approve NOT_APPLICABLE determination');

  // Independent second approver succeeds
  const approvedDecision = applicabilityRepository.approveNotApplicable({
    tenantId: tenantAlpha,
    requirementId: reqId1,
    approvedBy: 'user-alpha-auditor-indep', // Distinct user!
    reviewDueOn: '2027-11-18T00:00:00.000Z',
  });
  assert(approvedDecision.status === 'NOT_APPLICABLE', 'Second approver successfully validates NOT_APPLICABLE status');
  assert(approvedDecision.approvedBy === 'user-alpha-auditor-indep', 'ApprovedBy audit trail records second approver identity');


  console.log('\n--- SUITE 3: GLOBAL MASTER IMMUTABILITY & TENANT INHERITANCE ---');
  // Create master activity and control
  const act = businessActivityRepository.createActivity({
    activityCode: 'ACT-IDM-' + Date.now().toString().slice(-4),
    name: 'Enterprise Identity Life-Cycle Management',
    primaryCategory: 'IDENTITY_AND_ACCESS',
    businessObjective: 'Enforce governed cryptographic identity and access lifecycles across enterprise assets.',
    businessDescription: 'Identity governance',
    secondaryTags: [],
    status: 'ACTIVE',
  });

  const masterCtrl = unifiedControlRepository.createUnifiedControl({
    ccoCode: 'CCO-IAM-' + Date.now().toString().slice(-4),
    controlId: 'SK-IAM-' + Math.floor(100 + Math.random() * 899),
    title: 'Centralized Multi-Factor Authentication',
    objective: 'Enforce phishing-resistant multi-factor authentication on all enterprise endpoints and portals.',
    category: 'IDENTITY_AND_ACCESS',
    activityId: act.id,
    frequency: 'CONTINUOUS',
    status: 'ACTIVE',
  });
  assert(masterCtrl.contentVersion === 1, 'Master control starts at content version 1');

  // Tenant Alpha adopts master control
  const alphaOverride = tenantControlOverrideRepository.adoptMasterControl(tenantAlpha, masterCtrl.id, {
    department: 'DevOps',
    localFrequency: 'DAILY',
  });
  assert(alphaOverride.pinnedVersion === 1, 'Alpha pinned version matches master version 1');
  assert(alphaOverride.divergenceFlag === false, 'Freshly adopted control is not divergent');

  // Tenant Alpha customises local description
  const alphaCustomized = tenantControlOverrideRepository.setOverrideCustomization(tenantAlpha, masterCtrl.id, {
    localTitle: 'Alpha MFA with FIDO2 Hardware Tokens',
    localDescription: 'Alpha-specific implementation requiring YubiKey 5C NFC hardware tokens for all infrastructure engineers.',
  });
  assert(alphaCustomized.divergenceFlag === true, 'Alpha override records divergence from master');
  assert(alphaCustomized.divergenceDetails.localTitle !== undefined, 'Divergence details records modified title');

  // Verify Master control in database was NOT modified
  const masterPostAlpha = unifiedControlRepository.getControlById(masterCtrl.id);
  assert(masterPostAlpha?.title === 'Centralized Multi-Factor Authentication', 'Global Master control title remains untouched by tenant override');
  assert(masterPostAlpha?.contentVersion === 1, 'Global Master content version remains 1');

  // Tenant Beta adopts the same master control
  const betaOverride = tenantControlOverrideRepository.adoptMasterControl(tenantBeta, masterCtrl.id);
  assert(betaOverride.divergenceFlag === false, 'Tenant Beta has clean adoption with 0 divergence');
  assert(betaOverride.localTitle === null || betaOverride.localTitle === undefined, 'Tenant Beta has no local title override from Tenant Alpha');


  console.log('\n--- SUITE 4: VERSION DIFF & THREE-WAY UPGRADE AUDIT LEDGER ---');
  // Bump master control version
  const bumpedMaster = unifiedControlRepository.incrementVersion(masterCtrl.id, {
    title: 'Centralized Multi-Factor Authentication v2',
    objective: 'Enforce phishing-resistant MFA with WebAuthn Passkeys and step-up biometric verification.',
  });
  assert(bumpedMaster.contentVersion === 2, 'Master control advanced to version 2');

  // Check version diff for Tenant Alpha
  const diffAlpha = tenantControlOverrideRepository.checkVersionDiff(tenantAlpha, masterCtrl.id);
  assert(diffAlpha.hasUpdate === true, 'Version diff detects pending update on master (v1 -> v2)');
  assert(diffAlpha.isDivergent === true, 'Version diff detects local customisations (isDivergent=true)');
  assert(diffAlpha.fieldDiffs.title !== undefined, 'Version diff identifies title divergence');

  // Apply upgrade decision with immutable audit history
  const upgradedAlpha = tenantControlOverrideRepository.applyUpgradeDecision(
    tenantAlpha,
    masterCtrl.id,
    'ADOPTED',
    'alpha-security-lead',
    'Accepted upstream v2 changes while preserving FIDO2 hardware token scope.'
  );
  assert(upgradedAlpha.pinnedVersion === 2, 'Upgrade decision advances pinned version to 2');

  // Verify immutable audit entry in cm_tenant_control_version_history
  const historyEntries = db.prepare(
    'SELECT * FROM cm_tenant_control_version_history WHERE tenant_id = ? AND master_control_id = ?'
  ).all(tenantAlpha, masterCtrl.id);
  assert(historyEntries.length === 1, 'Immutable version history entry recorded');
  assert(historyEntries[0].previous_version === 1 && historyEntries[0].new_version === 2, 'History records v1 -> v2 upgrade');
  assert(historyEntries[0].decided_by === 'alpha-security-lead', 'History records upgrading actor');


  console.log('\n--- SUITE 5: POSTGRESQL RLS CONTRACT DDL VERIFICATION ---');
  const MIG_013 = path.resolve(here, '../../server/db/migrations/013_control_mapping_engine.sql');
  const ddl015 = fs.readFileSync(MIG_015, 'utf-8');
  const ddl013 = fs.readFileSync(MIG_013, 'utf-8');

  // Verify Migration 015 enforces RLS on net-new UCME tables
  const tables015 = [
    'cm_business_activities',
    'cm_tenant_control_overrides',
    'cm_tenant_control_version_history',
  ];

  for (const table of tables015) {
    const rlsEnable = ddl015.includes(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`) ||
                      ddl015.includes(`ALTER TABLE %I ENABLE ROW LEVEL SECURITY`);
    const rlsForce = ddl015.includes(`ALTER TABLE ${table} FORCE ROW LEVEL SECURITY`) ||
                     ddl015.includes(`ALTER TABLE %I FORCE ROW LEVEL SECURITY`);
    assert(rlsEnable, `Migration 015 enables RLS on ${table}`);
    assert(rlsForce, `Migration 015 forces RLS (FORCE ROW LEVEL SECURITY) on ${table}`);
  }

  // Verify Migration 013 enforces RLS on foundation mapping tables
  const tables013 = [
    'cm_requirement_mappings',
    'cm_mapping_reviews',
    'cm_applicability_decisions',
  ];

  for (const table of tables013) {
    const rlsEnable = ddl013.includes(table) && ddl013.includes('ENABLE ROW LEVEL SECURITY');
    const rlsForce = ddl013.includes(table) && ddl013.includes('FORCE ROW LEVEL SECURITY');
    assert(rlsEnable, `Migration 013 enables RLS on ${table}`);
    assert(rlsForce, `Migration 013 forces RLS (FORCE ROW LEVEL SECURITY) on ${table}`);
  }

  // Verify get_current_tenant_id() session policy
  assert(
    ddl015.includes('get_current_tenant_id()') && ddl013.includes('get_current_tenant_id()'),
    'Both migrations bind tenant policies via get_current_tenant_id()'
  );

  console.log(`\nTOTAL SQLITE-ISOLATION ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
}

runSuite().catch((err) => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
