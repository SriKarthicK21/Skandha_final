// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTIONNAIRE STATE MACHINES TEST SUITE (ONB-4)
// Path: tests/onboarding/questionnaire-state-machines.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  QuestionnaireVersionStateMachine,
  VersionStateTransitionError,
} from '../../server/services/onboarding/questionnaire/domain/QuestionnaireVersionStateMachine.js';
import {
  AssessmentSessionStateMachine,
  AssessmentSessionStateError,
} from '../../server/services/onboarding/questionnaire/domain/AssessmentSessionStateMachine.js';

describe('QuestionnaireVersionStateMachine (Pure Lifecycle)', () => {
  it('transitions DRAFT -> SUBMIT_FOR_REVIEW -> UNDER_REVIEW', () => {
    const res = QuestionnaireVersionStateMachine.transition('DRAFT', 'SUBMIT_FOR_REVIEW', {
      actorId: 'usr_author',
      authorId: 'usr_author',
      questionCount: 15,
      hasCycles: false,
    });
    assert.strictEqual(res.nextState, 'UNDER_REVIEW');
    assert.strictEqual(res.auditAction, 'QUESTIONNAIRE_SUBMITTED_FOR_REVIEW');
  });

  it('rejects SUBMIT_FOR_REVIEW when questions count is 0', () => {
    assert.throws(
      () =>
        QuestionnaireVersionStateMachine.transition('DRAFT', 'SUBMIT_FOR_REVIEW', {
          actorId: 'usr_author',
          authorId: 'usr_author',
          questionCount: 0,
        }),
      (err: any) => err instanceof VersionStateTransitionError && err.code === 'EMPTY_QUESTIONNAIRE'
    );
  });

  it('rejects SUBMIT_FOR_REVIEW when graph has cycles', () => {
    assert.throws(
      () =>
        QuestionnaireVersionStateMachine.transition('DRAFT', 'SUBMIT_FOR_REVIEW', {
          actorId: 'usr_author',
          authorId: 'usr_author',
          questionCount: 5,
          hasCycles: true,
        }),
      (err: any) => err instanceof VersionStateTransitionError && err.code === 'CYCLES_DETECTED'
    );
  });

  it('enforces segregation of duties on APPROVE (author cannot approve)', () => {
    assert.throws(
      () =>
        QuestionnaireVersionStateMachine.transition('UNDER_REVIEW', 'APPROVE', {
          actorId: 'usr_author',
          authorId: 'usr_author',
        }),
      (err: any) =>
        err instanceof VersionStateTransitionError &&
        err.code === 'SEGREGATION_OF_DUTIES_VIOLATION'
    );
  });

  it('allows approval with DEC-06 single-person fallback', () => {
    const res = QuestionnaireVersionStateMachine.transition('UNDER_REVIEW', 'APPROVE', {
      actorId: 'usr_author',
      authorId: 'usr_author',
      singlePersonApprovalFallback: true,
      reviewChecklistPassed: true,
    });
    assert.strictEqual(res.nextState, 'APPROVED');
  });

  it('allows approval when reviewer is distinct from author', () => {
    const res = QuestionnaireVersionStateMachine.transition('UNDER_REVIEW', 'APPROVE', {
      actorId: 'usr_reviewer',
      authorId: 'usr_author',
      reviewChecklistPassed: true,
    });
    assert.strictEqual(res.nextState, 'APPROVED');
    assert.strictEqual(res.auditAction, 'QUESTIONNAIRE_VERSION_APPROVED');
  });

  it('transitions UNDER_REVIEW -> REJECT -> DRAFT with recorded reason', () => {
    const res = QuestionnaireVersionStateMachine.transition('UNDER_REVIEW', 'REJECT', {
      actorId: 'usr_reviewer',
      authorId: 'usr_author',
      rejectionReason: 'Missing ISO 27001 Access Control references in Section 3',
    });
    assert.strictEqual(res.nextState, 'DRAFT');
    assert.strictEqual(res.auditAction, 'QUESTIONNAIRE_VERSION_REJECTED');
  });

  it('rejects REJECT without reason', () => {
    assert.throws(
      () =>
        QuestionnaireVersionStateMachine.transition('UNDER_REVIEW', 'REJECT', {
          actorId: 'usr_reviewer',
          authorId: 'usr_author',
          rejectionReason: '',
        }),
      (err: any) =>
        err instanceof VersionStateTransitionError &&
        err.code === 'REJECTION_REASON_REQUIRED'
    );
  });

  it('transitions APPROVED -> PUBLISH -> PUBLISHED with content hash', () => {
    const res = QuestionnaireVersionStateMachine.transition('APPROVED', 'PUBLISH', {
      actorId: 'usr_publisher',
      authorId: 'usr_author',
      contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    });
    assert.strictEqual(res.nextState, 'PUBLISHED');
    assert.strictEqual(res.auditAction, 'QUESTIONNAIRE_VERSION_PUBLISHED');
  });

  it('proves published, deprecated and archived states are immutable', () => {
    assert.strictEqual(QuestionnaireVersionStateMachine.isImmutable('DRAFT'), false);
    assert.strictEqual(QuestionnaireVersionStateMachine.isImmutable('UNDER_REVIEW'), false);
    assert.strictEqual(QuestionnaireVersionStateMachine.isImmutable('APPROVED'), false);
    assert.strictEqual(QuestionnaireVersionStateMachine.isImmutable('PUBLISHED'), true);
    assert.strictEqual(QuestionnaireVersionStateMachine.isImmutable('DEPRECATED'), true);
    assert.strictEqual(QuestionnaireVersionStateMachine.isImmutable('ARCHIVED'), true);
  });

  it('transitions PUBLISHED -> DEPRECATE -> DEPRECATED and prevents premature archive if active sessions exist', () => {
    const depRes = QuestionnaireVersionStateMachine.transition('PUBLISHED', 'DEPRECATE', {
      actorId: 'usr_admin',
      authorId: 'usr_author',
    });
    assert.strictEqual(depRes.nextState, 'DEPRECATED');

    assert.throws(
      () =>
        QuestionnaireVersionStateMachine.transition('DEPRECATED', 'ARCHIVE', {
          actorId: 'usr_admin',
          authorId: 'usr_author',
          activeSessionCount: 3,
        }),
      (err: any) => err instanceof VersionStateTransitionError && err.code === 'ACTIVE_SESSIONS_EXIST'
    );

    const arcRes = QuestionnaireVersionStateMachine.transition('DEPRECATED', 'ARCHIVE', {
      actorId: 'usr_admin',
      authorId: 'usr_author',
      activeSessionCount: 0,
    });
    assert.strictEqual(arcRes.nextState, 'ARCHIVED');
  });
});

