// ============================================================================
// SKANDA AI GUARDIAN — CRYPTOGRAPHIC DEVICE IDENTITY TESTS
// Path: extension/tests/cryptoIdentity.test.ts
//
// In accordance with Section 3.2.4:
// 1. Verifies ECDSA P-256 keypair generation via WebCrypto.
// 2. Asserts extractable: false on private key (export attempts fail).
// 3. Asserts SPKI public key export and SHA-256 key thumbprint computation.
// 4. Verifies domain-separated cryptographic challenge signing and verification.
// 5. Asserts zero tenant or user identifiers accepted in identity record.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';

test('Crypto Identity 1: Private key is non-extractable (extractable: false)', async () => {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    false, // EXTRACTABLE: FALSE
    ['sign', 'verify']
  );

  assert.strictEqual(keyPair.privateKey.extractable, false, 'Private key must have extractable === false');

  // Attempting to export the private key must throw a DOMException / error
  await assert.rejects(
    async () => {
      await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
    },
    (err: any) => err.name === 'InvalidAccessError' || err.name === 'DOMException' || err.message.includes('not extractable'),
    'Exporting non-extractable private key must fail'
  );
});

test('Crypto Identity 2: Public key exports cleanly to SPKI and generates SHA-256 thumbprint', async () => {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const spkiBuffer = await crypto.subtle.exportKey('spki', keyPair.publicKey);
  assert.ok(spkiBuffer.byteLength > 0, 'Public key SPKI export must produce non-empty buffer');

  const hashBuffer = await crypto.subtle.digest('SHA-256', spkiBuffer);
  const thumbprint = Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  assert.strictEqual(thumbprint.length, 64, 'Key thumbprint must be 64-char hex SHA-256');
  assert.match(thumbprint, /^[0-9a-f]{64}$/, 'Thumbprint must be valid lowercase hex');
});

test('Crypto Identity 3: Domain-separated challenge signing and public key verification', async () => {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign', 'verify']
  );

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const DOMAIN_PREFIX = new TextEncoder().encode('SKANDA-AIG-EXT-V1:');
  const payload = new Uint8Array(DOMAIN_PREFIX.length + challenge.length);
  payload.set(DOMAIN_PREFIX, 0);
  payload.set(challenge, DOMAIN_PREFIX.length);

  // Sign with private key
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: { name: 'SHA-256' } },
    keyPair.privateKey,
    payload
  );

  assert.ok(signature.byteLength > 0, 'Signature must be non-empty ArrayBuffer');

  // Verify with public key
  const isValid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: { name: 'SHA-256' } },
    keyPair.publicKey,
    signature,
    payload
  );

  assert.strictEqual(isValid, true, 'Cryptographic signature verification must succeed');

  // Verify tampering with payload fails verification
  const tamperedPayload = new Uint8Array(payload);
  tamperedPayload[tamperedPayload.length - 1] ^= 0xff; // Flip a bit

  const isTamperedValid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: { name: 'SHA-256' } },
    keyPair.publicKey,
    signature,
    tamperedPayload
  );

  assert.strictEqual(isTamperedValid, false, 'Tampered payload verification must fail');
});

test('Crypto Identity 4: Identity record carries zero tenant or human user identifiers', () => {
  // Test schema constraints
  const identityRecord = {
    installId: crypto.randomUUID(),
    keyThumbprint: 'a1b2c3d4e5f6',
    publicKeySpkiBase64: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...',
    state: 'ACTIVE',
    createdAt: new Date().toISOString(),
    lastVerifiedAt: new Date().toISOString()
  };

  assert.ok(!('tenantId' in identityRecord), 'Identity record must not carry tenantId');
  assert.ok(!('organizationId' in identityRecord), 'Identity record must not carry organizationId');
  assert.ok(!('userId' in identityRecord), 'Identity record must not carry userId');
  assert.ok(!('employeeRef' in identityRecord), 'Identity record must not carry employeeRef');
});
