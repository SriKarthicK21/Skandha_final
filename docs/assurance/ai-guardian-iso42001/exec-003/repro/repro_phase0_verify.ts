import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import express from 'express';
import { JSDOM } from 'jsdom';

import { deviceRouter } from '../../../../../server/routes/deviceRoutes.ts';
import { telemetryRouter } from '../../../../../server/routes/telemetryRoutes.ts';
import { policyRouter } from '../../../../../server/routes/policyRoutes.ts';
import { iso42001Router } from '../../../../../server/iso42001Routes.ts';
import { authenticateDevice, rejectClientAssertedIdentity } from '../../../../../server/middleware/deviceAuthMiddleware.ts';
import { DeviceTokenService } from '../../../../../server/services/aiGuardian/device/tokenService.ts';
import { ActivationLockGuard } from '../../../../../server/services/aiGuardian/activationLock.ts';
import { LocalDevelopmentKmsProvider } from '../../../../../server/services/aiGuardian/crypto/KeyProvider.ts';
import { EnrollmentService } from '../../../../../server/services/aiGuardian/device/enrollmentService.ts';
import { buildCanonicalEnrollmentMessage } from '../../../../../server/services/aiGuardian/device/cryptoUtils.ts';
import { PolicyService } from '../../../../../server/services/aiGuardian/policy/policyService.ts';
import { PolicyCompiler } from '../../../../../server/services/aiGuardian/policy/compiler.ts';
import { OutboundDataProtection } from '../../../../../server/services/ai/gateway/OutboundDataProtection.ts';
import { GeminiProviderAdapter } from '../../../../../server/services/ai/providers/gemini/GeminiProviderAdapter.ts';
import { EnvSecretProvider } from '../../../../../server/services/ai/secrets/EnvSecretProvider.ts';
import { CryptographicWormLedger } from '../../../../../server/services/CryptographicWormLedger.ts';
import { signJwtToken } from '../../../../../server/middleware/authMiddleware.ts';
import { ROLES, ROLE_PERMISSIONS } from '../../../../../server/rbac/permissions.ts';
import { scanText, redactText } from '../../../../../extension/lib/detectors.js';
import { getAdapterForPlatform } from '../../../../../extension/lib/adapters/index.js';
import { createInternalTenantScope } from '../../../../../server/lib/tenantScope.ts';

const REPO = process.cwd();
const RUN_OUT = path.join(REPO, 'docs/assurance/ai-guardian-iso42001/exec-003/runs/revalidation');
fs.mkdirSync(RUN_OUT, { recursive: true });

function dispatch(app: any, opts: { method: string; url: string; headers?: Record<string, string>; body?: any; deviceDb?: any; timeoutMs?: number }) {
  return new Promise<{ status: number; body: any; hung: boolean; elapsedMs: number }>((resolve) => {
    const t0 = Date.now();
    const hdrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(opts.headers || {})) hdrs[k.toLowerCase()] = v;
    if (!hdrs.host) hdrs.host = '127.0.0.1';
    if (opts.body !== undefined && !hdrs['content-type']) hdrs['content-type'] = 'application/json';

    const req: any = new EventEmitter();
    req.method = opts.method.toUpperCase();
    req.url = opts.url;
    req.originalUrl = opts.url;
    req.headers = hdrs;
    req.body = opts.body;
    if (opts.body !== undefined) req._body = true;
    req.query = {};
    req.ip = '127.0.0.1';
    req.socket = { remoteAddress: '127.0.0.1' };
    req.connection = req.socket;
    req.deviceDb = opts.deviceDb;
    req.get = (n: string) => hdrs[n.toLowerCase()];
    req.header = req.get;

    const chunks: Buffer[] = [];
    let finished = false;
    const tmr = setTimeout(() => {
      if (!finished) {
        finished = true;
        resolve({ status: 599, body: { error: 'HARD_TIMEOUT_HUNG' }, hung: true, elapsedMs: Date.now() - t0 });
      }
    }, opts.timeoutMs ?? 200);

    const resHeaders: Record<string, any> = {};
    const res: any = Object.create(app.response);
    EventEmitter.call(res);
    res.locals = {};
    res.statusCode = 200;
    res.req = req;
    res.status = (c: number) => { res.statusCode = c; return res; };
    res.setHeader = (k: string, v: any) => { resHeaders[k.toLowerCase()] = v; return res; };
    res.getHeader = (k: string) => resHeaders[k.toLowerCase()];
    res.removeHeader = (k: string) => { delete resHeaders[k.toLowerCase()]; };
    res.set = res.setHeader;
    res.header = res.setHeader;
    res.writeHead = (c: number) => { res.statusCode = c; return res; };
    res.write = (c: any) => { if (c != null) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))); return true; };
    res.end = (c?: any) => {
      if (finished) return res;
      finished = true;
      clearTimeout(tmr);
      if (c != null) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c)));
      const txt = Buffer.concat(chunks).toString('utf8');
      let parsed = txt;
      try { parsed = txt ? JSON.parse(txt) : null; } catch {}
      resolve({ status: res.statusCode, body: parsed, hung: false, elapsedMs: Date.now() - t0 });
      return res;
    };
    res.json = (o: any) => { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify(o)); };
    res.send = (p: any) => (typeof p === 'object' && !Buffer.isBuffer(p) ? res.json(p) : res.end(p));

    app.handle(req, res, (err: any) => {
      if (!finished) {
        res.statusCode = err?.statusCode || (err ? 500 : 404);
        res.json({ success: false, error: err?.message || 'NOT_FOUND' });
      }
    });
  });
}

