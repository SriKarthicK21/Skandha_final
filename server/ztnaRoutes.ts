// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: REST API ROUTES
// Path: server/ztnaRoutes.ts
//
// Mounted at: /api/v1/ztna
// Standards: NIST SP 800-207, ISO 27001:2022, SOC 2 Type II, PCI DSS v4.0.1
// ============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { authenticateTenant } from './middleware/authMiddleware.js';
import { ztnaRepository } from './repositories/ZtnaRepository.js';
import { ztnaIdentityService } from './services/ztna/ZtnaIdentityService.js';
import { ztnaDeviceTrustService } from './services/ztna/ZtnaDeviceTrustService.js';
import { ztnaApplicationService } from './services/ztna/ZtnaApplicationService.js';
import { ztnaPolicyEngine } from './services/ztna/ZtnaPolicyEngine.js';
import { ztnaSessionService } from './services/ztna/ZtnaSessionService.js';
import { ztnaThirdPartyAccessService } from './services/ztna/ZtnaThirdPartyAccessService.js';
import { ztnaConnectorService } from './services/ztna/ZtnaConnectorService.js';
import { ztnaSecurityEventPipeline } from './services/ztna/ZtnaSecurityEventPipeline.js';
import { ztnaGrcIntegrationService } from './services/ztna/ZtnaGrcIntegrationService.js';
import { ztnaAdapterRegistry } from './services/ztna/adapters/ZtnaAdapterRegistry.js';
import { ztnaFeatureFlagService } from './services/ztna/ZtnaFeatureFlagService.js';

export const ztnaRouter = Router();

// 1. Mandatory Cryptographic Tenant Authentication Middleware
ztnaRouter.use(authenticateTenant);

/**
 * Fail-closed helper: Extracts tenant context from cryptographic token claims.
 * Rejects requests if tenantContext is missing (no fallback defaults).
 */
export function getTenantId(req: Request): string {
  const tenantId = req.tenantContext?.tenantId;
  if (!tenantId) {
    throw new Error('AUTH_TENANT_MISSING');
  }
  return tenantId;
}

export function getActorEmail(req: Request): string {
  return req.tenantContext?.email || 'authenticated-user@skanda-ops.com';
}

/**
 * Middleware: Verify ZTNA Feature Flag is enabled for the requesting tenant.
 */
export function requireZtnaFeatureFlag(req: Request, res: Response, next: NextFunction) {
  try {
    const tenantId = getTenantId(req);
    // Flags endpoint itself can be queried/updated by admin to manage lifecycle
    if (req.path === '/flags' || req.path === '/flags/') {
      return next();
    }
    if (!ztnaFeatureFlagService.isZtnaEnabled(tenantId)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Zero Trust Network Access (ZTNA) module is not enabled for this organization',
        code: 'ZTNA_FEATURE_DISABLED',
      });
    }
    next();
  } catch (err: any) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Missing authenticated tenant context',
      code: 'AUTH_TENANT_MISSING',
    });
  }
}

/**
 * Middleware: Enforces explicit RBAC permission on ZTNA routes.
 */
export function requirePermission(requiredPerm: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const userPerms = req.tenantContext?.permissions || [];
    const isPlatformAdmin = req.tenantContext?.isPlatformAdmin === true;
    const hasPerm = isPlatformAdmin || userPerms.includes('admin.all') || userPerms.includes(requiredPerm);

    if (!hasPerm) {
      return res.status(403).json({
        success: false,
        error: `Forbidden: Missing required authorization permission '${requiredPerm}' for this action`,
        code: 'PERMISSION_DENIED',
      });
    }
    next();
  };
}

// 2. Mandatory Feature Flag Gating for all ZTNA Endpoints
ztnaRouter.use(requireZtnaFeatureFlag);

