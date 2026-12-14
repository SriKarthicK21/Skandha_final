// ============================================================================
// SKANDA TENANT ONBOARDING: UNIFIED QUESTION PACK REGISTRY (ONB-6 / ONB-7)
// Path: server/services/onboarding/questionnaire/packs/packRegistry.ts
//
// Registry managing 13 Industry Packs, 6 Framework Packs, and the production
// fail-safe interim question pack default.
// ============================================================================

import type { QuestionPack, QuestionDefinition } from '../types.js';
import { ALL_INDUSTRY_PACKS, getIndustryPackByName } from './industry/index.js';
import {
  ALL_FRAMEWORK_PACKS,
  getFrameworkPackByName,
  getFrameworkCoverageMatrix,
  type FrameworkCoverageMatrix,
} from './framework/index.js';
import { INTERIM_QUESTION_PACK } from '../interimQuestionPack.js';

export class QuestionPackRegistry {
  private static packsById = new Map<string, QuestionPack>();

  static {
    // Register interim pack as default baseline
    this.packsById.set(INTERIM_QUESTION_PACK.packId, INTERIM_QUESTION_PACK);

    // Register all industry packs
    for (const pack of ALL_INDUSTRY_PACKS) {
      this.packsById.set(pack.packId, pack);
    }

    // Register all framework packs
    for (const pack of ALL_FRAMEWORK_PACKS) {
      this.packsById.set(pack.packId, pack);
    }
  }

  /**
   * Retrieves a question pack by its packId.
   */
  public static getPack(packId: string): QuestionPack | undefined {
    return this.packsById.get(packId);
  }

  /**
   * Fail-safe production provider default:
   * Returns INTERIM_QUESTION_PACK unless an approved, published custom pack is requested.
   */
  public static getDefaultOnboardingPack(): QuestionPack {
    return INTERIM_QUESTION_PACK;
  }

  /**
   * Retrieves all available packs (interim, industry, framework).
   */
  public static getAllPacks(): QuestionPack[] {
    return Array.from(this.packsById.values());
  }

  /**
   * Retrieves industry pack by display name.
   */
  public static getIndustryPack(industryName: string): QuestionPack | undefined {
    return getIndustryPackByName(industryName);
  }

  /**
   * Retrieves framework pack by display name.
   */
  public static getFrameworkPack(frameworkName: string): QuestionPack | undefined {
    return getFrameworkPackByName(frameworkName);
  }

  /**
   * Retrieves framework coverage matrix by framework name.
   */
  public static getCoverageMatrix(frameworkName: string): FrameworkCoverageMatrix | undefined {
    return getFrameworkCoverageMatrix(frameworkName);
  }
}
