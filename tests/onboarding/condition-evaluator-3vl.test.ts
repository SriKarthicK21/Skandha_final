// ============================================================================
// SKANDA TENANT ONBOARDING: THREE-VALUED LOGIC & CONDITION EVALUATOR TEST (ONB-4)
// Path: tests/onboarding/condition-evaluator-3vl.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  ConditionEvaluator,
  ConditionGraphError,
  ConditionEvaluationBudgetExceededError,
} from '../../server/services/onboarding/questionnaire/ConditionEvaluator.js';
import type {
  QuestionCondition,
  QuestionDefinition,
  StoredAnswer,
} from '../../server/services/onboarding/questionnaire/types.js';

describe('ConditionEvaluator — Kleene Three-Valued Logic (3VL)', () => {
  it('correctly derives UNKNOWN from missing, undefined, or NOT_SURE answers', () => {
    const cond: QuestionCondition = {
      questionId: 'q_cloud',
      operator: 'EQUALS',
      value: 'YES',
    };

    // Missing key
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, {}), 'UNKNOWN');
    // Undefined
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { q_cloud: undefined }), 'UNKNOWN');
    // NOT_SURE
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { q_cloud: 'NOT_SURE' }), 'UNKNOWN');
    // Answered YES
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { q_cloud: 'YES' }), 'TRUE');
    // Answered NO
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { q_cloud: 'NO' }), 'FALSE');
  });

  it('proves Kleene AND truth table across all 9 combinations', () => {
    const makeAnd = (a: any, b: any): QuestionCondition => ({
      operator: 'AND',
      conditions: [
        { questionId: 'qa', operator: 'EQUALS', value: 'VAL' },
        { questionId: 'qb', operator: 'EQUALS', value: 'VAL' },
      ],
    });

    const T = { qa: 'VAL', qb: 'VAL' };
    const F = { qa: 'NOPE', qb: 'NOPE' };
    const U = { qa: 'NOT_SURE', qb: 'NOT_SURE' };

    // T and T = T
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('T', 'T'), T), 'TRUE');
    // T and F = F
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('T', 'F'), { qa: 'VAL', qb: 'NOPE' }), 'FALSE');
    // T and U = U
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('T', 'U'), { qa: 'VAL', qb: 'NOT_SURE' }), 'UNKNOWN');
    // F and T = F
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('F', 'T'), { qa: 'NOPE', qb: 'VAL' }), 'FALSE');
    // F and F = F
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('F', 'F'), F), 'FALSE');
    // F and U = F (Kleene short circuit)
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('F', 'U'), { qa: 'NOPE', qb: 'NOT_SURE' }), 'FALSE');
    // U and T = U
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('U', 'T'), { qa: 'NOT_SURE', qb: 'VAL' }), 'UNKNOWN');
    // U and F = F
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('U', 'F'), { qa: 'NOT_SURE', qb: 'NOPE' }), 'FALSE');
    // U and U = U
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(makeAnd('U', 'U'), U), 'UNKNOWN');
  });

  it('proves Kleene OR truth table across all 9 combinations', () => {
    const makeOr = (): QuestionCondition => ({
      operator: 'OR',
      conditions: [
        { questionId: 'qa', operator: 'EQUALS', value: 'VAL' },
        { questionId: 'qb', operator: 'EQUALS', value: 'VAL' },
      ],
    });

    const cond = makeOr();
    // T or T = T
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'VAL', qb: 'VAL' }), 'TRUE');
    // T or F = T
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'VAL', qb: 'NOPE' }), 'TRUE');
    // T or U = T (Kleene short circuit)
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'VAL', qb: 'NOT_SURE' }), 'TRUE');
    // F or T = T
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'NOPE', qb: 'VAL' }), 'TRUE');
    // F or F = F
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'NOPE', qb: 'NOPE' }), 'FALSE');
    // F or U = U
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'NOPE', qb: 'NOT_SURE' }), 'UNKNOWN');
    // U or T = T
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'NOT_SURE', qb: 'VAL' }), 'TRUE');
    // U or F = U
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'NOT_SURE', qb: 'NOPE' }), 'UNKNOWN');
    // U or U = U
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(cond, { qa: 'NOT_SURE', qb: 'NOT_SURE' }), 'UNKNOWN');
  });

  it('proves Unary NOT truth table', () => {
    const notCond: QuestionCondition = {
      operator: 'NOT',
      condition: { questionId: 'qa', operator: 'EQUALS', value: 'VAL' },
    };

    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(notCond, { qa: 'VAL' }), 'FALSE');
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(notCond, { qa: 'OTHER' }), 'TRUE');
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(notCond, { qa: 'NOT_SURE' }), 'UNKNOWN');
  });

  it('handles onUnknown directives (PENDING_DEPENDENCY vs SHOW)', () => {
    const pendingCond: QuestionCondition = {
      questionId: 'q_parent',
      operator: 'EQUALS',
      value: 'YES',
      onUnknown: 'PENDING_DEPENDENCY',
    };

    const showCond: QuestionCondition = {
      questionId: 'q_parent',
      operator: 'EQUALS',
      value: 'YES',
      onUnknown: 'SHOW',
    };

    // When parent is UNKNOWN (e.g. NOT_SURE)
    assert.strictEqual(ConditionEvaluator.evaluate(pendingCond, { q_parent: 'NOT_SURE' }), false);
    assert.strictEqual(ConditionEvaluator.evaluate(showCond, { q_parent: 'NOT_SURE' }), true);

    // When parent is affirmatively NO
    assert.strictEqual(ConditionEvaluator.evaluate(pendingCond, { q_parent: 'NO' }), false);
    assert.strictEqual(ConditionEvaluator.evaluate(showCond, { q_parent: 'NO' }), false);
  });
});

