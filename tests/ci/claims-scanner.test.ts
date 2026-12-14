// ============================================================================
// SKANDA ENTERPRISE GRC: CLAIMS SCANNER VERIFICATION SUITE
// Path: tests/ci/claims-scanner.test.ts
// Governing Directive: AGX-MASTER-EXEC-001 (Section 5.3) & Decision AGX-D14
// ============================================================================

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const {
  CLAIMS_RULES,
  DIRECTORY_ALLOWLIST,
  hasNegationContext
} = require('../../scripts/scanProductClaims.cjs');

function assert(condition, message) {
  if (!condition) {
    throw new Error(`[ASSERTION FAILED] ${message}`);
  }
}

function runSuite() {
  console.log('================================================================');
  console.log('SKANDA AGX-1: Automated Claims Scanner Verification Suite');
  console.log('================================================================\n');

  // ─── 1. Rule Definitions & Schema Integrity ───────────────────────────
  console.log('── 1. Scanner Rules Integrity ──');
  assert(CLAIMS_RULES.length === 6, `Expected 6 rules, received ${CLAIMS_RULES.length}`);
  CLAIMS_RULES.forEach(r => {
    assert(!!r.id, 'Rule missing id');
    assert(!!r.name, `Rule ${r.id} missing name`);
    assert(r.pattern instanceof RegExp, `Rule ${r.id} pattern is not RegExp`);
    assert(r.severity === 'HIGH' || r.severity === 'MEDIUM', `Rule ${r.id} invalid severity`);
    assert(Array.isArray(r.positiveExamples) && r.positiveExamples.length > 0, `Rule ${r.id} missing positive examples`);
    assert(Array.isArray(r.negativeExamples) && r.negativeExamples.length > 0, `Rule ${r.id} missing negative examples`);
  });
  console.log('  ✓ All 6 rules have valid schema, patterns, and labelled examples');

  // ─── 2. Labelled Corpus Accuracy (Precision & Recall) ─────────────────
  console.log('\n── 2. Labelled Corpus Accuracy Testing ──');
  let truePositives = 0;
  let falseNegatives = 0;
  let trueNegatives = 0;
  let falsePositives = 0;

  CLAIMS_RULES.forEach(rule => {
    // Test positive examples (Should match)
    rule.positiveExamples.forEach(pos => {
      if (rule.pattern.test(pos)) {
        truePositives++;
      } else {
        falseNegatives++;
        console.error(`  [FALSE NEGATIVE] Rule ${rule.id} failed to match: "${pos}"`);
      }
    });

    // Test negative examples (Should NOT match)
    rule.negativeExamples.forEach(neg => {
      if (!rule.pattern.test(neg)) {
        trueNegatives++;
      } else {
        falsePositives++;
        console.error(`  [FALSE POSITIVE] Rule ${rule.id} incorrectly matched: "${neg}"`);
      }
    });
  });

  const precision = truePositives / (truePositives + falsePositives);
  const recall = truePositives / (truePositives + falseNegatives);

  console.log(`  True Positives: ${truePositives} | False Negatives: ${falseNegatives}`);
  console.log(`  True Negatives: ${trueNegatives} | False Positives: ${falsePositives}`);
  console.log(`  Precision: ${(precision * 100).toFixed(1)}% | Recall: ${(recall * 100).toFixed(1)}%`);

  assert(falseNegatives === 0, 'Scanner had false negatives on labelled corpus');
  assert(falsePositives === 0, 'Scanner had false positives on labelled corpus');
  assert(precision === 1.0, 'Precision must be 100% on labelled corpus');
  assert(recall === 1.0, 'Recall must be 100% on labelled corpus');
  console.log('  ✓ 100% Precision and 100% Recall achieved on labelled corpus');

  // ─── 3. Context-Aware Negation Handling ───────────────────────────────
  console.log('\n── 3. Context-Aware Negation Exclusions ──');
  const negationCases = [
    'Our platform does not guarantee 100% compliance without an audit.',
    'Skanda never claims to be 100% compliant.',
    'This report is not an audit-proof guarantee.',
    'We cannot guarantee instant audit-ready status.',
    'Forbidden claim: autonomous compliance copilot.'
  ];

  negationCases.forEach(negCase => {
    assert(hasNegationContext(negCase), `Failed to detect negation in: "${negCase}"`);
  });
  console.log('  ✓ Contextual negation statements correctly excluded from violation counts');

  // ─── 4. Documented Directory Allowlist ─────────────────────────────────
  console.log('\n── 4. Allowlist Verification ──');
  assert(DIRECTORY_ALLOWLIST.includes('node_modules'), 'Allowlist must include node_modules');
  assert(DIRECTORY_ALLOWLIST.includes('docs'), 'Allowlist must include docs to avoid self-flagging policy');
  assert(DIRECTORY_ALLOWLIST.includes('dist'), 'Allowlist must include dist');
  console.log('  ✓ Documented directory allowlist verified');

  console.log('\n================================================================');
  console.log('Results: All Claims Scanner Verification Assertions Passed');
  console.log('================================================================\n');
}

runSuite();
