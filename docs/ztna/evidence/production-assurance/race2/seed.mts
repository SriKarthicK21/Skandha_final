import { TREE, T } from './common.mts';
await import(TREE + '/server/services/audit/registerDurableAudit.ts');
const h = await import(TREE + '/tests/ztna/helpers.ts');
const { ztnaPolicyEngine } = await import(TREE + '/server/services/ztna/ZtnaPolicyEngine.ts');
const { ztnaDecisionExplanationService } = await import(TREE + '/server/services/ztna/decision/ZtnaDecisionExplanationService.ts');
h.enableZtna(T); h.addIdentity(T, 'u1'); h.addDevice(T, 'd1', 'u1');
const a = h.addApp(T).id; h.publishPolicy(T, [a]);
// A second tenant with its own decisions (cross-tenant reference check).
const T2 = T + '-other'; h.enableZtna(T2); h.addIdentity(T2, 'u1'); h.addDevice(T2, 'd1', 'u1'); const a2 = h.addApp(T2).id; h.publishPolicy(T2, [a2]);
(ztnaDecisionExplanationService as any).buildAndStore = () => ({ status: 'SKIPPED' }); // keep explanations pending for the race
const n = Number(process.env.Z7P_N || 400);
for (let i = 0; i < n; i++) await ztnaPolicyEngine.evaluateAccess({ tenantId: T, userId: 'u1', applicationId: a, deviceId: 'd1' } as any);
for (let i = 0; i < 20; i++) await ztnaPolicyEngine.evaluateAccess({ tenantId: T2, userId: 'u1', applicationId: a2, deviceId: 'd1' } as any);
console.log('seeded');
process.exit(0);
