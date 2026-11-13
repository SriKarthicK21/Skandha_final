// ============================================================================
// SKANDA ENTERPRISE GRC: IMPLEMENTATION & EVIDENCE PIPELINE API ROUTES
// Path: server/implementationRoutes.ts
// ============================================================================

import { Router, Request, Response } from 'express';
import { resolveTenantId, resolveActor } from './lib/requestIdentity.js';
import { implementationOrchestrationService, StageCode } from './services/ImplementationOrchestrationService.js';
import { secureEvidencePipelineService } from './services/SecureEvidencePipelineService.js';

export const implementationRouter = Router();

// Helper to extract tenant ID
function getTenantId(req: Request): string {
  // Verified token first; header/query fallback only when running without sign-in (local dev).
  return (
    resolveTenantId(req, () => (req.headers['x-tenant-id'] as string) || (req.query.tenantId as string) || 'tenant_skanda') ||
    'tenant_skanda'
  );
}

function getUserName(req: Request): string {
  // Approvals are attributed to the signed-in user; the x-user-name header is only honoured without sign-in.
  return resolveActor(req, () => (req.headers['x-user-name'] as string) || 'Unauthenticated (local development)');
}

// ----------------------------------------------------------------------------
// 1. IMPLEMENTATIONS & CONTINUOUS COMPLIANCE JOURNEY
// ----------------------------------------------------------------------------

