// ============================================================================
// SKANDA ENTERPRISE GRC: TRANSLATION LOADER & RESOURCE REGISTRY
// Path: src/i18n/translationLoader.ts
//
// Provides synchronous pre-caching and lazy namespace loading across all
// 9 regional locales and 18 GRC namespaces with robust fallback resolution.
// ============================================================================

import { SupportedLocale } from '../types/i18n';
import { TranslationNamespace, DEFAULT_LOCALE, FALLBACK_LOCALE } from './config';
import { fallbackManager } from './fallbackManager';
import { BUNDLED_RESOURCES } from './bundledResources';

export const INITIAL_STATIC_RESOURCES = BUNDLED_RESOURCES;

const bundleCache: Map<string, Record<string, any>> = new Map();

/**
 * Loads a translation namespace for a given locale.
 * Resolves from pre-bundled resources or returns fallback to English (India).
 */
export async function loadNamespaceTranslations(
  locale: SupportedLocale,
  namespace: TranslationNamespace | string
): Promise<Record<string, any>> {
  const cacheKey = `${locale}:${namespace}`;
  if (bundleCache.has(cacheKey)) {
    return bundleCache.get(cacheKey)!;
  }

  // 1. Try target locale in bundled resources
  const localeEntry = BUNDLED_RESOURCES[locale];
  if (localeEntry && localeEntry[namespace]) {
    const data = localeEntry[namespace];
    bundleCache.set(cacheKey, data);
    return data;
  }

  // 2. Fallback to English (India)
  const fallbackKey = `${FALLBACK_LOCALE}:${namespace}`;
  if (bundleCache.has(fallbackKey)) {
    const data = bundleCache.get(fallbackKey)!;
    bundleCache.set(cacheKey, data);
    return data;
  }

  const fallbackEntry = BUNDLED_RESOURCES[FALLBACK_LOCALE];
  if (fallbackEntry && fallbackEntry[namespace]) {
    const data = fallbackEntry[namespace];
    bundleCache.set(fallbackKey, data);
    bundleCache.set(cacheKey, data);
    return data;
  }

  // 3. Record missing namespace and return empty object
  fallbackManager.recordMissingKey(locale, namespace, '*');
  return {};
}

export default {
  loadNamespaceTranslations,
  INITIAL_STATIC_RESOURCES
};
