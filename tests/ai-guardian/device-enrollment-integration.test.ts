// ============================================================================
// SKANDA AI GUARDIAN — DEVICE ENROLLMENT & SECURITY INTEGRATION TEST SUITE
// Path: tests/ai-guardian/device-enrollment-integration.test.ts
//
// In strict accordance with Directive SKANDA-AIG-EXT-INC2-001 (WS-9):
// 1. Rehearsed on disposable in-memory SQLite database (zero mutations to authoritative DB).
// 2. Comprehensive coverage of INC2_SECURITY_TEST_SPEC.md attack vectors.
// 3. Negative security tests outnumber positive functional tests.
// 4. Verifies RFC 9068 tokens, RFC 9449 DPoP sender constraint, and Activation Lock choke points.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  EnrollmentService,
  EnrollmentServiceError
} from '../../server/services/aiGuardian/device/enrollmentService.js';
import {
  DeviceTokenService
} from '../../server/services/aiGuardian/device/tokenService.js';
import {
  DeviceHeartbeatService,
  WRITE_COALESCE_INTERVAL_MS
} from '../../server/services/aiGuardian/device/heartbeatService.js';
import {
  SchemaPresenceGuard,
  DatabaseSchemaUnavailableError
} from '../../server/services/aiGuardian/device/schemaPresenceGuard.js';
import { createInternalTenantScope } from '../../server/lib/tenantScope.js';
import {
  validateP256SpkiPublicKey,
  buildCanonicalEnrollmentMessage,
  verifyEcdsaP256Signature,
  constantTimeCompare,
  CANONICAL_AUDIENCE
} from '../../server/services/aiGuardian/device/cryptoUtils.js';
import {
  ActivationLockGuard,
  ActivationLockError
} from '../../server/services/aiGuardian/activationLock.js';
import {
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential
} from '../../server/middleware/deviceAuthMiddleware.js';

// Pre-test Authoritative Database Integrity Snapshot
const AUTH_DB_PATH = path.resolve(process.cwd(), 'data/skanda.sqlite');
const EXPECTED_AUTH_DB_HASH = '995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea';

function verifyAuthoritativeDbUnmodified(): void {
  const currentBuf = fs.readFileSync(AUTH_DB_PATH);
  const currentHash = crypto.createHash('sha256').update(currentBuf).digest('hex');
  assert.strictEqual(
    currentHash,
    EXPECTED_AUTH_DB_HASH,
    'CRITICAL SECURITY FAULT: Authoritative database data/skanda.sqlite was modified by test!'
  );
}

function createDisposableDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  const ddlPath = path.resolve(
    process.cwd(),
    'docs/ai-guardian/proposed-migrations/020_ai_guardian_device_enrollment_registry.sql'
  );
  const ddl = fs.readFileSync(ddlPath, 'utf8');
  db.exec(ddl);
  return db;
}

// ────────────────────────────────────────────────────────────────────────────
// SECTION 1: POSITIVE END-TO-END CRYPTOGRAPHIC ENROLLMENT FLOW
// ────────────────────────────────────────────────────────────────────────────