// ----------------------------------------------------------------------------
// 1. OVERVIEW & KPIS
// ----------------------------------------------------------------------------
ztnaRouter.get('/overview', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);

    const kpis = ztnaRepository.getOverviewKpis(tenantId);
    const manifests = ztnaAdapterRegistry.getAllCapabilityManifests();
    const providers = ztnaRepository.getProviderConnections(tenantId);

    res.json({
      success: true,
      data: {
        kpis,
        verifiedProviders: manifests,
        configuredConnections: providers,
        tenantId,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading overview KPIs', code: 'INTERNAL_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 2. APPLICATIONS REGISTRY
// ----------------------------------------------------------------------------
ztnaRouter.get('/applications', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const apps = ztnaApplicationService.getApplications(tenantId);
    res.json({ success: true, data: apps });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading applications registry', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/applications', requirePermission('ztna.policy_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    if (!req.body || !req.body.name) {
      return res.status(400).json({ success: false, error: 'Invalid application payload: name is required', code: 'VALIDATION_ERROR' });
    }
    const app = ztnaApplicationService.registerApplication(tenantId, req.body, actorEmail);
    res.status(201).json({ success: true, data: app });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error registering application', code: 'REGISTRATION_ERROR' });
  }
});

ztnaRouter.get('/applications/:id/health', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const result = ztnaApplicationService.checkApplicationHealth(tenantId, req.params.id);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error checking application health', code: 'INTERNAL_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 3. CONNECTORS & GATEWAYS
// ----------------------------------------------------------------------------
ztnaRouter.get('/connectors', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const connectors = ztnaConnectorService.getConnectors(tenantId);
    res.json({ success: true, data: connectors });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading connectors', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/connectors/enroll', requirePermission('ztna.policy_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    if (!req.body || !req.body.name) {
      return res.status(400).json({ success: false, error: 'Connector name is required for enrollment', code: 'VALIDATION_ERROR' });
    }
    const result = ztnaConnectorService.enrollConnector(tenantId, req.body, actorEmail);
    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error enrolling connector', code: 'ENROLLMENT_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 4. IDENTITY INTELLIGENCE
// ----------------------------------------------------------------------------
ztnaRouter.get('/identities', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const identities = ztnaIdentityService.getIdentities(tenantId);
    res.json({ success: true, data: identities });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading identities', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/identities/sync', requirePermission('ztna.policy_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const identity = ztnaIdentityService.syncUserFromIdp(tenantId, req.body);
    res.json({ success: true, data: identity });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error syncing identity', code: 'SYNC_ERROR' });
  }
});

ztnaRouter.post('/identities/:id/lifecycle', requirePermission('ztna.policy_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const { action } = req.body;
    if (!action || !['SUSPEND', 'DEPROVISION', 'TERMINATE'].includes(action)) {
      return res.status(400).json({ success: false, error: 'Valid lifecycle action required (SUSPEND, DEPROVISION, TERMINATE)', code: 'VALIDATION_ERROR' });
    }
    const result = ztnaIdentityService.suspendOrDeprovisionUser(tenantId, req.params.id, action, actorEmail);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error updating user lifecycle', code: 'LIFECYCLE_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 5. DEVICE TRUST INTELLIGENCE
// ----------------------------------------------------------------------------
ztnaRouter.get('/devices', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const devices = ztnaDeviceTrustService.getDevices(tenantId);
    res.json({ success: true, data: devices });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading devices', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/devices/telemetry', requirePermission('ztna.policy_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!req.body || !req.body.deviceId) {
      return res.status(400).json({ success: false, error: 'deviceId is required in device telemetry', code: 'VALIDATION_ERROR' });
    }
    const device = ztnaDeviceTrustService.ingestDeviceTelemetry(tenantId, req.body);
    res.status(201).json({ success: true, data: device });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error ingesting device telemetry', code: 'TELEMETRY_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 6. POLICIES & NIST SP 800-207 ENGINE
// ----------------------------------------------------------------------------
ztnaRouter.get('/policies', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const policies = ztnaRepository.getPolicies(tenantId);
    res.json({ success: true, data: policies });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading policies', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/policies', requirePermission('ztna.policy_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    if (!req.body || !req.body.name) {
      return res.status(400).json({ success: false, error: 'Policy name is required', code: 'VALIDATION_ERROR' });
    }
    const policy = ztnaRepository.createPolicy(tenantId, {
      ...req.body,
      authorUserId: actorEmail,
    });
    res.status(201).json({ success: true, data: policy });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error creating policy', code: 'POLICY_ERROR' });
  }
});

ztnaRouter.post('/policies/:id/publish', requirePermission('ztna.policy_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const published = ztnaRepository.publishPolicy(tenantId, req.params.id, actorEmail);
    res.json({ success: true, data: published });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error publishing policy', code: 'POLICY_PUBLISH_ERROR' });
  }
});

ztnaRouter.post('/evaluate', requirePermission('ztna.analyst'), async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    if (!req.body || !req.body.userId || !req.body.applicationId) {
      return res.status(400).json({ success: false, error: 'userId and applicationId are mandatory for access evaluation', code: 'VALIDATION_ERROR' });
    }
    const decision = await ztnaPolicyEngine.evaluateAccess({
      tenantId,
      ...req.body,
      isSimulation: false,
    });
    res.json({ success: true, data: decision });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error evaluating access policy', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/simulate', requirePermission('ztna.analyst'), async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const flags = ztnaFeatureFlagService.getFlags(tenantId);
    if (!flags.simulatorEnabled) {
      return res.status(403).json({ success: false, error: 'What-If Policy Simulation sandbox is disabled for this tenant', code: 'SIMULATOR_DISABLED' });
    }
    const simulationResult = await ztnaPolicyEngine.simulateAccess({
      tenantId,
      ...req.body,
      isSimulation: true,
    });
    res.json({ success: true, data: simulationResult });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error running policy simulation', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.get('/decisions', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const decisions = ztnaRepository.getDecisions(tenantId);
    res.json({ success: true, data: decisions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading decisions', code: 'INTERNAL_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 7. ACTIVE SESSIONS & REVOCATION
// ----------------------------------------------------------------------------
ztnaRouter.get('/sessions', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const sessions = ztnaSessionService.getAllSessions(tenantId);
    res.json({ success: true, data: sessions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading sessions', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/sessions/:id/terminate', requirePermission('ztna.session_admin'), async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const { reason = 'Administrative termination' } = req.body;
    const result = await ztnaSessionService.terminateSession(tenantId, req.params.id, reason, actorEmail);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error terminating session', code: 'TERMINATION_ERROR' });
  }
});

ztnaRouter.post('/sessions/:id/challenge-mfa', requirePermission('ztna.session_admin'), async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const result = await ztnaSessionService.challengeStepUpMfa(tenantId, req.params.id, actorEmail);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error issuing MFA challenge', code: 'MFA_CHALLENGE_ERROR' });
  }
});

ztnaRouter.post('/sessions/emergency-disconnect', requirePermission('ztna.session_admin'), async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const { userId, allTenant, reason = 'Emergency security incident kill switch' } = req.body;
    const result = await ztnaSessionService.emergencyDisconnect(
      tenantId,
      { userId, allTenant },
      reason,
      actorEmail
    );
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error executing emergency disconnect', code: 'KILL_SWITCH_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 8. THIRD-PARTY & JIT ACCESS REQUESTS
// ----------------------------------------------------------------------------
ztnaRouter.get('/access-requests', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const requests = ztnaThirdPartyAccessService.getRequests(tenantId);
    res.json({ success: true, data: requests });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading access requests', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/access-requests', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const flags = ztnaFeatureFlagService.getFlags(tenantId);
    if (!flags.jitEnabled) {
      return res.status(403).json({ success: false, error: 'JIT access workflow is disabled for this tenant', code: 'JIT_DISABLED' });
    }
    const request = ztnaThirdPartyAccessService.submitRequest(tenantId, req.body);
    res.status(201).json({ success: true, data: request });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error submitting access request', code: 'JIT_SUBMISSION_ERROR' });
  }
});

ztnaRouter.post('/access-requests/:id/approve-sponsor', requirePermission('ztna.approver'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const request = ztnaThirdPartyAccessService.approveBySponsor(tenantId, req.params.id, actorEmail);
    res.json({ success: true, data: request });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error approving request as sponsor', code: 'SOD_APPROVAL_ERROR' });
  }
});

ztnaRouter.post('/access-requests/:id/approve-security', requirePermission('ztna.approver'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const request = ztnaThirdPartyAccessService.approveBySecurity(tenantId, req.params.id, actorEmail);
    res.json({ success: true, data: request });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error approving request as security lead', code: 'SOD_APPROVAL_ERROR' });
  }
});

