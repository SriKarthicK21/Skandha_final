// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: REST API ROUTES
// Path: server/ztnaRoutes.ts   (mounted at /api/v1/ztna and /api/ztna)
//
// Every route:
//  1. authenticateTenant — verified bearer token; tenant comes ONLY from claims.
//  2. requireZtnaFeatureFlag — 403 unless ZTNA is enabled for the tenant (except /flags).
//  3. requirePermission — explicit ztna.* permission.
//  4. requireStepUp — recent strong authentication for high-impact actions.
// Request bodies are mapped field-by-field into service inputs; callers can never
// inject tenantId, actor or status fields (ZTNA-006 / ZTNA-009 / ZTNA-012).
// ============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { authenticateTenant } from './middleware/authMiddleware.js';
import { ztnaRepository } from './repositories/ZtnaRepository.js';
import { ztnaIdentityService } from './services/ztna/ZtnaIdentityService.js';
import { ztnaDeviceTrustService } from './services/ztna/ZtnaDeviceTrustService.js';
import { ztnaApplicationService } from './services/ztna/ZtnaApplicationService.js';
import { ztnaPolicyEngine } from './services/ztna/ZtnaPolicyEngine.js';
import { ztnaPolicyService } from './services/ztna/ZtnaPolicyService.js';
import { ztnaSessionService } from './services/ztna/ZtnaSessionService.js';
import { ztnaThirdPartyAccessService } from './services/ztna/ZtnaThirdPartyAccessService.js';
import { ztnaConnectorService } from './services/ztna/ZtnaConnectorService.js';
import { ztnaSecurityEventPipeline } from './services/ztna/ZtnaSecurityEventPipeline.js';
import { ztnaGrcIntegrationService } from './services/ztna/ZtnaGrcIntegrationService.js';
import { ztnaAdapterRegistry } from './services/ztna/adapters/ZtnaAdapterRegistry.js';
import { ztnaFeatureFlagService } from './services/ztna/ZtnaFeatureFlagService.js';
import { ztnaEnforcementService } from './services/ztna/ZtnaEnforcementService.js';
import { ztnaSloService } from './services/ztna/ZtnaSloService.js';
import { requireStepUp } from './services/ztna/ZtnaStepUpService.js';
import { startZtnaBackgroundJobs } from './services/ztna/ZtnaBackgroundJobs.js';
import { registerDecisionIntelligenceRoutes, toViewerDecisionSummary } from './ztnaDecisionRoutes.js';
import { ZtnaError, ZtnaActor, isZtnaError } from './services/ztna/ZtnaErrors.js';
import { enterpriseAuditService } from './services/EnterpriseAuditService.js';

export const ztnaRouter = Router();

ztnaRouter.use(authenticateTenant);

/** Fail-closed: tenant strictly from verified claims. */
export function getTenantId(req: Request): string {
  const tenantId = req.tenantContext?.tenantId;
  if (!tenantId) throw new Error('AUTH_TENANT_MISSING');
  return tenantId;
}

/** Fail-closed: actor strictly from verified claims; no placeholder identity. */
export function getActor(req: Request): ZtnaActor {
  const userId = req.tenantContext?.userId;
  const email = req.tenantContext?.email;
  if (!userId || !email) throw new ZtnaError('AUTH_ACTOR_MISSING', 'Authenticated actor identity is missing from the token');
  return { userId, email };
}

export function requireZtnaFeatureFlag(req: Request, res: Response, next: NextFunction) {
  let tenantId: string;
  try {
    tenantId = getTenantId(req);
  } catch {
    return res.status(401).json({ success: false, error: 'Unauthorized: missing authenticated tenant context', code: 'AUTH_TENANT_MISSING' });
  }
  if (req.path === '/flags' || req.path === '/flags/') return next();
  try {
    if (!ztnaFeatureFlagService.isZtnaEnabled(tenantId)) {
      return res.status(403).json({ success: false, error: 'ZTNA module is not enabled for this organization', code: 'ZTNA_FEATURE_DISABLED' });
    }
  } catch {
    return res.status(503).json({ success: false, error: 'ZTNA feature state unavailable', code: 'PERSISTENCE_UNAVAILABLE' });
  }
  next();
}

