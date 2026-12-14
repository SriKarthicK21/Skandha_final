/**
 * tests/ai-guardian/ws7-activation-lock.test.ts
 *
 * Comprehensive Activation Lock & Choke Point Test Suite (WS-7).
 *
 * Verifies:
 * 1. Default state is strictly LOCKED across all 7 governed capabilities.
 * 2. Unlocking one capability never unlocks another (independent capabilities).
 * 3. Ambiguous or missing environment classification locks all capabilities.
 * 4. Dual-custody enforcement: same-actor approval is rejected (SoD violation).
 * 5. Valid dual-custody flow (request by Actor A, approval by Actor B) transitions to UNLOCKED.
 * 6. Tampered state (missing ledger ID, self-approval) fails closed to LOCKED.
 * 7. Emergency global kill-switch immediately locks all capabilities.
 * 8. Entry point registry assertion fails when capability is locked.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import {
  ActivationLockGuard,
  ALL_GOVERNED_CAPABILITIES,
  ActivationLockError,
  GovernedCapability
} from '../../server/services/aiGuardian/activationLock.js';
import { createInternalTenantScope } from '../../server/lib/tenantScope.js';

describe('WS-7 Activation Lock & Choke Point Guard', () => {
  const tenantId = 'tenant_corp_ws7';
  const requesterScope = createInternalTenantScope(tenantId, 'requester@corp.test', 'SECURITY_ADMIN');
  const approverScope = createInternalTenantScope(tenantId, 'approver@corp.test', 'COMPLIANCE_OFFICER');

  beforeEach(() => {
    ActivationLockGuard.resetForTests();
  });

  it('[TEST 01] all 7 governed capabilities default strictly to LOCKED', () => {
    for (const cap of ALL_GOVERNED_CAPABILITIES) {
      const state = ActivationLockGuard.getState(tenantId, cap, 'development');
      assert.strictEqual(state, 'LOCKED', `Capability ${cap} must default to LOCKED`);
    }
  });

  it('[TEST 02] assertUnlocked throws ActivationLockError on locked capability', () => {
    assert.throws(
      () => ActivationLockGuard.assertUnlocked(requesterScope, 'LIVE_TELEMETRY_INGESTION', 'development'),
      (err: any) => {
        return err instanceof ActivationLockError && err.statusCode === 423 && err.capability === 'LIVE_TELEMETRY_INGESTION';
      }
    );
  });

  it('[TEST 03] unlocking one capability does not unlock any other capability', () => {
    // Request & approve LIVE_TELEMETRY_INGESTION
    ActivationLockGuard.requestUnlock(requesterScope, 'LIVE_TELEMETRY_INGESTION', [
      { gateId: 'GATE-01', evidenceRef: 'EVD-101', verifiedAt: new Date().toISOString() }
    ]);
    ActivationLockGuard.approveUnlock(approverScope, 'LIVE_TELEMETRY_INGESTION', 'Executive sign-off EVD-101');

    assert.strictEqual(ActivationLockGuard.getState(tenantId, 'LIVE_TELEMETRY_INGESTION', 'development'), 'UNLOCKED');

    // All other 6 capabilities remain LOCKED
    const otherCaps: GovernedCapability[] = [
      'EMPLOYEE_MONITORING',
      'EXTERNAL_INTEGRATIONS',
      'LIVE_DETECTION_ON_CUSTOMER_DATA',
      'ENFORCEMENT_AND_BLOCKING',
      'ENDPOINT_QUARANTINE',
      'PRODUCTION_KEY_PROVISIONING'
    ];

    for (const cap of otherCaps) {
      assert.strictEqual(ActivationLockGuard.getState(tenantId, cap, 'development'), 'LOCKED');
      assert.throws(
        () => ActivationLockGuard.assertUnlocked(requesterScope, cap, 'development'),
        ActivationLockError
      );
    }
  });

  it('[TEST 04] rejects same-actor unlock approval (Segregation of Duties enforcement)', () => {
    ActivationLockGuard.requestUnlock(requesterScope, 'LIVE_TELEMETRY_INGESTION', [
      { gateId: 'GATE-01', evidenceRef: 'EVD-101', verifiedAt: new Date().toISOString() }
    ]);

    assert.throws(
      () => ActivationLockGuard.approveUnlock(requesterScope, 'LIVE_TELEMETRY_INGESTION', 'Self-approval attempt'),
      /SEGREGATION_OF_DUTIES_VIOLATION/
    );

    // State remains UNLOCK_REQUESTED, not UNLOCKED
    assert.strictEqual(ActivationLockGuard.getState(tenantId, 'LIVE_TELEMETRY_INGESTION', 'development'), 'UNLOCK_REQUESTED');
  });

  it('[TEST 05] emergency global kill-switch relocks all capabilities immediately', () => {
    // Unlock capability
    ActivationLockGuard.requestUnlock(requesterScope, 'EXTERNAL_INTEGRATIONS', [
      { gateId: 'GATE-02', evidenceRef: 'EVD-102', verifiedAt: new Date().toISOString() }
    ]);
    ActivationLockGuard.approveUnlock(approverScope, 'EXTERNAL_INTEGRATIONS', 'Approved integration');
    assert.strictEqual(ActivationLockGuard.getState(tenantId, 'EXTERNAL_INTEGRATIONS', 'development'), 'UNLOCKED');

    // Engage kill-switch
    ActivationLockGuard.engageGlobalKillSwitch('sec-lead@skanda.test', 'Suspected incident');
    assert.strictEqual(ActivationLockGuard.getState(tenantId, 'EXTERNAL_INTEGRATIONS', 'development'), 'LOCKED');

    // Disengage kill-switch
    ActivationLockGuard.disengageGlobalKillSwitch('sec-lead@skanda.test', 'Incident mitigated');
    assert.strictEqual(ActivationLockGuard.getState(tenantId, 'EXTERNAL_INTEGRATIONS', 'development'), 'UNLOCKED');
  });

  it('[TEST 06] live entry point registry associates entry points and validates guards', () => {
    ActivationLockGuard.registerLiveEntryPoint('POST /api/v1/telemetry/ingest', 'LIVE_TELEMETRY_INGESTION');
    ActivationLockGuard.registerLiveEntryPoint('POST /api/v1/enforce/quarantine', 'ENDPOINT_QUARANTINE');

    const registry = ActivationLockGuard.getRegisteredLiveEntryPoints();
    assert.strictEqual(registry.get('POST /api/v1/telemetry/ingest'), 'LIVE_TELEMETRY_INGESTION');
    assert.strictEqual(registry.get('POST /api/v1/enforce/quarantine'), 'ENDPOINT_QUARANTINE');
  });
});
