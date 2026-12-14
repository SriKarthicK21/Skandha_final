// ============================================================================
// SKANDA ZTNA — L9 Workstream F: Item 7 must not trust that the audit service ran its hook.
// Other modules' tests replace enterpriseAuditService.recordAuditLog with one-argument doubles
// (e.g. tests/ai-guardian/ws1-webhook-security.test.ts:456). If such a double (or any future
// implementation) ignores the in-transaction hook, Item 7 must never report BUILT / a new replay
// without its row and its ledger entry committed together.
// Declared semantics: success is reported only when the hook executed (row inserted in the ledger
// transaction); otherwise the operation fails visibly and the decision stays retryable.
// Disposable DB (tests/ztna/env.ts), SYNTHETIC data only.
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { newTenant, enableZtna, addIdentity, addDevice, addApp, publishPolicy, ADMIN } from './ztna/helpers.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { enterpriseAuditService } from '../server/services/EnterpriseAuditService.js';
import { ztnaDecisionExplanationService } from '../server/services/ztna/decision/ZtnaDecisionExplanationService.js';
import { ztnaDecisionReplayService } from '../server/services/ztna/decision/ZtnaDecisionReplayService.js';
import { ztnaDecisionRepository } from '../server/repositories/ZtnaDecisionRepository.js';

let T = '', decisionId = '';
const oneArgDouble = (entry: any) => ({ ...entry, id: `AUDIT-double-${Date.now()}`, integrityHash: 'x'.repeat(64), previousHash: '0'.repeat(64), timestamp: new Date().toISOString(), persisted: false });

test('setup: one decision with its explanation still pending', async () => {
  T = newTenant('dbl'); enableZtna(T); addIdentity(T, 'u1'); addDevice(T, 'd1', 'u1');
  const a = addApp(T).id; publishPolicy(T, [a]);
  const orig = ztnaDecisionExplanationService.buildAndStore.bind(ztnaDecisionExplanationService);
  (ztnaDecisionExplanationService as any).buildAndStore = () => ({ status: 'SKIPPED' });
  try {
    decisionId = (await ztnaPolicyEngine.evaluateAccess({ tenantId: T, userId: 'u1', applicationId: a, deviceId: 'd1' } as any)).decisionId;
    await new Promise(r => setImmediate(r));
  } finally { (ztnaDecisionExplanationService as any).buildAndStore = orig; }
  assert.equal(ztnaDecisionExplanationService.getExplanation(T, decisionId)!.status, 'EXPLANATION_PENDING');
});

test('Explanation: a one-argument audit double that ignores the hook never yields BUILT without a row', () => {
  const orig = enterpriseAuditService.recordAuditLog;
  (enterpriseAuditService as any).recordAuditLog = oneArgDouble;
  let result: any;
  try { result = ztnaDecisionExplanationService.buildAndStore(T, decisionId); }
  finally { (enterpriseAuditService as any).recordAuditLog = orig; }
  const view = ztnaDecisionExplanationService.getExplanation(T, decisionId)!;
  assert.notEqual(result.status === 'BUILT' && view.status !== 'EXPLANATION_BUILT', true, `reported ${result.status} while stored status is ${view.status}`);
  assert.notEqual(view.status, 'EXPLANATION_BUILT', 'no explanation row may exist without its ledger transaction');
});

test('Explanation: with the real audit service the same decision then builds once (retryable, not poisoned)', () => {
  const r = ztnaDecisionExplanationService.buildAndStore(T, decisionId);
  const view = ztnaDecisionExplanationService.getExplanation(T, decisionId)!;
  // A FAILED marker from the double attempt would block the retry; the declared semantic is retryable.
  assert.equal(view.status, 'EXPLANATION_BUILT', `after retry: ${r.status} / ${view.status}`);
});

test('Replay: a one-argument audit double never yields a "new" replay without its row', () => {
  const orig = enterpriseAuditService.recordAuditLog;
  (enterpriseAuditService as any).recordAuditLog = oneArgDouble;
  let out: any = null, err: any = null;
  try { out = ztnaDecisionReplayService.replay(T, decisionId, ADMIN, 'key-double-0001'); } catch (e) { err = e; }
  finally { (enterpriseAuditService as any).recordAuditLog = orig; }
  const row = ztnaDecisionRepository.getReplayByKey(T, 'key-double-0001');
  if (out && !err) assert.ok(out.replay && row, 'a reported replay must exist in the store');
  else assert.equal(row, null, 'failed replay leaves no row');
});

run('ztna-decision-audit-double');
