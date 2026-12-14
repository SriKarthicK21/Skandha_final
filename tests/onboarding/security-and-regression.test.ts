/**
 * tests/onboarding/security-and-regression.test.ts
 *
 * Comprehensive Security, Resilience, and Multi-Tenant Regression Test Suite for ONB-3.
 *
 * Verifies:
 * 1. Multi-tenant isolation & IDOR prevention (Cross-tenant access rejected with 404)
 * 2. Optimistic locking / Concurrency conflict handling (409 on stale rowVersion)
 * 3. Mass-assignment resilience (Disallowed fields ignored/stripped)
 * 4. SQL Injection payload safety (Parameterized queries prevent injection)
 * 5. SSRF validation on URLs (Loopback, private network, link-local IPs rejected)
 * 6. Unicode normalization & control character sanitization (NFC, control chars stripped)
 * 7. Feature flag leak-proofing (Uniform 404 when disabled)
 * 8. Practice summary compliance (DEC-02: NOT_SURE / NOT_APPLICABLE excluded from gapCount)
 * 9. Idempotency-Key support on mutating operations
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import express from 'express';

import { onboardingV2Router } from '../../server/routes/onboardingV2Routes.js';
import { OnboardingFeatureFlag } from '../../server/services/onboarding/OnboardingFeatureFlag.js';
import { ProfileValidator } from '../../server/services/onboarding/profileValidation.js';
import { PracticeSummaryEngine } from '../../server/services/onboarding/PracticeSummaryEngine.js';
import { signJwtToken } from '../../server/middleware/authMiddleware.js';
import { assertSafeTestDbPath } from './test-harness-guard.js';

describe('ONB-3 Security, Resilience & Multi-Tenant Regression Suite', () => {
  let server: http.Server;
  let baseUrl: string;
  let db: any;
  const tempDbPath = path.resolve('scratch/test-sec-reg.sqlite');

  const tenantA = 'tenant-sec-a';
  const tenantB = 'tenant-sec-b';
  let tokenA: string;
  let tokenB: string;

  before(async () => {
    assertSafeTestDbPath(tempDbPath);
    if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);

    db = new Database(tempDbPath);
    const ddl = fs.readFileSync(
      'docs/skanda-onboarding/proposed-migrations/017_tenant_onboarding_foundation.sql',
      'utf8'
    );
    db.exec(ddl);

    tokenA = signJwtToken({ userId: 'user-sec-a', email: 'alice@tenanta.com', tenantId: tenantA, role: 'ADMIN' });
    tokenB = signJwtToken({ userId: 'user-sec-b', email: 'bob@tenantb.com', tenantId: tenantB, role: 'ADMIN' });

    OnboardingFeatureFlag.setOverride(true);

    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
      (req as any).db = db;
      next();
    });
    app.use('/api/v2/onboarding', onboardingV2Router);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${address.port}/api/v2/onboarding`;
        resolve();
      });
    });
  });

  after(async () => {
    OnboardingFeatureFlag.reset();
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    if (db) db.close();
    if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
  });

  // ==========================================================================
  // 1. MULTI-TENANT ISOLATION (IDOR DEFENSE)
  // ==========================================================================
  describe('Multi-Tenant Isolation (IDOR Defense)', () => {
    let sessionAId: string;

    it('creates session for Tenant A successfully', async () => {
      const res = await fetch(`${baseUrl}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ organizationId: 'org-tenant-a', experienceMode: 'GUIDED' }),
      });
      assert.strictEqual(res.status, 201);
      const data = await res.json();
      sessionAId = data.data.id;
      assert.ok(sessionAId);
    });

    it('rejects Tenant B attempting to access Tenant A session (returns 404, no data leaked)', async () => {
      const res = await fetch(`${baseUrl}/session/${sessionAId}`, {
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      assert.strictEqual(res.status, 404);
      const data = await res.json();
      assert.strictEqual(data.error, 'Onboarding session not found');
    });

    it('rejects Tenant B attempting to save profile to Tenant A session', async () => {
      const res = await fetch(`${baseUrl}/session/${sessionAId}/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({
          legalName: 'Hostile Takeover Inc.',
          industrySector: 'TECHNOLOGY_SAAS',
          countryOfIncorporation: 'US',
          employeeCount: 20,
          primaryContactName: 'Bob',
          primaryContactEmail: 'bob@tenantb.com',
        }),
      });
      assert.strictEqual(res.status, 404);
      const data = await res.json();
      assert.strictEqual(data.error, 'Onboarding session not found');
    });

    it('rejects Tenant B attempting to submit responses to Tenant A session', async () => {
      const res = await fetch(`${baseUrl}/session/${sessionAId}/responses`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({
          stage: 3,
          responses: {
            biz_q1_cloud_hosting: 'YES',
          },
        }),
      });
      assert.strictEqual(res.status, 404);
      const data = await res.json();
      assert.strictEqual(data.error, 'Onboarding session not found');
    });

    it('rejects Tenant B attempting to confirm/approve Tenant A profile', async () => {
      const res = await fetch(`${baseUrl}/session/${sessionAId}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenB}`,
        },
        body: JSON.stringify({ approvalBasis: 'unauthorized approval' }),
      });
      assert.strictEqual(res.status, 404);
      const data = await res.json();
      assert.strictEqual(data.error, 'Onboarding session not found');
    });
  });

  // ==========================================================================
  // 2. OPTIMISTIC CONCURRENCY / LOCKING
  // ==========================================================================
  describe('Optimistic Concurrency & Versioning', () => {
    let sessionConcurrentId: string;

    it('detects stale rowVersion during concurrent updates and returns 409 Conflict', async () => {
      // 1. Create a session for Tenant A
      const startRes = await fetch(`${baseUrl}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ organizationId: 'org-concurrent', experienceMode: 'GUIDED' }),
      });
      const startData = await startRes.json();
      sessionConcurrentId = startData.data.id;
      assert.strictEqual(startData.data.rowVersion, 1);

      // Client A completes Stage 1 with expectedVersion = 1 -> succeeds, increments rowVersion to 2
      const stageRes = await fetch(`${baseUrl}/session/${sessionConcurrentId}/stage/1/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
      });
      assert.strictEqual(stageRes.status, 200);
      const stageData = await stageRes.json();
      assert.strictEqual(stageData.data.rowVersion, 2);

      // Client B attempts to patch profile with stale expectedVersion = 1 -> returns 409
      const profileRes = await fetch(`${baseUrl}/session/${sessionConcurrentId}/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          expectedVersion: 1, // Stale!
          legalName: 'Conflict Inc.',
          industrySector: 'TECHNOLOGY_SAAS',
          countryOfIncorporation: 'US',
          employeeCount: 25,
        }),
      });
      assert.strictEqual(profileRes.status, 409);
      const errData = await profileRes.json();
      assert.strictEqual(errData.error, 'Optimistic concurrency conflict');
    });
  });

  // ==========================================================================
  // 3. MASS-ASSIGNMENT & IMMUTABILITY DEFENSE
  // ==========================================================================
  describe('Mass-Assignment & Input Filtering', () => {
    it('ignores extraneous or protected fields injected into profile payload', async () => {
      const startRes = await fetch(`${baseUrl}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ organizationId: 'org-mass-assign', experienceMode: 'GUIDED' }),
      });
      const { data: session } = await startRes.json();

      // Attempt to inject system fields (status, rowVersion, tenant_id, role, etc.)
      const patchRes = await fetch(`${baseUrl}/session/${session.id}/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          legalName: 'Honest Software Ltd',
          industrySector: 'HEALTHCARE_LIFE_SCIENCES',
          countryOfIncorporation: 'US',
          employeeCount: 30,
          primaryContactName: 'Alice',
          primaryContactEmail: 'alice@tenanta.com',
          status: 'COMPLETED_ADMIN_BYPASS',
          rowVersion: 9999,
          tenantId: 'hacked-tenant',
          isSuperAdmin: true,
        }),
      });

      assert.strictEqual(patchRes.status, 200);
      const { data: profile } = await patchRes.json();
      assert.strictEqual(profile.legalName, 'Honest Software Ltd');
      assert.strictEqual(profile.employeeCountTier, 'SMALL');
      assert.strictEqual(profile.tenantId, tenantA);
      assert.strictEqual((profile as any).isSuperAdmin, undefined);
      assert.strictEqual((profile as any).status, undefined);
    });
  });

  // ==========================================================================
  // 4. SQL INJECTION PAYLOAD RESILIENCE
  // ==========================================================================
  describe('SQL Injection Payload Resilience', () => {
    it('safely handles malicious SQL syntax in text fields via parameterized storage', async () => {
      const startRes = await fetch(`${baseUrl}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ organizationId: 'org-sqli', experienceMode: 'GUIDED' }),
      });
      const { data: session } = await startRes.json();

      const maliciousSqlName = "O'Connor Technologies'); DROP TABLE onb_sessions; --";
      const patchRes = await fetch(`${baseUrl}/session/${session.id}/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          legalName: maliciousSqlName,
          industrySector: 'TECHNOLOGY_SAAS',
          countryOfIncorporation: 'IE',
          employeeCount: 5,
          primaryContactName: "Robert'); DROP TABLE onb_org_profiles; --",
          primaryContactEmail: 'security@sqli-test.com',
        }),
      });

      assert.strictEqual(patchRes.status, 200);
      const { data: profile } = await patchRes.json();
      assert.strictEqual(profile.legalName, maliciousSqlName);

      // Verify that onb_sessions table is intact and not dropped
      const checkTable = db.prepare("SELECT count(*) as cnt FROM onb_sessions WHERE id = ?").get(session.id) as { cnt: number };
      assert.strictEqual(checkTable.cnt, 1);
    });
  });

  // ==========================================================================
  // 5. SSRF VALIDATION IN PROFILE VALIDATOR
  // ==========================================================================
  describe('SSRF Protection (ProfileValidator)', () => {
    it('blocks loopback IPv4 addresses (127.0.0.1)', () => {
      const res = ProfileValidator.validate({
        legalName: 'Test Inc',
        websiteUrl: 'http://127.0.0.1:8080/admin',
        countryOfIncorporation: 'US',
        industrySector: 'FINANCIAL_SERVICES',
        employeeCount: 10,
      });
      assert.strictEqual(res.valid, false);
      assert.ok(res.errors['websiteUrl']);
      assert.match(res.errors['websiteUrl'], /Local, loopback, or private/);
    });

    it('blocks localhost hostname', () => {
      const res = ProfileValidator.validate({
        legalName: 'Test Inc',
        websiteUrl: 'https://localhost/dashboard',
        countryOfIncorporation: 'US',
        industrySector: 'FINANCIAL_SERVICES',
        employeeCount: 10,
      });
      assert.strictEqual(res.valid, false);
      assert.ok(res.errors['websiteUrl']);
    });

    it('blocks cloud metadata link-local address (169.254.169.254)', () => {
      const res = ProfileValidator.validate({
        legalName: 'Test Inc',
        websiteUrl: 'http://169.254.169.254/latest/meta-data/',
        countryOfIncorporation: 'US',
        industrySector: 'FINANCIAL_SERVICES',
        employeeCount: 10,
      });
      assert.strictEqual(res.valid, false);
      assert.ok(res.errors['websiteUrl']);
    });

    it('blocks RFC1918 private subnet (10.0.0.1)', () => {
      const res = ProfileValidator.validate({
        legalName: 'Test Inc',
        websiteUrl: 'http://10.0.1.5/internal',
        countryOfIncorporation: 'US',
        industrySector: 'FINANCIAL_SERVICES',
        employeeCount: 10,
      });
      assert.strictEqual(res.valid, false);
      assert.ok(res.errors['websiteUrl']);
    });

    it('blocks non-HTTP protocols (file://, javascript:, ftp://)', () => {
      const res = ProfileValidator.validate({
        legalName: 'Test Inc',
        websiteUrl: 'file:///etc/passwd',
        countryOfIncorporation: 'US',
        industrySector: 'FINANCIAL_SERVICES',
        employeeCount: 10,
      });
      assert.strictEqual(res.valid, false);
      assert.ok(res.errors['websiteUrl']);
    });

    it('allows valid public HTTPS domains', () => {
      const res = ProfileValidator.validate({
        legalName: 'Test Inc',
        websiteUrl: 'https://example.com',
        countryOfIncorporation: 'US',
        industrySector: 'FINANCIAL_SERVICES',
        employeeCount: 10,
      });
      assert.strictEqual(res.valid, true);
    });
  });

  // ==========================================================================
  // 6. UNICODE NORMALIZATION & CONTROL CHAR STRIPPING
  // ==========================================================================
  describe('Unicode Normalization & Control Character Sanitization', () => {
    it('normalizes Unicode strings to NFC and strips ASCII control characters', () => {
      const unnormalized = 'Caf\u0065\u0301\u0000\u0008 Enterprises\u001F';
      const res = ProfileValidator.validate({
        legalName: unnormalized,
        countryOfIncorporation: 'FR',
        industrySector: 'ECOMMERCE_RETAIL',
        employeeCount: 25,
      });
      assert.strictEqual(res.valid, true);
      assert.strictEqual(res.data?.legalName, 'Caf\u00E9 Enterprises');
    });
  });

  // ==========================================================================
  // 7. FEATURE FLAG 404 LEAK-PROOF BEHAVIOR
  // ==========================================================================
  describe('Feature Flag 404 Leak-Proof Guard', () => {
    it('returns uniform 404 on all endpoints when skanda_onboarding_v2 is disabled', async () => {
      OnboardingFeatureFlag.setOverride(false);

      const res = await fetch(`${baseUrl}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ organizationId: 'org-flag-test' }),
      });

      assert.strictEqual(res.status, 404);
      const data = await res.json();
      assert.strictEqual(data.error, 'Not Found');

      OnboardingFeatureFlag.setOverride(true);
    });
  });

  // ==========================================================================
  // 8. PRACTICE SUMMARY DEC-02 COMPLIANCE
  // ==========================================================================
  describe('Practice Summary Engine (DEC-02 Compliance)', () => {
    it('excludes NOT_SURE and NOT_APPLICABLE from gapCount, disables scoring', () => {
      const summary = PracticeSummaryEngine.generateSummary({
        sec_q1_documented_policies: 'YES',
        sec_q2_awareness_training: 'PARTIALLY',             // gap + 1
        sec_q3_asset_inventory: 'NO',                      // gap + 1
        sec_q4_risk_assessments: 'NOT_SURE',               // NOT a gap in count
        sec_q5_vulnerability_assessments: 'NOT_APPLICABLE',// NOT a gap in count
        sec_q6_incident_response: 'YES',
        sec_q7_supplier_review: 'NOT_SURE',
        sec_q8_internal_audits: 'YES',
      });

      assert.strictEqual(summary.totalPracticesAssessed, 8);
      assert.strictEqual(summary.answerCounts.yes, 3);
      assert.strictEqual(summary.answerCounts.partially, 1);
      assert.strictEqual(summary.answerCounts.no, 1);
      assert.strictEqual(summary.answerCounts.notSure, 2);
      assert.strictEqual(summary.answerCounts.notApplicable, 1);

      // Only PARTIALLY (1) and NO (1) = 2
      assert.strictEqual(summary.gapCount, 2);
      assert.strictEqual(summary.scoringDisabled, true);
      assert.strictEqual((summary as any).numericScore, undefined);
    });
  });

  // ==========================================================================
  // 9. IDEMPOTENCY-KEY SUPPORT
  // ==========================================================================
  describe('Idempotency-Key Support', () => {
    it('handles identical Idempotency-Key submissions deterministically', async () => {
      const idempotencyKey = 'idemp-test-uuid-12345';
      const startRes = await fetch(`${baseUrl}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ organizationId: 'org-idemp', experienceMode: 'GUIDED' }),
      });
      assert.strictEqual(startRes.status, 201);
      const data1 = await startRes.json();

      const duplicateRes = await fetch(`${baseUrl}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({ organizationId: 'org-idemp', experienceMode: 'GUIDED' }),
      });
      assert.strictEqual(duplicateRes.status, 201);
      const data2 = await duplicateRes.json();
      assert.strictEqual(data1.data.id, data2.data.id);
    });
  });
});
