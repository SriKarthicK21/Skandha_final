// ============================================================================
// SKANDA ENTERPRISE GRC: DUAL TERMINOLOGY TYPE DEFINITIONS
// Path: src/types/terminology.ts
// Governing Directive: AGX-MASTER-EXEC-001 (Section 5.1)
// ============================================================================

import { SupportedLocale } from './i18n';

export type TerminologyReviewStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';

export type TerminologyDisplayMode = 'BEGINNER_FIRST' | 'PROFESSIONAL_FIRST';

export interface TerminologyApprovalMetadata {
  reviewerRole?: 'LEAD_AUDITOR' | 'LEGAL_COUNSEL' | 'GRC_ARCHITECT';
  reviewerName?: string;
  reviewedAt?: string; // ISO 8601 UTC
  decisionReference?: string;
  notes?: string;
}

export interface TerminologyEntry {
  /** Stable semantic identifier across all locales */
  key: string;

  /** Normative / standard-aligned technical term */
  professionalTerm: string;

  /** Plain-language beginner navigation phrase */
  beginnerLabel: string;

  /** Plain-language sentence supplementing (never redefining) the term */
  beginnerExplanation: string;

  /** Specific standard, clause, or control reference where the concept originates */
  frameworkReference: {
    standard: 'ISO_27001' | 'ISO_42001' | 'SOC_2' | 'GDPR' | 'COMMON_GRC';
    clauseOrControl: string;
    normativeAnchorUrl?: string;
  };

  /** Multi-language BCP 47 locale identifier */
  locale: SupportedLocale;

  /** Version string for content tracking (semver) */
  version: string;

  /** Review status: loads as PENDING_REVIEW. Never set APPROVED by automation */
  reviewStatus: TerminologyReviewStatus;

  /** Approval metadata recorded by named expert reviewers */
  approvalMetadata: TerminologyApprovalMetadata;

  /** Alternative tokens and synonyms for search indexing */
  searchTokens: string[];
}

export interface UserTerminologyPreference {
  displayMode: TerminologyDisplayMode;
  preferredLocale: SupportedLocale;
  isOverriddenFromMode: boolean;
}

export interface TerminologyResolutionResult {
  primaryLabel: string;
  secondaryLabel: string;
  explanation: string;
  professionalTerm: string;
  isPendingReview: boolean;
  displayMode: TerminologyDisplayMode;
  frameworkReference: {
    standard: string;
    clauseOrControl: string;
  };
}
