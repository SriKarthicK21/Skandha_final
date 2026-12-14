// ============================================================================
// SKANDA ENTERPRISE GRC: MULTI-TENANT LANGUAGE PREFERENCE DETECTOR
// Path: src/i18n/languageDetector.ts
//
// Resolution Priority Hierarchy:
// Level 3 (Individual User Preference) > Level 2 (Tenant Default) > Level 1 (Platform Default)
// ============================================================================

import { SupportedLocale } from '../types/i18n';
import { DEFAULT_LOCALE, STORAGE_KEYS, SUPPORTED_LOCALES_LIST } from './config';

export function isValidLocale(locale: string | null | undefined): locale is SupportedLocale {
  if (!locale) return false;
  return SUPPORTED_LOCALES_LIST.includes(locale as SupportedLocale);
}

export function resolveActiveLocale(
  userPreference?: string | null,
  tenantDefault?: string | null
): SupportedLocale {
  // 1. Highest Priority: Individual User Explicit Preference or URL Query Parameter
  if (isValidLocale(userPreference)) {
    return userPreference;
  }

  // Check URL query parameter (e.g. ?lang=ta-IN or ?locale=zh-SG)
  try {
    if (typeof window !== 'undefined' && window.location?.search) {
      const params = new URLSearchParams(window.location.search);
      const urlLocale = params.get('lang') || params.get('locale');
      if (isValidLocale(urlLocale)) {
        return urlLocale;
      }
    }
  } catch {}

  // Check persistent local storage for user override
  try {
    if (typeof localStorage !== 'undefined') {
      const storedUserLocale = localStorage.getItem(STORAGE_KEYS.USER_LOCALE);
      if (isValidLocale(storedUserLocale)) {
        return storedUserLocale;
      }
    }
  } catch {}

  // 2. Middle Priority: Organization/Tenant Default Configuration
  if (isValidLocale(tenantDefault)) {
    return tenantDefault;
  }

  try {
    if (typeof localStorage !== 'undefined') {
      const storedTenantLocale = localStorage.getItem(STORAGE_KEYS.TENANT_LOCALE);
      if (isValidLocale(storedTenantLocale)) {
        return storedTenantLocale;
      }
    }
  } catch {}

  // 3. Middle-Low Priority: Browser Locale Detection (for first-time users in browser)
  try {
    if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      const browserLocales = navigator.languages || (navigator.language ? [navigator.language] : []);
      for (const bLoc of browserLocales) {
        if (!bLoc) continue;
        if (isValidLocale(bLoc)) {
          return bLoc;
        }
        const prefix = bLoc.split('-')[0].toLowerCase();
        // Exact prefix match against supported locales
        const matched = SUPPORTED_LOCALES_LIST.find(l => l.toLowerCase().startsWith(prefix));
        if (matched) {
          return matched;
        }
      }
    }
  } catch {}

  // 4. Lowest Priority: Platform Default Fallback
  return DEFAULT_LOCALE;
}

export function persistUserLocalePreference(locale: SupportedLocale): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.USER_LOCALE, locale);
    }
  } catch (e) {
    console.warn('[languageDetector] Could not persist user locale preference:', e);
  }
}

export function persistTenantDefaultLocale(locale: SupportedLocale): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEYS.TENANT_LOCALE, locale);
    }
  } catch (e) {
    console.warn('[languageDetector] Could not persist tenant default locale:', e);
  }
}

export function clearUserLocalePreference(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.USER_LOCALE);
    }
  } catch {}
}
