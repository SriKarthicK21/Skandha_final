// ============================================================================
// SKANDA ENTERPRISE GRC: I18N CONFIGURATION
// Path: src/i18n/config.ts
// ============================================================================

import { SupportedLocale } from '../types/i18n';

export const DEFAULT_LOCALE: SupportedLocale = 'en-IN';
export const FALLBACK_LOCALE: SupportedLocale = 'en-IN';

export const SUPPORTED_LOCALES_LIST: SupportedLocale[] = [
  'en-IN',
  'ta-IN',
  'hi-IN',
  'en-US',
  'en-GB',
  'de-DE',
  'en-PH',
  'fil-PH',
  'en-SG',
  'zh-SG',
  'ms-SG',
  'ta-SG',
  'ja-JP',
  'en-NG',
  'ha-NG',
  'yo-NG',
  'ig-NG'
];

export const TRANSLATION_NAMESPACES = [
  'common',
  'auth',
  'navigation',
  'dashboard',
  'governance',
  'risk',
  'compliance',
  'audit',
  'policies',
  'evidence',
  'assets',
  'vendors',
  'privacy',
  'aiGovernance',
  'sod',
  'settings',
  'notifications',
  'validation',
  'reports'
] as const;

export type TranslationNamespace = typeof TRANSLATION_NAMESPACES[number];

export const CORE_NAMESPACES: TranslationNamespace[] = ['common', 'navigation', 'auth'];

export const STORAGE_KEYS = {
  USER_LOCALE: 'skanda_user_locale_v1',
  TENANT_LOCALE: 'skanda_tenant_locale_v1',
  REGIONAL_PREFS: 'skanda_regional_prefs_v1'
} as const;