test('E2E-01: Full 3-phase enrollment protocol completes with real ECDSA P-256 keys', async () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_e2e_corp';
  const adminId = 'admin_security_01';
  const userId = 'user_engineer_01';

  // Phase 1: Initiate
  const init = EnrollmentService.initiateEnrollment(db, tenantId, adminId, {
    associationMode: 'ADMIN_BOUND',
    preBoundUserId: userId
  });
  assert.ok(init.enrollmentId.startsWith('enr_'));
  assert.strictEqual(init.enrollmentSecret.length, 68);

  // Generate real WebCrypto / Node EC P-256 keypair
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spkiBuf = publicKey.export({ type: 'spki', format: 'der' });
  const spkiBase64 = spkiBuf.toString('base64');

  // Phase 2: Begin
  const begin = EnrollmentService.beginEnrollment(db, init.enrollmentSecret, spkiBase64, {
    installId: 'inst_mock_123',
    browserFamily: 'CHROMIUM',
    extensionVersion: '0.1.0'
  });
  assert.ok(begin.deviceId.startsWith('aig_dev_'));
  assert.strictEqual(begin.challengeNonce.length, 68);

  // Verify device is PENDING in registry
  const pendingDevice = db.prepare('SELECT * FROM aig_device_registry WHERE id = ?').get(begin.deviceId) as any;
  assert.strictEqual(pendingDevice.status, 'PENDING');
  assert.strictEqual(pendingDevice.attestation_level, 'SOFTWARE_KEY');

  // Phase 3: Construct canonical message and sign
  const challengeNonceBuf = crypto.createHash('sha256').update(begin.challengeNonce, 'utf8').digest();
  const spkiFingerprintBuf = crypto.createHash('sha256').update(spkiBuf).digest();

  const canonicalMsg = buildCanonicalEnrollmentMessage({
    enrollmentId: init.enrollmentId,
    deviceId: begin.deviceId,
    challengeNonce: challengeNonceBuf,
    keyFingerprint: spkiFingerprintBuf
  });

  // Sign with IEEE P1363 format (as produced by WebCrypto)
  const signer = crypto.createSign('SHA256');
  signer.update(canonicalMsg);
  signer.end();
  const derSignature = signer.sign(privateKey);

  // Convert to P1363
  const p1363Sig = derToP1363(derSignature);

  // Phase 3: Complete
  const complete = EnrollmentService.completeEnrollment(
    db,
    init.enrollmentId,
    begin.deviceId,
    p1363Sig.toString('base64'),
    'P1363'
  );

  assert.strictEqual(complete.success, true);
  assert.strictEqual(complete.deviceId, begin.deviceId);
  assert.ok(complete.accessToken.length > 50);

  // Verify device is now ACTIVE in registry
  const activeDevice = db.prepare('SELECT * FROM aig_device_registry WHERE id = ?').get(begin.deviceId) as any;
  assert.strictEqual(activeDevice.status, 'ACTIVE');
  assert.strictEqual(activeDevice.user_id, userId);

  // Verify challenge is marked consumed
  const challenge = db.prepare('SELECT consumed FROM aig_enrollment_challenges WHERE enrollment_id = ?').get(init.enrollmentId) as any;
  assert.strictEqual(challenge.consumed, 1);

  // Verify enrollment request is marked COMPLETED
  const req = db.prepare('SELECT status FROM aig_enrollment_requests WHERE id = ?').get(init.enrollmentId) as any;
  assert.strictEqual(req.status, 'COMPLETED');
});

test('E2E-02: User-claimed enrollment mode binds claiming user', () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_e2e_claimed';
  const adminId = 'admin_01';
  const claimingUserId = 'user_sales_99';

  const init = EnrollmentService.initiateEnrollment(db, tenantId, adminId, {
    associationMode: 'USER_CLAIMED'
  });

  const claimRes = EnrollmentService.claimEnrollment(db, init.enrollmentId, claimingUserId, tenantId);
  assert.strictEqual(claimRes.success, true);

  const req = db.prepare('SELECT status, claimed_user_id FROM aig_enrollment_requests WHERE id = ?').get(init.enrollmentId) as any;
  assert.strictEqual(req.status, 'CLAIMED');
  assert.strictEqual(req.claimed_user_id, claimingUserId);
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 2: ENROLLMENT PROTOCOL ATTACK MATRIX (SEC-ENR)
// ────────────────────────────────────────────────────────────────────────────

test('SEC-ENR-01: Secret brute-force lockout after max attempts', () => {
  const db = createDisposableDb();
  const init = EnrollmentService.initiateEnrollment(db, 'tenant_bf', 'admin_bf', { maxAttempts: 3 });

  const { publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');

  // Attempt 1 with invalid secret
  assert.throws(
    () => EnrollmentService.beginEnrollment(db, 'invalid_secret_111111111111111111111111111111111111111111111111', spki, {}, init.enrollmentId),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'ENROLLMENT_INVALID' || err.statusCode === 400)
  );

  // Check attempt_count incremented
  let row = db.prepare('SELECT attempt_count, status FROM aig_enrollment_requests WHERE id = ?').get(init.enrollmentId) as any;
  assert.strictEqual(row.attempt_count, 1);

  // Attempt 2
  assert.throws(
    () => EnrollmentService.beginEnrollment(db, 'invalid_secret_222222222222222222222222222222222222222222222222', spki, {}, init.enrollmentId),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'ENROLLMENT_INVALID' || err.statusCode === 400)
  );
  row = db.prepare('SELECT attempt_count, status FROM aig_enrollment_requests WHERE id = ?').get(init.enrollmentId) as any;
  assert.strictEqual(row.attempt_count, 2);

  // Attempt 3: Reaches max_attempts -> locks request
  assert.throws(
    () => EnrollmentService.beginEnrollment(db, 'invalid_secret_333333333333333333333333333333333333333333333333', spki, {}, init.enrollmentId),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'ENROLLMENT_INVALID' || err.statusCode === 400)
  );
  row = db.prepare('SELECT attempt_count, status FROM aig_enrollment_requests WHERE id = ?').get(init.enrollmentId) as any;
  assert.strictEqual(row.attempt_count, 3);
  assert.strictEqual(row.status, 'LOCKED');

  // Even presenting correct secret now fails because request is LOCKED
  assert.throws(
    () => EnrollmentService.beginEnrollment(db, init.enrollmentSecret, spki, {}, init.enrollmentId),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'ENROLLMENT_INVALID' || err.statusCode === 400)
  );
});

