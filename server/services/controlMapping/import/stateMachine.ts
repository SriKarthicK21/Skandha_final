/**
 * SKANDA UCME: Import State Machine Engine
 * Stage UCME-1D-1
 *
 * Enforces the strict 12-state import lifecycle transition rules:
 * - Deterministic, single-source transition table
 * - Permission and system actor enforcement
 * - Guard condition validation
 * - Immutability of terminal states (PUBLISHED, REJECTED)
 * - Safe handling of lapsed approvals and corrected revisions
 */

import type { ImportJobState } from './types';

export interface StateTransitionDefinition {
  fromState: ImportJobState;
  toState: ImportJobState;
  trigger: string;
  isSystemTrigger: boolean;
  requiredPermission?: string;
  description: string;
}

export const PERMITTED_TRANSITIONS: StateTransitionDefinition[] = [
  // 1. DRAFT -> SUBMITTED (User submission)
  {
    fromState: 'DRAFT',
    toState: 'SUBMITTED',
    trigger: 'SUBMIT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:submit',
    description: 'Author submits draft package for source verification'
  },
  // 2. DRAFT -> REJECTED (Author withdrawal)
  {
    fromState: 'DRAFT',
    toState: 'REJECTED',
    trigger: 'WITHDRAW_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:withdraw',
    description: 'Author withdraws draft package'
  },
  // 3. SUBMITTED -> SOURCE_VERIFICATION (System worker starts verification)
  {
    fromState: 'SUBMITTED',
    toState: 'SOURCE_VERIFICATION',
    trigger: 'START_SOURCE_VERIFICATION',
    isSystemTrigger: true,
    description: 'Automated background worker initiates file and provenance verification'
  },
  // 4. SUBMITTED -> REJECTED (Reviewer rejection)
  {
    fromState: 'SUBMITTED',
    toState: 'REJECTED',
    trigger: 'REJECT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:reject',
    description: 'Authorized reviewer rejects submitted job'
  },
  // 5. SOURCE_VERIFICATION -> VALIDATING (Source verified clean)
  {
    fromState: 'SOURCE_VERIFICATION',
    toState: 'VALIDATING',
    trigger: 'SOURCE_VERIFIED',
    isSystemTrigger: true,
    description: 'Source integrity and provenance verified; begin rule validation'
  },
  // 6. SOURCE_VERIFICATION -> DRAFT (Correctable provenance gap)
  {
    fromState: 'SOURCE_VERIFICATION',
    toState: 'DRAFT',
    trigger: 'SOURCE_CORRECTABLE_GAP',
    isSystemTrigger: true,
    description: 'Provenance incomplete; returned to draft for revision'
  },
  // 7. SOURCE_VERIFICATION -> REJECTED (Uncorrectable source failure or unauthorized license)
  {
    fromState: 'SOURCE_VERIFICATION',
    toState: 'REJECTED',
    trigger: 'SOURCE_UNCORRECTABLE_FAIL',
    isSystemTrigger: true,
    description: 'Source document unauthorized or uncorrectable license mismatch'
  },
  // 8. VALIDATING -> VALIDATED (Validation clean, 0 blocking errors)
  {
    fromState: 'VALIDATING',
    toState: 'VALIDATED',
    trigger: 'VALIDATION_PASSED',
    isSystemTrigger: true,
    description: 'All deterministic validation rules passed with zero blocking errors'
  },
  // 9. VALIDATING -> VALIDATION_FAILED (One or more blocking validation errors)
  {
    fromState: 'VALIDATING',
    toState: 'VALIDATION_FAILED',
    trigger: 'VALIDATION_FAILED',
    isSystemTrigger: true,
    description: 'Blocking validation errors detected in record payload'
  },
  // 10. VALIDATING -> REJECTED (Admin rejection)
  {
    fromState: 'VALIDATING',
    toState: 'REJECTED',
    trigger: 'REJECT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:reject',
    description: 'Administrative abort during validation'
  },
  // 11. VALIDATION_FAILED -> DRAFT (Author creates corrected revision)
  {
    fromState: 'VALIDATION_FAILED',
    toState: 'DRAFT',
    trigger: 'CREATE_CORRECTED_REVISION',
    isSystemTrigger: false,
    requiredPermission: 'import:edit',
    description: 'Author spawns corrected revision N+1'
  },
  // 12. VALIDATION_FAILED -> REJECTED (Rejection or abandon)
  {
    fromState: 'VALIDATION_FAILED',
    toState: 'REJECTED',
    trigger: 'REJECT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:reject',
    description: 'Failed job rejected or abandoned'
  },
  // 13. VALIDATED -> DUPLICATE_REVIEW (Advance to duplicate detection)
  {
    fromState: 'VALIDATED',
    toState: 'DUPLICATE_REVIEW',
    trigger: 'START_DUPLICATE_REVIEW',
    isSystemTrigger: true,
    description: 'Initiate candidate duplicate detection against catalog'
  },
  // 14. VALIDATED -> REJECTED (Rejection)
  {
    fromState: 'VALIDATED',
    toState: 'REJECTED',
    trigger: 'REJECT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:reject',
    description: 'Validated job rejected by reviewer'
  },
  // 15. DUPLICATE_REVIEW -> CONFLICT_REVIEW (Duplicates resolved or zero candidates)
  {
    fromState: 'DUPLICATE_REVIEW',
    toState: 'CONFLICT_REVIEW',
    trigger: 'DUPLICATES_RESOLVED',
    isSystemTrigger: false,
    requiredPermission: 'import:resolve_conflicts',
    description: 'All duplicate candidates resolved; advance to catalog conflict check'
  },
  // 16. DUPLICATE_REVIEW -> REJECTED (Rejection)
  {
    fromState: 'DUPLICATE_REVIEW',
    toState: 'REJECTED',
    trigger: 'REJECT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:reject',
    description: 'Rejected during duplicate review'
  },
  // 17. CONFLICT_REVIEW -> PENDING_APPROVAL (Conflicts resolved or zero conflicts)
  {
    fromState: 'CONFLICT_REVIEW',
    toState: 'PENDING_APPROVAL',
    trigger: 'CONFLICTS_RESOLVED',
    isSystemTrigger: false,
    requiredPermission: 'import:resolve_conflicts',
    description: 'All conflicts resolved; batch queued for four-eyes approval'
  },
  // 18. CONFLICT_REVIEW -> REJECTED (Rejection)
  {
    fromState: 'CONFLICT_REVIEW',
    toState: 'REJECTED',
    trigger: 'REJECT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:reject',
    description: 'Rejected during conflict review'
  },
  // 19. PENDING_APPROVAL -> APPROVED (Four-Eyes Approval)
  {
    fromState: 'PENDING_APPROVAL',
    toState: 'APPROVED',
    trigger: 'APPROVE_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:approve',
    description: 'Independent authorized approver grants hash-bound approval'
  },
  // 20. PENDING_APPROVAL -> REJECTED (Approver Rejection)
  {
    fromState: 'PENDING_APPROVAL',
    toState: 'REJECTED',
    trigger: 'REJECT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:reject',
    description: 'Approver rejects import package'
  },
  // 21. APPROVED -> PUBLISHED (Publication to Master Catalogue)
  {
    fromState: 'APPROVED',
    toState: 'PUBLISHED',
    trigger: 'PUBLISH_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:publish',
    description: 'Batch committed atomically to catalogue as immutable version'
  },
  // 22. APPROVED -> PENDING_APPROVAL (Approval validity lapsed/expired)
  {
    fromState: 'APPROVED',
    toState: 'PENDING_APPROVAL',
    trigger: 'APPROVAL_LAPSED',
    isSystemTrigger: true,
    description: 'Approval TTL expired before publication; re-approval required'
  },
  // 23. APPROVED -> CONFLICT_REVIEW (Base catalogue version moved)
  {
    fromState: 'APPROVED',
    toState: 'CONFLICT_REVIEW',
    trigger: 'BASE_CATALOGUE_MOVED',
    isSystemTrigger: true,
    description: 'Target catalogue version mutated; re-review conflicts against new base'
  },
  // 24. APPROVED -> REJECTED (Rejection prior to publication)
  {
    fromState: 'APPROVED',
    toState: 'REJECTED',
    trigger: 'REJECT_JOB',
    isSystemTrigger: false,
    requiredPermission: 'import:reject',
    description: 'Approval revoked prior to commit'
  }
];

