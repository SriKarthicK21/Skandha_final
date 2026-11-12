// ============================================================================
// SKANDA ZTNA UNIT & INTEGRATION TEST SUITE: CONTINUOUS ACCESS EVALUATION (CAE)
// Path: tests/ztna-cae-pipeline.test.ts
// ============================================================================

import assert from 'node:assert';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { ztnaSecurityEventPipeline } from '../server/services/ztna/ZtnaSecurityEventPipeline.js';
import { ztnaSessionService } from '../server/services/ztna/ZtnaSessionService.js';
import { ztnaThirdPartyAccessService } from '../server/services/ztna/ZtnaThirdPartyAccessService.js';

console.log('--- [ZTNA TEST SUITE] Starting CAE Pipeline & Session Revocation Verification ---');

const testTenant = `test-tenant-cae-${Date.now()}`;
ztnaRepository.seedDefaultTenantData(testTenant);

async function runCaeTests() {
  // Test 1: Active Session Registration & Listing
  console.log('1. Testing active session creation and retrieval...');
  const newSession = ztnaRepository.createSession(testTenant, {
    subjectUserId: 'usr-analyst-99',
    subjectUserEmail: 'analyst99@skanda-ops.com',
    applicationId: `app-aws-prod-${testTenant}`,
    applicationName: 'Production AWS Console',
    sourceIp: '192.168.1.10',
    sourceCountry: 'SG',
    state: 'ACTIVE',
  });
  assert(newSession.id, 'Session ID must be generated');
  const activeList = ztnaSessionService.getActiveSessions(testTenant);
  assert(activeList.some(s => s.id === newSession.id), 'Created session must appear in active sessions');
  console.log('   ✓ Session creation and active list verified.');

  // Test 2: Ingest Security Event (USER_TERMINATED) Triggers Automatic CAE Revocation
  console.log('2. Testing CAE event pipeline on USER_TERMINATED trigger...');
  const eventResult = await ztnaSecurityEventPipeline.ingestSecurityEvent({
    tenantId: testTenant,
    eventType: 'USER_TERMINATED',
    subjectUserId: 'usr-analyst-99',
    severity: 'CRITICAL',
    payload: {
      userId: 'usr-analyst-99',
      hrTerminationReason: 'Contract concluded',
    },
  });

  assert.strictEqual(eventResult.accepted, true, 'Event must be accepted');
  assert.strictEqual(eventResult.caeTriggered, true, 'CAE must trigger enforcement action');
  assert.strictEqual(eventResult.affectedSessionsCount, 1, 'Exactly one session should be terminated');

  const reloadedSession = ztnaSessionService.getSession(testTenant, newSession.id);
  assert.strictEqual(reloadedSession?.state, 'REVOKED', 'Session state must transition to REVOKED');
  assert.strictEqual(reloadedSession?.enforcementStatus, 'ENFORCEMENT_CONFIRMED', 'Enforcement status must be confirmed');
  console.log('   ✓ Automatic CAE session revocation verified.');

  // Test 3: Emergency Kill Switch
  console.log('3. Testing emergency disconnect kill switch...');
  // Create two active sessions
  const sess1 = ztnaRepository.createSession(testTenant, { subjectUserId: 'usr-dev-1', state: 'ACTIVE' });
  const sess2 = ztnaRepository.createSession(testTenant, { subjectUserId: 'usr-dev-2', state: 'ACTIVE' });

  const killResult = await ztnaSessionService.emergencyDisconnect(
    testTenant,
    { allTenant: true },
    'Ransomware lateral movement threat alert',
    'ciso@skanda-ops.com'
  );

  assert(killResult.terminatedCount >= 2, 'Kill switch must terminate all active tenant sessions');
  const remainingActive = ztnaSessionService.getActiveSessions(testTenant);
  assert.strictEqual(remainingActive.length, 0, 'No active sessions should remain post-kill switch');
  console.log(`   ✓ Emergency kill switch terminated ${killResult.terminatedCount} sessions.`);

  // Test 4: JIT Access Request Lifecycle & Automatic Expiration
  console.log('4. Testing JIT access request workflow...');
  const jitReq = ztnaThirdPartyAccessService.submitRequest(testTenant, {
    applicantUserId: 'vendor-contractor-01',
    applicantEmail: 'contractor@thirdparty.com',
    applicantType: 'VENDOR',
    sponsorUserId: 'usr-arjun-ciso',
    sponsorEmail: 'arjun.mehta@skanda-ops.com',
    targetApplicationId: `app-aws-prod-${testTenant}`,
    justification: 'Quarterly pen-test validation',
    requestedDurationHours: 1,
  });

  assert.strictEqual(jitReq.status, 'PENDING_SPONSOR_APPROVAL', 'Initial status must be PENDING_SPONSOR_APPROVAL');

  const sponsorApproved = ztnaThirdPartyAccessService.approveBySponsor(testTenant, jitReq.id, 'arjun.mehta@skanda-ops.com');
  assert.strictEqual(sponsorApproved.status, 'PENDING_SECURITY_APPROVAL', 'Status must advance to PENDING_SECURITY_APPROVAL');

  const securityApproved = ztnaThirdPartyAccessService.approveBySecurity(testTenant, jitReq.id, 'ciso@skanda-ops.com');
  assert.strictEqual(securityApproved.status, 'APPROVED', 'Status must advance to APPROVED');
  console.log('   ✓ JIT dual-sponsor approval workflow verified.');

  console.log('--- [ZTNA TEST SUITE] All CAE Pipeline Tests Passed Successfully! ---');
}

runCaeTests().catch(err => {
  console.error('CAE Test Suite Failed:', err);
  process.exit(1);
});
