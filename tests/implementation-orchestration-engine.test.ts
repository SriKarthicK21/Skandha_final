// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// Automated Regression Test Suite: Implementation Orchestration & Evidence Intelligence
// Path: tests/implementation-orchestration-engine.test.ts
// ============================================================================

import { implementationOrchestrationService } from '../server/services/ImplementationOrchestrationService';

console.log('================================================================');
console.log('SKANDA Continuous Compliance Journey & Evidence Pipeline Tests');
console.log('Stages: 1. Discover | 2. Assess | 3. Implement | 4. Evidence | 5. Validate | 6. Audit Ready');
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
  const tenantId = 'tenant_skanda';

  // TEST 1: Retrieve Initial Journey
  console.log('\n--- SUITE 1: CONTINUOUS COMPLIANCE JOURNEY ORCHESTRATION ---');
  const implementations = implementationOrchestrationService.getImplementations(tenantId);
  assert(implementations.length > 0, 'Implementations exist for tenant', `Found ${implementations.length} implementation(s)`);

  const journey = implementationOrchestrationService.getActiveJourney(tenantId);
  assert(journey.stages.length === 6, 'Journey exposes exactly 6 canonical stages', `Stages: ${journey.stages.map(s => s.title).join(' -> ')}`);
  assert(journey.currentStage === 4, 'Default active stage is Stage 4 (Evidence)', `Current stage number: ${journey.currentStage}`);
  assert(journey.selectedFrameworks.includes('ISO_27001_2022'), 'Implementation targets ISO_27001_2022');
  assert(journey.selectedFrameworks.includes('SOC_2_TYPE_2'), 'Implementation targets SOC_2_TYPE_2');

  // TEST 2: Inspect Stage 1 (Discover)
  const stage1 = journey.stages.find(s => s.stageCode === 1)!;
  assert(stage1.status === 'completed', 'Stage 1 (Discover) is completed', `Status: ${stage1.status}`);
  assert(stage1.deliverables.length >= 2, 'Stage 1 contains required deliverables', `Deliverables: ${stage1.deliverables.length}`);
  assert(stage1.activities.every(a => a.completed), 'Stage 1 activities are all completed');

  // TEST 3: Inspect Stage 4 (Evidence)
  const stage4 = journey.stages.find(s => s.stageCode === 4)!;
  assert(stage4.status === 'in_progress', 'Stage 4 (Evidence) is in_progress', `Status: ${stage4.status}`);
  assert(stage4.assignedOwner.name === 'Arjun Mehta', 'Stage 4 owner is assigned', `Owner: ${stage4.assignedOwner.name}`);

  // TEST 4: Toggle an Activity Checklist Item
  const initialCompletedCount = stage4.activities.filter(a => a.completed).length;
  const targetActivity = stage4.activities.find(a => !a.completed);
  assert(!!targetActivity, 'Found an incomplete activity in Stage 4 to toggle');

  if (targetActivity) {
    const res = implementationOrchestrationService.markActivity(
      journey.id,
      targetActivity.id,
      true,
      'Automated Regression Test'
    );
    assert(res.success === true, 'Activity successfully marked completed', `Activity: ${targetActivity.title}`);

    const refreshedJourney = implementationOrchestrationService.getActiveJourney(tenantId);
    const refreshedStage4 = refreshedJourney.stages.find(s => s.stageCode === 4)!;
    const newCompletedCount = refreshedStage4.activities.filter(a => a.completed).length;
    assert(newCompletedCount === initialCompletedCount + 1, 'Stage completion count dynamically incremented');
  }

  // TEST 5: Stage Gating & Dependencies (Cannot skip to Stage 6 while Stage 5 is not completed)
  const prematureRes = implementationOrchestrationService.approveStage(
    journey.id,
    6,
    'Arjun Mehta (CISO)',
    'Attempting premature approval without prerequisite completion'
  );
  assert(prematureRes.success === false, 'Strict business gatekeeper blocked skipping unfulfilled stages', prematureRes.error);

  // TEST 6: Stage Approval & Transition
  // Complete remaining activities in Stage 4 to satisfy exit criteria
  const currentStage4 = implementationOrchestrationService.getActiveJourney(tenantId).stages.find(s => s.stageCode === 4)!;
  for (const act of currentStage4.activities) {
    if (!act.completed) {
      implementationOrchestrationService.markActivity(journey.id, act.id, true, 'Test Suite Verification');
    }
  }

  const approvalReq = implementationOrchestrationService.requestStageApproval(
    journey.id,
    4,
    'Priya Sharma (GRC Analyst)',
    'All mandatory deliverables prepared and controls verified'
  );
  assert(approvalReq.success === true, 'Approval request logged with status pending_approval');

  const approveRes = implementationOrchestrationService.approveStage(
    journey.id,
    4,
    'Arjun Mehta (CISO)',
    'Stage 4 evidence linking fully verified against Annex A controls'
  );
  assert(approveRes.success === true, 'Stage 4 successfully transitioned to completed');

  // Stage 5 should now be unlocked and started
  const refreshedJourney2 = implementationOrchestrationService.getActiveJourney(tenantId);
  const stage5 = refreshedJourney2.stages.find(s => s.stageCode === 5)!;
  assert(stage5.status === 'in_progress', 'Stage 5 (Validate) automatically unlocked to in_progress upon Stage 4 sign-off');

  // TEST 7: Reopening a Stage Requires Justification & Creates Audit Trail
  const reopenWithoutJustification = implementationOrchestrationService.reopenStage(
    journey.id,
    4,
    'Arjun Mehta (CISO)',
    ''
  );
  assert(reopenWithoutJustification.success === false, 'Reopening stage requires non-empty regulatory justification');

  const reopenWithJustification = implementationOrchestrationService.reopenStage(
    journey.id,
    4,
    'Arjun Mehta (CISO)',
    'External auditor requested updated penetration testing evidence for Q4 boundary'
  );
  assert(reopenWithJustification.success === true, 'Stage status updated to reopened with documented justification');
  assert(reopenWithJustification.stage?.status === 'reopened', 'Stage status reflects reopened in ledger');

  // Reset Stage 4 to in_progress for continuous operation
  implementationOrchestrationService.startStage(journey.id, 4, 'Arjun Mehta');

  // ----------------------------------------------------------------------------
  // SUITE 2: EVIDENCE INTELLIGENCE PIPELINE TESTS
  // ----------------------------------------------------------------------------
  console.log('\n--- SUITE 2: EVIDENCE INTELLIGENCE PIPELINE & WORM INTEGRITY ---');

  // TEST 8: Ingestion Desk (Step 1)
  const initialPipeline = implementationOrchestrationService.getPipelineEvidence(tenantId);
  assert(initialPipeline.length >= 3, 'Pipeline retrieves ingested evidentiary records', `Count: ${initialPipeline.length}`);

  const ingestedItem = implementationOrchestrationService.ingestDocument({
    tenantId,
    title: 'CloudFlare Web Application Firewall (WAF) Rule Deployment & Block Logs',
    fileName: 'cloudflare_waf_rules_2026.json',
    mimeType: 'application/json',
    fileSize: 45200,
    department: 'SecOps / IT',
    uploadedBy: 'Alex Chen (SecOps Engineer)',
    extractedText: '{"waf_rules": [{"id": "rule-owasp-sqli", "action": "block", "mode": "enforced"}]}'
  });

  assert(ingestedItem.status === 'uploaded', 'New artifact ingested at Step 1 (Ingestion) with status uploaded');
  assert(!!ingestedItem.sha256Hash, 'Artifact assigned immutable SHA-256 cryptographic digest upon intake', `SHA: ${ingestedItem.sha256Hash.substring(0, 16)}...`);
  assert(ingestedItem.antivirusScanStatus === 'CLEAN', 'Antivirus scan status verified as CLEAN');

  // TEST 9: AI Analysis Desk (Step 2)
  const analyzeRes = implementationOrchestrationService.analyzeEvidence(ingestedItem.id);
  assert(analyzeRes.success === true, 'AI analysis executed successfully');
  assert(analyzeRes.evidence?.status === 'analyzing', 'Artifact advanced to Step 2 (AI Analysis)');
  assert(!!analyzeRes.evidence?.aiClassification, 'AI Classification generated');
  assert((analyzeRes.evidence?.aiClassification?.confidenceScore || 0) >= 0.85, 'AI classification confidence score meets threshold');

  // TEST 10: Control Mapping Desk (Step 3)
  const mapRes = implementationOrchestrationService.mapControls(
    ingestedItem.id,
    ['A.8.20', 'CC6.6', 'MAS-TRM-8.1'],
    ['ISO/IEC 27001:2022', 'SOC 2 Type II', 'MAS TRM']
  );
  assert(mapRes.success === true, 'Control mapping executed successfully');
  assert(mapRes.evidence?.status === 'mapped', 'Artifact advanced to Step 3 (Control Mapping)');
  assert((mapRes.evidence?.mappedControlCodes.length || 0) >= 3, 'Multi-framework controls linked across ISO 27001, SOC 2, and MAS TRM');

  // TEST 11: Auditor Validation Desk (Step 4 & 5)
  const validateRes = implementationOrchestrationService.validateEvidence(
    ingestedItem.id,
    'APPROVED',
    'Arjun Mehta (Lead Auditor)',
    'WAF rules demonstrate active mitigation against OWASP Top 10 web injection vectors.'
  );
  assert(validateRes.success === true, 'Auditor review completed successfully');
  assert(validateRes.evidence?.status === 'verified', 'Approved artifact advanced to Evidence Ready Vault (Step 5) with status verified');
  assert(validateRes.evidence?.validationDecision === 'APPROVED', 'Review decision logged as APPROVED');
  assert(!!validateRes.evidence?.wormBlockId, 'Cryptographic WORM Block ID registered', `Block ID: ${validateRes.evidence?.wormBlockId}`);

  // TEST 12: Contextual Intelligence & Recommendations
  console.log('\n--- SUITE 3: CONTEXTUAL INTELLIGENCE & DEPARTMENTS ---');
  const intelligence = implementationOrchestrationService.getIntelligence(journey.id);
  assert(intelligence.length >= 3, 'Implementation Intelligence engine generated actionable recommendations');
  assert(intelligence.some(i => i.severity === 'high'), 'Includes high severity remediation actions');

  const deptProgress = implementationOrchestrationService.getDepartmentProgress(tenantId);
  assert(deptProgress.length >= 4, 'Department accountability matrix generated for IT, HR, Legal, DevOps');
  assert(deptProgress.every(d => d.applicableControlsCount >= d.evidenceCollectedCount), 'Department control evidence collection integrity maintained');

  console.log('\n================================================================');
  console.log(`ALL TESTS PASSED! (${passedTests} / ${totalTests} assertions)`);
  console.log('Continuous Compliance Journey & Evidence Pipeline Engine: 100% Verified');
  console.log('================================================================');
}

runTestSuite().catch(err => {
  console.error('\nTest suite failed with error:', err);
  process.exit(1);
});
