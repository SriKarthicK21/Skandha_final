// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS (ZTNA) DOMAIN DATA CONTRACTS
// Path: src/types/ztnaTypes.ts
//
// Aligned with NIST SP 800-207, CISA Zero Trust Maturity Model v2.0,
// ISO/IEC 27001:2022 (A.5.15, A.8.20, A.8.24), SOC 2, and PCI DSS v4.0.1.
//
// Core Operating Principle:
// Management, Policy Decision & Governance Layer only. Network traffic
// enforcement is executed by verified external PEPs or SKANDA Connectors.
// ============================================================================

import { CloudResidencyRegion } from './saasTypes';

// ============================================================================
// 1. STATE MACHINES & ENUMS
// ============================================================================

/**
 * ZTNA Decision Enum (NIST SP 800-207 Policy Engine Access Decisions)
 */
export type ZtnaDecisionType =
  | 'ALLOW'
  | 'DENY'
  | 'STEP_UP_AUTHENTICATION'
  | 'REQUIRE_DEVICE_REMEDIATION'
  | 'REQUIRE_APPROVAL'
  | 'ALLOW_RESTRICTED';

/**
 * ZTNA Enforcement Action Types issued by Policy Administrator (PA) to PEPs
 */
export type ZtnaEnforcementActionType =
  | 'REVOKE_SESSION'
  | 'TERMINATE_SESSION'
  | 'RESTRICT_SESSION'
  | 'REQUIRE_REAUTHENTICATION'
  | 'QUARANTINE_DEVICE'
  | 'PROVISION_JIT_ACCESS'
  | 'DEPROVISION_JIT_ACCESS';

/**
 * Explicit Enforcement State Machine
 */
export type ZtnaEnforcementStatus =
  | 'ENFORCEMENT_INITIATED'
  | 'ENFORCEMENT_REQUESTED'
  | 'ENFORCEMENT_CONFIRMED'
  | 'ENFORCEMENT_FAILED'
  | 'ENFORCEMENT_UNSUPPORTED'
  | 'NOT_REQUESTED';

/**
 * Explicit Session Lifecycle State Machine
 */
export type ZtnaSessionState =
  | 'INITIALIZING'
  | 'ACTIVE'
  | 'RE_EVALUATING'
  | 'STEP_UP_REQUIRED'
  | 'RESTRICTED'
  | 'REVOCATION_PENDING'
  | 'REVOKED'
  | 'EXPIRED'
  | 'TERMINATED';

/**
 * Access Request & JIT Lifecycle State Machine
 */
export type ZtnaAccessRequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PENDING_IDENTITY_VERIFICATION'
  | 'PENDING_DEVICE_POSTURE'
  | 'PENDING_SPONSOR_APPROVAL'
  | 'PENDING_SECURITY_APPROVAL'
  | 'APPROVED'
  | 'PROVISIONED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED';

/**
 * Device Posture Evaluation State Machine
 */
export type DevicePostureStatus =
  | 'COMPLIANT'
  | 'NON_COMPLIANT'
  | 'UNVERIFIED'
  | 'STALE_TELEMETRY'
  | 'QUARANTINED';

/**
 * Supported ZTNA PEP Enforcement Providers
 */
export type ZtnaProviderType =
  | 'MICROSOFT_ENTRA_PRIVATE_ACCESS'
  | 'CLOUDFLARE_ZERO_TRUST'
  | 'ZSCALER_ZPA'
  | 'PALO_ALTO_PRISMA_ACCESS'
  | 'TWINGATE'
  | 'SKANDA_MANAGED_CONNECTOR';

/**
 * Supported Resource / Workload Types
 */
export type ZtnaResourceType =
  | 'INTERNAL_WEB_APP'
  | 'ENTERPRISE_ERP_SAP'
  | 'CRM_DATABASE'
  | 'INTERNAL_REST_API'
  | 'SQL_DATABASE'
  | 'SSH_BASTION'
  | 'RDP_HOST'
  | 'KUBERNETES_WORKLOAD'
  | 'CLOUD_VPC_ENDPOINT';

/**
 * Sensitivity & Classification Levels
 */
