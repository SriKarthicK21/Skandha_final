// ============================================================================
// SKANDA TENANT ONBOARDING: DETERMINISTIC FIXED-POINT SCORING ENGINE (ONB-9)
// Path: server/services/onboarding/questionnaire/ScoringEngine.ts
//
// Separates 5 concepts: completeness, self-declared practice maturity,
// control effectiveness (NOT_ASSESSED), compliance status (NOT_ASSESSED),
// and risk indicators. Fixed-point arithmetic with DEC-02 server-side gate.
// ============================================================================

import crypto from 'node:crypto';
import type { QuestionDefinition } from './types.js';

export interface CompletenessMetrics {
  totalApplicableQuestions: number;
  answeredCount: number;
  outstandingRequiredCount: number;
  completionPercentage: number; // e.g. 87.50
  coverageStatus: 'SUFFICIENT' | 'INSUFFICIENT_DATA';
  coverageStatement: string;
}

export interface PracticeMaturityMetrics {
  status: 'CALCULATED' | 'AWAITING_APPROVAL';
  distribution: {
    level0: number; // Affirmative declaration of non-established practice
    level1: number;
    level2: number;
    level3: number;
    level4: number;
    level5: number;
  };
  averageMaturityLevel?: number; // Gated behind server flag (DEC-02)
  qualitativeSummary: {
    yesCount: number;
    partiallyCount: number;
    noCount: number;
    notSureCount: number;
    notApplicableCount: number;
  };
  dec02Notice: string;
}

export interface RiskIndicator {
  ruleId: string;
  category: string;
  prompt: string;
  triggeredByAnswer: { questionId: string; value: any };
  disclaimer: string;
}

export interface AssessmentResultContract {
  scoringModelVersion: string;
  engineVersion: string;
  snapshotHash: string;
  evaluatedAt: string;

  // 1. Completeness
  completeness: CompletenessMetrics;

  // 2. Self-Declared Practice Maturity
  selfDeclaredPracticeMaturity: PracticeMaturityMetrics;

  // 3. Control Effectiveness (Strictly NOT_ASSESSED in ONB-4)
  controlEffectiveness: 'NOT_ASSESSED';

  // 4. Compliance Status (Strictly NOT_ASSESSED in ONB-4)
  complianceStatus: 'NOT_ASSESSED';

  // 5. Risk Indicators
  riskIndicators: RiskIndicator[];
}

export interface ScoringEngineOptions {
  isMaturityScoringEnabled?: boolean; // Server-side flag (DEC-02)
  minimumCoverageThresholdPercent?: number; // Default 20.0
}

export class ScoringEngine {
  public static readonly SCORING_MODEL_VERSION = '2026.11-v4';
  public static readonly ENGINE_VERSION = 'ONB-4.0.0';

