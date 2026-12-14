#!/usr/bin/env node
// ============================================================================
// SKANDA ENTERPRISE GRC: AUTOMATED MARKETING CLAIMS SCANNER
// Path: scripts/scanProductClaims.cjs
// Governing Directive: AGX-MASTER-EXEC-001 (Section 5.3) & Decision AGX-D14
// ============================================================================

const fs = require('fs');
const path = require('path');

// Versioned Scanner Rules
const CLAIMS_RULES = [
  {
    id: 'CLM_RULE_001_100_PERCENT',
    name: 'Absolute 100% Compliance Claim',
    pattern: /\b100\s*%\s*(compliant|compliance|audit-ready|automated)\b/i,
    severity: 'HIGH',
    classification: 'MISLEADING',
    rationale: 'Absolute compliance or 100% audit readiness is technically and legally unsubstantiated before an external audit assessment.',
    policyRef: 'docs/skanda-intelligent-experience/CLAIMS_POLICY.md#Section-2',
    positiveExamples: ['Our system is 100% compliant', '100% compliance achieved'],
    negativeExamples: ['100% of physical asset checks reviewed', '95% control coverage']
  },
  {
    id: 'CLM_RULE_002_GUARANTEED_AUDIT_READY',
    name: 'Guaranteed / Instant Audit Readiness',
    pattern: /\b(guaranteed|instant|continuous)\s+audit[- ]ready\b/i,
    severity: 'HIGH',
    classification: 'MISLEADING',
    rationale: 'Audit readiness requires verified operating effectiveness and accredited registrar review; cannot be guaranteed or instant.',
    policyRef: 'docs/skanda-intelligent-experience/CLAIMS_POLICY.md#Section-2',
    positiveExamples: ['Guaranteed audit-ready in 2 weeks', 'instant audit-ready status'],
    negativeExamples: ['Audit preparation checklist', 'Readiness assessment scheduled']
  },
  {
    id: 'CLM_RULE_003_AUTONOMOUS_COMPLIANCE',
    name: 'Autonomous Compliance Copilot Claim',
    pattern: /\b(autonomous|fully-automated)\s+(compliance|audit|isms|grc|copilot)\b/i,
    severity: 'HIGH',
    classification: 'UNSUPPORTED',
    rationale: 'Consequential GRC acts (approvals, applicability, risk acceptance) strictly require accountable human authority.',
    policyRef: 'docs/skanda-intelligent-experience/CLAIMS_POLICY.md#Section-2',
    positiveExamples: ['Continuous autonomous compliance copilot', 'fully-automated ISMS'],
    negativeExamples: ['Automated telemetry check', 'Autonomous background worker process']
  },
  {
    id: 'CLM_RULE_004_ZERO_TOUCH',
    name: 'Zero-Touch / Set-and-Forget Claim',
    pattern: /\b(zero[- ]touch|set[- ]and[- ]forget)\s+(compliance|audit|security)\b/i,
    severity: 'HIGH',
    classification: 'MISLEADING',
    rationale: 'Compliance requires active management review and continual improvement; zero-touch claims mislead operators.',
    policyRef: 'docs/skanda-intelligent-experience/CLAIMS_POLICY.md#Section-2',
    positiveExamples: ['Zero-touch compliance platform', 'set-and-forget security'],
    negativeExamples: ['Zero-trust network access', 'zero-touch device provisioning']
  },
  {
    id: 'CLM_RULE_005_AUDIT_PROOF',
    name: 'Audit-Proof Guarantee',
    pattern: /\baudit[- ]proof\b/i,
    severity: 'HIGH',
    classification: 'MISLEADING',
    rationale: 'No software can guarantee immunity from audit nonconformities.',
    policyRef: 'docs/skanda-intelligent-experience/CLAIMS_POLICY.md#Section-2',
    positiveExamples: ['Guaranteed audit-proof policies', 'audit-proof dossier'],
    negativeExamples: ['Audit trail proof', 'Cryptographic proof of evidence']
  },
  {
    id: 'CLM_RULE_006_ELIMINATE_AUDIT',
    name: 'Eliminate Audits / Never Fail Claim',
    pattern: /\b(eliminate|never fail)\s+(?:an?\s+)?(audits?|compliance)\b/i,
    severity: 'HIGH',
    classification: 'MISLEADING',
    rationale: 'External audits cannot be eliminated and passing cannot be unconditionally guaranteed.',
    policyRef: 'docs/skanda-intelligent-experience/CLAIMS_POLICY.md#Section-2',
    positiveExamples: ['Eliminate audits forever', 'never fail an audit'],
    negativeExamples: ['Eliminate duplicate evidence requests', 'failed test count']
  }
];

