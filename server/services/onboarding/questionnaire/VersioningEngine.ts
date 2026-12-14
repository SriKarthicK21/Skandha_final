// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTIONNAIRE VERSIONING & PUBLICATION ENGINE (ONB-5)
// Path: server/services/onboarding/questionnaire/VersioningEngine.ts
//
// Implements canonical content hashing (SHA-256), immutability guards,
// in-flight session pinning, segregation of duties, and explicit answer
// carry-forward across versions with per-question outcome tracking.
// ============================================================================

import crypto from 'node:crypto';
import type {
  QuestionPack,
  QuestionDefinition,
  StoredAnswer,
} from './types.js';
import {
  QuestionnaireVersionStateMachine,
  type QuestionnaireVersionState,
  VersionStateTransitionError,
} from './domain/QuestionnaireVersionStateMachine.js';
import { QuestionValidator } from './QuestionValidator.js';
import { ConditionEvaluator } from './ConditionEvaluator.js';

export class VersionImmutabilityError extends Error {
  constructor(message: string) {
    super(`[VersionImmutabilityError] ${message}`);
    this.name = 'VersionImmutabilityError';
  }
}

export type CarryForwardOutcome =
  | 'CARRIED'
  | 'CARRIED_NEEDS_CONFIRMATION'
  | 'DROPPED_WITH_REASON';

export interface QuestionCarryForwardResult {
  sourceQuestionId: string;
  targetQuestionId?: string;
  canonicalKey: string;
  outcome: CarryForwardOutcome;
  reason?: string;
  carriedAnswer?: StoredAnswer;
}

export interface CarryForwardSummary {
  sourceVersion: string;
  targetVersion: string;
  carriedCount: number;
  needsConfirmationCount: number;
  droppedCount: number;
  results: QuestionCarryForwardResult[];
}

export interface PublicationRecord {
  packId: string;
  version: string;
  contentHash: string;
  publishedAt: string;
  publishedBy: string;
  approvedBy: string;
  authorId: string;
  singlePersonApprovalFallback?: boolean;
}

export class VersioningEngine {
  /**
   * Computes a deterministic, canonical SHA-256 hash of a question pack definition.
   * Sorts object keys recursively to guarantee byte-level reproducibility.
   */
  public static computeContentHash(pack: QuestionPack): string {
    const canonicalPayload = {
      packId: pack.packId,
      version: pack.version,
      stages: pack.stages,
      industry: pack.industry,
      framework: pack.framework,
      questions: pack.questions.map((q) => ({
        id: q.id,
        questionKey: q.questionKey,
        stage: q.stage,
        section: q.section,
        textKey: q.textKey,
        plainLanguageWording: q.plainLanguageWording,
        professionalWording: q.professionalWording,
        answerType: q.answerType,
        required: q.required,
        options: q.options
          ? q.options.map((o) => ({
              value: o.value,
              labelKey: o.labelKey,
              maturityLevel: o.maturityLevel,
            }))
          : undefined,
        condition: q.condition,
        scoring: q.scoring,
        namedValidator: q.namedValidator,
      })),
    };

    const serialized = this.canonicalJsonStringify(canonicalPayload);
    return crypto.createHash('sha256').update(serialized).digest('hex');
  }

  private static canonicalJsonStringify(obj: any): string {
    if (obj === null || typeof obj !== 'object') {
      return JSON.stringify(obj);
    }
    if (Array.isArray(obj)) {
      return '[' + obj.map((item) => this.canonicalJsonStringify(item)).join(',') + ']';
    }
    const keys = Object.keys(obj).sort();
    return (
      '{' +
      keys
        .map((k) => JSON.stringify(k) + ':' + this.canonicalJsonStringify(obj[k]))
        .join(',') +
      '}'
    );
  }

  /**
   * Enforces immutability guard: throws VersionImmutabilityError if pack version is published or archived.
   */
  public static assertMutable(state: QuestionnaireVersionState): void {
    if (QuestionnaireVersionStateMachine.isImmutable(state)) {
      throw new VersionImmutabilityError(
        `Version is in immutable state '${state}'. Mutating published definitions is strictly forbidden.`
      );
    }
  }

  /**
   * Executes publication workflow with segregation of duties and content hashing.
   */
  public static publishVersion(
    pack: QuestionPack,
    currentState: QuestionnaireVersionState,
    actorId: string,
    authorId: string,
    approvedBy: string,
    singlePersonApprovalFallback: boolean = false
  ): {
    publishedPack: QuestionPack;
    publicationRecord: PublicationRecord;
  } {
    // 1. Validate pack structure & security
    const validation = QuestionValidator.validatePackDefinition(pack);
    if (!validation.valid) {
      throw new Error(`Cannot publish: Schema validation failed: ${JSON.stringify(validation.errors)}`);
    }

    // 2. Validate condition graph (no cycles, no forward refs)
    ConditionEvaluator.validateGraph(pack.questions);

    // 3. Compute canonical SHA-256 content hash
    const contentHash = this.computeContentHash(pack);

    // 4. Execute state machine transition to PUBLISHED
    QuestionnaireVersionStateMachine.transition(currentState, 'PUBLISH', {
      actorId,
      authorId,
      contentHash,
      singlePersonApprovalFallback,
    });

    const nowIso = new Date().toISOString();
    const publishedPack: QuestionPack = {
      ...pack,
      status: 'PUBLISHED',
      contentHash,
      publishedAt: nowIso,
      publishedBy: actorId,
      approvedBy,
    };

    const publicationRecord: PublicationRecord = {
      packId: pack.packId,
      version: pack.version,
      contentHash,
      publishedAt: nowIso,
      publishedBy: actorId,
      approvedBy,
      authorId,
      singlePersonApprovalFallback,
    };

    return {
      publishedPack,
      publicationRecord,
    };
  }

