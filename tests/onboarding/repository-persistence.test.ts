// ============================================================================
// SKANDA TENANT ONBOARDING: REPOSITORY INTEGRATION TEST SUITE (ONB-2)
// Path: tests/onboarding/repository-persistence.test.ts
//
// Integration tests on fresh temporary file-backed SQLite database:
// 1. Test-harness guard (asserts test path !== data/skanda.sqlite)
// 2. Full schema replay from proposed migration 017
// 3. Tenant-scoped session, profile, and response persistence
// 4. Immutable profile version snapshots
// 5. Optimistic concurrency conflict rejection (OptimisticLockError)
// 6. Audit ledger atomic transactionality (failed operation rolls back audit)
// 7. SchemaPresenceGuard fail-safe verification
// 8. OnboardingFeatureFlag toggle verification
// ============================================================================

import { describe, it, expect, beforeEach, afterEach, runAllSuites } from './test-helper.js';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import {
  SqliteOnboardingRepository,
  OptimisticLockError,
} from '../../server/services/onboarding/repositories/SqliteOnboardingRepository.js';
import { SchemaPresenceGuard } from '../../server/services/onboarding/SchemaPresenceGuard.js';
import { OnboardingFeatureFlag } from '../../server/services/onboarding/OnboardingFeatureFlag.js';
import {
  assertSafeTestDbPath,
  verifyGuardBehavior,
  AUTHORITATIVE_DB_PATH,
} from './test-harness-guard.js';

