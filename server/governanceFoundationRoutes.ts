// ============================================================================
// SKANDA ENTERPRISE GRC: GOVERNANCE FOUNDATION REST API ROUTER
// Path: server/governanceFoundationRoutes.ts
//
// Governing Standards:
//   - ISO/IEC 27001:2022 (Clause 6.1.3 SoA, Clause 9.3 MRM, Clause 10 CAPA)
//   - ISO 19011:2018 (Management System Auditing & Nonconformity Evaluation)
//
// Security & Architecture:
//   - Tenant isolation via authenticated header/context
//   - Server-side cryptographic operations (SHA-256)
//   - Comprehensive audit logging
// ============================================================================

import { Router, Request, Response } from 'express';
import { soaGovernanceEngine } from './services/SoAGovernanceEngine.js';
import { capaLifecycleEngine } from './services/CapaLifecycleEngine.js';
import { managementReviewEngine } from './services/ManagementReviewEngine.js';
import { authenticateTenant } from './middleware/authMiddleware.js';

export const governanceFoundationRouter = Router();
governanceFoundationRouter.use(authenticateTenant);

// Helper to resolve tenant ID securely
const resolveTenantId = (req: Request): string => {
  const tenantId = (req as any).tenantContext?.tenantId;
  if (!tenantId) {
    if (process.env.NODE_ENV === 'production' || process.env.SKANDA_ENFORCE_AUTH === '1') {
      throw new Error('AUTH_TENANT_MISSING');
    }
    return (
      (req.headers['x-tenant-id'] as string) ||
      (req.query.tenantId as string) ||
      'tenant_skanda'
    );
  }
  return tenantId;
};

// ============================================================================
// 1. STATEMENT OF APPLICABILITY (SoA) BASELINES & INTEGRITY
// ============================================================================

// Publish and freeze a new SoA Baseline
governanceFoundationRouter.post('/soa/publish', async (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const { versionLabel, title, changeSummary, publishedBy, approverCiso, approverLegal, controls } = req.body;

    if (!versionLabel || !title || !Array.isArray(controls) || controls.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: versionLabel, title, and non-empty controls array.'
      });
    }

    const result = await soaGovernanceEngine.publishAndFreezeBaseline(tenantId, {
      versionLabel,
      title,
      changeSummary,
      publishedBy: publishedBy || 'CISO Signatory',
      approverCiso,
      approverLegal,
      controls
    });

    res.status(201).json({
      success: true,
      data: result.baseline,
      canonicalHash: result.canonicalHash,
      message: `SoA Baseline ${versionLabel} successfully published and frozen with SHA-256 seal.`
    });
  } catch (err: any) {
    console.error('[GovernanceFoundationRoutes] Error publishing SoA baseline:', err);
    res.status(500).json({ success: false, error: err.message || 'Internal server error' });
  }
});

