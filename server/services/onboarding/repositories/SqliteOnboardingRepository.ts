// ============================================================================
// SKANDA TENANT ONBOARDING: SQLITE REPOSITORY (ONB-2)
// Path: server/services/onboarding/repositories/SqliteOnboardingRepository.ts
//
// Tenant-scoped persistence implementation with optimistic concurrency,
// immutable profile snapshots, and atomic transactional audit ledger emission.
// ============================================================================

import crypto from 'crypto';
import type {
  OnboardingSession,
  OnboardingSessionStatus,
  OrganizationProfile,
  ProfileVersion,
  QuestionnaireResponse,
  ProvisioningJob,
  ProvisioningJobStatus,
  ModuleActivation,
  NavPlacement,
} from '../types.js';
import type { IOnboardingRepository, RepositoryActor } from './IOnboardingRepository.js';

export class OptimisticLockError extends Error {
  public readonly code = 'OPTIMISTIC_CONCURRENCY_CONFLICT';
  constructor(message: string) {
    super(message);
    this.name = 'OptimisticLockError';
  }
}

export class CrossTenantAccessError extends Error {
  public readonly code = 'CROSS_TENANT_ACCESS_DENIED';
  constructor(message: string) {
    super(message);
    this.name = 'CrossTenantAccessError';
  }
}

const GENESIS_HASH = '0'.repeat(64);

export class SqliteOnboardingRepository implements IOnboardingRepository {
  private db: any;

  constructor(db: any) {
    if (!db || typeof db.prepare !== 'function') {
      throw new Error('[SqliteOnboardingRepository] A valid SQLite database instance is required');
    }
    this.db = db;
    this.ensureAuditTable();
  }

  private ensureAuditTable(): void {
    try {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS platform_audit_ledger (
          seq INTEGER PRIMARY KEY AUTOINCREMENT,
          id TEXT NOT NULL UNIQUE,
          tenant_id TEXT NOT NULL,
          action TEXT NOT NULL,
          timestamp TEXT NOT NULL,
          previous_hash TEXT NOT NULL,
          integrity_hash TEXT NOT NULL,
          record_json TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_platform_audit_tenant ON platform_audit_ledger(tenant_id, seq);
      `);
    } catch {
      // Table may already exist or cannot be modified; continue
    }
  }

  /**
   * Appends an audit entry inside an existing or active transaction.
   */
  private recordAuditInTx(
    tenantId: string,
    action: string,
    actor: RepositoryActor,
    entityType: string,
    entityId: string,
    payload: Record<string, unknown>
  ): void {
    const now = new Date().toISOString();
    const auditId = `audit-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    let prevHash = GENESIS_HASH;
    try {
      const head = this.db
        .prepare('SELECT integrity_hash FROM platform_audit_ledger ORDER BY seq DESC LIMIT 1')
        .get() as { integrity_hash: string } | undefined;
      if (head?.integrity_hash) {
        prevHash = head.integrity_hash;
      }
    } catch {
      // If table query fails, fallback to genesis hash
    }

    const hashPayload = `${prevHash}|${auditId}|${tenantId}|${action}|${now}|${JSON.stringify(payload)}`;
    const integrityHash = crypto.createHash('sha256').update(hashPayload).digest('hex');

    const auditRecord = {
      id: auditId,
      tenantId,
      action,
      timestamp: now,
      previousHash: prevHash,
      integrityHash,
      actorId: actor.email,
      actorRole: actor.role,
      entityType,
      entityId,
      payload,
    };

    this.db
      .prepare(
        `INSERT INTO platform_audit_ledger (id, tenant_id, action, timestamp, previous_hash, integrity_hash, record_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        auditId,
        tenantId,
        action,
        now,
        prevHash,
        integrityHash,
        JSON.stringify(auditRecord)
      );
  }

  // ==========================================================================
  // SESSION OPERATIONS
  // ==========================================================================

  public findSessionById(tenantId: string, sessionId: string): OnboardingSession | null {
    const row = this.db
      .prepare('SELECT * FROM onb_sessions WHERE id = ? AND tenant_id = ?')
      .get(sessionId, tenantId) as any;

    if (!row) return null;
    return this.mapSessionRow(row);
  }

  public findActiveSession(tenantId: string): OnboardingSession | null {
    const row = this.db
      .prepare(
        `SELECT * FROM onb_sessions 
         WHERE tenant_id = ? AND status NOT IN ('APPROVED', 'ABANDONED', 'EXPIRED')
         ORDER BY started_at DESC LIMIT 1`
      )
      .get(tenantId) as any;

    if (!row) return null;
    return this.mapSessionRow(row);
  }

  public createSession(
    session: Omit<OnboardingSession, 'rowVersion'>,
    actor: RepositoryActor
  ): OnboardingSession {
    const tx = this.db.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO onb_sessions (
            id, tenant_id, organization_id, status, experience_mode,
            current_stage, progress_percentage, row_version,
            started_at, last_saved_at, completed_at, metadata_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`
        )
        .run(
          session.id,
          session.tenantId,
          session.organizationId,
          session.status,
          session.experienceMode,
          session.currentStage,
          session.progressPercentage,
          session.startedAt,
          session.lastSavedAt,
          session.completedAt || null,
          session.metadataJson || null
        );

      this.recordAuditInTx(
        session.tenantId,
        'ONBOARDING_SESSION_CREATED',
        actor,
        'OnboardingSession',
        session.id,
        { initialStatus: session.status, mode: session.experienceMode }
      );

      return this.findSessionById(session.tenantId, session.id)!;
    });

    return tx();
  }