async function main() {
  const db = new DatabaseSync(':memory:');
  for (const f of [
    '018_ai_guardian_security_foundation.sql',
    '019_ztna_webhook_credentials.sql',
    '020_ai_guardian_device_enrollment_registry.sql',
    '021_ai_guardian_telemetry_policy_sync.sql',
  ]) {
    db.exec(fs.readFileSync(path.join(REPO, 'docs/ai-guardian/proposed-migrations', f), 'utf8'));
  }

  const tenantA = 'SKANDA-EX3-A';
  const tenantB = 'SKANDA-EX3-B';
  // Unlock capability properly via TenantScope to test deviceRouter bug accurately
  const s1 = createInternalTenantScope(tenantA, 'ciso-a@skanda.test', 'CISO', 'u-ciso-a');
  const s2 = createInternalTenantScope(tenantA, 'super-a@skanda.test', 'SUPER_ADMINISTRATOR', 'u-sup-a');
  ActivationLockGuard.requestUnlock(s1, 'EXTERNAL_INTEGRATIONS', [{ gateId: 'EX3_TEST', evidenceRef: 'exec-003', verifiedAt: new Date().toISOString() }]);
  ActivationLockGuard.approveUnlock(s2, 'EXTERNAL_INTEGRATIONS', 'EXEC-003 E2 probe');

  // Enroll a device directly via EnrollmentService so we have valid token & keypair
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spkiDer = publicKey.export({ type: 'spki', format: 'der' }) as Buffer;
  const init = EnrollmentService.initiateEnrollment(db, tenantA, 'u-ciso-a');
  const beg = EnrollmentService.beginEnrollment(db, init.enrollmentSecret, spkiDer.toString('base64'));
  const msg = buildCanonicalEnrollmentMessage({
    enrollmentId: init.enrollmentId,
    deviceId: beg.deviceId,
    challengeNonce: crypto.createHash('sha256').update(Buffer.from(beg.challengeNonce, 'utf8')).digest(),
    keyFingerprint: crypto.createHash('sha256').update(spkiDer).digest(),
  });
  const comp = EnrollmentService.completeEnrollment(
    db,
    init.enrollmentId,
    beg.deviceId,
    crypto.sign('sha256', msg, { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64'),
    'P1363'
  );
  const claims = JSON.parse(Buffer.from(comp.accessToken.split('.')[1], 'base64url').toString('utf8'));
  const jwk = publicKey.export({ format: 'jwk' });
  const mkDpop = (htm: string, htu: string, includeAth = true) => {
    const h = Buffer.from(JSON.stringify({ typ: 'dpop+jwt', alg: 'ES256', jwk })).toString('base64url');
    const pay: any = { jti: crypto.randomUUID(), htm, htu, iat: Math.floor(Date.now() / 1000) };
    if (includeAth) pay.ath = crypto.createHash('sha256').update(comp.accessToken).digest('base64url');
    const p = Buffer.from(JSON.stringify(pay)).toString('base64url');
    const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
    return `${h}.${p}.${sig}`;
  };

  const out: any = {
    executedAt: new Date().toISOString(),
    ws01: {},
    ws02: {},
    ws03: {},
    ws04: {},
    ws05: {},
    p1: {},
  };

  try {
    // WS-01 H1: Uninvoked authenticateDevice vs invoked authenticateDevice control comparison
    const rawApp = express();
    rawApp.use('/api/v1/ai-guardian/policy', policyRouter);
    rawApp.use('/api/v1/ai-guardian/telemetry', telemetryRouter);
    rawApp.use('/api/v1/ai-guardian/device', deviceRouter);

    const fixedApp = express();
    fixedApp.get('/fixed-probe', rejectClientAssertedIdentity, authenticateDevice((r: any) => r.deviceDb), (_req: any, res: any) => res.status(200).json({ ok: true }));

    const rPol = await dispatch(rawApp, { method: 'GET', url: '/api/v1/ai-guardian/policy/current', headers: { Authorization: `DPoP ${comp.accessToken}`, DPoP: mkDpop('GET', '/api/v1/ai-guardian/policy/current') }, deviceDb: db, timeoutMs: 200 });
    const rTel = await dispatch(rawApp, { method: 'POST', url: '/api/v1/ai-guardian/telemetry/events/batch', headers: { Authorization: `DPoP ${comp.accessToken}`, DPoP: mkDpop('POST', '/api/v1/ai-guardian/telemetry/events/batch') }, body: { events: [] }, deviceDb: db, timeoutMs: 200 });
    const rFixed = await dispatch(fixedApp, { method: 'GET', url: '/fixed-probe', headers: { Authorization: `DPoP ${comp.accessToken}`, DPoP: mkDpop('GET', '/fixed-probe') }, deviceDb: db, timeoutMs: 200 });

    // WS-01 H2: deviceRouter passes string tenantId -> permanent 423 despite UNLOCKED TenantScope!
    const jwtTenantA = signJwtToken({ userId: 'u-ciso-a', email: 'ciso-a@skanda.test', tenantId: tenantA, role: ROLES.CISO, permissions: [...ROLE_PERMISSIONS[ROLES.CISO]] });
    const appWithJwt = express();
    appWithJwt.use('/api/v1/ai-guardian/device', (req: any, _res, next) => { req.tenantContext = { tenantId: tenantA, userId: 'u-ciso-a', email: 'ciso-a@skanda.test', role: ROLES.CISO }; next(); }, deviceRouter);
    const rDevLock = await dispatch(appWithJwt, { method: 'GET', url: '/api/v1/ai-guardian/device/', deviceDb: db, timeoutMs: 200 });

    // WS-01 H3: authenticateDevice DB null fail-open
    const nullDbApp = express();
    nullDbApp.get('/null-db', authenticateDevice(() => null), (req: any, res: any) => res.status(200).json({ bypassed: true, userId: req.deviceContext?.userId }));
    const rNullDb = await dispatch(nullDbApp, { method: 'GET', url: '/null-db', headers: { Authorization: `DPoP ${comp.accessToken}`, DPoP: mkDpop('GET', '/null-db') }, timeoutMs: 200 });

    // WS-01 H4: optional ath in verifyDPoPProof
    const dpopNoAth = mkDpop('GET', '/fixed-probe', false);
    const vNoAth = DeviceTokenService.verifyDPoPProof({ proofString: dpopNoAth, expectedMethod: 'GET', expectedUrlPath: '/fixed-probe', accessToken: comp.accessToken, expectedJkt: claims.cnf.jkt, db });

    out.ws01 = {
      policyHung: rPol.hung,
      policyStatus: rPol.status,
      telemetryHung: rTel.hung,
      telemetryStatus: rTel.status,
      controlProbeStatus: rFixed.status,
      controlProbeMs: rFixed.elapsedMs,
      deviceListWithUnlockedTenantScope: { status: rDevLock.status, code: rDevLock.body?.code, error: rDevLock.body?.error },
      dbNullFailOpen: { status: rNullDb.status, body: rNullDb.body },
      dpopMissingAthAccepted: vNoAth.valid,
    };

    // WS-02: Tenant isolation checks (ISO /suppliers + localStorage + global telemetry PK)
    const isoApp = express();
    isoApp.use('/api/v1/iso42001', iso42001Router);
    const jwtIsoA = signJwtToken({ userId: 'u-a', email: 'a@skanda.test', tenantId: tenantA, role: ROLES.CISO, permissions: [...ROLE_PERMISSIONS[ROLES.CISO]] });
    const jwtIsoB = signJwtToken({ userId: 'u-b', email: 'b@skanda.test', tenantId: tenantB, role: ROLES.CISO, permissions: [...ROLE_PERMISSIONS[ROLES.CISO]] });
    const rSupA = await dispatch(isoApp, { method: 'GET', url: '/api/v1/iso42001/suppliers', headers: { Authorization: `Bearer ${jwtIsoA}` } });
    const rSupB = await dispatch(isoApp, { method: 'GET', url: '/api/v1/iso42001/suppliers', headers: { Authorization: `Bearer ${jwtIsoB}` } });

    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
    (globalThis as any).window = dom.window;
    (globalThis as any).localStorage = dom.window.localStorage;
    const { iso42001Service } = await import(pathToFileURL(path.join(REPO, 'src/services/iso42001Service.ts')).href);
    iso42001Service.saveAISystem({ id: 'SKANDA-EX3-LEAK', name: 'Leak Model', vendor: 'Int', category: 'GENERATIVE_AI', riskTier: 'HIGH_RISK', owner: 'A', deploymentStage: 'PRODUCTION', hasAISIA: false, lastAssessedDate: '2026-12-02', mappedAnnexAControls: [] });
    const lsKeys = Object.keys(dom.window.localStorage);
    const leaked = iso42001Service.getAISystems().some((x: any) => x.id === 'SKANDA-EX3-LEAK');
    delete (globalThis as any).window;
    delete (globalThis as any).localStorage;

    out.ws02 = {
      suppliersIdenticalAcrossTenants: JSON.stringify(rSupA.body) === JSON.stringify(rSupB.body),
      localStorageKeys: lsKeys,
      localStorageLeaksAcrossTenantContexts: leaked,
      pgRlsRealDbTest: 'BLOCKED_BY_ENVIRONMENT (PRQ-01)',
    };

    // WS-03: Persistence & WORM
    const roSqlite = new DatabaseSync(path.join(REPO, 'data/skanda.sqlite'), { readOnly: true });
    const aigCnt = (roSqlite.prepare("SELECT COUNT(*) as c FROM sqlite_master WHERE type='table' AND name LIKE 'aig_%'").get() as any).c;
    const isoCnt = (roSqlite.prepare("SELECT COUNT(*) as c FROM sqlite_master WHERE type='table' AND name LIKE '%iso42001%' OR name LIKE '%aims%'").get() as any).c;
    roSqlite.close();
    const ledger = CryptographicWormLedger.getInstance();
    db.prepare("INSERT INTO aig_telemetry_events (event_id, tenant_id, device_id, event_type, timestamp, sequence_number, destination_domain) VALUES ('ex3-shared-id', ?, ?, 'PROMPT_BLOCKED', '2026-12-02T00:00:00Z', 1, 'chatgpt.com')").run(tenantA, 'd1');
    let pkCollide = false;
    try {
      db.prepare("INSERT INTO aig_telemetry_events (event_id, tenant_id, device_id, event_type, timestamp, sequence_number, destination_domain) VALUES ('ex3-shared-id', ?, ?, 'PROMPT_BLOCKED', '2026-12-02T00:00:00Z', 1, 'claude.ai')").run(tenantB, 'd2');
    } catch { pkCollide = true; }
    out.ws03 = { sqliteAigTables: aigCnt, sqliteIsoTables: isoCnt, wormVerifyInRam: ledger.verifyIntegrity().chainValid, telemetryGlobalPkCollidesAcrossTenants: pkCollide };

    // WS-04: AI Gateway
    const adapter = new GeminiProviderAdapter({ mode: 'Mode P', secretProvider: new EnvSecretProvider() });
    let modeP503 = false;
    try { await adapter.generate({ correlationId: 'c1', modelId: 'gemini-3.8-flash', prompt: 'hi' }, { tenantId: tenantA, userId: 'u1', role: 'CISO', permissions: [], correlationId: 'c1' }); } catch (e: any) { modeP503 = e.httpStatus === 503 || e.statusCode === 503; }
    const odp = new OutboundDataProtection();
    let restrictedBlocked = false;
    try { await odp.executePreTransmissionPipeline({ ctx: { tenantId: tenantA, userId: 'u1', role: 'CISO', permissions: [], correlationId: 'c2', dataClassification: 'RESTRICTED' }, providerId: 'fake', modelId: 'fake-deterministic-model', payloadText: 'x', sourceClassification: 'RESTRICTED', modelApprovedClassifications: ['PUBLIC'] }); } catch { restrictedBlocked = true; }
    out.ws04 = { modePBlocks503: modeP503, outboundProtectionBlocksRestricted: restrictedBlocked };

    // WS-05: Governance SoD & immutable ID
    const rSiaBypass = await dispatch(isoApp, { method: 'POST', url: '/api/v1/iso42001/ai-sia', headers: { Authorization: `Bearer ${jwtIsoA}` }, body: { systemId: 'AI-SYS-001', approvalStatus: 'APPROVED' } });
    const rSysCreate = await dispatch(isoApp, { method: 'POST', url: '/api/v1/iso42001/ai-systems', headers: { Authorization: `Bearer ${jwtIsoA}` }, body: { name: 'EX3-SYS', vendor: 'V', riskTier: 'LOW_EXEMPT' } });
    const createdSysId = rSysCreate.body?.data?.id || rSysCreate.body?.id;
    const rSysPut = await dispatch(isoApp, { method: 'PUT', url: `/api/v1/iso42001/ai-systems/${createdSysId}`, headers: { Authorization: `Bearer ${jwtIsoA}` }, body: { id: 'HIJACKED-EX3-ID' } });
    out.ws05 = { siaOmittedApprovedByStatus: rSiaBypass.status, putOverwriteStatus: rSysPut.status, putReturnedId: rSysPut.body?.data?.id };

    // P1 checks
    let compilerCrash = false;
    try { PolicyCompiler.normalizeRules([{ rule_id: 'R1', action: 'BLOCK', destination_patterns: ['chatgpt.com'], pattern_categories: ['SSN'] } as any]); } catch { compilerCrash = true; }
    const ceDom = new JSDOM('<!doctype html><html><body><div id="prompt-textarea" contenteditable="true"></div></body></html>', { url: 'https://chatgpt.com' });
    (globalThis as any).document = ceDom.window.document;
    (globalThis as any).HTMLElement = ceDom.window.HTMLElement;
    const cgAdapter = getAdapterForPlatform('chatgpt');
    const ceEl = ceDom.window.document.getElementById('prompt-textarea')!;
    const wbOk = cgAdapter ? cgAdapter.writeBackText(ceEl, 'SKANDA-REDACTED') : null;
    const mutatedAfterFalse = ceEl.textContent === 'SKANDA-REDACTED';
    delete (globalThis as any).document;
    delete (globalThis as any).HTMLElement;

    const dsAdapter = getAdapterForPlatform('deepseek');
    const hubLiterals = fs.readFileSync(path.join(REPO, 'src/services/iso42001Service.ts'), 'utf8').match(/Grade A\+|92\.4|99\.98|0\.40%/g) || [];
    out.p1 = {
      compilerCrashesOnMissingName: compilerCrash,
      chatgptWriteBackReturnedFalseAfterMutatingDom: wbOk === false && mutatedAfterFalse,
      deepseekAdapterMissing: !dsAdapter,
      hardcodedHubMetricsFound: hubLiterals,
      kmsFallbackDevRejectsProd: (() => {
        const old = process.env.NODE_ENV;
        try { process.env.NODE_ENV = 'production'; new LocalDevelopmentKmsProvider(); return false; } catch { return true; } finally { process.env.NODE_ENV = old; }
      })(),
    };
  } finally {
    ActivationLockGuard.resetForTests();
    db.close();
  }

  fs.writeFileSync(path.join(RUN_OUT, 'revalidation_results.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
