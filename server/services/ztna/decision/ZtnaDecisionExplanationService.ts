// ============================================================================
// SKANDA ZTNA — DECISION EXPLANATION ENGINE (P1 item 7, ADR-010)
// Path: server/services/ztna/decision/ZtnaDecisionExplanationService.ts
//
// A READ MODEL over the PDP's recorded evaluation. It never evaluates policy, never
// infers a reason the record does not contain, and never runs on the enforcement path:
//  - The decision row is the outbox entry. After a decision is recorded the PDP fires a
//    post-record hook (setImmediate, never awaited); a background sweep builds any
//    explanation that is still missing. Until built, a decision is EXPLANATION_PENDING;
//    a build error is stored as EXPLANATION_FAILED. Access is never affected.
//  - Structured reasons and the trace are authoritative; rendered text is derived and
//    stored with its template version.
//  - Signal status is never conflated with evaluation: no integrated identity provider,
//    device source, ZTNA provider or gateway exists yet, so no signal is VERIFIED; a
//    passed check on a platform record is NOT_VERIFIED (provenance shown), session MFA
//    is UNAVAILABLE (ZTNA-011), and a failed check is FAILED.
// ============================================================================

import crypto from 'crypto';
import { enterpriseAuditService } from '../../EnterpriseAuditService.js';
import { ztnaDecisionRepository, parseDecisionRecord, DecisionRow, ExplanationRow, DECISION_INTELLIGENCE_SCHEMA_VERSION } from '../../../repositories/ZtnaDecisionRepository.js';
import { ztnaRepository } from '../../../repositories/ZtnaRepository.js';
import { registerDecisionRecordedHook, PDP_ENGINE_VERSION } from '../ZtnaPolicyEngine.js';
import { REASON_REGISTRY, EXPLANATION_TEMPLATE_VERSION, REASON_REGISTRY_VERSION, renderTemplate, sanitizeText, sanitizeParams } from './ZtnaDecisionReasonRegistry.js';
import { ZtnaAccessDecision, ZtnaDecisionTraceEntry, ZtnaDecisionType } from '../../../../src/types/ztnaTypes.js';
import { ALREADY_DONE, supportsAtomicAudit, isTransientDbError } from './ZtnaDecisionAtomicAudit.js';

export const EXPLANATION_SCHEMA_VERSION = 1;


/**
 * Signal providers integrated in this deployment. All ABSENT today (P0 item 3 is blocked
 * on pilot provider selection). A signal can only be VERIFIED when its provider is INTEGRATED.
 */
export const PROVIDER_SIGNALS: Record<'identityProvider' | 'authenticationContext' | 'deviceSource' | 'ztnaProvider' | 'gateway', 'INTEGRATED' | 'PARTIAL' | 'ABSENT'> = {
  identityProvider: 'ABSENT',
  authenticationContext: 'ABSENT',
  deviceSource: 'ABSENT',
  ztnaProvider: 'ABSENT',
  gateway: 'ABSENT',
};

export type SignalStatus = 'VERIFIED' | 'FAILED' | 'NOT_VERIFIED' | 'UNAVAILABLE' | 'NOT_EVALUATED' | 'NOT_APPLICABLE';
export type StageState = 'COMPLETED' | 'FAILED' | 'BLOCKED' | 'PENDING' | 'SKIPPED' | 'NOT_APPLICABLE' | 'NOT_IMPLEMENTED';
export type ExplanationStatus = 'EXPLANATION_BUILT' | 'EXPLANATION_PENDING' | 'EXPLANATION_FAILED';

/** Platform outcome labels. Brief outcomes the PDP does not emit/enforce are NOT_SUPPORTED. */
export const OUTCOME_LABELS: Record<ZtnaDecisionType, string> = {
  ALLOW: 'ALLOWED', DENY: 'DENIED', STEP_UP_AUTHENTICATION: 'CHALLENGED', ALLOW_RESTRICTED: 'RESTRICTED',
  REQUIRE_DEVICE_REMEDIATION: 'DEVICE_REMEDIATION_REQUIRED', REQUIRE_APPROVAL: 'PENDING_APPROVAL',
};
export const OUTCOME_SUPPORT = {
  emittedByPdp: ['ALLOW', 'DENY', 'STEP_UP_AUTHENTICATION', 'ALLOW_RESTRICTED', 'REQUIRE_DEVICE_REMEDIATION'] as ZtnaDecisionType[],
  notSupported: [
    { outcome: 'PENDING_APPROVAL', reason: 'REQUIRE_APPROVAL exists in the type but no rule effect or baseline check emits it' },
    { outcome: 'QUARANTINED', reason: 'Not a PDP outcome; a quarantined device produces DENIED (reason DEVICE_QUARANTINED)' },
    { outcome: 'REVOKED', reason: 'Not a PDP outcome; session revocation is a separate enforcement action (ADR-006)' },
  ],
};

