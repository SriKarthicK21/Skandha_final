// ============================================================================
// SKANDA TENANT ONBOARDING: FRAMEWORK QUESTION PACK - DPDP ACT 2023 (ONB-7)
// Path: server/services/onboarding/questionnaire/packs/framework/dpdpPack.ts
//
// Organizational context discovery for India DPDP Act 2023.
// Original context-gathering questions; section references by ID only.
// Mappings marked CANDIDATE_MAPPING_UNVERIFIED.
// Purpose: Organizational context discovery (NOT compliance assessment).
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const DPDP_PACK: QuestionPack = {
  packId: 'fw_dpdp_act_2023',
  version: '1.0.0',
  title: 'India DPDP Act 2023 Discovery Pack',
  description: 'Organizational context discovery for the Digital Personal Data Protection Act, 2023 (India).',
  framework: 'DPDP Act 2023',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3, 5],
  questions: [
    {
      id: 'dpdp_fiduciary_classification',
      questionKey: 'dpdp.classification.sdf_status',
      stage: 2,
      section: 'dpdp_scope',
      textKey: 'dpdp_fiduciary_classification',
      plainLanguageWording: 'Does your company process large volumes of digital personal data in India or expect to be designated a Significant Data Fiduciary?',
      professionalWording: 'Does the organization evaluate its status against statutory criteria for Significant Data Fiduciary (SDF) designation under Section 10?',
      whyAmIBeingAsked: 'Significant Data Fiduciaries must appoint an India-resident DPO, conduct periodic DPIAs, and engage independent data auditors.',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'POTENTIAL_SDF', labelKey: 'sdf', labelPlain: 'Potential SDF (High volume, sensitive processing, or systemic risk in India)' },
        { value: 'STANDARD_FIDUCIARY', labelKey: 'fiduciary', labelPlain: 'Standard Data Fiduciary (General commercial entity processing Indian personal data)' },
        { value: 'DATA_PROCESSOR', labelKey: 'processor', labelPlain: 'Data Processor (Processes digital personal data exclusively on behalf of a Fiduciary)' },
      ],
      frameworkMappings: [
        { framework: 'DPDP Act 2023', clauseOrControl: 'Section 10', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 2, practiceCategory: 'DPDP_GOVERNANCE' },
    },
    {
      id: 'dpdp_consent_notice_multilingual',
      questionKey: 'dpdp.consent.itemized_notice',
      stage: 3,
      section: 'consent_architecture',
      textKey: 'dpdp_consent_notice_multilingual',
      plainLanguageWording: 'Do your consent notices provide an itemized list of data collected and offer options in English and Indian languages (8th Schedule)?',
      professionalWording: 'Are consent requests preceded by an itemized, clear notice with language options compliant with Section 5(3)?',
      whyAmIBeingAsked: 'Verifies notice architecture under Section 5 requirements.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, clear itemized notice with multilingual support deployed', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Itemized notice in English only, lacking scheduled language options', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Generic terms-of-service bundled consent without itemized notice', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'DPDP Act 2023', clauseOrControl: 'Section 5 / Section 6', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'CONSENT_ARCHITECTURE', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'dpdp_grievance_redressal',
      questionKey: 'dpdp.grievance.mechanism_operational',
      stage: 5,
      section: 'grievance',
      textKey: 'dpdp_grievance_redressal',
      plainLanguageWording: 'Do you provide an easily accessible contact for individuals to file privacy grievances and receive timely responses?',
      professionalWording: 'Is an effective, publicly accessible grievance redressal mechanism established under Section 8(10)?',
      whyAmIBeingAsked: 'Verifies statutory individual grievance resolution obligations.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, dedicated Grievance Officer published with formal SLA tracking', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'General support inbox without dedicated privacy officer designation', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No published grievance contact or procedure', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'DPDP Act 2023', clauseOrControl: 'Section 8(10)', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'GRIEVANCE_REDRESSAL', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
