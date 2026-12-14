// ============================================================================
// SKANDA TENANT ONBOARDING: FRAMEWORK QUESTION PACK - ISO/IEC 27701:2019 (ONB-7)
// Path: server/services/onboarding/questionnaire/packs/framework/iso27701Pack.ts
//
// Organizational context discovery for ISO/IEC 27701:2019 (PIMS) onboarding.
// Original context-gathering questions; clause references by ID only.
// Mappings marked CANDIDATE_MAPPING_UNVERIFIED.
// Shares canonical keys with ISO 27001 for reuse verification.
// Purpose: Organizational context discovery (NOT compliance assessment).
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const ISO27701_PACK: QuestionPack = {
  packId: 'fw_iso27701_2019',
  version: '1.0.0',
  title: 'ISO/IEC 27701:2019 (PIMS) Discovery Pack',
  description: 'Organizational context discovery for Privacy Information Management Systems extending ISO 27001.',
  framework: 'ISO/IEC 27701:2019',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3, 5],
  questions: [
    {
      id: 'iso27701_role_designation',
      questionKey: 'privacy.pims.role_designation',
      stage: 2,
      section: 'privacy_role',
      textKey: 'iso27701_role_designation',
      plainLanguageWording: 'Does your business act primarily as a Data Controller, Data Processor, or both?',
      professionalWording: 'What is the preliminary organizational privacy classification under PIMS taxonomy (PII Controller versus PII Processor)?',
      whyAmIBeingAsked: 'Selects the applicable PIMS control chapters (Clause 7 for Controllers vs Clause 8 for Processors).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'PII_CONTROLLER', labelKey: 'controller', labelPlain: 'PII Controller (Determines purposes and means of processing)' },
        { value: 'PII_PROCESSOR', labelKey: 'processor', labelPlain: 'PII Processor (Processes personal data on customer instruction)' },
        { value: 'BOTH', labelKey: 'both', labelPlain: 'Both (Controller for internal staff/leads, Processor for customer data)' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 27701:2019', clauseOrControl: 'Clause 5.2 / 5.4', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 2, practiceCategory: 'PIMS_GOVERNANCE' },
    },
    {
      id: 'iso27701_shared_policy_approved',
      // Reuses canonical key from ISO 27001!
      questionKey: 'sec.gov.policy_approved',
      stage: 3,
      section: 'leadership',
      textKey: 'iso27701_shared_policy_approved',
      plainLanguageWording: 'Does your company have an information security and privacy policy approved by executive management?',
      professionalWording: 'Has an overarching Information Security and Privacy Policy been formally approved by top management and communicated to personnel?',
      whyAmIBeingAsked: 'Reuses confirmed security policy status from ISO 27001 context discovery.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, formal policy approved and reviewed within the past 12 months', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Draft policy exists or approved more than 12 months ago', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No formalized information security policy currently exists', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 27701:2019', clauseOrControl: 'Clause 5.2.2', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'LEADERSHIP', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'iso27701_subject_rights',
      questionKey: 'privacy.rights.dsar_process',
      stage: 5,
      section: 'privacy_operations',
      textKey: 'iso27701_subject_rights',
      plainLanguageWording: 'Do you have a defined mechanism to respond to customer requests to view, correct, or delete their personal data?',
      professionalWording: 'Is a documented Data Subject Rights (DSR/DSAR) intake, fulfillment, and logging procedure operational?',
      whyAmIBeingAsked: 'Verifies operational mechanisms for privacy rights (Clause 7.3.2 / 8.2.2).',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, dedicated privacy portal or monitored inbox with SLA tracking', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Handled informally on an ad-hoc basis', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No formal mechanism to fulfill subject rights requests', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 27701:2019', clauseOrControl: 'Clause 7.3.2', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'PRIVACY_OPERATIONS', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