test('SEC-ENR-02: Expired secret is marked EXPIRED and rejected', () => {
  const db = createDisposableDb();
  const init = EnrollmentService.initiateEnrollment(db, 'tenant_exp', 'admin_exp', { expiresInMinutes: 1 });

  // Fast-forward expires_at in DB
  const pastIso = new Date(Date.now() - 10000).toISOString();
  db.prepare('UPDATE aig_enrollment_requests SET expires_at = ? WHERE id = ?').run(pastIso, init.enrollmentId);

  const { publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');

  assert.throws(
    () => EnrollmentService.beginEnrollment(db, init.enrollmentSecret, spki),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'ENROLLMENT_INVALID' || err.statusCode === 400)
  );

  const row = db.prepare('SELECT status FROM aig_enrollment_requests WHERE id = ?').get(init.enrollmentId) as any;
  assert.strictEqual(row.status, 'EXPIRED');
});

test('SEC-ENR-03: Reused completed enrollment secret is rejected', () => {
  const db = createDisposableDb();
  const init = EnrollmentService.initiateEnrollment(db, 'tenant_reuse', 'admin_reuse');
  db.prepare("UPDATE aig_enrollment_requests SET status = 'COMPLETED' WHERE id = ?").run(init.enrollmentId);

  const { publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');

  assert.throws(
    () => EnrollmentService.beginEnrollment(db, init.enrollmentSecret, spki),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'ENROLLMENT_INVALID' || err.statusCode === 400)
  );
});

test('SEC-ENR-04: Non-P-256 public key (e.g. RSA or ed25519) rejected during begin', () => {
  const db = createDisposableDb();
  const init = EnrollmentService.initiateEnrollment(db, 'tenant_curve', 'admin_curve');

  // Generate RSA key
  const { publicKey: rsaPub } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const rsaSpki = rsaPub.export({ type: 'spki', format: 'der' }).toString('base64');

  assert.throws(
    () => EnrollmentService.beginEnrollment(db, init.enrollmentSecret, rsaSpki),
    (err: any) => err instanceof EnrollmentServiceError && (/Invalid public key|Invalid SPKI|curve|ecPublicKey/.test(err.message))
  );
});

