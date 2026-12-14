// ============================================================================
// SKANDA ENTERPRISE GRC: MULTILINGUAL & LOCALIZATION TYPE DEFINITIONS
// Path: src/types/i18n.ts
// ============================================================================

export type SupportedLocale =
  | 'en-IN'
  | 'ta-IN'
  | 'hi-IN'
  | 'en-US'
  | 'en-GB'
  | 'de-DE'
  | 'en-PH'
  | 'fil-PH'
  | 'en-SG'
  | 'zh-SG'
  | 'ms-SG'
  | 'ta-SG'
  | 'ja-JP'
  | 'en-NG'
  | 'ha-NG'
  | 'yo-NG'
  | 'ig-NG';

export type SupportedCountryCode = 'IN' | 'US' | 'GB' | 'DE' | 'PH' | 'SG' | 'JP' | 'NG';

export type SupportedCurrencyCode = 'INR' | 'USD' | 'GBP' | 'EUR' | 'PHP' | 'SGD' | 'JPY' | 'NGN';

export type WritingDirection = 'ltr' | 'rtl';

export interface LocaleMetadata {
  code: SupportedLocale;
  name: string;
  nativeName: string;
  countryCode: SupportedCountryCode;
  countryName: string;
  flag: string;
  dir: WritingDirection;
  defaultCurrency: SupportedCurrencyCode;
  defaultTimezone: string;
  script: string;
  dateFormat: string;
  timeFormat: string;
  numberFormatPattern: string;
}

export interface CountryRegionalConfig {
  countryCode: SupportedCountryCode;
  countryName: string;
  flag: string;
  region: string;
  defaultLanguage: SupportedLocale;
  availableLocales: SupportedLocale[];
  defaultCurrency: SupportedCurrencyCode;
  currencySymbol: string;
  currencyName: string;
  defaultTimezone: string;
  availableTimezones: string[];
  defaultDateFormat: string;
}

export interface UserRegionalPreferences {
  preferredLocale?: SupportedLocale;
  currency?: SupportedCurrencyCode;
  timezone?: string;
  dateFormat?: string;
  numberFormatting?: 'standard' | 'compact';
}

export interface TenantLocalizationConfig {
  countryCode: SupportedCountryCode;
  defaultLocale: SupportedLocale;
  allowedLocales: SupportedLocale[];
  defaultCurrency: SupportedCurrencyCode;
  defaultTimezone: string;
  dateFormat: string;
  enforceTenantDefault?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic Content Translation & Approval Workflow
// ─────────────────────────────────────────────────────────────────────────────

export type DynamicTranslationStatus =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'OUTDATED';

export type DynamicTranslationEntityType =
  | 'POLICY'
  | 'PROCEDURE'
  | 'RISK_DESCRIPTION'
  | 'AUDIT_FINDING'
  | 'EVIDENCE_DESCRIPTION'
  | 'VENDOR_ASSESSMENT'
  | 'MANAGEMENT_REVIEW_MINUTES'
  | 'AI_RECOMMENDATION'
  | 'EXECUTIVE_REPORT';

export interface DynamicTranslationRecord {
  id: string;
  tenantId: string;
  entityId: string;
  entityType: DynamicTranslationEntityType;
  sourceLanguage: SupportedLocale;
  targetLanguage: SupportedLocale;
  originalContent: string;
  translatedContent: string;
  provider: 'local-ai-sentinel' | 'approved-human-translator' | 'enterprise-llm';
  version: number;
  status: DynamicTranslationStatus;
  reviewer?: {
    userId: string;
    userName: string;
    userRole: string;
    reviewedAt: string;
    comments?: string;
  };
  approvalHistory: Array<{
    status: DynamicTranslationStatus;
    timestamp: string;
    actorId: string;
    actorName: string;
    comment?: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// GRC Glossary & Preserved Regulatory Identifiers
// ─────────────────────────────────────────────────────────────────────────────

export interface GrcGlossaryTerm {
  key: string;
  standardIdentifier?: string; // e.g., 'ISO/IEC 27001:2022 A.5.15'
  category: 'GOVERNANCE' | 'RISK' | 'COMPLIANCE' | 'AUDIT' | 'PRIVACY' | 'AI_GOVERNANCE';
  en: string;
  ta: string;
  hi: string;
  zh: string;
  ms: string;
  fil: string;
  definition: string;
  isImmutableStandardId: boolean; // Must never be altered or translated
}

// ─────────────────────────────────────────────────────────────────────────────
// Translation Administration & Coverage
// ─────────────────────────────────────────────────────────────────────────────

export interface NamespaceCoverage {
  namespace: string;
  totalKeys: number;
  translatedKeys: number;
  coveragePercent: number;
  missingKeys: string[];
}

export interface LocaleCoverageSummary {
  locale: SupportedLocale;
  overallCoveragePercent: number;
  totalKeys: number;
  translatedKeys: number;
  namespaces: NamespaceCoverage[];
  lastUpdated: string;
}