export class InvalidStateTransitionError extends Error {
  constructor(public fromState: ImportJobState, public toState: ImportJobState, public reason?: string) {
    super(`INVALID_STATE_TRANSITION: Cannot transition from '${fromState}' to '${toState}'. ${reason || ''}`.trim());
    this.name = 'InvalidStateTransitionError';
  }
}

/**
 * Checks whether a transition from fromState to toState is permitted by the state machine.
 */
export function isTransitionPermitted(fromState: ImportJobState, toState: ImportJobState): boolean {
  return PERMITTED_TRANSITIONS.some(t => t.fromState === fromState && t.toState === toState);
}

/**
 * Finds the definition for a specific state transition pair.
 */
export function getTransitionDefinition(fromState: ImportJobState, toState: ImportJobState): StateTransitionDefinition | undefined {
  return PERMITTED_TRANSITIONS.find(t => t.fromState === fromState && t.toState === toState);
}

/**
 * Asserts that a state transition is legal, throwing InvalidStateTransitionError if not.
 */
export function assertLegalTransition(fromState: ImportJobState, toState: ImportJobState, details?: string): StateTransitionDefinition {
  const def = getTransitionDefinition(fromState, toState);
  if (!def) {
    throw new InvalidStateTransitionError(fromState, toState, details);
  }
  return def;
}

/**
 * Evaluates whether an approval is still legally valid.
 */
export function isApprovalValid(approvalExpiresAt?: string, currentHash?: string, approvedHash?: string): { valid: boolean; reason?: string } {
  if (!approvalExpiresAt || !approvedHash) {
    return { valid: false, reason: 'MISSING_APPROVAL_DETAILS' };
  }

  if (new Date(approvalExpiresAt).getTime() <= Date.now()) {
    return { valid: false, reason: 'APPROVAL_EXPIRED' };
  }

  if (currentHash && currentHash !== approvedHash) {
    return { valid: false, reason: 'CONTENT_HASH_MISMATCH' };
  }

  return { valid: true };
}
