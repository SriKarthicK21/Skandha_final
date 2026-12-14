// ============================================================================
// SKANDA ZTNA — DECISION REPLAY & POLICY-CHANGE COMPARISON (P1 item 7, ADR-010)
// Path: server/services/ztna/decision/ZtnaDecisionReplayService.ts
//
// Read-only re-evaluation through the PDP's side-effect-free seam (decide()):
//  - inputs come ONLY from the recorded snapshot (never from the caller or live state);
//  - policies come ONLY from the recorded policy set, resolved to immutable version
//    snapshots whose content hash must equal the hash recorded at decision time;
//  - the evaluator version must equal the recorded one.
// Anything missing ⇒ NOT_REPLAYABLE with the reason; nothing is guessed.
// Writes: one append-only replay row + one audit-ledger entry. No decision row, no
// enforcement, no session action, no webhook, no notification, no live metric.
// ============================================================================

import crypto from 'crypto';
import { enterpriseAuditService } from '../../EnterpriseAuditService.js';
import { ztnaRepository, ZtnaRepository } from '../../../repositories/ZtnaRepository.js';
import { ztnaDecisionRepository, parseDecisionRecord, ReplayRow } from '../../../repositories/ZtnaDecisionRepository.js';
import { ztnaPolicyEngine, contextFromSnapshot, PDP_ENGINE_VERSION, EffectivePolicy } from '../ZtnaPolicyEngine.js';
import { ZtnaError, ZtnaActor } from '../ZtnaErrors.js';
import { ZtnaAccessDecision, ZtnaDecisionPolicySetRef, ZtnaPolicy } from '../../../../src/types/ztnaTypes.js';
import { ALREADY_DONE, supportsAtomicAudit } from './ZtnaDecisionAtomicAudit.js';

export const REPLAY_MODE = 'REPLAY_AS_RECORDED';
const KEY_RE = /^[A-Za-z0-9_\-:.]{8,128}$/;
export const COMPARISON_MAX_DECISIONS = Number(process.env.SKANDA_ZTNA_COMPARE_MAX_DECISIONS || 2000);
export const COMPARISON_MAX_MS = Number(process.env.SKANDA_ZTNA_COMPARE_MAX_MS || 10000);

type Resolved = { ok: true; policy: EffectivePolicy } | { ok: false; reason: string };

/** Resolves a recorded policy-set entry to its immutable content; verifies the recorded hash. */
export function resolveRecordedPolicy(tenantId: string, ref: ZtnaDecisionPolicySetRef): Resolved {
  const snap = ztnaRepository.getPolicyVersionSnapshot(tenantId, ref.policyId, ref.version);
  let source: ZtnaPolicy | null = snap;
  if (!source) {
    // Legacy enforced versions may have no snapshot row: accept the live row only if its content is byte-identical.
    const cur = ztnaRepository.getPolicyById(tenantId, ref.policyId);
    if (cur && cur.currentVersion === ref.version && cur.hashSignature === ref.contentHash) source = cur;
  }
  if (!source) return { ok: false, reason: 'POLICY_SNAPSHOT_MISSING' };
  if (!ref.contentHash || ZtnaRepository.hashPolicyContent(source) !== ref.contentHash) return { ok: false, reason: 'POLICY_SNAPSHOT_HASH_MISMATCH' };
  return { ok: true, policy: { policy: { ...source, id: ref.policyId, name: ref.name, hashSignature: ref.contentHash }, version: ref.version, rules: source.rules } };
}

const normTrace = (t: any[] = []) => t.map(e => ({ ...e, observedAt: e.step === 'BASELINE' ? e.observedAt : null }));

function diffDecision(rec: ZtnaAccessDecision, rep: { decision: string; reasons: string[]; reasonDetails: any[]; obligations: any; matchedPolicyId: string; matchedPolicyVersion: number; trace: any[] }) {
  const fields: Array<{ field: string; recorded: unknown; replayed: unknown }> = [];
  const cmp = (field: string, a: unknown, b: unknown) => { if (JSON.stringify(a) !== JSON.stringify(b)) fields.push({ field, recorded: a, replayed: b }); };
  cmp('decision', rec.decision, rep.decision);
  cmp('policyId', rec.policyId, rep.matchedPolicyId);
  cmp('policyVersion', rec.policyVersion, rep.matchedPolicyVersion);
  cmp('reasons', rec.reasons, rep.reasons);
  cmp('reasonCodes', (rec.reasonDetails || []).map(r => r.code), rep.reasonDetails.map(r => r.code));
  cmp('obligations', rec.obligations, rep.obligations);
  if (JSON.stringify(normTrace(rec.trace)) !== JSON.stringify(normTrace(rep.trace))) fields.push({ field: 'trace', recorded: `${(rec.trace || []).length} entries`, replayed: `${rep.trace.length} entries` });
  return fields;
}

export interface ReplayOutcome { result: 'MATCH' | 'MISMATCH' | 'NOT_REPLAYABLE'; reasonCode: string | null; differences: Array<{ field: string; recorded: unknown; replayed: unknown }>; cause: string | null; replayedDecision: string | null }