export function requirePermission(requiredPerm: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const userPerms = req.tenantContext?.permissions || [];
    const isPlatformAdmin = req.tenantContext?.isPlatformAdmin === true;
    if (!(isPlatformAdmin || userPerms.includes('admin.all') || userPerms.includes(requiredPerm))) {
      return res.status(403).json({ success: false, error: `Forbidden: missing permission '${requiredPerm}'`, code: 'PERMISSION_DENIED' });
    }
    next();
  };
}

ztnaRouter.use(requireZtnaFeatureFlag);

/** Maps errors to responses without leaking internals. */
function fail(res: Response, err: unknown, fallback: string) {
  if (isZtnaError(err)) {
    return res.status(err.httpStatus).json({ success: false, error: err.message, code: err.code });
  }
  if ((err as any)?.message === 'AUTH_TENANT_MISSING') {
    return res.status(401).json({ success: false, error: 'Unauthorized: missing authenticated tenant context', code: 'AUTH_TENANT_MISSING' });
  }
  console.error(`[ztna] ${fallback}: ${(err as any)?.code || (err as any)?.name || 'Error'}`);
  return res.status(500).json({ success: false, error: fallback, code: 'INTERNAL_ERROR' });
}

type Handler = (req: Request, res: Response) => unknown | Promise<unknown>;
const wrap = (fallback: string, h: Handler) => async (req: Request, res: Response) => {
  try {
    await h(req, res);
  } catch (err) {
    fail(res, err, fallback);
  }
};

const VIEW = requirePermission('ztna.viewer');
const ANALYST = requirePermission('ztna.analyst');
const POLICY_ADMIN = requirePermission('ztna.policy_admin');
const SESSION_ADMIN = requirePermission('ztna.session_admin');
const APPROVER = requirePermission('ztna.approver');
const INTEGRATION_ADMIN = requirePermission('ztna.integration_admin');

// ── 1. Overview ─────────────────────────────────────────────────────────────
ztnaRouter.get('/overview', VIEW, wrap('Error loading overview', (req, res) => {
  const tenantId = getTenantId(req);
  res.json({
    success: true,
    data: {
      kpis: ztnaRepository.getOverviewKpis(tenantId),
      verifiedProviders: ztnaAdapterRegistry.getAllCapabilityManifests(),
      configuredConnections: ztnaRepository.getProviderConnections(tenantId),
      persistence: ztnaRepository.storageStatus(),
      auditTrail: enterpriseAuditService.health(),
      tenantId,
    },
  });
}));

// ── 2. Applications ─────────────────────────────────────────────────────────
ztnaRouter.get('/applications', VIEW, wrap('Error loading applications', (req, res) => {
  res.json({ success: true, data: ztnaApplicationService.getApplications(getTenantId(req)) });
}));
ztnaRouter.post('/applications', POLICY_ADMIN, wrap('Error registering application', (req, res) => {
  res.status(201).json({ success: true, data: ztnaApplicationService.registerApplication(getTenantId(req), req.body, getActor(req)) });
}));
ztnaRouter.get('/applications/:id/health', VIEW, wrap('Error checking application health', (req, res) => {
  res.json({ success: true, data: ztnaApplicationService.checkApplicationHealth(getTenantId(req), req.params.id) });
}));

// ── 3. Connectors ───────────────────────────────────────────────────────────
ztnaRouter.get('/connectors', VIEW, wrap('Error loading connectors', (req, res) => {
  res.json({ success: true, data: ztnaConnectorService.getConnectors(getTenantId(req)) });
}));
ztnaRouter.post('/connectors/enroll', INTEGRATION_ADMIN, requireStepUp('connector enrollment'), wrap('Error enrolling connector', (req, res) => {
  res.status(201).json({ success: true, data: ztnaConnectorService.enrollConnector(getTenantId(req), req.body, getActor(req)) });
}));

