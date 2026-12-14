/**
 * SKANDA UCME: Governed Control Library Import Engine Domain Types
 * Stage UCME-1D-1
 *
 * Implements the 12-state governed import lifecycle and 12 distinct domain entities.
 */

export type AuditActorRole = string;

export type ImportJobScope = 'GLOBAL' | 'TENANT';

export type ImportTargetEntity =
  | 'BUSINESS_ACTIVITIES'
  | 'UNIFIED_CONTROLS'
  | 'ACTIVITY_ASSOCIATIONS'
  | 'FRAMEWORK_MAPPINGS'
  | 'FRAMEWORK_REQUIREMENTS';

export type ImportJobState =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'SOURCE_VERIFICATION'
  | 'VALIDATING'
  | 'VALIDATION_FAILED'
  | 'VALIDATED'
  | 'DUPLICATE_REVIEW'
  | 'CONFLICT_REVIEW'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED';

export type ScanStatus = 'NOT_SCANNED' | 'CLEAN' | 'INFECTED' | 'ERROR';

export type LicenceClass =
  | 'PUBLIC_DOMAIN'
  | 'STATUTORY_PROTECTED'
  | 'RESTRICTED_COMMERCIAL'
  | 'IDENTIFIERS_ONLY'
  | 'PARAPHRASE_ONLY';

export type VerificationStatus =
  | 'PENDING_VALIDATION'
  | 'RECOMMENDED'
  | 'REVIEWED'
  | 'VERIFIED';

export type ConflictResolutionDecision =
  | 'KEEP_EXISTING'
  | 'SUPERSEDE_WITH_NEW_VERSION'
  | 'SKIP_RECORD';

export interface ProvenanceMetadata {
  sourceOrganization: string;
  sourceType: string;
  sourceDocumentName: string;
  sourceVersion?: string;
  publicationDate?: string;
  sourceUrl?: string;
  importingUser: string;
  timestamp: string;
  rawFileSha256: string;
  licenceClassification: LicenceClass;
  authoringMethod: 'MANUAL_ENTRY' | 'CSV_INGEST' | 'JSON_INGEST' | 'AI_ASSISTED_ENGINEERING' | 'SKANDA_AUTHORED';
  verificationStatus: VerificationStatus;
  verificationMethod?: 'OFFICIAL_MACHINE_READABLE' | 'LICENSED_HUMAN_ATTESTATION' | 'UNVERIFIED';
}

// 1. Import Job: The unit of governance
export interface ImportJob {
  id: string;
  scope: ImportJobScope;
  tenantId?: string | null;
  targetEntity: ImportTargetEntity;
  fileName: string;
  fileSizeBytes: number;
  rawFileHash: string;
  targetCatalogueVersion: string;
  currentState: ImportJobState;
  currentRevision: number;
  rowVersion: number;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  approvalHash?: string;
  approvalExpiresAt?: string;
  publishedAt?: string;
  rejectionReason?: string;
  rejectionCode?: string;
  compensationJobId?: string;
}

// 2. Import Source: Uploaded file or declared source
export interface ImportSource {
  id: string;
  jobId: string;
  originalFileName: string;
  detectedMimeType: string;
  fileSizeBytes: number;
  rawSha256: string;
  storageRef: string;
  scanStatus: ScanStatus;
  scanDetails?: string;
  provenance: ProvenanceMetadata;
  createdAt: string;
}

// 3. Import Batch: Immutable revision of job content
export interface ImportBatch {
  id: string;
  jobId: string;
  revisionNumber: number;
  canonicalContentHash: string;
  recordCount: number;
  validRecordCount: number;
  errorRecordCount: number;
  baseCatalogueVersion: string;
  manifest: Record<string, any>;
  createdAt: string;
  isImmutable: boolean;
}

// 4. Import Record: One row in a revision
export interface ImportRecord {
  id: string;
  jobId: string;
  batchRevision: number;
  recordIndex: number;
  externalKey: string;
  entityType: ImportTargetEntity;
  rawPayload: Record<string, any>;
  normalizedPayload: Record<string, any>;
  validationStatus: 'PENDING' | 'VALID' | 'INVALID' | 'DUPLICATE' | 'CONFLICT' | 'SKIPPED';
  conflictResolution?: ConflictResolutionDecision;
  createdAt: string;
}

// 5. Validation Result: Per record, per rule, per revision
export interface ValidationResult {
  id: string;
  jobId: string;
  batchRevision: number;
  recordIndex: number;
  ruleId: string;
  ruleVersion: string;
  severity: 'BLOCKING' | 'WARNING' | 'INFO';
  field: string;
  message: string;
  isBlocking: boolean;
}

// 6. Duplicate Detection Result
export interface DuplicateDetectionResult {
  id: string;
  jobId: string;
  batchRevision: number;
  incomingRecordIndex: number;
  incomingKey: string;
  matchedRecordId?: string;
  matchedKey: string;
  matchType: 'EXACT_IDENTIFIER' | 'EXACT_CONTENT_HASH' | 'FRAMEWORK_VERSION_REF' | 'LEXICAL_SIMILARITY';
  similarityScore?: number;
  algorithmVersion: string;
  isResolved: boolean;
  resolution?: ConflictResolutionDecision;
}

// 7. Conflict Resolution
export interface ConflictResolution {
  id: string;
  jobId: string;
  batchRevision: number;
  recordIndex: number;
  conflictType: 'EXISTING_KEY_DIFF_CONTENT' | 'CONCURRENT_BATCH' | 'TENANT_PINNED_VERSION' | 'RETIRED_RECORD' | 'CATALOGUE_ABSENT_REF';
  resolution: ConflictResolutionDecision;
  resolvedBy: string;
  resolvedAt: string;
  reason: string;
}

// 8. Review Decision: Reviewer batch-level recommendation
export interface ReviewDecision {
  id: string;
  jobId: string;
  batchRevision: number;
  reviewerId: string;
  reviewerRole: AuditActorRole;
  recommendation: 'RECOMMEND_APPROVAL' | 'REQUEST_CHANGES' | 'RECOMMEND_REJECTION';
  notes: string;
  reviewedAt: string;
}

// 9. Approval Decision: Four-eyes bound approval
export interface ApprovalDecision {
  id: string;
  jobId: string;
  batchRevision: number;
  approverId: string;
  approverRole: AuditActorRole;
  canonicalContentHash: string;
  baseCatalogueVersion: string;
  approvalExpiresAt: string;
  attestations: {
    contentReviewed: boolean;
    provenanceChecked: boolean;
    licenceClassConfirmed: boolean;
    independentlyAuthored: boolean;
  };
  approvedAt: string;
}

// 10. Publication Event: Result of committing a batch
export interface PublicationEvent {
  id: string;
  jobId: string;
  batchRevision: number;
  publishedBy: string;
  publishedAt: string;
  targetCatalogueVersion: string;
  createdRecordIds: string[];
  supersededRecordIds: string[];
  transactionHash: string;
  outcome: 'SUCCESS' | 'FAILED' | 'ROLLED_BACK';
  failureReason?: string;
}

// 11. Rollback or Compensation Record
export interface CompensationRecord {
  id: string;
  originalJobId: string;
  compensatingJobId: string;
  reason: string;
  initiatedBy: string;
  initiatedAt: string;
  retiredRecordIds: string[];
}

// 12. Author Set: Segregation of duties tracking
export interface AuthorSet {
  creatorId: string;
  uploaderId: string;
  editorIds: string[];
  submitterId?: string;
  resolverIds: string[];
}
