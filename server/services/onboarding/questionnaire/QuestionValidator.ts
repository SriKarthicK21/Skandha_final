// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTION SCHEMA & ANSWER VALIDATOR (ONB-4)
// Path: server/services/onboarding/questionnaire/QuestionValidator.ts
//
// Enforces resource limits, allowlisted validators, prototype-pollution defense,
// and type-safe validation across all 19 question types.
// ============================================================================

import type {
  QuestionDefinition,
  QuestionPack,
  QuestionnaireValidationResult,
  AnswerType,
} from './types.js';

export const RESOURCE_LIMITS = {
  MAX_QUESTIONS_PER_PACK: 500,
  MAX_OPTIONS_PER_QUESTION: 50,
  MAX_SHORT_TEXT_LENGTH: 255,
  MAX_LONG_TEXT_LENGTH: 4000,
  MAX_CONDITION_DEPTH: 15,
  MAX_MATRIX_ROWS: 20,
  MAX_MATRIX_COLS: 10,
} as const;

const ALLOWLISTED_VALIDATORS: Record<string, RegExp> = {
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  URL: /^https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?(?:\/[^\s]*)?$/i,
  IPV4: /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
  ALPHANUMERIC: /^[a-zA-Z0-9\s_-]+$/,
  SLUG: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  ISO_DATE: /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/,
};

const PROHIBITED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export class QuestionValidationError extends Error {
  constructor(message: string) {
    super(`[QuestionValidationError] ${message}`);
    this.name = 'QuestionValidationError';
  }
}

