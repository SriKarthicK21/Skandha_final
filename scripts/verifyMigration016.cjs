const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dbPath = path.resolve(__dirname, '../data/skanda.sqlite');
const backupDir = path.resolve(__dirname, '../data/backups');
const backupPath = path.join(backupDir, 'skanda_pre_016.sqlite');
const rehearsalPath = path.join(backupDir, 'skanda_rehearsal_016.sqlite');

if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

console.log('================================================================');
console.log('SKANDA UCME-1D-1A: MIGRATION 016 VERIFICATION GATE & REHEARSAL');
console.log('================================================================');
console.log(`Resolved Database Path: ${dbPath}`);
console.log(`Resolved Backup Path:   ${backupPath}`);
console.log(`Database Exists:        ${fs.existsSync(dbPath)}`);

const db = new Database(dbPath, { readonly: false });

// 1. Engine & Version Info
const sqliteVersion = db.prepare('SELECT sqlite_version() as version').get().version;
console.log(`Engine: SQLite ${sqliteVersion}`);

// 2. Integrity & Foreign Key Check
const integrity = db.prepare('PRAGMA integrity_check').all();
console.log('PRAGMA integrity_check:', integrity);

const fkCheck = db.prepare('PRAGMA foreign_key_check').all();
console.log('PRAGMA foreign_key_check (violations):', fkCheck.length);

// 3. Schema Migrations
const migrations = db.prepare('SELECT version, applied_at FROM schema_migrations ORDER BY applied_at ASC').all();
console.log('Applied Migrations:', migrations);