export type ZtnaSensitivityLevel = 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED' | 'HIGHLY_SENSITIVE' | 'CRITICAL';
export type ZtnaDataClassification = 'PUBLIC' | 'BUSINESS' | 'PII' | 'FINANCIAL' | 'HEALTH_PHI' | 'INTELLECTUAL_PROPERTY' | 'RESTRICTED' | 'UNCLASSIFIED';

// ============================================================================
// 2. PROVIDER ADAPTER CAPABILITY MANIFEST CONTRACT
// ============================================================================

export interface ZtnaProviderCapabilityManifest {
  provider: ZtnaProviderType;
  providerDisplayName: string;
  documentationUrl: string;
  verifiedAt: string; // ISO-8601 Date
  verificationStatus: 'VERIFIED_API' | 'UNVERIFIED_PREVIEW' | 'DOCUMENTED_ONLY' | 'NOT_IMPLEMENTED';
  /** Whether SKANDA contains a working implementation of this adapter (independent of vendor docs). */
  implementationStatus?: 'NOT_IMPLEMENTED' | 'IMPLEMENTED_UNVERIFIED' | 'IMPLEMENTED_VERIFIED';
  /** Human-readable explanation of what has / has not been verified, and against which source. */
  verificationNotes?: string;
  capabilities: {
    userGroupSync: boolean;
    appInventorySync: boolean;
    policyPushSupported: boolean;
    sessionVisibility: boolean;
    sessionRevocationSupported: boolean;
    realtimeEventStreaming: boolean;
    continuousAccessEvaluation: boolean;
    jitAccountProvisioning: boolean;
    connectorHealthTelemetry: boolean;
  };
  supportedAuthMethods: string[];
  requiredApiScopes: {
    scope: string;
    purpose: string;
    isMandatory: boolean;
  }[];
}

// ============================================================================
// 3. CORE DOMAIN DATA ENTITIES (ALL TENANT-SCOPED)
// ============================================================================

/**
 * 1. ZtnaProviderConnection
 * Configured connection between a SKANDA tenant and an external PEP/IdP.
 */
