-- =============================================================================
-- PROPOSAL ONLY — UNNUMBERED MIGRATION GOVERNANCE ARTIFACT (PHASE 0.4)
-- DO NOT ASSIGN AN ALLOCATION PREFIX OR MOVE INTO server/db/migrations/
-- WITHOUT EXPLICIT CHANGE REQUEST APPROVAL FROM DATABASE / PLATFORM OWNERS.
--
-- Purpose: Extend schema_migrations tracking so each applied migration stores
-- its canonical SHA-256 checksum, executor runtime metadata, and verification
-- status, preventing silent post-apply SQL drift.
-- =============================================================================

-- Step 1: Forward Proposal DDL (SQLite-compatible idempotent metadata extension)
CREATE TABLE IF NOT EXISTS schema_migration_checksums (
  version          TEXT PRIMARY KEY REFERENCES schema_migrations(version) ON DELETE CASCADE,
  filename         TEXT NOT NULL,
  sha256_expected  TEXT NOT NULL,
  sha256_applied   TEXT NOT NULL,
  node_runtime     TEXT NOT NULL,
  verified_at      TEXT NOT NULL DEFAULT (datetime('now')),
  status           TEXT NOT NULL CHECK (status IN ('VERIFIED', 'BACKFILLED', 'DRIFT_DETECTED'))
);

CREATE INDEX IF NOT EXISTS idx_schema_migration_checksums_status
  ON schema_migration_checksums(status);

-- Step 2: Verification Query (Read-Only Integrity Check)
-- Fails review if any applied schema_migrations row lacks a VERIFIED checksum
-- or shows sha256_expected != sha256_applied.
SELECT
  sm.version,
  sm.applied_at,
  smc.filename,
  smc.sha256_expected,
  smc.sha256_applied,
  smc.status
FROM schema_migrations sm
LEFT JOIN schema_migration_checksums smc ON smc.version = sm.version
WHERE smc.version IS NULL
   OR smc.sha256_expected <> smc.sha256_applied
   OR smc.status = 'DRIFT_DETECTED';

-- =============================================================================
-- Rollback Proposal DDL
-- =============================================================================
-- DROP INDEX IF EXISTS idx_schema_migration_checksums_status;
-- DROP TABLE IF EXISTS schema_migration_checksums;
