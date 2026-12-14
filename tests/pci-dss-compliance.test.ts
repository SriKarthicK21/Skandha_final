// ============================================================================
// SKANDA ENTERPRISE GRC: PCI DSS v4.0.1 COMPLIANCE TEST SUITE
// Path: tests/pci-dss-compliance.test.ts
//
// Runs against an isolated disposable SQLite database in os.tmpdir().
// Never reads, writes, or modifies data/skanda.sqlite.
// ============================================================================

import { strict as assert } from 'assert';
import crypto from 'crypto';
import os from 'os';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { PassThrough } from 'stream';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'skanda-pci-test-'));
const tmpDbPath = path.join(tmpDir, 'pci-disposable.sqlite');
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
  const { pciDssRouter } = await import('../server/pciDssRoutes.js');
  const { signJwtToken } = await import('../server/middleware/authMiddleware.js');
  const { sqliteManager } = await import('../server/db/sqliteManager.js');
  const { PCI_REQUIREMENTS, PCI_PRINCIPAL_REQUIREMENTS } = await import('../src/data/pciDssMasterData.js');

  assert.equal(sqliteManager.getDbPath(), tmpDbPath, 'SQLite must run on disposable temp DB');

  const app = express();
  app.use(express.json());
  app.use('/api/v1/pci-dss', pciDssRouter);

  const cisoA = signJwtToken({
    userId: 'usr-ciso-a',
    email: 'ciso@merchant-a.test',
    tenantId: 'tenant-pci-alpha',
    role: 'CISO',
  });
  const cisoB = signJwtToken({
    userId: 'usr-ciso-b',
    email: 'ciso@merchant-b.test',
    tenantId: 'tenant-pci-beta',
    role: 'CISO',
  });
  const externalAuditorA = signJwtToken({
    userId: 'usr-aud-a',
    email: 'qsa-ro@external.test',
    tenantId: 'tenant-pci-alpha',
    role: 'EXTERNAL_AUDITOR',
  });

  async function api(
    method: string,
    route: string,
    token?: string,
    body?: Record<string, unknown>
  ): Promise<{ status: number; json: any; rawText: string; headers: http.OutgoingHttpHeaders }> {
    return new Promise((resolve, reject) => {
      const socket = new PassThrough() as any;
      socket.remoteAddress = '127.0.0.1';
      socket.writable = true;

      const req = new http.IncomingMessage(socket);
      req.method = method.toUpperCase();
      req.url = `/api/v1/pci-dss${route}`;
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
        resolve({ status: res.statusCode, json, rawText: bodyText, headers: res.getHeaders() });
      });
      res.on('error', reject);

      app(req as any, res as any);

      if (payloadStr) req.push(payloadStr);
      req.push(null);
    });
  }

  try {
    console.log('\n── PCI-DSS v4.0.1 Compliance Suite ──');

    await test('Catalog covers all 12 Principal Requirements across >=45 sub-requirements', () => {
      assert.equal(PCI_PRINCIPAL_REQUIREMENTS.length, 12);
      assert.ok(PCI_REQUIREMENTS.length >= 45);
      for (let reqNum = 1; reqNum <= 12; reqNum++) {
        assert.ok(
          PCI_REQUIREMENTS.some((r) => r.principalReq === reqNum),
          `Missing Requirement ${reqNum}`
        );
      }
    });

    await test('Fail-closed 401 blocks unauthenticated /overview', async () => {
      const res = await api('GET', '/overview');
      assert.equal(res.status, 401);
    });

    await test('RBAC 403 blocks EXTERNAL_AUDITOR from mutating requirements, CDE, scans, TRAs, or SAQ', async () => {
      const r1 = await api('PUT', '/requirements/pci-8-4-2', externalAuditorA, { status: 'IN_PLACE' });
      assert.equal(r1.status, 403);

      const r2 = await api('POST', '/cde-assets', externalAuditorA, {
        assetName: 'Checkout API',
        environmentZone: 'IN_SCOPE_CDE',
        cardDataTreatment: 'TOKENIZED_VAULT',
      });
      assert.equal(r2.status, 403);

      const r3 = await api('POST', '/scans', externalAuditorA, {
        scanType: 'ASV_EXTERNAL',
        vendorOrQsa: 'Qualys ASV',
        scanDate: '2026-06-01',
      });
      assert.equal(r3.status, 403);

      const r4 = await api('POST', '/tras', externalAuditorA, {
        requirementRef: '10.4.1.1',
        controlActivity: 'Log review',
        definedFrequency: 'Daily',
        likelihood: 2,
        impact: 4,
        justification: 'Automated SIEM alerts',
      });
      assert.equal(r4.status, 403);

      const r5 = await api('PUT', '/saq-profile', externalAuditorA, { saqType: 'SAQ_A' });
      assert.equal(r5.status, 403);
    });

    await test('Zero-PAN & Zero-SAD guard (422 RAW_PAN_PROHIBITED) rejects Luhn PANs & CVV/Track while allowing masked last-4', async () => {
      const panInEvidence = await api('PUT', '/requirements/pci-3-4-1', cisoA, {
        status: 'IN_PLACE',
        evidenceRef: 'Receipt dump 4111-1111-1111-1111',
      });
      assert.equal(panInEvidence.status, 422);
      assert.equal(panInEvidence.json.code, 'RAW_PAN_PROHIBITED');

      const panInAsset = await api('POST', '/cde-assets', cisoA, {
        assetName: 'Billing DB',
        environmentZone: 'IN_SCOPE_CDE',
        cardDataTreatment: 'AES256_ENCRYPTED',
        notes: 'Test record 5500000000000004 found',
      });
      assert.equal(panInAsset.status, 422);
      assert.equal(panInAsset.json.code, 'RAW_PAN_PROHIBITED');

      const cvvInScan = await api('POST', '/scans', cisoA, {
        scanType: 'CDE_PENTEST',
        vendorOrQsa: 'Bishop Fox',
        scanDate: '2026-06-01',
        notes: 'Captured CVV2: 842 in memory test',
      });
      assert.equal(cvvInScan.status, 422);
      assert.equal(cvvInScan.json.code, 'RAW_PAN_PROHIBITED');

      const trackInTra = await api('POST', '/tras', cisoA, {
        requirementRef: '3.2.1',
        controlActivity: 'Track check',
        definedFrequency: 'Continuous',
        likelihood: 2,
        impact: 4,
        justification: 'Sample ;4111111111111111=2912 rejected',
      });
      assert.equal(trackInTra.status, 422);
      assert.equal(trackInTra.json.code, 'RAW_PAN_PROHIBITED');

      const maskedOk = await api('PUT', '/requirements/pci-3-4-1', cisoA, {
        status: 'IN_PLACE',
        evidenceRef: 'Masked display verified: 4111-XXXX-XXXX-1111 (evd-341)',
      });
      assert.equal(maskedOk.status, 200);
    });

    await test('Defined-Only & Customized Approach rationale validation enforced per PCI DSS v4.0.1', async () => {
      const definedOnlyReject = await api('PUT', '/requirements/pci-3-2-1', cisoA, {
        status: 'CUSTOMIZED_APPROACH',
        customizedRationale: 'Attempting customized approach on SAD non-retention',
      });
      assert.equal(definedOnlyReject.status, 400);
      assert.equal(definedOnlyReject.json.code, 'CUSTOMIZED_APPROACH_PROHIBITED');

      const missingRationale = await api('PUT', '/requirements/pci-8-4-2', cisoA, {
        status: 'CUSTOMIZED_APPROACH',
        customizedRationale: 'too short',
      });
      assert.equal(missingRationale.status, 400);
      assert.equal(missingRationale.json.code, 'RATIONALE_REQUIRED');

      const customizedOk = await api('PUT', '/requirements/pci-8-4-2', cisoA, {
        status: 'CUSTOMIZED_APPROACH',
        customizedRationale: 'Hardware mTLS workload certs paired with short-lived OIDC tokens documented in TRA.',
        evidenceRef: 'TRA-842-CUSTOM',
      });
      assert.equal(customizedOk.status, 200);
      assert.equal(customizedOk.json.data.status, 'CUSTOMIZED_APPROACH');
    });

    await test('ASV scan forces FAIL when CVSS >= 4.0 findings > 0 & computes 90-day / 180-day SP schedules', async () => {
      const failAsv = await api('POST', '/scans', cisoA, {
        scanType: 'ASV_EXTERNAL',
        vendorOrQsa: 'Qualys PCI ASV',
        scanDate: '2026-01-01',
        openCvss4PlusVulns: 2,
        scanResult: 'PASS', // Caller tries PASS despite 2 CVSS>=4.0 findings -> must force FAIL
      });
      assert.equal(failAsv.status, 201);
      assert.equal(failAsv.json.data.scanResult, 'FAIL');
      assert.equal(failAsv.json.data.nextDueDate, '2026-04-01');

      await api('PUT', '/saq-profile', cisoA, {
        entityRole: 'SERVICE_PROVIDER',
        merchantLevel: 'LEVEL_1',
        saqType: 'QSA_ROC',
      });
      const spSeg = await api('POST', '/scans', cisoA, {
        scanType: 'SEGMENTATION_PENTEST',
        vendorOrQsa: 'QSA Labs',
        scanDate: '2026-01-01',
        openCvss4PlusVulns: 0,
      });
      assert.equal(spSeg.status, 201);
      assert.equal(spSeg.json.data.scanResult, 'PASS');
      assert.equal(spSeg.json.data.nextDueDate, '2026-06-30');
    });

    await test('Strict tenant isolation across CDE assets, scans, TRAs, SAQ, overview, and cross-tenant PATCH 404', async () => {
      const assetA = await api('POST', '/cde-assets', cisoA, {
        assetName: 'Stripe Vault Token Proxy',
        environmentZone: 'IN_SCOPE_CDE',
        cardDataTreatment: 'TOKENIZED_VAULT',
        mfaEnforcedReq842: true,
        segmentationVerified: true,
      });
      assert.equal(assetA.status, 201);

      const assetsB = await api('GET', '/cde-assets', cisoB);
      assert.equal(assetsB.status, 200);
      assert.equal(assetsB.json.count, 0);

      const scansB = await api('GET', '/scans', cisoB);
      assert.equal(scansB.status, 200);
      assert.equal(scansB.json.count, 0);

      const ovB = await api('GET', '/overview', cisoB);
      assert.equal(ovB.status, 200);
      assert.equal(ovB.json.data.satisfiedCount, 0);
      assert.equal(ovB.json.data.overallReadinessPercent, 0);

      const crossPatch = await api('PATCH', `/cde-assets/${assetA.json.data.id}`, cisoB, {
        mfaEnforcedReq842: false,
      });
      assert.equal(crossPatch.status, 404);
    });

    await test('Live overview recalculates readiness & tracks customized approaches cleanly', async () => {
      const ovA = await api('GET', '/overview', cisoA);
      assert.equal(ovA.status, 200);
      assert.equal(ovA.json.data.satisfiedCount, 2); // 3.4.1 IN_PLACE + 8.4.2 CUSTOMIZED_APPROACH
      assert.equal(ovA.json.data.customizedApproachCount, 1);
      assert.ok(ovA.json.data.overallReadinessPercent > 0);
      assert.equal(ovA.json.data.cdeInScopeAssets, 1);
      assert.equal(ovA.json.data.cdeMfaCoveredCount, 1);
      assert.equal(ovA.json.data.saqProfile.entityRole, 'SERVICE_PROVIDER');
    });

    await test('Strict input enum, ISO date, URL scheme & CSV formula injection guards hold', async () => {
      const badDate = await api('POST', '/scans', cisoA, {
        scanType: 'ASV_EXTERNAL',
        vendorOrQsa: 'Qualys',
        scanDate: 'not-a-date',
      });
      assert.equal(badDate.status, 400);
      assert.equal(badDate.json.code, 'INVALID_DATE');

      const badEnum = await api('POST', '/tpsp-vendors', cisoA, {
        vendorName: 'Processor X',
        serviceScope: 'Gateway',
        aocStatus: 'FAKE_STATUS',
      });
      assert.equal(badEnum.status, 400);
      assert.equal(badEnum.json.code, 'INVALID_ENUM');

      const badScript = await api('POST', '/payment-scripts', cisoA, {
        pagePath: '/checkout',
        scriptUrl: 'javascript:alert(1)',
        businessJustification: 'XSS test',
      });
      assert.equal(badScript.status, 400);
      assert.equal(badScript.json.code, 'INVALID_SCRIPT_URL');
    });

    await test('TPSP (Req 12.8), Payment Scripts (Req 6.4.3), 8-Gate AoC Readiness & Checksummed Export work end-to-end', async () => {
      const tpsp = await api('POST', '/tpsp-vendors', cisoA, {
        vendorName: '=cmd|formula_injection_probe',
        serviceScope: 'Hosted Card Vault',
        aocStatus: 'CURRENT',
        aocExpiryDate: '2027-01-15',
        req1285MatrixSigned: true,
      });
      assert.equal(tpsp.status, 201);

      const script = await api('POST', '/payment-scripts', cisoA, {
        pagePath: '/checkout',
        scriptUrl: 'https://js.stripe.com/v3/',
        businessJustification: 'Tokenizes consumer card form without PAN reaching origin server',
        integrityMethod: 'SRI_HASH',
        sriDigestSha384: 'sha384-abc123',
        tamperAlertActive: true,
        approvalStatus: 'AUTHORIZED',
      });
      assert.equal(script.status, 201);

      // Cross-tenant delete blocked with 404
      const crossDel = await api('DELETE', `/tpsp-vendors/${tpsp.json.data.id}`, cisoB);
      assert.equal(crossDel.status, 404);

      const readiness = await api('GET', '/aoc-readiness', cisoA);
      assert.equal(readiness.status, 200);
      assert.equal(readiness.json.data.totalGatesCount, 8);
      assert.equal(readiness.json.data.readyForAttestation, false); // Requirements still incomplete & ASV failed

      const jsonExport = await api('GET', '/aoc-export?format=json', cisoA);
      assert.equal(jsonExport.status, 200);
      assert.equal(jsonExport.headers['x-content-type-options'], 'nosniff');
      const expectedSha = crypto.createHash('sha256').update(jsonExport.rawText, 'utf8').digest('hex');
      assert.equal(jsonExport.headers['x-skanda-integrity-sha256'], expectedSha);

      const csvExport = await api('GET', '/aoc-export?format=csv', cisoA);
      assert.equal(csvExport.status, 200);
      assert.ok(csvExport.rawText.includes("'=cmd|formula_injection_probe"), 'CSV must neutralize formula injection');
      const expectedCsvSha = crypto.createHash('sha256').update(csvExport.rawText, 'utf8').digest('hex');
      assert.equal(csvExport.headers['x-skanda-integrity-sha256'], expectedCsvSha);

      const health = await api('GET', '/health', cisoA);
      assert.equal(health.status, 200);
      assert.equal(health.json.data.zeroPanGuardActive, true);
      assert.equal(health.json.data.tablesVerified.length, 7);

      const xwalk = await api('GET', '/crosswalk-summary', cisoA);
      assert.equal(xwalk.status, 200);
      assert.equal(xwalk.json.data.length, 3);
    });

    await test('Production mode fails closed (503 PERSISTENCE_UNAVAILABLE) if schema missing on DB', async () => {
      const { sqliteManager: sm } = await import('../server/db/sqliteManager.js');
      const { pciDssComplianceService: svc } = await import('../server/services/pci/PciDssComplianceService.js');
      const prevEnv = process.env.NODE_ENV;
      try {
        // Simulate unmigrated production DB by dropping one PCI table and resetting initialized cache
        sm.getDb().exec('DROP TABLE IF EXISTS pci_tpsp_vendors');
        (svc as any).initializedDbPaths.clear();
        process.env.NODE_ENV = 'production';

        const prodBlocked = await api('GET', '/overview', cisoA);
        assert.equal(prodBlocked.status, 503);
        assert.equal(prodBlocked.json.code, 'PERSISTENCE_UNAVAILABLE');
      } finally {
        process.env.NODE_ENV = prevEnv;
      }
    });
  } finally {
    try {
      sqliteManager.getDb()?.close?.();
    } catch { /* ignore cleanup errors */ }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log(`\nPCI-DSS Suite Results: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.error(failures.join('\n'));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal PCI-DSS test runner error:', err);
  process.exit(1);
});
