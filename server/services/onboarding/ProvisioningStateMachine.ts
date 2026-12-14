// ============================================================================
// SKANDA TENANT ONBOARDING: PROVISIONING SAGA STATE MACHINE (ONB-2)
// Path: server/services/onboarding/ProvisioningStateMachine.ts
//
// Pure transition function for provisioning jobs with attempt guards,
// compensation tracking, and terminal idempotency enforcement.
// ============================================================================

import type { ProvisioningJobStatus } from './types.js';

export type ProvisioningEvent =
  | 'START'
  | 'SUCCEED'
  | 'FAIL'
  | 'RETRY'
  | 'START_COMPENSATION'
  | 'COMPENSATION_COMPLETE';

export interface ProvisioningTransitionContext {
  attemptCount?: number;
  maxAttempts?: number;
  failureReason?: string;
}

export interface ProvisioningTransitionResult {
  valid: boolean;
  fromStatus: ProvisioningJobStatus;
  toStatus: ProvisioningJobStatus;
  event: ProvisioningEvent;
  reason?: string;
}

const DEFAULT_MAX_ATTEMPTS = 3;

interface ProvisioningGuardRule {
  to: ProvisioningJobStatus;
  guard?: (ctx?: ProvisioningTransitionContext) => { allowed: boolean; reason?: string };
}

const PROVISIONING_TRANSITION_TABLE: Record<
  ProvisioningJobStatus,
  Partial<Record<ProvisioningEvent, ProvisioningGuardRule>>
> = {
  PENDING: {
    START: { to: 'PROVISIONING' },
    FAIL: { to: 'FAILED' },
  },
  PROVISIONING: {
    SUCCEED: { to: 'COMPLETED' },
    FAIL: { to: 'FAILED' },
  },
  COMPLETED: {
    // Terminal state - idempotent no-op or rejected
  },
  FAILED: {
    RETRY: {
      to: 'PROVISIONING',
      guard: (ctx) => {
        const attempts = ctx?.attemptCount ?? 0;
        const max = ctx?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
        if (attempts >= max) {
          return {
            allowed: false,
            reason: `Maximum retry attempts exceeded (${attempts}/${max})`,
          };
        }
        return { allowed: true };
      },
    },
    START_COMPENSATION: { to: 'COMPENSATING' },
  },
  COMPENSATING: {
    COMPENSATION_COMPLETE: { to: 'FAILED' },
    FAIL: { to: 'FAILED' },
  },
};

/**
 * Pure state machine transition function for Provisioning Jobs.
 */
export function transitionProvisioningJob(
  currentStatus: ProvisioningJobStatus,
  event: ProvisioningEvent,
  context?: ProvisioningTransitionContext
): ProvisioningTransitionResult {
  const sourceRules = PROVISIONING_TRANSITION_TABLE[currentStatus];
  if (!sourceRules) {
    return {
      valid: false,
      fromStatus: currentStatus,
      toStatus: currentStatus,
      event,
      reason: `Unknown provisioning job status: ${currentStatus}`,
    };
  }

  // Idempotency: if already COMPLETED and receiving SUCCEED or START, stays COMPLETED
  if (currentStatus === 'COMPLETED' && (event === 'SUCCEED' || event === 'START')) {
    return {
      valid: true,
      fromStatus: 'COMPLETED',
      toStatus: 'COMPLETED',
      event,
    };
  }

  const rule = sourceRules[event];
  if (!rule) {
    return {
      valid: false,
      fromStatus: currentStatus,
      toStatus: currentStatus,
      event,
      reason: `Invalid provisioning transition: Event '${event}' is not permitted from status '${currentStatus}'`,
    };
  }

  if (rule.guard) {
    const check = rule.guard(context);
    if (!check.allowed) {
      return {
        valid: false,
        fromStatus: currentStatus,
        toStatus: currentStatus,
        event,
        reason: check.reason || 'Guard condition failed',
      };
    }
  }

  return {
    valid: true,
    fromStatus: currentStatus,
    toStatus: rule.to,
    event,
  };
}

/**
 * Convenience helper that executes transition or throws an Error.
 */
export function assertProvisioningTransition(
  currentStatus: ProvisioningJobStatus,
  event: ProvisioningEvent,
  context?: ProvisioningTransitionContext
): ProvisioningJobStatus {
  const result = transitionProvisioningJob(currentStatus, event, context);
  if (!result.valid) {
    throw new Error(`[ProvisioningStateMachine] ${result.reason}`);
  }
  return result.toStatus;
}