// ── 4. Identities ───────────────────────────────────────────────────────────
ztnaRouter.get('/identities', VIEW, wrap('Error loading identities', (req, res) => {
  res.json({ success: true, data: ztnaIdentityService.getIdentities(getTenantId(req)) });
}));
ztnaRouter.post('/identities/sync', POLICY_ADMIN, wrap('Error syncing identity', (req, res) => {
  res.json({ success: true, data: ztnaIdentityService.syncUserFromIdp(getTenantId(req), req.body, getActor(req), 'MANUAL_API') });
}));
ztnaRouter.post('/identities/:id/lifecycle', SESSION_ADMIN, requireStepUp('identity lifecycle change'), wrap('Error updating identity lifecycle', async (req, res) => {
  const action = req.body?.action;
  if (!['SUSPEND', 'DEPROVISION', 'TERMINATE'].includes(action)) {
    throw new ZtnaError('VALIDATION_ERROR', 'action must be SUSPEND, DEPROVISION or TERMINATE');
  }
  res.json({ success: true, data: await ztnaIdentityService.suspendOrDeprovisionUser(getTenantId(req), req.params.id, action, getActor(req)) });
}));

// ── 5. Devices ──────────────────────────────────────────────────────────────
ztnaRouter.get('/devices', VIEW, wrap('Error loading devices', (req, res) => {
  res.json({ success: true, data: ztnaDeviceTrustService.getDevices(getTenantId(req)) });
}));
ztnaRouter.post('/devices/telemetry', POLICY_ADMIN, wrap('Error ingesting device posture', (req, res) => {
  res.status(201).json({ success: true, data: ztnaDeviceTrustService.ingestDeviceTelemetry(getTenantId(req), req.body, getActor(req), 'MANUAL_API_SUBMISSION') });
}));

// ── 6. Policies & PDP ───────────────────────────────────────────────────────
ztnaRouter.get('/policies', VIEW, wrap('Error loading policies', (req, res) => {
  res.json({ success: true, data: ztnaRepository.getPolicies(getTenantId(req)) });
}));
ztnaRouter.get('/policies/:id/versions', VIEW, wrap('Error loading policy versions', (req, res) => {
  const tenantId = getTenantId(req);
  if (!ztnaRepository.getPolicyById(tenantId, req.params.id)) throw new ZtnaError('NOT_FOUND', 'Policy not found');
  res.json({ success: true, data: ztnaRepository.getPolicyVersions(tenantId, req.params.id) });
}));
ztnaRouter.post('/policies', POLICY_ADMIN, wrap('Error creating policy', (req, res) => {
  res.status(201).json({ success: true, data: ztnaPolicyService.createDraft(getTenantId(req), req.body, getActor(req)) });
}));
ztnaRouter.post('/policies/:id/publish', POLICY_ADMIN, requireStepUp('policy publication'), wrap('Error publishing policy', (req, res) => {
  // Backward-compatible: promotes a MONITORed version to ENFORCE (ADR-009).
  res.json({ success: true, data: ztnaPolicyService.publish(getTenantId(req), req.params.id, getActor(req), typeof req.body?.reason === 'string' && req.body.reason.trim().length >= 5 ? req.body.reason : undefined) });
}));
// Lifecycle (ADR-009). Every lifecycle transition and rollback requires step-up MFA.
ztnaRouter.put('/policies/:id', POLICY_ADMIN, wrap('Error updating policy', (req, res) => {
  res.json({ success: true, data: ztnaPolicyService.updateDraft(getTenantId(req), req.params.id, req.body, getActor(req)) });
}));
ztnaRouter.post('/policies/:id/transition', POLICY_ADMIN, requireStepUp('policy lifecycle transition'), wrap('Error changing policy state', (req, res) => {
  res.json({ success: true, data: ztnaPolicyService.transition(getTenantId(req), req.params.id, req.body?.targetStatus, getActor(req), req.body?.reason) });
}));
ztnaRouter.post('/policies/:id/rollback', POLICY_ADMIN, requireStepUp('policy rollback'), wrap('Error rolling back policy', (req, res) => {
  res.json({ success: true, data: ztnaPolicyService.rollback(getTenantId(req), req.params.id, req.body?.toVersion, getActor(req), req.body?.reason) });
}));
ztnaRouter.get('/policies/:id/lint', VIEW, wrap('Error linting policy', (req, res) => {
  res.json({ success: true, data: ztnaPolicyService.lint(getTenantId(req), req.params.id) });
}));
ztnaRouter.get('/policies/:id/diff', VIEW, wrap('Error diffing policy versions', (req, res) => {
  const q = (v: unknown, d: string) => (typeof v === 'string' && v.length <= 20 ? v : d);
  res.json({ success: true, data: ztnaPolicyService.diff(getTenantId(req), req.params.id, q(req.query.from, 'enforced'), q(req.query.to, 'current')) });
}));
ztnaRouter.get('/policies/:id/transitions', VIEW, wrap('Error loading policy history', (req, res) => {
  res.json({ success: true, data: ztnaPolicyService.history(getTenantId(req), req.params.id) });
}));
ztnaRouter.post('/policies/:id/test', ANALYST, wrap('Error running policy tests', (req, res) => {
  res.json({ success: true, data: ztnaPolicyService.runTests(getTenantId(req), req.params.id) });
}));
ztnaRouter.post('/policies/:id/what-if', ANALYST, wrap('Error running what-if replay', (req, res) => {
  const tenantId = getTenantId(req);
  if (!ztnaRepository.getPolicyById(tenantId, req.params.id)) throw new ZtnaError('NOT_FOUND', 'Policy not found');
  if (!ztnaFeatureFlagService.isSimulatorEnabled(tenantId)) {
    return res.status(403).json({ success: false, error: 'Policy simulator is disabled for this tenant', code: 'SIMULATOR_DISABLED' });
  }
  res.json({ success: true, data: ztnaPolicyService.whatIf(tenantId, req.params.id, { windowHours: req.body?.windowHours, limit: req.body?.limit }) });
}));

