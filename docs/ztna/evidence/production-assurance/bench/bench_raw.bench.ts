// SCRATCH COPY of tests/ztna-decision-latency.bench.ts with raw-latency output only (BENCH_RAW_OUT). Not part of any delta.
// ============================================================================
// SKANDA ZTNA — LIVE EVALUATION LATENCY BENCH (P1 item 7, Phase 1 / Phase 8)
// Fixed synthetic corpus on a disposable database. Lab result, not production.
// Usage: BENCH_OUT=<file> BENCH_RUNS=5 BENCH_N=2000 npx tsx tests/ztna-decision-latency.bench.ts
// ============================================================================
import './ztna/env.js';
import fs from 'fs';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, ALLOW_MANAGED_RULE } from './ztna/helpers.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
if (process.env.BENCH_EXPLAIN === '1') await import('../server/services/ztna/decision/ZtnaDecisionExplanationService.js'); // registers the async explanation hook
if (process.env.BENCH_LEDGER === '1') await import('../server/services/audit/registerDurableAudit.js');
const withSchema = process.env.BENCH_SCHEMA === '1';

const RUNS = Number(process.env.BENCH_RUNS || 5);
const N = Number(process.env.BENCH_N || 2000);
const pct = (a: number[], p: number) => a[Math.min(a.length - 1, Math.floor((p / 100) * a.length))];

async function main() {
  const t = newTenant('bench');
  enableZtna(t);
  addIdentity(t, 'u1');
  addDevice(t, 'd1', 'u1');
  const app = addApp(t);
  for (let p = 0; p < 20; p++) {
    publishPolicy(t, [p === 0 ? app.id : '*'].concat(p === 0 ? [] : []), Array.from({ length: 5 }, (_, i) => ({ ...ALLOW_MANAGED_RULE, ruleId: `r-${p}-${i}`, priority: i, conditions: { ...ALLOW_MANAGED_RULE.conditions, allowedCountries: ['IN', 'SG'] } })));
  }
  const reqs = [
    { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'IN' },
    { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'US' },
    { tenantId: t, userId: 'ghost', applicationId: app.id, deviceId: 'd1', country: 'IN' },
  ];
  if (withSchema) (await import('../server/repositories/ZtnaDecisionRepository.js')).ztnaDecisionRepository.ensureSchema(); // item-7 indexes, triggers, generated column
  for (let i = 0; i < 200; i++) await ztnaPolicyEngine.evaluateAccess(reqs[i % 3]); // warm-up
  const runs: any[] = [];
  for (let r = 0; r < RUNS; r++) {
    const lat: number[] = [];
    const cpu0 = process.cpuUsage();
    const w0 = performance.now();
    for (let i = 0; i < N; i++) {
      const s = performance.now();
      await ztnaPolicyEngine.evaluateAccess(reqs[i % 3]);
      lat.push(performance.now() - s);
    }
    const wall = performance.now() - w0;
    const cpu = process.cpuUsage(cpu0);
    if (process.env.BENCH_RAW_OUT) fs.appendFileSync(process.env.BENCH_RAW_OUT, lat.map(x => x.toFixed(4)).join(String.fromCharCode(10)) + String.fromCharCode(10));
    lat.sort((a, b) => a - b);
    runs.push({ run: r + 1, n: N, p50: +pct(lat, 50).toFixed(3), p95: +pct(lat, 95).toFixed(3), p99: +pct(lat, 99).toFixed(3), cpuMsPerEval: +(((cpu.user + cpu.system) / 1000) / N).toFixed(4), wallMs: Math.round(wall) });
  }
  const med = (k: string) => { const v = runs.map(x => x[k]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
  const spread = (k: string) => { const v = runs.map(x => x[k]); return [Math.min(...v), Math.max(...v)]; };
  const out = {
    label: 'LAB — disposable SQLite, synthetic corpus (20 policies × 5 rules, 3 request shapes), evaluateAccess incl. decision write',
    explainHook: process.env.BENCH_EXPLAIN === '1' ? 'registered (async build on every decision)' : 'not registered', durableLedger: process.env.BENCH_LEDGER === '1', decisionIntelligenceSchema: withSchema,
    runs, median: { p50: med('p50'), p95: med('p95'), p99: med('p99'), cpuMsPerEval: med('cpuMsPerEval') },
    spread: { p50: spread('p50'), p95: spread('p95'), p99: spread('p99') },
  };
  console.log(JSON.stringify(out, null, 1));
  if (process.env.BENCH_OUT) fs.writeFileSync(process.env.BENCH_OUT, JSON.stringify(out, null, 1));
  setTimeout(() => process.exit(0), 50);
}
void main();
