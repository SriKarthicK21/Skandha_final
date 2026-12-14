// ============================================================================
// SKANDA TENANT ONBOARDING: HIGH-LEVEL DOMAIN SERVICE (ONB-2)
// Path: server/services/onboarding/OnboardingDomainService.ts
//
// Primary domain orchestrator for Onboarding v2. Enforces feature flag,
// schema presence guard, state machine transitions, immutable profile versions,
// and idempotent provisioning orchestration.
// ============================================================================

import crypto from 'crypto';
import type {
  OnboardingSession,
  OnboardingSessionStatus,
  OrganizationProfile,
  ProfileVersion,
  QuestionnaireResponse,
  ProvisioningJob,
  ApprovalBasis,
  ExperienceMode,
  OnboardingContext,
} from './types.js';
import type { IOnboardingRepository } from './repositories/IOnboardingRepository.js';
import { OnboardingFeatureFlag } from './OnboardingFeatureFlag.js';
import { SchemaPresenceGuard } from './SchemaPresenceGuard.js';
import {
  transitionOnboardingSession,
  assertOnboardingTransition,
  type OnboardingEvent,
} from './OnboardingStateMachine.js';
import { ProvisioningSaga } from './saga/ProvisioningSaga.js';
import { EntitlementPort, type IEntitlementPort } from './EntitlementPort.js';

export class OnboardingServiceUnavailableError extends Error {
  public readonly code = 'ONBOARDING_V2_UNAVAILABLE';
  constructor(message: string) {
    super(message);
    this.name = 'OnboardingServiceUnavailableError';
  }
}

export class OnboardingDomainService {
  private repository: IOnboardingRepository;
  private entitlementPort: IEntitlementPort;
  private db: any;

  constructor(
    repository: IOnboardingRepository,
    db: any,
    entitlementPort?: IEntitlementPort
  ) {
    this.repository = repository;
    this.db = db;
    this.entitlementPort = entitlementPort || new EntitlementPort();
  }

  /**
   * Asserts that Onboarding v2 is enabled via feature flag and that database
   * foundation tables are present. If not, throws OnboardingServiceUnavailableError.
   */
  public assertAvailable(): void {
    if (!OnboardingFeatureFlag.isEnabled()) {
      throw new OnboardingServiceUnavailableError(
        'Onboarding v2 is currently disabled by server feature flag (skanda_onboarding_v2=false).'
      );
    }

    const schemaReport = SchemaPresenceGuard.checkPresence(this.db);
    if (!schemaReport.isAvailable) {
      throw new OnboardingServiceUnavailableError(
        `Onboarding v2 schema is unavailable. Missing required tables: ${schemaReport.missingTables.join(', ')}`
      );
    }
  }

  public isAvailable(): boolean {
    if (!OnboardingFeatureFlag.isEnabled()) return false;
    return SchemaPresenceGuard.checkPresence(this.db).isAvailable;
  }

  // ==========================================================================
  // SESSION LIFECYCLE
  // ==========================================================================

  public startSession(
    ctx: OnboardingContext,
    params: {
      organizationId: string;
      experienceMode?: ExperienceMode;
      metadata?: Record<string, unknown>;
    }
  ): OnboardingSession {
    this.assertAvailable();

    const existing = this.repository.findActiveSession(ctx.tenantId);
    if (existing) {
      return existing;
    }

    const now = new Date().toISOString();
    const sessionId = `onb-sess-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    return this.repository.createSession(
      {
        id: sessionId,
        tenantId: ctx.tenantId,
        organizationId: params.organizationId,
        status: 'IN_PROGRESS',
        experienceMode: params.experienceMode || 'GUIDED',
        currentStage: 1,
        progressPercentage: 0,
        startedAt: now,
        lastSavedAt: now,
        metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
      },
      { email: ctx.actorEmail, role: ctx.actorRole }
    );
  }

  public getSession(ctx: OnboardingContext, sessionId: string): OnboardingSession | null {
    this.assertAvailable();
    return this.repository.findSessionById(ctx.tenantId, sessionId);
  }

  public getActiveSession(ctx: OnboardingContext): OnboardingSession | null {
    this.assertAvailable();
    return this.repository.findActiveSession(ctx.tenantId);
  }

  public transitionSession(
    ctx: OnboardingContext,
    sessionId: string,
    event: OnboardingEvent,
    expectedVersion: number,
    options?: {
      authorizedRestart?: boolean;
      skipAssessmentAllowed?: boolean;
      notes?: string;
    }
  ): OnboardingSession {
    this.assertAvailable();

    const session = this.repository.findSessionById(ctx.tenantId, sessionId);
    if (!session) {
      throw new Error(`Session '${sessionId}' not found for tenant '${ctx.tenantId}'`);
    }

    const nextStatus = assertOnboardingTransition(session.status, event, {
      authorizedRestart: options?.authorizedRestart,
      skipAssessmentAllowed: options?.skipAssessmentAllowed,
    });

    return this.repository.updateSessionStatus(
      ctx.tenantId,
      sessionId,
      nextStatus,
      expectedVersion,
      { email: ctx.actorEmail, role: ctx.actorRole },
      options?.notes
    );
  }

  // ==========================================================================
  // PROFILE MANAGEMENT & IMMUTABLE VERSIONING
  // ==========================================================================

  public saveProfile(
    ctx: OnboardingContext,
    sessionId: string,
    profileData: Omit<OrganizationProfile, 'id' | 'sessionId' | 'tenantId' | 'createdAt' | 'updatedAt'>
  ): OrganizationProfile {
    this.assertAvailable();

    const session = this.repository.findSessionById(ctx.tenantId, sessionId);
    if (!session) {
      throw new Error(`Session '${sessionId}' not found for tenant '${ctx.tenantId}'`);
    }

    const profileId = `onb-prof-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    return this.repository.saveProfile(
      {
        id: profileId,
        sessionId,
        tenantId: ctx.tenantId,
        ...profileData,
      },
      { email: ctx.actorEmail, role: ctx.actorRole }
    );
  }

