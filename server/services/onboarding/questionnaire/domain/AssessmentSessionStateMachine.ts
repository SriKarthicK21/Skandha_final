// ============================================================================
// SKANDA TENANT ONBOARDING: ASSESSMENT SESSION STATE MACHINE (ONB-4)
// Path: server/services/onboarding/questionnaire/domain/AssessmentSessionStateMachine.ts
//
// Pure transition function governing the lifecycle of an AssessmentSession:
// IN_PROGRESS -> SUBMITTED (locked) | ABANDONED
// Supports REOPEN to spawn an incremented revision preserving snapshots.
// ============================================================================

export type AssessmentSessionState = 'IN_PROGRESS' | 'SUBMITTED' | 'ABANDONED';

export type AssessmentSessionEvent = 'SUBMIT' | 'ABANDON' | 'REOPEN';

export interface AssessmentTransitionContext {
  actorId: string;
  unansweredRequiredCount?: number;
  abandonReason?: string;
  isAuthorizedAssessor?: boolean;
}

export class AssessmentSessionStateError extends Error {
  public code: string;
  constructor(message: string, code: string = 'INVALID_ASSESSMENT_TRANSITION') {
    super(`[AssessmentSessionStateError] ${message}`);
    this.name = 'AssessmentSessionStateError';
    this.code = code;
  }
}

export class AssessmentSessionStateMachine {
  /**
   * Pure deterministic transition function.
   */
  public static transition(
    currentState: AssessmentSessionState,
    event: AssessmentSessionEvent,
    ctx: AssessmentTransitionContext
  ): { nextState: AssessmentSessionState; auditAction: string; incrementRevision?: boolean } {
    switch (currentState) {
      case 'IN_PROGRESS':
        if (event === 'SUBMIT') {
          if ((ctx.unansweredRequiredCount ?? 0) > 0) {
            throw new AssessmentSessionStateError(
              `Cannot submit assessment session: ${ctx.unansweredRequiredCount} required applicable questions remain unanswered`,
              'OUTSTANDING_REQUIRED_QUESTIONS'
            );
          }
          return {
            nextState: 'SUBMITTED',
            auditAction: 'ASSESSMENT_SESSION_SUBMITTED',
          };
        }

        if (event === 'ABANDON') {
          return {
            nextState: 'ABANDONED',
            auditAction: 'ASSESSMENT_SESSION_ABANDONED',
          };
        }
        break;

      case 'SUBMITTED':
        if (event === 'REOPEN') {
          if (!ctx.isAuthorizedAssessor) {
            throw new AssessmentSessionStateError(
              'Only authorized assessors or administrators may reopen a submitted assessment',
              'UNAUTHORIZED_REOPEN'
            );
          }
          return {
            nextState: 'IN_PROGRESS',
            auditAction: 'ASSESSMENT_SESSION_REOPENED',
            incrementRevision: true,
          };
        }
        break;

      case 'ABANDONED':
        // Terminal state
        break;
    }

    throw new AssessmentSessionStateError(
      `Illegal transition from '${currentState}' via event '${event}'`,
      'ILLEGAL_TRANSITION'
    );
  }

  public static isLocked(state: AssessmentSessionState): boolean {
    return state === 'SUBMITTED' || state === 'ABANDONED';
  }
}
