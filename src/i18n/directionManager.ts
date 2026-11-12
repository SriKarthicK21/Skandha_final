// ============================================================================
// SKANDA ENTERPRISE GRC: DIRECTION & RTL ENGINE
// Path: src/i18n/directionManager.ts
// ============================================================================

import { SupportedLocale, WritingDirection } from '../types/i18n';
import { getLocaleMetadata } from './localeRegistry';

/**
 * Check if the given locale is Right-To-Left (e.g., Arabic, Hebrew).
 */
export function isRtlLocale(locale: SupportedLocale | string): boolean {
  if (!locale) return false;
  // Currently supported initial locales are LTR, but engine is fully RTL-ready
  if (locale.startsWith('ar') || locale.startsWith('fa') || locale.startsWith('ur') || locale.startsWith('he')) {
    return true;
  }
  const meta = getLocaleMetadata(locale as SupportedLocale);
  return meta?.dir === 'rtl';
}

/**
 * Update document attributes (dir and lang) on locale change.
 * Ensures accessibility screen readers and CSS logical properties respond dynamically.
 */
export function applyDocumentDirection(locale: SupportedLocale): WritingDirection {
  const dir: WritingDirection = isRtlLocale(locale) ? 'rtl' : 'ltr';

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('dir', dir);
    root.setAttribute('lang', locale);

    // Apply logical classes to body for legacy CSS adaptation if needed
    if (dir === 'rtl') {
      root.classList.add('rtl-mode');
      root.classList.remove('ltr-mode');
    } else {
      root.classList.add('ltr-mode');
      root.classList.remove('rtl-mode');
    }
  }

  return dir;
}

/**
 * Returns directional class mappings for CSS utility styling (logical margins, padding, text align).
 */
export function getDirectionClasses(locale: SupportedLocale) {
  const rtl = isRtlLocale(locale);
  return {
    dir: rtl ? 'rtl' : 'ltr',
    isRtl: rtl,
    start: rtl ? 'right' : 'left',
    end: rtl ? 'left' : 'right',
    textStart: rtl ? 'text-right' : 'text-left',
    textEnd: rtl ? 'text-left' : 'text-right',
    marginStart: rtl ? 'mr-' : 'ml-',
    marginEnd: rtl ? 'ml-' : 'mr-',
    paddingStart: rtl ? 'pr-' : 'pl-',
    paddingEnd: rtl ? 'pl-' : 'pr-',
    borderStart: rtl ? 'border-r' : 'border-l',
    borderEnd: rtl ? 'border-l' : 'border-r'
  };
}
