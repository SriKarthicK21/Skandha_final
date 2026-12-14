// ============================================================================
// SKANDA ENTERPRISE GRC: MULTILINGUAL & LOCALIZATION TEST SUITE
// Path: tests/multilingual-localization-engine.test.ts
// ============================================================================

import { strict as assert } from 'assert';
import { SUPPORTED_LOCALES, SUPPORTED_COUNTRIES, getLocaleMetadata, getCountryConfig } from '../src/i18n/localeRegistry';
import { resolveActiveLocale, isValidLocale } from '../src/i18n/languageDetector';
import { formatCurrency, formatDate, formatDateTime, formatNumber, formatPercent, formatRelativeTime } from '../src/i18n/formatters';
import { isRtlLocale, applyDocumentDirection } from '../src/i18n/directionManager';
import { fallbackManager } from '../src/i18n/fallbackManager';
import { GRC_GLOSSARY_REGISTRY, getGlossaryTerm, searchGlossary } from '../src/i18n/glossaryRegistry';
import { DynamicContentTranslationService } from '../src/i18n/dynamicTranslationService';
import { SupportedLocale } from '../src/types/i18n';

let passed = 0;
let failed = 0;
const failures: string[] = [];

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err: any) {
    failed++;
    failures.push(`✗ ${name}: ${err.message}`);
    console.log(`  ✗ ${name}: ${err.message}`);
  }
}

function section(title: string) {
  console.log(`\n── ${title} ──`);
}

console.log('================================================================');
console.log('SKANDA Enterprise Multilingual & Localization Engine Test Suite');
console.log('Target Markets: India (IN) | Singapore (SG) | Philippines (PH)');
console.log('================================================================');

// ─── 1. Locale & Country Registry Integrity ──────────────────────────────────
section('1. Locale & Country Registry Integrity');

test('Registry contains all 17 required global locales', () => {
  const expectedLocales: SupportedLocale[] = [
    'en-IN', 'ta-IN', 'hi-IN',
    'en-US',
    'en-GB',
    'de-DE',
    'en-PH', 'fil-PH',
    'en-SG', 'zh-SG', 'ms-SG', 'ta-SG',
    'ja-JP',
    'en-NG', 'ha-NG', 'yo-NG', 'ig-NG'
  ];
  for (const loc of expectedLocales) {
    assert.ok(SUPPORTED_LOCALES[loc], `Missing locale ${loc}`);
    assert.strictEqual(SUPPORTED_LOCALES[loc].code, loc);
    assert.ok(SUPPORTED_LOCALES[loc].nativeName.length > 0, `Missing nativeName for ${loc}`);
    assert.ok(SUPPORTED_LOCALES[loc].flag.length > 0, `Missing flag for ${loc}`);
  }
});

test('Country configurations exist for all 8 sovereign jurisdictions', () => {
  const expectedCountries = ['IN', 'US', 'GB', 'DE', 'PH', 'SG', 'JP', 'NG'];
  for (const cc of expectedCountries) {
    const config = getCountryConfig(cc);
    assert.strictEqual(config.countryCode, cc, `Country code mismatch for ${cc}`);
    assert.ok(config.defaultCurrency.length >= 3, `Default currency missing for ${cc}`);
    assert.ok(config.defaultTimezone.length > 0, `Default timezone missing for ${cc}`);
    assert.ok(config.availableLocales.length > 0, `Available locales missing for ${cc}`);
  }

  // Deep checks on specific jurisdictions
  const deConfig = getCountryConfig('DE');
  assert.strictEqual(deConfig.defaultCurrency, 'EUR');
  assert.ok(deConfig.availableLocales.includes('de-DE'));

  const jpConfig = getCountryConfig('JP');
  assert.strictEqual(jpConfig.defaultCurrency, 'JPY');
  assert.ok(jpConfig.availableLocales.includes('ja-JP'));

  const ngConfig = getCountryConfig('NG');
  assert.strictEqual(ngConfig.defaultCurrency, 'NGN');
  assert.ok(ngConfig.availableLocales.includes('yo-NG'));
});

// ─── 2. Preference Hierarchy & Independence Principle ───────────────────────
section('2. Preference Hierarchy & Independence Principle');

