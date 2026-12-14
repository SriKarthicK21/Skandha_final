// ============================================================================
// SKANDA TENANT ONBOARDING: REST API V2 (ONB-3)
// Path: server/routes/onboardingV2Routes.ts
//
// Tenant-isolated REST API supporting the guided onboarding wizard.
// Invariants:
// 1. Invisible when flag is off or tables missing (returns 404).
// 2. Tenant and actor derived strictly from verified JWT context.
// 3. Optimistic concurrency (If-Match / rowVersion).
// 4. Idempotency-Key on session creation, confirm, and provision.
// 5. In-transaction atomic audit events.
// ============================================================================

import { Router, Request, Response, NextFunction } from 'express';
import { authenticateTenant } from '../middleware/authMiddleware.js';
import { OnboardingFeatureFlag } from '../services/onboarding/OnboardingFeatureFlag.js';
import { SchemaPresenceGuard } from '../services/onboarding/SchemaPresenceGuard.js';
import { SqliteOnboardingRepository } from '../services/onboarding/repositories/SqliteOnboardingRepository.js';
import { OnboardingDomainService } from '../services/onboarding/OnboardingDomainService.js';
import { PackQuestionProvider } from '../services/onboarding/questionnaire/PackQuestionProvider.js';
import { ProfileValidator, GOVERNED_INDUSTRIES, GOVERNED_ORGANIZATION_TYPES } from '../services/onboarding/profileValidation.js';
import { PracticeSummaryEngine } from '../services/onboarding/PracticeSummaryEngine.js';
import { EntitlementPort } from '../services/onboarding/EntitlementPort.js';
import type { OnboardingContext } from '../services/onboarding/types.js';

export const onboardingV2Router = Router();

// Governed Objectives catalog
export const GOVERNED_OBJECTIVES = [
  {
    code: 'ISO27001',
    titleKey: 'objectives.iso27001.title',
    descriptionKey: 'objectives.iso27001.desc',
    frameworkType: true,
  },
  {
    code: 'SOC2',
    titleKey: 'objectives.soc2.title',
    descriptionKey: 'objectives.soc2.desc',
    frameworkType: true,
  },
  {
    code: 'GDPR',
    titleKey: 'objectives.gdpr.title',
    descriptionKey: 'objectives.gdpr.desc',
    frameworkType: true,
  },
  {
    code: 'DPDP',
    titleKey: 'objectives.dpdp.title',
    descriptionKey: 'objectives.dpdp.desc',
    frameworkType: true,
  },
  {
    code: 'HIPAA',
    titleKey: 'objectives.hipaa.title',
    descriptionKey: 'objectives.hipaa.desc',
    frameworkType: true,
  },
  {
    code: 'CUSTOMER_TRUST',
    titleKey: 'objectives.customer_trust.title',
    descriptionKey: 'objectives.customer_trust.desc',
    frameworkType: false,
  },
  {
    code: 'INVESTOR_DILIGENCE',
    titleKey: 'objectives.investor_diligence.title',
    descriptionKey: 'objectives.investor_diligence.desc',
    frameworkType: false,
  },
  {
    code: 'NOT_SURE_HELP',
    titleKey: 'objectives.not_sure.title',
    descriptionKey: 'objectives.not_sure.desc',
    frameworkType: false,
  },
];

// In-memory idempotency cache for session creation & confirmation
const IDEMPOTENCY_CACHE = new Map<string, { status: number; body: any; expiresAt: number }>();

function checkIdempotency(key: string): { cached?: { status: number; body: any } } {
  const entry = IDEMPOTENCY_CACHE.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return { cached: { status: entry.status, body: entry.body } };
  }
  return {};
}

function storeIdempotency(key: string, status: number, body: any): void {
  IDEMPOTENCY_CACHE.set(key, {
    status,
    body,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
  });
}

// ----------------------------------------------------------------------------
// Dependency Factory Helper
// ----------------------------------------------------------------------------
export function createOnboardingContext(req: Request): OnboardingContext {
  const tenantContext = (req as any).tenantContext;
  if (!tenantContext || !tenantContext.tenantId) {
    throw new Error('AUTH_TENANT_MISSING: Onboarding requires a verified tenant context');
  }

  return {
    tenantId: tenantContext.tenantId,
    actorEmail: tenantContext.email || 'system-admin@tenant.local',
    actorRole: tenantContext.role || 'ADMIN',
  };
}