  /**
   * Deterministically computes the full assessment result from applicable questions and recorded responses.
   * Uses fixed-point rounding (2 decimal places) with zero floating point drift.
   */
  public static computeAssessmentResult(
    applicableQuestions: QuestionDefinition[],
    responses: Record<string, any>,
    options: ScoringEngineOptions = {}
  ): AssessmentResultContract {
    const isMaturityEnabled = options.isMaturityScoringEnabled === true;
    const minThreshold = options.minimumCoverageThresholdPercent ?? 20.0;

    // 1. Compute Completeness
    const totalApplicable = applicableQuestions.length;
    let answeredCount = 0;
    let outstandingRequired = 0;

    for (const q of applicableQuestions) {
      const val = responses[q.id];
      if (val !== undefined && val !== null && val !== '') {
        answeredCount++;
      } else if (q.required) {
        outstandingRequired++;
      }
    }

    const rawPercentage = totalApplicable > 0 ? (answeredCount / totalApplicable) * 100 : 0;
    const completionPercentage = Math.round(rawPercentage * 100) / 100; // Fixed-point 2 decimals
    const isSufficient = completionPercentage >= minThreshold;

    const completeness: CompletenessMetrics = {
      totalApplicableQuestions: totalApplicable,
      answeredCount,
      outstandingRequiredCount: outstandingRequired,
      completionPercentage,
      coverageStatus: isSufficient ? 'SUFFICIENT' : 'INSUFFICIENT_DATA',
      coverageStatement: isSufficient
        ? `Assessment coverage of ${completionPercentage.toFixed(2)}% satisfies the minimum threshold of ${minThreshold.toFixed(2)}%.`
        : `Assessment coverage of ${completionPercentage.toFixed(2)}% is below the required threshold of ${minThreshold.toFixed(2)}% (INSUFFICIENT_DATA).`,
    };

    // 2. Compute Self-Declared Practice Maturity & Qualitative Summary
    const distribution = {
      level0: 0,
      level1: 0,
      level2: 0,
      level3: 0,
      level4: 0,
      level5: 0,
    };

    const qualitativeSummary = {
      yesCount: 0,
      partiallyCount: 0,
      noCount: 0,
      notSureCount: 0,
      notApplicableCount: 0,
    };

    let totalMaturityPoints = 0;
    let scoredPracticeCount = 0;

    for (const q of applicableQuestions) {
      const val = responses[q.id];

      // Tally qualitative responses
      if (val === 'YES') qualitativeSummary.yesCount++;
      else if (val === 'PARTIALLY') qualitativeSummary.partiallyCount++;
      else if (val === 'NO') qualitativeSummary.noCount++;
      else if (val === 'NOT_SURE') qualitativeSummary.notSureCount++;
      else if (val === 'NOT_APPLICABLE') qualitativeSummary.notApplicableCount++;

      // Maturity Level Evaluation
      // Rule: UNANSWERED, NOT_SURE, and NOT_APPLICABLE are NEVER scored as Level 0.
      if (val === undefined || val === null || val === '' || val === 'NOT_SURE' || val === 'NOT_APPLICABLE') {
        continue;
      }

      let assignedLevel: number | undefined;

      // Option-based maturity
      if (q.options && q.options.length > 0) {
        const matchingOpt = q.options.find((o) => o.value === val);
        if (matchingOpt && typeof matchingOpt.maturityLevel === 'number') {
          assignedLevel = matchingOpt.maturityLevel;
        }
      }

      // Explicit scoring config mapping
      if (assignedLevel === undefined && q.scoring?.maturityMapping && q.scoring.maturityMapping[val] !== undefined) {
        assignedLevel = q.scoring.maturityMapping[val];
      }

      // Fallback for TRI_STATE standard mapping if affirmative
      if (assignedLevel === undefined && q.answerType === 'TRI_STATE') {
        if (val === 'YES') assignedLevel = 4;
        else if (val === 'PARTIALLY') assignedLevel = 2;
        else if (val === 'NO') assignedLevel = 0;
      }

      if (assignedLevel !== undefined && assignedLevel >= 0 && assignedLevel <= 5) {
        distribution[`level${assignedLevel}` as keyof typeof distribution]++;
        totalMaturityPoints += assignedLevel;
        scoredPracticeCount++;
      }
    }

    const rawAvg = scoredPracticeCount > 0 ? totalMaturityPoints / scoredPracticeCount : 0;
    const averageMaturityLevel = Math.round(rawAvg * 100) / 100;

    const selfDeclaredPracticeMaturity: PracticeMaturityMetrics = {
      status: isMaturityEnabled ? 'CALCULATED' : 'AWAITING_APPROVAL',
      distribution,
      averageMaturityLevel: isMaturityEnabled ? averageMaturityLevel : undefined,
      qualitativeSummary,
      dec02Notice: isMaturityEnabled
        ? 'Customer-facing maturity scoring enabled by administrative flag.'
        : 'DEC-02 Compliance: Customer-facing maturity score calculation is gated behind server-side flag (AWAITING APPROVAL). Only qualitative practice summary is exposed.',
    };

    // 3. Risk Indicators (Deterministic Rules)
    const riskIndicators: RiskIndicator[] = [];

    for (const q of applicableQuestions) {
      const val = responses[q.id];

      // High exposure: MFA disabled
      if (q.questionKey === 'sec.auth.mfa_enforced' && (val === 'NO' || val === 'PARTIALLY')) {
        riskIndicators.push({
          ruleId: 'RSK-AUTH-MFA-01',
          category: 'ACCESS_CONTROL',
          prompt: 'Multi-factor authentication (MFA) is not enforced systematically across all user accounts.',
          triggeredByAnswer: { questionId: q.id, value: val },
          disclaimer: 'Suggested consideration, not advice.',
        });
      }

      // High exposure: Incident response unestablished
      if (q.questionKey === 'sec.ops.incident_response_process' && val === 'NO') {
        riskIndicators.push({
          ruleId: 'RSK-OPS-INC-01',
          category: 'INCIDENT_MANAGEMENT',
          prompt: 'Information security incident response procedure is not formally documented.',
          triggeredByAnswer: { questionId: q.id, value: val },
          disclaimer: 'Suggested consideration, not advice.',
        });
      }

      // High exposure: Secrets in config files
      if (q.questionKey === 'sec.sdlc.secrets_manager' && val === 'CONFIG_FILES') {
        riskIndicators.push({
          ruleId: 'RSK-SDLC-SEC-01',
          category: 'SECRETS_MANAGEMENT',
          prompt: 'Application credentials stored in configuration files or code repositories present elevated exposure.',
          triggeredByAnswer: { questionId: q.id, value: val },
          disclaimer: 'Suggested consideration, not advice.',
        });
      }
    }

    // 4. Compute Canonical Snapshot Hash
    const snapshotPayload = {
      model: this.SCORING_MODEL_VERSION,
      questions: applicableQuestions.map((q) => q.id).sort(),
      responses: Object.keys(responses)
        .sort()
        .reduce((acc, k) => {
          acc[k] = responses[k];
          return acc;
        }, {} as Record<string, any>),
    };
    const snapshotHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(snapshotPayload))
      .digest('hex');

    return {
      scoringModelVersion: this.SCORING_MODEL_VERSION,
      engineVersion: this.ENGINE_VERSION,
      snapshotHash,
      evaluatedAt: new Date().toISOString(),
      completeness,
      selfDeclaredPracticeMaturity,
      controlEffectiveness: 'NOT_ASSESSED',
      complianceStatus: 'NOT_ASSESSED',
      riskIndicators,
    };
  }
}
