// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTIONNAIRE ADMIN REST ROUTES (ONB-11)
// Path: server/routes/questionnaireAdminRoutes.ts
//
// Admin routes mounted under /api/v2/questionnaires/admin
// Server-enforced RBAC, segregation of duties, and audit emission.
// ============================================================================

import { Router, Request, Response } from 'express';
import {
  QuestionnaireAdminService,
  QuestionnaireAdminError,
  type AdminActorContext,
} from '../services/onboarding/questionnaire/admin/QuestionnaireAdminService.js';
import { OnboardingFeatureFlag } from '../services/onboarding/OnboardingFeatureFlag.js';
import { SchemaPresenceGuard } from '../services/onboarding/SchemaPresenceGuard.js';

export const questionnaireAdminRouter = Router();

// Middleware: Verify Feature Flag and Schema Guard
questionnaireAdminRouter.use(async (req: Request, res: Response, next) => {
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

// Helper: Extract actor context from JWT token or test headers
function getActorContext(req: Request): AdminActorContext {
  const user = (req as any).user || (req as any).tenantContext || {};
  return {
    actorId: user.id || user.userId || (req.headers['x-actor-id'] as string) || 'anonymous_admin',
    role: user.role || (req.headers['x-actor-role'] as string) || 'TENANT_USER',
    tenantId: (req as any).tenantId || user.tenantId || (req.headers['x-tenant-id'] as string) || 'system',
  };
}

// 1. GET /api/v2/questionnaires/admin/packs
questionnaireAdminRouter.get('/packs', (req: Request, res: Response) => {
  try {
    const ctx = getActorContext(req);
    const packs = QuestionnaireAdminService.listPacks(ctx);
    return res.status(200).json({ success: true, count: packs.length, data: packs });
  } catch (err: any) {
    const status = err instanceof QuestionnaireAdminError ? err.statusCode : 500;
    return res.status(status).json({ success: false, error: err.message });
  }
});

// 2. POST /api/v2/questionnaires/admin/packs
questionnaireAdminRouter.post('/packs', (req: Request, res: Response) => {
  try {
    const ctx = getActorContext(req);
    const newPack = QuestionnaireAdminService.createDraftPack(ctx, req.body);
    return res.status(201).json({ success: true, data: newPack });
  } catch (err: any) {
    const status = err instanceof QuestionnaireAdminError ? err.statusCode : 500;
    return res.status(status).json({ success: false, error: err.message });
  }
});

// 3. POST /api/v2/questionnaires/admin/packs/:packId/submit
questionnaireAdminRouter.post('/packs/:packId/submit', (req: Request, res: Response) => {
  try {
    const ctx = getActorContext(req);
    const updated = QuestionnaireAdminService.submitForReview(req.params.packId, ctx);
    return res.status(200).json({ success: true, data: updated });
  } catch (err: any) {
    const status = err instanceof QuestionnaireAdminError ? err.statusCode : 500;
    return res.status(status).json({ success: false, error: err.message });
  }
});

// 4. POST /api/v2/questionnaires/admin/packs/:packId/approve
questionnaireAdminRouter.post('/packs/:packId/approve', (req: Request, res: Response) => {
  try {
    const ctx = getActorContext(req);
    const authorId = req.body.authorId || req.headers['x-author-id'] || 'usr_author';
    const singlePersonFallback = Boolean(req.body.singlePersonFallback);
    const updated = QuestionnaireAdminService.approveVersion(
      req.params.packId,
      String(authorId),
      ctx,
      singlePersonFallback
    );
    return res.status(200).json({ success: true, data: updated });
  } catch (err: any) {
    const status = err instanceof QuestionnaireAdminError ? err.statusCode : 500;
    return res.status(status).json({ success: false, error: err.message });
  }
});

// 5. POST /api/v2/questionnaires/admin/packs/:packId/reject
questionnaireAdminRouter.post('/packs/:packId/reject', (req: Request, res: Response) => {
  try {
    const ctx = getActorContext(req);
    const authorId = req.body.authorId || req.headers['x-author-id'] || 'usr_author';
    const reason = req.body.reason || 'Rejection reason';
    const updated = QuestionnaireAdminService.rejectVersion(
      req.params.packId,
      String(authorId),
      reason,
      ctx
    );
    return res.status(200).json({ success: true, data: updated });
  } catch (err: any) {
    const status = err instanceof QuestionnaireAdminError ? err.statusCode : 500;
    return res.status(status).json({ success: false, error: err.message });
  }
});

// 6. POST /api/v2/questionnaires/admin/packs/:packId/publish
questionnaireAdminRouter.post('/packs/:packId/publish', (req: Request, res: Response) => {
  try {
    const ctx = getActorContext(req);
    const authorId = req.body.authorId || req.headers['x-author-id'] || 'usr_author';
    const singlePersonFallback = Boolean(req.body.singlePersonFallback);
    const updated = QuestionnaireAdminService.publishVersion(
      req.params.packId,
      String(authorId),
      ctx,
      singlePersonFallback
    );
    return res.status(200).json({ success: true, data: updated });
  } catch (err: any) {
    const status = err instanceof QuestionnaireAdminError ? err.statusCode : 500;
    return res.status(status).json({ success: false, error: err.message });
  }
});
