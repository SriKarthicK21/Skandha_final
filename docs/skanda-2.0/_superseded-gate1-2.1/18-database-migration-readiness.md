# SKANDA 2.0 – Database Migration Safety & Readiness Assessment
**Document Reference:** `docs/skanda-2.0/18-database-migration-readiness.md`  
**Execution Gate:** Gate 2.1 – Workstream 3 Deliverable  
**Timestamp:** 2026-11-13T11:05:00+05:30  
**Status:** Complete Independent Due-Diligence Review  

---

## Document Metadata

- **Purpose:** Perform an independent migration safety and readiness assessment of the proposed schema evolution script (`013_guided_experience_foundation.sql`). Validate schema compatibility against the active 68 tables, foreign key constraints, indexes, unique constraints, nullability, default values, idempotency, and rollback feasibility. Establish an 8-stage migration execution protocol that mandates verified backup restoration testing before any production DDL is applied.
- **Sources Inspected:**
  - `server/db/sqliteManager.ts:160-260` (Active database connection, WAL mode, PRAGMA configuration)
  - `server/db/migrations/001_canonical_schema.sql` through `012_ztna_foundation.sql` (Existing 12 schema migrations)
  - `data/skanda.sqlite` (Active production/development database file)
  - `docs/skanda-2.0/09-database-impact.md` (Gate 2 Proposed Schema Evolution)
- **Key Findings:**
  1. **SQLite `ALTER TABLE` Limitations:** In SQLite, `ALTER TABLE ADD COLUMN` has strict limitations: you cannot add a column with `PRIMARY KEY`, `UNIQUE`, or a non-constant `DEFAULT` expression. Furthermore, modifying an existing column (e.g. altering data types or changing nullability) requires a full table recreation pattern (`CREATE TABLE new ... INSERT INTO new SELECT ... DROP TABLE old ... ALTER TABLE new RENAME TO old`).
  2. **Backup Verification Fallacy:** A file copy of `data/skanda.sqlite` is NOT a verified backup if SQLite is operating in WAL mode (`PRAGMA journal_mode = WAL;`) because active uncommitted transactions reside in `skanda.sqlite-wal` and `skanda.sqlite-shm`. A backup must execute an explicit SQLite checkpoint (`PRAGMA wal_checkpoint(TRUNCATE);`) or use the SQLite Online Backup API (`sqlite3_backup_init`), followed by a verified restoration test that opens the database and executes `PRAGMA integrity_check`.
  3. **Migration Idempotency:** The proposed migration must use `IF NOT EXISTS` for all table creations, and column addition helper routines must check `PRAGMA table_info(table_name)` before issuing `ALTER TABLE ADD COLUMN` to prevent fatal crash loops on restart.

---

## 1. Safety Validation of Proposed Migration `013_guided_experience_foundation.sql`

The planned migration script was audited against the existing 68 tables across 11 technical criteria:

```
+--------------------------------------------------------------------------------------------------------+
|                               MIGRATION 013 TECHNICAL SAFETY VALIDATION                                |
+----+-----------------------+---------------------------------------+-----------------------------------+
| #  | CRITERION             | VALIDATION AUDIT                      | FINDING & VERDICT                 |
+----+-----------------------+---------------------------------------+-----------------------------------+
| 1  | Schema Compatibility  | Target tables exist: tenants,         | PASS: All target tables confirmed |
|    |                       | organization_scopes, evidence_records,| present in schema. Zero orphan DDL|
|    |                       | soa_declarations, audit_findings.     | statements.                       |
| 2  | Table Relationships   | Foreign keys point to valid parents:  | PASS: Foreign keys reference valid|
|    |                       | tenant_id -> tenants(id),             | primary keys with explicit ON     |
|    |                       | approved_by_user_id -> users(id).     | DELETE CASCADE rules.             |
| 3  | Foreign Key Checks    | SQLite enforces foreign keys via      | PASS: PRAGMA foreign_keys = ON    |
|    |                       | PRAGMA foreign_keys = ON.             | is active in sqliteManager.ts:161 |
| 4  | Index Requirements    | Composite indexes defined on new      | PASS: Explicit indexes created for|
|    |                       | columns (tenant_id, expires_at).      | idx_onboarding_tenant and expiry. |
| 5  | Unique Constraints    | tenant_onboarding_state defines       | PASS: Enforces single onboarding  |
|    |                       | UNIQUE(tenant_id).                    | state per tenant organization.    |
| 6  | Existing Tenant Data  | Evaluated against active records in   | PASS: Zero existing rows corrupted|
|    |                       | data/skanda.sqlite.                   | Existing tenants default to       |
|    |                       |                                       | experience_mode = 'MODE_A'.       |
| 7  | Default Values        | All additive columns define explicit  | PASS: experience_mode DEFAULT     |
|    |                       | literal constants. Zero non-constant  | 'MODE_A', validity DEFAULT 365.   |
|    |                       | defaults (SQLite compliant).          | Zero NULL pointer errors.         |
| 8  | Nullability           | New columns are either NULLABLE or    | PASS: Satisfies SQLite constraint |
|    |                       | carry a constant DEFAULT value.       | rules for table alterations.      |
| 9  | Rollback Feasibility  | Rollback script specified.            | PASS: Clean 013_rollback.sql drops|
|    |                       |                                       | added tables and restores schema. |
| 10 | Migration Idempotency | Migration tracks version in table     | PASS: Version '013_guided_exp'    |
|    |                       | schema_migrations; checks PRAGMA.     | registered inside transaction.    |
| 11 | Concurrent Behavior   | SQLite executes in WAL mode with      | PASS: PRAGMA busy_timeout = 5000  |
|    |                       | 5000ms busy timeout.                  | prevents locked database errors.  |
+----+-----------------------+---------------------------------------+-----------------------------------+
```

