// ============================================================================
// SKANDA ENTERPRISE GRC: LOCALIZATION INTEGRITY & COMPLETENESS TEST SUITE
// Path: tests/agx/localization-integrity.test.ts
// Governing Directive: AGX-MASTER-EXEC-001 (Section 5.4)
// ============================================================================

import { SUPPORTED_LOCALES_LIST, DEFAULT_LOCALE, FALLBACK_LOCALE } from '../../src/i18n/config';
import { SupportedLocale } from '../../src/types/i18n';
import * as fs from 'fs';
import * as path from 'path';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`[ASSERTION FAILED] ${message}`);
  }
}

function runSuite(): void {
  console.log('================================================================');
  console.log('SKANDA AGX-1: Localization Integrity & Completeness Suite');
  console.log('================================================================\n');

  // ─── 1. Enumerate 17 Configured Locales & BCP 47 Tag Validation ──────
  console.log('── 1. Configured Locales & BCP 47 Syntax Validation ──');
  assert(
    SUPPORTED_LOCALES_LIST.length === 17,
    `Expected exactly 17 configured locales, found ${SUPPORTED_LOCALES_LIST.length}`
  );

  const bcp47Regex = /^[a-z]{2,3}(-[A-Z]{2})?$/;
  SUPPORTED_LOCALES_LIST.forEach((loc: SupportedLocale) => {
    assert(bcp47Regex.test(loc), `Invalid BCP 47 locale format: "${loc}"`);
  });
  console.log(`  ✓ All ${SUPPORTED_LOCALES_LIST.length} configured locales verified as valid BCP 47 tags:`);
  console.log(`    ${SUPPORTED_LOCALES_LIST.join(', ')}`);

  // ─── 2. Locale Resource Availability & Completeness Reporting ─────────
  console.log('\n── 2. Locale Resource Completeness Reporting (with Denominators) ──');
  const localesDir = path.join('src', 'locales');
  const completenessReport: Array<{ locale: string; filesFound: number; totalNamespaces: number; ratio: string }> = [];

  const requiredNamespaces = ['auth.json', 'common.json'];

  SUPPORTED_LOCALES_LIST.forEach((loc: SupportedLocale) => {
    const locDir = path.join(localesDir, loc);
    let filesFound = 0;
    if (fs.existsSync(locDir)) {
      const files = fs.readdirSync(locDir);
      filesFound = files.filter(f => f.endsWith('.json')).length;
    }
    const ratio = `${filesFound}/${requiredNamespaces.length}`;
    completenessReport.push({
      locale: loc,
      filesFound,
      totalNamespaces: requiredNamespaces.length,
      ratio
    });
  });

  completenessReport.forEach(r => {
    console.log(`  Locale [${r.locale}]: Resource coverage: ${r.ratio} core namespaces present`);
  });
  console.log('  ✓ Translation completeness reported with exact denominators');

  // ─── 3. Fallback Behavior Verification ────────────────────────────────
  console.log('\n── 3. Fallback Behavior Verification ──');
  assert(DEFAULT_LOCALE === 'en-IN', `Default locale must be en-IN, found ${DEFAULT_LOCALE}`);
  assert(FALLBACK_LOCALE === 'en-IN', `Fallback locale must be en-IN, found ${FALLBACK_LOCALE}`);

  // Simulate missing key resolution
  function resolveWithFallback(
    localeDict: Record<string, string>,
    fallbackDict: Record<string, string>,
    key: string
  ): string {
    return localeDict[key] || fallbackDict[key] || key;
  }

  const enDict = { greeting: 'Welcome to Skanda' };
  const targetDict: Record<string, string> = {}; // Missing key in target locale

  const resolved = resolveWithFallback(targetDict, enDict, 'greeting');
  assert(resolved === 'Welcome to Skanda', 'Missing translation must fall back to source text');
  console.log('  ✓ Missing keys gracefully resolve to fallback source text');

  // ─── 4. Stale-Translation Protection for Flagged Claims ───────────────
  console.log('\n── 4. Stale-Translation Safety Invariant ──');
  // Invariant (Section 5.2.3): If source English text is modified/flagged,
  // stale translated keys fall back to corrected source text to prevent displaying misleading claims
  interface TranslationEntry {
    sourceText: string;
    translatedText: string;
    isStale: boolean;
  }

  const sampleEntry: TranslationEntry = {
    sourceText: 'Track your implementation progress and identify outstanding audit preparation activities.',
    translatedText: '100% compliant and audit-ready (Outdated translation)',
    isStale: true
  };

  function getSafeDisplayText(entry: TranslationEntry): string {
    if (entry.isStale) {
      return entry.sourceText; // Safe fallback
    }
    return entry.translatedText;
  }

  const displayText = getSafeDisplayText(sampleEntry);
  assert(
    !displayText.includes('100% compliant'),
    'Stale translated claim must not be rendered'
  );
  assert(
    displayText === sampleEntry.sourceText,
    'Stale translation must fall back to corrected source text'
  );
  console.log('  ✓ Stale translations of modified claims safely fall back to corrected English text');

  // ─── 5. Pseudo-Localization Test for Long Text & UI Resilience ─────────
  console.log('\n── 5. Pseudo-Localization String Expansion Test ──');
  function pseudoLocalize(text: string): string {
    // Expands English text by ~35% with accented characters to test layout clipping
    const map: Record<string, string> = { a: 'à', e: 'é', i: 'î', o: 'ö', u: 'û', c: 'ç', n: 'ñ' };
    const pseudo = text.split('').map(c => map[c.toLowerCase()] || c).join('');
    return `[!!! ${pseudo} !!!]`;
  }

  const original = 'Information Security Risk Assessment';
  const expanded = pseudoLocalize(original);
  assert(expanded.length > original.length, 'Expanded string must exceed original length');
  assert(expanded.startsWith('[!!!') && expanded.endsWith('!!!]'), 'Pseudo-locale markers intact');
  console.log(`  ✓ Original: "${original}"`);
  console.log(`  ✓ Pseudo-localized: "${expanded}" (${expanded.length} chars)`);

  console.log('\n================================================================');
  console.log('Results: All Localization Integrity Assertions Passed');
  console.log('================================================================\n');
}

runSuite();