test('User explicit preference overrides organization default and platform default', () => {
  const resolved = resolveActiveLocale('ta-IN', 'en-SG');
  assert.strictEqual(resolved, 'ta-IN', 'User preference must take highest priority');
});

test('Organization default applies when user has no explicit preference', () => {
  const resolved = resolveActiveLocale(null, 'fil-PH');
  assert.strictEqual(resolved, 'fil-PH', 'Tenant default must apply when user preference is absent');
});

test('Platform fallback (en-IN) applies when neither user nor tenant preference is set', () => {
  const resolved = resolveActiveLocale(null, null);
  assert.strictEqual(resolved, 'en-IN', 'Platform default must apply as last resort');
});

test('Language is never restricted by country (Singapore user can select Tamil/Malay/Hindi)', () => {
  assert.ok(isValidLocale('ta-SG'));
  assert.ok(isValidLocale('zh-SG'));
  assert.ok(isValidLocale('ms-SG'));
  assert.ok(isValidLocale('hi-IN'));
});

// ─── 3. Financial Integrity & Regional Formatters ────────────────────────────
section('3. Financial Integrity & Regional Formatters');

test('formatCurrency renders correct symbol without modifying raw number', () => {
  const rawAmount = 2500000.75;
  const formattedINR = formatCurrency(rawAmount, 'INR', 'en-IN');
  const formattedSGD = formatCurrency(rawAmount, 'SGD', 'en-SG');
  const formattedPHP = formatCurrency(rawAmount, 'PHP', 'en-PH');
  const formattedEUR = formatCurrency(rawAmount, 'EUR', 'de-DE');
  const formattedJPY = formatCurrency(rawAmount, 'JPY', 'ja-JP');
  const formattedGBP = formatCurrency(rawAmount, 'GBP', 'en-GB');

  assert.ok(formattedINR.includes('₹') || formattedINR.includes('INR'), 'INR formatted incorrectly');
  assert.ok(formattedSGD.includes('$') || formattedSGD.includes('SGD'), 'SGD formatted incorrectly');
  assert.ok(formattedPHP.includes('₱') || formattedPHP.includes('PHP'), 'PHP formatted incorrectly');
  assert.ok(formattedEUR.includes('€') || formattedEUR.includes('EUR'), 'EUR formatted incorrectly');
  assert.ok(formattedJPY.includes('￥') || formattedJPY.includes('¥') || formattedJPY.includes('JPY'), 'JPY formatted incorrectly');
  assert.ok(formattedGBP.includes('£') || formattedGBP.includes('GBP'), 'GBP formatted incorrectly');
  assert.strictEqual(rawAmount, 2500000.75, 'Raw amount must not be mutated');
});

test('formatDate and formatDateTime format timestamps cleanly', () => {
  const timestamp = '2026-09-15T10:30:00Z';
  const formattedDate = formatDate(timestamp, 'en-IN');
  assert.ok(formattedDate.length > 0 && formattedDate !== '—');

  const formattedTime = formatDateTime(timestamp, 'en-SG');
  assert.ok(formattedTime.length > 0 && formattedTime !== '—');
});

test('formatPercent and formatNumber format accurately', () => {
  assert.strictEqual(formatPercent(0.95), '95%');
  assert.strictEqual(formatPercent(0.95, 'en-IN', 1), '95.0%');
  assert.strictEqual(formatNumber(1000, 'en-IN'), '1,000');
});

// ─── 4. GRC Cybersecurity Glossary & Preserved Standards ─────────────────────
section('4. GRC Cybersecurity Glossary & Preserved Standards');

test('Immutable ISO and regulatory standard identifiers are preserved identically', () => {
  const iso27001 = getGlossaryTerm('iso_27001_title');
  assert.ok(iso27001, 'ISO 27001 term missing');
  assert.strictEqual(iso27001.isImmutableStandardId, true);
  assert.ok(iso27001.ta.includes('ISO/IEC 27001:2022'));
  assert.ok(iso27001.hi.includes('ISO/IEC 27001:2022'));
  assert.ok(iso27001.zh.includes('ISO/IEC 27001:2022'));

  const soa = getGlossaryTerm('soa_term');
  assert.ok(soa, 'SoA term missing');
  assert.ok(soa.ta.includes('SoA') && soa.hi.includes('SoA') && soa.zh.includes('SoA'));

  const capa = getGlossaryTerm('capa_term');
  assert.ok(capa, 'CAPA term missing');
  assert.ok(capa.ta.includes('CAPA') && capa.hi.includes('CAPA'));
});