function evaluationInput(req: Request) {
  const b = req.body || {};
  const str = (v: unknown, max = 200) => (typeof v === 'string' && v.length > 0 && v.length <= max ? v : undefined);
  const userId = str(b.userId);
  const applicationId = str(b.applicationId);
  if (!userId || !applicationId) throw new ZtnaError('VALIDATION_ERROR', 'userId and applicationId are required');
  // Explicit field mapping: tenantId is never read from the body.
  return { tenantId: getTenantId(req), userId, applicationId, deviceId: str(b.deviceId), sourceIp: str(b.sourceIp, 64), country: str(b.country, 2) };
}

ztnaRouter.post('/evaluate', ANALYST, wrap('Error evaluating access', async (req, res) => {
  res.json({ success: true, data: await ztnaPolicyEngine.evaluateAccess({ ...evaluationInput(req), isSimulation: false }) });
}));
ztnaRouter.post('/simulate', ANALYST, wrap('Error running simulation', async (req, res) => {
  const input = evaluationInput(req);
  if (!ztnaFeatureFlagService.isSimulatorEnabled(input.tenantId)) {
    return res.status(403).json({ success: false, error: 'Policy simulator is disabled for this tenant', code: 'SIMULATOR_DISABLED' });
  }
  res.json({ success: true, data: await ztnaPolicyEngine.simulateAccess({ ...input, isSimulation: true }) });
}));
ztnaRouter.get('/decisions', VIEW, wrap('Error loading decisions', (req, res) => {
  // WS-E viewer narrowing: explicit field allowlist (SKANDA-ZTNA-P1-I7-PROD-001).
  res.json({ success: true, data: ztnaRepository.getDecisions(getTenantId(req), Number(req.query.limit) || 50).map(toViewerDecisionSummary) });
}));
// P1 item 7 — Access Decision Intelligence (ADR-010): explorer, explanation, timeline,
// policy trace, evidence, analytics, comparison and read-only replay. Registered once.
registerDecisionIntelligenceRoutes(ztnaRouter, { wrap, requirePermission, getTenantId, getActor });

