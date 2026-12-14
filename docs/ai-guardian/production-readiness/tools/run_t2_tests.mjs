import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';

const evidenceDir = 'docs/ai-guardian/production-readiness/evidence';
const tsxCli = path.resolve('node_modules/tsx/dist/cli.mjs');
const tscCli = path.resolve('node_modules/typescript/bin/tsc');
const dbPath = path.resolve('data/skanda.sqlite');

function fileSha256(p) {
  if (!fs.existsSync(p)) return 'MISSING';
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

const dbBefore = fileSha256(dbPath);
const startTime = new Date().toISOString();

const targets = [
  // Committed HEAD+WT baseline tests
  { group: 'HEAD+WT', file: 'tests/ai-guardian/iso42001-title-consistency.test.ts' },
  { group: 'HEAD+WT', file: 'tests/ai-guardian/no-fabricated-enforcement.test.ts' },
  { group: 'HEAD+WT', file: 'tests/ai-guardian/no-ai-content-in-logs.test.ts' },
  { group: 'HEAD+WT', file: 'tests/ai-guardian/isolation-ai-paths.test.ts' },
  { group: 'HEAD+WT', file: 'tests/ai-guardian/tenant-db-guard.test.ts' },
  { group: 'HEAD+WT', file: 'tests/ai-guardian/tenant-stream-isolation.test.ts' },
  { group: 'HEAD+WT', file: 'tests/ai-guardian/ai-context-and-docx-tenant.test.ts' },
  { group: 'HEAD+WT', file: 'tests/rbac-authorization.test.ts' },
  // WT_ONLY backend AI Guardian tests
  { group: 'WT_ONLY', file: 'tests/ai-guardian/persistence-tenant-isolation.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/ws1-telemetry-containment.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/ws1-webhook-security.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/ws2-tenant-isolation.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/ws3-activation-lock-multiprocess.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/ws3-cryptographic-architecture.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/ws5-persistence-cache.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/ws7-activation-lock.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/characterization-inc2-shared.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/device-enrollment-integration.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/telemetry-policy-integration.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/telemetry-privacy-redteam.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/local-e2e-simulation.test.ts' },
  { group: 'WT_ONLY', file: 'tests/ai-guardian/aig-dlp-1-regression-all.ts' },
  { group: 'WT_ONLY', file: 'tests/ai/gemini-adapter.test.ts' },
  // WT_ONLY Extension tests
  { group: 'WT_ONLY_EXT', file: 'extension/tests/adapters.test.ts' },
  { group: 'WT_ONLY_EXT', file: 'extension/tests/characterization.test.ts' },
  { group: 'WT_ONLY_EXT', file: 'extension/tests/cryptoIdentity.test.ts' },
  { group: 'WT_ONLY_EXT', file: 'extension/tests/domSecurity.test.ts' },
  { group: 'WT_ONLY_EXT', file: 'extension/tests/enrollmentClient.test.ts' },
  { group: 'WT_ONLY_EXT', file: 'extension/tests/manifest.test.ts' },
  { group: 'WT_ONLY_EXT', file: 'extension/tests/policyLifecycle.test.ts' },
  { group: 'WT_ONLY_EXT', file: 'extension/tests/privacy.test.ts' },
  { group: 'WT_ONLY_EXT', file: 'extension/tests/telemetryOutbox.test.ts' }
];

const results = [];
const logs = [];

for (const t of targets) {
  const t0 = Date.now();
  const proc = spawnSync(process.execPath, [tsxCli, t.file], {
    encoding: 'utf8',
    timeout: 45000,
    env: { ...process.env, NODE_ENV: 'test' }
  });
  const ms = Date.now() - t0;
  const combined = `=== [${t.group}] ${t.file} (exit=${proc.status}, ${ms}ms) ===\n${proc.stdout || ''}\n${proc.stderr || ''}\n`;
  logs.push(combined);
  results.push({
    group: t.group,
    file: t.file,
    exitCode: proc.status,
    status: proc.status === 0 ? 'PASS' : 'FAIL',
    durationMs: ms,
    summaryTail: (proc.stdout + '\n' + proc.stderr).trim().split(/\r?\n/).slice(-5).join(' | ')
  });
  console.log(`${proc.status === 0 ? 'PASS' : 'FAIL'} [${t.group}] ${t.file} (${ms}ms)`);
}

// Run typechecks (root & extension)
for (const tc of [
  { name: 'root-tsc', args: [tscCli, '--noEmit', '-p', 'tsconfig.json'] },
  { name: 'extension-tsc', args: [tscCli, '--noEmit', '-p', 'extension/tsconfig.json'] }
]) {
  const t0 = Date.now();
  const proc = spawnSync(process.execPath, ['--max-old-space-size=4096', ...tc.args], {
    encoding: 'utf8',
    timeout: 60000
  });
  const ms = Date.now() - t0;
  const combined = `=== [TYPECHECK] ${tc.name} (exit=${proc.status}, ${ms}ms) ===\n${proc.stdout || ''}\n${proc.stderr || ''}\n`;
  logs.push(combined);
  results.push({
    group: 'TYPECHECK',
    file: tc.name,
    exitCode: proc.status,
    status: proc.status === 0 ? 'PASS' : 'FAIL',
    durationMs: ms,
    summaryTail: (proc.stdout + '\n' + proc.stderr).trim().split(/\r?\n/).slice(-8).join(' | ')
  });
  console.log(`${proc.status === 0 ? 'PASS' : 'FAIL'} [TYPECHECK] ${tc.name} (${ms}ms)`);
}

const dbAfter = fileSha256(dbPath);
const logText = logs.join('\n');
const logPath = path.join(evidenceDir, 't2_test_results.txt');
fs.writeFileSync(logPath, logText, 'utf8');
const logSha256 = crypto.createHash('sha256').update(logText).digest('hex');

const summaryObj = {
  executedAt: startTime,
  finishedAt: new Date().toISOString(),
  dbBeforeSha256: dbBefore,
  dbAfterSha256: dbAfter,
  dbInvariant: dbBefore === dbAfter,
  logPath,
  logSha256,
  total: results.length,
  passed: results.filter((r) => r.status === 'PASS').length,
  failed: results.filter((r) => r.status === 'FAIL').length,
  results
};
fs.writeFileSync(path.join(evidenceDir, 't2_test_summary.json'), JSON.stringify(summaryObj, null, 2), 'utf8');
console.log('SUMMARY:', summaryObj.passed, '/', summaryObj.total, 'passed | DB invariant:', summaryObj.dbInvariant, '| LOG SHA256:', logSha256);
