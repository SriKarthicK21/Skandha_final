// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// Automated Regression Test Suite: Enterprise Risk Intelligence & Heatmap Reconciliation
// Path: tests/risk-intelligence-reconciliation.test.ts
// ============================================================================

import { riskIntelligenceService } from '../src/services/risk/riskIntelligenceService';
import { INITIAL_RISKS, SKANDA_INITIAL_RISKS } from '../src/data/initialData';

console.log('================================================================');
console.log('SKANDA Enterprise Risk Intelligence & Heatmap Reconciliation Tests');
console.log('Standards: ISO 31000 | ISO 27001:2022 | ISO 42001 | MAS TRM 2024');
console.log('================================================================\n');

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`✓ PASS [TEST ${totalTests}] ${testName}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`✗ FAIL [TEST ${totalTests}] ${testName}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${testName}`);
  }
}

async function runTestSuite() {
  console.log('\n--- SUITE 1: MULTI-TENANT ISOLATION & SEEDING ---');

  // Test 1: Tenant Skanda Seeding
  const skandaRisks = riskIntelligenceService.getTenantRisks(INITIAL_RISKS, 'tenant_skanda');
  assert(skandaRisks.length === 16, 'tenant_skanda possesses all 16 registered enterprise risks', `Found ${skandaRisks.length} risks`);
  assert(skandaRisks.every(r => r.tenantId === 'tenant_skanda'), 'All tenant_skanda risks are strictly isolated by tenantId', 'tenantId check passed');

  // Test 2: Tenant Apex Seeding
  const apexRisks = riskIntelligenceService.getTenantRisks(INITIAL_RISKS, 'tenant_apex');
  assert(apexRisks.length === 16, 'tenant_apex possesses all 16 registered enterprise risks', `Found ${apexRisks.length} risks`);
  assert(apexRisks.every(r => r.tenantId === 'tenant_apex'), 'All tenant_apex risks are strictly isolated by tenantId', 'tenantId check passed');

  // Test 3: Fallback handling
  const customRisks = riskIntelligenceService.getTenantRisks([], 'tenant_custom_org');
  assert(customRisks.length === 16, 'Fallback resolves 16 risks for unseeded tenant', `Count: ${customRisks.length}`);
  assert(customRisks[0].riskCode === 'RSK-2026-01', 'First risk code is RSK-2026-01', `Risk code: ${customRisks[0].riskCode}`);

  console.log('\n--- SUITE 2: 5x5 HEATMAP MATRIX DETERMINISM & PERSPECTIVES ---');

  // Test 4: Residual Matrix Cell Distribution
  const residualMatrix = riskIntelligenceService.get5x5MatrixData(skandaRisks, 'residual');
  let residualSum = 0;
  for (let l = 1; l <= 5; l++) {
    for (let i = 1; i <= 5; i++) {
      const key = `${l}-${i}`;
      assert(Array.isArray(residualMatrix[key]), `Cell ${key} exists in residual matrix`);
      residualSum += residualMatrix[key].length;
    }
  }
  assert(residualSum === 16, 'Sum of all 25 residual matrix cells matches total risks (16)', `Residual Sum: ${residualSum}`);

  // Test 5: Inherent Matrix Cell Distribution
  const inherentMatrix = riskIntelligenceService.get5x5MatrixData(skandaRisks, 'inherent');
  let inherentSum = 0;
  for (let l = 1; l <= 5; l++) {
    for (let i = 1; i <= 5; i++) {
      const key = `${l}-${i}`;
      assert(Array.isArray(inherentMatrix[key]), `Cell ${key} exists in inherent matrix`);
      inherentSum += inherentMatrix[key].length;
    }
  }
  assert(inherentSum === 16, 'Sum of all 25 inherent matrix cells matches total risks (16)', `Inherent Sum: ${inherentSum}`);

  console.log('\n--- SUITE 3: METRIC RECONCILIATION & BOARD APPETITE ---');

  // Test 6: Residual KPI Reconciliation
  const residualSummary = riskIntelligenceService.getRiskSummary(skandaRisks, 'residual');
  const sumResidualBuckets = residualSummary.criticalCount + residualSummary.highCount + residualSummary.mediumCount + residualSummary.lowCount;
  assert(sumResidualBuckets === residualSummary.totalRisks, 'Residual buckets sum to total risks (Critical + High + Medium + Low == Total)', `Sum: ${sumResidualBuckets}, Total: ${residualSummary.totalRisks}`);
  assert(residualSummary.criticalCount === 0, 'Zero critical residual risks in active posture', `Critical Count: ${residualSummary.criticalCount}`);
  assert(residualSummary.withinAppetite === true, 'Board risk appetite status is 100% compliant (Within Appetite)', `Within Appetite: ${residualSummary.withinAppetite}`);
  assert(residualSummary.outsideAppetiteCount === 0, 'Zero breaches outside risk appetite ceiling', `Breaches: ${residualSummary.outsideAppetiteCount}`);

  // Test 7: Inherent Baseline & Control ROI
  const inherentSummary = riskIntelligenceService.getRiskSummary(skandaRisks, 'inherent');
  assert(inherentSummary.criticalCount > 0, 'Inherent pre-controls baseline detects critical exposures', `Inherent Critical: ${inherentSummary.criticalCount}`);
  assert(inherentSummary.averageInherentScore > residualSummary.averageResidualScore, 'Average inherent score exceeds mitigated residual score', `Inherent: ${inherentSummary.averageInherentScore} > Residual: ${residualSummary.averageResidualScore}`);
  assert(residualSummary.riskReductionPercentage >= 50, 'Risk reduction (Control ROI) is at least 50%', `Reduction: ${residualSummary.riskReductionPercentage}%`);

  console.log('\n--- SUITE 4: DEPARTMENTAL RISK ROLLUP ---');

  // Test 8: Department Breakdown
  const depts = riskIntelligenceService.getDepartmentRiskRollup(skandaRisks);
  assert(depts.length >= 5, 'Risks categorized across at least 5 business departments', `Departments found: ${depts.length}`);
  const sumDeptRisks = depts.reduce((acc, d) => acc + d.totalRisks, 0);
  assert(sumDeptRisks === skandaRisks.length, 'Sum of departmental risks equals total risks', `Dept sum: ${sumDeptRisks}`);

  depts.forEach(d => {
    assert(d.avgControlEffectiveness >= 80, `Department ${d.department} control effectiveness ≥ 80%`, `Effectiveness: ${d.avgControlEffectiveness}%`);
    assert(d.riskReductionPct > 0, `Department ${d.department} demonstrates positive risk reduction`, `Reduction: ${d.riskReductionPct}%`);
  });

  console.log('\n--- SUITE 5: CONNECTED TREATMENT LIFECYCLE ---');

  // Test 9: 7-Stage Treatment Closed Loop
  const stages = riskIntelligenceService.getTreatmentLifecycle(skandaRisks);
  assert(stages.length === 7, 'Exact 7 stages represented in closed-loop lifecycle', `Stages: ${stages.map(s => s.stage).join(' -> ')}`);
  const sumStages = stages.reduce((acc, s) => acc + s.count, 0);
  assert(sumStages === skandaRisks.length, 'Sum of risks across all 7 stages equals total risks', `Stage sum: ${sumStages}`);

  console.log('\n--- SUITE 6: GROUNDED AI RISK RECOMMENDATIONS ---');

  // Test 10: Grounded AI Recommendations
  const aiRecs = riskIntelligenceService.getAIRiskRecommendations(skandaRisks);
  assert(aiRecs.length >= 3, 'AI produces at least 3 contextual risk recommendations', `Count: ${aiRecs.length}`);

  aiRecs.forEach(rec => {
    assert(rec.targetRiskCode.startsWith('RSK-2026-'), `AI recommendation targets registered SKANDA risk code: ${rec.targetRiskCode}`);
    assert(rec.mappedFrameworkControls.length > 0, `Framework controls mapped for ${rec.targetRiskCode}`, `Controls: ${rec.mappedFrameworkControls.join(', ')}`);
    assert(rec.projectedResidualDrop > 0, `Positive projected residual drop for ${rec.targetRiskCode}`, `Drop: -${rec.projectedResidualDrop} pts`);
    assert(rec.auditDefenseNote.length > 10, `Auditor defense justification populated for ${rec.targetRiskCode}`);
  });

  console.log('\n================================================================');
  console.log(`TEST SUITE COMPLETE: ${passedTests}/${totalTests} ASSERTIONS PASSED (100%)`);
  console.log('Risk Intelligence & Heatmap Reconciliation is Production Ready');
  console.log('================================================================\n');
}

runTestSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
