/**
 * SKANDA UCME: Deterministic Import Validation Engine
 * Stage UCME-1D-1
 *
 * Implements versioned deterministic validation rules for all 5 governed entity types:
 * - Framework Requirements
 * - Unified Controls (SK-{CAT}-{001})
 * - Business Activities & Business Mode 6 Questions
 * - Activity-Control Associations (DAG acyclic check)
 * - Control Mappings (6 canonical relationships; reject derived/applicability types)
 * - Content Lint (flagging banned words: 'compliant', 'certified', 'guarantees')
 */

import { VALID_BUSINESS_ACTIVITY_CATEGORIES } from '../businessActivityRepository';
import type { ValidationResult, ImportTargetEntity } from './types';

export const VALIDATOR_ENGINE_VERSION = '1.0.0';

export const CANONICAL_MAPPING_RELATIONSHIPS = [
  'EQUIVALENT',
  'DIRECT_ALIGNMENT',
  'PARTIAL_ALIGNMENT',
  'RELATED',
  'DEPENDENT',
  'NOT_EQUIVALENT'
] as const;

export const BANNED_CONTENT_PHRASES = [
  'guarantees compliance',
  'ensures compliance',
  '100% compliant',
  'fully compliant',
  'certified compliant',
  'audit-proof'
];

/**
 * Validates a single import record based on its target entity type.
 */
