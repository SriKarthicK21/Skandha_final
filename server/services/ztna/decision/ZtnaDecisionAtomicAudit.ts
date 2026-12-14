// ============================================================================
// SKANDA ZTNA — ATOMIC AUDIT HELPERS FOR DECISION INTELLIGENCE (finding Z7P-F-11)
// Path: server/services/ztna/decision/ZtnaDecisionAtomicAudit.ts
//
// Item 7 writes (explanations, replays) must append exactly one audit-ledger entry per
// logical operation. The durable ledger appends in its own BEGIN IMMEDIATE transaction, so a
// transaction around the caller cannot make "check + insert + append" atomic. When the
// platform audit service offers an in-transaction hook, Item 7 runs its idempotency check and
// row insert inside the ledger's write transaction (one connection); SQLite serializes write
// transactions across processes on one host, so a losing worker sees the committed row and
// aborts before anything is appended.
// Guarantee scope: effectively once per logical key, SQLite (WAL) on a single host, any number
// of processes sharing the database file. Not a distributed exactly-once guarantee.
// ============================================================================

import { enterpriseAuditService } from '../../EnterpriseAuditService.js';

/** Sentinel thrown inside the ledger transaction when the logical operation already completed. */
export const ALREADY_DONE: unique symbol = Symbol('ZTNA_DECISION_OPERATION_ALREADY_DONE');

/** True when the platform audit service offers the atomic in-transaction hook. */
export function supportsAtomicAudit(): boolean {
  const s: any = enterpriseAuditService;
  return typeof s.supportsInTransactionHook === 'function' && s.supportsInTransactionHook() === true;
}

/** SQLite lock contention (busy / locked): retryable, never a permanent failure. */
export function isTransientDbError(err: any): boolean {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  return code === 'SQLITE_BUSY' || code === 'SQLITE_LOCKED' || code.startsWith('SQLITE_BUSY_') || /database is locked|database table is locked/i.test(msg);
}
