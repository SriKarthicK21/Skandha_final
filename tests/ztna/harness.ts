// Minimal sequential test harness with per-test PASS/FAIL reporting and a non-zero
// exit code on any failure.
type Fn = () => void | Promise<void>;
const tests: Array<{ name: string; fn: Fn }> = [];
export function test(name: string, fn: Fn) { tests.push({ name, fn }); }

export async function run(suite: string): Promise<void> {
  let passed = 0;
  const failures: string[] = [];
  console.log(`\n=== ${suite} ===`);
  for (const t of tests) {
    try {
      await t.fn();
      passed++;
      console.log(`  PASS  ${t.name}`);
    } catch (err: any) {
      failures.push(t.name);
      console.log(`  FAIL  ${t.name}\n        ${String(err?.stack || err).split('\n').slice(0, 4).join('\n        ')}`);
    }
  }
  console.log(`--- ${suite}: ${passed}/${tests.length} passed, ${failures.length} failed ---`);
  console.log(`RESULT_JSON ${JSON.stringify({ suite, total: tests.length, passed, failed: failures.length })}`);
  if (failures.length) process.exitCode = 1;
  // Allow pending handles (e.g. HTTP server) to be closed by the suite; force exit as a backstop.
  setTimeout(() => process.exit(process.exitCode ?? 0), 50).unref();
}
