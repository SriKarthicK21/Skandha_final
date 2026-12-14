// ============================================================================
// SKANDA ZTNA — DECISION EQUIVALENCE (P1 item 7, behaviour preservation)
// Runs the hand-authored golden corpus through the real evaluation path and checks
// the hand-authored expectations. With GOLDEN_OUT=<file> it also writes a canonical
// dump (decision, reasons, obligations, deciding policy, trace) so the output of the
// instrumented engine can be compared byte-for-byte with the pre-instrumentation
// engine. It also proves that evaluation itself writes no audit-ledger entry and
// requests no enforcement action.
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
process.env.SKANDA_ZTNA_EXPLAIN_ON_DECISION = 'off'; // measure the evaluation path alone
import fs from 'fs';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { DECISION_CORPUS, canonicalCore } from './ztna/decisionCorpus.js';
import { ztnaPolicyEngine } from '../server/services/ztna/ZtnaPolicyEngine.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { enterpriseAuditService } from '../server/services/EnterpriseAuditService.js';

const dump: Record<string, unknown> = {};

for (const c of DECISION_CORPUS) {
  test(`${c.id} ${c.name} ⇒ ${c.expected.decision}`, async () => {
    const req = c.setup();
    const t = req.tenantId;
    const ledgerBefore = enterpriseAuditService.health().ledgerRecords;
    assert.equal(typeof ledgerBefore, 'number', 'durable ledger registered');
    const enfBefore = ztnaRepository.getEnforcementActions(t).length;
    const d = await ztnaPolicyEngine.evaluateAccess(req);
    // Synchronously after evaluation: no ledger entry, no enforcement action.
    assert.equal(enterpriseAuditService.health().ledgerRecords, ledgerBefore, 'evaluation must not write the audit ledger');
    assert.equal(ztnaRepository.getEnforcementActions(t).length, enfBefore, 'evaluation must not request enforcement');
    const names = new Map(ztnaRepository.getPolicies(t).map(p => [p.id, p.name]));
    assert.equal(d.decision, c.expected.decision, d.reasons.join(' | '));
    for (const s of c.expected.reasonIncludes) assert.ok(d.reasons.some(r => r.includes(s)), `missing reason "${s}" in ${JSON.stringify(d.reasons)}`);
    assert.equal(d.policyId === 'NONE' ? null : names.get(d.policyId), c.expected.decidingPolicy);
    if (c.expected.obligations) for (const [k, v] of Object.entries(c.expected.obligations)) assert.deepEqual(d.obligations[k], v, `obligation ${k}`);
    for (const r of c.expected.rulesNotReached || []) assert.ok(!(d.trace || []).some(e => e.ruleId === r), `rule ${r} must not be evaluated`);
    // Recorded exactly once.
    assert.equal(ztnaRepository.getDecisions(t).filter(x => x.decisionId === d.decisionId).length, 1);
    dump[c.id] = canonicalCore(d as any, names);
  });
}

test('Canonical dump written (when GOLDEN_OUT is set)', () => {
  if (process.env.GOLDEN_OUT) fs.writeFileSync(process.env.GOLDEN_OUT, JSON.stringify(dump, null, 1));
  assert.equal(Object.keys(dump).length, DECISION_CORPUS.length);
});

run('ztna-decision-equivalence');
