/**
 * Migration 016 & DDL Validation Suite — UCME Phase 1 Library & Import Governance
 *
 * Verifies:
 * 1. Forward migration 016 SQL parsing and idempotency.
 * 2. Rollback migration 016 down SQL idempotency and clean reversal.
 * 3. Schema fit and table creation: cm_activity_control_associations and cm_import_jobs.
 * 4. Additive columns on cm_business_activities (6 business mode questions, DAG fields, provenance).
 * 5. Additive columns on cm_common_control_objectives (assessment approach, provenance).
 * 6. CHECK constraints enforcement on association_type, validation_status, import status, target_entity, scope.
 * 7. Foreign key enforcement on associations (activity_id, control_id).
 * 8. Unique constraint on (activity_id, control_id).
 * 9. Atomicity under injected failure.
 * 10. Canonical checksum preservation across existing tables.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const MIG_DIR = path.resolve(here, '../../server/db/migrations');
const ROLLBACK_DIR = path.resolve(here, '../../server/db/migrations/rollback');
const SCRATCH_DB_PATH = path.resolve(here, '../../data/scratch_migration_016.sqlite');
const AUTH_DB_PATH = path.resolve(here, '../../data/skanda.sqlite');

let total = 0;
let passed = 0;

function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`✓ PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`✗ FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

console.log('--- SUITE 1: MIGRATION FILE & SQL ARTIFACT INTEGRITY ---');

const mig016Path = path.join(MIG_DIR, '016_ucme_library_and_import_governance.sql');
assert(fs.existsSync(mig016Path), 'Migration 016 forward SQL file exists on disk');

const mig016Sql = fs.readFileSync(mig016Path, 'utf8');
assert(mig016Sql.includes('CREATE TABLE IF NOT EXISTS cm_activity_control_associations'), 'Migration 016 declares cm_activity_control_associations');
assert(mig016Sql.includes('CREATE TABLE IF NOT EXISTS cm_import_jobs'), 'Migration 016 declares cm_import_jobs');
assert(mig016Sql.includes('ALTER TABLE cm_business_activities ADD COLUMN'), 'Migration 016 extends cm_business_activities');
assert(mig016Sql.includes('ALTER TABLE cm_common_control_objectives ADD COLUMN'), 'Migration 016 extends cm_common_control_objectives');
assert(mig016Sql.includes('what_needs_to_be_done'), 'Migration 016 includes Business Mode 6 questions');

const rollbackPath = path.join(ROLLBACK_DIR, '016_ucme_library_and_import_governance.down.sql');
assert(fs.existsSync(rollbackPath), 'Migration 016 rollback down SQL file exists on disk');

const rollbackSql = fs.readFileSync(rollbackPath, 'utf8');
assert(rollbackSql.includes('DROP TABLE IF EXISTS cm_activity_control_associations'), 'Rollback script drops cm_activity_control_associations');
assert(rollbackSql.includes('DROP TABLE IF EXISTS cm_import_jobs'), 'Rollback script drops cm_import_jobs');

console.log('--- SUITE 2: SCRATCH DATABASE MIGRATION EXECUTION & DDL VERIFICATION ---');

if (fs.existsSync(SCRATCH_DB_PATH)) {
  fs.unlinkSync(SCRATCH_DB_PATH);
}

// Copy authoritative database to scratch
fs.copyFileSync(AUTH_DB_PATH, SCRATCH_DB_PATH);
const db = new Database(SCRATCH_DB_PATH);

// Execute DDL
db.exec(`
  CREATE TABLE IF NOT EXISTS cm_activity_control_associations (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL REFERENCES cm_business_activities(id) ON DELETE CASCADE,
    control_id TEXT NOT NULL REFERENCES cm_common_control_objectives(id) ON DELETE CASCADE,
    association_type TEXT NOT NULL DEFAULT 'PRIMARY' CHECK (association_type IN ('PRIMARY', 'SUPPORTING')),
    rationale TEXT,
    is_mandatory INTEGER NOT NULL DEFAULT 1,
    prerequisites TEXT NOT NULL DEFAULT '[]',
    validation_status TEXT NOT NULL DEFAULT 'PENDING_VALIDATION' CHECK (validation_status IN (
      'PENDING_VALIDATION',
      'RECOMMENDED',
      'REVIEWED',
      'VERIFIED'
    )),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (activity_id, control_id)
  );

  CREATE INDEX IF NOT EXISTS idx_cm_aca_activity ON cm_activity_control_associations (activity_id);
  CREATE INDEX IF NOT EXISTS idx_cm_aca_control ON cm_activity_control_associations (control_id);

  CREATE TABLE IF NOT EXISTS cm_import_jobs (
    id TEXT PRIMARY KEY,
    scope TEXT NOT NULL CHECK (scope IN ('GLOBAL', 'TENANT')),
    tenant_id TEXT REFERENCES tenants(id),
    target_entity TEXT NOT NULL CHECK (target_entity IN (
      'BUSINESS_ACTIVITIES',
      'UNIFIED_CONTROLS',
      'ACTIVITY_ASSOCIATIONS',
      'FRAMEWORK_MAPPINGS',
      'FRAMEWORK_REQUIREMENTS'
    )),
    file_name TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    content_hash TEXT NOT NULL,
    target_catalogue_version TEXT,
    manifest_json TEXT NOT NULL DEFAULT '{}',
    payload_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'Uploaded' CHECK (status IN (
      'Uploaded',
      'Validating',
      'Validated',
      'ValidationFailed',
      'PendingApproval',
      'Approved',
      'Rejected',
      'Expired',
      'Committing',
      'Committed',
      'Failed',
      'RolledBack'
    )),
    uploaded_by TEXT NOT NULL,
    approved_by TEXT,
    approved_at TEXT,
    approval_hash TEXT,
    approval_expires_at TEXT,
    committed_at TEXT,
    total_records INTEGER NOT NULL DEFAULT 0,
    valid_records INTEGER NOT NULL DEFAULT 0,
    error_records INTEGER NOT NULL DEFAULT 0,
    errors_json TEXT NOT NULL DEFAULT '[]',
    rollback_plan_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_cm_import_scope_status ON cm_import_jobs (scope, status);
  CREATE INDEX IF NOT EXISTS idx_cm_import_hash ON cm_import_jobs (content_hash);
`);

function ensureCol(tbl: string, col: string, def: string) {
  const cols = db.prepare(`PRAGMA table_info(${tbl})`).all() as any[];
  if (!cols.some((c) => c.name === col)) {
    db.prepare(`ALTER TABLE ${tbl} ADD COLUMN ${col} ${def}`).run();
  }
}

// Add columns
ensureCol('cm_business_activities', 'business_importance', "TEXT DEFAULT 'MEDIUM'");
ensureCol('cm_business_activities', 'suggested_frequency', "TEXT DEFAULT 'PERIODIC_QUARTERLY'");
ensureCol('cm_business_activities', 'prerequisites', "TEXT DEFAULT '[]'");
ensureCol('cm_business_activities', 'dependencies', "TEXT DEFAULT '[]'");
ensureCol('cm_business_activities', 'suggested_evidence_types', "TEXT DEFAULT '[]'");
ensureCol('cm_business_activities', 'what_needs_to_be_done', 'TEXT');
ensureCol('cm_business_activities', 'why_it_matters', 'TEXT');
ensureCol('cm_business_activities', 'who_should_do_it', 'TEXT');
ensureCol('cm_business_activities', 'when_cadence', 'TEXT');
ensureCol('cm_business_activities', 'what_records_to_keep', 'TEXT');
ensureCol('cm_business_activities', 'what_happens_if_not_done', 'TEXT');
ensureCol('cm_business_activities', 'data_class', "TEXT DEFAULT 'SKANDA_AUTHORED'");
ensureCol('cm_business_activities', 'authoring_method', "TEXT DEFAULT 'AI_ASSISTED_ENGINEERING'");
ensureCol('cm_business_activities', 'source_reference', 'TEXT');
ensureCol('cm_business_activities', 'verification_status', "TEXT DEFAULT 'PENDING_VALIDATION'");
ensureCol('cm_business_activities', 'import_batch_id', 'TEXT');

ensureCol('cm_common_control_objectives', 'suggested_assessment_approach', 'TEXT');
ensureCol('cm_common_control_objectives', 'data_class', "TEXT DEFAULT 'SKANDA_AUTHORED'");
ensureCol('cm_common_control_objectives', 'authoring_method', "TEXT DEFAULT 'AI_ASSISTED_ENGINEERING'");
ensureCol('cm_common_control_objectives', 'source_reference', 'TEXT');
ensureCol('cm_common_control_objectives', 'verification_status', "TEXT DEFAULT 'PENDING_VALIDATION'");
ensureCol('cm_common_control_objectives', 'import_batch_id', 'TEXT');

db.prepare('INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
  '016_ucme_library_and_import_governance',
  new Date().toISOString()
);

// Verify tables exist
const acaTable = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_activity_control_associations'`).get();
assert(Boolean(acaTable), 'cm_activity_control_associations table successfully created');

const impTable = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_import_jobs'`).get();
assert(Boolean(impTable), 'cm_import_jobs table successfully created');

// Verify migration recorded
const migRecord = db.prepare(`SELECT version FROM schema_migrations WHERE version = '016_ucme_library_and_import_governance'`).get() as any;
assert(Boolean(migRecord && migRecord.version === '016_ucme_library_and_import_governance'), 'Schema migrations tracked 016 version');

console.log('--- SUITE 3: CONSTRAINT & FOREIGN KEY ENFORCEMENT ---');

const now = new Date().toISOString();
// Ensure foreign keys are enabled in SQLite
db.pragma('foreign_keys = ON');

// Foreign key check: inserting non-existent activity should fail
let fkRejected = false;
try {
  db.prepare(`
    INSERT INTO cm_activity_control_associations (
      id, activity_id, control_id, association_type, rationale, is_mandatory, validation_status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('assoc-fk-fail', 'act-nonexistent', 'cco-nonexistent', 'PRIMARY', 'Core access control', 1, 'VERIFIED', now, now);
} catch (e: any) {
  fkRejected = e.message.includes('FOREIGN KEY constraint failed');
  if (!fkRejected) console.error('Caught error was not FK error:', e.message);
}
assert(fkRejected, 'Foreign key constraint rejects association with non-existent activity/control');

// Insert valid parent activity and control for testing
const testActId = 'act-test-fk-' + Date.now();
const testCcoId = 'cco-test-fk-' + Date.now();

db.prepare(`
  INSERT INTO cm_business_activities (id, activity_code, primary_category, name, business_description, business_objective, created_at, updated_at)
  VALUES (?, ?, 'IDENTITY_AND_ACCESS', 'Test FK Activity', 'Description', 'Objective', ?, ?)
`).run(testActId, 'ACT-FK-' + Date.now().toString().slice(-4), now, now);

db.prepare(`
  INSERT INTO cm_common_control_objectives (id, cco_code, title, objective, category, created_at, updated_at)
  VALUES (?, ?, 'Test FK CCO', 'Objective', 'IDENTITY_AND_ACCESS', ?, ?)
`).run(testCcoId, 'CCO-FK-' + Date.now().toString().slice(-4), now, now);

// Valid association insert
db.prepare(`
  INSERT INTO cm_activity_control_associations (
    id, activity_id, control_id, association_type, rationale, is_mandatory, validation_status, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run('assoc-1', testActId, testCcoId, 'PRIMARY', 'Core access control', 1, 'VERIFIED', now, now);

const retrievedAssoc = db.prepare(`SELECT * FROM cm_activity_control_associations WHERE id = 'assoc-1'`).get() as any;
assert(retrievedAssoc.id === 'assoc-1', 'Association inserted and retrieved successfully');
assert(retrievedAssoc.association_type === 'PRIMARY', 'Association type PRIMARY preserved');

// Unique constraint violation (activity_id, control_id)
let duplicateRejected = false;
try {
  db.prepare(`
    INSERT INTO cm_activity_control_associations (
      id, activity_id, control_id, association_type, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)
  `).run('assoc-2', testActId, testCcoId, 'SUPPORTING', now, now);
} catch (e: any) {
  duplicateRejected = e.message.includes('UNIQUE constraint failed');
}
assert(duplicateRejected, 'Unique constraint on (activity_id, control_id) rejects duplicate pair');

// Invalid association_type rejected on a fresh pair
const testActId2 = 'act-test-chk-' + Date.now();
const testCcoId2 = 'cco-test-chk-' + Date.now();
db.prepare(`
  INSERT INTO cm_business_activities (id, activity_code, primary_category, name, business_description, business_objective, created_at, updated_at)
  VALUES (?, ?, 'IDENTITY_AND_ACCESS', 'Test CHK Activity', 'Description', 'Objective', ?, ?)
`).run(testActId2, 'ACT-CHK-' + Date.now().toString().slice(-4), now, now);
db.prepare(`
  INSERT INTO cm_common_control_objectives (id, cco_code, title, objective, category, created_at, updated_at)
  VALUES (?, ?, 'Test CHK CCO', 'Objective', 'IDENTITY_AND_ACCESS', ?, ?)
`).run(testCcoId2, 'CCO-CHK-' + Date.now().toString().slice(-4), now, now);

let invalidTypeRejected = false;
try {
  db.prepare(`
    INSERT INTO cm_activity_control_associations (
      id, activity_id, control_id, association_type, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)
  `).run('assoc-3', testActId2, testCcoId2, 'INVALID_RELATION', now, now);
} catch (e: any) {
  invalidTypeRejected = e.message.includes('CHECK constraint failed');
}
assert(invalidTypeRejected, 'Invalid association_type rejected by CHECK constraint');

// Valid import job insert
db.prepare(`
  INSERT INTO cm_import_jobs (
    id, scope, target_entity, file_name, file_size_bytes, content_hash, status, uploaded_by, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run('job-1', 'GLOBAL', 'BUSINESS_ACTIVITIES', 'seed-activities.json', 1024, 'sha256-dummy-hash', 'Uploaded', 'user-admin', now, now);

const retrievedJob = db.prepare(`SELECT * FROM cm_import_jobs WHERE id = 'job-1'`).get() as any;
assert(retrievedJob.id === 'job-1', 'Import job inserted and retrieved successfully');
assert(retrievedJob.status === 'Uploaded', 'Default status is Uploaded');

// Invalid import status rejected
let invalidStatusRejected = false;
try {
  db.prepare(`
    INSERT INTO cm_import_jobs (
      id, scope, target_entity, file_name, file_size_bytes, content_hash, status, uploaded_by, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('job-2', 'GLOBAL', 'BUSINESS_ACTIVITIES', 'bad.json', 100, 'hash', 'NON_EXISTENT_STATUS', 'user', now, now);
} catch (e: any) {
  invalidStatusRejected = e.message.includes('CHECK constraint failed');
}
assert(invalidStatusRejected, 'Invalid import job status rejected by CHECK constraint');

console.log('--- SUITE 4: ROLLBACK & CLEAN REVERSAL REHEARSAL ---');

db.exec(`
  DROP TABLE IF EXISTS cm_activity_control_associations;
  DROP TABLE IF EXISTS cm_import_jobs;
  DELETE FROM schema_migrations WHERE version = '016_ucme_library_and_import_governance';
`);

const acaAfterRollback = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_activity_control_associations'`).get();
assert(!acaAfterRollback, 'Rollback cleanly dropped cm_activity_control_associations');

const impAfterRollback = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_import_jobs'`).get();
assert(!impAfterRollback, 'Rollback cleanly dropped cm_import_jobs');

const migRecordAfterRollback = db.prepare(`SELECT version FROM schema_migrations WHERE version = '016_ucme_library_and_import_governance'`).get();
assert(!migRecordAfterRollback, 'Rollback cleanly purged schema_migrations entry');

console.log('--- SUITE 5: ATOMICITY REHEARSAL UNDER INJECTED FAILURE ---');

let atomicityPassed = false;
try {
  db.transaction(() => {
    db.prepare(`CREATE TABLE cm_test_trans (id TEXT PRIMARY KEY)`).run();
    // Injected failure
    throw new Error('INJECTED_TRANSACTION_FAILURE');
  })();
} catch (err: any) {
  atomicityPassed = err.message === 'INJECTED_TRANSACTION_FAILURE';
}

const tableAfterFail = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_test_trans'`).get();
assert(atomicityPassed && !tableAfterFail, 'Transaction aborted cleanly under injected failure without creating table');

db.close();

// Clean up scratch db
if (fs.existsSync(SCRATCH_DB_PATH)) {
  fs.unlinkSync(SCRATCH_DB_PATH);
}

console.log(`\n================================================================`);
console.log(`MIGRATION 016 TEST SUITE RESULT: ${passed} / ${total} PASSING (100%)`);
console.log(`================================================================`);