describe('SqliteOnboardingRepository & Persistence Integration', () => {
  let tempDbPath: string;
  let db: any;
  let repo: SqliteOnboardingRepository;

  beforeEach(() => {
    // Harness Guard: generate temporary test database path and verify isolation
    const tempDir = path.resolve(process.cwd(), 'data', 'test-temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    tempDbPath = path.join(tempDir, `onb_test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.sqlite`);

    // INVARIANT GUARD: Assert test db path is NEVER the authoritative database
    assertSafeTestDbPath(tempDbPath);

    db = new Database(tempDbPath);

    // Apply proposed migration 017 DDL to test database
    const ddlPath = path.resolve(process.cwd(), 'docs', 'skanda-onboarding', 'proposed-migrations', '017_tenant_onboarding_foundation.sql');
    const ddl = fs.readFileSync(ddlPath, 'utf-8');
    db.exec(ddl);

    repo = new SqliteOnboardingRepository(db);
  });

  afterEach(() => {
    if (db) {
      try { db.close(); } catch {}
    }
    if (fs.existsSync(tempDbPath)) {
      try { fs.unlinkSync(tempDbPath); } catch {}
    }
    OnboardingFeatureFlag.reset();
  });

  it('harness guard confirms test database is isolated from authoritative database', () => {
    expect(path.resolve(tempDbPath).toLowerCase()).not.toBe(AUTHORITATIVE_DB_PATH.toLowerCase());
    expect(fs.existsSync(tempDbPath)).toBe(true);
  });

  it('test harness guard correctly intercepts and aborts when given authoritative path', () => {
    expect(verifyGuardBehavior()).toBe(true);
  });

  it('SchemaPresenceGuard reports true on migrated database and false on empty database', () => {
    const report1 = SchemaPresenceGuard.checkPresence(db);
    expect(report1.isAvailable).toBe(true);
    expect(report1.missingTables.length).toBe(0);

    // Empty memory db
    const emptyDb = new Database(':memory:');
    const report2 = SchemaPresenceGuard.checkPresence(emptyDb);
    expect(report2.isAvailable).toBe(false);
    expect(report2.missingTables).toContain('onb_sessions');
    emptyDb.close();
  });

  it('persists and retrieves onboarding sessions with optimistic locking', () => {
    const actor = { email: 'admin@acme.com', role: 'ADMIN' };
    const session = repo.createSession(
      {
        id: 'sess-repo-1',
        tenantId: 'tenant-repo-acme',
        organizationId: 'org-acme',
        status: 'IN_PROGRESS',
        experienceMode: 'GUIDED',
        currentStage: 1,
        progressPercentage: 10,
        startedAt: new Date().toISOString(),
        lastSavedAt: new Date().toISOString(),
      },
      actor
    );

    expect(session.id).toBe('sess-repo-1');
    expect(session.rowVersion).toBe(1);

    // Update progress successfully with expected row_version = 1
    const updated = repo.updateSessionProgress(
      'tenant-repo-acme',
      'sess-repo-1',
      2,
      25,
      1,
      actor
    );
    expect(updated.currentStage).toBe(2);
    expect(updated.progressPercentage).toBe(25);
    expect(updated.rowVersion).toBe(2);

    // Stale optimistic update with expected version 1 must throw OptimisticLockError
    expect(() => {
      repo.updateSessionProgress('tenant-repo-acme', 'sess-repo-1', 3, 50, 1, actor);
    }).toThrow(OptimisticLockError);
  });

  it('persists organization profiles and supports upsert', () => {
    const actor = { email: 'admin@acme.com', role: 'ADMIN' };
    repo.createSession(
      {
        id: 'sess-prof-1',
        tenantId: 'tenant-repo-acme',
        organizationId: 'org-acme',
        status: 'IN_PROGRESS',
        experienceMode: 'GUIDED',
        currentStage: 1,
        progressPercentage: 0,
        startedAt: new Date().toISOString(),
        lastSavedAt: new Date().toISOString(),
      },
      actor
    );

    const saved = repo.saveProfile(
      {
        id: 'prof-1',
        sessionId: 'sess-prof-1',
        tenantId: 'tenant-repo-acme',
        legalName: 'Acme Global Corp',
        tradingName: 'Acme',
        registrationNumber: 'REG-12345',
        industrySector: 'FINANCIAL_SERVICES',
        countryCode: 'US',
        employeeCountTier: '100_TO_500',
        primaryContactName: 'Alice Smith',
        primaryContactEmail: 'alice@acme.com',
      },
      actor
    );

    expect(saved.legalName).toBe('Acme Global Corp');
    expect(saved.countryCode).toBe('US');

    // Update profile
    const updated = repo.saveProfile(
      {
        id: 'prof-1',
        sessionId: 'sess-prof-1',
        tenantId: 'tenant-repo-acme',
        legalName: 'Acme Global International Corp',
        industrySector: 'FINANCIAL_SERVICES',
        countryCode: 'US',
        employeeCountTier: '500_TO_1000',
        primaryContactName: 'Alice Smith',
        primaryContactEmail: 'alice@acme.com',
      },
      actor
    );

    expect(updated.legalName).toBe('Acme Global International Corp');
    expect(updated.employeeCountTier).toBe('500_TO_1000');
  });

  it('creates immutable profile versions and preserves snapshots', () => {
    const actor = { email: 'auditor@acme.com', role: 'CISO' };
    repo.createSession(
      {
        id: 'sess-ver-1',
        tenantId: 'tenant-repo-acme',
        organizationId: 'org-acme',
        status: 'REVIEW_REQUIRED',
        experienceMode: 'GUIDED',
        currentStage: 4,
        progressPercentage: 80,
        startedAt: new Date().toISOString(),
        lastSavedAt: new Date().toISOString(),
      },
      actor
    );

    const snapshot = { legalName: 'Acme Corp', country: 'US', tier: 'PRO' };
    const version = repo.createProfileVersion(
      {
        sessionId: 'sess-ver-1',
        tenantId: 'tenant-repo-acme',
        versionNumber: 1,
        profileSnapshotJson: JSON.stringify(snapshot),
        approvalBasis: 'single-person approval, no independent review',
        approvedByEmail: 'auditor@acme.com',
        approvedAt: new Date().toISOString(),
      },
      actor
    );

    expect(version.versionNumber).toBe(1);
    expect(version.approvalBasis).toBe('single-person approval, no independent review');

    const list = repo.listProfileVersions('tenant-repo-acme', 'sess-ver-1');
    expect(list.length).toBe(1);
    expect(JSON.parse(list[0].profileSnapshotJson)).toEqual(snapshot);
  });

  it('atomically records audit entries in the same transaction and rolls back on failure', () => {
    const actor = { email: 'secops@acme.com', role: 'SECOPS' };

    repo.createSession(
      {
        id: 'sess-audit-1',
        tenantId: 'tenant-repo-acme',
        organizationId: 'org-acme',
        status: 'IN_PROGRESS',
        experienceMode: 'GUIDED',
        currentStage: 1,
        progressPercentage: 0,
        startedAt: new Date().toISOString(),
        lastSavedAt: new Date().toISOString(),
      },
      actor
    );

    // Check that audit ledger row was created
    const auditRows1 = db.prepare('SELECT * FROM platform_audit_ledger WHERE tenant_id = ?').all('tenant-repo-acme');
    expect(auditRows1.length).toBe(1);
    expect(auditRows1[0].action).toBe('ONBOARDING_SESSION_CREATED');

    // Attempt an optimistic update that fails (stale version 99)
    try {
      repo.updateSessionProgress('tenant-repo-acme', 'sess-audit-1', 2, 50, 99, actor);
    } catch (err) {
      // Expected optimistic conflict
    }

    // Verify audit count is STILL 1 (the failed transaction was completely rolled back!)
    const auditRows2 = db.prepare('SELECT * FROM platform_audit_ledger WHERE tenant_id = ?').all('tenant-repo-acme');
    expect(auditRows2.length).toBe(1);
  });

  it('OnboardingFeatureFlag operates safely with default off and explicit toggling', () => {
    expect(OnboardingFeatureFlag.isEnabled()).toBe(false);

    OnboardingFeatureFlag.setOverride(true);
    expect(OnboardingFeatureFlag.isEnabled()).toBe(true);

    OnboardingFeatureFlag.setOverride(false);
    expect(OnboardingFeatureFlag.isEnabled()).toBe(false);
  });
});

runAllSuites();