describe('AssessmentSessionStateMachine (Pure Lifecycle)', () => {
  it('transitions IN_PROGRESS -> SUBMIT -> SUBMITTED when required questions answered', () => {
    const res = AssessmentSessionStateMachine.transition('IN_PROGRESS', 'SUBMIT', {
      actorId: 'usr_assessor',
      unansweredRequiredCount: 0,
    });
    assert.strictEqual(res.nextState, 'SUBMITTED');
    assert.strictEqual(res.auditAction, 'ASSESSMENT_SESSION_SUBMITTED');
  });

  it('rejects SUBMIT when required applicable questions are unanswered', () => {
    assert.throws(
      () =>
        AssessmentSessionStateMachine.transition('IN_PROGRESS', 'SUBMIT', {
          actorId: 'usr_assessor',
          unansweredRequiredCount: 2,
        }),
      (err: any) =>
        err instanceof AssessmentSessionStateError &&
        err.code === 'OUTSTANDING_REQUIRED_QUESTIONS'
    );
  });

  it('transitions IN_PROGRESS -> ABANDON -> ABANDONED', () => {
    const res = AssessmentSessionStateMachine.transition('IN_PROGRESS', 'ABANDON', {
      actorId: 'usr_assessor',
    });
    assert.strictEqual(res.nextState, 'ABANDONED');
    assert.strictEqual(AssessmentSessionStateMachine.isLocked('ABANDONED'), true);
  });

  it('transitions SUBMITTED -> REOPEN -> IN_PROGRESS for authorized assessor and signals incrementRevision', () => {
    const res = AssessmentSessionStateMachine.transition('SUBMITTED', 'REOPEN', {
      actorId: 'usr_lead_auditor',
      isAuthorizedAssessor: true,
    });
    assert.strictEqual(res.nextState, 'IN_PROGRESS');
    assert.strictEqual(res.incrementRevision, true);
    assert.strictEqual(res.auditAction, 'ASSESSMENT_SESSION_REOPENED');
  });

  it('rejects REOPEN from unauthorized user', () => {
    assert.throws(
      () =>
        AssessmentSessionStateMachine.transition('SUBMITTED', 'REOPEN', {
          actorId: 'usr_regular_user',
          isAuthorizedAssessor: false,
        }),
      (err: any) =>
        err instanceof AssessmentSessionStateError &&
        err.code === 'UNAUTHORIZED_REOPEN'
    );
  });
});
