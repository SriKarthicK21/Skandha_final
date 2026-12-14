// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - NON-PROFIT & NGO (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/nonProfitPack.ts
//
// Industry discovery questions for Non-Profit, Charities, Foundations, and NGOs.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const NON_PROFIT_PACK: QuestionPack = {
  packId: 'ind_non_profit',
  version: '1.0.0',
  title: 'Non-Profit & NGO Discovery Pack',
  description: 'Organizational discovery questions for charitable organizations, global NGOs, and philanthropic foundations.',
  industry: 'Non-Profit & NGO',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'ngo_donor_data_management',
      questionKey: 'ngo.donor.financial_data',
      stage: 2,
      section: 'donor_governance',
      textKey: 'ngo_donor_data_management',
      plainLanguageWording: 'Does your organization collect online financial donations and maintain donor personal records?',
      professionalWording: 'Does the organization process recurring public philanthropic donations, donor bank transfers, or foundation endowments?',
      whyAmIBeingAsked: 'Identifies PCI-DSS donor privacy safeguards and fundraising compliance standards.',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'DIRECT_DONOR_PORTAL', labelKey: 'portal', labelPlain: 'Yes, integrated donation processing and donor CRM database' },
        { value: 'THIRD_PARTY_ONLY', labelKey: 'third_party', labelPlain: 'Hosted exclusively by third-party platforms (e.g. GoFundMe, PayPal Giving)' },
        { value: 'OFFLINE_GRANTS', labelKey: 'grants', labelPlain: 'Institutional grants and wire transfers only, no public consumer donations' },
      ],
      scoring: { weight: 2, practiceCategory: 'DONOR_PRIVACY' },
    },
    {
      id: 'ngo_volunteer_access_controls',
      questionKey: 'sec.ngo.volunteer_credential_governance',
      stage: 3,
      section: 'personnel_governance',
      textKey: 'ngo_volunteer_access_controls',
      plainLanguageWording: 'Are temporary volunteers restricted from accessing confidential donor or beneficiary records?',
      professionalWording: 'Are strict principle-of-least-privilege access controls enforced preventing non-employee volunteers from viewing sensitive constituent data?',
      whyAmIBeingAsked: 'Assesses volunteer credential governance and data minimization.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, volunteers receive restricted, role-limited credentials with automatic expiration', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Generic shared logins or manual permission management', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Volunteers have broad access to constituent CRM records', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      scoring: { weight: 2, practiceCategory: 'ACCESS_CONTROL', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
