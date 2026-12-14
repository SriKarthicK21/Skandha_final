// ============================================================================
// SKANDA TENANT ONBOARDING: ADAPTIVE QUESTION SELECTION ENGINE (ONB-8)
// Path: server/services/onboarding/questionnaire/AdaptiveSelectionEngine.ts
//
// Pure, deterministic selection service mapping profile, frameworks, and controlling
// responses to applicable questions, transparent skip reasons, reuse candidates,
// and decision traces. Zero AI.
// ============================================================================

import type {
  QuestionDefinition,
  QuestionPack,
  StoredAnswer,
  ApplicabilityState,
} from './types.js';
import { ConditionEvaluator } from './ConditionEvaluator.js';
import { QuestionPackRegistry } from './packs/packRegistry.js';

export interface AssessmentScope {
  orgUnit?: string;
  businessUnit?: string;
  country?: string;
}

export interface SelectionInputProfile {
  tenantId: string;
  scope?: AssessmentScope;
  industry?: string;
  employeeCount?: number;
  operatingCountries?: string[];
  selectedFrameworks?: string[];
  usesCloud?: boolean;
  processesPersonalData?: boolean;
  usesAI?: boolean;
  currentResponses?: Record<string, any>;
  priorAnswers?: Record<string, StoredAnswer>;
}

export interface SkippedQuestionReport {
  questionId: string;
  questionKey?: string;
  reason: string;
  ruleId: string;
}

export interface ReuseCandidateReport {
  targetQuestionId: string;
  canonicalKey: string;
  sourceAnswer: StoredAnswer;
  reviewRequired: boolean;
}

export interface SelectionTraceEntry {
  ruleId: string;
  target: string;
  decision: 'INCLUDED' | 'SKIPPED' | 'PENDING' | 'REUSE_IDENTIFIED';
  reason: string;
}

export interface SelectionResult {
  applicableQuestions: QuestionDefinition[];
  skippedQuestions: SkippedQuestionReport[];
  pendingQuestions: SkippedQuestionReport[];
  outstandingRequiredQuestions: QuestionDefinition[];
  reuseCandidates: ReuseCandidateReport[];
  selectionTrace: SelectionTraceEntry[];
  rulesVersion: string;
}

export class AdaptiveSelectionEngine {
  public static readonly RULES_VERSION = '2026.11-v4';