describe('ConditionEvaluator — Operators & Resource Limits', () => {
  it('evaluates GREATER_THAN and LESS_THAN for numbers and dates', () => {
    const numGt: QuestionCondition = {
      questionId: 'q_emp',
      operator: 'GREATER_THAN',
      value: 100,
    };
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(numGt, { q_emp: 150 }), 'TRUE');
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(numGt, { q_emp: 50 }), 'FALSE');
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(numGt, {}), 'UNKNOWN');

    const dateLt: QuestionCondition = {
      questionId: 'q_audit_date',
      operator: 'LESS_THAN',
      value: '2026-06-01',
    };
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(dateLt, { q_audit_date: '2026-01-15' }), 'TRUE');
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(dateLt, { q_audit_date: '2026-12-01' }), 'FALSE');
  });

  it('rejects GREATER_THAN on non-ordered types', () => {
    const invalidGt: QuestionCondition = {
      questionId: 'q_text',
      operator: 'GREATER_THAN',
      value: { foo: 'bar' } as any,
    };
    assert.throws(
      () => ConditionEvaluator.evaluateTriLogic(invalidGt, { q_text: { bar: 'baz' } as any }),
      (err: any) => err instanceof ConditionGraphError
    );
  });

  it('evaluates EXISTS operator', () => {
    const existsCond: QuestionCondition = {
      questionId: 'q_cert',
      operator: 'EXISTS',
    };
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(existsCond, { q_cert: 'doc_123' }), 'TRUE');
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(existsCond, {}), 'FALSE');
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(existsCond, { q_cert: null }), 'FALSE');
    assert.strictEqual(ConditionEvaluator.evaluateTriLogic(existsCond, { q_cert: 'NOT_SURE' }), 'UNKNOWN');
  });

  it('enforces maximum evaluation depth budget', () => {
    // Build recursive condition exceeding depth 15
    let deepCond: QuestionCondition = { questionId: 'q0', operator: 'EQUALS', value: '1' };
    for (let i = 0; i < 20; i++) {
      deepCond = { operator: 'NOT', condition: deepCond };
    }

    assert.throws(
      () => ConditionEvaluator.evaluateTriLogic(deepCond, { q0: '1' }),
      (err: any) => err instanceof ConditionEvaluationBudgetExceededError
    );
  });
});