export interface ExplainedSignal {
  signal: string; status: SignalStatus; evaluation: 'PASS' | 'FAIL' | 'NOT_EVALUATED' | 'NOT_APPLICABLE' | 'INFO';
  detail: string; provenance: string; evidenceRefs: string[];
}
export interface ExplainedStage { stage: string; state: StageState; detail: string; }
export interface ExplainedRule { ruleId: string; status: 'MATCHED' | 'NOT_MATCHED' | 'NOT_EVALUATED'; effect: string | null; predicates: Array<{ attribute: string; result: string; detail: string }>; note?: string; }
export interface ExplainedPolicy {
  policyId: string; name: string; version: number | null; algorithm: string | null; contentHash: string | null;
  status: 'DECIDING' | 'MATCHED_NOT_DECIDING' | 'EVALUATED_NO_MATCH' | 'NOT_APPLICABLE';
  rules: ExplainedRule[]; whyNotDeciding?: string;
}

export interface DecisionExplanation {
  schemaVersion: number;
  templateVersion: string;
  reasonRegistryVersion: string;
  decision: { decisionId: string; correlationId: string; evaluatedAt: string; outcome: ZtnaDecisionType; outcomeLabel: string; subjectUserId: string; applicationId: string; deviceId: string | null; decidingPolicyId: string | null; decidingPolicyVersion: number | null };
  evaluator: { engineVersion: string; combiningAlgorithm: string | null; recordSchemaVersion: number };
  summary: string;
  reasons: Array<{ code: string | null; category: string | null; outcome: ZtnaDecisionType | null; contributesToFinal: boolean; params: Record<string, string | number | boolean | null>; text: string; recordedText: string; remediation: string | null }>;
  signals: ExplainedSignal[];
  stages: ExplainedStage[];
  policyTrace: { recorded: boolean; combiningRule: string; baselineOutcome: string | null; policyOutcome: string | null; policies: ExplainedPolicy[] };
  conflicts: Array<{ description: string; winner: string; rule: string }>;
  risk: { assessed: boolean; source: string; level: string | null; score: number | null };
  remediation: string[];
  limitations: string[];
  integrity: { decisionDigest: string; inputDigest: string | null };
}

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const COMBINING_RULE = 'Final decision = most restrictive of the baseline checks (identity, application, device) and the policy outcome '
  + '(DENY > DEVICE_REMEDIATION > APPROVAL > STEP_UP > RESTRICTED > ALLOW). Across the enforced policy set a matching DENY rule overrides every permit; '
  + 'matching permit rules combine to their most restrictive effect; a FIRST_APPLICABLE policy stops at its first matching permit rule. No matching permit ⇒ DENY by default.';

function traceIndex(trace: ZtnaDecisionTraceEntry[], attribute: string): number { return trace.findIndex(e => e.step === 'BASELINE' && e.attribute === attribute); }

/**
 * Pure: builds the explanation from a recorded decision. Never loads policy, identity,
 * device or application state. `policyNames` (optional) only labels legacy records.
 */
