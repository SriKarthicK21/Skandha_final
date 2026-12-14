// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY & FRAMEWORK PACKS INTEGRITY TEST (ONB-6 / 7)
// Path: tests/onboarding/packs-integrity.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ALL_INDUSTRY_PACKS } from '../../server/services/onboarding/questionnaire/packs/industry/index.js';
import {
  ALL_FRAMEWORK_PACKS,
  FRAMEWORK_COVERAGE_MATRICES,
} from '../../server/services/onboarding/questionnaire/packs/framework/index.js';
import { QuestionPackRegistry } from '../../server/services/onboarding/questionnaire/packs/packRegistry.js';
import { QuestionValidator } from '../../server/services/onboarding/questionnaire/QuestionValidator.js';
import { ConditionEvaluator } from '../../server/services/onboarding/questionnaire/ConditionEvaluator.js';

describe('Industry Question Packs Integrity (13 Packs)', () => {
  it('loads exactly 13 industry packs', () => {
    assert.strictEqual(ALL_INDUSTRY_PACKS.length, 13);
  });

  for (const pack of ALL_INDUSTRY_PACKS) {
    it(`validates industry pack '${pack.packId}' (${pack.industry})`, () => {
      // 1. Pack metadata check
      assert.strictEqual(pack.status, 'DRAFT');
      assert.strictEqual(pack.reviewStatus, 'UNREVIEWED');
      assert.strictEqual(pack.authorType, 'AI_AUTHORED');
      assert.ok(pack.questions.length > 0, 'Pack must contain questions');

      // 2. Schema validation
      const schemaRes = QuestionValidator.validatePackDefinition(pack);
      assert.strictEqual(schemaRes.valid, true, `Schema errors in ${pack.packId}: ${JSON.stringify(schemaRes.errors)}`);

      // 3. Condition graph validation (no cycles, no bad refs, no forward refs)
      assert.doesNotThrow(() => ConditionEvaluator.validateGraph(pack.questions));
    });
  }
});

describe('Framework Question Packs Integrity (6 Frameworks)', () => {
  it('loads exactly 6 framework packs', () => {
    assert.strictEqual(ALL_FRAMEWORK_PACKS.length, 6);
  });

  for (const pack of ALL_FRAMEWORK_PACKS) {
    it(`validates framework pack '${pack.packId}' (${pack.framework})`, () => {
      // 1. Pack metadata check
      assert.strictEqual(pack.status, 'DRAFT');
      assert.strictEqual(pack.reviewStatus, 'UNREVIEWED');
      assert.strictEqual(pack.authorType, 'AI_AUTHORED');

      // 2. Schema validation
      const schemaRes = QuestionValidator.validatePackDefinition(pack);
      assert.strictEqual(schemaRes.valid, true, `Schema errors in ${pack.packId}: ${JSON.stringify(schemaRes.errors)}`);

      // 3. Condition graph validation
      assert.doesNotThrow(() => ConditionEvaluator.validateGraph(pack.questions));

      // 4. Clause mappings must be marked CANDIDATE_MAPPING_UNVERIFIED
      for (const q of pack.questions) {
        if (q.frameworkMappings) {
          for (const m of q.frameworkMappings) {
            assert.strictEqual(m.verificationStatus, 'CANDIDATE_MAPPING_UNVERIFIED');
          }
        }
      }
    });
  }

  it('proves all 6 framework coverage matrices exist with disclaimer and incomplete flag', () => {
    const requiredFrameworks = [
      'ISO/IEC 27001:2022',
      'ISO/IEC 27701:2019',
      'ISO/IEC 42001:2023',
      'SOC 2 (2017 TSC)',
      'GDPR (2016/679)',
      'DPDP Act 2023',
    ];

    for (const fw of requiredFrameworks) {
      const matrix = FRAMEWORK_COVERAGE_MATRICES[fw];
      assert.ok(matrix, `Missing coverage matrix for ${fw}`);
      assert.strictEqual(matrix.isCompleteAssessment, false);
      assert.ok(matrix.areasTouched.length > 0);
      assert.ok(matrix.areasNotTouched.length > 0);
      assert.ok(matrix.claimsDisclaimer.length > 20);
    }
  });

  it('guarantees interimQuestionPack remains the fail-safe default production provider', () => {
    const defaultPack = QuestionPackRegistry.getDefaultOnboardingPack();
    assert.strictEqual(defaultPack.packId, 'skd-onb-interim-v1');
    assert.strictEqual(defaultPack.status, 'PROVISIONAL');
  });
});
