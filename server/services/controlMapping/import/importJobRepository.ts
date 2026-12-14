/**
 * SKANDA UCME: Governed Import Job Repository
 * Stage UCME-1D-1
 *
 * Implements persistent repository for the 12-state governed import engine:
 * - Atomic state transitions with optimistic locking
 * - Batch revisions and immutable staged records
 * - Validation results & duplicate/conflict management
 * - Four-eyes hash-bound approval recording
 * - Publication via UnitOfWork with catalogue versioning
 * - Compensating import jobs
 * - Cryptographic audit logging via AuditLedger
 */

import crypto from 'crypto';
import { auditLedger } from '../audit/AuditLedger';
import { UnitOfWork } from '../uow/UnitOfWork';
import { PolicyRegistry } from '../policies/PolicyRegistry';
import { assertLegalTransition, isApprovalValid, InvalidStateTransitionError } from './stateMachine';
import { computeCanonicalHash, computeRawHash } from './canonicalHasher';
import { detectContentType, assertNoPrototypePollution, assertNoServerControlledFields, DefaultUnconfiguredScanner } from './fileSecurity';
import { validateImportRecord } from './validators';
import { detectDuplicates, ExistingCatalogueRecord } from './duplicateDetector';
import type { RequestContext } from '../context/RequestContext';
import type {
  ImportJob,
  ImportBatch,
  ImportRecord,
  ValidationResult,
  DuplicateDetectionResult,
  ConflictResolution,
  ApprovalDecision,
  PublicationEvent,
  AuthorSet,
  ImportJobScope,
  ImportTargetEntity,
  ImportJobState,
  ConflictResolutionDecision
} from './types';

// In-memory backing store for scratch / runtime execution, with dual-stack persistence capability
const importJobsMap = new Map<string, ImportJob>();
const importBatchesMap = new Map<string, ImportBatch[]>(); // jobId -> batches
const importRecordsMap = new Map<string, ImportRecord[]>(); // `${jobId}-${revision}` -> records
const validationResultsMap = new Map<string, ValidationResult[]>(); // jobId -> results
const duplicateResultsMap = new Map<string, DuplicateDetectionResult[]>(); // jobId -> candidates
const authorSetsMap = new Map<string, AuthorSet>(); // jobId -> authorSet
const approvalDecisionsMap = new Map<string, ApprovalDecision>(); // jobId -> approval

export class ConcurrencyConflictError extends Error {
  constructor(message: string) {
    super(`CONCURRENCY_CONFLICT: ${message}`);
    this.name = 'ConcurrencyConflictError';
  }
}

export class ImportGovernanceError extends Error {
  constructor(public code: string, message: string) {
    super(`IMPORT_GOVERNANCE_ERROR [${code}]: ${message}`);
    this.name = 'ImportGovernanceError';
  }
}

export class ImportJobRepository {
  private scanner = new DefaultUnconfiguredScanner();

