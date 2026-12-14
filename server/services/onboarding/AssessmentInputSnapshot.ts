// ============================================================================
// SKANDA TENANT ONBOARDING: ASSESSMENT INPUT SNAPSHOT (ONB-3 / Section 8.4)
// Path: server/services/onboarding/AssessmentInputSnapshot.ts
//
// Structured, versioned data contract for downstream rule engine (ONB-5A)
// and discovery engine (ONB-5B).
// INVARIANT: Pure data contract. Zero AI calls, zero recommendation outputs.
// ============================================================================

import type { PracticeSummary } from './PracticeSummaryEngine.js';

export type FieldProvenance =
  | 'CUSTOMER_DECLARED'
  | 'CUSTOMER_CONFIRMED'
  | 'SYSTEM_DERIVED'
  | 'UNKNOWN';

export interface ProvenanceField<T> {
  value: T;
  provenance: FieldProvenance;
  lastConfirmedAt?: string;
}

export interface OrganizationSnapshotData {
  legalName: ProvenanceField<string>;
  displayName: ProvenanceField<string>;
  industrySector: ProvenanceField<string>;
  countryOfIncorporation: ProvenanceField<string>;
  countriesOfOperation: ProvenanceField<string[]>;
  employeeCount: ProvenanceField<number>;
  derivedSizeBand: ProvenanceField<'MICRO' | 'SMALL' | 'MEDIUM' | 'MID_MARKET' | 'ENTERPRISE'>;
  operatesInternationally: ProvenanceField<boolean>;
  websiteUrl?: ProvenanceField<string | undefined>;
}

export interface ComplianceObjectiveItem {
  frameworkCode: string;
  declaredInterest: boolean;
  entitlementStatus: 'WITHIN_PLAN' | 'NOT_IN_PLAN';
}

export interface PlannedResponsibilityItem {
  jobTitle: string;
  department: string;
  intendedSkandaRole: string;
  isAssigned: boolean;
}

export interface AssessmentInputSnapshot {
  contractVersion: '1.0.0';
  snapshotId: string;
  tenantId: string;
  profileVersion: number;
  confirmedAt: string;
  confirmedByUserId: string;
  approvalBasis: 'single-person approval, no independent review' | 'independent review';
  organization: OrganizationSnapshotData;
  businessDiscovery: Record<string, ProvenanceField<any>>;
  selectedObjectives: ComplianceObjectiveItem[];
  practiceSummary: PracticeSummary;
  plannedResponsibilities: PlannedResponsibilityItem[];
  pendingInformationKeys: string[];
}
