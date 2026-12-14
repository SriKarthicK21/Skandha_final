// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTIONNAIRE & CONDITION ENGINE TESTS (ONB-3)
// Path: tests/onboarding/questionnaire-provider.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ConditionEvaluator, ConditionGraphError } from '../../server/services/onboarding/questionnaire/ConditionEvaluator.js';
import { PackQuestionProvider } from '../../server/services/onboarding/questionnaire/PackQuestionProvider.js';
import type { QuestionDefinition, QuestionPack } from '../../server/services/onboarding/questionnaire/types.js';

describe('ConditionEvaluator & Declarative Condition Grammar', () => {
  it('[TEST 01] evaluates simple EQUALS condition accurately', () => {
    const cond = { questionId: 'q1', operator: 'EQUALS' as const, value: 'YES' };
    assert.strictEqual(ConditionEvaluator.evaluate(cond, { q1: 'YES' }), true);
    assert.strictEqual(ConditionEvaluator.evaluate(cond, { q1: 'NO' }), false);
    assert.strictEqual(ConditionEvaluator.evaluate(cond, {}), false);
  });

  it('[TEST 02] evaluates NOT_EQUALS and IN conditions accurately', () => {
    const notEq = { questionId: 'q1', operator: 'NOT_EQUALS' as const, value: 'NO' };
    assert.strictEqual(ConditionEvaluator.evaluate(notEq, { q1: 'YES' }), true);
    assert.strictEqual(ConditionEvaluator.evaluate(notEq, { q1: 'NO' }), false);

    const inCond = { questionId: 'q1', operator: 'IN' as const, value: ['A', 'B'] };
    assert.strictEqual(ConditionEvaluator.evaluate(inCond, { q1: 'A' }), true);
    assert.strictEqual(ConditionEvaluator.evaluate(inCond, { q1: 'C' }), false);
  });

  it('[TEST 03] evaluates compound AND / OR conditions accurately', () => {
    const compoundAnd = {
      operator: 'AND' as const,
      conditions: [
        { questionId: 'q1', operator: 'EQUALS' as const, value: 'YES' },
        { questionId: 'q2', operator: 'EQUALS' as const, value: 'PRO' },
      ],
    };
    assert.strictEqual(ConditionEvaluator.evaluate(compoundAnd, { q1: 'YES', q2: 'PRO' }), true);
    assert.strictEqual(ConditionEvaluator.evaluate(compoundAnd, { q1: 'YES', q2: 'BASIC' }), false);

    const compoundOr = {
      operator: 'OR' as const,
      conditions: [
        { questionId: 'q1', operator: 'EQUALS' as const, value: 'YES' },
        { questionId: 'q2', operator: 'EQUALS' as const, value: 'YES' },
      ],
    };
    assert.strictEqual(ConditionEvaluator.evaluate(compoundOr, { q1: 'NO', q2: 'YES' }), true);
    assert.strictEqual(ConditionEvaluator.evaluate(compoundOr, { q1: 'NO', q2: 'NO' }), false);
  });

  it('[TEST 04] detects cycles in question condition dependency graph', () => {
    const cyclicQuestions: QuestionDefinition[] = [
      {
        id: 'qA',
        stage: 3,
        section: 's1',
        textKey: 'tA',
        answerType: 'SINGLE_CHOICE',
        required: true,
        condition: { questionId: 'qB', operator: 'EQUALS', value: 'YES' },
      },
      {
        id: 'qB',
        stage: 3,
        section: 's1',
        textKey: 'tB',
        answerType: 'SINGLE_CHOICE',
        required: true,
        condition: { questionId: 'qA', operator: 'EQUALS', value: 'YES' },
      },
    ];

    assert.throws(
      () => ConditionEvaluator.validateGraph(cyclicQuestions),
      ConditionGraphError
    );
  });

  it('[TEST 05] detects references to non-existent question IDs', () => {
    const badRefQuestions: QuestionDefinition[] = [
      {
        id: 'q1',
        stage: 3,
        section: 's1',
        textKey: 't1',
        answerType: 'SINGLE_CHOICE',
        required: true,
        condition: { questionId: 'non_existent_q', operator: 'EQUALS', value: 'YES' },
      },
    ];

    assert.throws(
      () => ConditionEvaluator.validateGraph(badRefQuestions),
      ConditionGraphError
    );
  });

  it('[TEST 06] detects references to non-existent parent option values', () => {
    const badOptionQuestions: QuestionDefinition[] = [
      {
        id: 'parent',
        stage: 3,
        section: 's1',
        textKey: 'tp',
        answerType: 'SINGLE_CHOICE',
        options: [{ value: 'OPT_A', labelKey: 'a' }],
        required: true,
      },
      {
        id: 'child',
        stage: 3,
        section: 's1',
        textKey: 'tc',
        answerType: 'SINGLE_CHOICE',
        required: true,
        condition: { questionId: 'parent', operator: 'EQUALS', value: 'OPT_NON_EXISTENT' },
      },
    ];

    assert.throws(
      () => ConditionEvaluator.validateGraph(badOptionQuestions),
      ConditionGraphError
    );
  });
});

describe('PackQuestionProvider & Interim Question Pack', () => {
  it('[TEST 07] initializes cleanly with default interim pack (graph valid)', async () => {
    const provider = new PackQuestionProvider();
    const stage3Questions = await provider.getQuestionsForStage(3);
    assert.strictEqual(stage3Questions.length, 13); // 10 core + 3 conditional follow-ups

    const stage5Questions = await provider.getQuestionsForStage(5);
    assert.strictEqual(stage5Questions.length, 8); // 8 preliminary security questions
  });

  it('[TEST 08] evaluates stage applicability dynamically', async () => {
    const provider = new PackQuestionProvider();

    // When cloud hosting is NO, cloud providers follow-up is not applicable
    const repNoCloud = await provider.evaluateStageApplicability(3, {
      biz_q1_cloud_hosting: 'NO',
    });
    const followUpNo = repNoCloud.find((r) => r.questionId === 'biz_q1_followup_providers');
    assert.strictEqual(followUpNo?.isApplicable, false);

    // When cloud hosting is YES, cloud providers follow-up is applicable
    const repCloud = await provider.evaluateStageApplicability(3, {
      biz_q1_cloud_hosting: 'YES',
    });
    const followUpYes = repCloud.find((r) => r.questionId === 'biz_q1_followup_providers');
    assert.strictEqual(followUpYes?.isApplicable, true);
  });

  it('[TEST 09] rejects answers for non-applicable questions on validation', async () => {
    const provider = new PackQuestionProvider();

    const result = await provider.validateStageResponses(3, {
      biz_q1_cloud_hosting: 'NO',
      biz_q1_followup_providers: ['AWS'], // Invalid: answered when condition is false
    });

    assert.strictEqual(result.valid, false);
    const err = result.errors.find((e) => e.questionId === 'biz_q1_followup_providers');
    assert.match(err!.message, /not applicable/);
  });

  it('[TEST 10] enforces required answers for applicable questions', async () => {
    const provider = new PackQuestionProvider();

    // Missing required questions
    const result = await provider.validateStageResponses(5, {
      sec_q1_documented_policies: 'YES',
      // remaining 7 omitted
    });

    assert.strictEqual(result.valid, false);
    assert.strictEqual(result.errors.length, 7);
  });
});
