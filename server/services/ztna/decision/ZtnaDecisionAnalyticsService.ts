// ============================================================================
// SKANDA ZTNA — DECISION ANALYTICS (P1 item 7, ADR-010)
// Path: server/services/ztna/decision/ZtnaDecisionAnalyticsService.ts
//
// Server-side, tenant-scoped aggregates only (no per-user ranking or profiling).
// Every metric is defined in METRIC_DICTIONARY. A metric whose source does not exist
// in the platform is returned as { available: false } — never as zero.
// Replays are stored separately and are never counted here.
// ============================================================================

import { ztnaDecisionRepository } from '../../../repositories/ZtnaDecisionRepository.js';
import { ztnaRepository } from '../../../repositories/ZtnaRepository.js';
import { EXPLANATION_TEMPLATE_VERSION, REASON_REGISTRY } from './ZtnaDecisionReasonRegistry.js';
import { OUTCOME_LABELS } from './ZtnaDecisionExplanationService.js';
import { ZtnaError } from '../ZtnaErrors.js';
import { sanitizeText } from './ZtnaDecisionReasonRegistry.js';

export const METRIC_DICTIONARY = [
  { id: 'decisionsTotal', definition: 'Recorded (non-simulated) PDP decisions in the window', source: 'ztna_decisions', window: 'request window', scope: 'tenant' },
  { id: 'byOutcome', definition: 'Decisions per recorded outcome', source: 'ztna_decisions.decision', window: 'request window', scope: 'tenant' },
  { id: 'deniedByPolicy', definition: 'Decisions with outcome DENY (access refused by policy or baseline checks — the control working, not user misconduct)', source: 'ztna_decisions.decision', window: 'request window', scope: 'tenant' },
  { id: 'byReason', definition: 'Structured reason occurrences per code (explained decisions only; see explanationCoverage)', source: 'ztna_decision_reasons', window: 'request window', scope: 'tenant' },
  { id: 'byPolicy', definition: 'Decisions per deciding policy and outcome (NONE = no policy decided)', source: 'ztna_decisions.matched_policy_id', window: 'request window', scope: 'tenant' },
  { id: 'byApplication', definition: 'Decisions per application and outcome', source: 'ztna_decisions.application_id', window: 'request window', scope: 'tenant' },
  { id: 'trend', definition: 'Decisions per hour (≤ 48 h windows) or per day, per outcome', source: 'ztna_decisions.evaluated_at', window: 'request window', scope: 'tenant' },
  { id: 'riskDistribution', definition: 'Decisions per directory identity risk level recorded at decision time (record schema v2 only)', source: 'ztna_decisions.record_json.inputSnapshot', window: 'request window', scope: 'tenant' },
  { id: 'explanationCoverage', definition: 'Decisions with a BUILT / FAILED / PENDING explanation for the current template', source: 'ztna_decision_explanations', window: 'request window', scope: 'tenant' },
  { id: 'byGateway', definition: 'Decisions per gateway', source: 'none — no gateway signal is recorded on decisions', window: '-', scope: 'tenant', available: false },
  { id: 'pendingApprovals', definition: 'Decisions awaiting approval', source: 'none — the PDP never emits REQUIRE_APPROVAL', window: '-', scope: 'tenant', available: false },
];

const MAX_WINDOW_DAYS = 90;

export function parseWindow(q: any): { fromIso: string; toIso: string } {
  const now = Date.now();
  const to = q?.to ? Date.parse(String(q.to)) : now;
  const from = q?.from ? Date.parse(String(q.from)) : to - 7 * 86400e3;
  if (!Number.isFinite(from) || !Number.isFinite(to)) throw new ZtnaError('VALIDATION_ERROR', 'from/to must be ISO-8601 timestamps');
  if (from > to) throw new ZtnaError('VALIDATION_ERROR', 'from must be before to');
  if (to - from > MAX_WINDOW_DAYS * 86400e3) throw new ZtnaError('VALIDATION_ERROR', `The window may not exceed ${MAX_WINDOW_DAYS} days`);
  return { fromIso: new Date(from).toISOString(), toIso: new Date(to).toISOString() };
}

export class ZtnaDecisionAnalyticsService {
  private static instance: ZtnaDecisionAnalyticsService;
  public static getInstance(): ZtnaDecisionAnalyticsService {
    if (!ZtnaDecisionAnalyticsService.instance) ZtnaDecisionAnalyticsService.instance = new ZtnaDecisionAnalyticsService();
    return ZtnaDecisionAnalyticsService.instance;
  }

  public summary(tenantId: string, query: any) {
    const { fromIso, toIso } = parseWindow(query);
    const R = ztnaDecisionRepository;
    const byOutcome = R.countByOutcome(tenantId, fromIso, toIso).map(r => ({ ...r, count: Number(r.count), label: OUTCOME_LABELS[r.key as keyof typeof OUTCOME_LABELS] || r.key }));
    const total = byOutcome.reduce((a, r) => a + r.count, 0);
    const policyNames = new Map(ztnaRepository.getPolicies(tenantId).map(p => [p.id, sanitizeText(p.name)]));
    const appNames = new Map(ztnaRepository.getApplications(tenantId).map(a => [a.id, sanitizeText(a.name)]));
    const hours = (Date.parse(toIso) - Date.parse(fromIso)) / 3600e3;
    const coverage = R.explanationCoverage(tenantId, fromIso, toIso, EXPLANATION_TEMPLATE_VERSION);
    return {
      window: { from: fromIso, to: toIso },
      metrics: {
        decisionsTotal: { available: true, value: total },
        byOutcome: { available: true, value: byOutcome },
        deniedByPolicy: { available: true, value: byOutcome.find(r => r.key === 'DENY')?.count || 0 },
        byReason: { available: true, value: R.countByReason(tenantId, fromIso, toIso).map(r => ({ ...r, count: Number(r.count), category: REASON_REGISTRY[r.key]?.category || null })) },
        byPolicy: { available: true, value: R.countByPolicy(tenantId, fromIso, toIso).map(r => ({ ...r, count: Number(r.count), name: r.key && r.key !== 'NONE' ? policyNames.get(r.key) || 'Unknown policy' : 'No deciding policy' })) },
        byApplication: { available: true, value: R.countByApplication(tenantId, fromIso, toIso).map(r => ({ ...r, count: Number(r.count), name: appNames.get(r.key) || 'Unregistered application' })) },
        trend: { available: true, bucket: hours <= 48 ? 'hour' : 'day', value: R.trend(tenantId, fromIso, toIso, hours <= 48 ? 13 : 10).map(r => ({ ...r, count: Number(r.count) })) },
        riskDistribution: { available: true, value: R.riskDistribution(tenantId, fromIso, toIso).map(r => ({ key: r.key === null ? 'NOT_RECORDED' : sanitizeText(r.key, 40), count: Number(r.count) })) },
        explanationCoverage: { available: true, value: { ...coverage, pending: coverage.total - coverage.built - coverage.failed } },
        byGateway: { available: false, reason: 'No gateway signal is recorded on decisions (gateway integration ABSENT).' },
        pendingApprovals: { available: false, reason: 'The PDP never emits REQUIRE_APPROVAL; no approval workflow is attached to decisions.' },
      },
      dictionary: METRIC_DICTIONARY,
    };
  }
}

export const ztnaDecisionAnalyticsService = ZtnaDecisionAnalyticsService.getInstance();
