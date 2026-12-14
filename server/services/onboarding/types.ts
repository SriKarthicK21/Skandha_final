// ============================================================================
// SKANDA TENANT ONBOARDING: DOMAIN MODEL TYPES & INTERFACES (ONB-2)
// Path: server/services/onboarding/types.ts
//
// Authoritative domain interfaces, value objects, and types for durable,
// tenant-isolated onboarding, state machines, and idempotent provisioning.
// ============================================================================

export type OnboardingSessionStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'ASSESSMENT_PENDING'
  | 'REVIEW_REQUIRED'
  | 'APPROVAL_PENDING'
  | 'APPROVED'
  | 'EXPIRED'
  | 'ABANDONED';

export type ProvisioningJobStatus =
  | 'PENDING'
  | 'PROVISIONING'
  | 'COMPLETED'
  | 'FAILED'
  | 'COMPENSATING';

export type ExperienceMode = 'GUIDED' | 'PROFESSIONAL' | 'CONSULTANT';

export type SaaSTier = 'STARTER' | 'GROWTH' | 'ENTERPRISE';

export type ApprovalBasis =
  | 'single-person approval, no independent review'
  | 'independent review';

export type ResponseProvenanceSource = 'USER_INPUT' | 'ADAPTED_UCME';

export type NavPlacement = 'SIDEBAR' | 'EXPLORE_MORE';

export interface OnboardingSession {
  id: string;
  tenantId: string;
  organizationId: string;
  status: OnboardingSessionStatus;
  experienceMode: ExperienceMode;
  currentStage: number;
  progressPercentage: number;
  rowVersion: number;
  startedAt: string;
  lastSavedAt: string;
  completedAt?: string | null;
  metadataJson?: string | null;
}

export interface OrganizationProfile {
  id: string;
  sessionId: string;
  tenantId: string;
  legalName: string;
  tradingName?: string | null;
  registrationNumber?: string | null;
  industrySector: string;
  countryCode: string; // ISO 3166-1 alpha-2
  regionCode?: string | null;
  addressLine1?: string | null;
  city?: string | null;
  postalCode?: string | null;
  websiteUrl?: string | null;
  employeeCountTier: string;
  exactEmployeeCount?: number | null;
  primaryContactName: string;
  primaryContactEmail: string;
  primaryContactPhone?: string | null;
  cisoName?: string | null;
  cisoEmail?: string | null;
  dpoName?: string | null;
  dpoEmail?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileVersion {
  id: string;
  sessionId: string;
  tenantId: string;
  versionNumber: number;
  profileSnapshotJson: string;
  diffFromPreviousJson?: string | null;
  approvalBasis: ApprovalBasis;
  approvedByEmail: string;
  approvedAt: string;
}

export interface QuestionnaireResponse {
  id: string;
  sessionId: string;
  tenantId: string;
  stageNumber: number;
  questionId: string;
  answerType: string;
  responseValueJson: string;
  isUnknown: boolean;
  isNotApplicable: boolean;
  provenanceSource: ResponseProvenanceSource;
  actorEmail: string;
  actorRole: string;
  rowVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProvisioningJob {
  id: string;
  idempotencyKey: string;
  sessionId: string;
  tenantId: string;
  status: ProvisioningJobStatus;
  currentStep?: string | null;
  stepStateJson: string;
  resultSummaryJson?: string | null;
  errorMessage?: string | null;
  attemptCount: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
}

export interface ModuleActivation {
  id: string;
  tenantId: string;
  moduleId: string;
  isActivated: boolean;
  activatedAt: string;
  activatedBy: string;
  navPlacement: NavPlacement;
  createdAt: string;
  updatedAt: string;
}

export interface OnboardingAuditEvent {
  id: string;
  tenantId: string;
  action: string;
  timestamp: string;
  previousHash: string;
  integrityHash: string;
  actorId: string;
  actorRole: string;
  entityType: string;
  entityId: string;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
}

export interface OnboardingContext {
  tenantId: string;
  actorEmail: string;
  actorRole: string;
  correlationId?: string;
}