export function buildExplanation(rec: ZtnaAccessDecision, decisionDigest: string): DecisionExplanation {
  const trace = rec.trace || [];
  const limitations: string[] = [];
  const schemaV = rec.recordSchemaVersion || 1;
  if (schemaV < 2) limitations.push('RECORD_SCHEMA_V1: this decision predates structured reasons, input snapshots and policy-set recording; reasons are shown as recorded text.');
  limitations.push('Per-stage timings are not recorded; stages share the evaluation window.');

  // ── Reasons ────────────────────────────────────────────────────────────────
  const reasons: DecisionExplanation['reasons'] = (rec.reasonDetails && rec.reasonDetails.length === rec.reasons.length)
    ? rec.reasonDetails.map(r => {
        const d = REASON_REGISTRY[r.code];
        const params = sanitizeParams(r.params || {});
        return {
          code: r.code, category: d ? d.category : null, outcome: r.outcome, contributesToFinal: r.outcome === rec.decision,
          params, text: d ? renderTemplate(d.template, params) : sanitizeText(r.text, 400), recordedText: sanitizeText(r.text, 400),
          remediation: d ? d.remediation : null,
        };
      })
    : rec.reasons.map(t => ({ code: null, category: null, outcome: null, contributesToFinal: false, params: {}, text: sanitizeText(t, 400), recordedText: sanitizeText(t, 400), remediation: null }));
  if (rec.reasonDetails && rec.reasonDetails.some(r => !REASON_REGISTRY[r.code])) limitations.push('UNREGISTERED_REASON_CODE: at least one recorded code has no registry entry.');

  // ── Signals ────────────────────────────────────────────────────────────────
  const snap = rec.inputSnapshot;
  const sig = (signal: string, idx: number, provider: keyof typeof PROVIDER_SIGNALS, provenance: string, notEval: SignalStatus = 'NOT_EVALUATED'): ExplainedSignal => {
    if (idx < 0) return { signal, status: notEval, evaluation: notEval === 'NOT_APPLICABLE' ? 'NOT_APPLICABLE' : 'NOT_EVALUATED', detail: 'Not evaluated for this request.', provenance, evidenceRefs: [] };
    const e = trace[idx];
    const integrated = PROVIDER_SIGNALS[provider] === 'INTEGRATED';
    const status: SignalStatus = e.result === 'FAIL' ? 'FAILED' : integrated ? 'VERIFIED' : 'NOT_VERIFIED';
    return { signal, status, evaluation: e.result === 'NOT_EVALUATED' ? 'NOT_EVALUATED' : e.result, detail: sanitizeText(e.detail, 300), provenance: `${sanitizeText(e.source, 80)}; provider integration ${PROVIDER_SIGNALS[provider]}`, evidenceRefs: [`trace:${idx}`] };
  };
  const idExists = traceIndex(trace, 'identity.exists');
  const deviceRequired = !(snap?.application?.sensitivity === 'PUBLIC') ;
  const signals: ExplainedSignal[] = [
    idExists >= 0 ? sig('identity.directory', idExists, 'identityProvider', 'ZTNA identity directory') : sig('identity.directory', traceIndex(trace, 'identity.accountStatus'), 'identityProvider', 'ZTNA identity directory'),
    { signal: 'authentication.mfa_session', status: 'UNAVAILABLE', evaluation: 'NOT_EVALUATED', detail: 'Session-level MFA / authentication context is not observable: no identity provider integration supplies it (ZTNA-011). Shown neither as passed nor as failed.', provenance: `provider integration ${PROVIDER_SIGNALS.authenticationContext}`, evidenceRefs: [] },
    sig('identity.risk', traceIndex(trace, 'identity.riskLevel'), 'identityProvider', 'ZTNA identity directory'),
    sig('application.registration', traceIndex(trace, 'application.exists') >= 0 ? traceIndex(trace, 'application.exists') : traceIndex(trace, 'application.sensitivity'), 'ztnaProvider', 'ZTNA application inventory'),
    traceIndex(trace, 'device.exists') >= 0 ? sig('device.posture', traceIndex(trace, 'device.exists'), 'deviceSource', 'ZTNA device posture records')
      : sig('device.posture', traceIndex(trace, 'device.postureStatus'), 'deviceSource', 'ZTNA device posture records', schemaV >= 2 && !deviceRequired ? 'NOT_APPLICABLE' : 'NOT_EVALUATED'),
    sig('device.binding', traceIndex(trace, 'device.boundToUser'), 'deviceSource', 'ZTNA device posture records', schemaV >= 2 && !deviceRequired ? 'NOT_APPLICABLE' : 'NOT_EVALUATED'),
  ];
  // Network attributes are request-supplied and only evaluated by rule predicates.
  const netPreds = trace.map((e, i) => ({ e, i })).filter(x => x.e.step === 'POLICY_RULE' && ['allowedCountries', 'disallowedCountries', 'allowedIpRanges'].includes(x.e.attribute));
  const netStatus: SignalStatus = netPreds.length === 0 ? 'NOT_EVALUATED' : netPreds.some(x => x.e.result === 'FAIL') ? 'FAILED' : 'NOT_VERIFIED';
  signals.push({
    signal: 'network.context', status: netStatus, evaluation: netPreds.length === 0 ? 'NOT_EVALUATED' : netPreds.some(x => x.e.result === 'FAIL') ? 'FAIL' : 'PASS',
    detail: netPreds.length === 0 ? 'No evaluated rule referenced network attributes.' : `${netPreds.length} network predicate(s) evaluated on request-supplied attributes.`,
    provenance: `request attributes; gateway integration ${PROVIDER_SIGNALS.gateway}`, evidenceRefs: netPreds.map(x => `trace:${x.i}`),
  });

  // ── Stages ─────────────────────────────────────────────────────────────────
  const failed = (cat: string) => reasons.some(r => r.category === cat && r.outcome !== null && r.outcome !== 'ALLOW');
  const identitySig = signals[0], deviceSig = signals[4];
  const stages: ExplainedStage[] = [
    { stage: 'IDENTITY', state: identitySig.status === 'NOT_EVALUATED' ? 'PENDING' : (identitySig.status === 'FAILED' || failed('IDENTITY')) ? 'FAILED' : 'COMPLETED', detail: 'Directory identity lookup, account status and directory risk level.' },
    { stage: 'AUTHENTICATION_MFA', state: 'NOT_IMPLEMENTED', detail: 'Not available in this deployment: no identity-provider integration supplies authentication context (ZTNA-011).' },
    { stage: 'DEVICE_POSTURE', state: deviceSig.status === 'NOT_APPLICABLE' ? 'NOT_APPLICABLE' : deviceSig.evaluation === 'NOT_EVALUATED' ? 'SKIPPED' : (deviceSig.status === 'FAILED' || failed('DEVICE')) ? 'FAILED' : 'COMPLETED', detail: 'Device registration, user binding, posture status and freshness.' },
    { stage: 'NETWORK_CONTEXT', state: netPreds.length === 0 ? 'SKIPPED' : netStatus === 'FAILED' ? 'FAILED' : 'COMPLETED', detail: netPreds.length === 0 ? 'Executed only as rule predicates; no evaluated rule referenced network attributes.' : 'Evaluated as rule predicates on request-supplied attributes.' },
    { stage: 'POLICY_EVALUATION', state: failed('POLICY') ? 'FAILED' : 'COMPLETED', detail: 'Enforced policy set evaluated by the PDP.' },
    { stage: 'RISK_ASSESSMENT', state: signals[2].evaluation === 'NOT_EVALUATED' ? 'SKIPPED' : signals[2].status === 'FAILED' ? 'FAILED' : 'COMPLETED', detail: 'Directory identity risk level only; no separate risk engine exists.' },
    { stage: 'ENFORCEMENT', state: 'NOT_IMPLEMENTED', detail: 'Not available in this deployment: no policy enforcement point is integrated; the decision is returned to the caller.' },
    { stage: 'AUDIT', state: 'COMPLETED', detail: 'Decision recorded in the append-only decision store; ledger digest entry written when the explanation is built.' },
    { stage: 'CONTINUOUS_MONITORING', state: 'NOT_IMPLEMENTED', detail: 'Not applied per decision; continuous evaluation applies to sessions (CAE pipeline).' },
  ];

  // ── Policy trace ───────────────────────────────────────────────────────────
  const combining = trace.find(e => e.step === 'COMBINING');
  const m = combining ? /baseline=([A-Z_]+), policy=([A-Z_]+)/.exec(combining.detail) : null;
  const ruleEntries = (pid: string, rid: string) => trace.filter(e => e.step === 'POLICY_RULE' && e.policyId === pid && e.ruleId === rid);
  const decidingId = rec.policyId && rec.policyId !== 'NONE' ? rec.policyId : null;
  const finalRank = rec.decision;
  const policies: ExplainedPolicy[] = [];
  const refs = rec.policySet || null;
  const policyIdsFromTrace = [...new Set(trace.filter(e => e.step === 'POLICY_RULE' && e.policyId).map(e => e.policyId as string))];
  const list = refs ? refs : policyIdsFromTrace.map(pid => ({ policyId: pid, name: pid, version: null as any, contentHash: null as any, algorithm: null as any, applicable: true, ruleIds: [...new Set(trace.filter(e => e.policyId === pid && e.ruleId).map(e => e.ruleId as string))] }));
  for (const p of list) {
    if (!p.applicable) { policies.push({ policyId: p.policyId, name: sanitizeText(p.name), version: p.version, algorithm: p.algorithm, contentHash: p.contentHash, status: 'NOT_APPLICABLE', rules: [] }); continue; }
    let stopped = false;
    const rules: ExplainedRule[] = p.ruleIds.map(rid => {
      const es = ruleEntries(p.policyId, rid);
      if (es.length === 0) return { ruleId: rid, status: 'NOT_EVALUATED', effect: null, predicates: [], note: stopped || p.algorithm === 'FIRST_APPLICABLE' ? 'Not reached: FIRST_APPLICABLE stopped at an earlier matching permit rule.' : 'Not reached.' };
      const mEntry = es.find(e => e.attribute === 'rule.matched');
      const effect = mEntry ? (/effect ([A-Z_]+)/.exec(mEntry.detail)?.[1] || null) : null;
      const matched = mEntry?.value === true;
      if (matched && effect !== 'DENY' && p.algorithm === 'FIRST_APPLICABLE') stopped = true;
      return { ruleId: rid, status: matched ? 'MATCHED' : 'NOT_MATCHED', effect, predicates: es.filter(e => e.attribute !== 'rule.matched').map(e => ({ attribute: e.attribute, result: e.result, detail: sanitizeText(e.detail, 300) })) };
    });
    const anyMatched = rules.some(r => r.status === 'MATCHED');
    const status: ExplainedPolicy['status'] = p.policyId === decidingId ? 'DECIDING' : anyMatched ? 'MATCHED_NOT_DECIDING' : 'EVALUATED_NO_MATCH';
    const ep: ExplainedPolicy = { policyId: p.policyId, name: sanitizeText(p.name), version: p.version, algorithm: p.algorithm, contentHash: p.contentHash, status, rules };
    if (status === 'MATCHED_NOT_DECIDING') {
      const effects = rules.filter(r => r.status === 'MATCHED').map(r => r.effect).join(', ');
      ep.whyNotDeciding = `Matched (${effects}) but did not decide: the PDP reports the policy of a matching DENY rule, otherwise the first matching permit policy, and the final decision (${finalRank}) is the most restrictive outcome.`;
    }
    policies.push(ep);
  }
  if (!refs) limitations.push('POLICY_SET_NOT_RECORDED: policies that were not evaluated are not listed for this record.');

  // ── Conflicts ──────────────────────────────────────────────────────────────
  const matchedEffects = policies.flatMap(p => p.rules.filter(r => r.status === 'MATCHED').map(r => ({ policy: p.name, effect: r.effect || 'UNKNOWN' })));
  const conflicts: DecisionExplanation['conflicts'] = [];
  if (matchedEffects.some(x => x.effect === 'DENY') && matchedEffects.some(x => x.effect !== 'DENY')) {
    conflicts.push({ description: `Applicable rules disagreed: ${matchedEffects.map(x => `${x.policy}→${x.effect}`).join('; ')}.`, winner: 'DENY', rule: 'DENY_OVERRIDES across the enforced policy set' });
  } else if (new Set(matchedEffects.map(x => x.effect)).size > 1) {
    conflicts.push({ description: `Permit rules with different effects matched: ${matchedEffects.map(x => `${x.policy}→${x.effect}`).join('; ')}.`, winner: m?.[2] || 'UNKNOWN', rule: 'most restrictive permit effect' });
  }

  // ── Risk, remediation, summary ─────────────────────────────────────────────
  const risk = snap?.identity
    ? { assessed: true, source: 'Directory identity risk level (no separate risk engine)', level: sanitizeText(snap.identity.identityRiskLevel, 40), score: snap.identity.currentRiskScore }
    : { assessed: false, source: 'Not assessed: no identity snapshot recorded or identity not registered', level: null, score: null };
  const remediation = [...new Set(reasons.filter(r => r.outcome && r.outcome !== 'ALLOW' && r.remediation && r.code !== 'POLICY_PERMIT_RULE_MATCHED').map(r => r.remediation as string))];
  const decisive = reasons.filter(r => r.contributesToFinal);
  const summary = `${OUTCOME_LABELS[rec.decision] || rec.decision}. ${reasons.length} recorded reason(s)` + (decisive.length ? `; decisive: ${decisive.map(r => r.code || 'UNCODED').join(', ')}.` : '.');

  return {
    schemaVersion: EXPLANATION_SCHEMA_VERSION,
    templateVersion: EXPLANATION_TEMPLATE_VERSION,
    reasonRegistryVersion: REASON_REGISTRY_VERSION,
    decision: { decisionId: rec.decisionId, correlationId: rec.correlationId, evaluatedAt: rec.evaluatedAt, outcome: rec.decision, outcomeLabel: OUTCOME_LABELS[rec.decision] || rec.decision, subjectUserId: rec.subjectUserId, applicationId: rec.applicationId, deviceId: rec.deviceId || null, decidingPolicyId: decidingId, decidingPolicyVersion: decidingId ? rec.policyVersion : null },
    evaluator: { engineVersion: rec.engineVersion, combiningAlgorithm: rec.combiningAlgorithm || null, recordSchemaVersion: schemaV },
    summary,
    reasons,
    signals,
    stages,
    policyTrace: { recorded: !!refs, combiningRule: COMBINING_RULE, baselineOutcome: m?.[1] || null, policyOutcome: m?.[2] || null, policies },
    conflicts,
    risk,
    remediation,
    limitations,
    integrity: { decisionDigest, inputDigest: rec.inputDigest || null },
  };
}

