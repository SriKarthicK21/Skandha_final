// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTION DEFINITION PROVIDER PORT (ONB-3)
// Path: server/services/onboarding/questionnaire/QuestionDefinitionProvider.ts
//
// Port interface for decoupling question definitions from storage/sources.
// Implemented by PackQuestionProvider in ONB-3 and UCME-1E Adapter in ONB-4.
// ============================================================================

import type {
  QuestionDefinition,
  QuestionApplicabilityReport,
  QuestionnaireValidationResult,
} from './types.js';

export interface IQuestionDefinitionProvider {
  /**
   * Retrieves all questions defined for a given onboarding stage.
   */
  getQuestionsForStage(stage: number): Promise<QuestionDefinition[]>;

  /**
   * Retrieves a single question definition by ID.
   */
  getQuestion(id: string): Promise<QuestionDefinition | null>;

  /**
   * Server-authoritative applicability evaluation:
   * Evaluates conditions for all questions in a stage against the current responses.
   */
  evaluateStageApplicability(
    stage: number,
    responses: Record<string, any>
  ): Promise<QuestionApplicabilityReport[]>;

  /**
   * Validates responses for a stage against question definitions and applicability.
   * Rejects responses for non-applicable questions; enforces answers for required applicable ones.
   */
  validateStageResponses(
    stage: number,
    responses: Record<string, any>
  ): Promise<QuestionnaireValidationResult>;
}