  public getProfile(ctx: OnboardingContext, sessionId: string): OrganizationProfile | null {
    this.assertAvailable();
    return this.repository.findProfileBySessionId(ctx.tenantId, sessionId);
  }

  public approveProfileVersion(
    ctx: OnboardingContext,
    sessionId: string,
    approvalBasis: ApprovalBasis
  ): ProfileVersion {
    this.assertAvailable();

    const profile = this.repository.findProfileBySessionId(ctx.tenantId, sessionId);
    if (!profile) {
      throw new Error(`Cannot approve version: No profile found for session '${sessionId}'`);
    }

    const existingVersions = this.repository.listProfileVersions(ctx.tenantId, sessionId);
    const nextVersionNumber = existingVersions.length + 1;

    let diffJson: string | null = null;
    if (existingVersions.length > 0) {
      const lastVersion = existingVersions[existingVersions.length - 1];
      try {
        const lastSnapshot = JSON.parse(lastVersion.profileSnapshotJson);
        const diff = this.computeProfileDiff(lastSnapshot, profile);
        diffJson = JSON.stringify(diff);
      } catch {
        diffJson = JSON.stringify({ note: 'Diff computation unavailable' });
      }
    }

    const now = new Date().toISOString();
    return this.repository.createProfileVersion(
      {
        sessionId,
        tenantId: ctx.tenantId,
        versionNumber: nextVersionNumber,
        profileSnapshotJson: JSON.stringify(profile),
        diffFromPreviousJson: diffJson,
        approvalBasis,
        approvedByEmail: ctx.actorEmail,
        approvedAt: now,
      },
      { email: ctx.actorEmail, role: ctx.actorRole }
    );
  }

  public listProfileVersions(ctx: OnboardingContext, sessionId: string): ProfileVersion[] {
    this.assertAvailable();
    return this.repository.listProfileVersions(ctx.tenantId, sessionId);
  }

  // ==========================================================================
  // QUESTIONNAIRE RESPONSES
  // ==========================================================================

  public recordResponse(
    ctx: OnboardingContext,
    sessionId: string,
    response: {
      stageNumber: number;
      questionId: string;
      answerType: string;
      responseValue: any;
      isUnknown?: boolean;
      isNotApplicable?: boolean;
      expectedVersion?: number;
    }
  ): QuestionnaireResponse {
    this.assertAvailable();

    return this.repository.saveResponse(
      {
        sessionId,
        tenantId: ctx.tenantId,
        stageNumber: response.stageNumber,
        questionId: response.questionId,
        answerType: response.answerType,
        responseValueJson: JSON.stringify(response.responseValue),
        isUnknown: !!response.isUnknown,
        isNotApplicable: !!response.isNotApplicable,
        provenanceSource: 'USER_INPUT',
        actorEmail: ctx.actorEmail,
        actorRole: ctx.actorRole,
        rowVersion: 1,
      },
      response.expectedVersion
    );
  }

  public getResponses(ctx: OnboardingContext, sessionId: string): QuestionnaireResponse[] {
    this.assertAvailable();
    return this.repository.listResponsesBySession(ctx.tenantId, sessionId);
  }

  // ==========================================================================
  // IDEMPOTENT PROVISIONING SAGA
  // ==========================================================================

  public async triggerProvisioning(
    ctx: OnboardingContext,
    sessionId: string,
    primaryFrameworkCode: string,
    selectedModules?: string[],
    idempotencyKey?: string
  ): Promise<ProvisioningJob> {
    this.assertAvailable();

    const saga = new ProvisioningSaga(this.repository, this.entitlementPort);
    return saga.execute({
      tenantId: ctx.tenantId,
      sessionId,
      primaryFrameworkCode,
      selectedModules,
      actorEmail: ctx.actorEmail,
      actorRole: ctx.actorRole,
      idempotencyKey,
    });
  }

  private computeProfileDiff(oldObj: Record<string, any>, newObj: Record<string, any>): Record<string, { from: any; to: any }> {
    const diff: Record<string, { from: any; to: any }> = {};
    const allKeys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)]);

    for (const key of allKeys) {
      if (key === 'updatedAt' || key === 'createdAt' || key === 'id') continue;
      if (JSON.stringify(oldObj[key]) !== JSON.stringify(newObj[key])) {
        diff[key] = { from: oldObj[key], to: newObj[key] };
      }
    }
    return diff;
  }
}
