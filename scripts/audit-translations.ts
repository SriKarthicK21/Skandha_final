// ============================================================================
// SKANDA ENTERPRISE GRC: COMPREHENSIVE TRANSLATION AUDIT ENGINE
// Path: scripts/audit-translations.ts
// ============================================================================

import fs from 'fs';
import path from 'path';

const LOCALES = [
  'en-IN',
  'ta-IN',
  'hi-IN',
  'en-SG',
  'zh-SG',
  'ms-SG',
  'ta-SG',
  'en-PH',
  'fil-PH'
];

const NAMESPACES = [
  'common',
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
];

interface AuditReport {
  locale: string;
  totalNamespacesExpected: number;
  namespacesPresent: number;
  totalKeysExpected: number;
  totalKeysPresent: number;
  missingKeys: Array<{ namespace: string; key: string }>;
  emptyValues: Array<{ namespace: string; key: string }>;
  coveragePercentage: number;
}

function flattenKeys(obj: any, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  if (!obj || typeof obj !== 'object') return result;

  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(result, flattenKeys(val, fullKey));
    } else {
      result[fullKey] = String(val ?? '');
    }
  }
  return result;
}

export function runTranslationAudit(): {
  localesSummary: Record<string, AuditReport>;
  namespacesSummary: Record<string, { totalKeys: number; localesCoverage: Record<string, number> }>;
} {
  const baseLocalesDir = path.resolve(process.cwd(), 'src/locales');

  // 1. First, build the canonical English (en-IN) key catalog for all namespaces
  const canonicalCatalog: Record<string, Record<string, string>> = {};

  for (const ns of NAMESPACES) {
    const enFile = path.join(baseLocalesDir, 'en-IN', `${ns}.json`);
    if (fs.existsSync(enFile)) {
      try {
        const content = JSON.parse(fs.readFileSync(enFile, 'utf-8'));
        canonicalCatalog[ns] = flattenKeys(content);
      } catch (e) {
        canonicalCatalog[ns] = {};
      }
    } else {
      canonicalCatalog[ns] = {};
    }
  }

  // Calculate total canonical keys
  let totalCanonicalKeys = 0;
  for (const ns of NAMESPACES) {
    totalCanonicalKeys += Object.keys(canonicalCatalog[ns] || {}).length;
  }

  const localesSummary: Record<string, AuditReport> = {};
  const namespacesSummary: Record<string, { totalKeys: number; localesCoverage: Record<string, number> }> = {};

  for (const ns of NAMESPACES) {
    namespacesSummary[ns] = {
      totalKeys: Object.keys(canonicalCatalog[ns] || {}).length,
      localesCoverage: {}
    };
  }

  // 2. Audit each locale
  for (const locale of LOCALES) {
    const localeDir = path.join(baseLocalesDir, locale);
    const dirExists = fs.existsSync(localeDir);

    let namespacesPresent = 0;
    let totalKeysPresent = 0;
    const missingKeys: Array<{ namespace: string; key: string }> = [];
    const emptyValues: Array<{ namespace: string; key: string }> = [];

    for (const ns of NAMESPACES) {
      const nsFile = path.join(localeDir, `${ns}.json`);
      const canonicalKeys = canonicalCatalog[ns] || {};
      const canonicalKeyCount = Object.keys(canonicalKeys).length;

      if (fs.existsSync(nsFile)) {
        namespacesPresent++;
        try {
          const content = JSON.parse(fs.readFileSync(nsFile, 'utf-8'));
          const flat = flattenKeys(content);
          let nsValidKeys = 0;

          for (const key of Object.keys(canonicalKeys)) {
            if (key in flat) {
              const val = flat[key];
              if (!val || val.trim() === '') {
                emptyValues.push({ namespace: ns, key });
              } else {
                nsValidKeys++;
                totalKeysPresent++;
              }
            } else {
              missingKeys.push({ namespace: ns, key });
            }
          }

          const nsPercent = canonicalKeyCount > 0 ? Math.round((nsValidKeys / canonicalKeyCount) * 100) : 100;
          namespacesSummary[ns].localesCoverage[locale] = nsPercent;
        } catch (e) {
          namespacesSummary[ns].localesCoverage[locale] = 0;
        }
      } else {
        namespacesSummary[ns].localesCoverage[locale] = 0;
        for (const key of Object.keys(canonicalKeys)) {
          missingKeys.push({ namespace: ns, key });
        }
      }
    }

    const coveragePercentage = totalCanonicalKeys > 0
      ? Math.round((totalKeysPresent / totalCanonicalKeys) * 100)
      : 0;

    localesSummary[locale] = {
      locale,
      totalNamespacesExpected: NAMESPACES.length,
      namespacesPresent,
      totalKeysExpected: totalCanonicalKeys,
      totalKeysPresent,
      missingKeys,
      emptyValues,
      coveragePercentage
    };
  }

  return { localesSummary, namespacesSummary };
}

// CLI Execution
console.log('Running SKANDA Global Translation Audit...\n');
const result = runTranslationAudit();

console.log('=== LOCALE COVERAGE REPORT ===');
for (const [locale, data] of Object.entries(result.localesSummary)) {
  console.log(
    `Locale: ${locale.padEnd(8)} | Coverage: ${String(data.coveragePercentage).padStart(3)}% | Keys: ${String(data.totalKeysPresent).padStart(3)}/${data.totalKeysExpected} | Namespaces: ${data.namespacesPresent}/${data.totalNamespacesExpected} | Missing: ${data.missingKeys.length}`
  );
}

console.log('\n=== NAMESPACE COVERAGE REPORT ===');
for (const [ns, data] of Object.entries(result.namespacesSummary)) {
  console.log(`Namespace: ${ns.padEnd(16)} | Total Reference Keys: ${data.totalKeys}`);
}