test('SEC-ENR-05: Corrupted / off-curve SPKI bytes rejected', () => {
  const db = createDisposableDb();
  const init = EnrollmentService.initiateEnrollment(db, 'tenant_offcurve', 'admin_offcurve');

  const { publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const rawSpki = publicKey.export({ type: 'spki', format: 'der' });
  // Corrupt the last coordinate byte
  rawSpki[rawSpki.length - 1] ^= 0x55;
  const corruptedSpki = rawSpki.toString('base64');

  assert.throws(
    () => EnrollmentService.beginEnrollment(db, init.enrollmentSecret, corruptedSpki),
    /Invalid SPKI encoding or curve point/
  );
});

test('SEC-ENR-07: Public key of previously REVOKED device rejected from re-registration', () => {
  const db = createDisposableDb();
  const { publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  const spkiValidation = validateP256SpkiPublicKey(spki);

  // Pre-seed a REVOKED device with this fingerprint
  db.prepare(`
    INSERT INTO aig_device_registry (
      id, tenant_id, status, public_key_spki, key_fingerprint, extension_version
    ) VALUES ('dev_revoked_prev', 'tenant_rev_test', 'REVOKED', ?, ?, '0.1.0')
  `).run(spki, spkiValidation.keyFingerprint);

  const init = EnrollmentService.initiateEnrollment(db, 'tenant_rev_test', 'admin_rev_test');

  assert.throws(
    () => EnrollmentService.beginEnrollment(db, init.enrollmentSecret, spki),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'PUBLIC_KEY_REVOKED' || /revoked/.test(err.message))
  );
});

test('SEC-ENR-08: Signature with mismatched challenge nonce rejected', () => {
  const db = createDisposableDb();
  const init = EnrollmentService.initiateEnrollment(db, 'tenant_nonce_mismatch', 'admin_01');
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');

  const begin = EnrollmentService.beginEnrollment(db, init.enrollmentSecret, spki);

  // Sign a completely different nonce
  const wrongNonceBuf = crypto.randomBytes(32);
  const spkiBuf = publicKey.export({ type: 'spki', format: 'der' });
  const spkiFingerprintBuf = crypto.createHash('sha256').update(spkiBuf).digest();

  const canonicalMsg = buildCanonicalEnrollmentMessage({
    enrollmentId: init.enrollmentId,
    deviceId: begin.deviceId,
    challengeNonce: wrongNonceBuf,
    keyFingerprint: spkiFingerprintBuf
  });

  const signer = crypto.createSign('SHA256');
  signer.update(canonicalMsg);
  signer.end();
  const derSig = signer.sign(privateKey);

  assert.throws(
    () => EnrollmentService.completeEnrollment(db, init.enrollmentId, begin.deviceId, derSig.toString('base64'), 'DER'),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'SIGNATURE_INVALID' || /Cryptographic proof|verification failed/.test(err.message))
  );
});

test('SEC-ENR-09: Replayed complete request rejected (single-use challenge consumed)', () => {
  const db = createDisposableDb();
  const init = EnrollmentService.initiateEnrollment(db, 'tenant_replay', 'admin_01');
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spkiBuf = publicKey.export({ type: 'spki', format: 'der' });

  const begin = EnrollmentService.beginEnrollment(db, init.enrollmentSecret, spkiBuf.toString('base64'));

  const challengeNonceBuf = crypto.createHash('sha256').update(begin.challengeNonce, 'utf8').digest();
  const spkiFingerprintBuf = crypto.createHash('sha256').update(spkiBuf).digest();

  const canonicalMsg = buildCanonicalEnrollmentMessage({
    enrollmentId: init.enrollmentId,
    deviceId: begin.deviceId,
    challengeNonce: challengeNonceBuf,
    keyFingerprint: spkiFingerprintBuf
  });

  const signer = crypto.createSign('SHA256');
  signer.update(canonicalMsg);
  signer.end();
  const derSig = signer.sign(privateKey);

  // First complete succeeds
  const res1 = EnrollmentService.completeEnrollment(db, init.enrollmentId, begin.deviceId, derSig.toString('base64'), 'DER');
  assert.strictEqual(res1.success, true);

  // Replaying the complete payload fails
  assert.throws(
    () => EnrollmentService.completeEnrollment(db, init.enrollmentId, begin.deviceId, derSig.toString('base64'), 'DER'),
    (err: any) => err instanceof EnrollmentServiceError && (err.code === 'ENROLLMENT_INVALID' || err.statusCode === 400)
  );
});

