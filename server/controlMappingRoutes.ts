// ============================================================================
// SKANDA UCME: ENTERPRISE CONTROL MAPPING REST API ROUTER
// Path: server/controlMappingRoutes.ts
//
// Mount points:
//   /api/v1/control-mapping
//   /api/control-mapping
//
// Endpoints:
// 1. Frameworks & Requirements:
//    - GET    /frameworks
//    - GET    /frameworks/:id
//    - GET    /frameworks/:id/requirements
//    - GET    /requirements/:id
//    - POST   /frameworks
//    - POST   /frameworks/:id/requirements
// 2. Business Activities:
//    - GET    /business-activities
//    - GET    /business-activities/:id
//    - POST   /business-activities
//    - PUT    /business-activities/:id
// 3. Unified Controls:
//    - GET    /controls
//    - GET    /controls/:id
//    - POST   /controls
//    - PUT    /controls/:id
//    - POST   /controls/:id/retire
// 4. Control Mappings:
//    - GET    /mappings
//    - GET    /mappings/:id
//    - POST   /mappings
//    - POST   /mappings/:id/validate
//    - DELETE /mappings/:id
// 5. Independent Applicability:
//    - GET    /applicability
//    - GET    /applicability/:requirementId
//    - POST   /applicability
//    - POST   /applicability/:requirementId/approve
// 6. Tenant Control Overrides:
//    - GET    /tenant-controls
//    - GET    /tenant-controls/:masterControlId
//    - POST   /tenant-controls/adopt
//    - PUT    /tenant-controls/:masterControlId
//    - GET    /tenant-controls/:masterControlId/diff
//    - POST   /tenant-controls/:masterControlId/upgrade-decision
// 7. Mathematical Readiness Engine:
//    - GET    /readiness/:frameworkVersionId
// 8. Durable Audit Ledger:
//    - GET    /audit
//    - GET    /audit/verify
// ============================================================================

import { Router, Request, Response } from 'express';
import { authenticateTenant } from './middleware/authMiddleware.js';
import { extractRequestContext } from './services/controlMapping/context/RequestContext.js';
import { PolicyRegistry, AuthorizationError } from './services/controlMapping/policies/PolicyRegistry.js';
import { DtoSerializer } from './services/controlMapping/serializers/DtoSerializer.js';
import { frameworkRequirementRepository } from './services/controlMapping/frameworkRequirementRepository.js';
import { businessActivityRepository } from './services/controlMapping/businessActivityRepository.js';
import { unifiedControlRepository } from './services/controlMapping/unifiedControlRepository.js';
import { controlMappingRepository } from './services/controlMapping/controlMappingRepository.js';
import { applicabilityRepository } from './services/controlMapping/applicabilityRepository.js';
import { tenantControlOverrideRepository } from './services/controlMapping/tenantControlOverrideRepository.js';
import { auditLedger } from './services/controlMapping/audit/AuditLedger.js';
import { computeFrameworkReadiness } from './services/controlMapping/readinessEngine.js';
import { importJobRepository } from './services/controlMapping/import/importJobRepository.js';
import { sanitizeRecordForExport } from './services/controlMapping/import/fileSecurity.js';
import type { FrameworkVersion, Requirement, Mapping, ApplicabilityDecision, Implementation, Evidence } from './services/controlMapping/types.js';

export const controlMappingRouter = Router();

// Middleware: Authenticate tenant token strictly
controlMappingRouter.use(authenticateTenant);