export interface ZtnaProviderConnection {
  id: string;
  tenantId: string;
  providerType: ZtnaProviderType;
  name: string;
  status: 'ACTIVE' | 'DEGRADED' | 'DISCONNECTED' | 'ERROR' | 'UNVERIFIED';
  apiEndpoint: string | null;
  credentialVaultKey: string | null; // KMS Key reference; never store plaintext credentials
  tenantExternalIdentifier: string | null; // e.g. Azure Directory ID, Cloudflare Account Tag, Zscaler Customer ID
  capabilityManifest: ZtnaProviderCapabilityManifest | null;
  isEnabled?: boolean;
  lastSyncAt: string | null;
  lastHeartbeatAt: string | null;
  isProductionReady: boolean;
  circuitBreakerTripped: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * 2. ZtnaApplication (Private Application Registry)
 * Private resources protected by Zero Trust policies. Extends CMDB asset.
 */
export interface ZtnaApplication {
  id: string;
  tenantId: string;
  assetId?: string; // Foreign key to shared CMDB asset
  name: string;
  description: string;
  resourceType: ZtnaResourceType;
  environment: 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT' | 'DISASTER_RECOVERY';
  internalHostOrIp: string;
  internalPort: number;
  protocol: 'HTTPS' | 'HTTP' | 'TCP' | 'SSH' | 'RDP' | 'TLS';
  externalAliasUrl?: string;
  sensitivity: ZtnaSensitivityLevel;
  dataClassification: ZtnaDataClassification;
  businessOwner: string;
  technicalOwner: string;
  department: string;
  providerConnectionId: string;
  assignedConnectorIds: string[];
  requiredIdentityAssurance: 'STANDARD' | 'MFA_REQUIRED' | 'FIDO2_PASSKEY' | 'HARDWARE_TOKEN';
  requiredDevicePostureProfileId: string;
  approvedGroupIds: string[];
  enforcementStatus: 'FULLY_PROTECTED' | 'MONITORING_ONLY' | 'NOT_ENFORCED' | 'DEGRADED' | 'UNVERIFIED';
  lastHealthCheckAt: string | null;
  healthCheckResult: 'HEALTHY' | 'UNHEALTHY' | 'TIMEOUT' | 'NOT_CONNECTED' | 'UNKNOWN';
  createdAt: string;
  updatedAt: string;
}

/**
 * 3. ZtnaConnector (Gateway & Connector Management)
 * Deployed lightweight reverse-tunnel agent or cloud gateway.
 */
export interface ZtnaConnector {
  id: string;
  tenantId: string;
  providerConnectionId: string;
  name: string;
  version: string;
  deploymentLocation: string; // e.g., "AWS ap-southeast-1 VPC", "On-Premises SG DC"
  hostPlatform: 'LINUX_CONTAINER' | 'KUBERNETES_DAEMONSET' | 'WINDOWS_SERVER';
  status: 'PENDING_ENROLLMENT' | 'ONLINE' | 'OFFLINE' | 'DEGRADED' | 'REVOKED';
  outboundIpAddress: string | null;
  isMutualTlsActive: boolean;
  certificateThumbprint: string | null;
  certificateExpiresAt: string | null;
  lastHeartbeatAt: string | null;
  activeWorkloadCount: number;
  cpuUtilizationPercent: number | null;
  memoryUtilizationPercent: number | null;
  redundancyGroupId?: string;
  enrolledBy: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 4. ZtnaIdentityLink
 * Binds a shared SKANDA user to an external IdP object with authentication signals.
 */
export interface ZtnaIdentityLink {
  id: string;
  tenantId: string;
  userId: string; // Foreign key to shared SKANDA User
  userEmail: string;
  idpProvider: 'ENTRA_ID' | 'OKTA' | 'GOOGLE_WORKSPACE' | 'GENERIC_OIDC';
  externalSubjectId: string; // Immutable Object ID from IdP
  accountStatus: 'ACTIVE' | 'DISABLED' | 'SUSPENDED' | 'TERMINATED';
  mfaEnrolled: boolean;
  mfaMethods: string[];
  lastAuthenticationAt: string | null;
  /** Where this identity record came from (e.g. IDP_SYNC, MANUAL_API, LEGACY_UNVERIFIED). */
  recordSource?: string;
  currentRiskScore: number; // 0 - 100
  identityRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  identityRiskReasons: string[];
  assignedRoles: string[];
  groups: string[];
  isPrivileged: boolean;
  updatedAt: string;
}

/**
 * 5. DevicePostureRecord
 * Cryptographically attested posture snapshot for an endpoint device.
 */
export interface DevicePostureRecord {
  id: string;
  tenantId: string;
  deviceId: string;
  hardwareSerial: string;
  userId: string;
  deviceHostname: string;
  osName: 'MACOS' | 'WINDOWS' | 'LINUX' | 'IOS' | 'ANDROID';
  osVersion: string;
  deviceType: 'CORPORATE_MANAGED' | 'BYOD' | 'THIRD_PARTY_CONTRACTOR';
  telemetrySource: 'MICROSOFT_INTUNE' | 'DEFENDER_FOR_ENDPOINT' | 'CROWDSTRIKE_FALCON' | 'AIRWATCH_WORKSPACE_ONE';
  sourceAttestationTimestamp: string;
  freshnessTtlSeconds: number; // e.g., 3600s
  isStale: boolean;
  isEncrypted: boolean;
  endpointProtectionActive: boolean;
  edrAgentVersion: string | null;
  edrDefinitionFresh: boolean;
  patchLevelDaysOld: number | null;
  jailbrokenOrRooted: boolean;
  postureStatus: DevicePostureStatus;
  /** Provenance of the posture record: MDM/EDR integration, manual API submission, or legacy unverified row. */
  recordSource?: 'MDM_EDR_INTEGRATION' | 'MANUAL_API_SUBMISSION' | 'LEGACY_UNVERIFIED';
  submittedBy?: string;
  failedConditions: string[];
  createdAt: string;
  updatedAt: string;
}

/**
 * 6. ZtnaPolicy & ZtnaPolicyVersion (NIST SP 800-207 Policy Engine)
 */
export interface ZtnaPolicyRule {
  ruleId: string;
  name: string;
  description: string;
  priority: number;
  effect: 'ALLOW' | 'DENY' | 'ALLOW_RESTRICTED' | 'STEP_UP_AUTHENTICATION';
  conditions: {
    requiredAssuranceLevels?: string[];
    allowedUserGroups?: string[];
    disallowedUserGroups?: string[];
    allowedCountries?: string[];
    disallowedCountries?: string[];
    allowedIpRanges?: string[];
    maxIdentityRiskScore?: number;
    requireCorporateManagedDevice?: boolean;
    requireDiskEncryption?: boolean;
    requireActiveEdr?: boolean;
    maxPatchAgeDays?: number;
    maxSessionDurationHours?: number;
  };
  obligations?: {
    enforceMfaStepUp?: boolean;
    enforceReadOnly?: boolean;
    maxSessionDurationMinutes?: number;
    requireContinuousPostureRecheck?: boolean;
    requireAuditSessionRecording?: boolean;
  };
}

export interface ZtnaPolicy {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  applicationIds: string[]; // Protected applications bound to this policy
  currentVersion: number;
  /**
   * Lifecycle stage of `currentVersion`: DRAFT → SIMULATE → MONITOR (shadow) → ENFORCE → RETIRED.
   * Legacy values: PUBLISHED (= ENFORCE), IN_REVIEW (= DRAFT), ARCHIVED (= RETIRED).
   */
  status: ZtnaPolicyStatus;
  /** Version currently enforced (may be older than currentVersion while a new version is rolled out). */
  enforcedVersion?: number | null;
  /** Expected outcomes that must pass before promotion to MONITOR / ENFORCE. */
  testCases?: ZtnaPolicyTestCase[];
  ruleCombiningAlgorithm: 'DENY_OVERRIDES' | 'FIRST_APPLICABLE' | 'STRICT_AFFIRMATIVE';
  authorUserId: string;
  publishedByUserId?: string;
  publishedAt?: string;
  hashSignature: string;
  rules: ZtnaPolicyRule[];
  authorEmail?: string;
  publishedByEmail?: string;
  /** True for rows created before rules were persisted; such policies are never evaluated. */
  legacyUnverified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ZtnaPolicyStatus = 'DRAFT' | 'SIMULATE' | 'MONITOR' | 'ENFORCE' | 'RETIRED' | 'IN_REVIEW' | 'PUBLISHED' | 'ARCHIVED';

export interface ZtnaPolicyTestCase {
  id: string;
  name: string;
  request: { userId: string; applicationId: string; deviceId?: string; sourceIp?: string; country?: string };
  expectedDecision: ZtnaDecisionType;
}

export interface ZtnaPolicyTestResult {
  testCaseId: string;
  name: string;
  expectedDecision: ZtnaDecisionType;
  actualDecision: ZtnaDecisionType;
  passed: boolean;
  reasons: string[];
}

export interface ZtnaPolicyLintFinding {
  severity: 'ERROR' | 'WARNING';
  code: 'EMPTY_RULES' | 'CONFLICTING_RULES' | 'DUPLICATE_RULES' | 'UNREACHABLE_RULE' | 'OVERLY_BROAD_ALLOW' | 'HIGH_SENSITIVITY_MISSING_DEVICE' | 'HIGH_SENSITIVITY_MISSING_MFA' | 'UNKNOWN_APPLICATION' | 'WILDCARD_TARGET' | 'NO_TEST_CASES';
  ruleId?: string;
  message: string;
}

export interface ZtnaPolicyTransition {
  id: string;
  tenantId: string;
  policyId: string;
  version: number;
  fromStatus: ZtnaPolicyStatus;
  toStatus: ZtnaPolicyStatus | 'ROLLBACK';
  actorUserId: string;
  actorEmail: string;
  reason: string;
  at: string;
  evidence?: { lintErrors: number; lintWarnings: number; testsPassed: number; testsTotal: number; hash: string; rolledBackToVersion?: number };
}

export interface ZtnaPolicyVersion {
  id: string;
  policyId: string;
  tenantId: string;
  versionNumber: number;
  rules: ZtnaPolicyRule[];
  ruleCombiningAlgorithm: string;
  publishedByUserId: string;
  publishedAt: string;
  hashSignature: string;
  changeSummary: string;
}

/**
 * 7. ZtnaPolicyException
 * Explicit, auditable, time-boxed exemption to a policy condition.
 */
export interface ZtnaPolicyException {
  id: string;
  tenantId: string;
  policyId: string;
  applicationId: string;
  targetUserId: string;
  exemptionReason: string;
  businessJustification: string;
  allowedExemptions: string[]; // e.g. ["BYOD_ALLOWED", "TEMPORARY_GEO_EXEMPTION"]
  approvedByUserId: string;
  startsAt: string;
  expiresAt: string;
  isExpired: boolean;
  isRevoked: boolean;
  revokedAt?: string;
  createdAt: string;
}

/**
 * 8. ZtnaAccessDecision (NIST SP 800-207 Decision Record)
 */
export interface ZtnaAccessDecision {
  decisionId: string;
  correlationId: string;
  tenantId: string;
  subjectUserId: string;
  deviceId?: string;
  applicationId: string;
  policyId: string;
  policyVersion: number;
  engineVersion: string;
  decision: ZtnaDecisionType;
  obligations: Record<string, any>;
  reasons: string[];
  machineReadableCode: string;
  evaluatedContext: {
    identity: {
      email: string;
      riskLevel: string;
      mfaVerified: boolean;
      groups: string[];
    };
    device: {
      postureStatus: DevicePostureStatus;
      isEncrypted: boolean;
      edrActive: boolean;
      freshnessSeconds: number;
    };
    network: {
      sourceIp: string;
      country: string;
      networkTrustLevel: 'TRUSTED_CORP' | 'BRANCH_OFFICE' | 'PUBLIC_INTERNET' | 'ANOMALOUS_GEO' | 'UNCLASSIFIED';
    };
    sessionDurationHours?: number;
  };
  /** Deterministic, attribute-level decision trace (what was evaluated, from where, how fresh, pass/fail). */
  trace?: ZtnaDecisionTraceEntry[];
  isSimulation?: boolean;
  /** Original request attributes (used by what-if replay). */
  request?: { userId: string; applicationId: string; deviceId?: string; sourceIp?: string; country?: string };
  /** MONITOR-stage policies evaluated in shadow mode: logged, never enforced. */
  shadowEvaluations?: Array<{ policyId: string; version: number; decision: ZtnaDecisionType; differsFromEnforced: boolean }>;
  /** P1 item 7 (record schema v2): structured reasons emitted by the PDP, one per textual reason. */
  reasonDetails?: ZtnaDecisionReasonDetail[];
  /** P1 item 7: minimized evaluation inputs recorded at decision time (enables REPLAY_AS_RECORDED). */
  inputSnapshot?: ZtnaDecisionInputSnapshot;
  /** SHA-256 of the canonical inputSnapshot. */
  inputDigest?: string;
  /** P1 item 7: the enforced policy set the PDP evaluated (version + content hash per policy). */
  policySet?: ZtnaDecisionPolicySetRef[];
  /** Identifier of the PDP combining algorithm. */
  combiningAlgorithm?: string;
  /** Decision record schema version (absent = 1, pre-item-7). */
  recordSchemaVersion?: number;
  evaluationLatencyMs: number;
  evaluatedAt: string;
  expiresAt: string;
}

/** P1 item 7 — one structured reason as emitted by the PDP. `text` is the exact recorded reason string. */
export interface ZtnaDecisionReasonDetail {
  code: string;
  /** Outcome this reason contributed (the final decision is the most restrictive of all contributions). */
  outcome: ZtnaDecisionType;
  params: Record<string, string | number | boolean | null>;
  text: string;
}

/** P1 item 7 — minimized, classified evaluation inputs. No tokens, credentials, session material or e-mail. */
export interface ZtnaDecisionInputSnapshot {
  schemaVersion: 1;
  identity: null | {
    userId: string;
    accountStatus: string;
    identityRiskLevel: string;
    currentRiskScore: number | null;
    groups: string[];
    /** Directory enrolment flag — NOT session-level MFA verification. */
    mfaEnrolled: boolean | null;
    source: string;
    observedAt: string | null;
  };
  application: null | { id: string; sensitivity: string; observedAt: string | null };
  device: null | {
    deviceId: string;
    ownerUserId: string | null;
    deviceType: string | null;
    postureStatus: string;
    isEncrypted: boolean | null;
    edrActive: boolean | null;
    patchLevelDaysOld: number | null;
    failedConditions: string[];
    telemetrySource: string;
    recordSource: string | null;
    attestedAt: string;
    freshnessTtlSeconds: number;
    freshnessSeconds: number | null;
  };
  network: { sourceIp: string | null; country: string | null };
}

/** P1 item 7 — one policy of the enforced set at decision time. */
export interface ZtnaDecisionPolicySetRef {
  policyId: string;
  name: string;
  version: number;
  contentHash: string;
  algorithm: string;
  applicable: boolean;
  ruleIds: string[];
}

export interface ZtnaDecisionTraceEntry {
  step: 'BASELINE' | 'POLICY_RULE' | 'COMBINING';
  attribute: string;
  value: string | number | boolean | null;
  source: string;
  observedAt: string | null;
  freshnessSeconds: number | null;
  result: 'PASS' | 'FAIL' | 'NOT_EVALUATED' | 'INFO';
  detail: string;
  policyId?: string;
  ruleId?: string;
}

/**
 * 9. ZtnaSession (Active Sessions Management)
 */
export interface ZtnaSession {
  id: string;
  tenantId: string;
  subjectUserId: string;
  subjectUserEmail: string;
  applicationId: string;
  applicationName: string;
  providerType: ZtnaProviderType;
  externalProviderSessionId: string;
  deviceId?: string;
  deviceHostname?: string;
  sourceIp: string;
  sourceCountry: string;
  state: ZtnaSessionState;
  authMethod: string;
  mfaVerified: boolean;
  startedAt: string;
  lastActivityAt: string;
  expiresAt: string;
  sessionRiskScore: number; // 0 - 100
  sessionRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  lastEvaluatedAt: string;
  enforcementStatus: ZtnaEnforcementStatus;
  enforcementFailureReason?: string;
  enforcementActionId?: string;
  createdAt: string;
  updatedAt?: string;
}

/**
 * 10. ZtnaEnforcementAction
 * Audit record of Policy Administrator commands sent to PEPs.
 */
export interface ZtnaEnforcementAction {
  actionId: string;
  correlationId: string;
  tenantId: string;
  sessionId?: string;
  subjectUserId: string;
  applicationId?: string;
  providerType: ZtnaProviderType;
  actionType: ZtnaEnforcementActionType;
  initiatedBy: string; // System automated (CAE) or Admin User ID
  mandatoryReason: string;
  requestedAt: string;
  confirmedAt?: string;
  status: ZtnaEnforcementStatus;
  httpStatusCode?: number;
  rawProviderResponse?: Record<string, any>;
  errorMessage?: string;
  /** Latency instrumentation (ISO timestamps). eventReceivedAt is set when the action was triggered by an event. */
  eventReceivedAt?: string;
  decidedAt?: string;
  providerAcknowledgedAt?: string;
  confirmationMethod?: 'PROVIDER_SYNCHRONOUS' | 'FOLLOW_UP_READ' | 'PROVIDER_CALLBACK' | 'NONE';
  updatedAt?: string;
}

export interface ZtnaDriftFinding {
  id: string;
  tenantId: string;
  findingType: 'REVOCATION_UNCONFIRMED_TIMEOUT' | 'REVOKED_IN_SKANDA_ACTIVE_AT_PROVIDER' | 'UNKNOWN_PROVIDER_SESSION' | 'PROVIDER_STATE_UNAVAILABLE';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  sessionId?: string;
  enforcementActionId?: string;
  providerType?: ZtnaProviderType;
  detail: string;
  detectedAt: string;
  status: 'OPEN' | 'RESOLVED';
}

/**
 * 11. ZtnaAccessRequest & ZtnaAccessGrant (JIT Third-Party Access)
 */
export interface ZtnaAccessRequest {
  id: string;
  tenantId: string;
  requestNumber: string;
  applicantUserId: string;
  applicantEmail: string;
  applicantType: 'EMPLOYEE' | 'CONTRACTOR' | 'VENDOR' | 'AUDITOR' | string;
  sponsorUserId?: string | null;
  sponsorEmail?: string | null;
  targetApplicationId: string;
  targetApplicationName: string;
  justification: string;
  requestedDurationHours: number;
  devicePostureRequired: boolean;
  status: ZtnaAccessRequestStatus;
  requestedAt: string;
  sponsorApprovedBy?: string | null;
  sponsorApprovedAt?: string | null;
  securityApprovedBy?: string | null;
  securityApprovedAt?: string | null;
  /** Legacy fields kept for backwards compatibility with existing UI. */
  approvedBy?: string | null;
  approvedAt?: string | null;
  rejectedBy?: string | null;
  rejectionReason?: string | null;
  expiresAt?: string | null;
  providerSyncStatus?: 'NOT_PROVISIONED_UNSUPPORTED' | 'SYNC_PENDING' | 'PROVISIONED' | 'FAILED' | string;
  createdAt: string;
  updatedAt: string;
}

export type ZtnaJitGrant = ZtnaAccessGrant;

export interface ZtnaAccessGrant {
  id: string;
  requestId: string;
  tenantId: string;
  userId: string;
  applicationId: string;
  providerConnectionId: string;
  startsAt: string;
  expiresAt: string;
  isExpired: boolean;
  revocationConfirmedAt?: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  createdAt: string;
}

/**
 * 12. ZtnaSecurityEvent (Security Event Pipeline & CAE Triggers)
 */
export type ZtnaEventType =
  | 'USER_TERMINATED'
  | 'USER_ACCOUNT_DISABLED'
  | 'MFA_REVOKED'
  | 'DEVICE_NON_COMPLIANT'
  | 'DEVICE_EDR_COMPROMISED'
  | 'IDENTITY_RISK_ELEVATED'
  | 'IMPOSSIBLE_TRAVEL_DETECTED'
  | 'RESOURCE_SENSITIVITY_ELEVATED'
  | 'POLICY_UPDATED'
  | 'PEP_SESSION_TERMINATED_EXTERNALLY'
  | 'ADMIN_EMERGENCY_REVOCATION'
  | 'JIT_GRANT_EXPIRED';

export interface ZtnaSecurityEvent {
  eventId: string;
  tenantId: string;
  idempotencyKey: string;
  eventType: ZtnaEventType;
  subjectUserId?: string;
  deviceId?: string;
  applicationId?: string;
  sessionId?: string;
  severity: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  source: string;
  timestamp: string;
  signatureVerified: boolean;
  payload: Record<string, any>;
  processed: boolean;
  continuousAccessEvaluationResult?: {
    actionRequired: boolean;
    actionType?: ZtnaEnforcementActionType;
    enforcementStatus?: ZtnaEnforcementStatus;
    affectedSessionIds: string[];
    evaluatedAt: string;
  };
}

/**
 * 13. ZtnaControlEvidenceLink (GRC Framework Mapping)
 */
export interface ZtnaControlEvidenceLink {
  id: string;
  tenantId: string;
  controlCode: string; // e.g. "A.5.15", "A.8.20", "NIST-AC-2", "SOC2-CC6.1"
  frameworkCode: 'ISO_27001_2022' | 'NIST_SP_800_207' | 'CISA_ZTMM_V2' | 'SOC_2' | 'PCI_DSS_V4' | 'DPDP_ACT_2023';
  capability: string;
  sourceEventIds: string[];
  auditEvidenceSummary: string;
  verifiedAt: string;
  collectionMethod: 'AUTOMATED_ZTNA_LEDGER';
}

/**
 * 14. ZtnaOverviewKpis
 */
export interface ZtnaOverviewKpis {
  protectedApplications: number;
  activeSessions: number;
  activeUsers: number;
  verifiedDevices: number;
  untrustedDevices: number;
  accessRequests24h: number;
  grantedRequests24h: number;
  deniedRequests24h: number;
  /** HIGH/CRITICAL security events received in the last 24h. */
  highRiskAttempts24h: number;
  /** null = incident module not connected to ZTNA (no data). */
  activeSecurityIncidents: number | null;
  connectedGateways: number;
  /** DENY decisions recorded in the last 24h. */
  policyViolations24h: number;
  /** null when no (non-simulated) decisions were recorded in the last 24h. */
  p95EvaluationLatencyMs: number | null;
  decisionsMeasured24h?: number;
  computedAt?: string;
}