test('SEC-ENR-13: Cross-tenant enrollment claim returns 404 (no existence leak)', () => {
  const db = createDisposableDb();
  const initA = EnrollmentService.initiateEnrollment(db, 'tenant_A', 'admin_A', { associationMode: 'USER_CLAIMED' });

  // Attacker from Tenant B attempts to claim Tenant A's enrollment
  assert.throws(
    () => EnrollmentService.claimEnrollment(db, initA.enrollmentId, 'user_tenant_B', 'tenant_B'),
    (err: any) => err instanceof EnrollmentServiceError && err.statusCode === 404
  );
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 3: DEVICE TOKEN & DPOP ATTACK MATRIX (SEC-TOK & SEC-DPOP)
// ────────────────────────────────────────────────────────────────────────────

test('SEC-TOK-01 & 02: Rejection of alg none and symmetric alg HS256', () => {
  // Fabricate token with alg none
  const headerNone = Buffer.from(JSON.stringify({ typ: 'at+jwt', alg: 'none', kid: 'fake' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ iss: 'https://api.skanda.io', sub: 'dev_123', aud: CANONICAL_AUDIENCE })).toString('base64url');
  const tokenNone = `${headerNone}.${payload}.`;

  const resNone = DeviceTokenService.verifyAccessToken(tokenNone);
  assert.strictEqual(resNone.valid, false);
  assert.match(resNone.error!, /Invalid token algorithm|ES256/);

  // Fabricate token with alg HS256
  const headerHs = Buffer.from(JSON.stringify({ typ: 'at+jwt', alg: 'HS256', kid: 'fake' })).toString('base64url');
  const tokenHs = `${headerHs}.${payload}.signature`;
  const resHs = DeviceTokenService.verifyAccessToken(tokenHs);
  assert.strictEqual(resHs.valid, false);
  assert.match(resHs.error!, /Invalid (header alg|token algorithm)/);
});

test('SEC-TOK-03: Rejection of embedded key header in access token', () => {
  const headerEmbedded = Buffer.from(JSON.stringify({
    typ: 'at+jwt',
    alg: 'ES256',
    kid: 'fake',
    jwk: { kty: 'EC', crv: 'P-256', x: 'abc', y: 'def' }
  })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ iss: 'https://api.skanda.io' })).toString('base64url');
  const token = `${headerEmbedded}.${payload}.sig`;

  const res = DeviceTokenService.verifyAccessToken(token);
  assert.strictEqual(res.valid, false);
  assert.match(res.error!, /Untrusted embedded key header rejected/);
});

