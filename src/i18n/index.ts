// ============================================================================
// SKANDA ENTERPRISE GRC: CENTRAL I18N INSTANCE
// Path: src/i18n/index.ts
// ============================================================================

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LOCALE, FALLBACK_LOCALE, TRANSLATION_NAMESPACES } from './config';
import { INITIAL_STATIC_RESOURCES, loadNamespaceTranslations } from './translationLoader';
import { resolveActiveLocale, persistUserLocalePreference } from './languageDetector';
import { applyDocumentDirection } from './directionManager';
import { fallbackManager } from './fallbackManager';
import { SupportedLocale } from '../types/i18n';

// 1. Resolve initial active locale following the 3-tier hierarchy
const initialLocale = resolveActiveLocale();

// 2. Initialize i18next instance
i18n
  .use(initReactI18next)
  .init({
    lng: initialLocale,
    fallbackLng: FALLBACK_LOCALE,
    ns: TRANSLATION_NAMESPACES as unknown as string[],
    defaultNS: 'common',
    resources: INITIAL_STATIC_RESOURCES,
    interpolation: {
      escapeValue: false // React already escapes values safely against XSS
    },
    react: {
      useSuspense: false // Avoid abrupt layout suspense flickers
    },
    missingKeyHandler: (lngs, ns, key, fallbackValue) => {
      const activeLng = Array.isArray(lngs) ? lngs[0] : lngs;
      fallbackManager.recordMissingKey(activeLng, ns, key, fallbackValue);
    }
  });

// 3. Apply HTML attributes (dir & lang)
applyDocumentDirection(initialLocale);

// 4. Central language switch helper
export async function switchLanguage(newLocale: SupportedLocale): Promise<void> {
  if (i18n.language === newLocale) return;

  // Ensure core namespaces are in place, then change language
  await i18n.changeLanguage(newLocale);
  persistUserLocalePreference(newLocale);
  applyDocumentDirection(newLocale);

  // Dispatch custom window event for non-react listeners if needed
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('skanda-locale-changed', { detail: { locale: newLocale } }));
  }
}

export { i18n };
export default i18n;
