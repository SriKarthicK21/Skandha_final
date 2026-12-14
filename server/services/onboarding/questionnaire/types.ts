// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTIONNAIRE DEFINITION TYPES (ONB-3 / ONB-4)
// Path: server/services/onboarding/questionnaire/types.ts
//
// Types for declarative, versioned, schema-validated onboarding questionnaires.
// Three-valued logic (Kleene), branch retention, canonical keys, and scoring.
// ============================================================================

export type AnswerType =
  | 'SINGLE_CHOICE'
  | 'MULTI_CHOICE'
  | 'TEXT'
  | 'LONG_TEXT'
  | 'COUNTRY_PICKER'
  | 'TRI_STATE' // yes, partially, no, not_sure, not_applicable
  | 'YES_NO'
  | 'NUMBER'
  | 'PERCENTAGE'
  | 'DATE'
  | 'DROPDOWN'
  | 'MULTI_SELECT_DROPDOWN'
  | 'CONDITIONAL'
  | 'MATRIX'
  | 'MATURITY'
  | 'RISK'
  | 'DOCUMENT_REFERENCE'
  | 'EVIDENCE_REFERENCE'
  | 'DEPARTMENT'
  | 'FRAMEWORK'
  | 'ASSET_CLASSIFICATION'
  | 'MULTI_STEP';

export type TriStateAnswer = 'YES' | 'PARTIALLY' | 'NO' | 'NOT_SURE' | 'NOT_APPLICABLE';

export type AnswerState =
  | 'UNANSWERED'
  | 'ANSWERED'
  | 'NOT_SURE'
  | 'DECLINED'
  | 'INACTIVE';

export type ApplicabilityState =
  | 'APPLICABLE'
  | 'NOT_APPLICABLE'
  | 'PENDING_DEPENDENCY'
  | 'OUTSTANDING';

export type AnswerProvenance =
  | 'CUSTOMER_DECLARED'
  | 'CUSTOMER_CONFIRMED'
  | 'SYSTEM_DERIVED'
  | 'REUSED_FROM_PRIOR_ANSWER'
  | 'UNKNOWN';

export type TriLogicValue = 'TRUE' | 'FALSE' | 'UNKNOWN';

export type OnUnknownAction = 'PENDING_DEPENDENCY' | 'SHOW';

export interface QuestionOption {
  value: string;
  labelKey: string;
  descriptionKey?: string;
  labelPlain?: string;
  labelProfessional?: string;
  maturityLevel?: number; // 0 to 5
}

export type ConditionOperator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'IN'
  | 'NOT_IN'
  | 'CONTAINS'
  | 'IS_NOT_EMPTY'
  | 'EXISTS'
  | 'GREATER_THAN'
  | 'LESS_THAN';

export interface SimpleCondition {
  questionId: string;
  operator: ConditionOperator;
  value?: string | string[] | boolean | number;
  onUnknown?: OnUnknownAction;
}

export interface UnaryCondition {
  operator: 'NOT';
  condition: QuestionCondition;
  onUnknown?: OnUnknownAction;
}

export interface CompoundCondition {
  operator: 'AND' | 'OR';
  conditions: QuestionCondition[];
  onUnknown?: OnUnknownAction;
}

export type QuestionCondition = SimpleCondition | UnaryCondition | CompoundCondition;

export interface FrameworkMapping {
  framework: string;
  clauseOrControl: string;
  verificationStatus: 'VERIFIED' | 'CANDIDATE_MAPPING_UNVERIFIED';
}

export interface QuestionScoringConfig {
  weight?: number;
  practiceCategory?: string;
  maturityMapping?: Record<string, number>;
}

export interface QuestionDefinition {
  id: string;
  stage: number;
  section: string;
  textKey: string;
  helpKey?: string;
  answerType: AnswerType;
  options?: QuestionOption[];
  required: boolean;
  condition?: QuestionCondition;
  maxSelections?: number;
  placeholderKey?: string;
  validationRegex?: string;
  namedValidator?: 'EMAIL' | 'URL' | 'IPV4' | 'ALPHANUMERIC' | 'SLUG' | 'ISO_DATE' | 'NONE';

  // ONB-4 Extensions
  questionKey?: string; // Stable canonical key across packs (e.g. 'sec.auth.mfa_enforced')
  plainLanguageWording?: string; // Beginner wording
  professionalWording?: string; // Professional wording
  helpTextPlain?: string;
  helpTextProfessional?: string;
  whyAmIBeingAsked?: string; // Contextual explanation
  reviewAfterDays?: number; // Staleness threshold for reuse
  frameworkMappings?: FrameworkMapping[];
  scoring?: QuestionScoringConfig;
  category?: string;
  version?: string;
}

export interface QuestionPack {
  packId: string;
  version: string;
  status: 'PROVISIONAL' | 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'DEPRECATED' | 'ARCHIVED';
  reviewStatus?: 'UNREVIEWED' | 'UNDER_REVIEW' | 'REVIEWED';
  authorType?: 'AI_AUTHORED' | 'HUMAN_AUTHORED';
  stages: number[];
  industry?: string;
  framework?: string;
  title?: string;
  description?: string;
  questions: QuestionDefinition[];
  contentHash?: string;
  publishedAt?: string;
  publishedBy?: string;
  approvedBy?: string;
}

export interface QuestionApplicabilityReport {
  questionId: string;
  isApplicable: boolean;
  triStateResult?: TriLogicValue;
  applicabilityState?: ApplicabilityState;
  reason?: string;
}

export interface QuestionnaireValidationResult {
  valid: boolean;
  errors: Array<{
    questionId: string;
    message: string;
  }>;
}

export interface StoredAnswer {
  questionId: string;
  questionKey?: string;
  value: any;
  state: AnswerState;
  provenance: AnswerProvenance;
  provenanceSource?: string;
  updatedAt: string;
  inactivatedAt?: string;
  inactivatedReason?: string;
}
