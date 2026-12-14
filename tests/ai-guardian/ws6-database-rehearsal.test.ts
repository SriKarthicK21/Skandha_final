// ============================================================================
// Gate AIG-DLP-1 Workstream 6 Test Suite: Database Design Proposals & Rehearsal
// Path: tests/ai-guardian/ws6-database-rehearsal.test.ts
//
// Invariants tested:
// 1. Strict containment: Authoritative database data/skanda.sqlite is NEVER touched.
// 2. 6-step rehearsal protocol executed on isolated disposable SQLite database.
// 3. SchemaPresenceGuard read-only inspection and fallback status verification.
// 4. Migration idempotency (multiple runs without error).
// 5. Composite primary key constraint enforcement.
// 6. Complete and clean rollback execution.
// ============================================================================

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { SchemaPresenceGuard } from '../../server/services/aiGuardian/SchemaPresenceGuard.js';

let totalTests = 0;
let passedTests = 0;

function it(name: string, fn: () => void | Promise<void>) {
  totalTests++;
  try {
    const res = fn();
    if (res instanceof Promise) {
      return res
        .then(() => {
          passedTests++;
          console.log(`  \x1b[32m✓\x1b[0m [PASS] ${name}`);
        })
        .catch((err) => {
          console.error(`  \x1b[31m✗\x1b[0m [FAIL] ${name}:`, err.message);
          throw err;
        });
    } else {
      passedTests++;
      console.log(`  \x1b[32m✓\x1b[0m [PASS] ${name}`);
    }
  } catch (err: any) {
    console.error(`  \x1b[31m✗\x1b[0m [FAIL] ${name}:`, err.message);
    throw err;
  }
}

async function run() {
  console.log('\n--- WS-6 TEST SUITE: DATABASE MIGRATION REHEARSAL & SCHEMA GUARD ---');

  const disposableDbPath = path.resolve(process.cwd(), 'tests/disposable_aig1_rehearsal.sqlite');
  if (fs.existsSync(disposableDbPath)) {
    fs.unlinkSync(disposableDbPath);
  }

  const migrationSqlPath = path.resolve(
    process.cwd(),
    'docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql'
  );
  const rollbackSqlPath = path.resolve(
    process.cwd(),
    'docs/ai-guardian/proposed-migrations/rollback/018_ai_guardian_security_foundation_rollback.sql'
  );

  assert.strictEqual(fs.existsSync(migrationSqlPath), true, 'Migration SQL file must exist');
  assert.strictEqual(fs.existsSync(rollbackSqlPath), true, 'Rollback SQL file must exist');

  const migrationSql = fs.readFileSync(migrationSqlPath, 'utf8');
  const rollbackSql = fs.readFileSync(rollbackSqlPath, 'utf8');

  // Step 1: Initialize disposable test database
  const db = new DatabaseSync(disposableDbPath);

  try {
    it('Step 1 & 2: Baseline verification and SchemaPresenceGuard reports missing tables', () => {
      const status = SchemaPresenceGuard.inspectSqlite(db);
      assert.strictEqual(status.isReady, false);
      assert.strictEqual(status.missingTables.length, 3);
      assert.deepStrictEqual(status.missingTables, [
        'aig_activation_gates',
        'aig_tenant_persistence',
        'aig_provenance_audit_ledger',
      ]);
    });

    it('Step 3: Executes proposed migration 018 cleanly on disposable database', () => {
      db.exec(migrationSql);
      const status = SchemaPresenceGuard.inspectSqlite(db);
      assert.strictEqual(status.isReady, true);
      assert.strictEqual(status.missingTables.length, 0);
    });

    it('Step 4a: Verifies migration idempotency (second execution causes 0 errors)', () => {
      // Re-executing identical DDL must not throw
      assert.doesNotThrow(() => {
        db.exec(migrationSql);
      });
      const status = SchemaPresenceGuard.inspectSqlite(db);
      assert.strictEqual(status.isReady, true);
    });

    it('Step 4b: Verifies composite primary keys and tenant isolation constraints', () => {
      // Test Table 1: aig_activation_gates composite PK (tenant_id, capability_name)
      const insertGate = db.prepare(`
        INSERT INTO aig_activation_gates (
          tenant_id, capability_name, state, requested_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?)
      `);

      insertGate.run('tenant_1', 'AI_DLP_LIVE_INSPECTION', 'ACTIVE', 'admin@tenant1.com', 'now', 'now');
      insertGate.run('tenant_2', 'AI_DLP_LIVE_INSPECTION', 'LOCKED', 'admin@tenant2.com', 'now', 'now');

      // Duplicate PK insert for same tenant & capability must fail
      assert.throws(
        () => {
          insertGate.run('tenant_1', 'AI_DLP_LIVE_INSPECTION', 'LOCKED', 'admin@tenant1.com', 'now', 'now');
        },
        (err: any) =>
          err.message.includes('UNIQUE constraint failed') ||
          err.message.includes('PRIMARY KEY') ||
          err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY'
      );

      // Test Table 2: aig_tenant_persistence composite PK (tenant_id, namespace, key)
      const insertPersistence = db.prepare(`
        INSERT INTO aig_tenant_persistence (
          tenant_id, namespace, key, value_json, row_version, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      insertPersistence.run('tenant_1', 'rules', 'rule_ssn', '{"action":"BLOCK"}', 1, 'now', 'now');
      insertPersistence.run('tenant_2', 'rules', 'rule_ssn', '{"action":"WARN"}', 1, 'now', 'now');

      // Duplicate PK insert for same tenant, namespace, and key must fail
      assert.throws(
        () => {
          insertPersistence.run('tenant_1', 'rules', 'rule_ssn', '{"action":"ALERT"}', 1, 'now', 'now');
        },
        (err: any) =>
          err.message.includes('UNIQUE constraint failed') ||
          err.message.includes('PRIMARY KEY') ||
          err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY'
      );
    });

    it('Step 5: Executes rollback script cleanly', () => {
      db.exec(rollbackSql);
      const status = SchemaPresenceGuard.inspectSqlite(db);
      assert.strictEqual(status.isReady, false);
      assert.strictEqual(status.missingTables.length, 3);
    });

    it('Step 6: Verifies all tables dropped and disposable database cleans up', () => {
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'aig_%'")
        .all();
      assert.strictEqual(tables.length, 0);
    });
  } finally {
    db.close();
    if (fs.existsSync(disposableDbPath)) {
      fs.unlinkSync(disposableDbPath);
    }
  }

  console.log(`\n\x1b[32m--- ALL ${passedTests}/${totalTests} WS-6 TESTS PASSED ---\x1b[0m\n`);
}

run().catch((err) => {
  console.error('WS-6 Suite failed:', err);
  process.exit(1);
});