/** Pure evaluation of a recorded decision (no writes). */
export function evaluateRecorded(tenantId: string, rec: ZtnaAccessDecision, override?: EffectivePolicy): ReplayOutcome {
  const nr = (reasonCode: string): ReplayOutcome => ({ result: 'NOT_REPLAYABLE', reasonCode, differences: [], cause: null, replayedDecision: null });
  if ((rec.recordSchemaVersion || 1) < 2 || !rec.inputSnapshot || !rec.policySet || !rec.request) return nr('NO_RECORDED_INPUTS');
  if (rec.engineVersion !== PDP_ENGINE_VERSION) return nr('EVALUATOR_VERSION_UNAVAILABLE');
  if (crypto.createHash('sha256').update(JSON.stringify(rec.inputSnapshot)).digest('hex') !== rec.inputDigest) return nr('INPUT_DIGEST_MISMATCH');
  const set: EffectivePolicy[] = [];
  for (const ref of rec.policySet) {
    if (override && ref.policyId === override.policy.id) continue;
    const r = resolveRecordedPolicy(tenantId, ref);
    if (r.ok === false) return nr(r.reason);
    set.push(r.policy);
  }
  if (override) set.push(override);
  const ctx = contextFromSnapshot(rec.inputSnapshot, { tenantId, userId: rec.request.userId, applicationId: rec.request.applicationId, deviceId: rec.request.deviceId });
  const rep = ztnaPolicyEngine.decide(ctx, set);
  const differences = diffDecision(rec, rep);
  return {
    result: differences.length === 0 ? 'MATCH' : 'MISMATCH', reasonCode: null, differences,
    cause: differences.length === 0 ? null : override ? 'POLICY_VERSION_SUBSTITUTED' : 'EVALUATOR_DRIFT: same evaluator version label and recorded inputs produced a different result',
    replayedDecision: rep.decision,
  };
}

export class ZtnaDecisionReplayService {
  private static instance: ZtnaDecisionReplayService;
  public static getInstance(): ZtnaDecisionReplayService {
    if (!ZtnaDecisionReplayService.instance) ZtnaDecisionReplayService.instance = new ZtnaDecisionReplayService();
    return ZtnaDecisionReplayService.instance;
  }

  public replay(tenantId: string, decisionId: string, actor: ZtnaActor, idempotencyKey: unknown): { replay: ReplayRow; idempotentReplay: boolean } {
    const row = ztnaDecisionRepository.getDecision(tenantId, decisionId);
    if (!row) throw new ZtnaError('NOT_FOUND', 'Decision not found');
    if (typeof idempotencyKey !== 'string' || !KEY_RE.test(idempotencyKey)) throw new ZtnaError('VALIDATION_ERROR', 'Idempotency-Key header (8–128 characters [A-Za-z0-9_-:.]) is required');
    const prior = ztnaDecisionRepository.getReplayByKey(tenantId, idempotencyKey);
    if (prior) {
      if (prior.decisionId !== decisionId) throw new ZtnaError('CONFLICT', 'Idempotency-Key was already used for a different decision');
      return { replay: prior, idempotentReplay: true };
    }
    const rec = parseDecisionRecord(row);
    const outcome: ReplayOutcome = rec ? evaluateRecorded(tenantId, rec) : { result: 'NOT_REPLAYABLE', reasonCode: 'RECORD_UNPARSEABLE', differences: [], cause: null, replayedDecision: null };
    const ledgerParams = {
      tenantId, action: 'ZTNA_DECISION_REPLAYED', entity: 'ZTNA_DECISION', entityId: decisionId, actor: actor.email, actorRole: 'ZTNA_POLICY_ADMIN',
      correlationId: rec?.correlationId, newState: { mode: REPLAY_MODE, result: outcome.result, reasonCode: outcome.reasonCode, differingFields: outcome.differences.map(d => d.field), evaluatorVersion: PDP_ENGINE_VERSION },
    };
    const makeRow = (ledgerId: string | null): ReplayRow => ({
      id: `drp-${crypto.randomUUID()}`, tenantId, decisionId, mode: REPLAY_MODE, result: outcome.result, reasonCode: outcome.reasonCode,
      record: { recordedDecision: row.decision, replayedDecision: outcome.replayedDecision, differences: outcome.differences.slice(0, 20), cause: outcome.cause, simulation: true },
      idempotencyKey, requestedBy: actor.userId, evaluatorVersion: PDP_ENGINE_VERSION, ledgerRecordId: ledgerId, createdAt: new Date().toISOString(),
    });
    if (supportsAtomicAudit()) {
      // Z7P-F-11: key check, replay insert and ledger append in one write transaction. A concurrent
      // request with the same tenant-scoped key observes the committed row and returns it.
      ztnaDecisionRepository.ensureSchema();
      let written: ReplayRow | null = null;
      let existing: ReplayRow | null = null;
      try {
        (enterpriseAuditService as any).recordAuditLog(ledgerParams, {
          inTransaction: (ledger: { id: string }) => {
            const candidate = makeRow(ledger.id);
            const r = ztnaDecisionRepository.insertReplayIfAbsentInCurrentTransaction(candidate);
            if (!r.inserted) { existing = r.existing; throw ALREADY_DONE; }
            written = candidate;
          },
        });
      } catch (e) {
        if (e !== ALREADY_DONE) throw e;
      }
      if (existing) {
        const ex: ReplayRow = existing;
        if (ex.decisionId !== decisionId) throw new ZtnaError('CONFLICT', 'Idempotency-Key was already used for a different decision');
        return { replay: ex, idempotentReplay: true };
      }
      // L9 Workstream F: never report a replay whose row was not written in the ledger transaction
      // (an audit implementation or test double that ignores the hook must not produce a phantom replay).
      if (!written) throw new ZtnaError('PERSISTENCE_UNAVAILABLE', 'The audit service did not execute the in-transaction hook; the replay was not recorded');
      return { replay: written, idempotentReplay: false };
    }
    // Legacy path (platform audit service without the atomic hook): NOT safe across processes.
    const ledger = enterpriseAuditService.recordAuditLog(ledgerParams);
    const replay = makeRow(ledger?.id || null);
    ztnaDecisionRepository.insertReplay(replay);
    return { replay, idempotentReplay: false };
  }

