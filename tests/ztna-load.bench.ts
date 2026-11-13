// ============================================================================
// SKANDA ZTNA — LOAD BENCHMARK (PDP + event pipeline)  —  run: npx tsx tests/ztna-load.bench.ts
// Measures in-process latency on the machine it runs on. Results are recorded in
// docs/ztna/slo-report.md together with the hardware they were measured on.
// ============================================================================
import './ztna/env.js';
import os from 'os';
import crypto from 'crypto';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, addSession, configureProvider, FakeProviderAdapter, ALLOW_MANAGED_RULE } from './ztna/helpers.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaSecurityEventPipeline, signWebhook } from '../server/services/ztna/ZtnaSecurityEventPipeline.js';
import { ztnaAdapterRegistry } from '../server/services/ztna/adapters/ZtnaAdapterRegistry.js';
import { ztnaSloService } from '../server/services/ztna/ZtnaSloService.js';
import { percentile } from '../server/repositories/ZtnaRepository.js';

const N_EVAL = Number(process.env.N_EVAL || 5000);
const N_EVENTS = Number(process.env.N_EVENTS || 500);

async function main() {
  const t = newTenant('load');
  enableZtna(t);
  addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1');
  const app = addApp(t);
  for (let p = 0; p < 20; p++) {
    publishPolicy(t, p === 0 ? [app.id] : ['*'], Array.from({ length: 5 }, (_, i) => ({ ...ALLOW_MANAGED_RULE, ruleId: `r-${p}-${i}`, priority: i, conditions: { ...ALLOW_MANAGED_RULE.conditions, allowedCountries: ['IN', 'SG'] } })));
  }
  const measure = async (simulation: boolean) => {
    const lat: number[] = [];
    const start = performance.now();
    for (let i = 0; i < N_EVAL; i++) {
      const s = performance.now();
      await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'IN', isSimulation: simulation });
      lat.push(performance.now() - s);
    }
    const total = performance.now() - start;
    return { evaluations: N_EVAL, p50Ms: +percentile(lat, 50)!.toFixed(3), p95Ms: +percentile(lat, 95)!.toFixed(3), p99Ms: +percentile(lat, 99)!.toFixed(3), throughputPerSec: Math.round(N_EVAL / (total / 1000)) };
  };
  const pdpNoWrite = await measure(true);
  const pdpWithLedgerWrite = await measure(false);

  const fake = new FakeProviderAdapter('TWINGATE');
  fake.mode = 'confirm';
  ztnaAdapterRegistry.register(fake);
  configureProvider(t);
  const ingest: number[] = [];
  for (let i = 0; i < N_EVENTS; i++) {
    const uid = `lu${i}`;
    addIdentity(t, uid);
    addSession(t, { userId: uid, applicationId: app.id });
    const payload = { eventType: 'USER_ACCOUNT_DISABLED', userId: uid };
    const body = JSON.stringify(payload);
    const ts = String(Math.floor(Date.now() / 1000));
    const key = crypto.randomUUID();
    const s = performance.now();
    await ztnaSecurityEventPipeline.ingestSecurityEvent({ tenantId: t, body, payload, timestamp: ts, idempotencyKey: key, signature: signWebhook(process.env.ZTNA_WEBHOOK_SECRET!, ts, key, body) });
    ingest.push(performance.now() - s);
  }
  const pipeline = { events: N_EVENTS, p50Ms: +percentile(ingest, 50)!.toFixed(3), p95Ms: +percentile(ingest, 95)!.toFixed(3), p99Ms: +percentile(ingest, 99)!.toFixed(3) };
  const slo = ztnaSloService.compute(t).metrics.filter(m => m.providerType !== 'ALL' || m.metric === 'pdpEvaluation');

  const result = {
    measuredAt: new Date().toISOString(),
    environment: { node: process.version, platform: `${os.platform()} ${os.release()}`, cpus: os.cpus().length, cpuModel: os.cpus()[0]?.model, memGb: Math.round(os.totalmem() / 1e9) },
    policySet: '20 published policies × 5 rules (100 rules), 1 app, 1 identity, 1 device',
    pdpNoWrite, pdpWithLedgerWrite,
    eventPipelineEndToEnd: { ...pipeline, note: 'signed webhook → verify → persist → outbox → CAE → enforcement via in-process test-double provider (no network)' },
    slo,
  };
  console.log('LOAD_RESULT ' + JSON.stringify(result, null, 2));
  setTimeout(() => process.exit(0), 50).unref();
}
main();
