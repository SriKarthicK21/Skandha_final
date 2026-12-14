// ============================================================================
// SKANDA — Control Mapping Engine: domain types (Phase 1 Foundation)
// Path: server/services/controlMapping/types.ts
//
// Orthogonal status dimensions. The legacy engines mix implementation,
// verification and effectiveness into one string; these types keep them
// separate so a calculation can never confuse "work done" with "proof held".
//
// Nothing here reproduces framework text. Requirement identifiers and titles
// are references/labels supplied by the caller (library layer).
// ============================================================================

/** What kind of thing a framework entry is. A law is not a control. */
export type RequirementKind =
  | 'MANAGEMENT_SYSTEM_REQUIREMENT' // e.g. ISO clauses 4-10
  | 'CONTROL' // e.g. Annex A, CIS safeguard
  | 'CRITERION' // e.g. SOC 2 trust services criterion
  | 'LEGAL_OBLIGATION'; // GDPR / DPDP: advisory alignment only

/** Per tenant, per framework requirement. Fully separated from mapping relationship. */
export type ApplicabilityStatus =
  | 'NOT_ASSESSED'
  | 'APPLICABLE'
  | 'NOT_APPLICABLE_PENDING_APPROVAL'
  | 'NOT_APPLICABLE'
  | 'PENDING_DETERMINATION'
  | 'CONDITIONAL_APPLICABILITY';

/** Per implementation record. */
export type ImplementationStatus =
  | 'NOT_STARTED'
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'IMPLEMENTED'
  | 'UNDER_REMEDIATION'
  | 'NEEDS_REVIEW'
  | 'NOT_APPLICABLE';

/** Per assessment. */
export type EffectivenessStatus = 'NOT_ASSESSED' | 'EFFECTIVE' | 'NEEDS_IMPROVEMENT' | 'INEFFECTIVE';

/**
 * Directional relationship between a requirement and an implementation/unified control.
 * Reconciled against Migration 013 and Section 2.1 mandatory safeguards:
 *  - `EQUIVALENT`: May contribute 100% requirement coverage after four-eyes validation.
 *  - `DIRECT_ALIGNMENT`: Must be independently assessed against requirement's complete implementation.
 *  - `PARTIAL_ALIGNMENT`: Identifies supported portion, mandates residual gap, never auto 100%.
 *  - `RELATED`: Informational only, 0% coverage.
 *  - `DEPENDENT`: Prerequisite dependency, 0% coverage.
 *  - `NOT_EQUIVALENT`: Negative determination with recorded reason, 0% coverage.
 *  - `NOT_APPLICABLE`: Retained for backwards compatibility with Migration 013 records.
 */
export type RelationshipType =
  | 'EQUIVALENT'
  | 'DIRECT_ALIGNMENT'
  | 'PARTIAL_ALIGNMENT'
  | 'RELATED'
  | 'DEPENDENT'
  | 'NOT_EQUIVALENT'
  | 'NOT_APPLICABLE';

export type MappingRelationship = RelationshipType;

/** Governance state of a mapping. Only VALIDATED contributes coverage. */
export type MappingValidationStatus =
  | 'SEEDED' // imported crosswalk, not yet reviewed by a human
  | 'PROPOSED' // raised by a user or the assistant
  | 'UNDER_REVIEW'
  | 'VALIDATED'
  | 'REJECTED'
  | 'STALE'; // framework version changed; must be re-validated

/** Reviewer-attested coverage band. No precision beyond these bands is claimed. */
export type CoverageBand = 25 | 50 | 75 | 100;

export type ControlFrequency =
  | 'CONTINUOUS'
  | 'DAILY'
  | 'WEEKLY'
  | 'MONTHLY'
  | 'QUARTERLY'
  | 'SEMI_ANNUAL'
  | 'ANNUAL'
  | 'ON_DEMAND';

export type EvidenceStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'EXPIRED';

/** 20 Canonical Business Activity Categories (UCME-D08) */
export type BusinessActivityCategory =
  | 'IDENTITY_AND_ACCESS'
  | 'EMPLOYEE_SECURITY'
  | 'ASSET_MANAGEMENT'
  | 'GOVERNANCE_AND_OVERSIGHT'
  | 'DATA_PROTECTION'
  | 'PRIVACY_MANAGEMENT'
  | 'NETWORK_SECURITY'
  | 'ENDPOINT_SECURITY'
  | 'CLOUD_SECURITY'
  | 'VULNERABILITY_MANAGEMENT'
  | 'INCIDENT_RESPONSE'
  | 'BUSINESS_CONTINUITY'
  | 'VENDOR_RISK_MANAGEMENT'
  | 'RISK_ASSESSMENT'
  | 'SECURITY_AWARENESS'
  | 'PHYSICAL_SECURITY'
  | 'CHANGE_MANAGEMENT'
  | 'AI_GOVERNANCE'
  | 'AI_OPERATIONS'
  | 'DATA_GOVERNANCE';

export interface BusinessActivity {
  id: string;
  activityCode: string;
  primaryCategory: BusinessActivityCategory;
  secondaryTags: string[];
  name: string;
  businessDescription: string;
  businessObjective: string;
  suggestedDepartment?: string;
  suggestedOwnerRole?: string;
  relatedRisks?: string[];
  suggestedImplementationActions?: string;
  suggestedEvidence?: string;
  governingDepartment?: string;
  secondaryCategories?: string[];
  typicalArtifacts?: string[];
  status: 'DRAFT' | 'ACTIVE' | 'RETIRED';
  createdAt?: string;
  updatedAt?: string;
}

