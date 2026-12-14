// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACKS REGISTRY (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/index.ts
//
// Registry of all 13 industry discovery packs.
// All packs are executor-authored structured data: DRAFT, UNREVIEWED, AI_AUTHORED.
// ============================================================================

import type { QuestionPack } from '../../types.js';
import { TECH_SAAS_PACK } from './techSaasPack.js';
import { HEALTHCARE_PACK } from './healthcarePack.js';
import { BFSI_PACK } from './bfsiPack.js';
import { RETAIL_PACK } from './retailPack.js';
import { MANUFACTURING_PACK } from './manufacturingPack.js';
import { TELECOM_PACK } from './telecomPack.js';
import { ENERGY_PACK } from './energyPack.js';
import { GOVERNMENT_PACK } from './governmentPack.js';
import { EDUCATION_PACK } from './educationPack.js';
import { PROFESSIONAL_SERVICES_PACK } from './professionalServicesPack.js';
import { MEDIA_PACK } from './mediaPack.js';
import { LOGISTICS_PACK } from './logisticsPack.js';
import { NON_PROFIT_PACK } from './nonProfitPack.js';

export const ALL_INDUSTRY_PACKS: QuestionPack[] = [
  TECH_SAAS_PACK,
  HEALTHCARE_PACK,
  BFSI_PACK,
  RETAIL_PACK,
  MANUFACTURING_PACK,
  TELECOM_PACK,
  ENERGY_PACK,
  GOVERNMENT_PACK,
  EDUCATION_PACK,
  PROFESSIONAL_SERVICES_PACK,
  MEDIA_PACK,
  LOGISTICS_PACK,
  NON_PROFIT_PACK,
];

export const INDUSTRY_PACKS_MAP: Record<string, QuestionPack> = {
  'Technology / SaaS': TECH_SAAS_PACK,
  'Healthcare & Life Sciences': HEALTHCARE_PACK,
  'Banking, Financial Services & Insurance': BFSI_PACK,
  'Retail & E-Commerce': RETAIL_PACK,
  'Manufacturing & Industrial': MANUFACTURING_PACK,
  'Telecommunications': TELECOM_PACK,
  'Energy & Utilities': ENERGY_PACK,
  'Government & Public Sector': GOVERNMENT_PACK,
  'Education & Higher Ed': EDUCATION_PACK,
  'Professional Services': PROFESSIONAL_SERVICES_PACK,
  'Media & Entertainment': MEDIA_PACK,
  'Logistics, Transportation & Supply Chain': LOGISTICS_PACK,
  'Non-Profit & NGO': NON_PROFIT_PACK,
};

export function getIndustryPackByName(name: string): QuestionPack | undefined {
  return INDUSTRY_PACKS_MAP[name];
}