// Standard error responder
function handleError(res: Response, err: any): Response {
  if (err instanceof AuthorizationError || err.statusCode === 403 || err.code === 'FORBIDDEN') {
    return res.status(403).json({ success: false, error: err.message, code: err.code || 'FORBIDDEN' });
  }
  if (err.statusCode === 409 || err.code === 'OPTIMISTIC_LOCK_CONFLICT' || (err.message && err.message.includes('CONFLICT'))) {
    return res.status(409).json({ success: false, error: err.message, code: 'CONFLICT' });
  }
  if (err.message && (err.message.includes('NOT_FOUND') || err.message.includes('No applicability record'))) {
    return res.status(404).json({ success: false, error: err.message, code: 'NOT_FOUND' });
  }
  if (err.message && (
    err.message.includes('REQUIRED') ||
    err.message.includes('INVALID') ||
    err.message.includes('FOUR_EYES') ||
    err.message.includes('MANDATES') ||
    err.message.includes('VIOLATION')
  )) {
    return res.status(400).json({ success: false, error: err.message, code: 'VALIDATION_ERROR' });
  }
  return res.status(500).json({ success: false, error: err.message || 'INTERNAL_SERVER_ERROR' });
}

// ----------------------------------------------------------------------------
// 1. FRAMEWORKS & REQUIREMENTS
// ----------------------------------------------------------------------------

