// ============================================================================
// SKANDA TENANT ONBOARDING: DETERMINISTIC FIXED-POINT SCORING TEST (ONB-9)
// Path: tests/onboarding/scoring-engine.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  ScoringEngine,
} from '../../server/services/onboarding/questionnaire/ScoringEngine.js';
import type { QuestionDefinition } from '../../server/services/onboarding/questionnaire/types.js';

describe('ScoringEngine — Fixed-Point Arithmetic & Concept Separation', () => {
  const sampleQuestions: QuestionDefinition[] = [
    {
      id: 'q_policy',
      questionKey: 'sec.gov.policy_approved',
      stage: 3,
      section: 'gov',
      textKey: 'policy',
      answerType: 'TRI_STATE',
      required: true,
      scoring: { maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'q_mfa',
      questionKey: 'sec.auth.mfa_enforced',
      stage: 5,
      section: 'auth',
      textKey: 'mfa',
      answerType: 'TRI_STATE',
      required: true,
      scoring: { maturityMapping: { YES: 5, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'q_incident',
      questionKey: 'sec.ops.incident_response_process',
      stage: 5,
      section: 'ops',
      textKey: 'incident',
      answerType: 'TRI_STATE',
      required: true,
      scoring: { maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'q_optional_tool',
      stage: 5,
      section: 'tools',
      textKey: 'tools',
      answerType: 'TEXT',
      required: false,
    },
  ];

  it('strictly separates the 5 concepts and returns NOT_ASSESSED for control effectiveness and compliance status', () => {
    const responses = {
      q_policy: 'YES',
      q_mfa: 'YES',
      q_incident: 'YES',
    };

    const result = ScoringEngine.computeAssessmentResult(sampleQuestions, responses, {
      isMaturityScoringEnabled: false,
    });

    // 1. Completeness is numeric
    assert.strictEqual(typeof result.completeness.completionPercentage, 'number');
    assert.strictEqual(result.completeness.answeredCount, 3);
    assert.strictEqual(result.completeness.totalApplicableQuestions, 4);
    assert.strictEqual(result.completeness.completionPercentage, 75);

    // 2. Control effectiveness is strictly NOT_ASSESSED
    assert.strictEqual(result.controlEffectiveness, 'NOT_ASSESSED');

    // 3. Compliance status is strictly NOT_ASSESSED
    assert.strictEqual(result.complianceStatus, 'NOT_ASSESSED');

    // 4. DEC-02 compliance: maturity score is gated
    assert.strictEqual(result.selfDeclaredPracticeMaturity.status, 'AWAITING_APPROVAL');
    assert.strictEqual(result.selfDeclaredPracticeMaturity.averageMaturityLevel, undefined);
  });

  it('guarantees UNANSWERED, NOT_SURE and NOT_APPLICABLE are NEVER scored as Level 0', () => {
    const responsesWithUncertainty = {
      q_policy: 'NOT_SURE',
      q_mfa: 'NOT_APPLICABLE',
      // q_incident is UNANSWERED
    };

    const result = ScoringEngine.computeAssessmentResult(
      sampleQuestions,
      responsesWithUncertainty,
      { isMaturityScoringEnabled: true }
    );

    // Level 0 MUST be 0! Neither NOT_SURE nor NOT_APPLICABLE nor UNANSWERED may be scored as Level 0
    assert.strictEqual(result.selfDeclaredPracticeMaturity.distribution.level0, 0);
  });

  it('scores Level 0 only when affirmative declaration of non-established practice is provided', () => {
    const affirmativeNoResponse = {
      q_policy: 'NO', // Affirmatively declared: no policy
      q_mfa: 'YES',
      q_incident: 'YES',
    };

    const result = ScoringEngine.computeAssessmentResult(sampleQuestions, affirmativeNoResponse, {
      isMaturityScoringEnabled: true,
    });

    // Level 0 is now exactly 1 because user affirmatively answered NO
    assert.strictEqual(result.selfDeclaredPracticeMaturity.distribution.level0, 1);
    assert.strictEqual(result.selfDeclaredPracticeMaturity.distribution.level4, 1); // q_policy is level 0, q_mfa is 5, q_incident is 4
    assert.strictEqual(result.selfDeclaredPracticeMaturity.distribution.level5, 1);
    assert.strictEqual(result.selfDeclaredPracticeMaturity.status, 'CALCULATED');
    assert.strictEqual(typeof result.selfDeclaredPracticeMaturity.averageMaturityLevel, 'number');
  });

  it('returns INSUFFICIENT_DATA when assessment completion is below minimum threshold (20%)', () => {
    const lowCoverageResponses = {
      // 0 answers out of 4 questions (0% coverage)
    };

    const result = ScoringEngine.computeAssessmentResult(sampleQuestions, lowCoverageResponses, {
      minimumCoverageThresholdPercent: 20.0,
    });

    assert.strictEqual(result.completeness.coverageStatus, 'INSUFFICIENT_DATA');
    assert.ok(result.completeness.coverageStatement.includes('INSUFFICIENT_DATA'));
  });

  it('generates traceable risk indicators linking to rule IDs', () => {
    const highRiskResponses = {
      q_policy: 'YES',
      q_mfa: 'NO', // Triggers RSK-AUTH-MFA-01
      q_incident: 'NO', // Triggers RSK-OPS-INC-01
    };

    const result = ScoringEngine.computeAssessmentResult(sampleQuestions, highRiskResponses);

    assert.strictEqual(result.riskIndicators.length, 2);
    const mfaRisk = result.riskIndicators.find((r) => r.ruleId === 'RSK-AUTH-MFA-01');
    assert.ok(mfaRisk);
    assert.ok(mfaRisk.disclaimer.includes('Suggested consideration, not advice'));

    const opsRisk = result.riskIndicators.find((r) => r.ruleId === 'RSK-OPS-INC-01');
    assert.ok(opsRisk);
  });

  it('produces byte-identical snapshot hash and score across repeated computations', () => {
    const responses = { q_policy: 'YES', q_mfa: 'YES' };
    const res1 = ScoringEngine.computeAssessmentResult(sampleQuestions, responses);
    const res2 = ScoringEngine.computeAssessmentResult(sampleQuestions, responses);

    assert.strictEqual(res1.snapshotHash, res2.snapshotHash);
    assert.strictEqual(res1.completeness.completionPercentage, res2.completeness.completionPercentage);
  });
});
