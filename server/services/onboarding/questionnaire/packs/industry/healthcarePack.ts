// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - HEALTHCARE (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/healthcarePack.ts
//
// Industry discovery questions for Healthcare & Life Sciences.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// Regimes to review: HIPAA, HITECH, FDA 21 CFR Part 11, EU MDR.
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const HEALTHCARE_PACK: QuestionPack = {
  packId: 'ind_healthcare',
  version: '1.0.0',
  title: 'Healthcare & Life Sciences Discovery Pack',
  description: 'Organizational discovery questions for healthtech, digital health, and life sciences entities.',
  industry: 'Healthcare & Life Sciences',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'hlth_data_nature',
      questionKey: 'data.health.nature',
      stage: 2,
      section: 'health_data',
      textKey: 'hlth_data_nature',
      plainLanguageWording: 'Does your organization collect, transmit, or process identifiable patient or clinical health data?',
      professionalWording: 'Does the application ecosystem store, transmit, or process Protected Health Information (PHI) or electronic medical records?',
      whyAmIBeingAsked: 'Identifies potential healthcare regulatory regimes to review (e.g., HIPAA Security Rule, EU MDR).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'YES_PHI', labelKey: 'yes_phi', labelPlain: 'Yes, identifiable patient records or clinical data', maturityLevel: 3 },
        { value: 'DE_IDENTIFIED_ONLY', labelKey: 'de_identified', labelPlain: 'Only fully anonymized or de-identified health datasets', maturityLevel: 3 },
        { value: 'NO_HEALTH_DATA', labelKey: 'no_health', labelPlain: 'No health or clinical data processed', maturityLevel: 1 },
      ],
      scoring: { weight: 2, practiceCategory: 'DATA_CLASSIFICATION' },
    },
    {
      id: 'hlth_business_associate_agreements',
      questionKey: 'legal.health.baa_executed',
      stage: 3,
      section: 'health_governance',
      textKey: 'hlth_business_associate_agreements',
      plainLanguageWording: 'Do you execute formal Business Associate Agreements (BAAs) or data protection agreements with healthcare clients and cloud vendors?',
      professionalWording: 'Are statutory Business Associate Agreements (BAAs) or health data processing addenda executed across all covered sub-processors?',
      whyAmIBeingAsked: 'Surfaces statutory vendor governance regimes to review under healthcare privacy statutes.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, standardized BAAs executed with all covered entities', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Partially executed, some vendor gaps exist', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No BAAs currently in place', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'hlth_data_nature',
        operator: 'EQUALS',
        value: 'YES_PHI',
      },
      scoring: { weight: 3, practiceCategory: 'GOVERNANCE', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'hlth_audit_logging_phi',
      questionKey: 'sec.health.phi_access_audit',
      stage: 3,
      section: 'health_security',
      textKey: 'hlth_audit_logging_phi',
      plainLanguageWording: 'Are all views, exports, and changes to patient health records logged in a tamper-resistant audit trail?',
      professionalWording: 'Is immutable user-level access and modification audit logging maintained for electronic Protected Health Information (ePHI)?',
      whyAmIBeingAsked: 'Verifies technical safeguard capabilities to assist compliance with clinical audit standards.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, full immutable audit logging enabled', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'System-level logs only, lacking user-level granularity', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No audit logging for record access', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'hlth_data_nature',
        operator: 'EQUALS',
        value: 'YES_PHI',
      },
      scoring: { weight: 3, practiceCategory: 'LOGGING', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