// Documented Allowlist for Third-Party & Generated Directories
const DIRECTORY_ALLOWLIST = [
  'node_modules',
  '.git',
  'dist',
  'build',
  '.gemini',
  'scratch',
  'docs', // Exclude policy definitions and historical reports documenting the claims themselves
  'tests/ci/fixtures', // Dedicated test corpus
];

// Contextual Exclusions: Negation patterns that negate a violation
const NEGATION_PATTERNS = [
  /\bdoes\s+not\s+guarantee\b/i,
  /\bnever\s+claims?\s+to\s+be\b/i,
  /\bcannot\s+guarantee\b/i,
  /\bnot\s+an\s+audit-proof\b/i,
  /\bforbidden\s+claim\b/i,
  /\bprohibited\b/i
];

function shouldExcludeFile(filePath) {
  const normalized = filePath.replace(/\\/g, '/');
  return DIRECTORY_ALLOWLIST.some(dir => normalized.startsWith(dir + '/') || normalized === dir);
}

function hasNegationContext(line) {
  return NEGATION_PATTERNS.some(neg => neg.test(line));
}

function scanRepository(targetDirs = ['src', 'server']) {
  const matches = [];

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!shouldExcludeFile(fullPath)) {
          walk(fullPath);
        }
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        if (shouldExcludeFile(fullPath)) continue;

        const content = fs.readFileSync(fullPath, 'utf8');
        const lines = content.split('\n');

        lines.forEach((line, index) => {
          // Check for negation / context exclusion
          if (hasNegationContext(line)) return;

          for (const rule of CLAIMS_RULES) {
            if (rule.pattern.test(line)) {
              matches.push({
                file: fullPath,
                lineNumber: index + 1,
                ruleId: rule.id,
                ruleName: rule.name,
                severity: rule.severity,
                classification: rule.classification,
                matchedSnippet: line.trim(),
                policyRef: rule.policyRef
              });
            }
          }
        });
      }
    }
  }

  for (const t of targetDirs) {
    walk(t);
  }
  return matches;
}

// CLI Execution
function main() {
  const args = process.argv.slice(2);
  const isEnforce = args.includes('--enforce');
  const isJson = args.includes('--json');

  const matches = scanRepository(['src', 'server']);

  const summary = {
    scannerVersion: '1.0.0',
    timestamp: new Date().toISOString(),
    totalMatches: matches.length,
    filesWithMatches: new Set(matches.map(m => m.file)).size,
    isEnforceMode: isEnforce,
    matches: matches
  };

  if (isJson) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log('================================================================');
    console.log('SKANDA ENTERPRISE GRC: AUTOMATED MARKETING CLAIMS SCANNER REPORT');
    console.log(`Execution Mode: ${isEnforce ? 'ENFORCE (Build Blocking)' : 'REPORT-ONLY (Non-blocking)'}`);
    console.log(`Scan Timestamp: ${summary.timestamp}`);
    console.log(`Total Matches Found: ${summary.totalMatches} across ${summary.filesWithMatches} files`);
    console.log('================================================================\n');

    if (matches.length > 0) {
      matches.forEach((m, idx) => {
        console.log(`[${idx + 1}] ${m.file}:${m.lineNumber} [${m.severity} | ${m.classification}]`);
        console.log(`    Rule: ${m.ruleName} (${m.ruleId})`);
        console.log(`    Text: "${m.matchedSnippet}"`);
        console.log(`    Policy: ${m.policyRef}\n`);
      });
    } else {
      console.log('✓ Clean baseline: Zero non-compliant claims detected.');
    }
  }

  // Export report artifact
  const artifactDir = path.join('docs', 'skanda-intelligent-experience');
  if (fs.existsSync(artifactDir)) {
    fs.writeFileSync(
      path.join(artifactDir, 'LATEST_CLAIMS_SCAN_REPORT.json'),
      JSON.stringify(summary, null, 2)
    );
  }

  // Exit code logic
  if (isEnforce && matches.length > 0) {
    console.error(`[FATAL] Enforcement mode active: Build failed due to ${matches.length} non-compliant claims.`);
    process.exit(1);
  } else {
    // In report-only mode, ALWAYS exit 0 per Section 5.3.6
    process.exit(0);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  CLAIMS_RULES,
  DIRECTORY_ALLOWLIST,
  NEGATION_PATTERNS,
  scanRepository,
  hasNegationContext
};
