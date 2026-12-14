// ============================================================================
// SKANDA ZTNA — DECISION INTELLIGENCE VOLUME BENCH (P1 item 7, Phase 8)
// LAB RESULT on a disposable SQLite database. History rows are INSERTED directly
// (volume test only; every functional test uses decisions produced by the real PDP).
// Usage: DI_ROWS=100000 BENCH_OUT=<file> npx tsx tests/ztna-decision-volume.bench.ts
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import fs from 'fs';
import http from 'http';
import crypto from 'crypto';
import { spawn } from 'child_process';
import express from 'express';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, mintToken } from './ztna/helpers.js';
import { sqliteManager } from '../server/db/sqliteManager.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaDecisionRepository } from '../server/repositories/ZtnaDecisionRepository.js';
import { ztnaDecisionExplanationService } from '../server/services/ztna/decision/ZtnaDecisionExplanationService.js';
import { ztnaRouter } from '../server/ztnaRoutes.js';
import { resetDecisionRateLimits } from '../server/ztnaDecisionRoutes.js';

process.env.SKANDA_ZTNA_EXPLAIN_ON_DECISION = 'off';
const ROWS = Number(process.env.DI_ROWS || 100000);
const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))].toFixed(2); };
const log = (m: string) => process.stderr.write(`[vol ${new Date().toISOString()}] ${m}\n`);
const stats = (a: number[]) => ({ n: a.length, p50: pct(a, 50), p95: pct(a, 95), p99: pct(a, 99) });

