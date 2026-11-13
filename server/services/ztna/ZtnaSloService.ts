// ============================================================================
// SKANDA ZTNA — MEASURED SLO SERVICE (Tier P0 item 5)
// Path: server/services/ztna/ZtnaSloService.ts
//
// Computes latency percentiles ONLY from recorded timestamps. When there are no
// samples, values are null ("no data") — never estimated.
//   pdpEvaluation           : decision engine evaluation time (ztna_decisions)
//   eventToDecision         : event received → CAE decided an action
//   eventToEnforcementRequest: event received → enforcement command recorded
//   eventToConfirmation     : event received → provider confirmation (CONFIRMED only)
// Targets are PROPOSED defaults pending sign-off (docs/ztna/slo-report.md).
// ============================================================================

import { ztnaRepository, percentile } from '../../repositories/ZtnaRepository.js';

export const PROPOSED_SLO_TARGETS_MS = {
  pdpEvaluationP95: 25,
  eventToDecisionP95: 1000,
  eventToEnforcementRequestP95: 2000,
  eventToConfirmationP95: 60000,
} as const;

export interface SloMetric {
  metric: string;
  providerType: string;
  samples: number;
  p50Ms: number | null;
  p95Ms: number | null;
  targetP95Ms: number;
  status: 'MET' | 'BREACHED' | 'NO_DATA';
}

function diffMs(a?: string, b?: string): number | null {
  if (!a || !b) return null;
  const v = new Date(b).getTime() - new Date(a).getTime();
  return Number.isFinite(v) && v >= 0 ? v : null;
}

function metric(name: string, providerType: string, values: number[], target: number): SloMetric {
  const p50 = percentile(values, 50);
  const p95 = percentile(values, 95);
  return {
    metric: name,
    providerType,
    samples: values.length,
    p50Ms: p50 === null ? null : Math.round(p50 * 1000) / 1000,
    p95Ms: p95 === null ? null : Math.round(p95 * 1000) / 1000,
    targetP95Ms: target,
    status: p95 === null ? 'NO_DATA' : p95 <= target ? 'MET' : 'BREACHED',
  };
}

export class ZtnaSloService {
  private static instance: ZtnaSloService;
  public static getInstance(): ZtnaSloService {
    if (!ZtnaSloService.instance) ZtnaSloService.instance = new ZtnaSloService();
    return ZtnaSloService.instance;
  }

  public compute(tenantId: string, windowHours = 24): { tenantId: string; windowHours: number; computedAt: string; metrics: SloMetric[] } {
    const sinceIso = new Date(Date.now() - windowHours * 3600 * 1000).toISOString();
    const decisions = ztnaRepository.getDecisions(tenantId, 500).filter(d => d.evaluatedAt >= sinceIso);
    const actions = ztnaRepository.getEnforcementActions(tenantId, { sinceIso, limit: 5000 }).filter(a => a.eventReceivedAt);

    const metrics: SloMetric[] = [
      metric('pdpEvaluation', 'ALL', decisions.map(d => d.evaluationLatencyMs), PROPOSED_SLO_TARGETS_MS.pdpEvaluationP95),
    ];
    const providers = Array.from(new Set(actions.map(a => a.providerType)));
    for (const p of ['ALL', ...providers]) {
      const subset = p === 'ALL' ? actions : actions.filter(a => a.providerType === p);
      const pick = (f: (a: typeof actions[number]) => number | null) => subset.map(f).filter((v): v is number => v !== null);
      metrics.push(metric('eventToDecision', p, pick(a => diffMs(a.eventReceivedAt, a.decidedAt)), PROPOSED_SLO_TARGETS_MS.eventToDecisionP95));
      metrics.push(metric('eventToEnforcementRequest', p, pick(a => diffMs(a.eventReceivedAt, a.requestedAt)), PROPOSED_SLO_TARGETS_MS.eventToEnforcementRequestP95));
      metrics.push(metric('eventToConfirmation', p, pick(a => a.status === 'ENFORCEMENT_CONFIRMED' ? diffMs(a.eventReceivedAt, a.confirmedAt) : null), PROPOSED_SLO_TARGETS_MS.eventToConfirmationP95));
    }
    return { tenantId, windowHours, computedAt: new Date().toISOString(), metrics };
  }
}

export const ztnaSloService = ZtnaSloService.getInstance();
