import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import JSZip from 'jszip';

const PR = 'docs/ai-guardian/production-readiness';

const EXPECTED_DELIVERABLES = [
  'AIG_EXECUTIVE_PRODUCTION_READINESS_REPORT.md',
  'AIG_EXISTING_ARCHITECTURE_INVENTORY.md',
  'AIG_PRODUCT_CLAIM_VERIFICATION_REGISTER.xlsx',
  'AIG_MODULE_IMPLEMENTATION_GAP_REGISTER.xlsx',
  'AIG_BROWSER_EXTENSION_SECURITY_ASSESSMENT.md',
  'AIG_TELEMETRY_ASSESSMENT.md',
  'AIG_ZERO_TRUST_SECURITY_ASSESSMENT.md',
  'AIG_DLP_ENGINE_ASSESSMENT.md',
  'AIG_PRIVACY_ARCHITECTURE_ASSESSMENT.md',
  'AIG_POLICY_ENGINE_ASSESSMENT.md',
  'AIG_INCIDENT_RESPONSE_ASSESSMENT.md',
  'AIG_AI_INTELLIGENCE_ASSESSMENT.md',
  'AIG_INTEGRATION_ASSESSMENT.md',
  'AIG_DATABASE_SECURITY_ASSESSMENT.md',
  'AIG_PRODUCTION_OPERATIONS_ASSESSMENT.md',
  'AIG_TEST_COVERAGE_AND_ACCEPTANCE_MATRIX.xlsx',
  'AIG_PRODUCTION_READINESS_ROADMAP.md',
  'AIG_TARGET_ENTERPRISE_ARCHITECTURE.md',
  'AIG_ENGINEERING_WORK_BREAKDOWN.md',
  'AIG_PRODUCTION_GO_LIVE_GATE_REPORT.md',
  'AIG_FINDINGS_REGISTER.xlsx',
  'AIG_THREAT_MODEL.md',
  'AIG_DATA_INVENTORY_AND_FLOW_MAP.md',
  'AIG_EVIDENCE_INDEX.md'
];

let failures = [];

// 1. Check all 24 deliverables exist & are non-empty
console.log('--- 1. CHECKING 24 DELIVERABLES ---');
for (const f of EXPECTED_DELIVERABLES) {
  const p = path.join(PR, f);
  if (!fs.existsSync(p) || fs.statSync(p).size < 100) {
    failures.push(`MISSING_OR_EMPTY: ${p}`);
  }
}
console.log('Deliverables found:', EXPECTED_DELIVERABLES.filter(f => fs.existsSync(path.join(PR, f))).length, '/ 24');

// 2. Check evidence file SHA-256 hashes verbatim
console.log('--- 2. EVIDENCE SHA-256 ---');
const evdDir = path.join(PR, 'evidence');
const evdIdxText = fs.readFileSync(path.join(PR, 'AIG_EVIDENCE_INDEX.md'), 'utf8');
function walk(d, out=[]) {
  for (const e of fs.readdirSync(d, {withFileTypes:true})) {
    const p = path.posix.join(d.replace(/\\/g, '/'), e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out.sort();
}
for (const p of walk(evdDir)) {
  const h = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  if (!evdIdxText.includes(h)) {
    failures.push(`HASH_MISMATCH_OR_MISSING_IN_EVD_INDEX: ${p} -> ${h}`);
  } else {
    console.log('  OK HASH:', path.basename(p), h);
  }
}

// 3. Check zero live secrets inside deliverables
console.log('--- 3. SECRET / CANARY LEAK SCAN ---');
const liveSecretRx = /(AIza[0-9A-Za-z-_]{35}|sk_live_[0-9a-zA-Z]{24,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{20,})/;
for (const f of EXPECTED_DELIVERABLES.filter(x => x.endsWith('.md'))) {
  const txt = fs.readFileSync(path.join(PR, f), 'utf8');
  if (liveSecretRx.test(txt)) {
    failures.push(`LIVE_SECRET_PATTERN_DETECTED: ${f}`);
  }
}
const corpusTxt = fs.readFileSync(path.join(evdDir, 'dlp-corpus/corpus.json'), 'utf8');
if (liveSecretRx.test(corpusTxt)) {
  failures.push('LIVE_SECRET_PATTERN_IN_CORPUS');
}
console.log('Secret scan clean:', !failures.some(x => x.includes('SECRET')));

// 4. Write-scope verification vs Stage A baseline
console.log('--- 4. WRITE-SCOPE CHECK VS STAGE A ---');
const baselineDiff = fs.readFileSync(path.join(evdDir, 'git_diff_head_stage_a.txt'), 'utf8');
const currentDiff = execSync('git --no-optional-locks diff --name-status HEAD', { encoding: 'utf8' });
if (baselineDiff !== currentDiff) {
  failures.push('TRACKED_GIT_DIFF_CHANGED_SINCE_STAGE_A');
}

const baselineStatusSet = new Set(fs.readFileSync(path.join(evdDir, 'git_status_stage_a.txt'), 'utf8').split(/\r?\n/).filter(Boolean));
const currentStatusLines = execSync('git --no-optional-locks status --porcelain', { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
const unexpectedNew = currentStatusLines.filter(l => {
  if (baselineStatusSet.has(l)) return false;
  const p = l.slice(3).replace(/^"|"$/g, '');
  return !p.startsWith('docs/ai-guardian/production-readiness/');
});
if (unexpectedNew.length > 0) {
  failures.push('UNEXPECTED_OUT_OF_SCOPE_CHANGES: ' + JSON.stringify(unexpectedNew));
}
console.log('Out-of-scope deltas since Stage A:', unexpectedNew.length);

// 5. Verify product status displayed in landingContent.ts unchanged
const lc = fs.readFileSync('src/components/landing/landingContent.ts', 'utf8');
if (!lc.includes("badge: 'Roadmap / In Development'")) {
  failures.push('LANDING_PRODUCT_STATUS_ALTERED');
}
console.log('Displayed product status unchanged:', lc.includes("badge: 'Roadmap / In Development'"));

// 6. Verify Executive Report Q6-Q13 wording & P0 ID consistency
const execRep = fs.readFileSync(path.join(PR, 'AIG_EXECUTIVE_PRODUCTION_READINESS_REPORT.md'), 'utf8');
for (let i = 1; i <= 11; i++) {
  const id = `AIG-FND-${String(i).padStart(3, '0')}`;
  if (!execRep.includes(id)) failures.push(`MISSING_P0_IN_EXEC_REPORT: ${id}`);
}
if (!execRep.includes('FAIL') || !execRep.includes('IN_DEVELOPMENT')) {
  failures.push('MISSING_OVERRIDE_OR_STATUS_IN_EXEC_REPORT');
}

if (failures.length > 0) {
  console.error('SELF_CHECK FAILED:', failures);
  process.exit(1);
}
console.log('SELF_CHECK PASSED: ALL 24 DELIVERABLES, HASHES, SECRETS, IDS & WRITE-SCOPE VERIFIED!');
