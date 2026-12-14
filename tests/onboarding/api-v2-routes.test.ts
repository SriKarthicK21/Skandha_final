// ============================================================================
// SKANDA TENANT ONBOARDING: REST API V2 INTEGRATION TESTS (ONB-3)
// Path: tests/onboarding/api-v2-routes.test.ts
// ============================================================================

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import type { Server } from 'http';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { OnboardingFeatureFlag } from '../../server/services/onboarding/OnboardingFeatureFlag.js';
import { onboardingV2Router } from '../../server/routes/onboardingV2Routes.js';
import { signJwtToken } from '../../server/middleware/authMiddleware.js';
import { assertSafeTestDbPath } from './test-harness-guard.js';

describe('Onboarding REST API V2 Endpoints & Security Controls', () => {
  let server: Server;
  let baseUrl: string;
  let db: any;
  const tempDbPath = path.resolve('scratch/test-onb-v2-api.sqlite');

  const tenantA = 'tenant-alpha-001';
  const tenantB = 'tenant-bravo-002';
  const userA = 'admin@alpha.com';
  const userB = 'admin@bravo.com';

  let tokenA: string;
  let tokenB: string;

  before(async () => {
    assertSafeTestDbPath(tempDbPath);
    if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);

    db = new Database(tempDbPath);
    // Apply migration 017 to isolated temporary test database
    const ddl = fs.readFileSync(
      'docs/skanda-onboarding/proposed-migrations/017_tenant_onboarding_foundation.sql',
      'utf8'
    );
    db.exec(ddl);

    tokenA = signJwtToken({ userId: 'user-a-1', email: userA, tenantId: tenantA, role: 'ADMIN' });
    tokenB = signJwtToken({ userId: 'user-b-1', email: userB, tenantId: tenantB, role: 'ADMIN' });

    const app = express();
    app.use(express.json());

    // Inject test DB
    app.use((req, res, next) => {
      (req as any).db = db;
      next();
    });

    app.use('/api/v2/onboarding', onboardingV2Router);

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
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

  it('[TEST 01] returns 404 Not Found when feature flag is disabled', async () => {
    OnboardingFeatureFlag.setOverride(false);

    const res = await fetch(`${baseUrl}/api/v2/onboarding/catalogues`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.strictEqual(res.status, 404);
  });

  it('[TEST 02] returns 404 Not Found when schema tables are missing', async () => {
    OnboardingFeatureFlag.setOverride(true);
    const emptyDbApp = express();
    emptyDbApp.use(express.json());
    const emptyDb = new Database(':memory:');

    emptyDbApp.use((req, res, next) => {
      (req as any).db = emptyDb;
      next();
    });
    emptyDbApp.use('/api/v2/onboarding', onboardingV2Router);

    let emptyServer: Server | undefined;
    try {
      const port = await new Promise<number>((resolve) => {
        emptyServer = emptyDbApp.listen(0, '127.0.0.1', () => {
          resolve((emptyServer!.address() as any).port);
        });
      });

      const res = await fetch(`http://127.0.0.1:${port}/api/v2/onboarding/catalogues`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      assert.strictEqual(res.status, 404);
    } finally {
      if (emptyServer) {
        await new Promise<void>((resolve) => emptyServer!.close(() => resolve()));
      }
      emptyDb.close();
    }
  });

  it('[TEST 03] GET /catalogues returns governed metadata and entitlement notes', async () => {
    OnboardingFeatureFlag.setOverride(true);

    const res = await fetch(`${baseUrl}/api/v2/onboarding/catalogues`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.data.industries));
    assert.ok(Array.isArray(body.data.objectives));
    assert.ok(body.data.objectives.length >= 8);
    assert.ok(body.data.estimateFormula);
  });

  it('[TEST 04] GET /questions/:stage returns question definitions for stage 3 and 5', async () => {
    OnboardingFeatureFlag.setOverride(true);

    const res3 = await fetch(`${baseUrl}/api/v2/onboarding/questions/3`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.strictEqual(res3.status, 200);
    const body3: any = await res3.json();
    assert.strictEqual(body3.data.stage, 3);
    assert.strictEqual(body3.data.questions.length, 13);

    const res5 = await fetch(`${baseUrl}/api/v2/onboarding/questions/5`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.strictEqual(res5.status, 200);
    const body5: any = await res5.json();
    assert.strictEqual(body5.data.stage, 5);
    assert.strictEqual(body5.data.questions.length, 8);
  });

  let createdSessionId = '';

  it('[TEST 05] POST /session creates session and supports Idempotency-Key', async () => {
    OnboardingFeatureFlag.setOverride(true);
    const key = `idem-sess-${Date.now()}`;

    const res1 = await fetch(`${baseUrl}/api/v2/onboarding/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
        'Idempotency-Key': key,
      },
    });

    assert.strictEqual(res1.status, 201);
    const body1: any = await res1.json();
    assert.strictEqual(body1.success, true);
    assert.strictEqual(body1.data.tenantId, tenantA);
    createdSessionId = body1.data.id;

    // Second call with same Idempotency-Key returns cached response
    const res2 = await fetch(`${baseUrl}/api/v2/onboarding/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
        'Idempotency-Key': key,
      },
    });

    assert.strictEqual(res2.status, 201);
    const body2: any = await res2.json();
    assert.strictEqual(body2.data.id, createdSessionId);
  });

  it('[TEST 06] PATCH /session/:id/profile validates and normalizes profile', async () => {
    OnboardingFeatureFlag.setOverride(true);

    const res = await fetch(`${baseUrl}/api/v2/onboarding/session/${createdSessionId}/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        legalName: '  Alpha Innovations Ltd.  ',
        displayName: 'Alpha Tech',
        websiteUrl: 'https://alpha.example.com',
        industrySector: 'TECHNOLOGY_SAAS',
        countryOfIncorporation: 'US',
        countriesOfOperation: ['US', 'DE'],
        employeeCount: 35,
        organizationType: 'PRIVATE_COMPANY',
        primaryBusinessActivities: ['Cloud Infrastructure'],
        expectedVersion: 1,
      }),
    });

    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.legalName, 'Alpha Innovations Ltd.');
    assert.strictEqual(body.data.employeeCountTier, 'SMALL');
  });

  it('[TEST 07] PATCH /session/:id/profile enforces optimistic concurrency conflict', async () => {
    OnboardingFeatureFlag.setOverride(true);

    // Stale version (expectedVersion 1 when current is 2)
    const resConflict = await fetch(
      `${baseUrl}/api/v2/onboarding/session/${createdSessionId}/profile`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          legalName: 'Alpha Conflict Name',
          industrySector: 'TECHNOLOGY_SAAS',
          countryOfIncorporation: 'US',
          employeeCount: 35,
          expectedVersion: 1,
        }),
      }
    );

    assert.strictEqual(resConflict.status, 409);
    const body: any = await resConflict.json();
    assert.strictEqual(body.success, false);
  });

  it('[TEST 08] PUT /session/:id/responses validates stage responses', async () => {
    OnboardingFeatureFlag.setOverride(true);

    const resValid = await fetch(
      `${baseUrl}/api/v2/onboarding/session/${createdSessionId}/responses`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenA}`,
        },
        body: JSON.stringify({
          stage: 3,
          responses: {
            biz_q1_cloud_hosting: 'YES',
            biz_q1_followup_providers: ['AWS', 'AZURE'],
            biz_q2_personal_data: 'YES',
            biz_q2_followup_data_types: ['CUSTOMER_PII'],
            biz_q3_ai_usage: 'NO',
            biz_q4_remote_work: 'HYBRID',
            biz_q5_third_party_vendors: 'CRITICAL_DEPENDENCE',
            biz_q6_regulatory_oversight: 'YES',
            biz_q7_payment_processing: 'YES_OUTSOURCED',
            biz_q8_custom_software_development: 'IN_HOUSE',
            biz_q9_b2b_vs_b2c: 'B2B',
            biz_q10_customer_audit_requests: 'FREQUENT',
          },
        }),
      }
    );

    assert.strictEqual(resValid.status, 200);
    const body: any = await resValid.json();
    assert.strictEqual(body.success, true);
  });

  it('[TEST 09] GET /session/:id/review computes practice summary & provenance labels', async () => {
    OnboardingFeatureFlag.setOverride(true);

    // Save Stage 5 responses first
    await fetch(`${baseUrl}/api/v2/onboarding/session/${createdSessionId}/responses`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        stage: 5,
        responses: {
          sec_q1_documented_policies: 'YES',
          sec_q2_awareness_training: 'YES',
          sec_q3_asset_inventory: 'PARTIALLY',
          sec_q4_risk_assessments: 'NO',
          sec_q5_vulnerability_assessments: 'NOT_SURE',
          sec_q6_incident_response: 'NOT_APPLICABLE',
          sec_q7_supplier_review: 'PARTIALLY',
          sec_q8_internal_audits: 'NO',
          selected_objectives: ['ISO27001', 'SOC2'],
        },
      }),
    });

    const resReview = await fetch(`${baseUrl}/api/v2/onboarding/session/${createdSessionId}/review`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.strictEqual(resReview.status, 200);
    const body: any = await resReview.json();
    assert.strictEqual(body.success, true);

    const { profile, practiceSummary, objectives } = body.data;
    assert.strictEqual(profile.legalName.provenance, 'CUSTOMER_DECLARED');
    assert.strictEqual(profile.derivedSizeBand.provenance, 'SYSTEM_DERIVED');

    // Practice summary verification
    assert.strictEqual(practiceSummary.totalPracticesAssessed, 8);
    assert.strictEqual(practiceSummary.gapCount, 4); // 2 partially + 2 no
    assert.strictEqual(practiceSummary.scoringDisabled, true);

    // Objectives review
    assert.strictEqual(objectives.length, 2);
    assert.strictEqual(objectives[0].code, 'ISO27001');
  });

  it('[TEST 10] POST /session/:id/confirm creates immutable profile version snapshot', async () => {
    OnboardingFeatureFlag.setOverride(true);

    const res = await fetch(`${baseUrl}/api/v2/onboarding/session/${createdSessionId}/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        expectedVersion: 1,
        approvalBasis: 'single-person approval, no independent review',
      }),
    });

    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.data.versionNumber, 1);
    assert.strictEqual(body.data.approvalBasis, 'single-person approval, no independent review');
  });

  it('[TEST 11] POST /session/:id/provision returns safe 503 blocked by Decision 10', async () => {
    OnboardingFeatureFlag.setOverride(true);

    const res = await fetch(`${baseUrl}/api/v2/onboarding/session/${createdSessionId}/provision`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.strictEqual(res.status, 503);
    const body: any = await res.json();
    assert.strictEqual(body.code, 'PROVISIONING_BLOCKED_BY_DEPENDENCY');
    assert.strictEqual(body.launchStepStatus, 'BLOCKED_BY_DEPENDENCY');
  });

  it('[TEST 12] cross-tenant isolation: Tenant B cannot access Tenant A session (404 not found)', async () => {
    OnboardingFeatureFlag.setOverride(true);

    const res = await fetch(`${baseUrl}/api/v2/onboarding/session/${createdSessionId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });

    // Strict 404 not found semantics (zero existence leakage)
    assert.strictEqual(res.status, 404);
  });
});