test('Glossary search finds terms across languages', () => {
  const results = searchGlossary('கட்டுப்பாடு');
  assert.ok(results.length > 0, 'Tamil search failed in glossary');

  const isoResults = searchGlossary('ISO/IEC');
  assert.ok(isoResults.length >= 3, 'ISO search failed');
});

// ─── 5. Dynamic Content Translation & Approval Lifecycle ─────────────────────
section('5. Dynamic Content Translation & Approval Lifecycle');

test('Dynamic translation creates immutable versioned record without overwriting original', () => {
  const originalText = 'Access control policy requiring multi-factor authentication for all cloud console logins.';
  const record = DynamicContentTranslationService.saveTranslation(
    'tenant_test',
    {
      tenantId: 'tenant_test',
      entityId: 'pol_access_control_01',
      entityType: 'POLICY',
      sourceLanguage: 'en-IN',
      targetLanguage: 'ta-IN',
      originalContent: originalText,
      translatedContent: 'அணுகல் கட்டுப்பாட்டுக் கொள்கை: கிளவுட் கன்சோல் உள்நுழைவுகளுக்கு பல காரணி அங்கீகாரம் கட்டாயமாகும்.',
      provider: 'local-ai-sentinel',
      status: 'IN_REVIEW'
    },
    { userId: 'usr_admin', userName: 'Admin User', userRole: 'COMPANY_ADMIN' }
  );

  assert.ok(record.id.startsWith('DTR-'));
  assert.strictEqual(record.version, 1);
  assert.strictEqual(record.status, 'IN_REVIEW');
  assert.strictEqual(record.originalContent, originalText);
  assert.strictEqual(record.approvalHistory.length, 1);
});

test('Human review approves translation and records audit log', () => {
  const reviewed = DynamicContentTranslationService.reviewTranslation(
    'tenant_test',
    'pol_access_control_01',
    DynamicContentTranslationService.getTranslations('tenant_test', 'pol_access_control_01')[0]?.id,
    'APPROVED',
    {
      userId: 'usr_ciso',
      userName: 'Arjun Mehta',
      userRole: 'COMPANY_ADMIN',
      comments: 'Vetted against ISO 27001 Annex A.5.15 access control specifications.'
    }
  );

  assert.ok(reviewed);
  assert.strictEqual(reviewed?.status, 'APPROVED');
  assert.strictEqual(reviewed?.reviewer?.userName, 'Arjun Mehta');
  assert.ok(reviewed?.approvalHistory.some(h => h.status === 'APPROVED'));
});

// ─── 6. Direction Manager & RTL Readiness ────────────────────────────────────
section('6. Direction Manager & RTL Readiness');

test('Ltr locales return false for isRtlLocale', () => {
  assert.strictEqual(isRtlLocale('en-IN'), false);
  assert.strictEqual(isRtlLocale('ta-IN'), false);
  assert.strictEqual(isRtlLocale('zh-SG'), false);
});

test('Arabic RTL is recognized by direction manager for future-ready readiness', () => {
  assert.strictEqual(isRtlLocale('ar-SA'), true);
  assert.strictEqual(isRtlLocale('ar-AE'), true);
});

// ─── 7. Fallback Manager Telemetry ───────────────────────────────────────────
section('7. Fallback Manager Telemetry');

test('Fallback manager records missing keys without throwing', () => {
  fallbackManager.clear();
  fallbackManager.recordMissingKey('ta-IN', 'governance', 'custom_key_test', 'Default Value');
  const missing = fallbackManager.getMissingKeys();
  assert.strictEqual(missing.length, 1);
  assert.strictEqual(missing[0].key, 'custom_key_test');
  fallbackManager.clear();
});

// ─────────────────────────────────────────────────────────────────────────────
console.log('\n================================================================');
console.log(`Results: ${passed} Passed, ${failed} Failed`);
console.log('================================================================');

if (failed > 0) {
  process.exit(1);
}
