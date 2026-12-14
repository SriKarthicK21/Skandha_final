// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - ENERGY & UTILITIES (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/energyPack.ts
//
// Industry discovery questions for Energy, Power Generation, and Utilities.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// Regimes to review: NERC-CIP, NIS2 (EU), Critical Infrastructure frameworks.
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const ENERGY_PACK: QuestionPack = {
  packId: 'ind_energy_utilities',
  version: '1.0.0',
  title: 'Energy & Utilities Discovery Pack',
  description: 'Organizational discovery questions for electric power, renewables, oil & gas, and water utilities.',
  industry: 'Energy & Utilities',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'nrg_grid_connectivity',
      questionKey: 'energy.grid.connectivity',
      stage: 2,
      section: 'grid_infrastructure',
      textKey: 'nrg_grid_connectivity',
      plainLanguageWording: 'Does your facility connect to bulk electric grids, pipelines, or public municipal utility distribution?',
      professionalWording: 'Does the facility or control system interconnect with the Bulk Electric System (BES), transmission pipelines, or public utility distribution networks?',
      whyAmIBeingAsked: 'Identifies critical infrastructure oversight regimes to review (e.g., NERC-CIP, EU NIS2).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'BES_TRANSMISSION', labelKey: 'bes', labelPlain: 'Bulk Electric System (BES) Transmission / Generation' },
        { value: 'LOCAL_DISTRIBUTION', labelKey: 'dist', labelPlain: 'Local Distribution Network (Microgrid / Municipal)' },
        { value: 'OFF_GRID', labelKey: 'off_grid', labelPlain: 'Off-Grid Commercial / Independent Generation' },
      ],
      scoring: { weight: 2, practiceCategory: 'GRID_INFRASTRUCTURE' },
    },
    {
      id: 'nrg_nerc_cip_perimeter',
      questionKey: 'sec.energy.electronic_security_perimeter',
      stage: 3,
      section: 'grid_security',
      textKey: 'nrg_nerc_cip_perimeter',
      plainLanguageWording: 'Is an Electronic Security Perimeter (ESP) established around your critical control center computers?',
      professionalWording: 'Is a formally monitored Electronic Security Perimeter (ESP) maintained encompassing all High and Medium impact BES Cyber Systems?',
      whyAmIBeingAsked: 'Evaluates perimeter controls relevant to critical infrastructure cybersecurity standards.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, dedicated ESP with dual-factor access and continuous monitoring', maturityLevel: 5 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Perimeter defined but lacks continuous automated monitoring', maturityLevel: 3 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No formalized ESP established', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'nrg_grid_connectivity',
        operator: 'IN',
        value: ['BES_TRANSMISSION', 'LOCAL_DISTRIBUTION'],
      },
      scoring: { weight: 3, practiceCategory: 'CRITICAL_INFRASTRUCTURE', maturityMapping: { YES: 5, PARTIALLY: 3, NO: 0 } },
    },
  ],
};
