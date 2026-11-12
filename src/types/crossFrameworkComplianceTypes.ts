// ============================================================================
// SKANDA Enterprise GRC Platform
// Cross-Framework Inherited Compliance Engine Types
// Path: src/types/crossFrameworkComplianceTypes.ts
//
// Governing Frameworks:
// - ISO/IEC 27001:2022 (ISMS Clauses 4-10 & Annex A Controls)
// - SOC 2 (AICPA 2017/2022 Trust Services Criteria: Security, Availability, etc.)
// - MAS TRM 2021 (Monetary Authority of Singapore Technology Risk Management Guidelines & Notice 655)
// ============================================================================

export type MappingRelationshipType =
  | 'FULL'          // Organizational control completely satisfies requirement
  | 'PARTIAL'       // Satisfies core objective but requires additional framework-specific metrics/lookback
  | 'SUPPORTING'    // Contributes secondary defensive depth or procedural support
  | 'NO_MAPPING';   // Explicitly assessed as not applicable or non-overlapping

export type MappingVerificationStatus =
  | 'VERIFIED'
  | 'PENDING_REVIEW'
  | 'REJECTED'
  | 'PROPOSED';

export interface MappingVersionHistory {
  version: number;
  modifiedAt: string;
  modifiedBy: string;
  changeSummary: string;
  previousRelationship: MappingRelationshipType;
}

export interface VersionedControlMapping {
  id: string; // e.g. "MAP-IAM-01-ISO27001"
  mappingVersion: number;
  frameworkCode: 'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021';
  frameworkVersion: string;
  requirementId: string; // e.g. "A.5.15", "SOC2-CC6.1", "MAS-TRM-8.1"
  requirementTitle: string;
  organizationalControlId: string; // e.g. "CTRL-IAM-01"
  organizationalControlCode: string;
  relationshipType: MappingRelationshipType;
  mappingRationale: string;
  coverageLimitations: string[];
  sourceReference: string; // Authoritative framework clause or guidance note
  provenance: string; // e.g. "SKANDA Formal Mapping Registry v2.4"
  verificationStatus: MappingVerificationStatus;
  reviewer?: {
    name: string;
    role: string;
    reviewedAt: string;
    approvalComments?: string;
  };
  effectiveDate: string;
  lastReviewDate: string;
  history: MappingVersionHistory[];
}

// ============================================================================
// Governed Reusable Evidence Model (Phase 3)
// ============================================================================

export interface EvidencePeriod {
  startDate: string; // ISO string
  endDate: string;   // ISO string
}

export interface FreshnessCriteria {
  maxAgeDays: number;
  expiresAt: string;
  autoRevokeOnStale: boolean;
}

export interface EvidenceIntegrityProof {
  contentSha256: string;
  wormBlockHeight?: number;
  wormMerkleRoot?: string;
  auditSeal?: string;
  isTamperVerified: boolean;
  verificationAlgorithm: string; // e.g. "SHA-256 + RFC 6962 Merkle Tree"
  verifiedAt: string;
}

export interface EvidenceProvenance {
  collectorAgent: string; // e.g. "SKANDA-AWS-IAM-Collector-v1.2"
  ingestMethod: 'AUTOMATED_API' | 'AGENT_PUSH' | 'MANUAL_ATTESTATION';
  sourceSystemRecordId: string;
  transportSecurity: string; // e.g. "mTLS 1.3 + Signed JWT Ingress"
  ingestTimestamp: string;
}

export interface EvidenceValidationRecord {
  ruleId: string;
  ruleName: string;
  passed: boolean;
  details: string;
  validatedAt: string;
}

export interface GovernedReusableEvidence {
  id: string; // Stable unique ID e.g. "EVID-OKTA-MFA-2026-Q3"
  tenantId: string;
  title: string;
  description: string;
  sourceSystem: string; // e.g. "OKTA_IDP", "AWS_KMS", "GITHUB_ENTERPRISE", "QUALYS_VMDR"
  sourceRecordId: string;
  organizationalScope: {
    businessUnits: string[];
    cloudAccounts: string[];
    jurisdictions: string[];
    environment: 'PRODUCTION' | 'STAGING' | 'MULTI_ENVIRONMENT';
  };
  owner: string; // e.g. "Director of IAM (Sarah Chen)"
  collectionTimestamp: string;
  evidencePeriod: EvidencePeriod;
  verificationTimestamp: string;
  freshnessCriteria: FreshnessCriteria;
  integrity: EvidenceIntegrityProof;
  provenance: EvidenceProvenance;
  version: number;
  supersededByEvidenceId?: string;
  linkedControlIds: string[];
  linkedFrameworkRequirements: string[];
  validationResults: EvidenceValidationRecord[];
  limitations: string[];
  isRevoked: boolean;
  revocationReason?: string;
  rawPayloadSnippet?: Record<string, any>;
}

// ============================================================================
// Evidence Qualification Engine (Phase 4)
// ============================================================================

export type EvidenceQualificationStatus =
  | 'SUPPORTED'
  | 'PARTIALLY_SUPPORTED'
  | 'INSUFFICIENT_EVIDENCE'
  | 'MISSING_EVIDENCE'
  | 'STALE_EVIDENCE'
  | 'SCOPE_MISMATCH'
  | 'CONTRADICTORY_EVIDENCE'
  | 'PENDING_REVIEW'
  | 'NOT_ASSESSED'
  | 'NOT_APPLICABLE';

