// ============================================================================
// SKANDA TENANT ONBOARDING: FRAMEWORK QUESTION PACK - GDPR (ONB-7)
// Path: server/services/onboarding/questionnaire/packs/framework/gdprPack.ts
//
// Organizational context discovery for Regulation (EU) 2016/679 (GDPR).
// Original context-gathering questions; article references by ID only.
// Mappings marked CANDIDATE_MAPPING_UNVERIFIED.
// Purpose: Organizational context discovery (NOT compliance assessment).
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const GDPR_PACK: QuestionPack = {
  packId: 'fw_gdpr_2016_679',
  version: '1.0.0',
  title: 'EU GDPR Discovery Pack',
  description: 'Organizational context discovery for Regulation (EU) 2016/679 data protection principles and governance.',
  framework: 'GDPR (2016/679)',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3, 5],
  questions: [
    {
      id: 'gdpr_eu_establishment',
      questionKey: 'privacy.gdpr.territorial_scope',
      stage: 2,
      section: 'gdpr_scope',
      textKey: 'gdpr_eu_establishment',
      plainLanguageWording: 'Does your company have an office in the EU, or do you offer goods/services to individuals in the EU?',
      professionalWording: 'What territorial scope applies under GDPR Article 3 (EU establishment or extraterritorial targeting/monitoring of EU data subjects)?',
      whyAmIBeingAsked: 'Establishes territorial applicability under GDPR Article 3.',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'EU_ESTABLISHMENT', labelKey: 'eu_est', labelPlain: 'Yes, formal corporate entity / office in the European Economic Area (EEA)' },
        { value: 'EXTRATERRITORIAL_OFFERING', labelKey: 'extra', labelPlain: 'No EU office, but actively offer goods/services or monitor EU residents' },
        { value: 'NO_EU_INTERACTION', labelKey: 'no_eu', labelPlain: 'Zero activities, customers, or users in the European Union' },
      ],
      frameworkMappings: [
        { framework: 'GDPR (2016/679)', clauseOrControl: 'Article 3', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 2, practiceCategory: 'GDPR_GOVERNANCE' },
    },
    {
      id: 'gdpr_article_30_ropa',
      questionKey: 'privacy.gdpr.article_30_ropa',
      stage: 3,
      section: 'accountability',
      textKey: 'gdpr_article_30_ropa',
      plainLanguageWording: 'Do you maintain a written Record of Processing Activities (RoPA) documenting all personal data you hold?',
      professionalWording: 'Is a comprehensive Record of Processing Activities (RoPA) formally maintained under Article 30 requirements?',
      whyAmIBeingAsked: 'Verifies foundational accountability records under GDPR Article 30.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, structured RoPA document detailing legal basis, categories, and retention', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'High-level data inventory without full Article 30 fields', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No RoPA currently maintained', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'GDPR (2016/679)', clauseOrControl: 'Article 30', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'ACCOUNTABILITY', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'gdpr_cross_border_transfers',
      questionKey: 'privacy.gdpr.international_transfers',
      stage: 5,
      section: 'transfers',
      textKey: 'gdpr_cross_border_transfers',
      plainLanguageWording: 'Do you transfer European personal data to servers or vendors located outside the European Economic Area?',
      professionalWording: 'What transfer mechanism safeguards international personal data transfers outside the EEA under Chapter V (e.g. SCCs, Adequacy)?',
      whyAmIBeingAsked: 'Evaluates Chapter V cross-border transfer compliance safeguards.',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'STANDARD_CONTRACTUAL_CLAUSES', labelKey: 'scc', labelPlain: 'EU Standard Contractual Clauses (SCCs) executed with vendors' },
        { value: 'ADEQUACY_DECISION', labelKey: 'adequacy', labelPlain: 'Recipient country has formal EU Adequacy Decision (e.g. EU-US DPF, UK, Japan)' },
        { value: 'NO_CROSS_BORDER', labelKey: 'no_transfers', labelPlain: 'All personal data remains strictly stored within EEA data centers' },
        { value: 'NO_FORMAL_SAFEGUARD', labelKey: 'none', labelPlain: 'Data transferred overseas without formal transfer safeguards' },
      ],
      frameworkMappings: [
        { framework: 'GDPR (2016/679)', clauseOrControl: 'Articles 44 - 49', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'DATA_TRANSFERS' },
    },
  ],
};
