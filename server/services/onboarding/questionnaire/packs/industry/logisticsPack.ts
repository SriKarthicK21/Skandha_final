// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - LOGISTICS & SUPPLY CHAIN (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/logisticsPack.ts
//
// Industry discovery questions for Freight, Warehousing, Fleet, and Logistics.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// Regimes to review: C-TPAT, ISO 28000, AEO (Authorized Economic Operator).
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const LOGISTICS_PACK: QuestionPack = {
  packId: 'ind_logistics_supply_chain',
  version: '1.0.0',
  title: 'Logistics, Transportation & Supply Chain Discovery Pack',
  description: 'Organizational discovery questions for 3PLs, freight forwarders, carriers, and warehouse operators.',
  industry: 'Logistics, Transportation & Supply Chain',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'log_cross_border_customs',
      questionKey: 'log.customs.cross_border_operations',
      stage: 2,
      section: 'customs_and_freight',
      textKey: 'log_cross_border_customs',
      plainLanguageWording: 'Does your business manage international cross-border cargo or customs declarations?',
      professionalWording: 'Does the enterprise execute cross-border physical transport, bonded warehousing, or electronic customs brokerage?',
      whyAmIBeingAsked: 'Identifies supply chain trade security regimes to review (e.g., C-TPAT, WCO SAFE).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'INTERNATIONAL_CARGO', labelKey: 'intl', labelPlain: 'Yes, international multimodal freight & customs clearance' },
        { value: 'DOMESTIC_ONLY', labelKey: 'domestic', labelPlain: 'Domestic intrastate / interstate transport only' },
        { value: 'LAST_MILE_COURIER', labelKey: 'last_mile', labelPlain: 'Local last-mile parcel delivery' },
      ],
      scoring: { weight: 2, practiceCategory: 'SUPPLY_CHAIN_SECURITY' },
    },
    {
      id: 'log_warehouse_access_control',
      questionKey: 'sec.log.physical_cargo_security',
      stage: 3,
      section: 'cargo_security',
      textKey: 'log_warehouse_access_control',
      plainLanguageWording: 'Are shipping and receiving docks secured with biometric or badge access controls and 24/7 CCTV surveillance?',
      professionalWording: 'Are distribution centers and cross-dock facilities protected by electronic access control and continuous video surveillance archiving?',
      whyAmIBeingAsked: 'Verifies physical security standards for high-value logistics operations.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, badge/biometric gates with 90-day CCTV retention', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Badge access during business hours, limited CCTV coverage', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Open dock access without electronic logging', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      scoring: { weight: 2, practiceCategory: 'PHYSICAL_SECURITY', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