  public updateSessionStatus(
    tenantId: string,
    sessionId: string,
    newStatus: OnboardingSessionStatus,
    expectedVersion: number,
    actor: RepositoryActor,
    notes?: string
  ): OnboardingSession {
    const tx = this.db.transaction(() => {
      const now = new Date().toISOString();
      const completedAt = newStatus === 'APPROVED' ? now : null;

      const res = this.db
        .prepare(
          `UPDATE onb_sessions 
           SET status = ?, row_version = row_version + 1, last_saved_at = ?, completed_at = COALESCE(?, completed_at)
           WHERE id = ? AND tenant_id = ? AND row_version = ?`
        )
        .run(newStatus, now, completedAt, sessionId, tenantId, expectedVersion);

      if (res.changes === 0) {
        const existing = this.findSessionById(tenantId, sessionId);
        if (!existing) {
          throw new Error(`Session '${sessionId}' not found for tenant '${tenantId}'`);
        }
        throw new OptimisticLockError(
          `Concurrency conflict on session '${sessionId}'. Expected version ${expectedVersion}, but found version ${existing.rowVersion}`
        );
      }

      this.recordAuditInTx(
        tenantId,
        'ONBOARDING_SESSION_STATUS_CHANGED',
        actor,
        'OnboardingSession',
        sessionId,
        { previousVersion: expectedVersion, newStatus, notes }
      );

      return this.findSessionById(tenantId, sessionId)!;
    });

    return tx();
  }

  public updateSessionProgress(
    tenantId: string,
    sessionId: string,
    currentStage: number,
    progressPercentage: number,
    expectedVersion: number,
    actor: RepositoryActor
  ): OnboardingSession {
    const tx = this.db.transaction(() => {
      const now = new Date().toISOString();
      const res = this.db
        .prepare(
          `UPDATE onb_sessions 
           SET current_stage = ?, progress_percentage = ?, row_version = row_version + 1, last_saved_at = ?
           WHERE id = ? AND tenant_id = ? AND row_version = ?`
        )
        .run(currentStage, progressPercentage, now, sessionId, tenantId, expectedVersion);

      if (res.changes === 0) {
        const existing = this.findSessionById(tenantId, sessionId);
        if (!existing) {
          throw new Error(`Session '${sessionId}' not found for tenant '${tenantId}'`);
        }
        throw new OptimisticLockError(
          `Concurrency conflict on session '${sessionId}'. Expected version ${expectedVersion}, but found version ${existing.rowVersion}`
        );
      }

      this.recordAuditInTx(
        tenantId,
        'ONBOARDING_SESSION_PROGRESS_UPDATED',
        actor,
        'OnboardingSession',
        sessionId,
        { currentStage, progressPercentage }
      );

      return this.findSessionById(tenantId, sessionId)!;
    });

    return tx();
  }

