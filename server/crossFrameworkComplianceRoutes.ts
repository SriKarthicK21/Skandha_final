// ============================================================================
// SKANDA Enterprise GRC Platform
// Cross-Framework Inherited Compliance Engine REST API Routes
// Path: server/crossFrameworkComplianceRoutes.ts
//
// Endpoints:
// - GET  /mappings              -> List versioned control mappings
// - POST /mappings              -> Create or update versioned mapping
// - GET  /evidence              -> List governed reusable evidence artifacts
// - POST /evidence              -> Register or update evidence artifact
// - POST /qualify               -> Run 8-dimension qualification evaluation
// - GET  /assess/:frameworkCode -> Run independent framework assessment
// - GET  /dashboard             -> Get executive KPI summary & gap counts
// - POST /reassess              -> Trigger change impact reassessment
// ============================================================================

import { Router, Request, Response } from 'express';
import { crossFrameworkComplianceEngine } from '../src/services/compliance/CrossFrameworkComplianceEngine.js';
import { authenticateTenant } from './middleware/authMiddleware.js';

export const crossFrameworkRouter = Router();

crossFrameworkRouter.use(authenticateTenant);

// Middleware helper to extract tenant — verified token only. The previous
// query/body/header precedence plus the 'tenant-acme-corp' default let an
// anonymous caller read and write any tenant's cross-framework mappings.
function getTenantId(req: Request): string {
  const tenantId = req.tenantContext?.tenantId;
  if (!tenantId) {
    throw new Error('AUTH_TENANT_MISSING: cross-framework routes require a verified tenant');
  }
  return tenantId;
}

// ----------------------------------------------------------------------------
// 1. MAPPINGS API
// ----------------------------------------------------------------------------
crossFrameworkRouter.get('/mappings', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const framework = req.query.framework as any;
    
    if (framework) {
      const data = crossFrameworkComplianceEngine.getMappingsByFramework(framework, tenantId);
      return res.json({ success: true, count: data.length, data });
    }
    
    const data = crossFrameworkComplianceEngine.getAllMappings(tenantId);
    res.json({ success: true, count: data.length, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

crossFrameworkRouter.post('/mappings', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { mapping, actor = 'Principal Compliance Architect' } = req.body;
    
    if (!mapping || !mapping.id || !mapping.frameworkCode || !mapping.requirementId || !mapping.organizationalControlId) {
      return res.status(400).json({ success: false, error: 'Invalid mapping payload. Required: id, frameworkCode, requirementId, organizationalControlId' });
    }

    const saved = crossFrameworkComplianceEngine.upsertMapping(mapping, actor, tenantId);
    res.json({ success: true, data: saved });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 2. GOVERNED EVIDENCE API
// ----------------------------------------------------------------------------
crossFrameworkRouter.get('/evidence', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const data = crossFrameworkComplianceEngine.getAllEvidence(tenantId);
    res.json({ success: true, count: data.length, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

crossFrameworkRouter.post('/evidence', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { evidence } = req.body;

    if (!evidence || !evidence.id || !evidence.sourceSystem || !evidence.linkedControlIds) {
      return res.status(400).json({ success: false, error: 'Invalid evidence payload. Required: id, sourceSystem, linkedControlIds' });
    }

    const saved = crossFrameworkComplianceEngine.registerEvidence(evidence, tenantId);
    res.json({ success: true, data: saved });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 3. 8-DIMENSION EVIDENCE QUALIFICATION API
// ----------------------------------------------------------------------------
crossFrameworkRouter.post('/qualify', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { evidenceId, frameworkCode, requirementId } = req.body;

    if (!evidenceId || !frameworkCode || !requirementId) {
      return res.status(400).json({ success: false, error: 'Missing evidenceId, frameworkCode, or requirementId' });
    }

    const evaluation = crossFrameworkComplianceEngine.qualifyEvidenceForRequirement(
      tenantId,
      evidenceId,
      frameworkCode,
      requirementId
    );
    res.json({ success: true, data: evaluation });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 4. INDEPENDENT FRAMEWORK ASSESSMENT API
// ----------------------------------------------------------------------------
crossFrameworkRouter.get('/assess/:frameworkCode', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const frameworkCode = req.params.frameworkCode as any;

    if (!['ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021'].includes(frameworkCode)) {
      return res.status(400).json({
        success: false,
        error: `Unsupported framework: ${frameworkCode}. Valid options: ISO_27001_2022, SOC_2_TYPE_2, MAS_TRM_2021`
      });
    }

    const assessment = crossFrameworkComplianceEngine.evaluateFrameworkIndependently(frameworkCode, tenantId);
    res.json({ success: true, data: assessment });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 5. DASHBOARD & REASSESSMENT API
// ----------------------------------------------------------------------------
crossFrameworkRouter.get('/dashboard', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const summary = crossFrameworkComplianceEngine.getDashboardSummary(tenantId);
    res.json({ success: true, data: summary });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

crossFrameworkRouter.post('/reassess', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const { eventType = 'EVIDENCE_MODIFIED', targetId, description } = req.body;

    if (!targetId) {
      return res.status(400).json({ success: false, error: 'Missing targetId (evidence ID or control ID)' });
    }

    const event = crossFrameworkComplianceEngine.triggerChangeReassessment(
      tenantId,
      eventType,
      targetId,
      description || `Manual reassessment initiated for ${targetId}`
    );

    res.json({ success: true, data: event });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});