ztnaRouter.post('/access-requests/:id/reject', requirePermission('ztna.approver'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const { reason = 'Access rejected by security team' } = req.body;
    const request = ztnaThirdPartyAccessService.rejectRequest(tenantId, req.params.id, actorEmail, reason);
    res.json({ success: true, data: request });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error rejecting access request', code: 'REJECTION_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 9. SECURITY EVENTS & WEBHOOK PIPELINE
// ----------------------------------------------------------------------------
ztnaRouter.post('/events/webhook', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const signature = req.headers['x-ztna-signature'] as string | undefined;
    const idempotencyKey = req.headers['idempotency-key'] as string | undefined;
    const timestamp = req.headers['x-ztna-timestamp'] as string | undefined;

    const result = await ztnaSecurityEventPipeline.ingestSecurityEvent({
      tenantId,
      eventType: req.body.eventType,
      subjectUserId: req.body.userId,
      deviceId: req.body.deviceId,
      payload: req.body,
      idempotencyKey,
      signature,
      timestamp,
    });

    res.status(202).json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Webhook verification failed', code: 'WEBHOOK_ERROR' });
  }
});

ztnaRouter.get('/events', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const events = ztnaRepository.getSecurityEvents(tenantId);
    res.json({ success: true, data: events });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading security events', code: 'INTERNAL_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 10. PROVIDER MANIFESTS & HEALTH
// ----------------------------------------------------------------------------
ztnaRouter.get('/providers/manifests', requirePermission('ztna.viewer'), (_req: Request, res: Response) => {
  const manifests = ztnaAdapterRegistry.getAllCapabilityManifests();
  res.json({ success: true, data: manifests });
});

ztnaRouter.post('/providers/test', requirePermission('ztna.analyst'), async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { providerType, apiEndpoint, externalIdentifier } = req.body;
    const adapter = ztnaAdapterRegistry.getAdapter(providerType);
    if (!adapter) {
      return res.status(400).json({ success: false, error: `Unsupported provider: ${providerType}`, code: 'UNSUPPORTED_PROVIDER' });
    }

    const testResult = await adapter.testConnection({
      tenantId,
      apiEndpoint,
      credentialVaultKey: 'vault:test',
      externalTenantIdentifier: externalIdentifier,
    });

    res.json({ success: true, data: testResult });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error testing provider connection', code: 'INTERNAL_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 11. GRC FRAMEWORK MAPPINGS & AUDIT EXPORT
// ----------------------------------------------------------------------------
ztnaRouter.get('/compliance', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const mappings = ztnaGrcIntegrationService.getFrameworkMappings(tenantId);
    res.json({ success: true, data: mappings });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error loading compliance mappings', code: 'INTERNAL_ERROR' });
  }
});

ztnaRouter.post('/compliance/export-pack', requirePermission('ztna.integration_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { framework = 'ISO_27001_2022' } = req.body;
    const pack = ztnaGrcIntegrationService.generateComplianceAuditPackage(tenantId, framework);
    res.json({ success: true, data: pack });
  } catch (err: any) {
    res.status(500).json({ success: false, error: 'Internal error generating compliance export pack', code: 'INTERNAL_ERROR' });
  }
});

// ----------------------------------------------------------------------------
// 12. FEATURE FLAGS
// ----------------------------------------------------------------------------
ztnaRouter.get('/flags', requirePermission('ztna.viewer'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const flags = ztnaFeatureFlagService.getFlags(tenantId);
    res.json({ success: true, data: flags });
  } catch (err: any) {
    res.status(401).json({ success: false, error: 'Unauthorized: Missing tenant context', code: 'AUTH_TENANT_MISSING' });
  }
});

ztnaRouter.put('/flags', requirePermission('ztna.policy_admin'), (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const updated = ztnaFeatureFlagService.updateFlags(tenantId, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: 'Error updating feature flags', code: 'FLAG_UPDATE_ERROR' });
  }
});