/**
 * Independent consistency checker (does not use the renderer). Returns violations.
 *  1. explanation outcome == recorded outcome
 *  2. every coded reason in the explanation exists in the recorded reasons (code + text)
 *  3. the deciding policy is the one the engine reported
 *  4. no signal is VERIFIED unless its provider is INTEGRATED and it cites PASS evidence
 */
export function checkExplanationConsistency(rec: ZtnaAccessDecision, ex: DecisionExplanation): string[] {
  const v: string[] = [];
  if (ex.decision.outcome !== rec.decision) v.push(`OUTCOME_MISMATCH ${ex.decision.outcome} != ${rec.decision}`);
  if (ex.reasons.length !== rec.reasons.length) v.push(`REASON_COUNT ${ex.reasons.length} != ${rec.reasons.length}`);
  ex.reasons.forEach((r, i) => {
    if (r.recordedText !== sanitizeText(rec.reasons[i] ?? '', 400)) v.push(`REASON_TEXT_NOT_IN_RECORD #${i}`);
    if (r.code === null) { if (rec.reasonDetails && rec.reasonDetails.length === rec.reasons.length) v.push(`REASON_CODE_DROPPED #${i}`); return; }
    const d = rec.reasonDetails?.[i];
    if (!d || d.code !== r.code || d.outcome !== r.outcome) v.push(`REASON_NOT_IN_RECORD #${i} ${r.code}`);
    if (r.contributesToFinal !== (r.outcome === rec.decision)) v.push(`REASON_CONTRIBUTION #${i}`);
  });
  const engineDeciding = rec.policyId && rec.policyId !== 'NONE' ? rec.policyId : null;
  if (ex.decision.decidingPolicyId !== engineDeciding) v.push(`DECIDING_POLICY ${ex.decision.decidingPolicyId} != ${engineDeciding}`);
  const deciding = ex.policyTrace.policies.filter(p => p.status === 'DECIDING').map(p => p.policyId);
  if (engineDeciding && rec.policySet && (deciding.length !== 1 || deciding[0] !== engineDeciding)) v.push(`TRACE_DECIDING_POLICY ${deciding.join(',')} != ${engineDeciding}`);
  const trace = rec.trace || [];
  for (const s of ex.signals) {
    if (s.status !== 'VERIFIED') continue;
    const ok = s.evidenceRefs.some(ref => { const i = Number(ref.split(':')[1]); return trace[i] && (trace[i].result === 'PASS' || trace[i].result === 'INFO'); });
    if (!ok) v.push(`VERIFIED_WITHOUT_EVIDENCE ${s.signal}`);
    if (!Object.values(PROVIDER_SIGNALS).includes('INTEGRATED')) v.push(`VERIFIED_WITHOUT_PROVIDER ${s.signal}`);
  }
  if (ex.integrity.inputDigest !== (rec.inputDigest || null)) v.push('INPUT_DIGEST_MISMATCH');
  return v;
}

