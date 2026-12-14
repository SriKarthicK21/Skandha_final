// ============================================================================
// SKANDA UCME: UNIT OF WORK & TRANSACTION BOUNDARY
// Path: server/services/controlMapping/uow/UnitOfWork.ts
//
// Wraps multi-entity operations (e.g., entity state changes + audit logging)
// within atomic transaction boundaries for dual-stack persistence.
// ============================================================================

import { sqliteManager } from '../../../db/sqliteManager.js';

export class UnitOfWork {
  private static getDb(): any {
    return sqliteManager.getDb();
  }

  /**
   * Executes a callback within a managed database transaction.
   * Commits if successful; rolls back completely on any error.
   */
  public static execute<T>(work: () => T): T {
    const db = this.getDb();
    if (!db) {
      throw new Error('DATABASE_NOT_AVAILABLE: SQLite engine is not initialized.');
    }

    // If driver supports transaction wrapper (better-sqlite3)
    if (typeof db.transaction === 'function') {
      const tx = db.transaction(work);
      return tx();
    }

    // Direct SQLite manual BEGIN / COMMIT / ROLLBACK fallback
    db.prepare('BEGIN IMMEDIATE').run();
    try {
      const result = work();
      db.prepare('COMMIT').run();
      return result;
    } catch (err) {
      try {
        db.prepare('ROLLBACK').run();
      } catch (rollbackErr) {
        // Suppress secondary rollback error if already rolled back
      }
      throw err;
    }
  }
}
