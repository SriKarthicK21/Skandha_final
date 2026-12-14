// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - RETAIL & E-COMMERCE (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/retailPack.ts
//
// Industry discovery questions for Retail & E-Commerce organizations.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const RETAIL_PACK: QuestionPack = {
  packId: 'ind_retail_ecommerce',
  version: '1.0.0',
  title: 'Retail & E-Commerce Discovery Pack',
  description: 'Organizational discovery questions for online merchants, retail platforms, and omnichannel businesses.',
  industry: 'Retail & E-Commerce',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'retail_sales_channels',
      questionKey: 'retail.channels.scope',
      stage: 2,
      section: 'sales_channels',
      textKey: 'retail_sales_channels',
      plainLanguageWording: 'What channels do you use to sell products or services to customers?',
      professionalWording: 'What commercial sales and transaction channels are operated across the enterprise?',
      whyAmIBeingAsked: 'Maps the attack surface across online storefronts, mobile apps, and physical POS systems.',
      answerType: 'MULTI_CHOICE',
      required: true,
      options: [
        { value: 'ONLINE_STOREFRONT', labelKey: 'web', labelPlain: 'Web Storefront (Direct-to-Consumer / B2B Web Portal)' },
        { value: 'MOBILE_APP', labelKey: 'mobile', labelPlain: 'Native Mobile Applications (iOS / Android)' },
        { value: 'PHYSICAL_POS', labelKey: 'pos', labelPlain: 'Physical Point-of-Sale (POS) Terminals & Retail Stores' },
        { value: 'MARKETPLACE_INTEGRATION', labelKey: 'mkt', labelPlain: 'Third-Party Marketplaces (Amazon, Shopify, etc.)' },
      ],
      scoring: { weight: 1, practiceCategory: 'COMMERCE' },
    },
    {
      id: 'retail_pos_security',
      questionKey: 'sec.pos.terminal_encryption',
      stage: 3,
      section: 'pos_security',
      textKey: 'retail_pos_security',
      plainLanguageWording: 'Are your physical point-of-sale card readers certified for point-to-point encryption (P2PE)?',
      professionalWording: 'Do deployed retail Point-of-Sale (POS) devices utilize validated Point-to-Point Encryption (P2PE)?',
      whyAmIBeingAsked: 'Assesses physical terminal protection controls.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, validated PCI-P2PE solution deployed', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Standard EMV chip readers without full P2PE', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Legacy magnetic stripe or unencrypted terminals', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'retail_sales_channels',
        operator: 'CONTAINS',
        value: 'PHYSICAL_POS',
      },
      scoring: { weight: 3, practiceCategory: 'POS_SECURITY', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
