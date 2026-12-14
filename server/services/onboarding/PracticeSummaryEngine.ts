// ============================================================================
// SKANDA TENANT ONBOARDING: PRACTICE SUMMARY ENGINE (ONB-3 / DEC-02)
// Path: server/services/onboarding/PracticeSummaryEngine.ts
//
// Computes qualitative practice distributions from Stage 5 preliminary self-assessment.
// INVARIANT (DEC-02): Zero numeric score, zero maturity level, zero readiness percentage.
// Excludes 'NOT_SURE' and 'NOT_APPLICABLE' from gap counts.
// ============================================================================

import type { TriStateAnswer } from './questionnaire/types.js';

export interface PracticeAreaResult {
  questionId: string;
  areaKey: string;
  declaredAnswer: TriStateAnswer;
  isGap: boolean;
  isUnknownOrNA: boolean;
}

export interface PracticeSummary {
  disclaimer: string;
  totalPracticesAssessed: number;
  answerCounts: {
    yes: number;
    partially: number;
    no: number;
    notSure: number;
    notApplicable: number;
  };
  gapCount: number; // Only 'no' and 'partially', NOT 'not_sure' or 'not_applicable'
  practices: PracticeAreaResult[];
  // Scoring interface disabled per Section 3.2 & DEC-02
  scoringDisabled: true;
}

export const PRACTICE_SUMMARY_DISCLAIMER =
  'Preliminary self-assessment based on your answers. This is not an audit and does not show whether you meet any standard.';

export const SECURITY_PRACTICE_AREAS: Record<string, string> = {
  sec_q1_documented_policies: 'documented_policies',
  sec_q2_awareness_training: 'awareness_training',
  sec_q3_asset_inventory: 'asset_inventory',
  sec_q4_risk_assessments: 'risk_assessments',
  sec_q5_vulnerability_assessments: 'vulnerability_assessments',
  sec_q6_incident_response: 'incident_response',
  sec_q7_supplier_review: 'supplier_review',
  sec_q8_internal_audits: 'internal_audits',
};

export class PracticeSummaryEngine {
  /**
   * Generates qualitative practice summary without computing any numeric or maturity score.
   */
  public static generateSummary(responses: Record<string, any>): PracticeSummary {
    const counts = {
      yes: 0,
      partially: 0,
      no: 0,
      notSure: 0,
      notApplicable: 0,
    };

    const practices: PracticeAreaResult[] = [];
    let gapCount = 0;

    for (const [qId, areaKey] of Object.entries(SECURITY_PRACTICE_AREAS)) {
      const rawAns = (responses[qId] || 'NOT_SURE').toUpperCase() as TriStateAnswer;
      let isGap = false;
      let isUnknownOrNA = false;

      switch (rawAns) {
        case 'YES':
          counts.yes++;
          break;
        case 'PARTIALLY':
          counts.partially++;
          isGap = true;
          gapCount++;
          break;
        case 'NO':
          counts.no++;
          isGap = true;
          gapCount++;
          break;
        case 'NOT_APPLICABLE':
          counts.notApplicable++;
          isUnknownOrNA = true;
          break;
        case 'NOT_SURE':
        default:
          counts.notSure++;
          isUnknownOrNA = true;
          break;
      }

      practices.push({
        questionId: qId,
        areaKey,
        declaredAnswer: rawAns,
        isGap,
        isUnknownOrNA,
      });
    }

    return {
      disclaimer: PRACTICE_SUMMARY_DISCLAIMER,
      totalPracticesAssessed: practices.length,
      answerCounts: counts,
      gapCount,
      practices,
      scoringDisabled: true,
    };
  }
}
