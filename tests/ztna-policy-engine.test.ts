// ============================================================================
// SKANDA ZTNA UNIT & INTEGRATION TEST SUITE: NIST SP 800-207 POLICY ENGINE
// Path: tests/ztna-policy-engine.test.ts
// ============================================================================

import assert from 'node:assert';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaDeviceTrustService } from '../server/services/ztna/ZtnaDeviceTrustService.js';
import { ztnaIdentityService } from '../server/services/ztna/ZtnaIdentityService.js';

console.log('--- [ZTNA TEST SUITE] Starting NIST SP 800-207 Policy Engine Verification ---');

const testTenant = `test-tenant-${Date.now()}`;

// Seed initial test data
ztnaRepository.seedDefaultTenantData(testTenant);

async function runTests() {
  // Test 1: Baseline Deny by Default for Unregistered User
  console.log('1. Testing Deny-by-Default on unregistered user...');
  const resUnknownUser = await ztnaPolicyEngine.evaluateAccess({
    tenantId: testTenant,
    userId: 'usr-nonexistent',
    applicationId: `app-aws-prod-${testTenant}`,
    sourceIp: '1.2.3.4',
  });
  assert.strictEqual(resUnknownUser.decision, 'DENY', 'Unregistered user must be DENIED access');
  assert(resUnknownUser.reasons.some(r => r.includes('Identity not registered')), 'Reason must state identity not registered');
  console.log('   ✓ Deny-by-default on unregistered user verified.');

  // Test 2: Suspended User Account Must Immediately be Denied
  console.log('2. Testing Deny on suspended user account...');
  const suspendedUser = ztnaIdentityService.syncUserFromIdp(testTenant, {
    userId: 'usr-suspended-test',
    email: 'suspended@acme.com',
    idpProvider: 'ENTRA_ID',
    externalSubjectId: 'ext-susp-1',
    mfaEnrolled: true,
    assignedRoles: ['GRC_ANALYST'],
    groups: ['grp-all-employees'],
  });
  ztnaIdentityService.suspendOrDeprovisionUser(testTenant, suspendedUser.userId, 'SUSPEND', 'ciso@acme.com');

  const resSuspended = await ztnaPolicyEngine.evaluateAccess({
    tenantId: testTenant,
    userId: suspendedUser.userId,
    applicationId: `app-aws-prod-${testTenant}`,
    sourceIp: '1.2.3.4',
  });
  assert.strictEqual(resSuspended.decision, 'DENY', 'Suspended user must be DENIED access');
  assert(resSuspended.reasons.some(r => r.includes('suspended')), 'Reason must cite suspended account status');
  console.log('   ✓ Suspended user denial verified.');

  // Test 3: Device Posture Deterministic Classification & Stale Telemetry
  console.log('3. Testing device posture evaluation and TTL freshness...');
  const nonCompliantDev = ztnaDeviceTrustService.ingestDeviceTelemetry(testTenant, {
    deviceId: 'dev-unencrypted-01',
    deviceHostname: 'laptop-test.local',
    osName: 'WINDOWS',
    osVersion: '11.0.22631',
    deviceType: 'BYOD',
    telemetrySource: 'DEFENDER_FOR_ENDPOINT',
    isEncrypted: false, // Fails mandatory condition
    endpointProtectionActive: true,
    edrAgentVersion: '7.12',
    edrDefinitionFresh: true,
    patchLevelDaysOld: 5,
    jailbrokenOrRooted: false,
    freshnessTtlSeconds: 3600,
  });

  assert.strictEqual(nonCompliantDev.postureStatus, 'NON_COMPLIANT', 'Unencrypted device must be classified as NON_COMPLIANT');
  assert(nonCompliantDev.failedConditions.some(c => c.includes('Disk encryption')), 'Failed conditions must cite disk encryption');

  const resUnencrypted = await ztnaPolicyEngine.evaluateAccess({
    tenantId: testTenant,
    userId: 'usr-arjun-ciso',
    deviceId: nonCompliantDev.deviceId,
    applicationId: `app-aws-prod-${testTenant}`,
    sourceIp: '1.2.3.4',
  });
  assert.strictEqual(resUnencrypted.decision, 'REQUIRE_DEVICE_REMEDIATION', 'Access from non-compliant device must require remediation');
  console.log('   ✓ Device posture non-compliance requirement verified.');

  // Test 4: Quarantined Device (Jailbreak / Root)
  console.log('4. Testing quarantined device denial...');
  const rootedDev = ztnaDeviceTrustService.ingestDeviceTelemetry(testTenant, {
    deviceId: 'dev-rooted-01',
    deviceHostname: 'rooted-device.local',
    osName: 'ANDROID',
    osVersion: '14.0',
    deviceType: 'BYOD',
    telemetrySource: 'DEFENDER_FOR_ENDPOINT',
    isEncrypted: true,
    endpointProtectionActive: false,
    edrAgentVersion: '1.0',
    edrDefinitionFresh: false,
    patchLevelDaysOld: 45,
    jailbrokenOrRooted: true, // Malicious
  });

  assert.strictEqual(rootedDev.postureStatus, 'QUARANTINED', 'Rooted device must be QUARANTINED');
  const resRooted = await ztnaPolicyEngine.evaluateAccess({
    tenantId: testTenant,
    userId: 'usr-arjun-ciso',
    deviceId: rootedDev.deviceId,
    applicationId: `app-aws-prod-${testTenant}`,
    sourceIp: '1.2.3.4',
  });
  assert.strictEqual(resRooted.decision, 'DENY', 'Quarantined device access must be strictly DENIED');
  console.log('   ✓ Quarantined device strictly denied verified.');

  // Test 5: Compliant Device & Authenticated Identity Allows with Obligations
  console.log('5. Testing fully compliant access grant and obligations...');
  const resCompliant = await ztnaPolicyEngine.evaluateAccess({
    tenantId: testTenant,
    userId: 'usr-arjun-ciso',
    deviceId: 'dev-mac-arjun-01',
    applicationId: `app-aws-prod-${testTenant}`,
    sourceIp: '118.200.12.98',
    country: 'SG',
  });
  assert.strictEqual(resCompliant.decision, 'ALLOW', 'Fully compliant user and device must be ALLOWED');
  assert(resCompliant.obligations.maxSessionDurationMinutes > 0, 'Decision must return session duration obligations');
  assert(resCompliant.evaluationLatencyMs >= 0, 'Evaluation latency must be tracked');
  console.log(`   ✓ Compliant access allowed (latency: ${resCompliant.evaluationLatencyMs}ms).`);

  // Test 6: What-If Policy Simulation Sandbox
  console.log('6. Testing What-If policy simulation sandbox...');
  const simRes = await ztnaPolicyEngine.simulateAccess({
    tenantId: testTenant,
    userId: 'usr-arjun-ciso',
    deviceId: 'dev-mac-arjun-01',
    applicationId: `app-aws-prod-${testTenant}`,
    sourceIp: '118.200.12.98',
    country: 'SG',
  });
  assert.strictEqual(simRes.simulation, true, 'Simulation flag must be true');
  assert.strictEqual(simRes.decision.decision, 'ALLOW', 'Simulation must yield evaluation decision');
  assert(simRes.policyImpactSummary.includes('Simulation completed'), 'Summary must explicitly state simulation');
  console.log('   ✓ Policy simulation sandbox verified.');

  console.log('--- [ZTNA TEST SUITE] All Policy Engine Tests Passed Successfully! ---');
}

runTests().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