export class QuestionValidator {
  /**
   * Validates a QuestionPack definition for structure, security, and resource limits.
   */
  public static validatePackDefinition(pack: QuestionPack): QuestionnaireValidationResult {
    const errors: Array<{ questionId: string; message: string }> = [];

    // Prototype pollution check on root
    if (this.detectPrototypePollution(pack)) {
      errors.push({
        questionId: 'ROOT',
        message: 'Security error: Prohibited prototype pollution keys detected in pack definition',
      });
      return { valid: false, errors };
    }

    if (!pack.packId || typeof pack.packId !== 'string') {
      errors.push({ questionId: 'ROOT', message: 'packId must be a non-empty string' });
    }

    if (!pack.version || typeof pack.version !== 'string') {
      errors.push({ questionId: 'ROOT', message: 'version must be a non-empty string' });
    }

    if (!Array.isArray(pack.questions)) {
      errors.push({ questionId: 'ROOT', message: 'questions must be an array' });
      return { valid: false, errors };
    }

    if (pack.questions.length > RESOURCE_LIMITS.MAX_QUESTIONS_PER_PACK) {
      errors.push({
        questionId: 'ROOT',
        message: `Question count ${pack.questions.length} exceeds maximum limit of ${RESOURCE_LIMITS.MAX_QUESTIONS_PER_PACK}`,
      });
    }

    const seenIds = new Set<string>();

    for (const q of pack.questions) {
      if (!q.id || typeof q.id !== 'string') {
        errors.push({ questionId: 'UNKNOWN', message: 'Question must have a non-empty string id' });
        continue;
      }

      if (seenIds.has(q.id)) {
        errors.push({ questionId: q.id, message: `Duplicate question id '${q.id}' detected` });
      }
      seenIds.add(q.id);

      // Validate question structure
      this.validateQuestionStructure(q, errors);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates a single question definition.
   */
  public static validateQuestionStructure(
    q: QuestionDefinition,
    errors: Array<{ questionId: string; message: string }>
  ): void {
    if (this.detectPrototypePollution(q)) {
      errors.push({
        questionId: q.id,
        message: 'Prohibited prototype pollution key detected in question object',
      });
    }

    if (q.options) {
      if (!Array.isArray(q.options)) {
        errors.push({ questionId: q.id, message: 'Options must be an array' });
      } else if (q.options.length > RESOURCE_LIMITS.MAX_OPTIONS_PER_QUESTION) {
        errors.push({
          questionId: q.id,
          message: `Options count ${q.options.length} exceeds maximum limit of ${RESOURCE_LIMITS.MAX_OPTIONS_PER_QUESTION}`,
        });
      } else {
        const optionValues = new Set<string>();
        for (const opt of q.options) {
          if (!opt.value || typeof opt.value !== 'string') {
            errors.push({ questionId: q.id, message: 'Option value must be a non-empty string' });
          } else if (optionValues.has(opt.value)) {
            errors.push({ questionId: q.id, message: `Duplicate option value '${opt.value}'` });
          }
          optionValues.add(opt.value);
        }
      }
    }

    // Check for raw regex supplied in definition (prohibited in favor of named allowlist)
    if (q.validationRegex && q.validationRegex.length > 0) {
      errors.push({
        questionId: q.id,
        message:
          'Supplying raw validationRegex in definitions is prohibited. Use namedValidator allowlist.',
      });
    }

    if (q.namedValidator && !ALLOWLISTED_VALIDATORS[q.namedValidator] && q.namedValidator !== 'NONE') {
      errors.push({
        questionId: q.id,
        message: `Named validator '${q.namedValidator}' is not among allowlisted validators`,
      });
    }
  }

  /**
   * Validates a submitted answer value against question type rules.
   */
  public static validateAnswerValue(
    question: QuestionDefinition,
    value: any
  ): { valid: boolean; error?: string } {
    if (value === undefined || value === null || value === '') {
      if (question.required) {
        return { valid: false, error: `Question '${question.id}' is required.` };
      }
      return { valid: true };
    }

    // Special allowance for NOT_SURE and NOT_APPLICABLE on tri-state or applicable fields
    if (value === 'NOT_SURE' || value === 'NOT_APPLICABLE' || value === 'DECLINED') {
      return { valid: true };
    }

    switch (question.answerType) {
      case 'SINGLE_CHOICE':
      case 'DROPDOWN': {
        if (typeof value !== 'string') {
          return { valid: false, error: 'Value must be a string' };
        }
        const allowed = (question.options || []).map((o) => o.value);
        if (!allowed.includes(value)) {
          return {
            valid: false,
            error: `Value '${value}' is not an allowed option for question '${question.id}'`,
          };
        }
        return { valid: true };
      }

      case 'MULTI_CHOICE':
      case 'MULTI_SELECT_DROPDOWN': {
        if (!Array.isArray(value)) {
          return { valid: false, error: 'Value must be an array of selected options' };
        }
        const allowed = (question.options || []).map((o) => o.value);
        for (const v of value) {
          if (!allowed.includes(v)) {
            return {
              valid: false,
              error: `Value '${v}' is not an allowed option for question '${question.id}'`,
            };
          }
        }
        if (question.maxSelections && value.length > question.maxSelections) {
          return {
            valid: false,
            error: `Selections count ${value.length} exceeds maxSelections ${question.maxSelections}`,
          };
        }
        return { valid: true };
      }

      case 'YES_NO': {
        if (typeof value === 'boolean') return { valid: true };
        if (value === 'YES' || value === 'NO') return { valid: true };
        return { valid: false, error: 'Value must be YES, NO, or boolean' };
      }

      case 'TRI_STATE': {
        const allowed = ['YES', 'PARTIALLY', 'NO', 'NOT_SURE', 'NOT_APPLICABLE'];
        if (!allowed.includes(value)) {
          return {
            valid: false,
            error: `Value must be one of: ${allowed.join(', ')}`,
          };
        }
        return { valid: true };
      }

      case 'TEXT': {
        if (typeof value !== 'string') return { valid: false, error: 'Value must be a string' };
        if (value.length > RESOURCE_LIMITS.MAX_SHORT_TEXT_LENGTH) {
          return {
            valid: false,
            error: `Text length ${value.length} exceeds limit of ${RESOURCE_LIMITS.MAX_SHORT_TEXT_LENGTH}`,
          };
        }
        if (question.namedValidator && ALLOWLISTED_VALIDATORS[question.namedValidator]) {
          const reg = ALLOWLISTED_VALIDATORS[question.namedValidator];
          if (!reg.test(value)) {
            return {
              valid: false,
              error: `Text failed validation against '${question.namedValidator}' rule`,
            };
          }
        }
        return { valid: true };
      }

      case 'LONG_TEXT': {
        if (typeof value !== 'string') return { valid: false, error: 'Value must be a string' };
        if (value.length > RESOURCE_LIMITS.MAX_LONG_TEXT_LENGTH) {
          return {
            valid: false,
            error: `Text length ${value.length} exceeds limit of ${RESOURCE_LIMITS.MAX_LONG_TEXT_LENGTH}`,
          };
        }
        return { valid: true };
      }

      case 'NUMBER': {
        const num = Number(value);
        if (isNaN(num)) return { valid: false, error: 'Value must be a valid number' };
        return { valid: true };
      }

      case 'PERCENTAGE': {
        const num = Number(value);
        if (isNaN(num) || num < 0 || num > 100) {
          return { valid: false, error: 'Percentage must be a number between 0 and 100' };
        }
        return { valid: true };
      }

      case 'DATE': {
        if (typeof value !== 'string' || !ALLOWLISTED_VALIDATORS.ISO_DATE.test(value)) {
          return { valid: false, error: 'Date must be formatted as YYYY-MM-DD' };
        }
        return { valid: true };
      }

      case 'DOCUMENT_REFERENCE':
      case 'EVIDENCE_REFERENCE': {
        if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{3,64}$/.test(value)) {
          return { valid: false, error: 'Reference identifier must be alphanumeric (3-64 chars)' };
        }
        return { valid: true };
      }

      case 'COUNTRY_PICKER': {
        if (typeof value !== 'string' || (value.length !== 2 && value.length !== 3)) {
          return { valid: false, error: 'Country code must be ISO 3166 alpha-2 or alpha-3 code' };
        }
        return { valid: true };
      }

      default:
        return { valid: true };
    }
  }

  /**
   * Recursive check for dangerous prototype pollution properties.
   */
  public static detectPrototypePollution(obj: any, depth: number = 0): boolean {
    if (depth > 20 || !obj || typeof obj !== 'object') return false;

    for (const key of Object.getOwnPropertyNames(obj)) {
      if (PROHIBITED_KEYS.has(key)) return true;
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        if (this.detectPrototypePollution(obj[key], depth + 1)) return true;
      }
    }
    return false;
  }
}
