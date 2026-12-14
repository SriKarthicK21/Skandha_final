// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - MEDIA & ENTERTAINMENT (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/mediaPack.ts
//
// Industry discovery questions for Film, Broadcasting, Gaming, and Digital Media.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// Regimes to review: TPN (Trusted Partner Network), MPA Content Security.
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const MEDIA_PACK: QuestionPack = {
  packId: 'ind_media_entertainment',
  version: '1.0.0',
  title: 'Media & Entertainment Discovery Pack',
  description: 'Organizational discovery questions for studios, streaming platforms, VFX houses, and publishers.',
  industry: 'Media & Entertainment',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'media_pre_release_assets',
      questionKey: 'media.asset.pre_release_handling',
      stage: 2,
      section: 'content_protection',
      textKey: 'media_pre_release_assets',
      plainLanguageWording: 'Does your business store or process unreleased films, scripts, game builds, or high-value creative assets?',
      professionalWording: 'Does the organization maintain custody of pre-release digital media, proprietary master recordings, or confidential production assets?',
      whyAmIBeingAsked: 'Identifies content security standards to review (e.g., TPN - Trusted Partner Network).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'HIGH_VALUE_PRE_RELEASE', labelKey: 'high_val', labelPlain: 'Yes, pre-release theatrical, episodic, or gaming assets' },
        { value: 'POST_RELEASE_ONLY', labelKey: 'post_rel', labelPlain: 'Published or post-release content only' },
        { value: 'NON_CREATIVE_MEDIA', labelKey: 'non_creative', labelPlain: 'Marketing copy and non-confidential media' },
      ],
      scoring: { weight: 2, practiceCategory: 'CONTENT_PROTECTION' },
    },
    {
      id: 'media_digital_watermarking',
      questionKey: 'sec.media.forensic_watermarking',
      stage: 3,
      section: 'content_protection',
      textKey: 'media_digital_watermarking',
      plainLanguageWording: 'Are video and audio screeners watermarked with the recipient’s identity to prevent unauthorized leaks?',
      professionalWording: 'Is individualized forensic watermarking and DRM enforced on all distributed review copies and screeners?',
      whyAmIBeingAsked: 'Evaluates forensic traceability safeguards for creative intellectual property.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, automated forensic and visible watermarking applied', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Visible burn-in text only without forensic steganography', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No watermarking applied to shared assets', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'media_pre_release_assets',
        operator: 'EQUALS',
        value: 'HIGH_VALUE_PRE_RELEASE',
      },
      scoring: { weight: 3, practiceCategory: 'CONTENT_SECURITY', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