// Get all published baselines for a tenant
governanceFoundationRouter.get('/soa/baselines', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const baselines = soaGovernanceEngine.getBaselines(tenantId);
    res.json({ success: true, count: baselines.length, data: baselines });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get controls for a specific baseline
governanceFoundationRouter.get('/soa/baselines/:id/controls', (req: Request, res: Response) => {
  try {
    const controls = soaGovernanceEngine.getBaselineControls(req.params.id);
    res.json({ success: true, count: controls.length, data: controls });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Compute dynamic diff between two baselines (or custom payload)
governanceFoundationRouter.post('/soa/diff', (req: Request, res: Response) => {
  try {
    const { baseControls, targetControls, baseBaselineId, targetBaselineId } = req.body;

    let bControls = baseControls;
    let tControls = targetControls;

    if (baseBaselineId && (!bControls || bControls.length === 0)) {
      bControls = soaGovernanceEngine.getBaselineControls(baseBaselineId);
    }
    if (targetBaselineId && (!tControls || tControls.length === 0)) {
      tControls = soaGovernanceEngine.getBaselineControls(targetBaselineId);
    }

    if (!Array.isArray(bControls) || !Array.isArray(tControls)) {
      return res.status(400).json({
        success: false,
        error: 'Must provide either baseControls & targetControls arrays or valid baseline IDs.'
      });
    }

    const diffs = soaGovernanceEngine.computeBaselineDiff(bControls, tControls);
    res.json({
      success: true,
      totalDifferences: diffs.length,
      differences: diffs
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Verify cryptographic integrity of a baseline
governanceFoundationRouter.post('/soa/verify/:id', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const verification = soaGovernanceEngine.verifyBaselineIntegrity(tenantId, req.params.id);
    res.json({ success: true, verification });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Dual-custody exclusion: request exclusion
governanceFoundationRouter.post('/soa/exclusions/request', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const { controlCode, justification, exclusionRationaleType, requestedBy } = req.body;

    if (!controlCode || !justification) {
      return res.status(400).json({ success: false, error: 'controlCode and justification are mandatory.' });
    }

    const result = soaGovernanceEngine.requestControlExclusion(tenantId, {
      controlCode,
      justification,
      exclusionRationaleType: exclusionRationaleType || 'STATUTORY_EXEMPTION',
      requestedBy: requestedBy || 'GRC Analyst'
    });

    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Dual-custody exclusion: signoff
governanceFoundationRouter.post('/soa/exclusions/:id/signoff', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const { role, name, signatureNote } = req.body;

    if (!role || !name || (role !== 'CISO' && role !== 'LEGAL_DPO')) {
      return res.status(400).json({ success: false, error: 'Valid role (CISO or LEGAL_DPO) and name required.' });
    }

    const result = soaGovernanceEngine.recordExclusionSignoff(tenantId, req.params.id, {
      role,
      name,
      signatureNote
    });

    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get exclusion requests
governanceFoundationRouter.get('/soa/exclusions', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const exclusions = soaGovernanceEngine.getExclusionApprovals(tenantId);
    res.json({ success: true, count: exclusions.length, data: exclusions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// 2. CLOSED-LOOP CAPA & ROOT CAUSE ANALYSIS (Clause 10)
// ============================================================================

// Record Root Cause Analysis (5-Whys or Ishikawa)
governanceFoundationRouter.post('/capa/rca', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const { findingId, method, fiveWhysSteps, ishikawaCategories, rootCauseStatement, contributingFactors, preventiveMeasures, conductedBy, approvedBy } = req.body;

    if (!findingId || !rootCauseStatement || !method) {
      return res.status(400).json({
        success: false,
        error: 'findingId, method, and rootCauseStatement are required.'
      });
    }

    const result = capaLifecycleEngine.recordRca(tenantId, findingId, {
      method,
      fiveWhysSteps,
      ishikawaCategories,
      rootCauseStatement,
      contributingFactors,
      preventiveMeasures,
      conductedBy: conductedBy || 'Lead Auditor',
      approvedBy
    });

    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get RCA for a finding
governanceFoundationRouter.get('/capa/rca/:findingId', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const rca = capaLifecycleEngine.getRcaRecord(tenantId, req.params.findingId);
    res.json({ success: true, data: rca });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Evaluate CAPA Effectiveness (Clause 10.2(c) mandatory check)
governanceFoundationRouter.post('/capa/effectiveness', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const { capaId, findingId, evaluatedBy, evaluationDate, isEffective, recurrenceObserved, evidenceId, evaluationNotes, followupRequired, followupDueDate } = req.body;

    if (!capaId || !findingId || isEffective === undefined || recurrenceObserved === undefined || !evaluationNotes) {
      return res.status(400).json({
        success: false,
        error: 'capaId, findingId, isEffective, recurrenceObserved, and evaluationNotes are mandatory.'
      });
    }

    const result = capaLifecycleEngine.evaluateEffectiveness(tenantId, {
      capaId,
      findingId,
      evaluatedBy: evaluatedBy || 'Lead Auditor / CISO',
      evaluationDate,
      isEffective: Boolean(isEffective),
      recurrenceObserved: Boolean(recurrenceObserved),
      evidenceId,
      evaluationNotes,
      followupRequired: Boolean(followupRequired),
      followupDueDate
    });

    res.status(201).json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get effectiveness evaluations for a CAPA
governanceFoundationRouter.get('/capa/effectiveness/:capaId', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const evaluations = capaLifecycleEngine.getEffectivenessEvaluations(tenantId, req.params.capaId);
    res.json({ success: true, count: evaluations.length, data: evaluations });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// 3. MANAGEMENT REVIEW MEETINGS (Clause 9.3)
// ============================================================================

// Get all reviews for a tenant
governanceFoundationRouter.get('/mrm/reviews', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const reviews = managementReviewEngine.getReviews(tenantId);
    res.json({ success: true, count: reviews.length, data: reviews });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create a new Management Review session
governanceFoundationRouter.post('/mrm/reviews', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const { meetingTitle, meetingDate, chairPerson, attendees, agendaItems, decisionsAndImprovements, resourceNeedsAllocated, conclusions } = req.body;

    if (!meetingTitle || !meetingDate || !chairPerson) {
      return res.status(400).json({
        success: false,
        error: 'meetingTitle, meetingDate, and chairPerson are required.'
      });
    }

    const review = managementReviewEngine.createReview(tenantId, {
      meetingTitle,
      meetingDate,
      chairPerson,
      attendees,
      agendaItems,
      decisionsAndImprovements,
      resourceNeedsAllocated,
      conclusions
    });

    res.status(201).json({ success: true, data: review });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update review minutes / agenda
governanceFoundationRouter.put('/mrm/reviews/:id', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    managementReviewEngine.updateReview(tenantId, req.params.id, req.body);
    res.json({ success: true, message: 'Management review updated successfully.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Formally seal management review with cryptographic hash
governanceFoundationRouter.post('/mrm/reviews/:id/signoff', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const { name, role, conclusions } = req.body;

    if (!name || !conclusions) {
      return res.status(400).json({ success: false, error: 'Signatory name and executive conclusions required.' });
    }

    const result = managementReviewEngine.signOffReview(tenantId, req.params.id, {
      name,
      role: role || 'Chief Executive Officer & Board Chair',
      conclusions
    });

    res.json({
      success: true,
      message: 'Management review minutes formally signed off and sealed with SHA-256 hash.',
      data: result
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Add an action item to a review
governanceFoundationRouter.post('/mrm/reviews/:id/actions', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const { actionText, owner, dueDate, priority } = req.body;

    if (!actionText || !owner || !dueDate) {
      return res.status(400).json({ success: false, error: 'actionText, owner, and dueDate are required.' });
    }

    const action = managementReviewEngine.addActionItem(tenantId, req.params.id, {
      actionText,
      owner,
      dueDate,
      priority
    });

    res.status(201).json({ success: true, data: action });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get action items
governanceFoundationRouter.get('/mrm/reviews/:id/actions', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const actions = managementReviewEngine.getActionItems(tenantId, req.params.id);
    res.json({ success: true, count: actions.length, data: actions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Aggregated live GRC metrics for Management Review
governanceFoundationRouter.get('/mrm/metrics', (req: Request, res: Response) => {
  try {
    const tenantId = resolveTenantId(req);
    const metrics = managementReviewEngine.aggregateLiveMetrics(tenantId);
    res.json({ success: true, data: metrics });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});