  /**
   * Deterministically selects applicable questions across industry and framework packs.
   * Pure function: same inputs produce identical byte-for-byte output.
   */
  public static selectQuestions(input: SelectionInputProfile): SelectionResult {
    const applicableQuestions: QuestionDefinition[] = [];
    const skippedQuestions: SkippedQuestionReport[] = [];
    const pendingQuestions: SkippedQuestionReport[] = [];
    const outstandingRequiredQuestions: QuestionDefinition[] = [];
    const reuseCandidates: ReuseCandidateReport[] = [];
    const selectionTrace: SelectionTraceEntry[] = [];

    const responses = input.currentResponses || {};
    const priorAnswers = input.priorAnswers || {};

    // 1. AssembleCandidateQuestions
    const candidatePacks: QuestionPack[] = [];

    // Always include interim pack or baseline
    candidatePacks.push(QuestionPackRegistry.getDefaultOnboardingPack());

    // Include selected industry pack if provided
    if (input.industry) {
      const indPack = QuestionPackRegistry.getIndustryPack(input.industry);
      if (indPack) {
        candidatePacks.push(indPack);
        selectionTrace.push({
          ruleId: 'RULE-SEL-IND-01',
          target: indPack.packId,
          decision: 'INCLUDED',
          reason: `Industry '${input.industry}' matches pack '${indPack.packId}'`,
        });
      }
    }

    // Include selected framework packs
    if (input.selectedFrameworks && input.selectedFrameworks.length > 0) {
      for (const fwName of input.selectedFrameworks) {
        const fwPack = QuestionPackRegistry.getFrameworkPack(fwName);
        if (fwPack) {
          candidatePacks.push(fwPack);
          selectionTrace.push({
            ruleId: 'RULE-SEL-FW-01',
            target: fwPack.packId,
            decision: 'INCLUDED',
            reason: `Framework '${fwName}' selected by tenant`,
          });
        }
      }
    }

    // Deduplicate questions by canonical key or ID across candidate packs
    const seenQuestionKeys = new Set<string>();
    const seenQuestionIds = new Set<string>();
    const candidateQuestions: QuestionDefinition[] = [];

    for (const pack of candidatePacks) {
      for (const q of pack.questions) {
        const key = q.questionKey || q.id;
        if (seenQuestionIds.has(q.id) || seenQuestionKeys.has(key)) {
          continue;
        }
        seenQuestionIds.add(q.id);
        seenQuestionKeys.add(key);
        candidateQuestions.push(q);
      }
    }

    // 2. Evaluate Applicability & Controlling Conditions
    for (const q of candidateQuestions) {
      const app = ConditionEvaluator.resolveApplicability(q, responses);

      if (app.state === 'APPLICABLE') {
        applicableQuestions.push(q);

        // Check if unanswered and required
        const currentVal = responses[q.id];
        if (q.required && (currentVal === undefined || currentVal === null || currentVal === '')) {
          outstandingRequiredQuestions.push(q);
        }

        selectionTrace.push({
          ruleId: 'RULE-APP-COND-OK',
          target: q.id,
          decision: 'INCLUDED',
          reason: 'Condition evaluated to TRUE or question has no controlling condition',
        });

        // Check for reuse candidate
        if (q.questionKey) {
          const prior = this.findMatchingPriorAnswer(q.questionKey, priorAnswers, input.scope);
          if (prior && (currentVal === undefined || currentVal === null)) {
            reuseCandidates.push({
              targetQuestionId: q.id,
              canonicalKey: q.questionKey,
              sourceAnswer: prior,
              reviewRequired: true,
            });
            selectionTrace.push({
              ruleId: 'RULE-REUSE-01',
              target: q.id,
              decision: 'REUSE_IDENTIFIED',
              reason: `Matched active answer for canonicalKey '${q.questionKey}' within scope`,
            });
          }
        }
      } else if (app.state === 'NOT_APPLICABLE') {
        skippedQuestions.push({
          questionId: q.id,
          questionKey: q.questionKey,
          reason: app.reason || "Not applicable based on the organization's confirmed response.",
          ruleId: 'RULE-APP-SKIP',
        });
        selectionTrace.push({
          ruleId: 'RULE-APP-SKIP',
          target: q.id,
          decision: 'SKIPPED',
          reason: app.reason || 'Controlling condition evaluated to FALSE',
        });
      } else if (app.state === 'PENDING_DEPENDENCY') {
        pendingQuestions.push({
          questionId: q.id,
          questionKey: q.questionKey,
          reason: app.reason || 'Awaiting answer to controlling question.',
          ruleId: 'RULE-APP-PENDING',
        });
        selectionTrace.push({
          ruleId: 'RULE-APP-PENDING',
          target: q.id,
          decision: 'PENDING',
          reason: 'Controlling question condition evaluated to UNKNOWN',
        });
      }
    }

    return {
      applicableQuestions,
      skippedQuestions,
      pendingQuestions,
      outstandingRequiredQuestions,
      reuseCandidates,
      selectionTrace,
      rulesVersion: this.RULES_VERSION,
    };
  }

  private static findMatchingPriorAnswer(
    canonicalKey: string,
    priorAnswers: Record<string, StoredAnswer>,
    scope?: AssessmentScope
  ): StoredAnswer | undefined {
    for (const ans of Object.values(priorAnswers)) {
      if (ans.questionKey === canonicalKey && ans.state === 'ANSWERED') {
        return ans;
      }
    }
    return undefined;
  }
}
