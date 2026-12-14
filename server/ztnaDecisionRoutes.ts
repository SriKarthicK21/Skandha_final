// ============================================================================
// SKANDA ZTNA — DECISION INTELLIGENCE ROUTES (P1 item 7, ADR-010)
// Path: server/ztnaDecisionRoutes.ts
//
// Registered once on the existing ztnaRouter (inherits authenticateTenant and the ZTNA
// feature flag; same error envelope). Tenant comes only from verified claims. Objects of
// another tenant return the same 404 as nonexistent objects. Every route checks its own
// permission explicitly and fails closed (no reliance on role fall-through).
//
// Permissions (registry additions not permitted by the Invocation → change request
// ZTNA-CR-007-01 proposes ztna.decision.{read,evidence,replay,analytics}). Interim mapping
// onto existing names:
//   read / explanation / timeline / policy trace / evidence / compare → ztna.analyst
//   analytics (aggregates only)                                       → ztna.viewer
//   replay (administrative)                                            → ztna.policy_admin + step-up MFA
// ============================================================================

import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { ztnaDecisionRepository, parseDecisionRecord } from './repositories/ZtnaDecisionRepository.js';
import { ztnaDecisionExplanationService, OUTCOME_LABELS, OUTCOME_SUPPORT, PROVIDER_SIGNALS } from './services/ztna/decision/ZtnaDecisionExplanationService.js';
import { ztnaDecisionReplayService } from './services/ztna/decision/ZtnaDecisionReplayService.js';
import { ztnaDecisionAnalyticsService, parseWindow } from './services/ztna/decision/ZtnaDecisionAnalyticsService.js';
import { REASON_REGISTRY, EXPLANATION_TEMPLATE_VERSION, sanitizeText } from './services/ztna/decision/ZtnaDecisionReasonRegistry.js';
import { requireStepUp } from './services/ztna/ZtnaStepUpService.js';
import { ztnaFeatureFlagService } from './services/ztna/ZtnaFeatureFlagService.js';
import { ZtnaError, ZtnaActor } from './services/ztna/ZtnaErrors.js';
import { enterpriseAuditService } from './services/EnterpriseAuditService.js';