// ── 7. Sessions ─────────────────────────────────────────────────────────────
ztnaRouter.get('/sessions', VIEW, wrap('Error loading sessions', (req, res) => {
  res.json({ success: true, data: ztnaSessionService.getAllSessions(getTenantId(req)) });
}));
ztnaRouter.post('/sessions/emergency-disconnect', SESSION_ADMIN, requireStepUp('emergency disconnect'), wrap('Error executing emergency disconnect', async (req, res) => {
  const b = req.body || {};
  res.json({ success: true, data: await ztnaSessionService.emergencyDisconnect(getTenantId(req), { userId: b.userId, allTenant: b.allTenant }, b.reason, getActor(req)) });
}));
ztnaRouter.post('/sessions/:id/terminate', SESSION_ADMIN, requireStepUp('session termination'), wrap('Error terminating session', async (req, res) => {
  res.json({ success: true, data: await ztnaSessionService.terminateSession(getTenantId(req), req.params.id, req.body?.reason, getActor(req)) });
}));
ztnaRouter.post('/sessions/:id/challenge-mfa', SESSION_ADMIN, requireStepUp('session re-authentication challenge'), wrap('Error issuing MFA challenge', async (req, res) => {
  res.json({ success: true, data: await ztnaSessionService.challengeStepUpMfa(getTenantId(req), req.params.id, getActor(req)) });
}));

// ── 8. JIT access ───────────────────────────────────────────────────────────
ztnaRouter.get('/access-requests', VIEW, wrap('Error loading access requests', (req, res) => {
  res.json({ success: true, data: ztnaThirdPartyAccessService.getRequests(getTenantId(req)) });
}));
const requireJit = (req: Request, res: Response, next: NextFunction) => {
  if (!ztnaFeatureFlagService.isJitEnabled(getTenantId(req))) {
    return res.status(403).json({ success: false, error: 'JIT access workflow is disabled for this tenant', code: 'JIT_DISABLED' });
  }
  next();
};
ztnaRouter.post('/access-requests', VIEW, requireJit, wrap('Error submitting access request', (req, res) => {
  res.status(201).json({ success: true, data: ztnaThirdPartyAccessService.submitRequest(getTenantId(req), req.body, getActor(req)) });
}));
ztnaRouter.post('/access-requests/:id/approve-sponsor', APPROVER, requireJit, requireStepUp('JIT sponsor approval'), wrap('Error approving request', (req, res) => {
  res.json({ success: true, data: ztnaThirdPartyAccessService.approveBySponsor(getTenantId(req), req.params.id, getActor(req)) });
}));
ztnaRouter.post('/access-requests/:id/approve-security', APPROVER, requireJit, requireStepUp('JIT security approval'), wrap('Error approving request', (req, res) => {
  res.json({ success: true, data: ztnaThirdPartyAccessService.approveBySecurity(getTenantId(req), req.params.id, getActor(req)) });
}));
ztnaRouter.post('/access-requests/:id/reject', APPROVER, requireJit, wrap('Error rejecting request', (req, res) => {
  res.json({ success: true, data: ztnaThirdPartyAccessService.rejectRequest(getTenantId(req), req.params.id, getActor(req), req.body?.reason) });
}));

// ── 9. Security events ──────────────────────────────────────────────────────
// Service principals (ztna.integration_admin) post signed events. The HMAC covers
// `${X-ZTNA-Timestamp}.${Idempotency-Key}.${JSON.stringify(body)}`.
ztnaRouter.post('/events/webhook', INTEGRATION_ADMIN, wrap('Error ingesting event', async (req, res) => {
  const result = await ztnaSecurityEventPipeline.ingestSecurityEvent({
    tenantId: getTenantId(req),
    keyId: req.headers['x-ztna-key-id'] as string | undefined,
    body: JSON.stringify(req.body ?? {}),
    rawBody: (req as any).rawBody || JSON.stringify(req.body ?? {}),
    payload: req.body ?? {},
    signature: req.headers['x-ztna-signature'] as string | undefined,
    timestamp: req.headers['x-ztna-timestamp'] as string | undefined,
    idempotencyKey: req.headers['idempotency-key'] as string | undefined,
    source: req.headers['x-ztna-source'] as string | undefined,
  });
  res.status(result.duplicate ? 200 : 202).json({ success: true, data: result });
}));
ztnaRouter.get('/events', VIEW, wrap('Error loading security events', (req, res) => {
  res.json({ success: true, data: ztnaRepository.getSecurityEvents(getTenantId(req), Number(req.query.limit) || 50) });
}));