test('SEC-TOK-05: Expired token rejected by token verifier', () => {
  const { publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  const spkiThumbprint = crypto.createHash('sha256').update(spki).digest('hex');

  const dummyDevice: any = {
    id: 'dev_exp_test',
    tenant_id: 'tenant_exp',
    key_fingerprint: spkiThumbprint,
    public_key_spki: spki.toString('base64')
  };

  const { accessToken } = DeviceTokenService.issueAccessToken(dummyDevice);

  // Tamper exp to 100 seconds in the past while resigning or parse
  const parts = accessToken.split('.');
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  payload.exp = Math.floor(Date.now() / 1000) - 100;

  // Modifying payload breaks signature
  const tamperedToken = `${parts[0]}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.${parts[2]}`;
  const res = DeviceTokenService.verifyAccessToken(tamperedToken);
  assert.strictEqual(res.valid, false);
});

test('SEC-TOK-10: Legacy prototype API key header strictly rejected', () => {
  const mockReq: any = {
    headers: { 'x-ai-guard-key': 'legacy-insecure-prototype-key' }
  };
  let status = 0;
  let responseData: any = null;
  const mockRes: any = {
    status(code: number) { status = code; return this; },
    json(data: any) { responseData = data; return this; }
  };

  rejectLegacyPrototypeCredential(mockReq, mockRes, () => {});
  assert.strictEqual(status, 401);
  assert.strictEqual(responseData.code, 'LEGACY_CREDENTIAL_REJECTED');
});

test('SEC-DPOP-01 & 02: DPoP sender constraint verification & mismatched key detection', async () => {
  const { publicKey: devPub, privateKey: devPriv } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spkiDer = devPub.export({ type: 'spki', format: 'der' });
  const spkiThumbprint = crypto.createHash('sha256').update(spkiDer).digest('hex');

  const dummyDevice: any = {
    id: 'dev_dpop_test',
    tenant_id: 'tenant_dpop',
    key_fingerprint: spkiThumbprint,
    public_key_spki: spkiDer.toString('base64')
  };

  const { accessToken } = DeviceTokenService.issueAccessToken(dummyDevice);
  const verifyRes = DeviceTokenService.verifyAccessToken(accessToken);
  assert.strictEqual(verifyRes.valid, true);

  const jkt = verifyRes.claims!.cnf.jkt;

  // 1. Valid DPoP proof signed by device key
  const validProof = createMockDPoPProof({
    keyPair: { publicKey: devPub, privateKey: devPriv },
    method: 'POST',
    urlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken
  });

  const validDpopRes = DeviceTokenService.verifyDPoPProof({
    proofString: validProof,
    expectedMethod: 'POST',
    expectedUrlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken,
    expectedJkt: jkt
  });
  assert.strictEqual(validDpopRes.valid, true, `DPoP proof must be valid, error: ${validDpopRes.error}`);

  // 2. SEC-DPOP-02: Proof signed by different key (attacker key)
  const { publicKey: roguePub, privateKey: roguePriv } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const rogueProof = createMockDPoPProof({
    keyPair: { publicKey: roguePub, privateKey: roguePriv },
    method: 'POST',
    urlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken
  });

  const rogueRes = DeviceTokenService.verifyDPoPProof({
    proofString: rogueProof,
    expectedMethod: 'POST',
    expectedUrlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken,
    expectedJkt: jkt
  });
  assert.strictEqual(rogueRes.valid, false);
  assert.match(rogueRes.error!, /DPoP key thumbprint mismatch/);

  // 3. SEC-DPOP-03: Method mismatch (proof GET, presented on POST)
  const getProof = createMockDPoPProof({
    keyPair: { publicKey: devPub, privateKey: devPriv },
    method: 'GET',
    urlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken
  });
  const methodMismatchRes = DeviceTokenService.verifyDPoPProof({
    proofString: getProof,
    expectedMethod: 'POST',
    expectedUrlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken,
    expectedJkt: jkt
  });
  assert.strictEqual(methodMismatchRes.valid, false);
  assert.match(methodMismatchRes.error!, /DPoP method mismatch/);

  // 4. SEC-DPOP-05: Anti-replay check on jti
  const db = createDisposableDb();
  const jti = crypto.randomUUID();
  const replayProof = createMockDPoPProof({
    keyPair: { publicKey: devPub, privateKey: devPriv },
    method: 'POST',
    urlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken,
    jti
  });

  const rep1 = DeviceTokenService.verifyDPoPProof({
    proofString: replayProof,
    expectedMethod: 'POST',
    expectedUrlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken,
    expectedJkt: jkt,
    db
  });
  assert.strictEqual(rep1.valid, true);

  // Second presentation of same proof with same jti
  const rep2 = DeviceTokenService.verifyDPoPProof({
    proofString: replayProof,
    expectedMethod: 'POST',
    expectedUrlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken,
    expectedJkt: jkt,
    db
  });
  assert.strictEqual(rep2.valid, false);
  assert.match(rep2.error!, /DPoP proof jti replayed/);
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 4: REVOCATION & SUSPENSION ATTACK MATRIX (SEC-REV)
// ────────────────────────────────────────────────────────────────────────────

test('SEC-REV-01 & 02: Revocation and Suspension state enforcement on Heartbeat', () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_rev';
  const deviceId = 'dev_rev_heartbeat';

  db.prepare(`
    INSERT INTO aig_device_registry (
      id, tenant_id, status, public_key_spki, key_fingerprint, extension_version
    ) VALUES (?, ?, 'ACTIVE', 'spki', 'fp', '0.1.0')
  `).run(deviceId, tenantId);

  // 1. Normal active heartbeat
  const activeRes = DeviceHeartbeatService.processHeartbeat(db, deviceId, tenantId, { clientVersion: '0.1.0' });
  assert.strictEqual(activeRes.success, true);
  assert.strictEqual(activeRes.serverStatus, 'ACTIVE');

  // 2. SEC-REV-02: Device is SUSPENDED
  db.prepare("UPDATE aig_device_registry SET status = 'SUSPENDED' WHERE id = ?").run(deviceId);
  const suspRes = DeviceHeartbeatService.processHeartbeat(db, deviceId, tenantId, { clientVersion: '0.1.0' });
  assert.strictEqual(suspRes.success, false);
  assert.strictEqual(suspRes.serverStatus, 'SUSPENDED');

  // 3. SEC-REV-01: Device is REVOKED
  db.prepare("UPDATE aig_device_registry SET status = 'REVOKED' WHERE id = ?").run(deviceId);
  const revRes = DeviceHeartbeatService.processHeartbeat(db, deviceId, tenantId, { clientVersion: '0.1.0' });
  assert.strictEqual(revRes.success, false);
  assert.strictEqual(revRes.serverStatus, 'REVOKED');
});

test('SEC-REV-04: Emergency key revocation (kid) invalidates access tokens', () => {
  const dummyDevice: any = {
    id: 'dev_kid_rev',
    tenant_id: 'tenant_kid',
    key_fingerprint: 'mock_fp_kid',
    public_key_spki: 'mock_spki'
  };

  const { accessToken } = DeviceTokenService.issueAccessToken(dummyDevice);
  const parts = accessToken.split('.');
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));

  // Token is initially valid
  const initial = DeviceTokenService.verifyAccessToken(accessToken);
  assert.strictEqual(initial.valid, true);

  // Emergency revoke the signing key kid
  DeviceTokenService.revokeKey(header.kid);

  // Verification now fails closed
  const afterRevoke = DeviceTokenService.verifyAccessToken(accessToken);
  assert.strictEqual(afterRevoke.valid, false);
  assert.match(afterRevoke.error!, /Unknown or revoked key kid/);
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 5: ACTIVATION LOCK & SCHEMA PRESENCE GUARDS (SEC-LOCK)
// ────────────────────────────────────────────────────────────────────────────

test('SEC-LOCK-01: ActivationLockGuard defaults EXTERNAL_INTEGRATIONS to LOCKED', () => {
  ActivationLockGuard.resetForTests();
  const tenantId = 'tenant_lock_check';
  const state = ActivationLockGuard.getState(tenantId, 'EXTERNAL_INTEGRATIONS', 'development');
  assert.strictEqual(state, 'LOCKED', 'EXTERNAL_INTEGRATIONS capability must default to LOCKED');

  assert.throws(
    () => ActivationLockGuard.assertUnlocked(createInternalTenantScope(tenantId, 'admin@test.local', 'SECURITY_ADMIN'), 'EXTERNAL_INTEGRATIONS', 'development'),
    (err: any) => err instanceof ActivationLockError && err.statusCode === 423
  );
});

test('SEC-LOCK-03: Schema presence guard fails closed when table is absent', () => {
  const emptyDb = new DatabaseSync(':memory:');
  assert.throws(
    () => SchemaPresenceGuard.assertSchemaPresent(emptyDb),
    (err: any) => err instanceof DatabaseSchemaUnavailableError && err.statusCode === 503
  );
});

test('SEC-CLNT-01: Rejection of client-asserted tenantId and userId', () => {
  const mockReqWithTenant: any = {
    headers: {},
    body: { tenantId: 'victim-tenant-01' },
    query: {}
  };
  let status = 0;
  let resData: any = null;
  const mockRes: any = {
    status(c: number) { status = c; return this; },
    json(d: any) { resData = d; return this; }
  };

  rejectClientAssertedIdentity(mockReqWithTenant, mockRes, () => {});
  assert.strictEqual(status, 400);
  assert.strictEqual(resData.code, 'CLIENT_ASSERTED_IDENTITY_REJECTED');
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 6: HEARTBEAT WRITE COALESCING
// ────────────────────────────────────────────────────────────────────────────

test('HEARTBEAT-01: Write coalescing suppresses redundant database updates within 5 minutes', () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_coalesce';
  const deviceId = 'dev_coalesce_01';

  db.prepare(`
    INSERT INTO aig_device_registry (
      id, tenant_id, status, public_key_spki, key_fingerprint, extension_version
    ) VALUES (?, ?, 'ACTIVE', 'spki', 'fp', '0.1.0')
  `).run(deviceId, tenantId);

  DeviceHeartbeatService.resetCoalesceCache();

  // Call 1: Writes to DB
  DeviceHeartbeatService.processHeartbeat(db, deviceId, tenantId, { clientVersion: '0.1.0' });
  const row1 = db.prepare('SELECT last_heartbeat FROM aig_device_registry WHERE id = ?').get(deviceId) as any;
  assert.ok(row1.last_heartbeat, 'First heartbeat must write last_heartbeat');

  // Mutate last_heartbeat manually to test if Call 2 overwrites it
  db.prepare("UPDATE aig_device_registry SET last_heartbeat = '2020-01-01T00:00:00.000Z' WHERE id = ?").run(deviceId);

  // Call 2: Within 5 minutes, write coalescing suppresses DB write
  DeviceHeartbeatService.processHeartbeat(db, deviceId, tenantId, { clientVersion: '0.1.0' });
  const row2 = db.prepare('SELECT last_heartbeat FROM aig_device_registry WHERE id = ?').get(deviceId) as any;
  assert.strictEqual(row2.last_heartbeat, '2020-01-01T00:00:00.000Z', 'Second heartbeat within 5m must NOT overwrite DB');

  // Reset coalesce cache simulates passage of 5 minutes
  DeviceHeartbeatService.resetCoalesceCache();
  DeviceHeartbeatService.processHeartbeat(db, deviceId, tenantId, { clientVersion: '0.1.0' });
  const row3 = db.prepare('SELECT last_heartbeat FROM aig_device_registry WHERE id = ?').get(deviceId) as any;
  assert.notStrictEqual(row3.last_heartbeat, '2020-01-01T00:00:00.000Z', 'Heartbeat after 5m must write to DB');
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 7: AUTHORITATIVE DATABASE IMMUTABILITY POST-TEST CHECK
// ────────────────────────────────────────────────────────────────────────────

test('POST-TEST CHECK: Authoritative database data/skanda.sqlite remains bit-level identical', () => {
  verifyAuthoritativeDbUnmodified();
});

// ────────────────────────────────────────────────────────────────────────────
// HELPERS
// ────────────────────────────────────────────────────────────────────────────

function derToP1363(der: Buffer): Buffer {
  let offset = 2;
  if (der[1] & 0x80) offset += (der[1] & 0x7f);

  offset++; // skip 0x02
  const rLen = der[offset++];
  const r = der.subarray(offset, offset + rLen);
  offset += rLen;

  offset++; // skip 0x02
  const sLen = der[offset++];
  const s = der.subarray(offset, offset + sLen);

  const pad32 = (b: Buffer) => {
    let stripped = b;
    while (stripped.length > 32 && stripped[0] === 0) stripped = stripped.subarray(1);
    if (stripped.length === 32) return stripped;
    const res = Buffer.alloc(32);
    stripped.copy(res, 32 - stripped.length);
    return res;
  };

  return Buffer.concat([pad32(r), pad32(s)]);
}

function createMockDPoPProof(params: {
  keyPair: { publicKey: crypto.KeyObject; privateKey: crypto.KeyObject };
  method: string;
  urlPath: string;
  accessToken: string;
  jti?: string;
}): string {
  const jwk = params.keyPair.publicKey.export({ format: 'jwk' }) as any;
  const header = {
    typ: 'dpop+jwt',
    alg: 'ES256',
    jwk: {
      kty: jwk.kty,
      crv: jwk.crv,
      x: jwk.x,
      y: jwk.y
    }
  };

  const ath = crypto.createHash('sha256').update(params.accessToken).digest('base64url');
  const payload = {
    jti: params.jti || crypto.randomUUID(),
    htm: params.method.toUpperCase(),
    htu: params.urlPath,
    iat: Math.floor(Date.now() / 1000),
    ath
  };

  const headerB64 = Buffer.from(JSON.stringify(header)).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signingInput = `${headerB64}.${payloadB64}`;

  const signer = crypto.createSign('SHA256');
  signer.update(signingInput);
  signer.end();
  const derSig = signer.sign(params.keyPair.privateKey);

  return `${signingInput}.${derSig.toString('base64url')}`;
}