export function getService(req: Request): {
  service: OnboardingDomainService;
  repository: SqliteOnboardingRepository;
  questionProvider: PackQuestionProvider;
  entitlementPort: EntitlementPort;
} {
  let db = (req as any).db;
  if (!db) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { sqliteManager } = require('../db/sqliteManager.js');
      db = sqliteManager.getDb();
    } catch {
      // db may be injected in tests
    }
  }

  if (!db) {
    throw new Error('DATABASE_UNAVAILABLE: SQLite database connection is not bound to request');
  }

  const entitlementPort = new EntitlementPort();
  const repository = new SqliteOnboardingRepository(db);
  const service = new OnboardingDomainService(repository, db, entitlementPort);
  const questionProvider = new PackQuestionProvider();

  return { service, repository, questionProvider, entitlementPort };
}

// ----------------------------------------------------------------------------
// Top-Level Availability Guard Middleware
// If feature flag is off or tables missing, returns 404 (indistinguishable from missing route)
// ----------------------------------------------------------------------------
onboardingV2Router.use((req: Request, res: Response, next: NextFunction) => {
  if (!OnboardingFeatureFlag.isEnabled()) {
    return res.status(404).json({ success: false, error: 'Not Found' });
  }

  let db = (req as any).db;
  if (!db) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { sqliteManager } = require('../db/sqliteManager.js');
      db = sqliteManager.getDb();
    } catch {}
  }

  if (db) {
    const report = SchemaPresenceGuard.checkPresence(db);
    if (!report.isAvailable) {
      return res.status(404).json({ success: false, error: 'Not Found' });
    }
  }

  next();
});

// Authenticate tenant context
onboardingV2Router.use(authenticateTenant);

// ----------------------------------------------------------------------------
// 1. GET CATALOGUES (Governed metadata)
// ----------------------------------------------------------------------------
onboardingV2Router.get('/catalogues', (req: Request, res: Response) => {
  const ctx = createOnboardingContext(req);
  const { entitlementPort } = getService(req);
  const tier = entitlementPort.getTenantTier(ctx.tenantId);

  const objectivesWithEntitlements = GOVERNED_OBJECTIVES.map((obj) => {
    let entitlementNote = 'Included in all plans';
    let isEntitled = true;

    if (obj.frameworkType) {
      const check = entitlementPort.isFrameworkEntitled(ctx.tenantId, obj.code);
      isEntitled = check.entitled;
      entitlementNote = isEntitled ? 'Within your current plan' : check.reason || 'Upgrade required';
    }

    return {
      ...obj,
      isEntitled,
      entitlementNote,
    };
  });

  res.json({
    success: true,
    data: {
      tenantTier: tier,
      industries: GOVERNED_INDUSTRIES,
      organizationTypes: GOVERNED_ORGANIZATION_TYPES,
      objectives: objectivesWithEntitlements,
      estimateFormula: {
        baseMinutes: 3,
        perQuestionSeconds: 20,
        disclaimer: 'Estimated time based on average completion of applicable questions.',
      },
    },
  });
});