export type QualificationDimension =
  | 'RELEVANCE'
  | 'SCOPE_COMPATIBILITY'
  | 'PERIOD_COVERAGE'
  | 'FRESHNESS'
  | 'COMPLETENESS'
  | 'INTEGRITY_PROVENANCE'
  | 'SOURCE_AUTHENTICITY'
  | 'TESTING_SUFFICIENCY';

export interface QualificationDimensionResult {
  dimension: QualificationDimension;
  passed: boolean;
  score: number; // 0 - 100
  weight: number;
  findings: string;
}

export interface EvidenceQualificationEvaluation {
  id: string;
  tenantId: string;
  evidenceId: string;
  frameworkCode: 'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021';
  requirementId: string;
  qualificationStatus: EvidenceQualificationStatus;
  qualificationScore: number; // 0 - 100
  dimensions: Record<QualificationDimension, QualificationDimensionResult>;
  qualifyingReasons: string[];
  limitations: string[];
  assessedAt: string;
  assessor: string; // e.g. "SKANDA Automated Evidence Qualification Engine"
}

// ============================================================================
// Independent Framework Assessment (Phase 5)
// ============================================================================

export interface RequirementAssessmentResult {
  requirementId: string;
  requirementTitle: string;
  frameworkCode: 'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021';
  applicability: 'APPLICABLE' | 'EXCLUDED_WITH_JUSTIFICATION';
  status: EvidenceQualificationStatus;
  mappedControlId?: string;
  mappedControlCode?: string;
  reusedEvidenceIds: string[];
  frameworkSpecificGaps: string[];
  auditExpectationMet: boolean;
  auditorGuidance: string;
  lastAssessedAt: string;
  requiresHumanReview: boolean;
}

export interface IndependentFrameworkAssessment {
  frameworkCode: 'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021';
  frameworkName: string;
  frameworkVersion: string;
  tenantId: string;
  assessmentDate: string;
  reportingPeriod: EvidencePeriod;
  totalRequirements: number;
  applicableRequirements: number;
  supportedCount: number;
  partiallySupportedCount: number;
  missingEvidenceCount: number;
  staleEvidenceCount: number;
  scopeMismatchCount: number;
  pendingReviewCount: number;
  reusedEvidenceCount: number;
  uniqueEvidenceCount: number;
  frameworkSpecificGapsCount: number;
  overallReadinessPercent: number;
  requirements: RequirementAssessmentResult[];
}

// ============================================================================
// Change Impact and Reassessment (Phase 6)
// ============================================================================

export type ReassessmentTriggerEvent =
  | 'EVIDENCE_MODIFIED'
  | 'EVIDENCE_EXPIRED'
  | 'EVIDENCE_REVOKED'
  | 'NEW_TELEMETRY_REPORTED'
  | 'MAPPING_UPDATED'
  | 'SCOPE_CHANGED';

export interface ChangeImpactReassessmentEvent {
  id: string;
  tenantId: string;
  eventType: ReassessmentTriggerEvent;
  evidenceId: string;
  timestamp: string;
  triggerDescription: string;
  dependentControlIds: string[];
  affectedRequirementIds: string[];
  beforeAfterStates: Record<
    string,
    {
      frameworkCode: string;
      before: EvidenceQualificationStatus;
      after: EvidenceQualificationStatus;
    }
  >;
  findingsGenerated: Array<{
    id: string;
    title: string;
    severity: 'CRITICAL' | 'MAJOR' | 'MINOR' | 'OBSERVATION';
  }>;
  remediationTasksCreated: Array<{
    id: string;
    title: string;
    assignee: string;
    dueDate: string;
  }>;
  auditTrailEntryId: string;
}

// ============================================================================
// Dashboard Summary Model (Phase 7)
// ============================================================================

export interface CrossFrameworkDashboardSummary {
  tenantId: string;
  reportingPeriod: EvidencePeriod;
  lastUpdated: string;
  dataSource: string; // e.g. "Persisted SQLite / PostgreSQL Primary Store"
  isLiveTenantData: boolean;

  // High-Level KPIs
  totalSharedEvidenceArtifacts: number;
  totalEvidenceReuses: number; // Count of (evidence * mapped frameworks)
  evidenceReuseEfficiencyPercent: number;
  estimatedAuditHoursSaved: number;

  // Status Counts
  totalRequirementsAssessed: number;
  supportedRequirementsCount: number;
  partiallySupportedCount: number;
  missingEvidenceCount: number;
  staleEvidenceCount: number;
  scopeMismatchCount: number;
  pendingReviewsCount: number;
  openRemediationTasksCount: number;

  // Per-Framework Snapshot
  frameworkSummaries: Record<
    'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021',
    {
      frameworkName: string;
      readinessPercent: number;
      supportedCount: number;
      partialCount: number;
      gapCount: number;
      sharedEvidenceCount: number;
    }
  >;

  // Activity Feeds
  upcomingEvidenceExpirations: Array<{
    evidenceId: string;
    title: string;
    expiresAt: string;
    daysRemaining: number;
    affectedFrameworks: string[];
  }>;

  recentReassessmentEvents: ChangeImpactReassessmentEvent[];
}
