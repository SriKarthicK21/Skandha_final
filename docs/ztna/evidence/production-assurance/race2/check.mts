// SQL invariants after a race run (disposable DB).
import { TREE, T } from './common.mts';
await import(TREE + '/server/services/audit/registerDurableAudit.ts');
const { sqliteManager } = await import(TREE + '/server/db/sqliteManager.ts');
const { enterpriseAuditService } = await import(TREE + '/server/services/EnterpriseAuditService.ts');
const db: any = sqliteManager.getDb();
const led = db.prepare("SELECT action, record_json FROM platform_audit_ledger WHERE tenant_id = ? AND action IN ('ZTNA_DECISION_EXPLAINED','ZTNA_DECISION_REPLAYED')").all(T) as any[];
const explainLedger = led.filter(r => r.action === 'ZTNA_DECISION_EXPLAINED').map(r => JSON.parse(r.record_json));
const replayLedger = led.filter(r => r.action === 'ZTNA_DECISION_REPLAYED').map(r => JSON.parse(r.record_json));
// Logical key for an explanation ledger entry: tenant | decision | template version.
const perExplainKey = new Map<string, number>();
for (const j of explainLedger) { const k = `${j.entityId}|${j.newState?.templateVersion}`; perExplainKey.set(k, (perExplainKey.get(k) || 0) + 1); }
const built = db.prepare("SELECT decision_id, ledger_record_id FROM ztna_decision_explanations WHERE tenant_id = ? AND status = 'BUILT'").all(T) as any[];
const builtPerDecision = new Map<string, number>(); for (const b of built) builtPerDecision.set(b.decision_id, (builtPerDecision.get(b.decision_id) || 0) + 1);
const explLedgerIds = new Set(built.map(b => b.ledger_record_id));
const replays = db.prepare('SELECT idempotency_key, ledger_record_id FROM ztna_decision_replays WHERE tenant_id = ?').all(T) as any[];
const replayLedgerIds = new Set(replays.map(r => r.ledger_record_id));
const decisions = Number(db.prepare('SELECT COUNT(*) c FROM ztna_decisions WHERE tenant_id = ?').get(T).c);
const crossTenant = Number(db.prepare('SELECT COUNT(*) c FROM ztna_decision_explanations e JOIN ztna_decisions d ON d.id = e.decision_id WHERE e.tenant_id <> d.tenant_id').get().c)
  + Number(db.prepare('SELECT COUNT(*) c FROM ztna_decision_replays e JOIN ztna_decisions d ON d.id = e.decision_id WHERE e.tenant_id <> d.tenant_id').get().c);
const chain = enterpriseAuditService.verifyAuditChainIntegrity();
console.log(JSON.stringify({
  decisions,
  explanationsBuilt: built.length,
  decisionsWithMultipleBuilt: [...builtPerDecision.values()].filter(n => n > 1).length,
  explainLedgerEntries: explainLedger.length,
  explainKeysWithDuplicateLedger: [...perExplainKey.values()].filter(n => n > 1).length,
  orphanExplainLedgerEntries: explainLedger.filter(j => !explLedgerIds.has(j.id)).length,
  builtWithoutLedger: built.filter(b => !b.ledger_record_id || !explainLedger.some(j => j.id === b.ledger_record_id)).length,
  replayRows: replays.length,
  replayLedgerEntries: replayLedger.length,
  orphanReplayLedgerEntries: replayLedger.filter(j => !replayLedgerIds.has(j.id)).length,
  crossTenantRefs: crossTenant,
  chainValid: chain.valid, chainRecords: chain.totalRecords,
}));
process.exit(0);
