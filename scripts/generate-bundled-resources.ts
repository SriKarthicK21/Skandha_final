// ============================================================================
// SKANDA ENTERPRISE GRC: GENERATOR FOR BUNDLED RESOURCES
// Path: scripts/generate-bundled-resources.ts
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

function generate() {
  const imports: string[] = [];
  const localeBlocks: string[] = [];

  for (const locale of LOCALES) {
    const safeLoc = locale.replace('-', '_');
    const nsEntries: string[] = [];

    for (const ns of NAMESPACES) {
      const varName = `${safeLoc}_${ns}`;
      imports.push(`import ${varName} from '../locales/${locale}/${ns}.json';`);
      nsEntries.push(`    ${ns}: ${varName}`);
    }

    localeBlocks.push(`  '${locale}': {\n${nsEntries.join(',\n')}\n  }`);
  }

  const fileContent = `// ============================================================================
// SKANDA ENTERPRISE GRC: STATICALLY BUNDLED TRANSLATION RESOURCES
// Path: src/i18n/bundledResources.ts
// Generated automatically - covers all 9 locales across all 18 namespaces
// ============================================================================

${imports.join('\n')}

export const BUNDLED_RESOURCES: Record<string, Record<string, Record<string, any>>> = {
${localeBlocks.join(',\n')}
};

export default BUNDLED_RESOURCES;
`;

  const outputPath = path.resolve(process.cwd(), 'src/i18n/bundledResources.ts');
  fs.writeFileSync(outputPath, fileContent, 'utf-8');
  console.log(`Successfully generated bundledResources.ts with ${LOCALES.length} locales and ${NAMESPACES.length} namespaces (${LOCALES.length * NAMESPACES.length} total bundles).`);
}

generate();