  // ==========================================================================
  // PROFILE OPERATIONS
  // ==========================================================================

  public findProfileBySessionId(tenantId: string, sessionId: string): OrganizationProfile | null {
    const row = this.db
      .prepare('SELECT * FROM onb_org_profiles WHERE session_id = ? AND tenant_id = ?')
      .get(sessionId, tenantId) as any;

    if (!row) return null;
    return this.mapProfileRow(row);
  }

  public saveProfile(
    profile: Omit<OrganizationProfile, 'createdAt' | 'updatedAt'>,
    actor: RepositoryActor
  ): OrganizationProfile {
    const tx = this.db.transaction(() => {
      const now = new Date().toISOString();
      const existing = this.findProfileBySessionId(profile.tenantId, profile.sessionId);

      if (existing) {
        this.db
          .prepare(
            `UPDATE onb_org_profiles SET
              legal_name = ?, trading_name = ?, registration_number = ?, industry_sector = ?,
              country_code = ?, region_code = ?, address_line1 = ?, city = ?, postal_code = ?,
              website_url = ?, employee_count_tier = ?, exact_employee_count = ?,
              primary_contact_name = ?, primary_contact_email = ?, primary_contact_phone = ?,
              ciso_name = ?, ciso_email = ?, dpo_name = ?, dpo_email = ?, updated_at = ?
            WHERE session_id = ? AND tenant_id = ?`
          )
          .run(
            profile.legalName,
            profile.tradingName || null,
            profile.registrationNumber || null,
            profile.industrySector,
            profile.countryCode,
            profile.regionCode || null,
            profile.addressLine1 || null,
            profile.city || null,
            profile.postalCode || null,
            profile.websiteUrl || null,
            profile.employeeCountTier,
            profile.exactEmployeeCount ?? null,
            profile.primaryContactName,
            profile.primaryContactEmail,
            profile.primaryContactPhone || null,
            profile.cisoName || null,
            profile.cisoEmail || null,
            profile.dpoName || null,
            profile.dpoEmail || null,
            now,
            profile.sessionId,
            profile.tenantId
          );
      } else {
        this.db
          .prepare(
            `INSERT INTO onb_org_profiles (
              id, session_id, tenant_id, legal_name, trading_name, registration_number,
              industry_sector, country_code, region_code, address_line1, city, postal_code,
              website_url, employee_count_tier, exact_employee_count, primary_contact_name,
              primary_contact_email, primary_contact_phone, ciso_name, ciso_email,
              dpo_name, dpo_email, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            profile.id,
            profile.sessionId,
            profile.tenantId,
            profile.legalName,
            profile.tradingName || null,
            profile.registrationNumber || null,
            profile.industrySector,
            profile.countryCode,
            profile.regionCode || null,
            profile.addressLine1 || null,
            profile.city || null,
            profile.postalCode || null,
            profile.websiteUrl || null,
            profile.employeeCountTier,
            profile.exactEmployeeCount ?? null,
            profile.primaryContactName,
            profile.primaryContactEmail,
            profile.primaryContactPhone || null,
            profile.cisoName || null,
            profile.cisoEmail || null,
            profile.dpoName || null,
            profile.dpoEmail || null,
            now,
            now
          );
      }

      this.recordAuditInTx(
        profile.tenantId,
        'ORGANIZATION_PROFILE_SAVED',
        actor,
        'OrganizationProfile',
        profile.id,
        { legalName: profile.legalName, industry: profile.industrySector, country: profile.countryCode }
      );

      return this.findProfileBySessionId(profile.tenantId, profile.sessionId)!;
    });

    return tx();
  }

  // ==========================================================================
  // PROFILE VERSIONS (IMMUTABLE SNAPSHOTS)
  // ==========================================================================

  public createProfileVersion(
    version: Omit<ProfileVersion, 'id'>,
    actor: RepositoryActor
  ): ProfileVersion {
    const tx = this.db.transaction(() => {
      const id = `pv-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

      this.db
        .prepare(
          `INSERT INTO onb_profile_versions (
            id, session_id, tenant_id, version_number, profile_snapshot_json,
            diff_from_previous_json, approval_basis, approved_by_email, approved_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          version.sessionId,
          version.tenantId,
          version.versionNumber,
          version.profileSnapshotJson,
          version.diffFromPreviousJson || null,
          version.approvalBasis,
          version.approvedByEmail,
          version.approvedAt
        );

      this.recordAuditInTx(
        version.tenantId,
        'PROFILE_VERSION_APPROVED',
        actor,
        'ProfileVersion',
        id,
        {
          versionNumber: version.versionNumber,
          approvalBasis: version.approvalBasis,
          approvedBy: version.approvedByEmail,
        }
      );

      return this.getProfileVersion(version.tenantId, version.sessionId, version.versionNumber)!;
    });

    return tx();
  }

  public listProfileVersions(tenantId: string, sessionId: string): ProfileVersion[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM onb_profile_versions 
         WHERE session_id = ? AND tenant_id = ? 
         ORDER BY version_number ASC`
      )
      .all(sessionId, tenantId) as any[];

    return rows.map((r) => this.mapProfileVersionRow(r));
  }

  public getProfileVersion(
    tenantId: string,
    sessionId: string,
    versionNumber: number
  ): ProfileVersion | null {
    const row = this.db
      .prepare(
        `SELECT * FROM onb_profile_versions 
         WHERE session_id = ? AND tenant_id = ? AND version_number = ?`
      )
      .get(sessionId, tenantId, versionNumber) as any;

    if (!row) return null;
    return this.mapProfileVersionRow(row);
  }

  // ==========================================================================
  // QUESTIONNAIRE RESPONSES
  // ==========================================================================

  public saveResponse(
    response: Omit<QuestionnaireResponse, 'id' | 'createdAt' | 'updatedAt'>,
    expectedVersion?: number
  ): QuestionnaireResponse {
    const tx = this.db.transaction(() => {
      const now = new Date().toISOString();
      const existing = this.db
        .prepare(
          'SELECT * FROM onb_responses WHERE session_id = ? AND tenant_id = ? AND question_id = ?'
        )
        .get(response.sessionId, response.tenantId, response.questionId) as any;

      if (existing) {
        if (expectedVersion !== undefined && existing.row_version !== expectedVersion) {
          throw new OptimisticLockError(
            `Concurrency conflict on response for question '${response.questionId}'. Expected version ${expectedVersion}, but found ${existing.row_version}`
          );
        }

        this.db
          .prepare(
            `UPDATE onb_responses SET
              stage_number = ?, answer_type = ?, response_value_json = ?,
              is_unknown = ?, is_not_applicable = ?, provenance_source = ?,
              actor_email = ?, actor_role = ?, row_version = row_version + 1, updated_at = ?
            WHERE session_id = ? AND tenant_id = ? AND question_id = ?`
          )
          .run(
            response.stageNumber,
            response.answerType,
            response.responseValueJson,
            response.isUnknown ? 1 : 0,
            response.isNotApplicable ? 1 : 0,
            response.provenanceSource,
            response.actorEmail,
            response.actorRole,
            now,
            response.sessionId,
            response.tenantId,
            response.questionId
          );
      } else {
        const id = `resp-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
        this.db
          .prepare(
            `INSERT INTO onb_responses (
              id, session_id, tenant_id, stage_number, question_id, answer_type,
              response_value_json, is_unknown, is_not_applicable, provenance_source,
              actor_email, actor_role, row_version, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
          )
          .run(
            id,
            response.sessionId,
            response.tenantId,
            response.stageNumber,
            response.questionId,
            response.answerType,
            response.responseValueJson,
            response.isUnknown ? 1 : 0,
            response.isNotApplicable ? 1 : 0,
            response.provenanceSource,
            response.actorEmail,
            response.actorRole,
            now,
            now
          );
      }

      const saved = this.db
        .prepare(
          'SELECT * FROM onb_responses WHERE session_id = ? AND tenant_id = ? AND question_id = ?'
        )
        .get(response.sessionId, response.tenantId, response.questionId);

      return this.mapResponseRow(saved);
    });

    return tx();
  }

  public listResponsesBySession(tenantId: string, sessionId: string): QuestionnaireResponse[] {
    const rows = this.db
      .prepare(
        'SELECT * FROM onb_responses WHERE session_id = ? AND tenant_id = ? ORDER BY stage_number ASC, question_id ASC'
      )
      .all(sessionId, tenantId) as any[];

    return rows.map((r) => this.mapResponseRow(r));
  }

  // ==========================================================================
  // PROVISIONING JOBS
  // ==========================================================================

  public findJobByIdempotencyKey(tenantId: string, idempotencyKey: string): ProvisioningJob | null {
    const row = this.db
      .prepare('SELECT * FROM onb_provisioning_jobs WHERE idempotency_key = ? AND tenant_id = ?')
      .get(idempotencyKey, tenantId) as any;

    if (!row) return null;
    return this.mapJobRow(row);
  }

  public createProvisioningJob(
    job: Omit<ProvisioningJob, 'id' | 'createdAt' | 'updatedAt'>,
    actor: RepositoryActor
  ): ProvisioningJob {
    const tx = this.db.transaction(() => {
      const now = new Date().toISOString();
      const id = `job-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

      this.db
        .prepare(
          `INSERT INTO onb_provisioning_jobs (
            id, idempotency_key, session_id, tenant_id, status, current_step,
            step_state_json, result_summary_json, error_message, attempt_count,
            created_at, updated_at, completed_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          job.idempotencyKey,
          job.sessionId,
          job.tenantId,
          job.status,
          job.currentStep || null,
          job.stepStateJson,
          job.resultSummaryJson || null,
          job.errorMessage || null,
          job.attemptCount,
          now,
          now,
          job.completedAt || null
        );

      this.recordAuditInTx(
        job.tenantId,
        'PROVISIONING_JOB_CREATED',
        actor,
        'ProvisioningJob',
        id,
        { idempotencyKey: job.idempotencyKey, sessionId: job.sessionId }
      );

      return this.mapJobRow(
        this.db.prepare('SELECT * FROM onb_provisioning_jobs WHERE id = ?').get(id)
      );
    });

    return tx();
  }

  public updateProvisioningJobStatus(
    tenantId: string,
    jobId: string,
    status: ProvisioningJobStatus,
    stepState: Record<string, unknown>,
    currentStep?: string | null,
    errorMessage?: string | null,
    resultSummary?: Record<string, unknown> | null
  ): ProvisioningJob {
    const tx = this.db.transaction(() => {
      const now = new Date().toISOString();
      const completedAt = status === 'COMPLETED' ? now : null;

      const res = this.db
        .prepare(
          `UPDATE onb_provisioning_jobs SET
            status = ?, current_step = ?, step_state_json = ?,
            result_summary_json = COALESCE(?, result_summary_json),
            error_message = ?, updated_at = ?,
            completed_at = COALESCE(?, completed_at)
          WHERE id = ? AND tenant_id = ?`
        )
        .run(
          status,
          currentStep ?? null,
          JSON.stringify(stepState),
          resultSummary ? JSON.stringify(resultSummary) : null,
          errorMessage ?? null,
          now,
          completedAt,
          jobId,
          tenantId
        );

      if (res.changes === 0) {
        throw new Error(`Provisioning job '${jobId}' not found for tenant '${tenantId}'`);
      }

      return this.mapJobRow(
        this.db.prepare('SELECT * FROM onb_provisioning_jobs WHERE id = ?').get(jobId)
      );
    });

    return tx();
  }

  // ==========================================================================
  // MODULE ACTIVATIONS
  // ==========================================================================

  public listModuleActivations(tenantId: string): ModuleActivation[] {
    const rows = this.db
      .prepare('SELECT * FROM tenant_module_activations WHERE tenant_id = ? ORDER BY module_id ASC')
      .all(tenantId) as any[];

    return rows.map((r) => this.mapModuleActivationRow(r));
  }

  public setModuleActivation(
    tenantId: string,
    moduleId: string,
    isActivated: boolean,
    navPlacement: NavPlacement,
    actorEmail: string
  ): ModuleActivation {
    const tx = this.db.transaction(() => {
      const now = new Date().toISOString();
      const existing = this.db
        .prepare('SELECT * FROM tenant_module_activations WHERE tenant_id = ? AND module_id = ?')
        .get(tenantId, moduleId) as any;

      if (existing) {
        this.db
          .prepare(
            `UPDATE tenant_module_activations SET
              is_activated = ?, nav_placement = ?, activated_by = ?, updated_at = ?
            WHERE tenant_id = ? AND module_id = ?`
          )
          .run(isActivated ? 1 : 0, navPlacement, actorEmail, now, tenantId, moduleId);
      } else {
        const id = `mod-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
        this.db
          .prepare(
            `INSERT INTO tenant_module_activations (
              id, tenant_id, module_id, is_activated, activated_at, activated_by,
              nav_placement, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(id, tenantId, moduleId, isActivated ? 1 : 0, now, actorEmail, navPlacement, now, now);
      }

      const saved = this.db
        .prepare('SELECT * FROM tenant_module_activations WHERE tenant_id = ? AND module_id = ?')
        .get(tenantId, moduleId);

      return this.mapModuleActivationRow(saved);
    });

    return tx();
  }

  // ==========================================================================
  // ROW MAPPERS
  // ==========================================================================

  private mapSessionRow(row: any): OnboardingSession {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      organizationId: row.organization_id,
      status: row.status,
      experienceMode: row.experience_mode,
      currentStage: row.current_stage,
      progressPercentage: row.progress_percentage,
      rowVersion: row.row_version,
      startedAt: row.started_at,
      lastSavedAt: row.last_saved_at,
      completedAt: row.completed_at,
      metadataJson: row.metadata_json,
    };
  }

  private mapProfileRow(row: any): OrganizationProfile {
    return {
      id: row.id,
      sessionId: row.session_id,
      tenantId: row.tenant_id,
      legalName: row.legal_name,
      tradingName: row.trading_name,
      registrationNumber: row.registration_number,
      industrySector: row.industry_sector,
      countryCode: row.country_code,
      regionCode: row.region_code,
      addressLine1: row.address_line1,
      city: row.city,
      postalCode: row.postal_code,
      websiteUrl: row.website_url,
      employeeCountTier: row.employee_count_tier,
      exactEmployeeCount: row.exact_employee_count,
      primaryContactName: row.primary_contact_name,
      primaryContactEmail: row.primary_contact_email,
      primaryContactPhone: row.primary_contact_phone,
      cisoName: row.ciso_name,
      cisoEmail: row.ciso_email,
      dpoName: row.dpo_name,
      dpoEmail: row.dpo_email,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapProfileVersionRow(row: any): ProfileVersion {
    return {
      id: row.id,
      sessionId: row.session_id,
      tenantId: row.tenant_id,
      versionNumber: row.version_number,
      profileSnapshotJson: row.profile_snapshot_json,
      diffFromPreviousJson: row.diff_from_previous_json,
      approvalBasis: row.approval_basis,
      approvedByEmail: row.approved_by_email,
      approvedAt: row.approved_at,
    };
  }

  private mapResponseRow(row: any): QuestionnaireResponse {
    return {
      id: row.id,
      sessionId: row.session_id,
      tenantId: row.tenant_id,
      stageNumber: row.stage_number,
      questionId: row.question_id,
      answerType: row.answer_type,
      responseValueJson: row.response_value_json,
      isUnknown: row.is_unknown === 1,
      isNotApplicable: row.is_not_applicable === 1,
      provenanceSource: row.provenance_source,
      actorEmail: row.actor_email,
      actorRole: row.actor_role,
      rowVersion: row.row_version,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapJobRow(row: any): ProvisioningJob {
    return {
      id: row.id,
      idempotencyKey: row.idempotency_key,
      sessionId: row.session_id,
      tenantId: row.tenant_id,
      status: row.status,
      currentStep: row.current_step,
      stepStateJson: row.step_state_json,
      resultSummaryJson: row.result_summary_json,
      errorMessage: row.error_message,
      attemptCount: row.attempt_count,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      completedAt: row.completed_at,
    };
  }

  private mapModuleActivationRow(row: any): ModuleActivation {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      moduleId: row.module_id,
      isActivated: row.is_activated === 1,
      activatedAt: row.activated_at,
      activatedBy: row.activated_by,
      navPlacement: row.nav_placement,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
