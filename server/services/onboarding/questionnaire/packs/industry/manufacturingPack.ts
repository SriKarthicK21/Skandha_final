// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - MANUFACTURING (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/manufacturingPack.ts
//
// Industry discovery questions for Manufacturing & Industrial organizations.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const MANUFACTURING_PACK: QuestionPack = {
  packId: 'ind_manufacturing',
  version: '1.0.0',
  title: 'Manufacturing & Industrial Discovery Pack',
  description: 'Organizational discovery questions for discrete manufacturing, process manufacturing, and industrial automation.',
  industry: 'Manufacturing & Industrial',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'mfg_ot_ics_presence',
      questionKey: 'ind.ot.ics_presence',
      stage: 2,
      section: 'operational_technology',
      textKey: 'mfg_ot_ics_presence',
      plainLanguageWording: 'Do your operations include factory machinery, industrial robots, or computer-controlled plant equipment (OT/ICS)?',
      professionalWording: 'Does the enterprise operate Operational Technology (OT), Industrial Control Systems (ICS), SCADA, or programmable logic controllers (PLCs)?',
      whyAmIBeingAsked: 'Identifies Purdue model architecture and industrial security standards to review (e.g. IEC 62443).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'YES_OT', labelKey: 'yes_ot', labelPlain: 'Yes, factory floor OT/ICS equipment connected to networks', maturityLevel: 3 },
        { value: 'AIR_GAPPED_ONLY', labelKey: 'air_gapped', labelPlain: 'Factory equipment is strictly air-gapped with no corporate network connectivity', maturityLevel: 3 },
        { value: 'NO_OT', labelKey: 'no_ot', labelPlain: 'No industrial machinery operated (pure design or assembly)', maturityLevel: 1 },
      ],
      scoring: { weight: 2, practiceCategory: 'OT_SECURITY' },
    },
    {
      id: 'mfg_it_ot_segmentation',
      questionKey: 'sec.ot.it_ot_firewall',
      stage: 3,
      section: 'operational_technology',
      textKey: 'mfg_it_ot_segmentation',
      plainLanguageWording: 'Is your factory floor network separated from corporate office networks by an industrial firewall or DMZ?',
      professionalWording: 'Is strict network segmentation and an Industrial DMZ enforced between enterprise IT networks and operational OT networks?',
      whyAmIBeingAsked: 'Evaluates boundary protection between IT and industrial control environments.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, dual-homed DMZ and unidirectional security gateways in place', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Basic routing firewall without deep industrial protocol inspection', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Direct IP routing between corporate IT and factory network', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'mfg_ot_ics_presence',
        operator: 'EQUALS',
        value: 'YES_OT',
      },
      scoring: { weight: 3, practiceCategory: 'OT_SECURITY', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
