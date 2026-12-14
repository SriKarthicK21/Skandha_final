// ============================================================================
// SKANDA TENANT ONBOARDING: ONBOARDING STATE MACHINE (ONB-2)
// Path: server/services/onboarding/OnboardingStateMachine.ts
//
// Pure transition function with immutable guard tables, explicit skip rules,
// restart authorization requirements, and invalid transition rejection.
// ============================================================================

import type { OnboardingSessionStatus } from './types.js';

export type OnboardingEvent =
  | 'START'
  | 'SUBMIT_FOR_ASSESSMENT'
  | 'SKIP_ASSESSMENT'
  | 'COMPLETE_ASSESSMENT'
  | 'SUBMIT_FOR_APPROVAL'
  | 'REJECT_APPROVAL'
  | 'APPROVE'
  | 'EXPIRE'
  | 'ABANDON'
  | 'RESTART';

export interface TransitionContext {
  authorizedRestart?: boolean;
  skipAssessmentAllowed?: boolean;
  notes?: string;
}

export interface TransitionResult {
  valid: boolean;
  fromStatus: OnboardingSessionStatus;
  toStatus: OnboardingSessionStatus;
  event: OnboardingEvent;
  reason?: string;
}

// Guard rule definition
interface GuardRule {
  to: OnboardingSessionStatus;
  guard?: (ctx?: TransitionContext) => { allowed: boolean; reason?: string };
}

// Immutable transition table: SourceStatus -> Map of Event -> GuardRule
const TRANSITION_TABLE: Record<OnboardingSessionStatus, Partial<Record<OnboardingEvent, GuardRule>>> = {
  NOT_STARTED: {
    START: { to: 'IN_PROGRESS' },
    ABANDON: { to: 'ABANDONED' },
  },
  IN_PROGRESS: {
    SUBMIT_FOR_ASSESSMENT: { to: 'ASSESSMENT_PENDING' },
    SKIP_ASSESSMENT: {
      to: 'REVIEW_REQUIRED',
      guard: (ctx) => {
        if (ctx?.skipAssessmentAllowed === false) {
          return { allowed: false, reason: 'Assessment skip rule not permitted for this tier/configuration' };
        }
        return { allowed: true };
      },
    },
    EXPIRE: { to: 'EXPIRED' },
    ABANDON: { to: 'ABANDONED' },
  },
  ASSESSMENT_PENDING: {
    COMPLETE_ASSESSMENT: { to: 'REVIEW_REQUIRED' },
    EXPIRE: { to: 'EXPIRED' },
    ABANDON: { to: 'ABANDONED' },
  },
  REVIEW_REQUIRED: {
    SUBMIT_FOR_APPROVAL: { to: 'APPROVAL_PENDING' },
    RESTART: {
      to: 'IN_PROGRESS',
      guard: (ctx) => {
        if (!ctx?.authorizedRestart) {
          return { allowed: false, reason: 'Session restart requires explicit authorization' };
        }
        return { allowed: true };
      },
    },
    EXPIRE: { to: 'EXPIRED' },
    ABANDON: { to: 'ABANDONED' },
  },
  APPROVAL_PENDING: {
    APPROVE: { to: 'APPROVED' },
    REJECT_APPROVAL: { to: 'REVIEW_REQUIRED' },
    EXPIRE: { to: 'EXPIRED' },
    ABANDON: { to: 'ABANDONED' },
  },
  APPROVED: {
    RESTART: {
      to: 'IN_PROGRESS',
      guard: (ctx) => {
        if (!ctx?.authorizedRestart) {
          return { allowed: false, reason: 'Restarting an approved onboarding session requires explicit executive authorization' };
        }
        return { allowed: true };
      },
    },
  },
  EXPIRED: {
    RESTART: {
      to: 'IN_PROGRESS',
      guard: (ctx) => {
        if (!ctx?.authorizedRestart) {
          return { allowed: false, reason: 'Restarting an expired session requires explicit authorization' };
        }
        return { allowed: true };
      },
    },
  },
  ABANDONED: {
    RESTART: {
      to: 'IN_PROGRESS',
      guard: (ctx) => {
        if (!ctx?.authorizedRestart) {
          return { allowed: false, reason: 'Restarting an abandoned session requires explicit authorization' };
        }
        return { allowed: true };
      },
    },
  },
};

/**
 * Pure state machine transition function for Onboarding Sessions.
 * Evaluates current status, requested event, and guards.
 * Returns transition result without side effects.
 */
export function transitionOnboardingSession(
  currentStatus: OnboardingSessionStatus,
  event: OnboardingEvent,
  context?: TransitionContext
): TransitionResult {
  const sourceRules = TRANSITION_TABLE[currentStatus];
  if (!sourceRules) {
    return {
      valid: false,
      fromStatus: currentStatus,
      toStatus: currentStatus,
      event,
      reason: `Unknown session status: ${currentStatus}`,
    };
  }

  const rule = sourceRules[event];
  if (!rule) {
    return {
      valid: false,
      fromStatus: currentStatus,
      toStatus: currentStatus,
      event,
      reason: `Invalid transition: Event '${event}' is not permitted from status '${currentStatus}'`,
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
export function assertOnboardingTransition(
  currentStatus: OnboardingSessionStatus,
  event: OnboardingEvent,
  context?: TransitionContext
): OnboardingSessionStatus {
  const result = transitionOnboardingSession(currentStatus, event, context);
  if (!result.valid) {
    throw new Error(`[OnboardingStateMachine] ${result.reason}`);
  }
  return result.toStatus;
}