export class ZtnaDecisionExplanationService {
  private static instance: ZtnaDecisionExplanationService;
  public static getInstance(): ZtnaDecisionExplanationService {
    if (!ZtnaDecisionExplanationService.instance) ZtnaDecisionExplanationService.instance = new ZtnaDecisionExplanationService();
    return ZtnaDecisionExplanationService.instance;
  }

  /**
   * Idempotent build for one decision (outbox consumer). Redelivery is a no-op; a stored
   * explanation whose decision digest differs from the current row is reported as a conflict
   * and never overwritten. Never throws to the caller.
   */
  public buildAndStore(tenantId: string, decisionId: string): { status: 'BUILT' | 'ALREADY_BUILT' | 'FAILED' | 'NOT_FOUND' | 'CONFLICT' } {
    let row: DecisionRow | null = null;
    try {
      row = ztnaDecisionRepository.getDecision(tenantId, decisionId);
      if (!row || !row.recordJson) return { status: 'NOT_FOUND' };
      const digest = sha256(row.recordJson);
      const existing = ztnaDecisionRepository.getExplanations(tenantId, decisionId).filter(e => e.templateVersion === EXPLANATION_TEMPLATE_VERSION);
      const built = existing.find(e => e.status === 'BUILT');
      if (built) {
        if (built.decisionDigest !== digest) {
          enterpriseAuditService.recordAuditLog({ tenantId, action: 'ZTNA_DECISION_EXPLANATION_CONFLICT', entity: 'ZTNA_DECISION', entityId: decisionId, actor: 'system:ztna-decision-explainer', actorRole: 'SYSTEM', result: 'FAILURE', newState: { storedDigest: built.decisionDigest, currentDigest: digest } });
          return { status: 'CONFLICT' };
        }
        return { status: 'ALREADY_BUILT' };
      }
      const rec = parseDecisionRecord(row);
      if (!rec) throw Object.assign(new Error('unparseable record'), { code: 'RECORD_UNPARSEABLE' });
      const ex = buildExplanation(rec, digest);
      const violations = checkExplanationConsistency(rec, ex);
      if (violations.length) throw Object.assign(new Error('consistency'), { code: `CONSISTENCY_VIOLATION:${violations[0].split(' ')[0]}` });
      const json = JSON.stringify(ex);
      const exDigest = sha256(json);
      // Ledger entry binds the decision digest (and the explanation digest) into the hash chain.
      const ledgerParams = {
        tenantId, action: 'ZTNA_DECISION_EXPLAINED', entity: 'ZTNA_DECISION', entityId: decisionId, actor: 'system:ztna-decision-explainer', actorRole: 'SYSTEM',
        correlationId: rec.correlationId, newState: { decision: rec.decision, decisionDigest: digest, explanationDigest: exDigest, templateVersion: EXPLANATION_TEMPLATE_VERSION, engineVersion: rec.engineVersion },
      };
      const explanationRow = (ledger: { id?: string; integrityHash?: string } | null) => ({
        id: `dex-${crypto.randomUUID()}`, tenantId, decisionId, schemaVersion: DECISION_INTELLIGENCE_SCHEMA_VERSION, templateVersion: EXPLANATION_TEMPLATE_VERSION,
        evaluatorVersion: rec.engineVersion, status: 'BUILT' as const, explanationJson: json, errorCode: null, decisionDigest: digest, explanationDigest: exDigest,
        ledgerRecordId: ledger?.id || null, ledgerIntegrityHash: ledger?.integrityHash || null, createdAt: new Date().toISOString(),
      });
      const reasonRows = (rec.reasonDetails || []).map(r => ({ code: r.code, outcome: r.outcome }));
      if (supportsAtomicAudit()) {
        // Z7P-F-11: idempotency check, explanation insert and ledger append commit together in
        // the ledger's write transaction (one connection). A concurrent worker that loses the
        // race finds the row inside its own transaction and aborts before anything is appended.
        let hookExecuted = false;
        try {
          (enterpriseAuditService as any).recordAuditLog(ledgerParams, {
            inTransaction: (ledger: { id: string; integrityHash: string }) => {
              hookExecuted = true;
              if (!ztnaDecisionRepository.insertExplanationInCurrentTransaction(explanationRow(ledger), reasonRows, rec.evaluatedAt)) throw ALREADY_DONE;
            },
          });
          // L9 Workstream F: never trust that the hook ran (doubles / other implementations may ignore it).
          // No row was written, so report a retryable failure and leave the decision PENDING (no FAILED marker).
          if (!hookExecuted) return { status: 'FAILED' };
          return { status: 'BUILT' };
        } catch (e) {
          if (e === ALREADY_DONE) return { status: 'ALREADY_BUILT' };
          throw e;
        }
      }
      // Legacy path (platform audit service without the atomic hook): NOT safe across processes
      // (Z7P-F-11 remains open on this path). Kept unchanged for compatibility.
      const ledger = enterpriseAuditService.recordAuditLog(ledgerParams);
      const inserted = ztnaDecisionRepository.insertExplanation(explanationRow(ledger as any), reasonRows, rec.evaluatedAt);
      return { status: inserted ? 'BUILT' : 'ALREADY_BUILT' };
    } catch (err: any) {
      // Transient lock contention is not a build failure: record nothing, stay PENDING, retry on the next sweep.
      if (isTransientDbError(err)) return { status: 'FAILED' };
      try {
        if (row && row.recordJson) {
          ztnaDecisionRepository.insertExplanation({
            id: `dex-${crypto.randomUUID()}`, tenantId, decisionId, schemaVersion: DECISION_INTELLIGENCE_SCHEMA_VERSION, templateVersion: EXPLANATION_TEMPLATE_VERSION,
            evaluatorVersion: PDP_ENGINE_VERSION, status: 'FAILED', explanationJson: null, errorCode: sanitizeText(err?.code || 'BUILD_ERROR', 80),
            decisionDigest: sha256(row.recordJson), explanationDigest: null, ledgerRecordId: null, ledgerIntegrityHash: null, createdAt: new Date().toISOString(),
          }, [], row.evaluatedAt);
        }
      } catch { /* the decision stays EXPLANATION_PENDING and is retried by the sweep */ }
      return { status: 'FAILED' };
    }
  }