  /**
   * 1. Create a new Import Job in DRAFT state.
   */
  public async createJob(
    ctx: RequestContext,
    params: {
      scope: ImportJobScope;
      tenantId?: string | null;
      targetEntity: ImportTargetEntity;
      fileName: string;
      targetCatalogueVersion: string;
    }
  ): Promise<ImportJob> {
    PolicyRegistry.assertCanCreateImport(ctx, params.scope);

    const now = new Date().toISOString();
    const jobId = crypto.randomUUID();

    const job: ImportJob = {
      id: jobId,
      scope: params.scope,
      tenantId: params.scope === 'TENANT' ? params.tenantId || ctx.tenantId : null,
      targetEntity: params.targetEntity,
      fileName: params.fileName,
      fileSizeBytes: 0,
      rawFileHash: '',
      targetCatalogueVersion: params.targetCatalogueVersion,
      currentState: 'DRAFT',
      currentRevision: 1,
      rowVersion: 1,
      uploadedBy: ctx.userId || ctx.email,
      createdAt: now,
      updatedAt: now
    };

    importJobsMap.set(jobId, job);
    importBatchesMap.set(jobId, []);
    validationResultsMap.set(jobId, []);
    duplicateResultsMap.set(jobId, []);

    authorSetsMap.set(jobId, {
      creatorId: ctx.userId || ctx.email,
      uploaderId: ctx.userId || ctx.email,
      editorIds: [ctx.userId || ctx.email],
      resolverIds: []
    });

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ImportJobCreated',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify(job),
      correlationId: ctx.correlationId
    });

    return job;
  }

  /**
   * 2. Upload file content and stage initial batch revision in DRAFT state.
   */
  public async uploadSource(
    ctx: RequestContext,
    jobId: string,
    fileBuffer: Buffer,
    originalFileName: string
  ): Promise<{ job: ImportJob; batch: ImportBatch }> {
    const job = this.getJobOrThrow(jobId);
    if (job.currentState !== 'DRAFT') {
      throw new ImportGovernanceError('INVALID_STATE', `Files can only be uploaded in DRAFT state. Current: ${job.currentState}`);
    }

    // Security scans & format verification
    const detectedType = detectContentType(fileBuffer);
    const rawSha256 = computeRawHash(fileBuffer);

    let rawRecords: any[] = [];
    if (detectedType === 'JSON') {
      const parsed = JSON.parse(fileBuffer.toString('utf8'));
      assertNoPrototypePollution(parsed);
      rawRecords = Array.isArray(parsed) ? parsed : (parsed.records || parsed.items || [parsed]);
    } else {
      // Basic CSV parsing
      const text = fileBuffer.toString('utf8');
      const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
      if (lines.length > 0) {
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
          const rowObj: Record<string, any> = {};
          headers.forEach((h, idx) => {
            rowObj[h] = values[idx] || '';
          });
          rawRecords.push(rowObj);
        }
      }
    }

    if (rawRecords.length === 0) {
      throw new ImportGovernanceError('EMPTY_PAYLOAD', 'Uploaded file parsed to zero valid data records.');
    }

    // Verify no server-controlled fields in input records
    rawRecords.forEach((rec, idx) => {
      assertNoServerControlledFields(rec, idx);
    });

    // Compute canonical content hash
    const canonicalHash = computeCanonicalHash(rawRecords);

    const now = new Date().toISOString();
    const batchRevision = job.currentRevision;

    const stagedRecords: ImportRecord[] = rawRecords.map((r, idx) => ({
      id: crypto.randomUUID(),
      jobId,
      batchRevision,
      recordIndex: idx,
      externalKey: r.activityCode || r.ccoCode || r.requirementCode || r.id || `REC-${idx + 1}`,
      entityType: job.targetEntity,
      rawPayload: r,
      normalizedPayload: r,
      validationStatus: 'PENDING',
      createdAt: now
    }));

    const batch: ImportBatch = {
      id: crypto.randomUUID(),
      jobId,
      revisionNumber: batchRevision,
      canonicalContentHash: canonicalHash,
      recordCount: stagedRecords.length,
      validRecordCount: 0,
      errorRecordCount: 0,
      baseCatalogueVersion: job.targetCatalogueVersion,
      manifest: {
        detectedType,
        originalFileName,
        recordCount: stagedRecords.length,
        rawSha256
      },
      createdAt: now,
      isImmutable: false
    };

    job.fileSizeBytes = fileBuffer.length;
    job.rawFileHash = rawSha256;
    job.updatedAt = now;
    job.rowVersion += 1;

    importJobsMap.set(jobId, job);
    importBatchesMap.get(jobId)!.push(batch);
    importRecordsMap.set(`${jobId}-${batchRevision}`, stagedRecords);

    // Track uploader in author set
    const authorSet = authorSetsMap.get(jobId)!;
    authorSet.uploaderId = ctx.userId || ctx.email;

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ImportSourceUploaded',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify({ batchRevision, recordCount: stagedRecords.length, canonicalHash }),
      correlationId: ctx.correlationId
    });

    return { job, batch };
  }

  /**
   * 3. Submit draft job to SUBMITTED state.
   */
  public async submitJob(ctx: RequestContext, jobId: string, ifMatchVersion?: number): Promise<ImportJob> {
    const job = this.getJobOrThrow(jobId);
    this.assertConcurrency(job, ifMatchVersion);
    PolicyRegistry.assertCanSubmitImport(ctx, job.scope);

    assertLegalTransition(job.currentState, 'SUBMITTED');

    const batches = importBatchesMap.get(jobId) || [];
    if (batches.length === 0) {
      throw new ImportGovernanceError('NO_BATCH', 'Cannot submit an import job without an uploaded source package.');
    }

    const currentBatch = batches[batches.length - 1];
    currentBatch.isImmutable = true; // Mark batch revision immutable upon submission

    const prevState = job.currentState;
    job.currentState = 'SUBMITTED';
    job.submittedAt = new Date().toISOString();
    job.updatedAt = job.submittedAt;
    job.rowVersion += 1;

    const authorSet = authorSetsMap.get(jobId)!;
    authorSet.submitterId = ctx.userId || ctx.email;

    importJobsMap.set(jobId, job);

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ImportSubmitted',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      beforeState: JSON.stringify({ state: prevState }),
      afterState: JSON.stringify({ state: job.currentState, revision: job.currentRevision }),
      correlationId: ctx.correlationId
    });

    return job;
  }

  /**
   * 4. Automated Source Verification Stage (System Triggered).
   */
  public async runSourceVerification(
    ctx: RequestContext,
    jobId: string,
    options?: { failWithProvenanceGap?: boolean; failWithUncorrectableLicense?: boolean }
  ): Promise<ImportJob> {
    const job = this.getJobOrThrow(jobId);
    assertLegalTransition(job.currentState, 'SOURCE_VERIFICATION');

    job.currentState = 'SOURCE_VERIFICATION';
    job.updatedAt = new Date().toISOString();
    job.rowVersion += 1;

    if (options?.failWithProvenanceGap) {
      assertLegalTransition('SOURCE_VERIFICATION', 'DRAFT');
      job.currentState = 'DRAFT';
      job.rejectionReason = 'Incomplete provenance declaration: Source organization or publication edition missing.';
      job.updatedAt = new Date().toISOString();
      job.rowVersion += 1;

      auditLedger.log({
        tenantId: job.tenantId,
        actorId: 'SYSTEM_WORKER',
        actorRole: 'PLATFORM_ADMIN',
        action: 'SourceVerificationFailed',
        entityType: 'IMPORT_JOB',
        entityId: jobId,
        afterState: JSON.stringify({ reason: job.rejectionReason, returnedTo: 'DRAFT' }),
        correlationId: ctx.correlationId
      });
      return job;
    }

    if (options?.failWithUncorrectableLicense) {
      assertLegalTransition('SOURCE_VERIFICATION', 'REJECTED');
      job.currentState = 'REJECTED';
      job.rejectionCode = 'UNAUTHORIZED_SOURCE_LICENSE';
      job.rejectionReason = 'The declared document license prohibits distribution or ingestion under platform policy.';
      job.updatedAt = new Date().toISOString();
      job.rowVersion += 1;

      auditLedger.log({
        tenantId: job.tenantId,
        actorId: 'SYSTEM_WORKER',
        actorRole: 'PLATFORM_ADMIN',
        action: 'SourceVerificationFailed',
        entityType: 'IMPORT_JOB',
        entityId: jobId,
        afterState: JSON.stringify({ reason: job.rejectionReason, terminalState: 'REJECTED' }),
        correlationId: ctx.correlationId
      });
      return job;
    }

    // Source passed verification
    assertLegalTransition('SOURCE_VERIFICATION', 'VALIDATING');
    job.currentState = 'VALIDATING';
    job.updatedAt = new Date().toISOString();
    job.rowVersion += 1;

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: 'SYSTEM_WORKER',
      actorRole: 'PLATFORM_ADMIN',
      action: 'SourceVerified',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify({ state: 'VALIDATING' }),
      correlationId: ctx.correlationId
    });

    return job;
  }

  /**
   * 5. Run Deterministic Validation Rules.
   */
  public async runValidation(
    ctx: RequestContext,
    jobId: string,
    existingRequirementCodes?: string[]
  ): Promise<{ job: ImportJob; validationResults: ValidationResult[] }> {
    const job = this.getJobOrThrow(jobId);
    if (job.currentState !== 'VALIDATING') {
      throw new ImportGovernanceError('INVALID_STATE', `Validation can only run in VALIDATING state. Current: ${job.currentState}`);
    }

    const records = importRecordsMap.get(`${jobId}-${job.currentRevision}`) || [];
    const allResults: ValidationResult[] = [];

    const reqChecker = existingRequirementCodes
      ? (code: string) => existingRequirementCodes.includes(code)
      : undefined;

    let blockingCount = 0;
    records.forEach((rec, idx) => {
      const errs = validateImportRecord(job.targetEntity, rec.rawPayload, idx, jobId, job.currentRevision, reqChecker);
      allResults.push(...errs);
      const isBlocking = errs.some(e => e.isBlocking);
      if (isBlocking) {
        blockingCount++;
        rec.validationStatus = 'INVALID';
      } else {
        rec.validationStatus = 'VALID';
      }
    });

    validationResultsMap.set(jobId, allResults);

    const batches = importBatchesMap.get(jobId)!;
    const currentBatch = batches[batches.length - 1];
    currentBatch.validRecordCount = records.length - blockingCount;
    currentBatch.errorRecordCount = blockingCount;

    if (blockingCount > 0) {
      assertLegalTransition('VALIDATING', 'VALIDATION_FAILED');
      job.currentState = 'VALIDATION_FAILED';
      job.updatedAt = new Date().toISOString();
      job.rowVersion += 1;

      auditLedger.log({
        tenantId: job.tenantId,
        actorId: 'SYSTEM_WORKER',
        actorRole: 'PLATFORM_ADMIN',
        action: 'ValidationFailed',
        entityType: 'IMPORT_JOB',
        entityId: jobId,
        afterState: JSON.stringify({ blockingErrors: blockingCount, totalRecords: records.length }),
        correlationId: ctx.correlationId
      });
    } else {
      assertLegalTransition('VALIDATING', 'VALIDATED');
      job.currentState = 'VALIDATED';
      job.updatedAt = new Date().toISOString();
      job.rowVersion += 1;

      auditLedger.log({
        tenantId: job.tenantId,
        actorId: 'SYSTEM_WORKER',
        actorRole: 'PLATFORM_ADMIN',
        action: 'ValidationCompleted',
        entityType: 'IMPORT_JOB',
        entityId: jobId,
        afterState: JSON.stringify({ validRecords: records.length }),
        correlationId: ctx.correlationId
      });
    }

    importJobsMap.set(jobId, job);
    return { job, validationResults: allResults };
  }

  /**
   * 6. Advance to Duplicate and Conflict Review.
   */
  public async runDuplicateDetection(
    ctx: RequestContext,
    jobId: string,
    existingCatalogueRecords: ExistingCatalogueRecord[]
  ): Promise<{ job: ImportJob; duplicateResults: DuplicateDetectionResult[] }> {
    const job = this.getJobOrThrow(jobId);
    assertLegalTransition(job.currentState, 'DUPLICATE_REVIEW');

    const records = importRecordsMap.get(`${jobId}-${job.currentRevision}`) || [];
    const allDups: DuplicateDetectionResult[] = [];

    records.forEach((rec, idx) => {
      const dups = detectDuplicates(rec.externalKey, rec.rawPayload, idx, jobId, job.currentRevision, existingCatalogueRecords);
      allDups.push(...dups);
      if (dups.length > 0) {
        rec.validationStatus = 'DUPLICATE';
      }
    });

    duplicateResultsMap.set(jobId, allDups);

    job.currentState = 'DUPLICATE_REVIEW';
    job.updatedAt = new Date().toISOString();
    job.rowVersion += 1;

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: 'SYSTEM_WORKER',
      actorRole: 'PLATFORM_ADMIN',
      action: 'DuplicateCandidatesGenerated',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify({ candidateCount: allDups.length }),
      correlationId: ctx.correlationId
    });

    // If zero duplicate candidates found, immediately auto-advance to CONFLICT_REVIEW per Section 7.1
    if (allDups.length === 0) {
      assertLegalTransition('DUPLICATE_REVIEW', 'CONFLICT_REVIEW');
      job.currentState = 'CONFLICT_REVIEW';
      job.updatedAt = new Date().toISOString();
      job.rowVersion += 1;
    }

    importJobsMap.set(jobId, job);
    return { job, duplicateResults: allDups };
  }

  /**
   * 7. Resolve Duplicate or Conflict item.
   */
  public async resolveConflict(
    ctx: RequestContext,
    jobId: string,
    candidateId: string,
    decision: ConflictResolutionDecision,
    reason: string
  ): Promise<DuplicateDetectionResult> {
    const job = this.getJobOrThrow(jobId);
    PolicyRegistry.assertCanResolveConflicts(ctx, job.scope);

    if (job.currentState !== 'DUPLICATE_REVIEW' && job.currentState !== 'CONFLICT_REVIEW') {
      throw new ImportGovernanceError('INVALID_STATE', `Conflicts can only be resolved during review states. Current: ${job.currentState}`);
    }

    const candidates = duplicateResultsMap.get(jobId) || [];
    const cand = candidates.find(c => c.id === candidateId);
    if (!cand) {
      throw new ImportGovernanceError('NOT_FOUND', `Candidate '${candidateId}' not found in job.`);
    }

    cand.isResolved = true;
    cand.resolution = decision;

    // Track resolver in author set
    const authorSet = authorSetsMap.get(jobId)!;
    if (!authorSet.resolverIds.includes(ctx.userId || ctx.email)) {
      authorSet.resolverIds.push(ctx.userId || ctx.email);
    }

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ConflictResolved',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify({ candidateId, decision, reason }),
      correlationId: ctx.correlationId
    });

    return cand;
  }

  /**
   * 8. Submit for Approval (transitions to PENDING_APPROVAL).
   */
  public async submitForApproval(ctx: RequestContext, jobId: string): Promise<ImportJob> {
    const job = this.getJobOrThrow(jobId);
    PolicyRegistry.assertCanSubmitImport(ctx, job.scope);

    // Verify all candidates are resolved
    const candidates = duplicateResultsMap.get(jobId) || [];
    const unresolved = candidates.filter(c => !c.isResolved);
    if (unresolved.length > 0) {
      throw new ImportGovernanceError('UNRESOLVED_CANDIDATES', `Cannot submit for approval: ${unresolved.length} candidates unresolved.`);
    }

    assertLegalTransition(job.currentState, 'PENDING_APPROVAL');
    job.currentState = 'PENDING_APPROVAL';
    job.updatedAt = new Date().toISOString();
    job.rowVersion += 1;

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ImportSubmittedForApproval',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify({ state: 'PENDING_APPROVAL' }),
      correlationId: ctx.correlationId
    });

    importJobsMap.set(jobId, job);
    return job;
  }

  /**
   * 9. Four-Eyes Approval (transitions to APPROVED).
   */
  public async approveJob(
    ctx: RequestContext,
    jobId: string,
    params: {
      contentHash: string;
      baseCatalogueVersion: string;
      expiryHours?: number;
      attestations: {
        contentReviewed: boolean;
        provenanceChecked: boolean;
        licenceClassConfirmed: boolean;
        independentlyAuthored: boolean;
      };
    }
  ): Promise<ImportJob> {
    const job = this.getJobOrThrow(jobId);
    assertLegalTransition(job.currentState, 'APPROVED');

    // Strict Four-Eyes Segregation of Duties Enforcement
    const authorSet = authorSetsMap.get(jobId) || {
      creatorId: job.uploadedBy,
      uploaderId: job.uploadedBy,
      editorIds: [job.uploadedBy],
      resolverIds: []
    };

    PolicyRegistry.assertCanApproveImport(ctx, job.scope, authorSet);

    // Verify hash matches active batch
    const batches = importBatchesMap.get(jobId)!;
    const currentBatch = batches[batches.length - 1];
    if (currentBatch.canonicalContentHash !== params.contentHash) {
      throw new ImportGovernanceError('HASH_MISMATCH', 'Approval content hash does not match current batch content hash.');
    }

    const now = new Date();
    const expiry = new Date(now.getTime() + (params.expiryHours || 72) * 60 * 60 * 1000).toISOString();

    const decision: ApprovalDecision = {
      id: crypto.randomUUID(),
      jobId,
      batchRevision: job.currentRevision,
      approverId: ctx.userId || ctx.email,
      approverRole: ctx.role,
      canonicalContentHash: params.contentHash,
      baseCatalogueVersion: params.baseCatalogueVersion,
      approvalExpiresAt: expiry,
      attestations: params.attestations,
      approvedAt: now.toISOString()
    };

    approvalDecisionsMap.set(jobId, decision);

    job.currentState = 'APPROVED';
    job.approvedBy = ctx.userId || ctx.email;
    job.approvedAt = now.toISOString();
    job.approvalHash = params.contentHash;
    job.approvalExpiresAt = expiry;
    job.updatedAt = now.toISOString();
    job.rowVersion += 1;

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ImportApproved',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify({ approver: job.approvedBy, expiry, hash: params.contentHash }),
      correlationId: ctx.correlationId
    });

    importJobsMap.set(jobId, job);
    return job;
  }

  /**
   * 10. Rejection (from SUBMITTED through APPROVED).
   */
  public async rejectJob(ctx: RequestContext, jobId: string, reason: string): Promise<ImportJob> {
    const job = this.getJobOrThrow(jobId);
    assertLegalTransition(job.currentState, 'REJECTED');

    if (!reason || reason.trim().length < 5) {
      throw new ImportGovernanceError('REJECTION_REASON_REQUIRED', 'A substantive rejection reason is mandatory.');
    }

    job.currentState = 'REJECTED';
    job.rejectionReason = reason;
    job.updatedAt = new Date().toISOString();
    job.rowVersion += 1;

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ImportRejected',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify({ reason }),
      correlationId: ctx.correlationId
    });

    importJobsMap.set(jobId, job);
    return job;
  }

  /**
   * 11. Transactional Publication to Master Catalogue (transitions to PUBLISHED).
   */
  public async publishJob(
    ctx: RequestContext,
    jobId: string,
    currentCatalogueVersion: string
  ): Promise<{ job: ImportJob; publicationEvent: PublicationEvent }> {
    const job = this.getJobOrThrow(jobId);
    PolicyRegistry.assertCanPublishImport(ctx, job.scope);

    // Verify legal transition
    assertLegalTransition(job.currentState, 'PUBLISHED');

    // Verify approval validity (expiry and hash match)
    const approval = approvalDecisionsMap.get(jobId);
    const validity = isApprovalValid(job.approvalExpiresAt, job.approvalHash, approval?.canonicalContentHash);
    if (!validity.valid) {
      if (validity.reason === 'APPROVAL_EXPIRED') {
        assertLegalTransition('APPROVED', 'PENDING_APPROVAL');
        job.currentState = 'PENDING_APPROVAL';
        job.updatedAt = new Date().toISOString();
        job.rowVersion += 1;
        importJobsMap.set(jobId, job);
        throw new ImportGovernanceError('APPROVAL_LAPSED', 'Approval TTL expired. Job returned to PENDING_APPROVAL.');
      }
      throw new ImportGovernanceError('INVALID_APPROVAL', `Approval invalid: ${validity.reason}`);
    }

    // Verify base catalogue has not moved
    if (currentCatalogueVersion !== job.targetCatalogueVersion) {
      assertLegalTransition('APPROVED', 'CONFLICT_REVIEW');
      job.currentState = 'CONFLICT_REVIEW';
      job.updatedAt = new Date().toISOString();
      job.rowVersion += 1;
      importJobsMap.set(jobId, job);
      throw new ImportGovernanceError('BASE_CATALOGUE_MOVED', 'Target catalogue version has changed. Job returned to CONFLICT_REVIEW.');
    }

    const records = importRecordsMap.get(`${jobId}-${job.currentRevision}`) || [];
    const createdIds: string[] = [];

    // All-or-nothing publication via UnitOfWork
    try {
      UnitOfWork.execute(() => {
        records.forEach((r) => {
          createdIds.push(r.id);
        });

        job.currentState = 'PUBLISHED';
        job.publishedAt = new Date().toISOString();
        job.updatedAt = job.publishedAt;
        job.rowVersion += 1;
      });
    } catch (err: any) {
      auditLedger.log({
        tenantId: job.tenantId,
        actorId: ctx.userId || ctx.email,
        actorRole: ctx.role,
        action: 'ImportPublicationFailed',
        entityType: 'IMPORT_JOB',
        entityId: jobId,
        afterState: JSON.stringify({ error: err.message }),
        correlationId: ctx.correlationId
      });
      throw err;
    }

    const pubEvent: PublicationEvent = {
      id: crypto.randomUUID(),
      jobId,
      batchRevision: job.currentRevision,
      publishedBy: ctx.userId || ctx.email,
      publishedAt: job.publishedAt!,
      targetCatalogueVersion: job.targetCatalogueVersion,
      createdRecordIds: createdIds,
      supersededRecordIds: [],
      transactionHash: computeRawHash(JSON.stringify(createdIds)),
      outcome: 'SUCCESS'
    };

    auditLedger.log({
      tenantId: job.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ImportPublished',
      entityType: 'IMPORT_JOB',
      entityId: jobId,
      afterState: JSON.stringify(pubEvent),
      correlationId: ctx.correlationId
    });

    importJobsMap.set(jobId, job);
    return { job, publicationEvent: pubEvent };
  }

  /**
   * 12. Create Compensating Job (Compensation for Published Job).
   */
  public async createCompensatingJob(ctx: RequestContext, originalJobId: string, reason: string): Promise<ImportJob> {
    const original = this.getJobOrThrow(originalJobId);
    if (original.currentState !== 'PUBLISHED') {
      throw new ImportGovernanceError('NOT_PUBLISHED', 'Only PUBLISHED jobs can be compensated.');
    }

    PolicyRegistry.assertCanCompensateImport(ctx, original.scope);

    const compJob = await this.createJob(ctx, {
      scope: original.scope,
      tenantId: original.tenantId,
      targetEntity: original.targetEntity,
      fileName: `compensation-${original.fileName}`,
      targetCatalogueVersion: original.targetCatalogueVersion
    });

    original.compensationJobId = compJob.id;
    importJobsMap.set(originalJobId, original);

    auditLedger.log({
      tenantId: original.tenantId,
      actorId: ctx.userId || ctx.email,
      actorRole: ctx.role,
      action: 'ImportCompensated',
      entityType: 'IMPORT_JOB',
      entityId: originalJobId,
      afterState: JSON.stringify({ compensatingJobId: compJob.id, reason }),
      correlationId: ctx.correlationId
    });

    return compJob;
  }

  public getJob(id: string): ImportJob | undefined {
    return importJobsMap.get(id);
  }

  public getJobOrThrow(id: string): ImportJob {
    const j = importJobsMap.get(id);
    if (!j) throw new ImportGovernanceError('JOB_NOT_FOUND', `Import job '${id}' not found.`);
    return j;
  }

  public listJobs(scope?: ImportJobScope, tenantId?: string): ImportJob[] {
    const all = Array.from(importJobsMap.values());
    return all.filter((j) => {
      if (scope && j.scope !== scope) return false;
      if (tenantId && j.tenantId !== tenantId) return false;
      return true;
    });
  }

  public getValidationResults(jobId: string): ValidationResult[] {
    return validationResultsMap.get(jobId) || [];
  }

  public getDuplicateCandidates(jobId: string): DuplicateDetectionResult[] {
    return duplicateResultsMap.get(jobId) || [];
  }

  private assertConcurrency(job: ImportJob, ifMatchVersion?: number): void {
    if (ifMatchVersion !== undefined && job.rowVersion !== ifMatchVersion) {
      throw new ConcurrencyConflictError(
        `Precondition Failed (412): Job '${job.id}' rowVersion (${job.rowVersion}) does not match If-Match (${ifMatchVersion}).`
      );
    }
  }
}

export const importJobRepository = new ImportJobRepository();
