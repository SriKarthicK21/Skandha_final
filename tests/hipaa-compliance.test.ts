// ============================================================================
// SKANDA ENTERPRISE GRC: HIPAA SECURITY, PRIVACY & BREACH TEST SUITE
// Path: tests/hipaa-compliance.test.ts
//
// Runs against an isolated disposable SQLite database in os.tmpdir().
// Never reads, writes, or modifies data/skanda.sqlite.
// ============================================================================

import { strict as assert } from 'assert';
import os from 'os';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { PassThrough } from 'stream';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'skanda-hipaa-test-'));
const tmpDbPath = path.join(tmpDir, 'hipaa-disposable.sqlite');
process.env.SQLITE_DB_PATH = tmpDbPath;
process.env.NODE_ENV = 'test';

let passed = 0;
let failed = 0;
const failures: string[] = [];

async function test(name: string, fn: () => Promise<void> | void): Promise<void> {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err: any) {
    failed++;
    failures.push(`✗ ${name}: ${err?.message || String(err)}`);
    console.log(`  ✗ ${name}: ${err?.message || String(err)}`);
  }
}

async function run(): Promise<void> {
  // Dynamic imports guarantee process.env.SQLITE_DB_PATH is applied before sqliteManager initializes
  const { hipaaRouter } = await import('../server/hipaaRoutes.js');
  const { signJwtToken } = await import('../server/middleware/authMiddleware.js');
  const { sqliteManager } = await import('../server/db/sqliteManager.js');
  const { HIPAA_SPECIFICATIONS } = await import('../src/data/hipaaMasterData.js');

  assert.equal(sqliteManager.getDbPath(), tmpDbPath, 'SQLite must run on disposable temp DB');

  const app = express();
  app.use(express.json());
  app.use('/api/v1/hipaa', hipaaRouter);

  const cisoTenantA = signJwtToken({
    userId: 'usr-ciso-a',
    email: 'ciso@alpha-health.test',
    tenantId: 'tenant-alpha',
    role: 'CISO',
  });
  const cisoTenantB = signJwtToken({
    userId: 'usr-ciso-b',
    email: 'ciso@beta-health.test',
    tenantId: 'tenant-beta',
    role: 'CISO',
  });
  const externalAuditorA = signJwtToken({
    userId: 'usr-aud-a',
    email: 'auditor@external.test',
    tenantId: 'tenant-alpha',
    role: 'EXTERNAL_AUDITOR',
  });

  async function api(
    method: string,
    route: string,
    token?: string,
    body?: Record<string, unknown>
  ): Promise<{ status: number; json: any }> {
    return new Promise((resolve, reject) => {
      const socket = new PassThrough() as any;
      socket.remoteAddress = '127.0.0.1';
      socket.writable = true;

      const req = new http.IncomingMessage(socket);
      req.method = method.toUpperCase();
      req.url = `/api/v1/hipaa${route}`;
      req.headers = { host: '127.0.0.1' };
      if (token) req.headers['authorization'] = `Bearer ${token}`;

      const payloadStr = body ? JSON.stringify(body) : '';
      if (body) {
        req.headers['content-type'] = 'application/json';
        req.headers['content-length'] = String(Buffer.byteLength(payloadStr));
      }

      const res = new http.ServerResponse(req);
      const chunks: Buffer[] = [];
      const captureSocket = new PassThrough();
      captureSocket.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      (captureSocket as any).writable = true;
      res.assignSocket(captureSocket as any);

      res.on('finish', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        const splitIdx = raw.indexOf('\r\n\r\n');
        const bodyText = splitIdx >= 0 ? raw.slice(splitIdx + 4) : raw;
        let json: any = {};
        try {
          json = bodyText ? JSON.parse(bodyText) : {};
        } catch {
          json = { raw: bodyText };
        }
        resolve({ status: res.statusCode, json });
      });
      res.on('error', reject);

      app(req as any, res as any);

      if (payloadStr) req.push(payloadStr);
      req.push(null);
    });
  }

  try {
    console.log('\n── HIPAA Compliance Suite ──');

    await test('Catalog loads 54 statutory HIPAA specifications across 6 rules', () => {
      assert.equal(HIPAA_SPECIFICATIONS.length, 54);
    });

    await test('Fail-closed 401 when unauthenticated requests hit /overview', async () => {
      const res = await api('GET', '/overview');
      assert.equal(res.status, 401);
    });

    await test('RBAC 403 blocks EXTERNAL_AUDITOR from mutating safeguards, risks, BAAs, or breaches', async () => {
      const r1 = await api('PUT', '/safeguards/hipaa-164-308-a-1-ii-a', externalAuditorA, {
        status: 'IMPLEMENTED',
      });
      assert.equal(r1.status, 403);

      const r2 = await api('POST', '/risk-analyses', externalAuditorA, {
        assetSystem: 'EHR Core',
        ephiRepository: 'RDS Postgres',
        threatVulnerability: 'Unpatched CVE',
        likelihood: 4,
        impact: 5,
      });
      assert.equal(r2.status, 403);

      const r3 = await api('POST', '/baas', externalAuditorA, {
        vendorName: 'Cloud Billing Inc',
        serviceScope: 'Claims Clearinghouse',
      });
      assert.equal(r3.status, 403);

      const r4 = await api('POST', '/breaches', externalAuditorA, {
        incidentTitle: 'Misdirected fax',
        discoveryDate: '2026-01-01',
        affectedIndividualsCount: 12,
        ephiInvolvedCategories: 'Demographics',
      });
      assert.equal(r4.status, 403);
    });

    await test('Zero-PHI guard (422 RAW_PHI_PROHIBITED) rejects SSN and MRN across all write paths', async () => {
      const ssnRes = await api('PUT', '/safeguards/hipaa-164-308-a-1-ii-a', cisoTenantA, {
        status: 'IMPLEMENTED',
        evidenceRef: 'Audit sample patient 123-45-6789 exported',
      });
      assert.equal(ssnRes.status, 422);
      assert.equal(ssnRes.json.code, 'RAW_PHI_PROHIBITED');

      const mrnRisk = await api('POST', '/risk-analyses', cisoTenantA, {
        assetSystem: 'Patient Portal',
        ephiRepository: 'S3 Clinical Bucket',
        threatVulnerability: 'Leak involving MRN: 998877',
        likelihood: 3,
        impact: 4,
      });
      assert.equal(mrnRisk.status, 422);
      assert.equal(mrnRisk.json.code, 'RAW_PHI_PROHIBITED');

      const ssnBaa = await api('POST', '/baas', cisoTenantA, {
        vendorName: 'Imaging Vendor',
        serviceScope: 'DICOM Archive',
        notes: 'Contact SSN 987-65-4321 leaked in test note',
      });
      assert.equal(ssnBaa.status, 422);
      assert.equal(ssnBaa.json.code, 'RAW_PHI_PROHIBITED');

      const mrnBreach = await api('POST', '/breaches', cisoTenantA, {
        incidentTitle: 'Unauthorized export MRN=ABCD-1234',
        discoveryDate: '2026-02-01',
        affectedIndividualsCount: 10,
        ephiInvolvedCategories: 'Lab results',
      });
      assert.equal(mrnBreach.status, 422);
      assert.equal(mrnBreach.json.code, 'RAW_PHI_PROHIBITED');
    });

    await test('45 CFR § 164.306(d)(3) blocks REQUIRED -> NOT_APPLICABLE and enforces ADDRESSABLE rationale >= 10 chars', async () => {
      const reqNa = await api('PUT', '/safeguards/hipaa-164-308-a-1-ii-a', cisoTenantA, {
        status: 'NOT_APPLICABLE',
        addressableRationale: 'Should still be rejected for REQUIRED specification',
      });
      assert.equal(reqNa.status, 400);
      assert.equal(reqNa.json.code, 'REQUIRED_SPEC_CANNOT_BE_NA');

      const addrShort = await api('PUT', '/safeguards/hipaa-164-308-a-3-ii-a', cisoTenantA, {
        status: 'ADDRESSABLE_EQUIVALENT',
        addressableRationale: 'short',
      });
      assert.equal(addrShort.status, 400);
      assert.equal(addrShort.json.code, 'RATIONALE_REQUIRED');

      const addrValid = await api('PUT', '/safeguards/hipaa-164-308-a-3-ii-a', cisoTenantA, {
        status: 'ADDRESSABLE_EQUIVALENT',
        addressableRationale: 'Compensating PAM session recording & JIT approval workflow enforced.',
        evidenceRef: 'DOC-IAM-042',
      });
      assert.equal(addrValid.status, 200);
      assert.equal(addrValid.json.data.status, 'ADDRESSABLE_EQUIVALENT');
    });

    await test('Live readiness percentage recalculates strictly from tenant persisted safeguards', async () => {
      const before = await api('GET', '/overview', cisoTenantA);
      assert.equal(before.status, 200);
      const initialPct = before.json.data.overallReadinessPercent;
      assert.equal(before.json.data.completedCount, 1);

      const upd = await api('PUT', '/safeguards/hipaa-164-308-a-1-ii-a', cisoTenantA, {
        status: 'IMPLEMENTED',
        evidenceRef: 'SRA-2026-Q1',
      });
      assert.equal(upd.status, 200);

      const after = await api('GET', '/overview', cisoTenantA);
      assert.equal(after.status, 200);
      assert.equal(after.json.data.completedCount, 2);
      assert.ok(after.json.data.overallReadinessPercent > initialPct);
    });

    await test('Strict tenant isolation across safeguards, risks, BAAs, breaches, and cross-tenant PATCH 404', async () => {
      const createdRisk = await api('POST', '/risk-analyses', cisoTenantA, {
        assetSystem: 'FHIR Gateway',
        ephiRepository: 'Aurora PostgreSQL ePHI Cluster',
        threatVulnerability: 'Missing MFA on emergency break-glass admin role',
        likelihood: 4,
        impact: 5,
        mitigationPlan: 'Enforce hardware WebAuthn tokens',
      });
      assert.equal(createdRisk.status, 201);
      assert.equal(createdRisk.json.data.riskScore, 20);
      assert.equal(createdRisk.json.data.riskLevel, 'CRITICAL');
      const riskId = createdRisk.json.data.id;

      await api('POST', '/baas', cisoTenantA, {
        vendorName: 'HealthCloud Vault LLC',
        serviceScope: 'Managed Backup Storage',
        agreementStatus: 'EXECUTED',
        securityAddendumVerified: true,
        encryptionAtRestVerified: true,
        breachSlaHours: 24,
      });

      const tenantBRisks = await api('GET', '/risk-analyses', cisoTenantB);
      assert.equal(tenantBRisks.status, 200);
      assert.equal(tenantBRisks.json.count, 0);

      const tenantBBaas = await api('GET', '/baas', cisoTenantB);
      assert.equal(tenantBBaas.status, 200);
      assert.equal(tenantBBaas.json.count, 0);

      const tenantBOverview = await api('GET', '/overview', cisoTenantB);
      assert.equal(tenantBOverview.status, 200);
      assert.equal(tenantBOverview.json.data.completedCount, 0);
      assert.equal(tenantBOverview.json.data.overallReadinessPercent, 0);

      const crossPatch = await api('PATCH', `/risk-analyses/${riskId}`, cisoTenantB, {
        status: 'MITIGATED',
      });
      assert.equal(crossPatch.status, 404);
    });

    await test('Breach Notification auto-calculates 60-day deadline and >=500 HHS OCR + Media tiering', async () => {
      const major = await api('POST', '/breaches', cisoTenantA, {
        incidentTitle: 'Misconfigured diagnostic report portal endpoint',
        discoveryDate: '2026-01-01',
        affectedIndividualsCount: 540,
        ephiInvolvedCategories: 'Diagnostic dates and billing codes (de-identified summary)',
        lowProbabilityDetermination: 'PRESUMED_BREACH',
      });
      assert.equal(major.status, 201);
      assert.equal(major.json.data.notificationDeadline60d, '2026-03-02');
      assert.equal(major.json.data.hhsOcrTier, 'IMMEDIATE_60D_GE_500');
      assert.equal(major.json.data.mediaNoticeRequired, true);

      const minor = await api('POST', '/breaches', cisoTenantA, {
        incidentTitle: 'Misdirected encrypted USB awaiting remote wipe confirmation',
        discoveryDate: '2026-04-01',
        affectedIndividualsCount: 18,
        ephiInvolvedCategories: 'Appointment scheduling logs',
        lowProbabilityDetermination: 'LOW_PROBABILITY_DOCUMENTED',
      });
      assert.equal(minor.status, 201);
      assert.equal(minor.json.data.notificationDeadline60d, '2026-05-31');
      assert.equal(minor.json.data.hhsOcrTier, 'ANNUAL_LOG_LT_500');
      assert.equal(minor.json.data.mediaNoticeRequired, false);
    });
  } finally {
    try {
      sqliteManager.getDb()?.close?.();
    } catch { /* ignore cleanup errors */ }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log(`\nHIPAA Suite Results: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.error(failures.join('\n'));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
