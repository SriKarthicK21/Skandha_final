// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - TELECOM (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/telecomPack.ts
//
// Industry discovery questions for Telecommunications & Network Service Providers.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const TELECOM_PACK: QuestionPack = {
  packId: 'ind_telecom',
  version: '1.0.0',
  title: 'Telecommunications & Network Services Discovery Pack',
  description: 'Organizational discovery questions for telcos, ISPs, VoIP providers, and infrastructure carriers.',
  industry: 'Telecommunications',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'tel_carrier_services',
      questionKey: 'tel.service.type',
      stage: 2,
      section: 'telecom_scope',
      textKey: 'tel_carrier_services',
      plainLanguageWording: 'What telecom or network services do you provide to subscribers?',
      professionalWording: 'Which telecommunications and network transport services are operated across subscriber networks?',
      whyAmIBeingAsked: 'Identifies critical national infrastructure (CNI) guidelines and telecom security requirements.',
      answerType: 'MULTI_CHOICE',
      required: true,
      options: [
        { value: 'CELLULAR_5G_LTE', labelKey: 'cellular', labelPlain: 'Mobile Cellular Network (4G/5G Radio Access & Core)' },
        { value: 'FIXED_BROADBAND', labelKey: 'broadband', labelPlain: 'Fixed Broadband / Fiber Internet Service Provider' },
        { value: 'VOIP_UCASS', labelKey: 'voip', labelPlain: 'Voice over IP (VoIP) & Cloud Communications' },
        { value: 'DARK_FIBER_TRANSIT', labelKey: 'transit', labelPlain: 'Wholesale Bandwidth / Dark Fiber / IP Transit' },
      ],
      scoring: { weight: 2, practiceCategory: 'NETWORK_INFRASTRUCTURE' },
    },
    {
      id: 'tel_lawful_intercept',
      questionKey: 'sec.tel.lawful_intercept_isolation',
      stage: 3,
      section: 'telecom_governance',
      textKey: 'tel_lawful_intercept',
      plainLanguageWording: 'Are lawful interception interfaces protected by strict multi-party authentication and isolated from public operations?',
      professionalWording: 'Are Lawful Interception (LI) gateway management planes physically and logically isolated with dual-custody authorization?',
      whyAmIBeingAsked: 'Verifies segregation of statutory legal intercept subsystems.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, strictly isolated with audited two-person authorization controls', maturityLevel: 5 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Logical isolation with role-based access but single-party approval', maturityLevel: 3 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Not formally isolated', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      scoring: { weight: 3, practiceCategory: 'CARRIER_SECURITY', maturityMapping: { YES: 5, PARTIALLY: 3, NO: 0 } },
    },
  ],
};
