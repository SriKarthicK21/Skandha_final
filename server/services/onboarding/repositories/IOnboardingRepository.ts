// ============================================================================
// SKANDA TENANT ONBOARDING: REPOSITORY INTERFACE (ONB-2)
// Path: server/services/onboarding/repositories/IOnboardingRepository.ts
//
// Defines tenant-isolated, concurrency-safe persistence operations for
// onboarding sessions, profiles, immutable versions, responses, and jobs.
// ============================================================================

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

export interface RepositoryActor {
  email: string;
  role: string;
}

export interface IOnboardingRepository {
  // Session operations
  findSessionById(tenantId: string, sessionId: string): OnboardingSession | null;
  findActiveSession(tenantId: string): OnboardingSession | null;
  createSession(session: Omit<OnboardingSession, 'rowVersion'>, actor: RepositoryActor): OnboardingSession;
  updateSessionStatus(
    tenantId: string,
    sessionId: string,
    newStatus: OnboardingSessionStatus,
    expectedVersion: number,
    actor: RepositoryActor,
    notes?: string
  ): OnboardingSession;
  updateSessionProgress(
    tenantId: string,
    sessionId: string,
    currentStage: number,
    progressPercentage: number,
    expectedVersion: number,
    actor: RepositoryActor
  ): OnboardingSession;

  // Profile operations
  findProfileBySessionId(tenantId: string, sessionId: string): OrganizationProfile | null;
  saveProfile(
    profile: Omit<OrganizationProfile, 'createdAt' | 'updatedAt'>,
    actor: RepositoryActor
  ): OrganizationProfile;

  // Profile versions (immutable snapshots)
  createProfileVersion(
    version: Omit<ProfileVersion, 'id'>,
    actor: RepositoryActor
  ): ProfileVersion;
  listProfileVersions(tenantId: string, sessionId: string): ProfileVersion[];
  getProfileVersion(tenantId: string, sessionId: string, versionNumber: number): ProfileVersion | null;

  // Questionnaire responses
  saveResponse(
    response: Omit<QuestionnaireResponse, 'id' | 'createdAt' | 'updatedAt'>,
    expectedVersion?: number
  ): QuestionnaireResponse;
  listResponsesBySession(tenantId: string, sessionId: string): QuestionnaireResponse[];

  // Provisioning jobs
  findJobByIdempotencyKey(tenantId: string, idempotencyKey: string): ProvisioningJob | null;
  createProvisioningJob(
    job: Omit<ProvisioningJob, 'id' | 'createdAt' | 'updatedAt'>,
    actor: RepositoryActor
  ): ProvisioningJob;
  updateProvisioningJobStatus(
    tenantId: string,
    jobId: string,
    status: ProvisioningJobStatus,
    stepState: Record<string, unknown>,
    currentStep?: string | null,
    errorMessage?: string | null,
    resultSummary?: Record<string, unknown> | null
  ): ProvisioningJob;

  // Module activations
  listModuleActivations(tenantId: string): ModuleActivation[];
  setModuleActivation(
    tenantId: string,
    moduleId: string,
    isActivated: boolean,
    navPlacement: NavPlacement,
    actorEmail: string
  ): ModuleActivation;
}