// ── WS-E viewer narrowing (SKANDA-ZTNA-P1-I7-PROD-001; owner-confirmed "as stated") ──
// GET /decisions (ztna.viewer) previously returned full decision records, including the
// identity e-mail, source IP, input snapshot and trace (Z7-F-09 / CR-Z7-05). It now returns
// an explicit field allowlist: exactly the fields the Command Center table renders. Subject
// identifiers that are e-mail shaped (ZTNA user ids are free text) are replaced by a stable
// unkeyed reference; reason text is scrubbed of e-mail addresses. Narrowing only: full
// detail remains on the ztna.analyst routes below, unchanged.
// Any '@'-joined token is treated as an address (deliberately broad: over-redaction is safe).
const EMAIL_RE = /[^\s@'"<>(),;]+@[^\s@'"<>(),;]+/g;
const EMAIL_SHAPED = /@/;
export function subjectReference(tenantId: string, subjectUserId: string | undefined | null): string {
  const s = String(subjectUserId ?? '');
  if (!s) return 'UNKNOWN';
  if (!EMAIL_SHAPED.test(s)) return s;
  // Display reference only. Unkeyed: not an anonymisation control (a keyed pseudonym needs
  // the key-management decision of WS-E).
  return 'subj_' + crypto.createHash('sha256').update(`${tenantId}\u0000${s}`).digest('hex').slice(0, 16);
}
export function scrubEmails(text: unknown): string {
  return String(text ?? '').replace(EMAIL_RE, '[redacted-email]');
}
export function toViewerDecisionSummary(d: any): Record<string, unknown> {
  return {
    decisionId: d?.decisionId,
    decision: d?.decision,
    evaluatedAt: d?.evaluatedAt,
    evaluationLatencyMs: typeof d?.evaluationLatencyMs === 'number' ? d.evaluationLatencyMs : null,
    reasons: Array.isArray(d?.reasons) ? d.reasons.map(scrubEmails) : [],
    subjectUserId: subjectReference(d?.tenantId, d?.subjectUserId),
    applicationId: d?.applicationId ?? null,
    isSimulation: d?.isSimulation === true,
  };
}

const CORRELATION_RE = /^[A-Za-z0-9._:-]{8,128}$/;
// Item-7 route paths only (the pre-existing GET /decisions list is registered elsewhere).
const DECISION_ROUTE_PATHS = ['/decisions/meta', '/decisions/explorer', '/decisions/analytics', '/decisions/compare', '/decisions/:id', '/decisions/:id/:sub'];

type Handler = (req: Request, res: Response) => unknown | Promise<unknown>;
export interface DecisionRouteDeps {
  wrap: (fallback: string, h: Handler) => (req: Request, res: Response) => Promise<void>;
  requirePermission: (perm: string) => (req: Request, res: Response, next: NextFunction) => unknown;
  getTenantId: (req: Request) => string;
  getActor: (req: Request) => ZtnaActor;
}

const DECISIONS = new Set(Object.keys(OUTCOME_LABELS));
const ID_RE = /^[A-Za-z0-9_\-:.]{1,128}$/;
const MAX_PAGE = 100;

// ── Module-local rate limiter (no reusable limiter exists in the platform; single-process) ──
const windows = new Map<string, number[]>();
export function rateLimit(bucket: string, max: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${bucket}:${req.tenantContext?.tenantId || '-'}:${req.tenantContext?.userId || '-'}`;
    const now = Date.now();
    const hits = (windows.get(key) || []).filter(t => now - t < windowMs);
    if (hits.length >= max) {
      res.setHeader('Retry-After', String(Math.ceil((windowMs - (now - hits[0])) / 1000)));
      return res.status(429).json({ success: false, error: 'Too many requests for this operation; retry later', code: 'RATE_LIMITED' });
    }
    hits.push(now);
    windows.set(key, hits);
    next();
  };
}
/** Test hook. */
export function resetDecisionRateLimits(): void { windows.clear(); }

function str(v: unknown, re: RegExp = ID_RE): string | undefined {
  if (v === undefined) return undefined;
  if (typeof v !== 'string' || !re.test(v)) throw new ZtnaError('VALIDATION_ERROR', 'Invalid filter value');
  return v;
}
function decodeCursor(c: unknown): { evaluatedAt: string; id: string } | null {
  if (c === undefined) return null;
  try {
    const [evaluatedAt, id] = Buffer.from(String(c), 'base64url').toString('utf8').split('|');
    if (!evaluatedAt || !Number.isFinite(Date.parse(evaluatedAt)) || !id || !ID_RE.test(id)) throw new Error('bad');
    return { evaluatedAt, id };
  } catch { throw new ZtnaError('VALIDATION_ERROR', 'Invalid cursor'); }
}
const encodeCursor = (evaluatedAt: string, id: string) => Buffer.from(`${evaluatedAt}|${id}`, 'utf8').toString('base64url');

const ALLOWED_QUERY = new Set(['decision', 'applicationId', 'userId', 'policyId', 'reasonCode', 'from', 'to', 'cursor', 'limit']);

/** List-row projection: no e-mail, no trace, no network identifiers. */
function listItem(row: ReturnType<typeof ztnaDecisionRepository.getDecision> & {}) {
  const rec = parseDecisionRecord(row);
  return {
    decisionId: row.id, evaluatedAt: row.evaluatedAt, decision: row.decision, outcomeLabel: OUTCOME_LABELS[row.decision as keyof typeof OUTCOME_LABELS] || row.decision,
    subjectUserId: row.subjectUserId, applicationId: row.applicationId, deviceId: rec?.deviceId || null,
    decidingPolicyId: row.matchedPolicyId && row.matchedPolicyId !== 'NONE' ? row.matchedPolicyId : null,
    reasonCodes: (rec?.reasonDetails || []).map(r => r.code), recordSchemaVersion: rec?.recordSchemaVersion || 1,
    correlationId: rec?.correlationId || null,
  };
}

export function registerDecisionIntelligenceRoutes(router: Router, deps: DecisionRouteDeps): void {
  const { wrap, requirePermission, getTenantId, getActor } = deps;
  const ANALYST = requirePermission('ztna.analyst');
  const VIEWER = requirePermission('ztna.viewer');
  const POLICY_ADMIN = requirePermission('ztna.policy_admin');

  // WS-J: every item-7 route answers with a correlation identifier (a validated inbound
  // X-Correlation-Id is echoed; otherwise one is generated). Registered before the routes
  // below so it also covers their refusals (403/404/429). A 401 from the router-level
  // authenticateTenant (registered earlier on ztnaRouter) is answered before this runs.
  router.use(DECISION_ROUTE_PATHS, (req: Request, res: Response, next: NextFunction) => {
    const inbound = String(req.headers['x-correlation-id'] || '');
    const id = CORRELATION_RE.test(inbound) ? inbound : `zdc-${crypto.randomUUID()}`;
    (req as any).ztnaCorrelationId = id;
    res.setHeader('X-Correlation-Id', id);
    next();
  });

  const loadOr404 = (req: Request) => {
    const id = req.params.id;
    if (!ID_RE.test(id)) throw new ZtnaError('NOT_FOUND', 'Decision not found');
    const row = ztnaDecisionRepository.getDecision(getTenantId(req), id);
    if (!row) throw new ZtnaError('NOT_FOUND', 'Decision not found');
    return row;
  };

  // Registry and platform capabilities (static metadata; no tenant data).
  router.get('/decisions/meta', VIEWER, wrap('Error loading decision metadata', (_req, res) => {
    res.json({ success: true, data: { templateVersion: EXPLANATION_TEMPLATE_VERSION, reasons: Object.values(REASON_REGISTRY).map(r => ({ code: r.code, category: r.category, outcomes: r.outcomes })), outcomes: OUTCOME_LABELS, outcomeSupport: OUTCOME_SUPPORT, providerSignals: PROVIDER_SIGNALS } });
  }));

  router.get('/decisions/explorer', ANALYST, rateLimit('explorer', 120, 60e3), wrap('Error searching decisions', (req, res) => {
    for (const k of Object.keys(req.query)) if (!ALLOWED_QUERY.has(k)) throw new ZtnaError('VALIDATION_ERROR', `Unsupported filter '${sanitizeText(k, 40)}'`);
    const q = req.query as Record<string, unknown>;
    const decision = str(q.decision, /^[A-Z_]{2,40}$/);
    if (decision && !DECISIONS.has(decision)) throw new ZtnaError('VALIDATION_ERROR', 'Unknown decision filter');
    const reasonCode = str(q.reasonCode, /^[A-Z_]{2,60}$/);
    if (reasonCode && !REASON_REGISTRY[reasonCode]) throw new ZtnaError('VALIDATION_ERROR', 'Unknown reason code');
    const limit = q.limit === undefined ? 25 : Number(q.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE) throw new ZtnaError('VALIDATION_ERROR', `limit must be 1–${MAX_PAGE}`);
    const { fromIso, toIso } = parseWindow(q);
    const rows = ztnaDecisionRepository.listDecisions(getTenantId(req), {
      decision, reasonCode, applicationId: str(q.applicationId), userId: str(q.userId), policyId: str(q.policyId),
      fromIso, toIso, cursor: decodeCursor(q.cursor), limit: limit + 1,
    });
    const page = rows.slice(0, limit);
    const last = page[page.length - 1];
    res.json({ success: true, data: { items: page.map(listItem), nextCursor: rows.length > limit && last ? encodeCursor(last.evaluatedAt, last.id) : null, window: { from: fromIso, to: toIso } } });
  }));

  router.get('/decisions/analytics', VIEWER, rateLimit('analytics', 60, 60e3), wrap('Error computing decision analytics', (req, res) => {
    res.json({ success: true, data: ztnaDecisionAnalyticsService.summary(getTenantId(req), req.query) });
  }));

  router.post('/decisions/compare', ANALYST, rateLimit('compare', 10, 60e3), wrap('Error comparing policy versions', (req, res) => {
    const tenantId = getTenantId(req);
    if (!ztnaFeatureFlagService.isSimulatorEnabled(tenantId)) {
      return res.status(403).json({ success: false, error: 'Policy simulator is disabled for this tenant', code: 'SIMULATOR_DISABLED' });
    }
    res.json({ success: true, data: ztnaDecisionReplayService.compareWithPolicyVersion(tenantId, req.body) });
  }));

  router.get('/decisions/:id', ANALYST, wrap('Error loading decision', (req, res) => {
    const row = loadOr404(req);
    const view = ztnaDecisionExplanationService.getExplanation(getTenantId(req), row.id)!;
    res.json({ success: true, data: { ...listItem(row), explanationStatus: view.status } });
  }));

  router.get('/decisions/:id/explanation', ANALYST, wrap('Error loading explanation', (req, res) => {
    const row = loadOr404(req);
    res.json({ success: true, data: ztnaDecisionExplanationService.getExplanation(getTenantId(req), row.id) });
  }));

  router.get('/decisions/:id/timeline', ANALYST, wrap('Error loading decision timeline', (req, res) => {
    const row = loadOr404(req);
    res.json({ success: true, data: ztnaDecisionExplanationService.getTimeline(getTenantId(req), row.id) });
  }));

  router.get('/decisions/:id/policy-trace', ANALYST, wrap('Error loading policy trace', (req, res) => {
    const row = loadOr404(req);
    const v = ztnaDecisionExplanationService.getExplanation(getTenantId(req), row.id)!;
    res.json({ success: true, data: { explanationStatus: v.status, policyTrace: v.explanation?.policyTrace || null, conflicts: v.explanation?.conflicts || [] } });
  }));

  router.get('/decisions/:id/evidence', ANALYST, rateLimit('evidence', 60, 60e3), wrap('Error loading decision evidence', (req, res) => {
    const row = loadOr404(req);
    // WS-E: access to the most sensitive decision view is recorded in the durable audit
    // ledger (existing facility). Identifiers only; no evidence content is logged.
    enterpriseAuditService.recordAuditLog({
      tenantId: getTenantId(req), action: 'ZTNA_DECISION_EVIDENCE_READ', entity: 'ZTNA_DECISION', entityId: row.id,
      actor: getActor(req).userId, actorRole: 'ZTNA_ANALYST', result: 'SUCCESS', correlationId: (req as any).ztnaCorrelationId,
    });
    res.json({ success: true, data: ztnaDecisionExplanationService.getEvidence(getTenantId(req), row.id) });
  }));

  router.get('/decisions/:id/replays', ANALYST, wrap('Error loading replays', (req, res) => {
    const row = loadOr404(req);
    res.json({ success: true, data: ztnaDecisionRepository.getReplays(getTenantId(req), row.id) });
  }));

  router.post('/decisions/:id/replay', POLICY_ADMIN, requireStepUp('decision replay'), rateLimit('replay', 10, 60e3), wrap('Error replaying decision', (req, res) => {
    const row = loadOr404(req);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const extra = Object.keys(body).filter(k => k !== 'mode');
    if (extra.length) throw new ZtnaError('VALIDATION_ERROR', 'Replay accepts no caller-supplied inputs');
    if (body.mode !== undefined && body.mode !== 'REPLAY_AS_RECORDED') throw new ZtnaError('VALIDATION_ERROR', 'mode must be REPLAY_AS_RECORDED');
    const out = ztnaDecisionReplayService.replay(getTenantId(req), row.id, getActor(req), req.headers['idempotency-key']);
    res.status(out.idempotentReplay ? 200 : 201).json({ success: true, data: out.replay, idempotentReplay: out.idempotentReplay });
  }));
}