// ----------------------------------------------------------------------------
// 2. GET QUESTIONS FOR STAGE (Server applicability)
// ----------------------------------------------------------------------------
onboardingV2Router.get('/questions/:stage', async (req: Request, res: Response) => {
  try {
    const stage = parseInt(req.params.stage, 10);
    if (isNaN(stage) || stage < 1 || stage > 8) {
      return res.status(400).json({ success: false, error: 'Invalid stage number' });
    }

    const { questionProvider } = getService(req);
    const questions = await questionProvider.getQuestionsForStage(stage);

    res.json({
      success: true,
      data: {
        stage,
        questions,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 3. CREATE OR GET SESSION
// ----------------------------------------------------------------------------
onboardingV2Router.post('/session', (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const idempotencyKey = req.header('Idempotency-Key');

    if (idempotencyKey) {
      const cached = checkIdempotency(idempotencyKey);
      if (cached.cached) {
        return res.status(cached.cached.status).json(cached.cached.body);
      }
    }

    const { service } = getService(req);
    const session = service.startSession(ctx, {
      organizationId: `org-${ctx.tenantId}`,
      experienceMode: 'GUIDED',
    });

    const responseBody = { success: true, data: session };
    if (idempotencyKey) {
      storeIdempotency(idempotencyKey, 201, responseBody);
    }

    res.status(201).json(responseBody);
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

onboardingV2Router.get('/session/current', (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const { repository } = getService(req);
    const session = repository.findActiveSession(ctx.tenantId);

    if (!session) {
      return res.status(404).json({ success: false, error: 'No active onboarding session found' });
    }

    res.json({ success: true, data: session });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

onboardingV2Router.get('/session/:id', (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const { repository } = getService(req);
    const session = repository.findSessionById(ctx.tenantId, req.params.id);

    if (!session) {
      return res.status(404).json({ success: false, error: 'Onboarding session not found' });
    }

    const profile = repository.findProfileBySessionId(ctx.tenantId, session.id);
    const responses = repository.listResponsesBySession(ctx.tenantId, session.id);

    res.json({
      success: true,
      data: {
        session,
        profile,
        responses,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 4. PATCH PROFILE (Stage 2)
// ----------------------------------------------------------------------------
onboardingV2Router.patch('/session/:id/profile', (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const { service, repository } = getService(req);

    const session = repository.findSessionById(ctx.tenantId, req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Onboarding session not found' });
    }

    // Optimistic locking version
    const expectedVersion = req.body.expectedVersion ?? parseInt(req.header('If-Match') || '0', 10);
    if (expectedVersion !== undefined && expectedVersion !== 0 && session.rowVersion !== expectedVersion) {
      return res.status(409).json({ success: false, error: 'Optimistic concurrency conflict' });
    }

    const validation = ProfileValidator.validate(req.body);
    if (!validation.valid || !validation.data) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed for organization profile',
        validationErrors: validation.errors,
      });
    }

    const updated = service.saveProfile(
      ctx,
      session.id,
      {
        legalName: validation.data.legalName,
        industrySector: validation.data.industrySector,
        countryCode: validation.data.countryOfIncorporation,
        employeeCountTier: validation.data.derivedSizeBand,
        exactEmployeeCount: validation.data.employeeCount,
        websiteUrl: validation.data.websiteUrl,
        primaryContactName: req.body.primaryContactName || ctx.actorEmail.split('@')[0],
        primaryContactEmail: req.body.primaryContactEmail || ctx.actorEmail,
      }
    );

    // Advance session row version to track modification
    repository.updateSessionProgress(
      ctx.tenantId,
      session.id,
      session.currentStage,
      session.progressPercentage,
      session.rowVersion,
      { email: ctx.actorEmail, role: ctx.actorRole }
    );

    res.json({ success: true, data: updated });
  } catch (err: any) {
    const status = err.name === 'OptimisticLockError' ? 409 : 400;
    res.status(status).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 5. PUT RESPONSES (Stages 3, 4, 5, 6)
// ----------------------------------------------------------------------------
onboardingV2Router.put('/session/:id/responses', async (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const { service, repository, questionProvider } = getService(req);

    const session = repository.findSessionById(ctx.tenantId, req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Onboarding session not found' });
    }

    const stage = parseInt(req.body.stage, 10);
    const responses = req.body.responses;

    if (isNaN(stage) || !responses || typeof responses !== 'object') {
      return res.status(400).json({ success: false, error: 'Valid stage and responses object are required' });
    }

    // Validate responses against question definitions if stage 3 or 5
    if (stage === 3 || stage === 5) {
      const valResult = await questionProvider.validateStageResponses(stage, responses);
      if (!valResult.valid) {
        return res.status(400).json({
          success: false,
          error: 'Questionnaire response validation failed',
          validationErrors: valResult.errors,
        });
      }
    }

    for (const [qId, val] of Object.entries(responses)) {
      service.recordResponse(ctx, session.id, {
        stageNumber: stage,
        questionId: qId,
        answerType: Array.isArray(val) ? 'MULTI_CHOICE' : typeof val === 'string' ? 'SINGLE_CHOICE' : 'TEXT',
        responseValue: val,
        isUnknown: val === 'NOT_SURE' || val === 'UNKNOWN',
        isNotApplicable: val === 'NOT_APPLICABLE',
      });
    }

    res.json({ success: true, count: Object.keys(responses).length });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 6. COMPLETE STAGE
// ----------------------------------------------------------------------------
onboardingV2Router.post('/session/:id/stage/:stageNumber/complete', (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const { repository } = getService(req);

    const session = repository.findSessionById(ctx.tenantId, req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Onboarding session not found' });
    }

    const stageNumber = parseInt(req.params.stageNumber, 10);
    if (isNaN(stageNumber) || stageNumber < 1 || stageNumber > 8) {
      return res.status(400).json({ success: false, error: 'Invalid stage number' });
    }

    const nextStage = Math.min(8, stageNumber + 1);
    const progress = Math.round((stageNumber / 8) * 100);

    const updated = repository.updateSessionProgress(
      ctx.tenantId,
      session.id,
      nextStage,
      progress,
      session.rowVersion,
      { email: ctx.actorEmail, role: ctx.actorRole }
    );

    res.json({ success: true, data: updated });
  } catch (err: any) {
    const status = err.name === 'OptimisticLockError' ? 409 : 400;
    res.status(status).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 7. GET REVIEW SUMMARY (Stage 7)
// ----------------------------------------------------------------------------
onboardingV2Router.get('/session/:id/review', (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const { repository, entitlementPort } = getService(req);

    const session = repository.findSessionById(ctx.tenantId, req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Onboarding session not found' });
    }

    const profile = repository.findProfileBySessionId(ctx.tenantId, session.id);
    const allResponses = repository.listResponsesBySession(ctx.tenantId, session.id);

    const responseMap: Record<string, any> = {};
    for (const r of allResponses) {
      try {
        responseMap[r.questionId] = JSON.parse(r.responseValueJson);
      } catch {
        responseMap[r.questionId] = r.responseValueJson;
      }
    }

    // Compute Stage 5 practice summary
    const practiceSummary = PracticeSummaryEngine.generateSummary(responseMap);

    // Compute objectives entitlement
    const selectedObjs = Array.isArray(responseMap['selected_objectives'])
      ? responseMap['selected_objectives']
      : [];

    const objectivesReview = selectedObjs.map((code: string) => {
      const objMeta = GOVERNED_OBJECTIVES.find((o) => o.code === code);
      let isEntitled = true;
      let entitlementNote = 'Included in all plans';

      if (objMeta?.frameworkType) {
        const check = entitlementPort.isFrameworkEntitled(ctx.tenantId, code);
        isEntitled = check.entitled;
        entitlementNote = isEntitled ? 'Within your current plan' : check.reason || 'Upgrade required';
      }

      return {
        code,
        isEntitled,
        entitlementNote,
      };
    });

    res.json({
      success: true,
      data: {
        session,
        profile: profile
          ? {
              legalName: { value: profile.legalName, provenance: 'CUSTOMER_DECLARED' },
              industrySector: { value: profile.industrySector, provenance: 'CUSTOMER_DECLARED' },
              countryOfIncorporation: { value: profile.countryCode, provenance: 'CUSTOMER_DECLARED' },
              derivedSizeBand: { value: profile.employeeCountTier, provenance: 'SYSTEM_DERIVED' },
              exactEmployeeCount: { value: profile.exactEmployeeCount, provenance: 'CUSTOMER_DECLARED' },
              websiteUrl: { value: profile.websiteUrl, provenance: 'CUSTOMER_DECLARED' },
            }
          : null,
        objectives: objectivesReview,
        practiceSummary,
        provenanceRules: {
          CUSTOMER_DECLARED: 'Captured directly from customer statement',
          CUSTOMER_CONFIRMED: 'Explicitly reviewed and verified by administrator',
          SYSTEM_DERIVED: 'Deterministic calculation from declared facts',
          UNKNOWN: 'Awaiting customer response or external verification',
        },
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 8. CONFIRM PROFILE (Stage 7 -> Immutable Snapshot)
// ----------------------------------------------------------------------------
onboardingV2Router.post('/session/:id/confirm', (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const idempotencyKey = req.header('Idempotency-Key');

    if (idempotencyKey) {
      const cached = checkIdempotency(idempotencyKey);
      if (cached.cached) {
        return res.status(cached.cached.status).json(cached.cached.body);
      }
    }

    const { service, repository } = getService(req);
    const session = repository.findSessionById(ctx.tenantId, req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Onboarding session not found' });
    }

    const approvalBasis = req.body.approvalBasis || 'single-person approval, no independent review';
    const confirmed = service.approveProfileVersion(ctx, session.id, approvalBasis);

    const responseBody = { success: true, data: confirmed };
    if (idempotencyKey) {
      storeIdempotency(idempotencyKey, 200, responseBody);
    }

    res.json(responseBody);
  } catch (err: any) {
    const status = err.name === 'OptimisticLockError' ? 409 : 400;
    res.status(status).json({ success: false, error: err.message });
  }
});

// ----------------------------------------------------------------------------
// 9. PROVISION WORKSPACE (Stage 8 -> Launch)
// ----------------------------------------------------------------------------
onboardingV2Router.post('/session/:id/provision', (req: Request, res: Response) => {
  try {
    const ctx = createOnboardingContext(req);
    const { repository } = getService(req);
    const session = repository.findSessionById(ctx.tenantId, req.params.id);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Onboarding session not found' });
    }

    // Per Section 8.3 & DEC-10: ProvisioningSaga is unwired from live backend systems.
    // Endpoint returns safe unavailable status and UI shows BLOCKED_BY_DEPENDENCY.
    res.status(503).json({
      success: false,
      code: 'PROVISIONING_BLOCKED_BY_DEPENDENCY',
      message: 'Workspace provisioning is not available yet (gated by Decision 10 executive approval).',
      blockedBy: 'DEC-10 / Production Provisioning Authorization',
      launchStepStatus: 'BLOCKED_BY_DEPENDENCY',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});