// ── 10. Providers ───────────────────────────────────────────────────────────
ztnaRouter.get('/providers/manifests', VIEW, wrap('Error loading provider manifests', (_req, res) => {
  res.json({ success: true, data: ztnaAdapterRegistry.getAllCapabilityManifests() });
}));
// Tests the tenant's CONFIGURED connection only; callers cannot supply an arbitrary endpoint (SSRF).
ztnaRouter.post('/providers/test', INTEGRATION_ADMIN, wrap('Error testing provider connection', async (req, res) => {
  const tenantId = getTenantId(req);
  const providerType = req.body?.providerType;
  const adapter = ztnaAdapterRegistry.getAdapter(providerType);
  if (!adapter) throw new ZtnaError('VALIDATION_ERROR', 'Unsupported provider');
  const conn = ztnaRepository.getActiveProviderConnection(tenantId, providerType);
  if (!conn || !conn.apiEndpoint || !conn.credentialVaultKey || !conn.tenantExternalIdentifier) {
    return res.json({ success: true, data: { success: false, latencyMs: 0, errorMessage: 'No provider connection is configured for this tenant' } });
  }
  res.json({ success: true, data: await adapter.testConnection({ tenantId, apiEndpoint: conn.apiEndpoint, credentialVaultKey: conn.credentialVaultKey, externalTenantIdentifier: conn.tenantExternalIdentifier }) });
}));

// ── 11. Verified enforcement, drift & SLOs ──────────────────────────────────
ztnaRouter.get('/enforcement/actions', VIEW, wrap('Error loading enforcement actions', (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  res.json({ success: true, data: ztnaRepository.getEnforcementActions(getTenantId(req), { status, limit: Number(req.query.limit) || 200 }) });
}));
ztnaRouter.post('/enforcement/reconcile', SESSION_ADMIN, wrap('Error running reconciliation', async (req, res) => {
  res.json({ success: true, data: await ztnaEnforcementService.reconcile(getTenantId(req)) });
}));
ztnaRouter.get('/drift-findings', VIEW, wrap('Error loading drift findings', (req, res) => {
  const status = req.query.status === 'OPEN' || req.query.status === 'RESOLVED' ? req.query.status : undefined;
  res.json({ success: true, data: ztnaRepository.getDriftFindings(getTenantId(req), status) });
}));
ztnaRouter.get('/slo', VIEW, wrap('Error computing SLOs', (req, res) => {
  const hours = Math.min(Math.max(Number(req.query.windowHours) || 24, 1), 720);
  res.json({ success: true, data: ztnaSloService.compute(getTenantId(req), hours) });
}));

// ── 12. GRC evidence ────────────────────────────────────────────────────────
ztnaRouter.get('/compliance', VIEW, wrap('Error loading evidence mappings', (req, res) => {
  res.json({ success: true, data: ztnaGrcIntegrationService.getFrameworkMappings(getTenantId(req)) });
}));
ztnaRouter.post('/compliance/export-pack', INTEGRATION_ADMIN, wrap('Error generating evidence pack', (req, res) => {
  const framework = typeof req.body?.framework === 'string' ? req.body.framework : 'ISO_27001_2022';
  try {
    res.json({ success: true, data: ztnaGrcIntegrationService.generateComplianceAuditPackage(getTenantId(req), framework) });
  } catch (err: any) {
    if (err?.code === 'NOT_FOUND') throw new ZtnaError('NOT_FOUND', err.message);
    throw err;
  }
}));

// ── 13. Feature flags ───────────────────────────────────────────────────────
ztnaRouter.get('/flags', VIEW, wrap('Error loading feature flags', (req, res) => {
  res.json({ success: true, data: ztnaFeatureFlagService.getFlags(getTenantId(req)) });
}));
ztnaRouter.put('/flags', INTEGRATION_ADMIN, requireStepUp('feature flag change'), wrap('Error updating feature flags', (req, res) => {
  res.json({ success: true, data: ztnaFeatureFlagService.updateFlags(getTenantId(req), req.body, getActor(req)) });
}));

startZtnaBackgroundJobs();