  /** Outbox sweep: builds missing explanations (bounded). */
  public sweep(tenantId: string, limit = 200): { attempted: number; built: number; failed: number } {
    const ids = ztnaDecisionRepository.pendingExplanationIds(tenantId, EXPLANATION_TEMPLATE_VERSION, limit);
    let built = 0, failed = 0;
    for (const id of ids) {
      const r = this.buildAndStore(tenantId, id);
      if (r.status === 'BUILT') built++;
      else if (r.status === 'FAILED') failed++;
    }
    return { attempted: ids.length, built, failed };
  }

  /** Stored explanation (authoritative) plus status; never re-renders into the stored record. */
  public getExplanation(tenantId: string, decisionId: string): { status: ExplanationStatus; explanation: DecisionExplanation | null; storedAt: string | null; errorCode: string | null; ledgerRecordId: string | null; explanationDigest: string | null } | null {
    const row = ztnaDecisionRepository.getDecision(tenantId, decisionId);
    if (!row) return null;
    const ex = ztnaDecisionRepository.getExplanations(tenantId, decisionId).filter(e => e.templateVersion === EXPLANATION_TEMPLATE_VERSION);
    const built = ex.find(e => e.status === 'BUILT');
    if (built) return { status: 'EXPLANATION_BUILT', explanation: JSON.parse(built.explanationJson as string), storedAt: built.createdAt, errorCode: null, ledgerRecordId: built.ledgerRecordId, explanationDigest: built.explanationDigest };
    const failed = ex.find(e => e.status === 'FAILED');
    if (failed) return { status: 'EXPLANATION_FAILED', explanation: null, storedAt: failed.createdAt, errorCode: failed.errorCode, ledgerRecordId: null, explanationDigest: null };
    return { status: 'EXPLANATION_PENDING', explanation: null, storedAt: null, errorCode: null, ledgerRecordId: null, explanationDigest: null };
  }

