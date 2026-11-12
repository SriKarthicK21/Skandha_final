// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: REST API ROUTES
// Path: server/ztnaRoutes.ts
//
// Mounted at: /api/v1/ztna
// Standards: NIST SP 800-207, ISO 27001:2022, SOC 2 Type II, PCI DSS v4.0.1
// ============================================================================

import { Router, Request, Response } from 'express';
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

// Apply Tenant Authentication Middleware to all ZTNA endpoints
ztnaRouter.use(authenticateTenant);

/**
 * Helper to extract tenantId from authenticated request context
 */
function getTenantId(req: Request): string {
  return req.tenantContext?.tenantId || 'tenant-acme-corp';
}

function getActorEmail(req: Request): string {
  return req.tenantContext?.email || 'admin@skanda-ops.com';
}

// ----------------------------------------------------------------------------
// 1. OVERVIEW & KPIS
// ----------------------------------------------------------------------------
ztnaRouter.get('/overview', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    // Ensure default baseline data exists for this tenant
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
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 2. APPLICATIONS REGISTRY
// ----------------------------------------------------------------------------
ztnaRouter.get('/applications', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const apps = ztnaApplicationService.getApplications(tenantId);
    res.json({ success: true, data: apps });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/applications', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const app = ztnaApplicationService.registerApplication(tenantId, req.body, actorEmail);
    res.status(201).json({ success: true, data: app });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.get('/applications/:id/health', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const result = ztnaApplicationService.checkApplicationHealth(tenantId, req.params.id);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 3. CONNECTORS & GATEWAYS
// ----------------------------------------------------------------------------
ztnaRouter.get('/connectors', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const connectors = ztnaConnectorService.getConnectors(tenantId);
    res.json({ success: true, data: connectors });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/connectors/enroll', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const result = ztnaConnectorService.enrollConnector(tenantId, req.body, actorEmail);
    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 4. IDENTITY INTELLIGENCE
// ----------------------------------------------------------------------------
ztnaRouter.get('/identities', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const identities = ztnaIdentityService.getIdentities(tenantId);
    res.json({ success: true, data: identities });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/identities/sync', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const identity = ztnaIdentityService.syncUserFromIdp(tenantId, req.body);
    res.json({ success: true, data: identity });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/identities/:id/lifecycle', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const { action } = req.body;
    const result = ztnaIdentityService.suspendOrDeprovisionUser(tenantId, req.params.id, action, actorEmail);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 5. DEVICE TRUST INTELLIGENCE
// ----------------------------------------------------------------------------
ztnaRouter.get('/devices', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const devices = ztnaDeviceTrustService.getDevices(tenantId);
    res.json({ success: true, data: devices });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/devices/telemetry', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const device = ztnaDeviceTrustService.ingestDeviceTelemetry(tenantId, req.body);
    res.status(201).json({ success: true, data: device });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 6. POLICIES & NIST SP 800-207 ENGINE
// ----------------------------------------------------------------------------
ztnaRouter.get('/policies', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const policies = ztnaRepository.getPolicies(tenantId);
    res.json({ success: true, data: policies });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/policies', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const policy = ztnaRepository.createPolicy(tenantId, {
      ...req.body,
      authorUserId: actorEmail,
    });
    res.status(201).json({ success: true, data: policy });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/evaluate', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const decision = await ztnaPolicyEngine.evaluateAccess({
      tenantId,
      ...req.body,
      isSimulation: false,
    });
    res.json({ success: true, data: decision });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/simulate', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const simulationResult = await ztnaPolicyEngine.simulateAccess({
      tenantId,
      ...req.body,
      isSimulation: true,
    });
    res.json({ success: true, data: simulationResult });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.get('/decisions', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const decisions = ztnaRepository.getDecisions(tenantId);
    res.json({ success: true, data: decisions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 7. ACTIVE SESSIONS & REVOCATION
// ----------------------------------------------------------------------------
ztnaRouter.get('/sessions', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const sessions = ztnaSessionService.getAllSessions(tenantId);
    res.json({ success: true, data: sessions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/sessions/:id/terminate', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const { reason = 'Administrative termination' } = req.body;
    const result = await ztnaSessionService.terminateSession(tenantId, req.params.id, reason, actorEmail);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/sessions/:id/challenge-mfa', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const result = await ztnaSessionService.challengeStepUpMfa(tenantId, req.params.id, actorEmail);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/sessions/emergency-disconnect', async (req: Request, res: Response) => {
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
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 8. THIRD-PARTY & JIT ACCESS REQUESTS
// ----------------------------------------------------------------------------
ztnaRouter.get('/access-requests', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    ztnaRepository.seedDefaultTenantData(tenantId);
    const requests = ztnaThirdPartyAccessService.getRequests(tenantId);
    res.json({ success: true, data: requests });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/access-requests', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const request = ztnaThirdPartyAccessService.submitRequest(tenantId, req.body);
    res.status(201).json({ success: true, data: request });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/access-requests/:id/approve-sponsor', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const request = ztnaThirdPartyAccessService.approveBySponsor(tenantId, req.params.id, actorEmail);
    res.json({ success: true, data: request });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/access-requests/:id/approve-security', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const request = ztnaThirdPartyAccessService.approveBySecurity(tenantId, req.params.id, actorEmail);
    res.json({ success: true, data: request });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/access-requests/:id/reject', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const actorEmail = getActorEmail(req);
    const { reason = 'Access rejected by security team' } = req.body;
    const request = ztnaThirdPartyAccessService.rejectRequest(tenantId, req.params.id, actorEmail, reason);
    res.json({ success: true, data: request });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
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

    const result = await ztnaSecurityEventPipeline.ingestSecurityEvent({
      tenantId,
      eventType: req.body.eventType,
      subjectUserId: req.body.userId,
      deviceId: req.body.deviceId,
      payload: req.body,
      idempotencyKey,
      signature,
    });

    res.status(202).json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

ztnaRouter.get('/events', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const events = ztnaRepository.getSecurityEvents(tenantId);
    res.json({ success: true, data: events });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 10. PROVIDER MANIFESTS & HEALTH
// ----------------------------------------------------------------------------
ztnaRouter.get('/providers/manifests', (_req: Request, res: Response) => {
  const manifests = ztnaAdapterRegistry.getAllCapabilityManifests();
  res.json({ success: true, data: manifests });
});

ztnaRouter.post('/providers/test', async (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { providerType, apiEndpoint, externalIdentifier } = req.body;
    const adapter = ztnaAdapterRegistry.getAdapter(providerType);
    if (!adapter) {
      return res.status(400).json({ success: false, error: `Unsupported provider: ${providerType}` });
    }

    const testResult = await adapter.testConnection({
      tenantId,
      apiEndpoint,
      credentialVaultKey: 'vault:test',
      externalTenantIdentifier: externalIdentifier,
    });

    res.json({ success: true, data: testResult });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 11. GRC FRAMEWORK MAPPINGS & AUDIT EXPORT
// ----------------------------------------------------------------------------
ztnaRouter.get('/compliance', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const mappings = ztnaGrcIntegrationService.getFrameworkMappings(tenantId);
    res.json({ success: true, data: mappings });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

ztnaRouter.post('/compliance/export-pack', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { framework = 'ISO_27001_2022' } = req.body;
    const pack = ztnaGrcIntegrationService.generateComplianceAuditPackage(tenantId, framework);
    res.json({ success: true, data: pack });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 12. FEATURE FLAGS
// ----------------------------------------------------------------------------
ztnaRouter.get('/flags', (req: Request, res: Response) => {
  const tenantId = getTenantId(req);
  const flags = ztnaFeatureFlagService.getFlags(tenantId);
  res.json({ success: true, data: flags });
});

ztnaRouter.put('/flags', (req: Request, res: Response) => {
  const tenantId = getTenantId(req);
  const updated = ztnaFeatureFlagService.updateFlags(tenantId, req.body);
  res.json({ success: true, data: updated });
});
