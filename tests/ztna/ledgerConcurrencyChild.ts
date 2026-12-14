// Child process for tests/ztna-decision-ledger-concurrency.test.ts. Deliberately does NOT import
// tests/ztna/env.ts: it must use the parent's disposable database (SQLITE_DB_PATH from the parent).
import fs from 'fs';
const dbPath = process.env.SQLITE_DB_PATH || '';
if (!dbPath || !/skanda-ztna-test-/.test(dbPath)) { console.error('ABORT: child requires the parent test database'); process.exit(3); }
await import('../../server/services/audit/registerDurableAudit.js');
const { ztnaDecisionExplanationService } = await import('../../server/services/ztna/decision/ZtnaDecisionExplanationService.js');
const { ztnaDecisionReplayService } = await import('../../server/services/ztna/decision/ZtnaDecisionReplayService.js');
const tenant = process.env.LEDGER_TEST_TENANT!;
// Readiness handshake: signal "loaded", then wait for the shared start signal so all children race.
fs.writeFileSync(`${process.env.LEDGER_TEST_GO}.ready-${process.pid}`, '1');
while (!fs.existsSync(process.env.LEDGER_TEST_GO!)) await new Promise(r => setTimeout(r, 1));
const out: unknown[] = [];
if (process.env.LEDGER_TEST_MODE === 'sweep') {
  out.push(ztnaDecisionExplanationService.sweep(tenant, 1000));
} else {
  const decisionId = process.env.LEDGER_TEST_DECISION!;
  for (let i = 0; i < 3; i++) {
    try { out.push(ztnaDecisionReplayService.replay(tenant, decisionId, { userId: 'adm', email: 'adm@x.invalid' }, `key-conc-${i}-0000`).idempotentReplay ? 'IDEMPOTENT' : 'NEW'); }
    catch (e: any) { out.push('ERR:' + String(e?.code || e?.message).slice(0, 60)); }
  }
}
console.log('CHILD_RESULT ' + JSON.stringify(out));
process.exit(0);
