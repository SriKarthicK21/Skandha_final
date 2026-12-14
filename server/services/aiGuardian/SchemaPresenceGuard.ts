// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — SCHEMA PRESENCE GUARD (WS-6)
// Path: server/services/aiGuardian/SchemaPresenceGuard.ts
//
// Invariants (FIND-006 / WS-6):
// 1. Safe runtime read-only inspection of schema presence.
// 2. Zero schema modification, zero writes, zero unprompted DDL execution.
// 3. Graceful degradation: Informs AI Guardian components when persistence tables
//    are absent, triggering safe in-memory fallback without startup failure.
// 4. Compatible with node:sqlite, better-sqlite3, or list-based inspection.
// ============================================================================

export interface SchemaPresenceStatus {
  isReady: boolean;
  checkedTables: string[];
  missingTables: string[];
  databaseEngine: 'sqlite' | 'postgres' | 'in-memory-only';
  inspectedAt: string;
}

export interface SqliteInspectable {
  prepare(sql: string): {
    all(...params: any[]): any[];
    get?(...params: any[]): any;
  };
}

export class SchemaPresenceGuard {
  private static REQUIRED_TABLES = [
    'aig_activation_gates',
    'aig_tenant_persistence',
    'aig_provenance_audit_ledger',
  ];

  /**
   * Inspects a SQLite database connection (read-only) for presence of AI Guardian tables.
   */
  public static inspectSqlite(db: SqliteInspectable): SchemaPresenceStatus {
    const inspectedAt = new Date().toISOString();
    try {
      const rows = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'aig_%'"
        )
        .all() as { name: string }[];

      const existingTables = new Set(rows.map((r) => r.name.toLowerCase()));
      const missingTables = this.REQUIRED_TABLES.filter(
        (tbl) => !existingTables.has(tbl.toLowerCase())
      );

      return {
        isReady: missingTables.length === 0,
        checkedTables: this.REQUIRED_TABLES,
        missingTables,
        databaseEngine: 'sqlite',
        inspectedAt,
      };
    } catch (err: any) {
      return {
        isReady: false,
        checkedTables: this.REQUIRED_TABLES,
        missingTables: this.REQUIRED_TABLES,
        databaseEngine: 'in-memory-only',
        inspectedAt,
      };
    }
  }

  /**
   * Checks if AI Guardian tables are present in the provided table list.
   */
  public static checkTableList(tables: string[]): SchemaPresenceStatus {
    const inspectedAt = new Date().toISOString();
    const tableSet = new Set(tables.map((t) => t.toLowerCase()));
    const missingTables = this.REQUIRED_TABLES.filter(
      (tbl) => !tableSet.has(tbl.toLowerCase())
    );

    return {
      isReady: missingTables.length === 0,
      checkedTables: this.REQUIRED_TABLES,
      missingTables,
      databaseEngine: 'sqlite',
      inspectedAt,
    };
  }
}