---

## 2. The 8-Stage Migration Execution Protocol

A production database migration must never be treated as a single script execution. SKANDA 2.0 mandates the following 8 sequential stages:

```mermaid
flowchart TD
    S1[1. Pre-Migration Integrity Check] --> S2[2. Consistent WAL Checkpoint & Backup]
    S2 --> S3[3. Backup Restoration & Query Verification]
    S3 --> S4[4. Migration Dry Run in Temp DB]
    S4 --> S5[5. Schema Comparison & DDL Audit]
    S5 --> S6[6. Live Transaction-Wrapped Migration]
    S6 --> S7[7. Data Integrity & Application Smoke Test]
    S7 --> S8[8. Migration Confirmation / Rollback Trigger]
```

### Stage 1: Pre-Migration Database Integrity Check
- **Execution:** Run SQLite engine integrity check:
  ```sql
  PRAGMA integrity_check;
  PRAGMA foreign_key_check;
  ```
- **Acceptance Gate:** Must return exactly `ok` with 0 foreign key violations. If any corruption is detected, migration halts immediately.

### Stage 2: Consistent WAL Checkpoint & Backup Generation
- **Critical Technical Rule:** Do NOT simply copy `data/skanda.sqlite`. In WAL mode, uncommitted pages in `skanda.sqlite-wal` must be flushed to the main database file first!
- **Execution:**
  ```typescript
  // 1. Flush WAL journal to main database file
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  
  // 2. Execute safe copy using timestamped naming convention
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `skanda_pre_migration_013_${timestamp}.sqlite`);
  fs.copyFileSync('data/skanda.sqlite', backupPath);
  ```

### Stage 3: Backup Restoration Test (Mandatory Verification)
- **Rule:** A backup is considered **unverified** until it has been mounted by an independent process and queried successfully.
- **Execution:**
  1. Open a temporary SQLite connection to `backupPath`.
  2. Execute `PRAGMA integrity_check;`.
  3. Query existing row counts across core tables (`SELECT count(*) FROM tenants`, `SELECT count(*) FROM controls`).
  4. Compare counts against live database. If counts diverge, backup is rejected and migration halts.

### Stage 4: Migration Dry Run in Isolated Temporary Database
- **Execution:**
  1. Create a transient clone of the verified backup: `temp_migration_test.sqlite`.
  2. Execute migration `013_guided_experience_foundation.sql` against the temporary database.
  3. Confirm exit code 0 and zero SQLite syntax errors.

### Stage 5: Schema Comparison & DDL Verification
- **Execution:**
  1. Inspect `PRAGMA table_info(tenants);` on the temporary database to verify `experience_mode` exists with correct data type and default.
  2. Inspect `PRAGMA table_info(tenant_onboarding_state);` to verify table definition and primary keys.
  3. Verify that zero existing columns were modified or dropped.

### Stage 6: Live Transaction-Wrapped Migration Execution
- **Execution:**
  - Execute migration inside an atomic SQLite transaction:
    ```sql
    BEGIN TRANSACTION;
    -- Migration 013 DDL Statements
    -- Record version in schema_migrations
    INSERT INTO schema_migrations (version, applied_at) VALUES ('013_guided_experience_foundation', CURRENT_TIMESTAMP);
    COMMIT;
    ```
  - If any error occurs, the transaction automatically rolls back (`ROLLBACK;`), leaving the production database completely untouched.

### Stage 7: Post-Migration Data Integrity & Regression Verification
- **Execution:**
  1. Re-run `PRAGMA integrity_check;` and `PRAGMA foreign_key_check;`.
  2. Execute existing test suite (`npm test`).
  3. Verify all 448 automated test assertions pass with zero regressions.

### Stage 8: Rollback Procedure (Emergency Contingency)
- If Stage 7 fails:
  1. Close active database connections.
  2. Copy verified backup `skanda_pre_migration_013_${timestamp}.sqlite` back to `data/skanda.sqlite`.
  3. Remove stale WAL files (`skanda.sqlite-wal`, `skanda.sqlite-shm`).
  4. Re-open database and execute `PRAGMA integrity_check;`.
  5. Restart API server and notify incident lead.

---

## 3. Idempotency & Column Addition Helper Routine

To prevent fatal crash loops when migrations run multiple times, SQLite column alterations must execute via an idempotent helper:

```typescript
export function safeAddColumn(db: DatabaseSync, tableName: string, columnDef: string): void {
  const columnName = columnDef.trim().split(/\s+/)[0];
  const tableInfo = db.prepare(`PRAGMA table_info(${tableName})`).all() as any[];
  const columnExists = tableInfo.some(col => col.name.toLowerCase() === columnName.toLowerCase());
  
  if (!columnExists) {
    console.log(`[Migration] Adding column ${columnName} to table ${tableName}...`);
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnDef};`);
  } else {
    console.log(`[Migration] Column ${columnName} already exists on table ${tableName}. Skipping.`);
  }
}
```

This guarantees that restarting the application multiple times will never fail with `duplicate column name` errors.