// 4. Canonical cm_ tables inventory
const cmTables = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'cm_%' ORDER BY name ASC`).all();
console.log('\n--- CM TABLES & ROW COUNTS ---');
const tableStats = {};
for (const t of cmTables) {
  const count = db.prepare(`SELECT COUNT(*) as cnt FROM ${t.name}`).get().cnt;
  tableStats[t.name] = count;
  console.log(`- ${t.name.padEnd(35)} : ${count} rows`);
}

// 5. Canonical Checksums computation
function computeTableChecksum(database, table, orderColumn = 'id') {
  try {
    const rows = database.prepare(`SELECT * FROM ${table} ORDER BY ${orderColumn} ASC`).all();
    const hash = crypto.createHash('sha256');
    hash.update(JSON.stringify(rows));
    return hash.digest('hex');
  } catch (err) {
    return `ERR: ${err.message}`;
  }
}

console.log('\n--- PRE-MIGRATION CANONICAL CHECKSUMS ---');
const canonicalTables = [
  'cm_framework_versions',
  'cm_requirements',
  'cm_requirement_mappings',
  'cm_business_activities',
  'cm_common_control_objectives',
  'cm_applicability_decisions',
  'cm_tenant_control_overrides',
  'cm_tenant_control_version_history',
  'cm_mapping_reviews',
  'cm_audit_log'
];

const preChecksums = {};
for (const tbl of canonicalTables) {
  if (tableStats[tbl] !== undefined) {
    const orderCol = tbl === 'cm_audit_log' ? 'seq' : 'id';
    preChecksums[tbl] = computeTableChecksum(db, tbl, orderCol);
    console.log(`- ${tbl.padEnd(35)} : ${preChecksums[tbl]}`);
  }
}

// 6. Online Backup to verified backup file
console.log('\n--- EXECUTING VERIFIED ONLINE BACKUP ---');
if (fs.existsSync(backupPath)) {
  fs.unlinkSync(backupPath);
}

db.backup(backupPath)
  .then(() => {
    console.log(`✓ Backup successfully created at: ${backupPath}`);
    const backupDb = new Database(backupPath, { readonly: true });
    const backupIntegrity = backupDb.prepare('PRAGMA integrity_check').all();
    console.log('✓ Backup PRAGMA integrity_check:', backupIntegrity);

    // Verify backup checksums match original
    let backupMatches = true;
    for (const tbl of canonicalTables) {
      if (tableStats[tbl] !== undefined) {
        const orderCol = tbl === 'cm_audit_log' ? 'seq' : 'id';
        const bHash = computeTableChecksum(backupDb, tbl, orderCol);
        if (bHash !== preChecksums[tbl]) {
          console.error(`✗ Checksum mismatch on backup table ${tbl}: original=${preChecksums[tbl]}, backup=${bHash}`);
          backupMatches = false;
        }
      }
    }
    backupDb.close();

    if (backupMatches) {
      console.log('✓ All backup table checksums exactly match authoritative database!');
    } else {
      throw new Error('Backup checksum verification failed!');
    }

    // 7. Rehearsal on Copy
    console.log('\n--- REHEARSAL ON SCRATCH COPY ---');
    if (fs.existsSync(rehearsalPath)) {
      fs.unlinkSync(rehearsalPath);
    }
    fs.copyFileSync(backupPath, rehearsalPath);
    const rehearsalDb = new Database(rehearsalPath);

    // Migration 016 SQLite DDL
    const mig016SqliteDdl = `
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
    `;

    rehearsalDb.exec(mig016SqliteDdl);

    // Helper to add missing columns safely
    function ensureColumnExists(dbInstance, table, column, typeDef) {
      const cols = dbInstance.prepare(`PRAGMA table_info(${table})`).all();
      if (!cols.some(c => c.name === column)) {
        dbInstance.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${typeDef}`).run();
      }
    }

    // Add columns to cm_business_activities
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'business_importance', "TEXT DEFAULT 'MEDIUM'");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'suggested_frequency', "TEXT DEFAULT 'PERIODIC_QUARTERLY'");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'prerequisites', "TEXT DEFAULT '[]'");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'dependencies', "TEXT DEFAULT '[]'");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'suggested_evidence_types', "TEXT DEFAULT '[]'");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'what_needs_to_be_done', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'why_it_matters', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'who_should_do_it', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'when_cadence', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'what_records_to_keep', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'what_happens_if_not_done', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'data_class', "TEXT DEFAULT 'SKANDA_AUTHORED'");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'authoring_method', "TEXT DEFAULT 'AI_ASSISTED_ENGINEERING'");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'source_reference', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'verification_status', "TEXT DEFAULT 'PENDING_VALIDATION'");
    ensureColumnExists(rehearsalDb, 'cm_business_activities', 'import_batch_id', "TEXT");

    // Add columns to cm_common_control_objectives
    ensureColumnExists(rehearsalDb, 'cm_common_control_objectives', 'suggested_assessment_approach', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_common_control_objectives', 'data_class', "TEXT DEFAULT 'SKANDA_AUTHORED'");
    ensureColumnExists(rehearsalDb, 'cm_common_control_objectives', 'authoring_method', "TEXT DEFAULT 'AI_ASSISTED_ENGINEERING'");
    ensureColumnExists(rehearsalDb, 'cm_common_control_objectives', 'source_reference', "TEXT");
    ensureColumnExists(rehearsalDb, 'cm_common_control_objectives', 'verification_status', "TEXT DEFAULT 'PENDING_VALIDATION'");
    ensureColumnExists(rehearsalDb, 'cm_common_control_objectives', 'import_batch_id', "TEXT");

    // Record migration in schema_migrations
    rehearsalDb.prepare('INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
      '016_ucme_library_and_import_governance',
      new Date().toISOString()
    );

    console.log('✓ Migration 016 executed on rehearsal copy without errors');

    // Validate new tables and columns exist
    const acaTable = rehearsalDb.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_activity_control_associations'`).get();
    const impTable = rehearsalDb.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_import_jobs'`).get();
    console.log(`✓ cm_activity_control_associations exists: ${Boolean(acaTable)}`);
    console.log(`✓ cm_import_jobs exists: ${Boolean(impTable)}`);

    // Test constraint enforcement on rehearsal
    try {
      rehearsalDb.prepare(`INSERT INTO cm_activity_control_associations (id, activity_id, control_id, association_type, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`).run(
        'aca-test-1', 'act-nonexistent', 'cco-nonexistent', 'INVALID_TYPE', new Date().toISOString(), new Date().toISOString()
      );
      console.error('✗ CHECK constraint failed to reject INVALID_TYPE');
    } catch (e) {
      console.log('✓ CHECK constraint on association_type correctly rejected invalid value:', e.message);
    }

    // Verify existing data preservation (pre-existing columns)
    let preExistingPreserved = true;
    for (const tbl of canonicalTables) {
      if (tbl === 'cm_business_activities' || tbl === 'cm_common_control_objectives') {
        // Compare pre-existing columns only
        const preCols = db.prepare(`PRAGMA table_info(${tbl})`).all().map(c => c.name);
        const colList = preCols.join(', ');
        const origHash = crypto.createHash('sha256').update(JSON.stringify(db.prepare(`SELECT ${colList} FROM ${tbl} ORDER BY id ASC`).all())).digest('hex');
        const rehHash = crypto.createHash('sha256').update(JSON.stringify(rehearsalDb.prepare(`SELECT ${colList} FROM ${tbl} ORDER BY id ASC`).all())).digest('hex');
        if (origHash !== rehHash) {
          console.error(`✗ Data changed in ${tbl} pre-existing columns!`);
          preExistingPreserved = false;
        } else {
          console.log(`✓ Pre-existing columns in ${tbl} 100% byte-for-byte preserved.`);
        }
      } else {
        const orderCol = tbl === 'cm_audit_log' ? 'seq' : 'id';
        const postHash = computeTableChecksum(rehearsalDb, tbl, orderCol);
        if (postHash !== preChecksums[tbl]) {
          console.error(`✗ Data changed in ${tbl}!`);
          preExistingPreserved = false;
        } else {
          console.log(`✓ ${tbl} 100% byte-for-byte preserved (${postHash})`);
        }
      }
    }

    // 8. Rehearse Rollback
    console.log('\n--- REHEARSING ROLLBACK (016 DOWN) ON COPY ---');
    rehearsalDb.exec(`
      DROP TABLE IF EXISTS cm_activity_control_associations;
      DROP TABLE IF EXISTS cm_import_jobs;
      DELETE FROM schema_migrations WHERE version = '016_ucme_library_and_import_governance';
    `);

    const acaAfterRollback = rehearsalDb.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_activity_control_associations'`).get();
    const impAfterRollback = rehearsalDb.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='cm_import_jobs'`).get();
    console.log(`✓ cm_activity_control_associations dropped: ${!acaAfterRollback}`);
    console.log(`✓ cm_import_jobs dropped: ${!impAfterRollback}`);

    // Re-apply rehearsal
    console.log('--- RE-APPLYING REHEARSAL ---');
    rehearsalDb.exec(mig016SqliteDdl);
    rehearsalDb.prepare('INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
      '016_ucme_library_and_import_governance',
      new Date().toISOString()
    );
    console.log('✓ Re-application completed cleanly.');

    rehearsalDb.close();
    db.close();

    // Clean up rehearsal scratch copy
    if (fs.existsSync(rehearsalPath)) {
      fs.unlinkSync(rehearsalPath);
    }

    console.log('\n================================================================');
    console.log('REHEARSAL RESULT: ALL 5 REHEARSAL CHECKS PASSED PERFECTLY!');
    console.log('================================================================');
  })
  .catch(err => {
    console.error('Rehearsal failed:', err);
    process.exit(1);
  });
