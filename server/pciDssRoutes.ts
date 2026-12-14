// ============================================================================
// SKANDA ENTERPRISE GRC: PCI DSS v4.0.1 PRODUCTION ROUTES
// Mounts: /api/v1/pci-dss & /api/pci-dss
// Path: server/pciDssRoutes.ts
//
// Security Invariants:
// - Every route requires verified JWT via authenticateTenant (never query/header tenant).
// - Granular RBAC checks on every endpoint via requirePermission.
// - Explicit field-by-field DTO whitelisting (callers cannot inject tenantId/id/dates).
// - Exports set X-Content-Type-Options: nosniff, Cache-Control: no-store, and
//   X-Skanda-Integrity-Sha256 digest header.
// ============================================================================

import { Router, Request, Response } from 'express';
import { authenticateTenant } from './middleware/authMiddleware.js';
import { requirePermission } from './middleware/rbacMiddleware.js';
import { pciDssComplianceService, PciValidationError } from './services/pci/PciDssComplianceService.js';

export const pciDssRouter = Router();

pciDssRouter.use(authenticateTenant);

function getTenantId(req: Request): string {
  const tenantId = req.tenantContext?.tenantId;
  if (!tenantId) {
    throw new PciValidationError('AUTH_TENANT_MISSING', 'Authenticated tenant context required.', 401);
  }
  return tenantId;
}

function getActorId(req: Request): string {
  const actor = req.tenantContext?.email || req.tenantContext?.userId;
  if (!actor) {
    throw new PciValidationError('AUTH_ACTOR_MISSING', 'Authenticated actor identity required.', 401);
  }
  return actor;
}

function handleError(res: Response, err: unknown): Response {
  if (err instanceof PciValidationError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
    });
  }
  const msg = err instanceof Error ? err.message : 'Internal server error';
  return res.status(500).json({
    success: false,
    error: msg,
    code: 'PCI_INTERNAL_ERROR',
  });
}

// 1. Live PCI DSS v4.0.1 Posture & Readiness Health
pciDssRouter.get('/overview', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const overview = pciDssComplianceService.getOverview(getTenantId(req));
    return res.json({ success: true, data: overview });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.get('/health', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const health = pciDssComplianceService.getModuleHealth(getTenantId(req));
    return res.json({ success: true, data: health });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.get('/crosswalk-summary', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const summary = pciDssComplianceService.getCrosswalkSummary(getTenantId(req));
    return res.json({ success: true, data: summary });
  } catch (err) {
    return handleError(res, err);
  }
});