  /**
   * Policy-change impact on recorded decisions: substitutes a selected version of one of
   * this tenant's policies into each recorded policy set. Read-only; bounded by count and time.
   */
  public compareWithPolicyVersion(tenantId: string, body: any) {
    const policyId = typeof body?.policyId === 'string' ? body.policyId : '';
    const version = Number(body?.version);
    const policy = policyId ? ztnaRepository.getPolicyById(tenantId, policyId) : null;
    if (!policy) throw new ZtnaError('NOT_FOUND', 'Policy not found');
    if (!Number.isInteger(version) || version < 1) throw new ZtnaError('VALIDATION_ERROR', 'version must be a positive integer');
    const snap = ztnaRepository.getPolicyVersionSnapshot(tenantId, policyId, version) || (policy.currentVersion === version ? policy : null);
    if (!snap) throw new ZtnaError('NOT_FOUND', `Policy version ${version} not found`);
    const limit = Math.min(Math.max(Math.floor(Number(body?.limit) || 500), 1), COMPARISON_MAX_DECISIONS);
    const windowHours = Math.min(Math.max(Number(body?.windowHours) || 24, 1), 24 * 30);
    const toIso = new Date().toISOString();
    const fromIso = new Date(Date.now() - windowHours * 3600e3).toISOString();
    const rows = ztnaDecisionRepository.listDecisions(tenantId, { fromIso, toIso, limit: limit + 1 });
    if (rows.length > limit) throw new ZtnaError('VALIDATION_ERROR', `The window contains more than ${limit} decisions; narrow windowHours or raise limit (max ${COMPARISON_MAX_DECISIONS})`);
    const candidate: EffectivePolicy = { policy: { ...snap, id: policyId, name: policy.name, hashSignature: snap.hashSignature }, version, rules: snap.rules };
    const started = Date.now();
    const changed: Array<{ decisionId: string; recorded: string; candidate: string | null }> = [];
    const notReplayable: Record<string, number> = {};
    let compared = 0;
    for (const r of rows) {
      if (Date.now() - started > COMPARISON_MAX_MS) throw new ZtnaError('VALIDATION_ERROR', `Comparison exceeded the ${COMPARISON_MAX_MS} ms bound; narrow the window`);
      const rec = parseDecisionRecord(r);
      const o = rec ? evaluateRecorded(tenantId, rec, candidate) : { result: 'NOT_REPLAYABLE' as const, reasonCode: 'RECORD_UNPARSEABLE', replayedDecision: null };
      if (o.result === 'NOT_REPLAYABLE') { notReplayable[o.reasonCode || 'UNKNOWN'] = (notReplayable[o.reasonCode || 'UNKNOWN'] || 0) + 1; continue; }
      compared++;
      if (o.replayedDecision !== r.decision) changed.push({ decisionId: r.id, recorded: r.decision, candidate: o.replayedDecision });
    }
    const transitions: Record<string, number> = {};
    for (const c of changed) transitions[`${c.recorded}→${c.candidate}`] = (transitions[`${c.recorded}→${c.candidate}`] || 0) + 1;
    return {
      simulation: true, policyId, version, windowHours, considered: rows.length, compared, changedCount: changed.length, transitions,
      notReplayable, samples: changed.slice(0, 20), elapsedMs: Date.now() - started,
      note: 'SIMULATION ONLY. Recorded inputs and recorded policy versions are used; only the selected policy is substituted. Nothing is recorded or enforced.',
    };
  }
}

export const ztnaDecisionReplayService = ZtnaDecisionReplayService.getInstance();
