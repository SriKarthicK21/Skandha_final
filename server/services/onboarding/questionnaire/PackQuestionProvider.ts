// ============================================================================
// SKANDA TENANT ONBOARDING: PACK QUESTION PROVIDER ADAPTER (ONB-3)
// Path: server/services/onboarding/questionnaire/PackQuestionProvider.ts
//
// Implements IQuestionDefinitionProvider against versioned in-memory question packs.
// Performs condition graph verification on initialization and provides server-
// authoritative applicability and validation.
// ============================================================================

import type { IQuestionDefinitionProvider } from './QuestionDefinitionProvider.js';
import type {
  QuestionDefinition,
  QuestionPack,
  QuestionApplicabilityReport,
  QuestionnaireValidationResult,
} from './types.js';
import { ConditionEvaluator } from './ConditionEvaluator.js';
import { INTERIM_QUESTION_PACK } from './interimQuestionPack.js';

export class PackQuestionProvider implements IQuestionDefinitionProvider {
  private pack: QuestionPack;
  private questionsByStage: Map<number, QuestionDefinition[]> = new Map();
  private questionsById: Map<string, QuestionDefinition> = new Map();

  constructor(pack: QuestionPack = INTERIM_QUESTION_PACK) {
    this.pack = pack;
    // Validate condition graph on initialization (proves no cycles, no bad refs)
    ConditionEvaluator.validateGraph(pack.questions);

    for (const q of pack.questions) {
      this.questionsById.set(q.id, q);
      if (!this.questionsByStage.has(q.stage)) {
        this.questionsByStage.set(q.stage, []);
      }
      this.questionsByStage.get(q.stage)!.push(q);
    }
  }

  public async getQuestionsForStage(stage: number): Promise<QuestionDefinition[]> {
    return this.questionsByStage.get(stage) || [];
  }

  public async getQuestion(id: string): Promise<QuestionDefinition | null> {
    return this.questionsById.get(id) || null;
  }

  public async evaluateStageApplicability(
    stage: number,
    responses: Record<string, any>
  ): Promise<QuestionApplicabilityReport[]> {
    const questions = await this.getQuestionsForStage(stage);
    const reports: QuestionApplicabilityReport[] = [];

    for (const q of questions) {
      const isApplicable = ConditionEvaluator.evaluate(q.condition, responses);
      reports.push({
        questionId: q.id,
        isApplicable,
        reason: isApplicable ? undefined : 'Condition evaluated to false based on prior answers',
      });
    }

    return reports;
  }

  public async validateStageResponses(
    stage: number,
    responses: Record<string, any>
  ): Promise<QuestionnaireValidationResult> {
    const questions = await this.getQuestionsForStage(stage);
    const errors: Array<{ questionId: string; message: string }> = [];

    for (const q of questions) {
      const isApplicable = ConditionEvaluator.evaluate(q.condition, responses);
      const val = responses[q.id];

      // Rejection of answers for non-applicable questions
      if (!isApplicable && val !== undefined && val !== null && val !== '') {
        errors.push({
          questionId: q.id,
          message: `Question '${q.id}' is not applicable under current conditions but received an answer.`,
        });
        continue;
      }

      // Enforcement of answers for required applicable questions
      if (isApplicable && q.required) {
        if (val === undefined || val === null || val === '') {
          errors.push({
            questionId: q.id,
            message: `Question '${q.id}' is required and must be answered.`,
          });
          continue;
        }

        // Validate multi-choice array
        if (q.answerType === 'MULTI_CHOICE') {
          if (!Array.isArray(val) || val.length === 0) {
            errors.push({
              questionId: q.id,
              message: `Question '${q.id}' requires at least one selection.`,
            });
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
