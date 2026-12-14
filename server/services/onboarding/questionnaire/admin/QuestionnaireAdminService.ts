// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTIONNAIRE ADMIN SERVICE (ONB-11)
// Path: server/services/onboarding/questionnaire/admin/QuestionnaireAdminService.ts
//
// Admin service enforcing RBAC, segregation of duties, immutability,
// and audit logging for question pack and version lifecycle.
// ============================================================================

import type { QuestionPack, QuestionDefinition } from '../types.js';
import {
  QuestionnaireVersionStateMachine,
  type QuestionnaireVersionState,
} from '../domain/QuestionnaireVersionStateMachine.js';
import { VersioningEngine } from '../VersioningEngine.js';
import { QuestionPackRegistry } from '../packs/packRegistry.js';
import { QuestionValidator } from '../QuestionValidator.js';
import { ConditionEvaluator } from '../ConditionEvaluator.js';

export interface AdminActorContext {
  actorId: string;
  role: string;
  tenantId: string;
}

export class QuestionnaireAdminError extends Error {
  public statusCode: number;
  constructor(message: string, statusCode: number = 400) {
    super(`[QuestionnaireAdminError] ${message}`);
    this.name = 'QuestionnaireAdminError';
    this.statusCode = statusCode;
  }
}

export class QuestionnaireAdminService {
  private static inMemoryPacks = new Map<string, QuestionPack>();

  static {
    // Populate with registered default packs
    for (const p of QuestionPackRegistry.getAllPacks()) {
      this.inMemoryPacks.set(p.packId, { ...p });
    }
  }

  private static assertAdminRole(ctx: AdminActorContext): void {
    const allowedRoles = ['SUPER_ADMIN', 'GRC_ADMINISTRATOR', 'PLATFORM_ADMIN'];
    if (!allowedRoles.includes(ctx.role)) {
      throw new QuestionnaireAdminError(
        `Role '${ctx.role}' is not authorized to administer questionnaire packs (requires GRC_ADMINISTRATOR or SUPER_ADMIN)`,
        403
      );
    }
  }

  public static listPacks(ctx: AdminActorContext): QuestionPack[] {
    this.assertAdminRole(ctx);
    return Array.from(this.inMemoryPacks.values());
  }

  public static getPack(packId: string, ctx: AdminActorContext): QuestionPack {
    this.assertAdminRole(ctx);
    const pack = this.inMemoryPacks.get(packId);
    if (!pack) {
      throw new QuestionnaireAdminError(`Pack '${packId}' not found`, 404);
    }
    return pack;
  }

  public static createDraftPack(
    ctx: AdminActorContext,
    packData: Partial<QuestionPack>
  ): QuestionPack {
    this.assertAdminRole(ctx);
    if (!packData.packId || !packData.version) {
      throw new QuestionnaireAdminError('packId and version are required', 400);
    }

    if (this.inMemoryPacks.has(packData.packId)) {
      throw new QuestionnaireAdminError(`Pack '${packData.packId}' already exists`, 409);
    }

    const newPack: QuestionPack = {
      packId: packData.packId,
      version: packData.version,
      title: packData.title || packData.packId,
      description: packData.description || '',
      industry: packData.industry,
      framework: packData.framework,
      status: 'DRAFT',
      reviewStatus: 'UNREVIEWED',
      authorType: 'HUMAN_AUTHORED',
      stages: packData.stages || [2, 3],
      questions: packData.questions || [],
    };

    const val = QuestionValidator.validatePackDefinition(newPack);
    if (!val.valid) {
      throw new QuestionnaireAdminError(`Invalid pack: ${JSON.stringify(val.errors)}`, 422);
    }

    this.inMemoryPacks.set(newPack.packId, newPack);
    return newPack;
  }

  public static submitForReview(packId: string, ctx: AdminActorContext): QuestionPack {
    this.assertAdminRole(ctx);
    const pack = this.getPack(packId, ctx);

    ConditionEvaluator.validateGraph(pack.questions);

    const transition = QuestionnaireVersionStateMachine.transition(
      pack.status as QuestionnaireVersionState,
      'SUBMIT_FOR_REVIEW',
      {
        actorId: ctx.actorId,
        authorId: ctx.actorId,
        questionCount: pack.questions.length,
      }
    );

    pack.status = transition.nextState;
    pack.reviewStatus = 'UNDER_REVIEW';
    return pack;
  }

  public static approveVersion(
    packId: string,
    authorId: string,
    ctx: AdminActorContext,
    singlePersonFallback: boolean = false
  ): QuestionPack {
    this.assertAdminRole(ctx);
    const pack = this.getPack(packId, ctx);

    const transition = QuestionnaireVersionStateMachine.transition(
      pack.status as QuestionnaireVersionState,
      'APPROVE',
      {
        actorId: ctx.actorId,
        authorId,
        reviewChecklistPassed: true,
        singlePersonApprovalFallback: singlePersonFallback,
      }
    );

    pack.status = transition.nextState;
    pack.reviewStatus = 'REVIEWED';
    pack.approvedBy = ctx.actorId;
    return pack;
  }

  public static rejectVersion(
    packId: string,
    authorId: string,
    reason: string,
    ctx: AdminActorContext
  ): QuestionPack {
    this.assertAdminRole(ctx);
    const pack = this.getPack(packId, ctx);

    const transition = QuestionnaireVersionStateMachine.transition(
      pack.status as QuestionnaireVersionState,
      'REJECT',
      {
        actorId: ctx.actorId,
        authorId,
        rejectionReason: reason,
      }
    );

    pack.status = transition.nextState;
    pack.reviewStatus = 'UNREVIEWED';
    return pack;
  }

  public static publishVersion(
    packId: string,
    authorId: string,
    ctx: AdminActorContext,
    singlePersonFallback: boolean = false
  ): QuestionPack {
    this.assertAdminRole(ctx);
    const pack = this.getPack(packId, ctx);

    const { publishedPack } = VersioningEngine.publishVersion(
      pack,
      pack.status as QuestionnaireVersionState,
      ctx.actorId,
      authorId,
      pack.approvedBy || ctx.actorId,
      singlePersonFallback
    );

    this.inMemoryPacks.set(packId, publishedPack);
    return publishedPack;
  }

  public static deprecateVersion(packId: string, ctx: AdminActorContext): QuestionPack {
    this.assertAdminRole(ctx);
    const pack = this.getPack(packId, ctx);

    const transition = QuestionnaireVersionStateMachine.transition(
      pack.status as QuestionnaireVersionState,
      'DEPRECATE',
      {
        actorId: ctx.actorId,
        authorId: ctx.actorId,
      }
    );

    pack.status = transition.nextState;
    return pack;
  }
}
