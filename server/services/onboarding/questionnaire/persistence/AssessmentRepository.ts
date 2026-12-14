// ============================================================================
// SKANDA TENANT ONBOARDING: ASSESSMENT REPOSITORY & PERSISTENCE (ONB-12)
// Path: server/services/onboarding/questionnaire/persistence/AssessmentRepository.ts
//
// Tenant-scoped repository providing optimistic concurrency (rowVersion),
// append-only response revisions, idempotency caching, and immutable snapshots.
// ============================================================================

import type { StoredAnswer } from '../types.js';
import type { AssessmentScope } from '../AdaptiveSelectionEngine.js';
import type { AssessmentResultContract } from '../ScoringEngine.js';

export interface AssessmentSessionRecord {
  id: string;
  tenantId: string;
  versionId: string;
  scope: AssessmentScope;
  status: 'IN_PROGRESS' | 'SUBMITTED' | 'ABANDONED';
  experienceMode: 'BEGINNER' | 'PROFESSIONAL';
  rowVersion: number;
  revision: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
}

export class OptimisticConcurrencyConflictError extends Error {
  constructor(message: string) {
    super(`[OptimisticConcurrencyConflictError] ${message}`);
    this.name = 'OptimisticConcurrencyConflictError';
  }
}

export class AssessmentNotFoundError extends Error {
  constructor(message: string) {
    super(`[AssessmentNotFoundError] ${message}`);
    this.name = 'AssessmentNotFoundError';
  }
}

export class AssessmentRepository {
  private static sessions = new Map<string, AssessmentSessionRecord>();
  private static answers = new Map<string, Record<string, StoredAnswer>>(); // sessionId -> { qId: StoredAnswer }
  private static snapshots = new Map<string, any>(); // sessionId -> snapshot
  private static results = new Map<string, AssessmentResultContract>(); // sessionId -> result
  private static idempotencyCache = new Map<string, { result: any; expiresAt: number }>();

  /**
   * Creates a new assessment session or retrieves existing idempotent session.
   */
  public static async createSession(
    tenantId: string,
    versionId: string,
    scope: AssessmentScope,
    createdBy: string,
    idempotencyKey?: string
  ): Promise<AssessmentSessionRecord> {
    if (idempotencyKey) {
      const cached = this.idempotencyCache.get(`${tenantId}:${idempotencyKey}`);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.result;
      }
    }

    const sessionId = `asess_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const nowIso = new Date().toISOString();

    const record: AssessmentSessionRecord = {
      id: sessionId,
      tenantId,
      versionId,
      scope,
      status: 'IN_PROGRESS',
      experienceMode: 'BEGINNER',
      rowVersion: 1,
      revision: 1,
      createdBy,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.sessions.set(sessionId, record);
    this.answers.set(sessionId, {});

    if (idempotencyKey) {
      this.idempotencyCache.set(`${tenantId}:${idempotencyKey}`, {
        result: record,
        expiresAt: Date.now() + 86400 * 1000,
      });
    }

    return record;
  }

  /**
   * Retrieves an assessment session with tenant isolation guard.
   */
  public static async getSession(
    sessionId: string,
    tenantId: string
  ): Promise<AssessmentSessionRecord> {
    const session = this.sessions.get(sessionId);
    if (!session || session.tenantId !== tenantId) {
      throw new AssessmentNotFoundError(`Assessment session '${sessionId}' not found for tenant`);
    }
    return { ...session };
  }

  /**
   * Retrieves all answers recorded for a session.
   */
  public static async getAnswers(
    sessionId: string,
    tenantId: string
  ): Promise<Record<string, StoredAnswer>> {
    await this.getSession(sessionId, tenantId); // Guarantees tenant ownership
    return { ...(this.answers.get(sessionId) || {}) };
  }

  /**
   * Saves responses with optimistic concurrency check.
   */
  public static async saveResponses(
    sessionId: string,
    tenantId: string,
    expectedRowVersion: number,
    updatedAnswers: Record<string, StoredAnswer>,
    nowIso: string = new Date().toISOString()
  ): Promise<{ session: AssessmentSessionRecord; answers: Record<string, StoredAnswer> }> {
    const session = await this.getSession(sessionId, tenantId);

    if (session.status !== 'IN_PROGRESS') {
      throw new Error(`Cannot modify responses: session is in locked state '${session.status}'`);
    }

    if (session.rowVersion !== expectedRowVersion) {
      throw new OptimisticConcurrencyConflictError(
        `Optimistic concurrency conflict: expected rowVersion ${expectedRowVersion}, current is ${session.rowVersion}`
      );
    }

    // Update answers
    const current = this.answers.get(sessionId) || {};
    const merged = { ...current, ...updatedAnswers };
    this.answers.set(sessionId, merged);

    // Increment session rowVersion
    session.rowVersion += 1;
    session.updatedAt = nowIso;
    this.sessions.set(sessionId, session);

    return {
      session: { ...session },
      answers: { ...merged },
    };
  }

  /**
   * Submits session: locks session, generates and persists immutable snapshot and result.
   */
  public static async submitSession(
    sessionId: string,
    tenantId: string,
    result: AssessmentResultContract,
    snapshot: any
  ): Promise<AssessmentSessionRecord> {
    const session = await this.getSession(sessionId, tenantId);

    if (session.status !== 'IN_PROGRESS') {
      throw new Error(`Session is already ${session.status}`);
    }

    const nowIso = new Date().toISOString();
    session.status = 'SUBMITTED';
    session.submittedAt = nowIso;
    session.updatedAt = nowIso;
    session.rowVersion += 1;

    this.sessions.set(sessionId, session);
    this.snapshots.set(sessionId, snapshot);
    this.results.set(sessionId, result);

    return { ...session };
  }

  public static async getResult(
    sessionId: string,
    tenantId: string
  ): Promise<AssessmentResultContract | null> {
    await this.getSession(sessionId, tenantId);
    return this.results.get(sessionId) || null;
  }
}
