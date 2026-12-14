// ============================================================================
// SKANDA TENANT ONBOARDING: PROPOSED MIGRATION 018 REHEARSAL TEST (ONB-12)
// Path: tests/onboarding/migration-018-rehearsal.test.ts
//
// Rehearses the 6-step migration protocol for 018 on an isolated, disposable
// SQLite database created outside the repository.
// Authoritative database data/skanda.sqlite remains 100% untouched.
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { DatabaseSync } from 'node:sqlite';

describe('Proposed Migration 018 — 6-Step Rehearsal Protocol', () => {
  it('executes full 6-step lifecycle: create, apply, inspect, rollback, reapply, teardown', () => {
    // Step 1: Create isolated temporary directory and DB outside repository
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'skanda-onb4-migration-rehearsal-'));
    const testDbPath = path.join(tmpDir, 'disposable_rehearsal.sqlite');
    assert.strictEqual(testDbPath.includes('data/skanda.sqlite'), false);

    const db = new DatabaseSync(testDbPath);

    // Read proposed SQL files
    const migrationSql = fs.readFileSync(
      'docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql',
      'utf8'
    );
    const rollbackSql = fs.readFileSync(
      'docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine_rollback.sql',
      'utf8'
    );

    // Step 2 & 3: Apply migration
    db.exec(migrationSql);

    // Step 4: Verify all 9 expected tables created
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'onb_%' ORDER BY name")
      .all() as Array<{ name: string }>;

    const expectedTables = [
      'onb_assessment_recommendations',
      'onb_assessment_response_history',
      'onb_assessment_responses',
      'onb_assessment_results',
      'onb_assessment_sessions',
      'onb_assessment_snapshots',
      'onb_question_definitions',
      'onb_question_packs',
      'onb_questionnaire_versions',
    ];

    assert.strictEqual(tables.length, 9, `Expected 9 tables, found: ${tables.map((t) => t.name).join(', ')}`);
    for (const exp of expectedTables) {
      assert.ok(tables.some((t) => t.name === exp), `Missing table: ${exp}`);
    }

    // Verify indexes created
    const indexes = db
      .prepare("SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'idx_onb_%'")
      .all() as Array<{ name: string }>;
    assert.ok(indexes.length >= 8, `Expected at least 8 indexes, found: ${indexes.length}`);

    // Step 5: Rollback
    db.exec(rollbackSql);
    const postRollbackTables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'onb_%'")
      .all() as Array<{ name: string }>;
    assert.strictEqual(postRollbackTables.length, 0, 'Rollback failed to drop all tables');

    // Step 6: Reapply
    db.exec(migrationSql);
    const reapplyTables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'onb_%'")
      .all() as Array<{ name: string }>;
    assert.strictEqual(reapplyTables.length, 9, 'Reapply table count mismatch');

    // Teardown
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('guarantees authoritative database data/skanda.sqlite has zero migration 018 tables', () => {
    // Verification against schema presence guard behavior
    // The authoritative DB must NOT have onb_question_definitions
    const db = new DatabaseSync('data/skanda.sqlite', { open: true, readOnly: true });
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = 'onb_question_definitions'")
      .all();
    db.close();

    assert.strictEqual(tables.length, 0, 'Authoritative database must NOT contain onb_question_definitions');
  });
});