  /**
   * Explicit answer carry-forward across versions:
   * Maps responses from a source version to a target version using canonical questionKeys.
   */
  public static carryForwardResponses(
    sourceQuestions: QuestionDefinition[],
    targetQuestions: QuestionDefinition[],
    sourceAnswers: Record<string, StoredAnswer>,
    sourceVersion: string,
    targetVersion: string,
    nowIso: string = new Date().toISOString()
  ): CarryForwardSummary {
    const results: QuestionCarryForwardResult[] = [];
    let carriedCount = 0;
    let needsConfirmationCount = 0;
    let droppedCount = 0;

    // Build lookup for target questions by canonical key and by id
    const targetByKey = new Map<string, QuestionDefinition>();
    const targetById = new Map<string, QuestionDefinition>();

    for (const q of targetQuestions) {
      targetById.set(q.id, q);
      if (q.questionKey) {
        targetByKey.set(q.questionKey, q);
      }
    }

    for (const sourceQ of sourceQuestions) {
      const answer = sourceAnswers[sourceQ.id];
      if (!answer) continue;

      const canonicalKey = sourceQ.questionKey || sourceQ.id;
      // Locate corresponding target question
      const targetQ = sourceQ.questionKey
        ? targetByKey.get(sourceQ.questionKey)
        : targetById.get(sourceQ.id);

      if (!targetQ) {
        // Question was dropped in newer version
        droppedCount++;
        results.push({
          sourceQuestionId: sourceQ.id,
          canonicalKey,
          outcome: 'DROPPED_WITH_REASON',
          reason: `Question '${sourceQ.id}' (canonicalKey: '${canonicalKey}') was removed in version ${targetVersion}`,
        });
        continue;
      }

      // Check type compatibility
      if (sourceQ.answerType !== targetQ.answerType) {
        droppedCount++;
        results.push({
          sourceQuestionId: sourceQ.id,
          targetQuestionId: targetQ.id,
          canonicalKey,
          outcome: 'DROPPED_WITH_REASON',
          reason: `AnswerType mismatch between v${sourceVersion} (${sourceQ.answerType}) and v${targetVersion} (${targetQ.answerType})`,
        });
        continue;
      }

      // Validate answer against target question rules
      const valCheck = QuestionValidator.validateAnswerValue(targetQ, answer.value);
      if (!valCheck.valid) {
        droppedCount++;
        results.push({
          sourceQuestionId: sourceQ.id,
          targetQuestionId: targetQ.id,
          canonicalKey,
          outcome: 'DROPPED_WITH_REASON',
          reason: `Prior value is no longer valid for target question: ${valCheck.error}`,
        });
        continue;
      }

      // Check if options evolved (requires confirmation)
      const optionsChanged = this.checkOptionsEvolved(sourceQ, targetQ);
      if (optionsChanged) {
        needsConfirmationCount++;
        results.push({
          sourceQuestionId: sourceQ.id,
          targetQuestionId: targetQ.id,
          canonicalKey,
          outcome: 'CARRIED_NEEDS_CONFIRMATION',
          reason: 'Question options evolved in target version; respondent confirmation required',
          carriedAnswer: {
            ...answer,
            questionId: targetQ.id,
            questionKey: canonicalKey,
            provenance: 'REUSED_FROM_PRIOR_ANSWER',
            provenanceSource: `v${sourceVersion}:${sourceQ.id}`,
            updatedAt: nowIso,
          },
        });
      } else {
        carriedCount++;
        results.push({
          sourceQuestionId: sourceQ.id,
          targetQuestionId: targetQ.id,
          canonicalKey,
          outcome: 'CARRIED',
          carriedAnswer: {
            ...answer,
            questionId: targetQ.id,
            questionKey: canonicalKey,
            provenance: answer.provenance,
            updatedAt: nowIso,
          },
        });
      }
    }

    return {
      sourceVersion,
      targetVersion,
      carriedCount,
      needsConfirmationCount,
      droppedCount,
      results,
    };
  }

  private static checkOptionsEvolved(
    sourceQ: QuestionDefinition,
    targetQ: QuestionDefinition
  ): boolean {
    if (!sourceQ.options && !targetQ.options) return false;
    if (!sourceQ.options || !targetQ.options) return true;
    if (sourceQ.options.length !== targetQ.options.length) return true;

    const sourceVals = new Set(sourceQ.options.map((o) => o.value));
    for (const opt of targetQ.options) {
      if (!sourceVals.has(opt.value)) return true;
    }
    return false;
  }
}
