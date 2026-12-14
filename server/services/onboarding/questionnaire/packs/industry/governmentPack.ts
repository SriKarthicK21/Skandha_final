// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - GOVERNMENT & PUBLIC (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/governmentPack.ts
//
// Industry discovery questions for Government & Public Sector agencies and contractors.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// Regimes to review: FedRAMP, NIST SP 800-53, CMMC, UK Cyber Essentials Plus.
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const GOVERNMENT_PACK: QuestionPack = {
  packId: 'ind_government_public_sector',
  version: '1.0.0',
  title: 'Government & Public Sector Discovery Pack',
  description: 'Organizational discovery questions for public sector bodies, municipal agencies, and government contractors.',
  industry: 'Government & Public Sector',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'gov_entity_tier',
      questionKey: 'gov.jurisdiction.tier',
      stage: 2,
      section: 'public_sector_scope',
      textKey: 'gov_entity_tier',
      plainLanguageWording: 'What level of government does your agency or contract support?',
      professionalWording: 'What jurisdictional tier or public sector mandate governs the operational scope?',
      whyAmIBeingAsked: 'Surfaces governmental authorization regimes to review (e.g. FedRAMP, StateRAMP, NIST SP 800-53).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'FEDERAL_CENTRAL', labelKey: 'federal', labelPlain: 'Federal / National / Central Government Agency' },
        { value: 'STATE_PROVINCIAL', labelKey: 'state', labelPlain: 'State, Regional, or Provincial Government' },
        { value: 'LOCAL_MUNICIPAL', labelKey: 'local', labelPlain: 'Local City, County, or Municipal Body' },
        { value: 'DEFENSE_CONTRACTOR', labelKey: 'defense', labelPlain: 'Defense Industrial Base (DIB) / Government Contractor' },
      ],
      scoring: { weight: 2, practiceCategory: 'GOVERNANCE' },
    },
    {
      id: 'gov_cui_handling',
      questionKey: 'sec.gov.cui_fisma_controls',
      stage: 3,
      section: 'data_sovereignty',
      textKey: 'gov_cui_handling',
      plainLanguageWording: 'Does your system handle Controlled Unclassified Information (CUI) or government data requiring sovereign cloud hosting?',
      professionalWording: 'Does the application ecosystem store, transmit, or process Controlled Unclassified Information (CUI) or data subject to statutory sovereignty mandates?',
      whyAmIBeingAsked: 'Identifies FedRAMP High/Moderate or sovereign government cloud enclave requirements to review.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, hosted in certified government cloud with US/citizen-only support', maturityLevel: 5 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Standard commercial cloud with data encryption at rest', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No government-mandated sovereign data handled', maturityLevel: 1 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      scoring: { weight: 3, practiceCategory: 'DATA_SOVEREIGNTY', maturityMapping: { YES: 5, PARTIALLY: 2, NO: 1 } },
    },
  ],
};
