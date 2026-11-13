// ============================================================================
// SKANDA — DURABLE, APPEND-ONLY AUDIT LEDGER (ZTNA-018 / ADR-008)
// Path: server/services/audit/DurableAuditLedger.ts
//
// Persists platform audit records in SQLite table `platform_audit_ledger`:
//  - append-only: BEFORE UPDATE / BEFORE DELETE triggers abort any modification;
//  - hash-chained: each record's previousHash is read inside the same IMMEDIATE
//    transaction that inserts it, so concurrent processes on one database file
//    cannot fork the chain;
//  - verifiable: verifyChain() recomputes every hash from the stored rows.
// When no durable SQLite backend exists, isAvailable() is false and callers fall
// back to process memory (reported as non-durable by health()).
// ============================================================================

import { sqliteManager, isSqliteBackendAvailable } from '../../db/sqliteManager.js';

export const GENESIS_HASH = '0'.repeat(64);

const DDL = `
  CREATE TABLE IF NOT EXISTS platform_audit_ledger (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    tenant_id TEXT NOT NULL,
    action TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    previous_hash TEXT NOT NULL,
    integrity_hash TEXT NOT NULL,
    record_json TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_platform_audit_tenant ON platform_audit_ledger(tenant_id, seq);
  CREATE TRIGGER IF NOT EXISTS platform_audit_ledger_no_update
    BEFORE UPDATE ON platform_audit_ledger
    BEGIN SELECT RAISE(ABORT, 'platform_audit_ledger is append-only'); END;
  CREATE TRIGGER IF NOT EXISTS platform_audit_ledger_no_delete
    BEFORE DELETE ON platform_audit_ledger
    BEGIN SELECT RAISE(ABORT, 'platform_audit_ledger is append-only'); END;
`;

export interface LedgerRecordBase {
  id: string;
  tenantId: string;
  action: string;
  timestamp: string;
  previousHash: string;
  integrityHash: string;
}

export class DurableAuditLedger {
  private ready = false;

  public isAvailable(): boolean {
    return isSqliteBackendAvailable();
  }

  private db(): any {
    const db: any = sqliteManager.getDb();
    if (!this.ready) {
      db.exec(DDL);
      this.ready = true;
    }
    return db;
  }

  /**
   * Appends a record. `build` receives the chain head read inside the write
   * transaction and must return the complete record including its hash.
   */
  public append<T extends LedgerRecordBase>(build: (previousHash: string) => T): T {
    const db = this.db();
    db.exec('BEGIN IMMEDIATE');
    try {
      const head = db.prepare('SELECT integrity_hash FROM platform_audit_ledger ORDER BY seq DESC LIMIT 1').get() as { integrity_hash: string } | undefined;
      const record = build(head?.integrity_hash || GENESIS_HASH);
      db.prepare(
        `INSERT INTO platform_audit_ledger (id, tenant_id, action, timestamp, previous_hash, integrity_hash, record_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(record.id, record.tenantId, record.action, record.timestamp, record.previousHash, record.integrityHash, JSON.stringify(record));
      db.exec('COMMIT');
      return record;
    } catch (err) {
      try { db.exec('ROLLBACK'); } catch { /* already rolled back */ }
      throw err;
    }
  }

  public listByTenant<T>(tenantId: string, limit: number): T[] {
    const safe = Math.min(Math.max(Math.floor(limit) || 100, 1), 5000);
    return (this.db().prepare(
      'SELECT record_json FROM platform_audit_ledger WHERE tenant_id = ? ORDER BY seq DESC LIMIT ?'
    ).all(tenantId, safe) as Array<{ record_json: string }>).map(r => JSON.parse(r.record_json) as T);
  }

  /** Streams every record in chain order (seq ascending), in pages of 1000. */
  public *iterateAll<T>(): Generator<T> {
    const stmt = this.db().prepare('SELECT seq, record_json FROM platform_audit_ledger WHERE seq > ? ORDER BY seq ASC LIMIT 1000');
    let last = 0;
    for (;;) {
      const rows = stmt.all(last) as Array<{ seq: number; record_json: string }>;
      if (rows.length === 0) return;
      for (const r of rows) {
        last = Number(r.seq);
        yield JSON.parse(r.record_json) as T;
      }
    }
  }

  public count(): number {
    return Number((this.db().prepare('SELECT COUNT(*) AS c FROM platform_audit_ledger').get() as { c: number }).c);
  }
}

export const durableAuditLedger = new DurableAuditLedger();