implementationRouter.get('/implementations', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const list = implementationOrchestrationService.getImplementations(tenantId);
    res.json({ success: true, count: list.length, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/implementations', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const user = getUserName(req);
    const { name, scope, selectedFrameworks, targetCompletionDate } = req.body;

    const imp = implementationOrchestrationService.createImplementation({
      tenantId,
      organizationId: tenantId,
      name: name || 'Enterprise Compliance Implementation Journey',
      scope: scope || 'Complete Enterprise Scope',
      selectedFrameworks: selectedFrameworks || ['ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021'],
      createdBy: user,
      targetCompletionDate
    });

    res.status(201).json({ success: true, data: imp });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.get('/implementations/active/journey', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const journey = implementationOrchestrationService.getActiveJourney(tenantId);
    res.json({ success: true, data: journey });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.get('/implementations/:id', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const imp = implementationOrchestrationService.getImplementation(req.params.id, tenantId);
    if (!imp) return res.status(404).json({ success: false, error: 'Implementation not found' });
    res.json({ success: true, data: imp });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.get('/implementations/:id/journey', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const imp = implementationOrchestrationService.getImplementation(req.params.id, tenantId);
    if (!imp) return res.status(404).json({ success: false, error: 'Implementation not found' });
    res.json({
      success: true,
      currentStage: imp.currentStage,
      overallStatus: imp.overallStatus,
      stages: imp.stages,
      approvals: imp.approvals
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.get('/implementations/:id/stages/:stageCode', (req: Request, res: Response) => {
  try {
    const stageCode = parseInt(req.params.stageCode) as StageCode;
    const imp = implementationOrchestrationService.getImplementation(req.params.id);
    if (!imp) return res.status(404).json({ success: false, error: 'Implementation not found' });

    const stage = imp.stages.find(s => s.stageCode === stageCode);
    if (!stage) return res.status(404).json({ success: false, error: 'Stage not found' });

    res.json({ success: true, data: stage });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/implementations/:id/stages/:stageCode/start', (req: Request, res: Response) => {
  try {
    const stageCode = parseInt(req.params.stageCode) as StageCode;
    const user = getUserName(req);
    const result = implementationOrchestrationService.startStage(req.params.id, stageCode, user);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/implementations/:id/activities/:activityId', (req: Request, res: Response) => {
  try {
    const user = getUserName(req);
    const { completed } = req.body;
    const result = implementationOrchestrationService.markActivity(req.params.id, req.params.activityId, completed, user);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/implementations/:id/stages/:stageCode/request-approval', (req: Request, res: Response) => {
  try {
    const stageCode = parseInt(req.params.stageCode) as StageCode;
    const user = getUserName(req);
    const { comments } = req.body;
    const result = implementationOrchestrationService.requestStageApproval(req.params.id, stageCode, user, comments || 'Stage deliverables finalized for review.');
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/implementations/:id/stages/:stageCode/approve', (req: Request, res: Response) => {
  try {
    const stageCode = parseInt(req.params.stageCode) as StageCode;
    const user = getUserName(req);
    const { comments } = req.body;
    const result = implementationOrchestrationService.approveStage(req.params.id, stageCode, user, comments || 'Stage completion formally reviewed and verified.');
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/implementations/:id/stages/:stageCode/reopen', (req: Request, res: Response) => {
  try {
    const stageCode = parseInt(req.params.stageCode) as StageCode;
    const user = getUserName(req);
    const { justification } = req.body;
    const result = implementationOrchestrationService.reopenStage(req.params.id, stageCode, user, justification);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.get('/implementations/:id/intelligence', (req: Request, res: Response) => {
  try {
    const intel = implementationOrchestrationService.getIntelligence(req.params.id);
    res.json({ success: true, count: intel.length, data: intel });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.get('/implementations/:id/departments', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const depts = implementationOrchestrationService.getDepartmentProgress(tenantId);
    res.json({ success: true, count: depts.length, data: depts });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 2. EVIDENCE INTELLIGENCE PIPELINE (5 STEPS)
// ----------------------------------------------------------------------------

implementationRouter.get('/evidence/pipeline', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const items = implementationOrchestrationService.getPipelineEvidence(tenantId);
    res.json({
      success: true,
      count: items.length,
      metrics: {
        totalIngested: items.length,
        analyzing: items.filter(i => i.status === 'analyzing').length,
        mapped: items.filter(i => i.status === 'mapped').length,
        inReview: items.filter(i => i.status === 'reviewed' || i.status === 'mapped').length,
        verified: items.filter(i => i.status === 'verified').length
      },
      data: items
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/evidence/upload', (req: Request, res: Response) => {
  try {
    const tenantId = getTenantId(req);
    const user = getUserName(req);
    const { fileName, fileSizeBytes, mimeType, department, base64Data } = req.body;

    if (!fileName) {
      return res.status(400).json({ success: false, error: 'File name is required' });
    }

    const buffer = base64Data ? Buffer.from(base64Data, 'base64') : Buffer.from(fileName);
    const item = implementationOrchestrationService.ingestDocument({
      tenantId,
      fileName,
      fileSizeBytes: fileSizeBytes || buffer.length,
      mimeType: mimeType || 'application/pdf',
      department: department || 'Information Security (SecOps)',
      owner: user,
      buffer
    });

    res.status(201).json({ success: true, data: item });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.get('/evidence/:id/analysis', (req: Request, res: Response) => {
  try {
    const item = implementationOrchestrationService.getEvidenceItem(req.params.id);
    if (!item) return res.status(404).json({ success: false, error: 'Evidence item not found' });
    res.json({
      success: true,
      data: {
        ocrText: item.ocrText,
        aiClassification: item.aiClassification,
        status: item.status
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/evidence/:id/analyze', (req: Request, res: Response) => {
  try {
    const result = implementationOrchestrationService.analyzeEvidence(req.params.id);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/evidence/:id/map-controls', (req: Request, res: Response) => {
  try {
    const { controlCodes, frameworks } = req.body;
    if (!controlCodes || !Array.isArray(controlCodes)) {
      return res.status(400).json({ success: false, error: 'controlCodes array is required' });
    }
    const result = implementationOrchestrationService.mapControls(req.params.id, controlCodes, frameworks);
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.post('/evidence/:id/validate', (req: Request, res: Response) => {
  try {
    const user = getUserName(req);
    const { decision, notes } = req.body;
    if (!decision || !['APPROVED', 'REJECTED', 'REQUIRES_INFO'].includes(decision)) {
      return res.status(400).json({ success: false, error: 'Valid decision (APPROVED, REJECTED, REQUIRES_INFO) is required' });
    }
    const result = implementationOrchestrationService.validateEvidence(req.params.id, decision, user, notes || 'Validation recorded by reviewer.');
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

implementationRouter.get('/evidence/:id/history', (req: Request, res: Response) => {
  try {
    const item = implementationOrchestrationService.getEvidenceItem(req.params.id);
    if (!item) return res.status(404).json({ success: false, error: 'Evidence item not found' });
    res.json({ success: true, history: item.history });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default implementationRouter;
