// ============================================================================
// SKANDA ENTERPRISE GRC: GOVERNED DUAL TERMINOLOGY SERVICE
// Path: src/services/terminology/TerminologyService.ts
// Governing Directive: AGX-MASTER-EXEC-001 (Section 5.1)
// ============================================================================

import {
  TerminologyEntry,
  TerminologyDisplayMode,
  UserTerminologyPreference,
  TerminologyResolutionResult
} from '../../types/terminology';
import seedData from '../../data/terminology/seedVocabulary.json';
import { SupportedLocale } from '../../types/i18n';
import { DEFAULT_LOCALE } from '../../i18n/config';

export class TerminologyService {
  private static instance: TerminologyService;
  private entries: Map<string, TerminologyEntry> = new Map();
  private preferenceCacheKey = 'skanda_user_terminology_pref_v1';

  private constructor() {
    this.loadContentPack();
  }

  public static getInstance(): TerminologyService {
    if (!TerminologyService.instance) {
      TerminologyService.instance = new TerminologyService();
    }
    return TerminologyService.instance;
  }

  /**
   * Loads governed terminology content pack.
   */
  private loadContentPack(): void {
    if (seedData && Array.isArray(seedData.entries)) {
      for (const entry of seedData.entries as TerminologyEntry[]) {
        this.entries.set(entry.key, entry);
      }
    }
  }

  /**
   * Retrieves all loaded terminology entries.
   */
  public getAllEntries(): TerminologyEntry[] {
    return Array.from(this.entries.values());
  }

  /**
   * Retrieves an individual entry by key.
   */
  public getEntry(key: string): TerminologyEntry | undefined {
    return this.entries.get(key);
  }

  /**
   * Resolves display labels for a given terminology key.
   *
   * Invariant (Section 5.1.3): In production, show the professional term with
   * NO beginner phrasing for any pair whose status is not APPROVED.
   * In development/QA/test, beginner phrasing may show with a visible
   * "pending expert review" marker.
   */
  public resolveTerm(
    key: string,
    options?: {
      mode?: TerminologyDisplayMode;
      environment?: 'production' | 'development' | 'test';
      locale?: SupportedLocale;
    }
  ): TerminologyResolutionResult {
    const entry = this.entries.get(key);
    const env = options?.environment || (process.env.NODE_ENV as any) || 'development';
    const isProduction = env === 'production';

    if (!entry) {
      // Fallback for unmapped custom keys
      return {
        primaryLabel: key,
        secondaryLabel: '',
        explanation: '',
        professionalTerm: key,
        isPendingReview: false,
        displayMode: options?.mode || 'PROFESSIONAL_FIRST',
        frameworkReference: { standard: 'COMMON_GRC', clauseOrControl: '' }
      };
    }

    const currentMode = options?.mode || this.getUserPreference().displayMode;
    const isApproved = entry.reviewStatus === 'APPROVED';
    const isPendingReview = entry.reviewStatus === 'PENDING_REVIEW';

    // In production, unreviewed beginner phrasing MUST NOT be displayed
    if (isProduction && !isApproved) {
      return {
        primaryLabel: entry.professionalTerm,
        secondaryLabel: '',
        explanation: entry.beginnerExplanation,
        professionalTerm: entry.professionalTerm,
        isPendingReview: true,
        displayMode: 'PROFESSIONAL_FIRST',
        frameworkReference: entry.frameworkReference
      };
    }

    // In development / QA / test or when approved:
    if (currentMode === 'BEGINNER_FIRST') {
      return {
        primaryLabel: entry.beginnerLabel,
        secondaryLabel: `(${entry.professionalTerm})`,
        explanation: entry.beginnerExplanation,
        professionalTerm: entry.professionalTerm,
        isPendingReview: isPendingReview,
        displayMode: 'BEGINNER_FIRST',
        frameworkReference: entry.frameworkReference
      };
    } else {
      return {
        primaryLabel: entry.professionalTerm,
        secondaryLabel: entry.beginnerLabel,
        explanation: entry.beginnerExplanation,
        professionalTerm: entry.professionalTerm,
        isPendingReview: isPendingReview,
        displayMode: 'PROFESSIONAL_FIRST',
        frameworkReference: entry.frameworkReference
      };
    }
  }

  /**
   * Searches both professional terms and beginner wording simultaneously.
   */
  public searchTerms(query: string, locale?: SupportedLocale): TerminologyEntry[] {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];

    const results: TerminologyEntry[] = [];
    const all = Array.from(this.entries.values());
    for (let i = 0; i < all.length; i++) {
      const entry = all[i];
      const matchKey = entry.key.toLowerCase().includes(normalized);
      const matchProf = entry.professionalTerm.toLowerCase().includes(normalized);
      const matchBegin = entry.beginnerLabel.toLowerCase().includes(normalized);
      const matchExp = entry.beginnerExplanation.toLowerCase().includes(normalized);
      const matchTokens = entry.searchTokens.some(t => t.toLowerCase().includes(normalized));

      if (matchKey || matchProf || matchBegin || matchExp || matchTokens) {
        results.push(entry);
      }
    }
    return results;
  }

  /**
   * Retrieves user terminology preference from client cache with mode defaulting.
   */
  public getUserPreference(navigatorExperienceMode?: 'BEGINNER' | 'PROFESSIONAL'): UserTerminologyPreference {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const cached = window.localStorage.getItem(this.preferenceCacheKey);
        if (cached) {
          return JSON.parse(cached);
        }
      } catch {
        // Storage access blocked or unavailable
      }
    }

    // Default from Navigator Experience Mode
    const defaultMode: TerminologyDisplayMode =
      navigatorExperienceMode === 'BEGINNER' ? 'BEGINNER_FIRST' : 'PROFESSIONAL_FIRST';

    return {
      displayMode: defaultMode,
      preferredLocale: DEFAULT_LOCALE,
      isOverriddenFromMode: false
    };
  }

  /**
   * Stores user terminology preference in non-authoritative client cache.
   * Presentation only — never alters server permissions or entitlements.
   */
  public setUserPreference(pref: Partial<UserTerminologyPreference>): UserTerminologyPreference {
    const current = this.getUserPreference();
    const updated: UserTerminologyPreference = {
      ...current,
      ...pref,
      isOverriddenFromMode: true
    };

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(this.preferenceCacheKey, JSON.stringify(updated));
      } catch {
        // Storage access blocked
      }
    }
    return updated;
  }

  /**
   * Normative Protection Invariant (Section 5.1.5):
   * Asserts that framework requirements and clause wording never pass through
   * or get altered by the terminology layer.
   */
  public protectNormativeCatalogueContent<T extends { clause: string; requirementText: string }>(
    normativeItem: T
  ): T {
    // Pure identity function: guaranteed immutable return
    return Object.freeze({ ...normativeItem });
  }
}