  /** Decision timeline (read model). Distinguishes executed-and-failed, never-executed and not-available stages. */
  public getTimeline(tenantId: string, decisionId: string) {
    const row = ztnaDecisionRepository.getDecision(tenantId, decisionId);
    if (!row) return null;
    const rec = parseDecisionRecord(row);
    const view = this.getExplanation(tenantId, decisionId)!;
    const end = row.evaluatedAt;
    const start = rec ? new Date(new Date(end).getTime() - Math.ceil(rec.evaluationLatencyMs || 0)).toISOString() : end;
    const stages = (view.explanation?.stages || []).map(s => ({
      ...s, startedAt: s.state === 'NOT_IMPLEMENTED' || s.state === 'SKIPPED' || s.state === 'NOT_APPLICABLE' ? null : start,
      endedAt: s.state === 'NOT_IMPLEMENTED' || s.state === 'SKIPPED' || s.state === 'NOT_APPLICABLE' ? null : end,
      execution: s.state === 'NOT_IMPLEMENTED' ? 'NOT_AVAILABLE_IN_DEPLOYMENT' : s.state === 'SKIPPED' || s.state === 'NOT_APPLICABLE' ? 'NEVER_EXECUTED' : s.state === 'FAILED' ? 'EXECUTED_FAILED' : 'EXECUTED',
      correlationId: rec?.correlationId || null,
    }));
    const events: Array<{ at: string | null; type: string; detail: string; ref: string | null }> = [
      { at: start, type: 'EVALUATION_STARTED', detail: 'PDP evaluation started (derived from recorded latency).', ref: rec?.correlationId || null },
      { at: end, type: 'DECISION_RECORDED', detail: `Decision ${row.decision} recorded.`, ref: row.id },
    ];
    for (const s of rec?.shadowEvaluations || []) events.push({ at: end, type: 'SHADOW_EVALUATION', detail: `MONITOR policy v${s.version} would decide ${s.decision} (not enforced).`, ref: s.policyId });
    if (view.status === 'EXPLANATION_BUILT') {
      events.push({ at: view.storedAt, type: 'EXPLANATION_BUILT', detail: `Template ${EXPLANATION_TEMPLATE_VERSION}.`, ref: view.explanationDigest });
      events.push({ at: view.storedAt, type: 'LEDGER_ENTRY', detail: 'Decision and explanation digests appended to the audit ledger.', ref: view.ledgerRecordId });
    } else if (view.status === 'EXPLANATION_FAILED') events.push({ at: view.storedAt, type: 'EXPLANATION_FAILED', detail: `Build failed (${view.errorCode}). Access was not affected.`, ref: null });
    else events.push({ at: null, type: 'EXPLANATION_PENDING', detail: 'Explanation not built yet. Access is not affected.', ref: null });
    for (const r of ztnaDecisionRepository.getReplays(tenantId, decisionId)) events.push({ at: r.createdAt, type: `REPLAY_${r.result}`, detail: `${r.mode}${r.reasonCode ? ` (${r.reasonCode})` : ''}`, ref: r.id });
    events.sort((a, b) => (a.at || '9999').localeCompare(b.at || '9999'));
    return { decisionId: row.id, correlationId: rec?.correlationId || null, explanationStatus: view.status, stages, events, note: 'Per-stage timings are not recorded; executed stages share the evaluation window.' };
  }