describe('ConditionEvaluator — Graph Validation & Forward Reference Checks', () => {
  it('detects forward references where question references later question in evaluation order', () => {
    const questions: QuestionDefinition[] = [
      {
        id: 'q1',
        stage: 1,
        section: 's1',
        textKey: 't1',
        answerType: 'SINGLE_CHOICE',
        required: true,
        condition: {
          questionId: 'q2', // Forward reference! q2 appears AFTER q1
          operator: 'EQUALS',
          value: 'YES',
        },
      },
      {
        id: 'q2',
        stage: 1,
        section: 's1',
        textKey: 't2',
        answerType: 'SINGLE_CHOICE',
        required: true,
      },
    ];

    assert.throws(
      () => ConditionEvaluator.validateGraph(questions),
      (err: any) => err instanceof ConditionGraphError && err.message.includes('Forward reference violation')
    );
  });
});

describe('ConditionEvaluator — Branch Retention and Restoration', () => {
  it('inactivates child responses when controlling answer changes, and restores them when reactivated', () => {
    const questions: QuestionDefinition[] = [
      {
        id: 'q_cloud',
        stage: 2,
        section: 'infra',
        textKey: 'cloud_used',
        answerType: 'SINGLE_CHOICE',
        required: true,
        options: [{ value: 'YES', labelKey: 'yes' }, { value: 'NO', labelKey: 'no' }],
      },
      {
        id: 'q_provider',
        stage: 2,
        section: 'infra',
        textKey: 'provider_name',
        answerType: 'SINGLE_CHOICE',
        required: true,
        condition: {
          questionId: 'q_cloud',
          operator: 'EQUALS',
          value: 'YES',
        },
      },
    ];

    // Initial state: Cloud = YES, Provider = AWS (both ANSWERED)
    const initialAnswers: Record<string, StoredAnswer> = {
      q_cloud: {
        questionId: 'q_cloud',
        value: 'YES',
        state: 'ANSWERED',
        provenance: 'CUSTOMER_DECLARED',
        updatedAt: '2026-11-19T10:00:00Z',
      },
      q_provider: {
        questionId: 'q_provider',
        value: 'AWS',
        state: 'ANSWERED',
        provenance: 'CUSTOMER_DECLARED',
        updatedAt: '2026-11-19T10:01:00Z',
      },
    };

    // Step 1: User switches Cloud from YES to NO
    const changeToNo = { q_cloud: 'NO' };
    const step1 = ConditionEvaluator.updateBranchState(
      questions,
      initialAnswers,
      changeToNo,
      '2026-11-19T10:05:00Z'
    );

    assert.strictEqual(step1.inactivatedQuestionIds.length, 1);
    assert.strictEqual(step1.inactivatedQuestionIds[0], 'q_provider');
    assert.strictEqual(step1.updatedAnswers.q_provider.state, 'INACTIVE');
    assert.strictEqual(step1.updatedAnswers.q_provider.value, 'AWS'); // Retained, NOT deleted!
    assert.ok(step1.updatedAnswers.q_provider.inactivatedAt);

    // Step 2: User switches Cloud back to YES
    const changeBackToYes = { q_cloud: 'YES' };
    const step2 = ConditionEvaluator.updateBranchState(
      questions,
      step1.updatedAnswers,
      changeBackToYes,
      '2026-11-19T10:10:00Z'
    );

    assert.strictEqual(step2.restoredQuestionIds.length, 1);
    assert.strictEqual(step2.restoredQuestionIds[0], 'q_provider');
    assert.strictEqual(step2.updatedAnswers.q_provider.state, 'ANSWERED'); // Restored!
    assert.strictEqual(step2.updatedAnswers.q_provider.value, 'AWS'); // Preserved!
    assert.strictEqual(step2.updatedAnswers.q_provider.inactivatedAt, undefined);
  });
});
