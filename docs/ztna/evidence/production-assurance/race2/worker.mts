import { TREE, T } from './common.mts';
import fs from 'fs';
await import(TREE + '/server/services/audit/registerDurableAudit.ts');
const { ztnaDecisionExplanationService } = await import(TREE + '/server/services/ztna/decision/ZtnaDecisionExplanationService.ts');
const { ztnaDecisionReplayService } = await import(TREE + '/server/services/ztna/decision/ZtnaDecisionReplayService.ts');
const { ztnaRepository } = await import(TREE + '/server/repositories/ZtnaRepository.ts');
const scen = process.env.Z7P_SCENARIO;
const replayTarget = scen === 'replay' ? ztnaRepository.getDecisions(T, 1)[0].decisionId : '';
while (!fs.existsSync(process.env.Z7P_GO!)) await new Promise(r => setTimeout(r, 2));
if (scen === 'explain') {
  const inner = Number(process.env.Z7P_INNER || 1); // concurrent sweeps inside this process
  const res = await Promise.all(Array.from({ length: inner }, () => Promise.resolve().then(() => ztnaDecisionExplanationService.sweep(T, 1000))));
  console.log(JSON.stringify(res));
} else {
  const out: string[] = [];
  for (let i = 0; i < 5; i++) { // five logical keys, each attempted by every process
    try {
      const r = ztnaDecisionReplayService.replay(T, replayTarget, { userId: 'adm', email: 'adm@x.invalid' }, `key-race-${i}-0000`);
      out.push(r.idempotentReplay ? 'IDEMPOTENT' : 'NEW');
    } catch (e: any) { out.push('ERR:' + String(e?.code || e?.message).slice(0, 60)); }
  }
  console.log(JSON.stringify(out));
}
process.exit(0);