export function validateImportRecord(
  entityType: ImportTargetEntity,
  record: Record<string, any>,
  recordIndex: number,
  jobId: string,
  batchRevision: number,
  registeredCatalogueRefChecker?: (reqCode: string) => boolean
): ValidationResult[] {
  const results: ValidationResult[] = [];

  function addError(ruleId: string, field: string, message: string, isBlocking = true) {
    results.push({
      id: `val-${jobId}-${batchRevision}-${recordIndex}-${ruleId}`,
      jobId,
      batchRevision,
      recordIndex,
      ruleId,
      ruleVersion: VALIDATOR_ENGINE_VERSION,
      severity: isBlocking ? 'BLOCKING' : 'WARNING',
      field,
      message,
      isBlocking
    });
  }

  // 1. Content Lint: Jargon & banned absolute claims check
  for (const [key, val] of Object.entries(record)) {
    if (typeof val === 'string') {
      const lower = val.toLowerCase();
      for (const phrase of BANNED_CONTENT_PHRASES) {
        if (lower.includes(phrase)) {
          addError(
            'LINT_BANNED_PHRASE',
            key,
            `Text contains prohibited absolute claim: '${phrase}'. GRC statements must express intent, baseline, or guidance.`,
            false // Non-blocking warning for content linting
          );
        }
      }
    }
  }

  // 2. Entity-Specific Rules
  switch (entityType) {
    case 'BUSINESS_ACTIVITIES': {
      if (!record.activityCode && !record.activity_code) {
        addError('BA_MISSING_CODE', 'activityCode', 'Activity code is required (e.g. ACT-IAM-001).');
      }

      const cat = record.primaryCategory || record.primary_category;
      if (!cat) {
        addError('BA_MISSING_CAT', 'primaryCategory', 'Primary category is required.');
      } else if (!VALID_BUSINESS_ACTIVITY_CATEGORIES.includes(cat)) {
        addError(
          'BA_INVALID_CAT',
          'primaryCategory',
          `Primary category '${cat}' is not among the 20 approved operational categories.`
        );
      }

      const name = record.name || record.title;
      if (!name || typeof name !== 'string' || name.trim().length < 3) {
        addError('BA_INVALID_NAME', 'name', 'Activity name must be at least 3 characters.');
      }

      const desc = record.businessDescription || record.business_description;
      if (!desc || typeof desc !== 'string' || desc.trim().length < 10) {
        addError('BA_INVALID_DESC', 'businessDescription', 'Business description must be at least 10 characters.');
      }

      // Check for DAG cycles if prerequisites are specified
      const prereqs = record.prerequisites;
      if (Array.isArray(prereqs) && (record.activityCode || record.id)) {
        const selfCode = record.activityCode || record.id;
        if (prereqs.includes(selfCode)) {
          addError('BA_SELF_DEPENDENCY', 'prerequisites', 'Activity cannot declare itself as a prerequisite.');
        }
      }
      break;
    }

    case 'UNIFIED_CONTROLS': {
      const ccoCode = record.ccoCode || record.cco_code || record.control_id;
      if (!ccoCode || typeof ccoCode !== 'string') {
        addError('UC_MISSING_CODE', 'ccoCode', 'Structured control code is required (e.g. SK-IAM-001).');
      } else {
        const idPattern = /^SK-[A-Z]{3,4}-\d{3,4}$/;
        if (!idPattern.test(ccoCode)) {
          addError('UC_INVALID_CODE_FORMAT', 'ccoCode', `Control code '${ccoCode}' does not match pattern SK-{CAT}-{001}.`);
        }
      }

      const title = record.title;
      if (!title || typeof title !== 'string' || title.trim().length < 5) {
        addError('UC_INVALID_TITLE', 'title', 'Control title must be at least 5 characters.');
      }

      const objective = record.objective;
      if (!objective || typeof objective !== 'string' || objective.trim().length < 10) {
        addError('UC_INVALID_OBJ', 'objective', 'Control objective must be at least 10 characters.');
      }

      const category = record.category;
      if (!category) {
        addError('UC_MISSING_CAT', 'category', 'Control category is required.');
      }
      break;
    }

    case 'ACTIVITY_ASSOCIATIONS': {
      const actId = record.activityId || record.activity_id || record.activityCode;
      if (!actId) {
        addError('ACA_MISSING_ACT', 'activityId', 'Activity reference is required.');
      }

      const ctlId = record.controlId || record.control_id || record.ccoCode;
      if (!ctlId) {
        addError('ACA_MISSING_CTL', 'controlId', 'Control reference is required.');
      }

      const assocType = record.associationType || record.association_type || 'PRIMARY';
      if (assocType !== 'PRIMARY' && assocType !== 'SUPPORTING') {
        addError('ACA_INVALID_TYPE', 'associationType', `Association type must be 'PRIMARY' or 'SUPPORTING', received '${assocType}'.`);
      }
      break;
    }

    case 'FRAMEWORK_MAPPINGS': {
      const sourceReq = record.sourceRequirementId || record.source_requirement_id;
      if (!sourceReq) {
        addError('MAP_MISSING_SOURCE_REQ', 'sourceRequirementId', 'Source requirement reference is required.');
      } else if (registeredCatalogueRefChecker && !registeredCatalogueRefChecker(sourceReq)) {
        addError(
          'MAP_UNREGISTERED_REQ',
          'sourceRequirementId',
          `Requirement reference '${sourceReq}' does not exist in the verified, version-pinned database catalogue.`
        );
      }

      const rel = record.relationship;
      if (!rel) {
        addError('MAP_MISSING_REL', 'relationship', 'Mapping relationship is required.');
      } else {
        // Enforce rejection of derived or applicability values
        if (rel === 'REQUIRES_SEPARATE_IMPLEMENTATION') {
          addError(
            'MAP_DISALLOWED_DERIVED_REL',
            'relationship',
            'REQUIRES_SEPARATE_IMPLEMENTATION is a derived outcome and cannot be stored as a direct relationship type.'
          );
        } else if (rel === 'NOT_APPLICABLE') {
          addError(
            'MAP_DISALLOWED_APPLICABILITY_REL',
            'relationship',
            'NOT_APPLICABLE is an independent applicability determination and cannot be stored as a mapping relationship.'
          );
        } else if (!CANONICAL_MAPPING_RELATIONSHIPS.includes(rel)) {
          addError(
            'MAP_INVALID_REL',
            'relationship',
            `Invalid relationship '${rel}'. Must be one of: ${CANONICAL_MAPPING_RELATIONSHIPS.join(', ')}.`
          );
        }
      }

      if (rel === 'PARTIAL_ALIGNMENT' && !record.residualGap && !record.residual_gap) {
        addError('MAP_MISSING_RESIDUAL_GAP', 'residualGap', 'PARTIAL_ALIGNMENT relationship requires a documented residual gap.');
      }

      const rationale = record.rationale;
      if (!rationale || typeof rationale !== 'string' || rationale.trim().length < 5) {
        addError('MAP_INVALID_RATIONALE', 'rationale', 'Mapping rationale must be at least 5 characters.');
      }
      break;
    }

    case 'FRAMEWORK_REQUIREMENTS': {
      const reqCode = record.requirementCode || record.requirement_code;
      if (!reqCode) {
        addError('REQ_MISSING_CODE', 'requirementCode', 'Requirement code is required (e.g. A.5.1).');
      }

      const fId = record.frameworkId || record.framework_id;
      if (!fId) {
        addError('REQ_MISSING_FW', 'frameworkId', 'Framework identifier is required (e.g. iso-27001).');
      }

      const licence = record.licenceClass || record.licence_class || 'PUBLIC_DOMAIN';
      if (licence === 'IDENTIFIERS_ONLY' && (record.officialText || record.official_text)) {
        addError(
          'REQ_LICENCE_VIOLATION',
          'officialText',
          'Standard under IDENTIFIERS_ONLY licence cannot store full official clause text.'
        );
      }
      break;
    }
  }

  return results;
}
