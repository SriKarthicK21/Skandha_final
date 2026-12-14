// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTIONNAIRE VERSION STATE MACHINE (ONB-4)
// Path: server/services/onboarding/questionnaire/domain/QuestionnaireVersionStateMachine.ts
//
// Pure transition function governing the lifecycle of questionnaire versions:
// DRAFT -> UNDER_REVIEW -> APPROVED -> PUBLISHED -> DEPRECATED -> ARCHIVED
// Strictly enforces segregation of duties, immutability, and audit emission.
// ============================================================================

export type QuestionnaireVersionState =
  | 'DRAFT'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'DEPRECATED'
  | 'ARCHIVED';

export type QuestionnaireVersionEvent =
  | 'SUBMIT_FOR_REVIEW'
  | 'APPROVE'
  | 'REJECT'
  | 'PUBLISH'
  | 'DEPRECATE'
  | 'ARCHIVE';

export interface VersionTransitionContext {
  actorId: string;
  authorId: string;
  rejectionReason?: string;
  reviewChecklistPassed?: boolean;
  contentHash?: string;
  hasCycles?: boolean;
  questionCount?: number;
  activeSessionCount?: number;
  singlePersonApprovalFallback?: boolean;
}

export class VersionStateTransitionError extends Error {
  public code: string;
  constructor(message: string, code: string = 'INVALID_VERSION_TRANSITION') {
    super(`[VersionStateTransitionError] ${message}`);
    this.name = 'VersionStateTransitionError';
    this.code = code;
  }
}

export class QuestionnaireVersionStateMachine {
  /**
   * Pure deterministic transition function.
   * Evaluates valid transitions, applies security guards, and returns next state and audit action.
   */
  public static transition(
    currentState: QuestionnaireVersionState,
    event: QuestionnaireVersionEvent,
    ctx: VersionTransitionContext
  ): { nextState: QuestionnaireVersionState; auditAction: string } {
    switch (currentState) {
      case 'DRAFT':
        if (event === 'SUBMIT_FOR_REVIEW') {
          if (ctx.hasCycles) {
            throw new VersionStateTransitionError(
              'Cannot submit for review: condition graph contains cycles',
              'CYCLES_DETECTED'
            );
          }
          if ((ctx.questionCount ?? 0) <= 0) {
            throw new VersionStateTransitionError(
              'Cannot submit for review: questionnaire contains no questions',
              'EMPTY_QUESTIONNAIRE'
            );
          }
          return {
            nextState: 'UNDER_REVIEW',
            auditAction: 'QUESTIONNAIRE_SUBMITTED_FOR_REVIEW',
          };
        }
        break;

      case 'UNDER_REVIEW':
        if (event === 'APPROVE') {
          // Segregation of duties: author cannot approve their own version unless DEC-06 single-person fallback is recorded
          if (ctx.actorId === ctx.authorId && !ctx.singlePersonApprovalFallback) {
            throw new VersionStateTransitionError(
              `Segregation of duties violation: Author '${ctx.authorId}' cannot approve their own questionnaire version`,
              'SEGREGATION_OF_DUTIES_VIOLATION'
            );
          }
          if (ctx.reviewChecklistPassed === false) {
            throw new VersionStateTransitionError(
              'Cannot approve version: technical review checklist not satisfied',
              'CHECKLIST_FAILED'
            );
          }
          return {
            nextState: 'APPROVED',
            auditAction: 'QUESTIONNAIRE_VERSION_APPROVED',
          };
        }

        if (event === 'REJECT') {
          if (!ctx.rejectionReason || ctx.rejectionReason.trim().length < 5) {
            throw new VersionStateTransitionError(
              'Cannot reject version without a meaningful rejection reason (min 5 chars)',
              'REJECTION_REASON_REQUIRED'
            );
          }
          return {
            nextState: 'DRAFT',
            auditAction: 'QUESTIONNAIRE_VERSION_REJECTED',
          };
        }
        break;

      case 'APPROVED':
        if (event === 'PUBLISH') {
          if (!ctx.contentHash) {
            throw new VersionStateTransitionError(
              'Cannot publish version without a canonical SHA-256 content hash',
              'CONTENT_HASH_REQUIRED'
            );
          }
          return {
            nextState: 'PUBLISHED',
            auditAction: 'QUESTIONNAIRE_VERSION_PUBLISHED',
          };
        }
        break;

      case 'PUBLISHED':
        if (event === 'DEPRECATE') {
          return {
            nextState: 'DEPRECATED',
            auditAction: 'QUESTIONNAIRE_VERSION_DEPRECATED',
          };
        }
        break;

      case 'DEPRECATED':
        if (event === 'ARCHIVE') {
          if ((ctx.activeSessionCount ?? 0) > 0) {
            throw new VersionStateTransitionError(
              `Cannot archive version: ${ctx.activeSessionCount} active assessment sessions are still running on this version`,
              'ACTIVE_SESSIONS_EXIST'
            );
          }
          return {
            nextState: 'ARCHIVED',
            auditAction: 'QUESTIONNAIRE_VERSION_ARCHIVED',
          };
        }
        break;

      case 'ARCHIVED':
        // Terminal state; zero transitions
        break;
    }

    throw new VersionStateTransitionError(
      `Illegal transition from '${currentState}' via event '${event}'`,
      'ILLEGAL_TRANSITION'
    );
  }

  /**
   * Proves whether a version state is immutable (refuses all edits).
   */
  public static isImmutable(state: QuestionnaireVersionState): boolean {
    return state === 'PUBLISHED' || state === 'DEPRECATED' || state === 'ARCHIVED';
  }
}