  /**
   * Evidence references: digests and redacted summaries only. Network identifiers are
   * masked; dangling references (policy refs without a retrievable version) are flagged.
   */
  public getEvidence(tenantId: string, decisionId: string) {
    const row = ztnaDecisionRepository.getDecision(tenantId, decisionId);
    if (!row) return null;
    const rec = parseDecisionRecord(row);
    const trace = rec?.trace || [];
    const maskIp = (s: string) => s.replace(/\b(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}\b/g, '$1.$2.x.x');
    const items = trace.map((e, i) => ({
      ref: `trace:${i}`, attribute: e.attribute, step: e.step, result: e.result, source: sanitizeText(e.source, 80), observedAt: e.observedAt, freshnessSeconds: e.freshnessSeconds,
      classification: e.attribute.startsWith('identity') ? 'IDENTITY_ATTRIBUTE' : e.attribute.startsWith('device') ? 'DEVICE_ATTRIBUTE' : ['allowedIpRanges', 'allowedCountries', 'disallowedCountries'].includes(e.attribute) ? 'NETWORK_ATTRIBUTE' : 'POLICY_EVALUATION',
      summary: maskIp(sanitizeText(e.detail, 300)), digest: sha256(JSON.stringify(e)),
    }));
    const policies = (rec?.policySet || []).map(p => {
      const snap = ztnaRepository.getPolicyVersionSnapshot(tenantId, p.policyId, p.version);
      const current = ztnaRepository.getPolicyById(tenantId, p.policyId);
      const resolvable = !!snap || (!!current && current.currentVersion === p.version && current.hashSignature === p.contentHash);
      const hashMatches = snap ? snap.hashSignature === p.contentHash : resolvable;
      return { ref: `policy:${p.policyId}@v${p.version}`, contentHash: p.contentHash, resolvable, hashMatches, dangling: !resolvable };
    });
    const view = this.getExplanation(tenantId, decisionId)!;
    return {
      decisionId: row.id, decisionDigest: row.recordJson ? sha256(row.recordJson) : null, inputDigest: rec?.inputDigest || null,
      explanationDigest: view.explanationDigest, ledgerRecordId: view.ledgerRecordId, items, policies,
      danglingReferences: policies.filter(p => p.dangling).map(p => p.ref),
      redaction: 'Summaries are redacted: network addresses masked to /16; no credentials, tokens or session material are stored.',
    };
  }
}

export const ztnaDecisionExplanationService = ZtnaDecisionExplanationService.getInstance();

// Outbox kick: build right after a decision is recorded (never on the decision path).
registerDecisionRecordedHook((tenantId, decisionId) => { ztnaDecisionExplanationService.buildAndStore(tenantId, decisionId); });