async function main() {
  const db: any = sqliteManager.getDb();
  const t = newTenant('vol'); enableZtna(t);
  addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const app = addApp(t); publishPolicy(t, [app.id]);
  ztnaDecisionRepository.ensureSchema();
  const templates = [
    await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'IN' }),
    await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'ghost', applicationId: app.id, deviceId: 'd1' }),
  ];
  // ── Insert synthetic history (30 days, 1 tenant + 1 noise tenant) ──
  const noise = newTenant('vol-noise');
  const ins = db.prepare(`INSERT INTO ztna_decisions (id, tenant_id, request_id, subject_user_id, application_id, evaluated_policy_ids, matched_policy_id, decision, decision_reasons, obligations_applied, evaluation_duration_ms, risk_snapshot, evaluated_at, record_json) VALUES (?, ?, ?, ?, ?, '[]', ?, ?, '[]', '{}', 1, '{}', ?, ?)`);
  const insR = db.prepare(`INSERT INTO ztna_decision_reasons (tenant_id, decision_id, seq, code, outcome, evaluated_at) VALUES (?, ?, ?, ?, ?, ?)`);
  const now = Date.now();
  const t0 = performance.now();
  db.exec('BEGIN');
  for (let i = 0; i < ROWS; i++) {
    const tpl = templates[i % 2];
    const id = `dec-${crypto.randomUUID()}`;
    const tenant = i % 10 === 9 ? noise : t;
    const at = new Date(now - Math.floor((i / ROWS) * 30 * 86400e3)).toISOString();
    const user = `user-${i % 500}`;
    const rec = { ...tpl, decisionId: id, tenantId: tenant, subjectUserId: user, evaluatedAt: at, correlationId: `req-${i}` };
    ins.run(id, tenant, `req-${i}`, user, app.id, tpl.policyId, tpl.decision, at, JSON.stringify(rec));
    tpl.reasonDetails!.forEach((r, s) => insR.run(tenant, id, s, r.code, r.outcome, at));
  }
  db.exec('COMMIT');
  const insertMs = performance.now() - t0;
  log(`inserted ${ROWS} rows in ${Math.round(insertMs)} ms; record bytes ≈ ${JSON.stringify(templates[0]).length}`);

  // ── Explanation generation latency (real builder, 500 decisions) ──
  const sample = ztnaDecisionRepository.listDecisions(t, { fromIso: '2000-01-01', toIso: '2999-01-01', limit: 500 });
  const gen: number[] = [];
  for (const r of sample) { const s = performance.now(); ztnaDecisionExplanationService.buildAndStore(t, r.id); gen.push(performance.now() - s); }

  log('explanations generated');
  { // Per-aggregate cost (repository level), 30-day window.
    const R: any = ztnaDecisionRepository; const f = new Date(now - 30 * 86400e3 - 60e3).toISOString(), tt = new Date(now + 60e3).toISOString();
    const per: Record<string, number> = {};
    for (const [k, fn] of Object.entries({ outcome: () => R.countByOutcome(t, f, tt), reason: () => R.countByReason(t, f, tt), policy: () => R.countByPolicy(t, f, tt), app: () => R.countByApplication(t, f, tt), trend: () => R.trend(t, f, tt, 10), risk: () => R.riskDistribution(t, f, tt), coverage: () => R.explanationCoverage(t, f, tt, 'ztna-explain-tpl/1') })) { const s0 = performance.now(); fn(); per[k] = +(performance.now() - s0).toFixed(1); }
    (globalThis as any).__perAggregateMs = per; log(`per-aggregate ms ${JSON.stringify(per)}`);
  }
  // ── HTTP retrieval ──
  const appx = express(); appx.use(express.json()); appx.use('/api/v1/ztna', ztnaRouter);
  const server = http.createServer(appx);
  await new Promise<void>(r => server.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(server.address() as any).port}/api/v1/ztna`;
  const tok = mintToken({ tenantId: t, userId: 'inv', email: 'inv@x.test', permissions: ['ztna.analyst', 'ztna.viewer'] });
  const get = async (p: string) => { const s = performance.now(); const r = await fetch(`${base}${p}`, { headers: { authorization: `Bearer ${tok}` } }); const j: any = await r.json(); if (r.status !== 200) throw new Error(`${p} ${r.status} ${JSON.stringify(j)}`); return { ms: performance.now() - s, j }; };
  const from = new Date(now - 30 * 86400e3 - 60e3).toISOString(), to = new Date(now + 60e3).toISOString();
  const w = `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  const measure = async (label: string, p: string, n = 30) => { const a: number[] = []; for (let i = 0; i < n; i++) { resetDecisionRateLimits(); a.push((await get(p)).ms); } return [label, stats(a)] as const; };
  const out: Record<string, unknown> = {};
  for (const [k, v] of [
    await measure('explorerFirstPage', `/decisions/explorer?${w}&limit=25`),
    await measure('explorerFilterOutcome', `/decisions/explorer?${w}&limit=25&decision=DENY`),
    await measure('explorerFilterReason', `/decisions/explorer?${w}&limit=25&reasonCode=IDENTITY_NOT_REGISTERED`),
    await measure('explorerFilterUser', `/decisions/explorer?${w}&limit=25&userId=user-77`),
  ]) out[k] = v;
  log('filters measured');
  // Deep keyset pagination: walk 40 pages of 100.
  { let cursor: string | null = null; const a: number[] = []; for (let i = 0; i < 40; i++) { resetDecisionRateLimits(); const r: any = await get(`/decisions/explorer?${w}&limit=100${cursor ? `&cursor=${cursor}` : ''}`); a.push(r.ms); cursor = r.j.data.nextCursor; } out.explorerKeysetWalk40x100 = stats(a); }
  const id = sample[0].id;
  for (const [k, v] of [
    await measure('detail', `/decisions/${id}`), await measure('explanation', `/decisions/${id}/explanation`),
    await measure('timeline', `/decisions/${id}/timeline`), await measure('policyTrace', `/decisions/${id}/policy-trace`), await measure('evidence', `/decisions/${id}/evidence`),
    await measure('analytics30d', `/decisions/analytics?${w}`, 10),
  ]) out[k] = v;
  // Concurrent investigation: 25 parallel requests × 8 rounds.
  { const a: number[] = []; for (let r = 0; r < 8; r++) { resetDecisionRateLimits(); const ps = Array.from({ length: 25 }, (_, i) => get(i % 2 ? `/decisions/${sample[i].id}/explanation` : `/decisions/explorer?${w}&limit=25`)); for (const x of await Promise.all(ps)) a.push(x.ms); } out.concurrent25x8 = stats(a); }

  log('retrieval measured');
  // ── Write contention: a second process performs live evaluations on the same DB file while this one investigates ──
  const dbPath = (db.prepare('PRAGMA database_list').all() as any[]).find((d: any) => d.name === 'main').file;
  const child = spawn(process.execPath, ['--import', 'tsx', 'tests/ztna-decision-volume.writer.ts'], { env: { ...process.env, SQLITE_DB_PATH: dbPath, VOL_TENANT: t, VOL_APP: app.id, SKANDA_ZTNA_JOBS: 'off', NODE_ENV: 'test' }, stdio: ['ignore', 'pipe', 'pipe'] });
  const closed = new Promise(r => child.on('close', r)); // registered immediately: the child may finish first
  let childOut = ''; child.stdout.on('data', d => { childOut += d; }); child.stderr.on('data', d => { childOut += d; });
  const inv: number[] = []; let invErrors = 0; const until = Date.now() + 8000;
  while (Date.now() < until) { try { resetDecisionRateLimits(); inv.push((await get(`/decisions/explorer?${w}&limit=25`)).ms); } catch { invErrors++; } }
  await closed;
  const writer = (() => { const m = /WRITER_RESULT (\{.*\})/.exec(childOut); return m ? JSON.parse(m[1]) : { raw: childOut.slice(-400) }; })();
  out.contention = { investigation: stats(inv), investigationErrors: invErrors, writer };

  const plan = ztnaDecisionRepository.explainPlan(`SELECT d.id FROM ztna_decisions d WHERE d.tenant_id = ? AND d.evaluated_at >= ? AND d.evaluated_at <= ? ORDER BY d.evaluated_at DESC, d.id DESC LIMIT 26`, [t, from, to]);
  const result = { label: `LAB — disposable SQLite, ${ROWS} synthetic history rows (90% target tenant, 10% noise tenant) inserted directly`, rows: ROWS, insertMs: Math.round(insertMs), explanationGenerationMs: stats(gen), perAggregateMs: (globalThis as any).__perAggregateMs, latencyMs: out, explorerQueryPlan: plan };
  console.log(JSON.stringify(result, null, 1));
  if (process.env.BENCH_OUT) fs.writeFileSync(process.env.BENCH_OUT, JSON.stringify(result, null, 1));
  server.close(); setTimeout(() => process.exit(0), 100);
}
void main();
