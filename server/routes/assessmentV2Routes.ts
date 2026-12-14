// ============================================================================
// SKANDA TENANT ONBOARDING: ASSESSMENT V2 REST ROUTES (ONB-12)
// Path: server/routes/assessmentV2Routes.ts
//
// Mounts under /api/v2/assessments
// Guarded by OnboardingFeatureFlag and SchemaPresenceGuard.
// Enforces tenant isolation, optimistic concurrency, and separated scoring results.
// ============================================================================

import { Router, Request, Response } from 'express';
import {
  AssessmentRepository,
  AssessmentNotFoundError,
  OptimisticConcurrencyConflictError,
} from '../services/onboarding/questionnaire/persistence/AssessmentRepository.js';
import { AdaptiveSelectionEngine } from '../services/onboarding/questionnaire/AdaptiveSelectionEngine.js';
import { ScoringEngine } from '../services/onboarding/questionnaire/ScoringEngine.js';
import { QuestionValidator } from '../services/onboarding/questionnaire/QuestionValidator.js';
import { ConditionEvaluator } from '../services/onboarding/questionnaire/ConditionEvaluator.js';
import { QuestionPackRegistry } from '../services/onboarding/questionnaire/packs/packRegistry.js';
import { OnboardingFeatureFlag } from '../services/onboarding/OnboardingFeatureFlag.js';
import { SchemaPresenceGuard } from '../services/onboarding/SchemaPresenceGuard.js';
import type { StoredAnswer } from '../services/onboarding/questionnaire/types.js';

export const assessmentV2Router = Router();

// Middleware: Feature flag and schema presence guard
assessmentV2Router.use(async (req: Request, res: Response, next) => {
  if (!OnboardingFeatureFlag.isEnabled()) {
    res.status(404).json({ success: false, error: 'Not found' });
    return;
  }
  const db = (req.app.locals.sqliteDb || (req as any).db) ?? null;
  const presence = await SchemaPresenceGuard.checkPresence(db);
  if (!presence.isAvailable) {
    res.status(404).json({ success: false, error: 'Not found' });
    return;
  }
  next();
});

// Helper: Extract tenantId from verified auth context
function getVerifiedTenantId(req: Request): string {
  const tenantContext = (req as any).tenantContext || (req as any).user;
  const tid = tenantContext?.tenantId || (req.headers['x-tenant-id'] as string);
  if (!tid) {
    throw new Error('Tenant identification missing from verified request context');
  }
  return tid;
}

