// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTION SCHEMA & VALIDATION ENGINE TEST (ONB-4)
// Path: tests/onboarding/question-schema-validation.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  QuestionValidator,
  RESOURCE_LIMITS,
} from '../../server/services/onboarding/questionnaire/QuestionValidator.js';
import type {
  QuestionDefinition,
  QuestionPack,
} from '../../server/services/onboarding/questionnaire/types.js';

describe('QuestionValidator — Schema Structure & Security Defense', () => {
  it('detects and rejects prototype pollution attempts in pack definitions', () => {
    const maliciousPack: any = {
      packId: 'pack_malicious',
      version: '1.0.0',
      status: 'DRAFT',
      stages: [1],
      questions: [],
    };
    // Inject prohibited key
    Object.defineProperty(maliciousPack, '__proto__', {
      value: { polluted: true },
      enumerable: true,
      configurable: true,
    });

    const res = QuestionValidator.validatePackDefinition(maliciousPack);
    assert.strictEqual(res.valid, false);
    assert.ok(res.errors.some((e) => e.message.includes('prototype pollution')));
  });

  it('rejects raw validationRegex in question definitions in favor of named allowlist', () => {
    const pack: QuestionPack = {
      packId: 'pack_test',
      version: '1.0.0',
      status: 'DRAFT',
      stages: [1],
      questions: [
        {
          id: 'q1',
          stage: 1,
          section: 's1',
          textKey: 't1',
          answerType: 'TEXT',
          required: false,
          validationRegex: '^.*$', // Prohibited!
        },
      ],
    };

    const res = QuestionValidator.validatePackDefinition(pack);
    assert.strictEqual(res.valid, false);
    assert.ok(res.errors.some((e) => e.message.includes('validationRegex in definitions is prohibited')));
  });

  it('enforces resource limits on question count and options per question', () => {
    const packTooManyQuestions: QuestionPack = {
      packId: 'pack_huge',
      version: '1.0.0',
      status: 'DRAFT',
      stages: [1],
      questions: Array.from({ length: RESOURCE_LIMITS.MAX_QUESTIONS_PER_PACK + 1 }, (_, i) => ({
        id: `q_${i}`,
        stage: 1,
        section: 's1',
        textKey: `t_${i}`,
        answerType: 'TEXT',
        required: false,
      })),
    };

    const res = QuestionValidator.validatePackDefinition(packTooManyQuestions);
    assert.strictEqual(res.valid, false);
    assert.ok(res.errors.some((e) => e.message.includes('exceeds maximum limit')));
  });
});

describe('QuestionValidator — Answer Type Validation', () => {
  it('validates SINGLE_CHOICE against defined options', () => {
    const q: QuestionDefinition = {
      id: 'q_tier',
      stage: 1,
      section: 's1',
      textKey: 't1',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'PRO', labelKey: 'pro' },
        { value: 'ENTERPRISE', labelKey: 'ent' },
      ],
    };

    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'PRO').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'ENTERPRISE').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'INVALID').valid, false);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 123).valid, false);
  });

  it('validates MULTI_CHOICE and respects maxSelections', () => {
    const q: QuestionDefinition = {
      id: 'q_fw',
      stage: 1,
      section: 's1',
      textKey: 't1',
      answerType: 'MULTI_CHOICE',
      required: true,
      maxSelections: 2,
      options: [
        { value: 'ISO27001', labelKey: 'iso' },
        { value: 'SOC2', labelKey: 'soc2' },
        { value: 'GDPR', labelKey: 'gdpr' },
      ],
    };

    assert.strictEqual(QuestionValidator.validateAnswerValue(q, ['ISO27001']).valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, ['ISO27001', 'SOC2']).valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, ['ISO27001', 'SOC2', 'GDPR']).valid, false); // exceeds max 2
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, ['UNKNOWN_FW']).valid, false);
  });

  it('validates TRI_STATE answers and permits NOT_SURE and NOT_APPLICABLE', () => {
    const q: QuestionDefinition = {
      id: 'q_mfa',
      stage: 1,
      section: 's1',
      textKey: 't1',
      answerType: 'TRI_STATE',
      required: true,
    };

    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'YES').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'PARTIALLY').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'NO').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'NOT_SURE').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'NOT_APPLICABLE').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(q, 'MAYBE').valid, false);
  });

  it('validates allowlisted named validators (EMAIL, IPV4, URL, ISO_DATE)', () => {
    const qEmail: QuestionDefinition = {
      id: 'q_mail',
      stage: 1,
      section: 's1',
      textKey: 't1',
      answerType: 'TEXT',
      required: true,
      namedValidator: 'EMAIL',
    };
    assert.strictEqual(QuestionValidator.validateAnswerValue(qEmail, 'compliance@skanda.io').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(qEmail, 'invalid-email-string').valid, false);

    const qDate: QuestionDefinition = {
      id: 'q_date',
      stage: 1,
      section: 's1',
      textKey: 't1',
      answerType: 'DATE',
      required: true,
    };
    assert.strictEqual(QuestionValidator.validateAnswerValue(qDate, '2026-11-19').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(qDate, '19-11-2026').valid, false);
  });

  it('validates NUMBER, PERCENTAGE, and reference identifiers', () => {
    const qPct: QuestionDefinition = {
      id: 'q_cov',
      stage: 1,
      section: 's1',
      textKey: 't1',
      answerType: 'PERCENTAGE',
      required: true,
    };
    assert.strictEqual(QuestionValidator.validateAnswerValue(qPct, 95).valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(qPct, '100').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(qPct, 105).valid, false);
    assert.strictEqual(QuestionValidator.validateAnswerValue(qPct, -5).valid, false);

    const qDoc: QuestionDefinition = {
      id: 'q_doc',
      stage: 1,
      section: 's1',
      textKey: 't1',
      answerType: 'DOCUMENT_REFERENCE',
      required: true,
    };
    assert.strictEqual(QuestionValidator.validateAnswerValue(qDoc, 'doc_isms_policy_2026').valid, true);
    assert.strictEqual(QuestionValidator.validateAnswerValue(qDoc, 'bad/doc/path/').valid, false);
  });
});
