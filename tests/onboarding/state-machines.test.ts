// ============================================================================
// SKANDA TENANT ONBOARDING: STATE MACHINE TEST SUITE (ONB-2)
// Path: tests/onboarding/state-machines.test.ts
//
// Unit & property tests for OnboardingStateMachine and ProvisioningStateMachine:
// 1. All valid transitions and guards
// 2. All invalid transitions (negative tests as numerous as positive)
// 3. Skip rule (IN_PROGRESS -> REVIEW_REQUIRED)
// 4. Restart authorization enforcement (APPROVED, EXPIRED, ABANDONED)
// 5. Provisioning retry attempt caps and compensation lifecycle
// 6. Terminal idempotency
// ============================================================================

import { describe, it, expect, runAllSuites } from './test-helper.js';
import {
  transitionOnboardingSession,
  assertOnboardingTransition,
  type OnboardingEvent,
} from '../../server/services/onboarding/OnboardingStateMachine.js';
import {
  transitionProvisioningJob,
  assertProvisioningTransition,
  type ProvisioningEvent,
} from '../../server/services/onboarding/ProvisioningStateMachine.js';
import type { OnboardingSessionStatus, ProvisioningJobStatus } from '../../server/services/onboarding/types.js';

describe('OnboardingStateMachine (Pure Transitions)', () => {
  // --------------------------------------------------------------------------
  // Positive Transition Tests
  // --------------------------------------------------------------------------
  it('transitions NOT_STARTED -> START -> IN_PROGRESS', () => {
    const res = transitionOnboardingSession('NOT_STARTED', 'START');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('IN_PROGRESS');
  });

  it('transitions NOT_STARTED -> ABANDON -> ABANDONED', () => {
    const res = transitionOnboardingSession('NOT_STARTED', 'ABANDON');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('ABANDONED');
  });

  it('transitions IN_PROGRESS -> SUBMIT_FOR_ASSESSMENT -> ASSESSMENT_PENDING', () => {
    const res = transitionOnboardingSession('IN_PROGRESS', 'SUBMIT_FOR_ASSESSMENT');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('ASSESSMENT_PENDING');
  });

  it('transitions IN_PROGRESS -> SKIP_ASSESSMENT -> REVIEW_REQUIRED (Skip Rule)', () => {
    const res = transitionOnboardingSession('IN_PROGRESS', 'SKIP_ASSESSMENT');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('REVIEW_REQUIRED');
  });

  it('transitions IN_PROGRESS -> EXPIRE -> EXPIRED', () => {
    const res = transitionOnboardingSession('IN_PROGRESS', 'EXPIRE');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('EXPIRED');
  });

  it('transitions IN_PROGRESS -> ABANDON -> ABANDONED', () => {
    const res = transitionOnboardingSession('IN_PROGRESS', 'ABANDON');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('ABANDONED');
  });

  it('transitions ASSESSMENT_PENDING -> COMPLETE_ASSESSMENT -> REVIEW_REQUIRED', () => {
    const res = transitionOnboardingSession('ASSESSMENT_PENDING', 'COMPLETE_ASSESSMENT');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('REVIEW_REQUIRED');
  });

  it('transitions REVIEW_REQUIRED -> SUBMIT_FOR_APPROVAL -> APPROVAL_PENDING', () => {
    const res = transitionOnboardingSession('REVIEW_REQUIRED', 'SUBMIT_FOR_APPROVAL');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('APPROVAL_PENDING');
  });

  it('transitions APPROVAL_PENDING -> APPROVE -> APPROVED', () => {
    const res = transitionOnboardingSession('APPROVAL_PENDING', 'APPROVE');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('APPROVED');
  });

  it('transitions APPROVAL_PENDING -> REJECT_APPROVAL -> REVIEW_REQUIRED', () => {
    const res = transitionOnboardingSession('APPROVAL_PENDING', 'REJECT_APPROVAL');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('REVIEW_REQUIRED');
  });

  it('transitions APPROVED -> RESTART -> IN_PROGRESS when authorized', () => {
    const res = transitionOnboardingSession('APPROVED', 'RESTART', { authorizedRestart: true });
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('IN_PROGRESS');
  });

  it('transitions REVIEW_REQUIRED -> RESTART -> IN_PROGRESS when authorized', () => {
    const res = transitionOnboardingSession('REVIEW_REQUIRED', 'RESTART', { authorizedRestart: true });
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('IN_PROGRESS');
  });

  it('transitions EXPIRED -> RESTART -> IN_PROGRESS when authorized', () => {
    const res = transitionOnboardingSession('EXPIRED', 'RESTART', { authorizedRestart: true });
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('IN_PROGRESS');
  });

  it('transitions ABANDONED -> RESTART -> IN_PROGRESS when authorized', () => {
    const res = transitionOnboardingSession('ABANDONED', 'RESTART', { authorizedRestart: true });
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('IN_PROGRESS');
  });

  // --------------------------------------------------------------------------
  // Guard & Negative Transition Tests
  // --------------------------------------------------------------------------
  it('rejects RESTART from APPROVED if authorizedRestart is false or omitted', () => {
    const res1 = transitionOnboardingSession('APPROVED', 'RESTART');
    expect(res1.valid).toBe(false);
    expect(res1.reason).toContain('requires explicit executive authorization');

    const res2 = transitionOnboardingSession('APPROVED', 'RESTART', { authorizedRestart: false });
    expect(res2.valid).toBe(false);
    expect(res2.reason).toContain('requires explicit executive authorization');
  });

  it('rejects RESTART from REVIEW_REQUIRED without authorization', () => {
    const res = transitionOnboardingSession('REVIEW_REQUIRED', 'RESTART');
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('requires explicit authorization');
  });

  it('rejects RESTART from EXPIRED without authorization', () => {
    const res = transitionOnboardingSession('EXPIRED', 'RESTART');
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('requires explicit authorization');
  });

  it('rejects RESTART from ABANDONED without authorization', () => {
    const res = transitionOnboardingSession('ABANDONED', 'RESTART');
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('requires explicit authorization');
  });

  it('rejects SKIP_ASSESSMENT when skipAssessmentAllowed is explicitly false', () => {
    const res = transitionOnboardingSession('IN_PROGRESS', 'SKIP_ASSESSMENT', {
      skipAssessmentAllowed: false,
    });
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('not permitted');
  });

  it('rejects invalid jumps across stages', () => {
    // NOT_STARTED cannot jump directly to APPROVAL_PENDING or APPROVED
    expect(transitionOnboardingSession('NOT_STARTED', 'APPROVE').valid).toBe(false);
    expect(transitionOnboardingSession('NOT_STARTED', 'SUBMIT_FOR_APPROVAL').valid).toBe(false);

    // IN_PROGRESS cannot jump directly to APPROVED
    expect(transitionOnboardingSession('IN_PROGRESS', 'APPROVE').valid).toBe(false);

    // ASSESSMENT_PENDING cannot jump directly to APPROVED
    expect(transitionOnboardingSession('ASSESSMENT_PENDING', 'APPROVE').valid).toBe(false);

    // REVIEW_REQUIRED cannot jump directly to APPROVED without APPROVAL_PENDING
    expect(transitionOnboardingSession('REVIEW_REQUIRED', 'APPROVE').valid).toBe(false);

    // APPROVED cannot transition back via START or SUBMIT_FOR_APPROVAL
    expect(transitionOnboardingSession('APPROVED', 'START').valid).toBe(false);
    expect(transitionOnboardingSession('APPROVED', 'SUBMIT_FOR_APPROVAL').valid).toBe(false);
  });

  it('assertOnboardingTransition throws descriptive Error on invalid transition', () => {
    expect(() => assertOnboardingTransition('NOT_STARTED', 'APPROVE')).toThrow(
      /Event 'APPROVE' is not permitted from status 'NOT_STARTED'/
    );
  });
});