// 2. AoC / QSA Readiness Gates & Checksummed Dossier Export
pciDssRouter.get('/aoc-readiness', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const readiness = pciDssComplianceService.getAocReadiness(getTenantId(req));
    return res.json({ success: true, data: readiness });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.get('/aoc-export', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const exported = pciDssComplianceService.exportAocDossier(getTenantId(req), getActorId(req), format);
    res.setHeader('Content-Type', exported.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${exported.filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Skanda-Integrity-Sha256', exported.sha256);
    return res.status(200).send(exported.body);
  } catch (err) {
    return handleError(res, err);
  }
});

// 3. Requirements Matrix (Reqs 1–12)
pciDssRouter.get('/requirements', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const items = pciDssComplianceService.listRequirements(getTenantId(req), {
      principalReq: req.query.principalReq as string | undefined,
      status: req.query.status as string | undefined,
      search: req.query.search as string | undefined,
      v4NewOnly: req.query.v4NewOnly === 'true',
    });
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.put('/requirements/:reqId', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const updated = pciDssComplianceService.updateRequirement(getTenantId(req), getActorId(req), req.params.reqId, {
      status: b.status,
      customizedRationale: b.customizedRationale,
      ownerName: b.ownerName,
      evidenceRef: b.evidenceRef,
    });
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

// 4. CDE Scope & Network Segmentation Assets
pciDssRouter.get('/cde-assets', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const items = pciDssComplianceService.listCdeAssets(getTenantId(req));
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.post('/cde-assets', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const created = pciDssComplianceService.createCdeAsset(getTenantId(req), getActorId(req), {
      assetName: b.assetName,
      environmentZone: b.environmentZone,
      cardDataTreatment: b.cardDataTreatment,
      networkSegmentVlan: b.networkSegmentVlan,
      mfaEnforcedReq842: b.mfaEnforcedReq842,
      encryptionAtRestVerified: b.encryptionAtRestVerified,
      segmentationVerified: b.segmentationVerified,
      owner: b.owner,
      notes: b.notes,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.patch('/cde-assets/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const updated = pciDssComplianceService.updateCdeAsset(getTenantId(req), getActorId(req), req.params.id, {
      environmentZone: b.environmentZone,
      cardDataTreatment: b.cardDataTreatment,
      mfaEnforcedReq842: b.mfaEnforcedReq842,
      encryptionAtRestVerified: b.encryptionAtRestVerified,
      segmentationVerified: b.segmentationVerified,
    });
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.delete('/cde-assets/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    pciDssComplianceService.deleteCdeAsset(getTenantId(req), getActorId(req), req.params.id);
    return res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    return handleError(res, err);
  }
});

// 5. ASV Scans & Penetration Testing (Reqs 11.3 & 11.4)
pciDssRouter.get('/scans', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const items = pciDssComplianceService.listScans(getTenantId(req));
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.post('/scans', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const created = pciDssComplianceService.createScan(getTenantId(req), getActorId(req), {
      scanType: b.scanType,
      vendorOrQsa: b.vendorOrQsa,
      scanDate: b.scanDate,
      openCvss4PlusVulns: b.openCvss4PlusVulns,
      scanResult: b.scanResult,
      attestationRef: b.attestationRef,
      notes: b.notes,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.patch('/scans/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const updated = pciDssComplianceService.updateScan(getTenantId(req), getActorId(req), req.params.id, {
      openCvss4PlusVulns: b.openCvss4PlusVulns,
      scanResult: b.scanResult,
      attestationRef: b.attestationRef,
    });
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.delete('/scans/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    pciDssComplianceService.deleteScan(getTenantId(req), getActorId(req), req.params.id);
    return res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    return handleError(res, err);
  }
});

// 6. Targeted Risk Analyses (TRA - Req 12.3.1 / 12.3.2)
pciDssRouter.get('/tras', requirePermission('risk.read'), (req: Request, res: Response) => {
  try {
    const items = pciDssComplianceService.listTras(getTenantId(req));
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.post('/tras', requirePermission('risk.create'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const created = pciDssComplianceService.createTra(getTenantId(req), getActorId(req), {
      requirementRef: b.requirementRef,
      controlActivity: b.controlActivity,
      definedFrequency: b.definedFrequency,
      likelihood: b.likelihood,
      impact: b.impact,
      justification: b.justification,
      approvedBy: b.approvedBy,
      reviewDate: b.reviewDate,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.patch('/tras/:id', requirePermission('risk.update'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const updated = pciDssComplianceService.updateTraStatus(getTenantId(req), getActorId(req), req.params.id, {
      status: b.status,
    });
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.delete('/tras/:id', requirePermission('risk.update'), (req: Request, res: Response) => {
  try {
    pciDssComplianceService.deleteTra(getTenantId(req), getActorId(req), req.params.id);
    return res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    return handleError(res, err);
  }
});

// 7. TPSP Vendor Register & Responsibility Matrix (Reqs 12.8.1–12.8.5)
pciDssRouter.get('/tpsp-vendors', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const items = pciDssComplianceService.listTpspVendors(getTenantId(req));
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.post('/tpsp-vendors', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const created = pciDssComplianceService.createTpspVendor(getTenantId(req), getActorId(req), {
      vendorName: b.vendorName,
      serviceScope: b.serviceScope,
      epaymentsHandled: b.epaymentsHandled,
      aocStatus: b.aocStatus,
      aocVerifiedDate: b.aocVerifiedDate,
      aocExpiryDate: b.aocExpiryDate,
      req1285MatrixSigned: b.req1285MatrixSigned,
      sharedResponsibilities: b.sharedResponsibilities,
      owner: b.owner,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.patch('/tpsp-vendors/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const updated = pciDssComplianceService.updateTpspVendor(getTenantId(req), getActorId(req), req.params.id, {
      aocStatus: b.aocStatus,
      req1285MatrixSigned: b.req1285MatrixSigned,
      aocExpiryDate: b.aocExpiryDate,
    });
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.delete('/tpsp-vendors/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    pciDssComplianceService.deleteTpspVendor(getTenantId(req), getActorId(req), req.params.id);
    return res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    return handleError(res, err);
  }
});

// 8. Payment Page Script Inventory & Tamper Monitor (Reqs 6.4.3 & 11.6.1)
pciDssRouter.get('/payment-scripts', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const items = pciDssComplianceService.listPaymentScripts(getTenantId(req));
    return res.json({ success: true, count: items.length, data: items });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.post('/payment-scripts', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const created = pciDssComplianceService.createPaymentScript(getTenantId(req), getActorId(req), {
      pagePath: b.pagePath,
      scriptUrl: b.scriptUrl,
      providerName: b.providerName,
      businessJustification: b.businessJustification,
      integrityMethod: b.integrityMethod,
      sriDigestSha384: b.sriDigestSha384,
      tamperAlertActive: b.tamperAlertActive,
      approvalStatus: b.approvalStatus,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.patch('/payment-scripts/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const updated = pciDssComplianceService.updatePaymentScript(getTenantId(req), getActorId(req), req.params.id, {
      approvalStatus: b.approvalStatus,
      integrityMethod: b.integrityMethod,
      tamperAlertActive: b.tamperAlertActive,
      sriDigestSha384: b.sriDigestSha384,
    });
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.delete('/payment-scripts/:id', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    pciDssComplianceService.deletePaymentScript(getTenantId(req), getActorId(req), req.params.id);
    return res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    return handleError(res, err);
  }
});

// 9. SAQ / RoC Attestation Profile
pciDssRouter.get('/saq-profile', requirePermission('control.read'), (req: Request, res: Response) => {
  try {
    const profile = pciDssComplianceService.getSaqProfile(getTenantId(req));
    return res.json({ success: true, data: profile });
  } catch (err) {
    return handleError(res, err);
  }
});

pciDssRouter.put('/saq-profile', requirePermission('control.manage'), (req: Request, res: Response) => {
  try {
    const b = req.body || {};
    const updated = pciDssComplianceService.updateSaqProfile(getTenantId(req), getActorId(req), {
      entityRole: b.entityRole,
      merchantLevel: b.merchantLevel,
      saqType: b.saqType,
      acquirerName: b.acquirerName,
      qsaFirm: b.qsaFirm,
      annualScopeConfirmedDate: b.annualScopeConfirmedDate,
      targetAocDate: b.targetAocDate,
    });
    return res.json({ success: true, data: updated });
  } catch (err) {
    return handleError(res, err);
  }
});