controlMappingRouter.get('/frameworks', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const status = req.query.status as string | undefined;
    const frameworks = frameworkRequirementRepository.listFrameworkVersions({ status });
    return res.json({ success: true, count: frameworks.length, data: frameworks });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/frameworks/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const fw = frameworkRequirementRepository.getFrameworkVersion(req.params.id);
    if (!fw) return res.status(404).json({ success: false, error: 'Framework version not found' });
    return res.json({ success: true, data: fw });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/frameworks/:id/requirements', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const fw = frameworkRequirementRepository.getFrameworkVersion(req.params.id);
    if (!fw) return res.status(404).json({ success: false, error: 'Framework version not found' });

    const requirements = frameworkRequirementRepository.listRequirements(req.params.id, {
      category: req.query.category as string,
      domain: req.query.domain as string,
    });

    const serialized = requirements.map(r => DtoSerializer.serializeRequirement(r, ctx, fw.frameworkId));
    const redactedCount = serialized.filter(s => s.isRedacted).length;

    if (redactedCount > 0) {
      res.setHeader('X-Content-Redacted', 'true');
    }

    return res.json({
      success: true,
      count: serialized.length,
      redactedCount,
      data: serialized,
    });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/requirements/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const reqRecord = frameworkRequirementRepository.getRequirement(req.params.id);
    if (!reqRecord) return res.status(404).json({ success: false, error: 'Requirement not found' });

    const fw = frameworkRequirementRepository.getFrameworkVersion(reqRecord.frameworkVersionId);
    const serialized = DtoSerializer.serializeRequirement(reqRecord, ctx, fw?.frameworkId);

    if (serialized.isRedacted) {
      res.setHeader('X-Content-Redacted', 'true');
    }

    return res.json({ success: true, data: serialized });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/frameworks', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanManageMasterLibraries(ctx);

    const created = frameworkRequirementRepository.createFrameworkVersion({
      ...req.body,
      activatedBy: ctx.userId,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/frameworks/:id/requirements', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanManageMasterLibraries(ctx);

    const created = frameworkRequirementRepository.createRequirement({
      ...req.body,
      frameworkVersionId: req.params.id,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (err: any) {
    return handleError(res, err);
  }
});

// ----------------------------------------------------------------------------
// 2. BUSINESS ACTIVITIES (20 Canonical Operational Categories)
// ----------------------------------------------------------------------------

controlMappingRouter.get('/business-activities', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const activities = businessActivityRepository.listActivities({
      category: req.query.category as any,
      status: req.query.status as string,
    });
    const serialized = activities.map(a => DtoSerializer.serializeBusinessActivity(a));
    return res.json({ success: true, count: serialized.length, data: serialized });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/business-activities/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const activity = businessActivityRepository.getActivityById(req.params.id) ||
                     businessActivityRepository.getActivityByCode(req.params.id);
    if (!activity) return res.status(404).json({ success: false, error: 'Business activity not found' });
    return res.json({ success: true, data: DtoSerializer.serializeBusinessActivity(activity) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/business-activities', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanManageMasterLibraries(ctx);

    const created = businessActivityRepository.createActivity(req.body);
    return res.status(201).json({ success: true, data: DtoSerializer.serializeBusinessActivity(created) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.put('/business-activities/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanManageMasterLibraries(ctx);

    const ifMatch = req.headers['if-match'];
    const expectedRowVersion = ifMatch ? parseInt(ifMatch.replace(/"/g, ''), 10) : undefined;

    const updated = businessActivityRepository.updateActivity(req.params.id, req.body, expectedRowVersion);
    return res.json({ success: true, data: DtoSerializer.serializeBusinessActivity(updated) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

// ----------------------------------------------------------------------------
// 3. UNIFIED CONTROLS (Common Control Objectives / "Implement Once")
// ----------------------------------------------------------------------------

controlMappingRouter.get('/controls', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const controls = unifiedControlRepository.listControls({
      category: req.query.category as string,
      activityId: req.query.activityId as string,
      status: req.query.status as string,
    });
    const serialized = controls.map(c => DtoSerializer.serializeUnifiedControl(c));
    return res.json({ success: true, count: serialized.length, data: serialized });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/controls/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const control = unifiedControlRepository.getControlById(req.params.id) ||
                    unifiedControlRepository.getControlByCcoCode(req.params.id);
    if (!control) return res.status(404).json({ success: false, error: 'Unified control not found' });
    return res.json({ success: true, data: DtoSerializer.serializeUnifiedControl(control) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/controls', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanManageMasterLibraries(ctx);

    // Atomic allocation of structured control ID if not provided
    const controlId = req.body.controlId || unifiedControlRepository.allocateNextControlId(req.body.category || 'GOVERNANCE_AND_OVERSIGHT');
    const ccoCode = req.body.ccoCode || controlId;

    const created = unifiedControlRepository.createUnifiedControl({
      ...req.body,
      controlId,
      ccoCode,
    });
    return res.status(201).json({ success: true, data: DtoSerializer.serializeUnifiedControl(created) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.put('/controls/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanManageMasterLibraries(ctx);

    const ifMatch = req.headers['if-match'];
    const expectedRowVersion = ifMatch ? parseInt(ifMatch.replace(/"/g, ''), 10) : undefined;

    const updated = unifiedControlRepository.incrementVersion(req.params.id, req.body, expectedRowVersion);
    return res.json({ success: true, data: DtoSerializer.serializeUnifiedControl(updated) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/controls/:id/retire', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanManageMasterLibraries(ctx);

    const retired = unifiedControlRepository.retireControl(req.params.id, req.body.supersededByControlId);
    return res.json({ success: true, data: DtoSerializer.serializeUnifiedControl(retired) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

// ----------------------------------------------------------------------------
// 4. CONTROL MAPPINGS (6-Relationship Semantic Model)
// ----------------------------------------------------------------------------

controlMappingRouter.get('/mappings', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const mappings = controlMappingRepository.listMappings({
      tenantId: ctx.isPlatformAdmin ? (req.query.tenantId as string || null) : ctx.tenantId,
      sourceRequirementId: req.query.sourceRequirementId as string,
      targetCcoId: req.query.targetCcoId as string,
      validationStatus: req.query.validationStatus as any,
      relationship: req.query.relationship as any,
    });
    const serialized = mappings.map(m => DtoSerializer.serializeMapping(m));
    return res.json({ success: true, count: serialized.length, data: serialized });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/mappings/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const mapping = controlMappingRepository.getMappingById(req.params.id, ctx.tenantId);
    if (!mapping) return res.status(404).json({ success: false, error: 'Mapping not found' });
    return res.json({ success: true, data: DtoSerializer.serializeMapping(mapping) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/mappings', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanProposeMapping(ctx);

    const created = controlMappingRepository.proposeMapping({
      ...req.body,
      tenantId: ctx.isPlatformAdmin ? (req.body.tenantId || null) : ctx.tenantId,
      proposedBy: ctx.userId,
    }, ctx);
    return res.status(201).json({ success: true, data: DtoSerializer.serializeMapping(created) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/mappings/:id/validate', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const existing = controlMappingRepository.getMappingById(req.params.id, ctx.tenantId);
    if (!existing) return res.status(404).json({ success: false, error: 'Mapping not found' });

    // Enforce Four-Eyes Segregation of Duties
    PolicyRegistry.assertCanValidateMapping(ctx, existing.proposerId || (existing as any).proposedBy);

    const ifMatch = req.headers['if-match'];
    const expectedRowVersion = ifMatch ? parseInt(ifMatch.replace(/"/g, ''), 10) : undefined;

    const validated = controlMappingRepository.validateMapping({
      mappingId: req.params.id,
      tenantId: ctx.tenantId,
      action: req.body.action || 'VALIDATE',
      validatedBy: ctx.userId,
      validatedByRole: ctx.role,
      reason: req.body.reason,
      expectedRowVersion,
    }, ctx);

    return res.json({ success: true, data: DtoSerializer.serializeMapping(validated) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.delete('/mappings/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanProposeMapping(ctx);

    const supersededById = req.body.supersededById || 'RETIRED';
    controlMappingRepository.supersedeMapping(req.params.id, supersededById, ctx);
    return res.json({ success: true, message: `Mapping ${req.params.id} superseded.` });
  } catch (err: any) {
    return handleError(res, err);
  }
});

// ----------------------------------------------------------------------------
// 5. INDEPENDENT APPLICABILITY DETERMINATIONS
// ----------------------------------------------------------------------------

controlMappingRouter.get('/applicability', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const decisions = applicabilityRepository.listDecisions(ctx.tenantId, req.query.status as any);
    const serialized = decisions.map(d => DtoSerializer.serializeApplicability(d));
    return res.json({ success: true, count: serialized.length, data: serialized });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/applicability/:requirementId', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const decision = applicabilityRepository.getDecision(ctx.tenantId, req.params.requirementId);
    if (!decision) return res.status(404).json({ success: false, error: 'No applicability determination on record' });
    return res.json({ success: true, data: DtoSerializer.serializeApplicability(decision) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/applicability', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanProposeApplicability(ctx);

    const decision = applicabilityRepository.proposeApplicability({
      tenantId: ctx.tenantId,
      requirementId: req.body.requirementId,
      status: req.body.status,
      justification: req.body.justification,
      conditions: req.body.conditions,
      proposedBy: ctx.userId,
      reviewDueOn: req.body.reviewDueOn,
    });
    return res.status(201).json({ success: true, data: DtoSerializer.serializeApplicability(decision) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/applicability/:requirementId/approve', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const existing = applicabilityRepository.getDecision(ctx.tenantId, req.params.requirementId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Applicability decision not found' });
    }

    // Four-Eyes check: Approver cannot be proposer
    PolicyRegistry.assertCanApproveApplicability(ctx, existing.proposedBy);

    const approved = applicabilityRepository.approveNotApplicable({
      tenantId: ctx.tenantId,
      requirementId: req.params.requirementId,
      approvedBy: ctx.userId,
      reviewDueOn: req.body.reviewDueOn || new Date(Date.now() + 365 * 86400000).toISOString(),
    });
    return res.json({ success: true, data: DtoSerializer.serializeApplicability(approved) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

// ----------------------------------------------------------------------------
// 6. TENANT CONTROL OVERRIDES & UPGRADE GOVERNANCE
// ----------------------------------------------------------------------------

controlMappingRouter.get('/tenant-controls', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const overrides = tenantControlOverrideRepository.listOverrides(ctx.tenantId, {
      divergenceOnly: req.query.divergenceOnly === 'true',
      department: req.query.department as string,
    });
    const serialized = overrides.map(o => DtoSerializer.serializeTenantControl(o));
    return res.json({ success: true, count: serialized.length, data: serialized });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/tenant-controls/:masterControlId', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const override = tenantControlOverrideRepository.getOverride(ctx.tenantId, req.params.masterControlId);
    if (!override) return res.status(404).json({ success: false, error: 'Tenant has not adopted master control' });
    return res.json({ success: true, data: DtoSerializer.serializeTenantControl(override) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/tenant-controls/adopt', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanAdoptControls(ctx);

    const override = tenantControlOverrideRepository.adoptMasterControl(
      ctx.tenantId,
      req.body.masterControlId,
      {
        department: req.body.department,
        controlOwnerId: req.body.controlOwnerId || ctx.userId,
        localFrequency: req.body.localFrequency,
      }
    );
    return res.status(201).json({ success: true, data: DtoSerializer.serializeTenantControl(override) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.put('/tenant-controls/:masterControlId', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const existing = tenantControlOverrideRepository.getOverride(ctx.tenantId, req.params.masterControlId);
    if (!existing) return res.status(404).json({ success: false, error: 'Tenant has not adopted master control' });

    PolicyRegistry.assertCanCustomizeControl(ctx, existing.controlOwnerId);

    const updated = tenantControlOverrideRepository.setOverrideCustomization(
      ctx.tenantId,
      req.params.masterControlId,
      req.body
    );
    return res.json({ success: true, data: DtoSerializer.serializeTenantControl(updated) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/tenant-controls/:masterControlId/diff', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const diff = tenantControlOverrideRepository.checkVersionDiff(ctx.tenantId, req.params.masterControlId);
    return res.json({ success: true, data: diff });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.post('/tenant-controls/:masterControlId/upgrade-decision', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanAdoptControls(ctx);

    const decision = req.body.decision as 'ADOPTED' | 'REJECTED' | 'DEFERRED';
    if (!['ADOPTED', 'REJECTED', 'DEFERRED'].includes(decision)) {
      return res.status(400).json({ success: false, error: 'Invalid decision: must be ADOPTED, REJECTED, or DEFERRED' });
    }

    const updated = tenantControlOverrideRepository.applyUpgradeDecision(
      ctx.tenantId,
      req.params.masterControlId,
      decision,
      ctx.userId,
      req.body.notes
    );
    return res.json({ success: true, data: DtoSerializer.serializeTenantControl(updated) });
  } catch (err: any) {
    return handleError(res, err);
  }
});

// ----------------------------------------------------------------------------
// 7. MATHEMATICAL READINESS ENGINE
// ----------------------------------------------------------------------------

controlMappingRouter.get('/readiness/:frameworkVersionId', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const fv = frameworkRequirementRepository.getFrameworkVersion(req.params.frameworkVersionId);
    if (!fv) return res.status(404).json({ success: false, error: 'Framework version not found' });

    const requirements = frameworkRequirementRepository.listRequirements(req.params.frameworkVersionId);
    const mappings = controlMappingRepository.listMappings({ tenantId: ctx.tenantId });
    const applicabilityList = applicabilityRepository.listDecisions(ctx.tenantId);

    const frameworkVersionObj: FrameworkVersion = {
      code: fv.frameworkId,
      version: fv.versionLabel,
      requirements: requirements.map(r => ({
        id: r.id,
        kind: 'CONTROL',
        title: r.shortTitle,
      })),
    };

    const asOf = new Date().toISOString();

    const readinessResult = computeFrameworkReadiness({
      framework: frameworkVersionObj,
      mappings,
      applicability: applicabilityList,
      implementations: [],
      evidence: [],
      asOf,
    });

    return res.json({
      success: true,
      data: readinessResult,
    });
  } catch (err: any) {
    return handleError(res, err);
  }
});

// ----------------------------------------------------------------------------
// 8. DURABLE AUDIT LEDGER & HASH CHAIN VERIFICATION
// ----------------------------------------------------------------------------

controlMappingRouter.get('/audit', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const entityType = req.query.entityType as string;
    const entityId = req.query.entityId as string;

    if (!entityType || !entityId) {
      return res.status(400).json({ success: false, error: 'entityType and entityId query parameters are required' });
    }

    const trail = auditLedger.getAuditTrailForEntity(entityType, entityId, ctx.tenantId);
    return res.json({ success: true, count: trail.length, data: trail });
  } catch (err: any) {
    return handleError(res, err);
  }
});

controlMappingRouter.get('/audit/verify', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const result = auditLedger.verifyAuditChain(ctx.tenantId);
    return res.json({ success: true, data: result });
  } catch (err: any) {
    return handleError(res, err);
  }
});

// ----------------------------------------------------------------------------
// 9. GOVERNED CONTROL LIBRARY IMPORT ENGINE (UCME-1D-1)
// ----------------------------------------------------------------------------

/**
 * Create a new import job (DRAFT)
 * POST /imports
 */
controlMappingRouter.post('/imports', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const { scope, targetEntity, fileName, targetCatalogueVersion, tenantId } = req.body;

    if (!scope || !targetEntity || !fileName || !targetCatalogueVersion) {
      return res.status(400).json({
        success: false,
        error: 'scope, targetEntity, fileName, and targetCatalogueVersion are required'
      });
    }

    const job = await importJobRepository.createJob(ctx, {
      scope,
      tenantId: scope === 'TENANT' ? tenantId || ctx.tenantId : null,
      targetEntity,
      fileName,
      targetCatalogueVersion
    });

    return res.status(201).json({ success: true, data: job });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Upload source file buffer into draft job
 * POST /imports/:id/upload
 */
controlMappingRouter.post('/imports/:id/upload', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const jobId = req.params.id;

    // Support either raw text body or JSON payload with fileContent base64/string
    let fileBuffer: Buffer;
    let fileName = 'payload.json';

    if (req.body && req.body.fileContent) {
      fileBuffer = Buffer.from(req.body.fileContent, typeof req.body.fileContent === 'string' && req.body.isBase64 ? 'base64' : 'utf8');
      fileName = req.body.fileName || fileName;
    } else if (Buffer.isBuffer(req.body)) {
      fileBuffer = req.body;
    } else if (typeof req.body === 'object') {
      fileBuffer = Buffer.from(JSON.stringify(req.body), 'utf8');
    } else {
      return res.status(400).json({ success: false, error: 'File content must be provided in request body.' });
    }

    const result = await importJobRepository.uploadSource(ctx, jobId, fileBuffer, fileName);
    return res.json({ success: true, data: result });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Submit draft job for verification
 * POST /imports/:id/submit
 */
controlMappingRouter.post('/imports/:id/submit', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const ifMatch = req.header('If-Match') ? parseInt(req.header('If-Match')!, 10) : undefined;
    const job = await importJobRepository.submitJob(ctx, req.params.id, ifMatch);
    return res.json({ success: true, data: job });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Automated source verification
 * POST /imports/:id/verify-source
 */
controlMappingRouter.post('/imports/:id/verify-source', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const job = await importJobRepository.runSourceVerification(ctx, req.params.id, req.body);
    return res.json({ success: true, data: job });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Deterministic validation
 * POST /imports/:id/validate
 */
controlMappingRouter.post('/imports/:id/validate', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const existingReqs = frameworkRequirementRepository.listRequirements().map((r) => r.requirementCode);
    const result = await importJobRepository.runValidation(ctx, req.params.id, existingReqs);
    return res.json({ success: true, data: result });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * List validation errors for job
 * GET /imports/:id/errors
 */
controlMappingRouter.get('/imports/:id/errors', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const errors = importJobRepository.getValidationResults(req.params.id);
    return res.json({ success: true, count: errors.length, data: errors });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * List duplicate candidates
 * GET /imports/:id/duplicates
 */
controlMappingRouter.get('/imports/:id/duplicates', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const candidates = importJobRepository.getDuplicateCandidates(req.params.id);
    return res.json({ success: true, count: candidates.length, data: candidates });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Resolve duplicate or conflict candidate
 * POST /imports/:id/resolve-candidate
 */
controlMappingRouter.post('/imports/:id/resolve-candidate', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const { candidateId, decision, reason } = req.body;
    if (!candidateId || !decision || !reason) {
      return res.status(400).json({ success: false, error: 'candidateId, decision, and reason are required' });
    }
    const resolved = await importJobRepository.resolveConflict(ctx, req.params.id, candidateId, decision, reason);
    return res.json({ success: true, data: resolved });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Submit for four-eyes approval
 * POST /imports/:id/submit-for-approval
 */
controlMappingRouter.post('/imports/:id/submit-for-approval', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const job = await importJobRepository.submitForApproval(ctx, req.params.id);
    return res.json({ success: true, data: job });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Four-eyes hash-bound approval
 * POST /imports/:id/approve
 */
controlMappingRouter.post('/imports/:id/approve', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const { contentHash, baseCatalogueVersion, expiryHours, attestations } = req.body;
    if (!contentHash || !baseCatalogueVersion || !attestations) {
      return res.status(400).json({
        success: false,
        error: 'contentHash, baseCatalogueVersion, and attestations are mandatory for approval'
      });
    }
    const job = await importJobRepository.approveJob(ctx, req.params.id, {
      contentHash,
      baseCatalogueVersion,
      expiryHours,
      attestations
    });
    return res.json({ success: true, data: job });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Reject import job
 * POST /imports/:id/reject
 */
controlMappingRouter.post('/imports/:id/reject', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ success: false, error: 'Rejection reason is mandatory.' });
    }
    const job = await importJobRepository.rejectJob(ctx, req.params.id, reason);
    return res.json({ success: true, data: job });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Transactional publication to master catalogue
 * POST /imports/:id/publish
 */
controlMappingRouter.post('/imports/:id/publish', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const { currentCatalogueVersion } = req.body;
    if (!currentCatalogueVersion) {
      return res.status(400).json({ success: false, error: 'currentCatalogueVersion is required' });
    }
    const result = await importJobRepository.publishJob(ctx, req.params.id, currentCatalogueVersion);
    return res.json({ success: true, data: result });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Get import job status
 * GET /imports/:id
 */
controlMappingRouter.get('/imports/:id', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanReadImportHistory(ctx);
    const job = importJobRepository.getJobOrThrow(req.params.id);
    return res.json({ success: true, data: job });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * List import jobs
 * GET /imports
 */
controlMappingRouter.get('/imports', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanReadImportHistory(ctx);
    const scope = req.query.scope as any;
    const jobs = importJobRepository.listJobs(scope, ctx.tenantId);
    return res.json({ success: true, count: jobs.length, data: jobs });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Create linked compensating job
 * POST /imports/:id/compensate
 */
controlMappingRouter.post('/imports/:id/compensate', async (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ success: false, error: 'Compensation reason is mandatory.' });
    }
    const compJob = await importJobRepository.createCompensatingJob(ctx, req.params.id, reason);
    return res.status(201).json({ success: true, data: compJob });
  } catch (err: any) {
    return handleError(res, err);
  }
});

/**
 * Export audit report with formula injection sanitization
 * GET /imports/:id/report
 */
controlMappingRouter.get('/imports/:id/report', (req: Request, res: Response) => {
  try {
    const ctx = extractRequestContext(req);
    PolicyRegistry.assertCanReadImportHistory(ctx);
    const job = importJobRepository.getJobOrThrow(req.params.id);
    const errors = importJobRepository.getValidationResults(req.params.id);
    const dups = importJobRepository.getDuplicateCandidates(req.params.id);

    const report = {
      job: sanitizeRecordForExport(job),
      validationSummary: {
        totalErrors: errors.length,
        blockingCount: errors.filter((e) => e.isBlocking).length,
        errors: errors.map((e) => sanitizeRecordForExport(e))
      },
      duplicateSummary: {
        candidateCount: dups.length,
        candidates: dups.map((d) => sanitizeRecordForExport(d))
      },
      exportedAt: new Date().toISOString(),
      exportedBy: ctx.userId || ctx.email
    };

    return res.json({ success: true, data: report });
  } catch (err: any) {
    return handleError(res, err);
  }
});
