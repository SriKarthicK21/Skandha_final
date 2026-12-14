// Child process for ztna-decision-volume.bench.ts: live PDP evaluations (with the async
// explanation hook and the durable ledger) on the SAME disposable database file, to
// measure write contention. Never run against a non-disposable database.
import '../server/services/audit/registerDurableAudit.js';
import '../server/services/ztna/decision/ZtnaDecisionExplanationService.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';

const t = process.env.VOL_TENANT!, app = process.env.VOL_APP!;
if (!process.env.SQLITE_DB_PATH || !/skanda-ztna-test-/.test(process.env.SQLITE_DB_PATH)) { console.log('WRITER_RESULT {"refused":"not a disposable test database"}'); process.exit(0); }
(async () => {
  const lat: number[] = []; let errors = 0; const busy: string[] = [];
  const until = Date.now() + 7000;
  while (Date.now() < until) {
    const s = performance.now();
    try { await ztnaPolicyEngine.evaluateAccess({ tenantId: t, userId: 'u1', applicationId: app, deviceId: 'd1', country: 'IN' }); lat.push(performance.now() - s); }
    catch (e: any) { errors++; if (/busy|locked/i.test(String(e?.message))) busy.push(String(e.message).slice(0, 80)); }
    await new Promise(r => setImmediate(r));
  }
  lat.sort((a, b) => a - b);
  const p = (q: number) => +lat[Math.min(lat.length - 1, Math.floor(q * lat.length))].toFixed(2);
  console.log(`WRITER_RESULT ${JSON.stringify({ evaluations: lat.length, p50: p(0.5), p95: p(0.95), p99: p(0.99), errors, busyErrors: busy.length })}`);
  setTimeout(() => process.exit(0), 100);
})();
