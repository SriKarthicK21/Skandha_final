// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — AIG-DLP-1 MASTER REGRESSION RUNNER
// Path: tests/ai-guardian/aig-dlp-1-regression-all.ts
//
// Executes all 8 pre-existing Gate 3b/AIG-DLP suites and all 7 new AIG-DLP-1
// workstream suites, capturing test counts, execution times, and exit codes.
// ============================================================================

import { spawnSync } from 'child_process';
import path from 'path';

interface SuiteResult {
  suiteName: string;
  category: 'PRE_EXISTING' | 'WORKSTREAM_REMEDIATION' | 'AIG_DLP_1_1_VERIFICATION';
  status: 'PASS' | 'FAIL';
  exitCode: number;
  durationMs: number;
  stdout: string;
  stderr: string;
}

const SUITES: { name: string; category: 'PRE_EXISTING' | 'WORKSTREAM_REMEDIATION' | 'AIG_DLP_1_1_VERIFICATION'; useNodeTest?: boolean }[] = [
  // 8 Pre-existing regression suites
  { name: 'ai-context-and-docx-tenant.test.ts', category: 'PRE_EXISTING' },
  { name: 'iso42001-title-consistency.test.ts', category: 'PRE_EXISTING' },
  { name: 'isolation-ai-paths.test.ts', category: 'PRE_EXISTING' },
  { name: 'no-ai-content-in-logs.test.ts', category: 'PRE_EXISTING' },
  { name: 'no-fabricated-enforcement.test.ts', category: 'PRE_EXISTING' },
  { name: 'persistence-tenant-isolation.test.ts', category: 'PRE_EXISTING' },
  { name: 'tenant-db-guard.test.ts', category: 'PRE_EXISTING' },
  { name: 'tenant-stream-isolation.test.ts', category: 'PRE_EXISTING' },

  // 7 Workstream Remediation & Verification Suites (AIG-DLP-1)
  { name: 'ws1-telemetry-containment.test.ts', category: 'WORKSTREAM_REMEDIATION', useNodeTest: true },
  { name: 'ws2-tenant-isolation.test.ts', category: 'WORKSTREAM_REMEDIATION' },
  { name: 'ws3-cryptographic-architecture.test.ts', category: 'WORKSTREAM_REMEDIATION' },
  { name: 'ws4-payload-privacy.test.ts', category: 'WORKSTREAM_REMEDIATION', useNodeTest: true },
  { name: 'ws5-persistence-cache.test.ts', category: 'WORKSTREAM_REMEDIATION' },
  { name: 'ws6-database-rehearsal.test.ts', category: 'WORKSTREAM_REMEDIATION' },
  { name: 'ws7-activation-lock.test.ts', category: 'WORKSTREAM_REMEDIATION' },

  // 2 Independent Security Verification Suites (AIG-DLP-1.1)
  { name: 'ws1-webhook-security.test.ts', category: 'AIG_DLP_1_1_VERIFICATION' },
  { name: 'ws3-activation-lock-multiprocess.test.ts', category: 'AIG_DLP_1_1_VERIFICATION' },
];

async function runAll() {
  console.log('==============================================================================');
  console.log('SKANDA ENTERPRISE AI GUARDIAN — MASTER REGRESSION & VERIFICATION HARNESS');
  console.log(`Starting execution of ${SUITES.length} test suites...`);
  console.log('==============================================================================\n');

  const results: SuiteResult[] = [];
  let allPassed = true;

  for (const suite of SUITES) {
    const filePath = `tests/ai-guardian/${suite.name}`;
    process.stdout.write(`[RUNNING] ${suite.name.padEnd(42)} ... `);

    const startTime = Date.now();
    const isWindows = process.platform === 'win32';
    const cmd = isWindows ? 'npx.cmd' : 'npx';

    const args = suite.useNodeTest ? ['tsx', '--test', filePath] : ['tsx', filePath];
    const child = spawnSync('npx', args, {
      cwd: process.cwd(),
      encoding: 'utf8',
      shell: true,
      env: { ...process.env, NODE_ENV: 'test' },
      maxBuffer: 10 * 1024 * 1024,
    });

    const durationMs = Date.now() - startTime;
    const passed = child.status === 0;

    if (passed) {
      console.log(`\x1b[32mPASS\x1b[0m (${durationMs}ms)`);
      results.push({
        suiteName: suite.name,
        category: suite.category,
        status: 'PASS',
        exitCode: 0,
        durationMs,
        stdout: child.stdout,
        stderr: child.stderr,
      });
    } else {
      console.log(`\x1b[31mFAIL\x1b[0m (exit ${child.status}, ${durationMs}ms)`);
      console.error(child.stderr || child.stdout);
      allPassed = false;
      results.push({
        suiteName: suite.name,
        category: suite.category,
        status: 'FAIL',
        exitCode: child.status ?? 1,
        durationMs,
        stdout: child.stdout,
        stderr: child.stderr,
      });
    }
  }

  console.log('\n==============================================================================');
  console.log('MASTER REGRESSION SUMMARY');
  console.log('==============================================================================');

  const preExistingPassed = results.filter((r) => r.category === 'PRE_EXISTING' && r.status === 'PASS').length;
  const preExistingTotal = results.filter((r) => r.category === 'PRE_EXISTING').length;
  const wsPassed = results.filter((r) => r.category === 'WORKSTREAM_REMEDIATION' && r.status === 'PASS').length;
  const wsTotal = results.filter((r) => r.category === 'WORKSTREAM_REMEDIATION').length;
  const vPassed = results.filter((r) => r.category === 'AIG_DLP_1_1_VERIFICATION' && r.status === 'PASS').length;
  const vTotal = results.filter((r) => r.category === 'AIG_DLP_1_1_VERIFICATION').length;

  console.log(`Pre-existing Suites:     ${preExistingPassed}/${preExistingTotal} PASSED`);
  console.log(`Workstream Remediation:  ${wsPassed}/${wsTotal} PASSED`);
  console.log(`Independent Verification:${vPassed}/${vTotal} PASSED`);
  console.log(`Total Suites:            ${results.filter((r) => r.status === 'PASS').length}/${results.length} PASSED`);
  console.log('==============================================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runAll().catch((err) => {
  console.error('Fatal harness error:', err);
  process.exit(1);
});