describe('ProvisioningStateMachine (Pure Transitions)', () => {
  // --------------------------------------------------------------------------
  // Positive Provisioning Transition Tests
  // --------------------------------------------------------------------------
  it('transitions PENDING -> START -> PROVISIONING', () => {
    const res = transitionProvisioningJob('PENDING', 'START');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('PROVISIONING');
  });

  it('transitions PENDING -> FAIL -> FAILED', () => {
    const res = transitionProvisioningJob('PENDING', 'FAIL');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('FAILED');
  });

  it('transitions PROVISIONING -> SUCCEED -> COMPLETED', () => {
    const res = transitionProvisioningJob('PROVISIONING', 'SUCCEED');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('COMPLETED');
  });

  it('transitions PROVISIONING -> FAIL -> FAILED', () => {
    const res = transitionProvisioningJob('PROVISIONING', 'FAIL');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('FAILED');
  });

  it('transitions FAILED -> RETRY -> PROVISIONING when attempts within cap', () => {
    const res = transitionProvisioningJob('FAILED', 'RETRY', { attemptCount: 1, maxAttempts: 3 });
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('PROVISIONING');
  });

  it('transitions FAILED -> START_COMPENSATION -> COMPENSATING', () => {
    const res = transitionProvisioningJob('FAILED', 'START_COMPENSATION');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('COMPENSATING');
  });

  it('transitions COMPENSATING -> COMPENSATION_COMPLETE -> FAILED', () => {
    const res = transitionProvisioningJob('COMPENSATING', 'COMPENSATION_COMPLETE');
    expect(res.valid).toBe(true);
    expect(res.toStatus).toBe('FAILED');
  });

  it('is idempotent on COMPLETED state for SUCCEED or START events', () => {
    const res1 = transitionProvisioningJob('COMPLETED', 'SUCCEED');
    expect(res1.valid).toBe(true);
    expect(res1.toStatus).toBe('COMPLETED');

    const res2 = transitionProvisioningJob('COMPLETED', 'START');
    expect(res2.valid).toBe(true);
    expect(res2.toStatus).toBe('COMPLETED');
  });

  // --------------------------------------------------------------------------
  // Negative Provisioning Transition Tests
  // --------------------------------------------------------------------------
  it('rejects RETRY from FAILED if maxAttempts cap exceeded', () => {
    const res = transitionProvisioningJob('FAILED', 'RETRY', { attemptCount: 3, maxAttempts: 3 });
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('Maximum retry attempts exceeded (3/3)');
  });

  it('rejects invalid transitions on COMPLETED state', () => {
    expect(transitionProvisioningJob('COMPLETED', 'FAIL').valid).toBe(false);
    expect(transitionProvisioningJob('COMPLETED', 'RETRY').valid).toBe(false);
    expect(transitionProvisioningJob('COMPLETED', 'START_COMPENSATION').valid).toBe(false);
  });

  it('rejects invalid transitions on PENDING state', () => {
    expect(transitionProvisioningJob('PENDING', 'SUCCEED').valid).toBe(false);
    expect(transitionProvisioningJob('PENDING', 'RETRY').valid).toBe(false);
    expect(transitionProvisioningJob('PENDING', 'START_COMPENSATION').valid).toBe(false);
  });

  it('assertProvisioningTransition throws descriptive Error on failure', () => {
    expect(() => assertProvisioningTransition('PENDING', 'SUCCEED')).toThrow(
      /Event 'SUCCEED' is not permitted from status 'PENDING'/
    );
  });
});

runAllSuites();