export interface UnifiedControl {
  id: string;
  controlId: string; // e.g. SK-IAM-001
  ccoCode: string;
  title: string;
  objective: string;
  category: string;
  domain?: string;
  activityId?: string;
  frequency?: ControlFrequency;
  baselineGuidance?: string;
  suggestedEvidenceType?: string;
  implementationMethod?: string;
  status: 'DRAFT' | 'ACTIVE' | 'RETIRED';
  isRetired?: boolean;
  supersededByControlId?: string;
  contentVersion: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface TenantControlOverride {
  id: string;
  tenantId: string;
  masterControlId: string;
  pinnedVersion: number;
  divergenceFlag: boolean;
  divergenceDetails: Record<string, any>;
  localTitle?: string;
  localDescription?: string;
  localFrequency?: string;
  implementationStatus: ImplementationStatus;
  controlOwnerId?: string;
  department?: string;
  adoptionStatus: 'PENDING_REVIEW' | 'ADOPTED' | 'OVERRIDDEN' | 'REJECTED';
  lastReviewedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TenantControlVersionHistory {
  id: string;
  tenantId: string;
  overrideId: string;
  masterControlId: string;
  previousVersion: number;
  newVersion: number;
  diffSummary: Record<string, any>;
  decision: 'ADOPTED' | 'REJECTED' | 'DEFERRED';
  decidedBy: string;
  decidedAt: string;
  notes?: string;
}

export interface Requirement {
  id: string;
  kind: RequirementKind;
  /** Short label only. Licensed/verbatim text belongs in the library layer, not here. */
  title: string;
}

export interface FrameworkVersion {
  code: string;
  version: string;
  requirements: Requirement[];
}

export interface ApplicabilityDecision {
  requirementId: string;
  status: ApplicabilityStatus;
  /** Mandatory for NOT_APPLICABLE (min 10 chars). */
  justification?: string;
  /** Conditions description for CONDITIONAL_APPLICABILITY. */
  conditions?: string;
  proposedBy?: string;
  /** Must differ from proposedBy (Four-Eyes rule). */
  approvedBy?: string;
  approvedAt?: string;
  /** Mandatory for NOT_APPLICABLE: when the decision must be revisited. */
  reviewDate?: string;
}

export interface Implementation {
  id: string;
  controlId: string;
  status: ImplementationStatus;
  effectiveness: EffectivenessStatus;
  ownerId: string;
  /** Assessment author; must differ from ownerId to count as independent. */
  assessedBy?: string;
}

export interface Evidence {
  id: string;
  status: EvidenceStatus;
  /** ISO timestamp of the start of the period the evidence covers. */
  validFrom?: string;
  /** ISO timestamp after which the evidence no longer supports a requirement. */
  validUntil?: string;
  approvedBy?: string;
}

export interface Mapping {
  id: string;
  tenantId?: string | null;
  requirementId: string;
  implementationId: string;
  sourceRequirementId?: string;
  targetKind?: 'CCO' | 'REQUIREMENT';
  targetCcoId?: string;
  targetRequirementId?: string;
  relationship: RelationshipType;
  validationStatus: MappingValidationStatus;
  /** Reviewer-attested band; required for PARTIAL_ALIGNMENT. */
  coverageBand?: CoverageBand;
  /** What the mapping does NOT cover. Mandatory for PARTIAL_ALIGNMENT. */
  residualGap?: string;
  rationale: string;
  proposerId: string;
  proposedBy?: string;
  approverId?: string;
  approvedAt?: string;
  validatedBy?: string;
  validatedAt?: string;
  /** Evidence supporting this specific requirement link. */
  evidenceIds?: string[];
  /**
   * Link-level sufficiency judgement. Reuse of an evidence item elsewhere does
   * not make it sufficient here.
   */
  evidenceSufficient?: boolean;
  /** Target requirement for DEPENDENT edges (prerequisite). */
  dependsOnRequirementId?: string;
}

export interface FrameworkReadinessPolicy {
  /** Minimum implementation status that can count as coverage. */
  minimumImplementationStatus: Extract<ImplementationStatus, 'IMPLEMENTED'>;
  /** When true (default), an assessment must exist and be EFFECTIVE. */
  requireEffectiveAssessment: boolean;
  /** When true (default), PARTIAL_ALIGNMENT contributes its band. */
  allowPartialCredit: boolean;
  /** When true (default), the assessor of a control must not be its owner. */
  requireIndependentAssessor: boolean;
}

export interface ReadinessInput {
  framework: FrameworkVersion;
  asOf: string;
  applicability: ApplicabilityDecision[];
  implementations: Implementation[];
  mappings: Mapping[];
  evidence: Evidence[];
  policy?: Partial<FrameworkReadinessPolicy>;
}

export type RequirementCoverageStatus =
  | 'COVERED'
  | 'PARTIALLY_COVERED'
  | 'NOT_COVERED'
  | 'NOT_APPLICABLE'
  | 'NOT_ASSESSED'
  | 'BLOCKED_BY_DEPENDENCY';

export interface RequirementReadiness {
  requirementId: string;
  kind: RequirementKind;
  applicability: ApplicabilityStatus;
  status: RequirementCoverageStatus;
  /** 0..1 credit toward readiness. */
  creditedCoverage: number;
  contributingMappingId?: string;
  reasons: string[];
}

export interface ReadinessReasonCount {
  code: string;
  message: string;
  requirementIds: string[];
}

export interface FrameworkReadiness {
  frameworkCode: string;
  frameworkVersion: string;
  asOf: string;
  denominator: number;
  counts: {
    requirements: number;
    applicable: number;
    notApplicable: number;
    notAssessed: number;
    covered: number;
    partiallyCovered: number;
    notCovered: number;
    blockedByDependency: number;
  };
  readinessPercent: number;
  /** Human-readable arithmetic, shown in the UI drill-down. */
  formula: string;
  deductions: ReadinessReasonCount[];
  requirements: RequirementReadiness[];
}
