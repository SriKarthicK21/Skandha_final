// ============================================================================
// SKANDA ENTERPRISE GRC: HIPAA SECURITY, PRIVACY & BREACH NOTIFICATION ROUTES
// Mounts: /api/v1/hipaa & /api/hipaa
// Path: server/hipaaRoutes.ts
// ============================================================================

import { Router, Request, Response } from 'express';
import { authenticateTenant } from './middleware/authMiddleware.js';
import { requirePermission } from './middleware/rbacMiddleware.js';
import { hipaaComplianceService, HipaaValidationError } from './services/hipaa/HipaaComplianceService.js';

export const hipaaRouter = Router();

hipaaRouter.use(authenticateTenant);

function getTenantId(req: Request): string {
  const tenantId = req.tenantContext?.tenantId;
  if (!tenantId) {
    throw new HipaaValidationError('AUTH_TENANT_MISSING', 'Authenticated tenant context required.', 401);
  }
  return tenantId;
}

function getActorId(req: Request): string {
  return req.tenantContext?.email || req.tenantContext?.userId || 'authenticated-user';
}

function handleError(res: Response, err: unknown): Response {
  if (err instanceof HipaaValidationError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code
    });
  }
  const msg = err instanceof Error ? err.message : 'Internal server error';
  return res.status(500).json({
    success: false,
    error: msg,
    code: 'HIPAA_INTERNAL_ERROR'
  });
}

// 1. Live Readiness Overview
hipaaRouter.get('/overview', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const overview = hipaaComplianceService.getOverview(getTenantId(req));
    return res.json({ success: true, data: overview });
  } catch (err) {
    return handleError(res, err);
  }
});

// 2. Safeguards & Statutory Requirements (45 CFR §§ 164.308, .310, .312, .314, .316, .400s, .500s)
hipaaRouter.get('/safeguards', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const items = hipaaComplianceService.listSafeguards(getTenantId(req), {
      category: req.query.category as string | undefined,
      specType: req.query.specType as string | undefined,
      status: req.query.status as string | undefined,
      search: req.query.search as string | undefined
    });
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

hipaaRouter.put('/safeguards/:specId', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const { status, addressableRationale, ownerName, evidenceRef } = req.body || {};
    const updated = hipaaComplianceService.updateSafeguard(
      getTenantId(req),
      getActorId(req),
      req.params.specId,
      { status, addressableRationale, ownerName, evidenceRef }
    );
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

// 3. ePHI Security Risk Analysis (§ 164.308(a)(1)(ii)(A))
hipaaRouter.get('/risk-analyses', requirePermission('risk.read'), (req: Request, res: Response) => {
  try {
    const items = hipaaComplianceService.listRiskAnalyses(getTenantId(req));
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

hipaaRouter.post('/risk-analyses', requirePermission('risk.create'), (req: Request, res: Response) => {
  try {
    const created = hipaaComplianceService.createRiskAnalysis(getTenantId(req), getActorId(req), req.body || {});
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err);
  }
});

hipaaRouter.patch('/risk-analyses/:id', requirePermission('risk.update'), (req: Request, res: Response) => {
  try {
    const updated = hipaaComplianceService.updateRiskAnalysisStatus(
      getTenantId(req),
      getActorId(req),
      req.params.id,
      req.body || {}
    );
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

// 4. Business Associate Agreement (BAA) Register (§ 164.308(b) & § 164.504(e))
hipaaRouter.get('/baas', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const items = hipaaComplianceService.listBaas(getTenantId(req));
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

hipaaRouter.post('/baas', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const created = hipaaComplianceService.createBaa(getTenantId(req), getActorId(req), req.body || {});
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err);
  }
});

hipaaRouter.patch('/baas/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const updated = hipaaComplianceService.updateBaaStatus(
      getTenantId(req),
      getActorId(req),
      req.params.id,
      req.body || {}
    );
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

// 5. Breach Notification & 4-Factor Risk Assessment (§§ 164.400-164.414)
hipaaRouter.get('/breaches', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const items = hipaaComplianceService.listBreaches(getTenantId(req));
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

hipaaRouter.post('/breaches', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const created = hipaaComplianceService.createBreachIncident(getTenantId(req), getActorId(req), req.body || {});
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err);
  }
});

hipaaRouter.patch('/breaches/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const updated = hipaaComplianceService.updateBreachIncident(
      getTenantId(req),
      getActorId(req),
      req.params.id,
      req.body || {}
    );
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});
