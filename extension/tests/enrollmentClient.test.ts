// ============================================================================
// SKANDA AI GUARDIAN — EXTENSION ENROLLMENT CLIENT TESTS
// Path: extension/tests/enrollmentClient.test.ts
//
// Tests for Increment 2 extension cryptographic enrollment client:
// 1. Canonical binary message construction
// 2. DPoP proof generation (RFC 9449 compliant)
// 3. State machine transitions (UNENROLLED -> ENROLLING -> ENROLLED)
// 4. Failure rollback to UNENROLLED
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import { ExtensionEnrollmentClient } from '../lib/enrollment/client';
import { getOrCreateDeviceKey } from '../lib/crypto/deviceKey';

test('Enrollment Client 1: Canonical binary message builds valid byte layout', async () => {
  const dummySpki = new Uint8Array(91).fill(0xaa).buffer;
  const msg = await ExtensionEnrollmentClient.buildCanonicalEnrollmentMessage({
    enrollmentId: 'enr_test_123',
    deviceId: 'dev_test_456',
    challengeNonce: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
    spkiBuffer: dummySpki,
    audience: 'https://api.skanda.io/v1/ai-guardian/device'
  });

  assert.ok(msg instanceof Uint8Array, 'Output must be Uint8Array');
  // Check prefix: AIG_DEV_ENROLL_V1:
  const prefix = new TextDecoder().decode(msg.slice(0, 18));
  assert.strictEqual(prefix, 'AIG_DEV_ENROLL_V1:');
  assert.ok(msg.length > 80, 'Canonical message length must be well above 80 bytes');
});

test('Enrollment Client 2: DPoP proof header and payload structure RFC 9449 compliant', async () => {
  const deviceKey = await getOrCreateDeviceKey();
  const proof = await ExtensionEnrollmentClient.generateDPoPProof({
    method: 'POST',
    urlPath: '/api/v1/ai-guardian/device/heartbeat',
    accessToken: 'sample.jwt.token',
    keyPair: deviceKey.keyPair
  });

  assert.ok(typeof proof === 'string', 'Proof must be JWT string');
  const parts = proof.split('.');
  assert.strictEqual(parts.length, 3, 'Proof must have 3 parts (header.payload.sig)');

  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));

  assert.strictEqual(header.typ, 'dpop+jwt');
  assert.strictEqual(header.alg, 'ES256');
  assert.ok(header.jwk, 'Header must contain jwk');
  assert.strictEqual(header.jwk.kty, 'EC');
  assert.strictEqual(header.jwk.crv, 'P-256');

  assert.strictEqual(payload.htm, 'POST');
  assert.strictEqual(payload.htu, '/api/v1/ai-guardian/device/heartbeat');
  assert.ok(payload.jti, 'Payload must have jti');
  assert.ok(payload.ath, 'Payload must have ath');
});

test('Enrollment Client 3: Mock enrollment flow successfully transitions to ENROLLED', async () => {
  ExtensionEnrollmentClient.setContext({ state: 'UNENROLLED' });

  const mockFetch: typeof fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input.toString();
    if (url.endsWith('/enroll/begin')) {
      return new Response(JSON.stringify({
        enrollmentId: 'enr_session_abc',
        deviceId: 'dev_mock_001',
        challengeNonce: '11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff'
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (url.endsWith('/enroll/complete')) {
      return new Response(JSON.stringify({
        deviceId: 'dev_mock_001',
        deviceThumbprint: 'mock_thumbprint_hex',
        accessToken: 'mock.dpop.access.token',
        expiresIn: 900
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response('Not Found', { status: 404 });
  };

  const result = await ExtensionEnrollmentClient.enrollWithSecret('sec_valid_123', mockFetch);
  assert.strictEqual(result.success, true);
  assert.strictEqual(result.deviceId, 'dev_mock_001');

  const ctx = ExtensionEnrollmentClient.getContext();
  assert.strictEqual(ctx.state, 'ENROLLED');
  assert.strictEqual(ctx.deviceId, 'dev_mock_001');
  assert.strictEqual(ctx.accessToken, 'mock.dpop.access.token');
});

test('Enrollment Client 4: Enrollment failure rolls back state to UNENROLLED', async () => {
  ExtensionEnrollmentClient.setContext({ state: 'UNENROLLED' });

  const mockFailingFetch: typeof fetch = async () => {
    return new Response(JSON.stringify({ error: 'ENROLLMENT_SECRET_EXPIRED' }), { status: 400 });
  };

  await assert.rejects(
    async () => {
      await ExtensionEnrollmentClient.enrollWithSecret('sec_expired_999', mockFailingFetch);
    },
    /Enrollment begin failed with HTTP 400/
  );

  const ctx = ExtensionEnrollmentClient.getContext();
  assert.strictEqual(ctx.state, 'UNENROLLED', 'Failed enrollment must leave state UNENROLLED');
});