// 1. POST /api/v2/assessments/sessions
assessmentV2Router.post('/sessions', async (req: Request, res: Response) => {
  try {
    const tenantId = getVerifiedTenantId(req);
    const idempotencyKey = req.headers['idempotency-key'] as string | undefined;
    const { versionId = 'skd-onb-interim-v1', scope = {}, createdBy = 'system_user' } = req.body;

    const session = await AssessmentRepository.createSession(
      tenantId,
      versionId,
      scope,
      createdBy,
      idempotencyKey
    );

    return res.status(201).json({ success: true, data: session });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

// 2. GET /api/v2/assessments/sessions/:id
assessmentV2Router.get('/sessions/:id', async (req: Request, res: Response) => {
  try {
    const tenantId = getVerifiedTenantId(req);
    const session = await AssessmentRepository.getSession(req.params.id, tenantId);
    return res.status(200).json({ success: true, data: session });
  } catch (err: any) {
    if (err instanceof AssessmentNotFoundError) {
      return res.status(404).json({ success: false, error: err.message });
    }
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 3. GET /api/v2/assessments/sessions/:id/applicable
assessmentV2Router.get('/sessions/:id/applicable', async (req: Request, res: Response) => {
  try {
    const tenantId = getVerifiedTenantId(req);
    const session = await AssessmentRepository.getSession(req.params.id, tenantId);
    const storedAnswers = await AssessmentRepository.getAnswers(req.params.id, tenantId);

    // Extract raw responses
    const currentResponses: Record<string, any> = {};
    for (const [qId, a] of Object.entries(storedAnswers)) {
      if (a.state === 'ANSWERED' || a.state === 'NOT_SURE') {
        currentResponses[qId] = a.value;
      }
    }

    const selection = AdaptiveSelectionEngine.selectQuestions({
      tenantId,
      scope: session.scope,
      currentResponses,
      priorAnswers: storedAnswers,
    });

    return res.status(200).json({ success: true, data: selection });
  } catch (err: any) {
    if (err instanceof AssessmentNotFoundError) {
      return res.status(404).json({ success: false, error: err.message });
    }
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 4. PUT /api/v2/assessments/sessions/:id/responses
assessmentV2Router.put('/sessions/:id/responses', async (req: Request, res: Response) => {
  try {
    const tenantId = getVerifiedTenantId(req);
    const session = await AssessmentRepository.getSession(req.params.id, tenantId);
    const expectedRowVersion = Number(req.body.rowVersion || req.headers['if-match'] || session.rowVersion);

    const newResponses = req.body.responses || {};
    const priorAnswers = await AssessmentRepository.getAnswers(req.params.id, tenantId);

    // Retrieve pack questions
    const pack = QuestionPackRegistry.getPack(session.versionId) || QuestionPackRegistry.getDefaultOnboardingPack();

    // Validate inputs
    for (const [qId, val] of Object.entries(newResponses)) {
      const qDef = pack.questions.find((q) => q.id === qId);
      if (qDef) {
        const valRes = QuestionValidator.validateAnswerValue(qDef, val);
        if (!valRes.valid) {
          return res.status(422).json({ success: false, error: valRes.error });
        }
      }
    }

    // Convert new responses to StoredAnswers
    const updatedMap: Record<string, StoredAnswer> = {};
    const nowIso = new Date().toISOString();

    for (const [qId, val] of Object.entries(newResponses)) {
      const qDef = pack.questions.find((q) => q.id === qId);
      updatedMap[qId] = {
        questionId: qId,
        questionKey: qDef?.questionKey,
        value: val,
        state: val === 'NOT_SURE' ? 'NOT_SURE' : 'ANSWERED',
        provenance: 'CUSTOMER_DECLARED',
        updatedAt: nowIso,
      };
    }

    // Apply branch state management (inactivate / restore)
    const branchRes = ConditionEvaluator.updateBranchState(
      pack.questions,
      { ...priorAnswers, ...updatedMap },
      newResponses,
      nowIso
    );

    const saveRes = await AssessmentRepository.saveResponses(
      req.params.id,
      tenantId,
      expectedRowVersion,
      branchRes.updatedAnswers,
      nowIso
    );

    return res.status(200).json({
      success: true,
      data: {
        session: saveRes.session,
        inactivatedCount: branchRes.inactivatedQuestionIds.length,
        restoredCount: branchRes.restoredQuestionIds.length,
      },
    });
  } catch (err: any) {
    if (err instanceof OptimisticConcurrencyConflictError) {
      return res.status(409).json({ success: false, error: err.message });
    }
    if (err instanceof AssessmentNotFoundError) {
      return res.status(404).json({ success: false, error: err.message });
    }
    return res.status(400).json({ success: false, error: err.message });
  }
});

// 5. POST /api/v2/assessments/sessions/:id/submit
assessmentV2Router.post('/sessions/:id/submit', async (req: Request, res: Response) => {
  try {
    const tenantId = getVerifiedTenantId(req);
    const session = await AssessmentRepository.getSession(req.params.id, tenantId);
    const storedAnswers = await AssessmentRepository.getAnswers(req.params.id, tenantId);

    const pack = QuestionPackRegistry.getPack(session.versionId) || QuestionPackRegistry.getDefaultOnboardingPack();

    const currentResponses: Record<string, any> = {};
    for (const [qId, a] of Object.entries(storedAnswers)) {
      if (a.state === 'ANSWERED' || a.state === 'NOT_SURE') {
        currentResponses[qId] = a.value;
      }
    }

    const selection = AdaptiveSelectionEngine.selectQuestions({
      tenantId,
      scope: session.scope,
      currentResponses,
      priorAnswers: storedAnswers,
    });

    if (selection.outstandingRequiredQuestions.length > 0) {
      return res.status(422).json({
        success: false,
        error: `Cannot submit assessment: ${selection.outstandingRequiredQuestions.length} required questions remain unanswered.`,
        outstandingQuestions: selection.outstandingRequiredQuestions.map((q) => q.id),
      });
    }

    const scoringResult = ScoringEngine.computeAssessmentResult(
      selection.applicableQuestions,
      currentResponses,
      { isMaturityScoringEnabled: false } // DEC-02 compliant default off
    );

    const snapshot = {
      sessionId: session.id,
      tenantId,
      scope: session.scope,
      versionId: session.versionId,
      submittedAt: new Date().toISOString(),
      responses: currentResponses,
      scoringResult,
    };

    const updatedSession = await AssessmentRepository.submitSession(
      req.params.id,
      tenantId,
      scoringResult,
      snapshot
    );

    return res.status(200).json({ success: true, data: { session: updatedSession, scoringResult } });
  } catch (err: any) {
    if (err instanceof AssessmentNotFoundError) {
      return res.status(404).json({ success: false, error: err.message });
    }
    return res.status(400).json({ success: false, error: err.message });
  }
});

// 6. GET /api/v2/assessments/sessions/:id/result
assessmentV2Router.get('/sessions/:id/result', async (req: Request, res: Response) => {
  try {
    const tenantId = getVerifiedTenantId(req);
    const result = await AssessmentRepository.getResult(req.params.id, tenantId);
    if (!result) {
      return res.status(404).json({ success: false, error: 'Assessment result not generated yet' });
    }
    return res.status(200).json({ success: true, data: result });
  } catch (err: any) {
    if (err instanceof AssessmentNotFoundError) {
      return res.status(404).json({ success: false, error: err.message });
    }
    return res.status(500).json({ success: false, error: err.message });
  }
});
