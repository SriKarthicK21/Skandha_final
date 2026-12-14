// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION POLICY LIFECYCLE TESTS
// Path: extension/tests/policyLifecycle.test.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-7, WS-8)
// Tests JWS ES256 verification, anti-rollback, tenant binding, and time integrity.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';

import { ExtensionSignatureVerifier } from '../lib/policy/signatureVerifier.js';
import { ExtensionPolicyLifecycle } from '../lib/policy/lifecycle.js';
import { EMBEDDED_BASELINE_POLICY } from '../lib/policy/baselinePolicy.js';
import { ExtensionPolicyStore } from '../lib/policy/store.js';
import type { AuthorizedKeyJwk, ExtensionPolicyPackage } from '../lib/policy/types.js';

function generateTestJws(
  payloadObj: any,
  kid: string = 'test-signing-key-01',
  tamperSig: boolean = false
): { jwsCompact: string; jwk: AuthorizedKeyJwk; privateKey: crypto.KeyObject } {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwkExport = publicKey.export({ format: 'jwk' });

  const jwk: AuthorizedKeyJwk = {
    kid,
    kty: 'EC',
    crv: 'P-256',
    x: jwkExport.x!,
    y: jwkExport.y!,
    not_before: '2026-01-01T00:00:00.000Z',
    not_after: '2030-01-01T00:00:00.000Z'
  };

  const header = { alg: 'ES256', kid, typ: 'JOSE' };
  const headerB64 = Buffer.from(JSON.stringify(header)).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const signingInput = `${headerB64}.${payloadB64}`;

  const signer = crypto.createSign('SHA256');
  signer.update(signingInput);
  let signature = signer.sign({ key: privateKey, dsaEncoding: 'ieee-p1363' });

  if (tamperSig) {
    signature = Buffer.from(signature);
    signature[10] ^= 0xff; // Flip a bit in the signature
  }

  const signatureB64 = signature.toString('base64url');
  const jwsCompact = `${signingInput}.${signatureB64}`;

  return { jwsCompact, jwk, privateKey };
}

test('POL-LIFE-01: Valid JWS Compact verifies successfully with WebCrypto', async () => {
  const payload: ExtensionPolicyPackage = {
    package_id: 'pkg-test-01',
    tenant_id: 'tenant-acme',
    version: 1,
    sequence_number: 5,
    manifest_epoch: 1,
    issued_at: new Date().toISOString(),
    valid_until: new Date(Date.now() + 86_400_000).toISOString(),
    default_action: 'ALLOW',
    rules: [
      {
        rule_id: 'r1',
        name: 'Block Keys',
        action: 'BLOCK',
        priority: 10,
        destination_patterns: ['chatgpt.com']
      }
    ]
  };

  const { jwsCompact, jwk } = generateTestJws(payload);
  const result = await ExtensionSignatureVerifier.verifyPolicyJws(jwsCompact, jwk, 0, 'tenant-acme');

  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.payload?.package_id, 'pkg-test-01');
  assert.strictEqual(result.payload?.rules.length, 1);
});

test('POL-LIFE-02: Tampered signature is rejected by WebCrypto verification', async () => {
  const payload = {
    package_id: 'pkg-tampered',
    tenant_id: 'tenant-acme',
    version: 1,
    sequence_number: 1,
    manifest_epoch: 1,
    issued_at: new Date().toISOString(),
    valid_until: new Date(Date.now() + 86_400_000).toISOString(),
    default_action: 'ALLOW',
    rules: []
  };

  const { jwsCompact, jwk } = generateTestJws(payload, 'test-key', true); // Tampered signature
  const result = await ExtensionSignatureVerifier.verifyPolicyJws(jwsCompact, jwk, 0, 'tenant-acme');

  assert.strictEqual(result.valid, false);
  assert.strictEqual(result.errorCode, 'ERR_SIGNATURE_INVALID');
});

test('POL-LIFE-03: Anti-rollback sequence check rejects sequence <= active', async () => {
  const payload: ExtensionPolicyPackage = {
    package_id: 'pkg-rollback',
    tenant_id: 'tenant-acme',
    version: 1,
    sequence_number: 3, // Inbound sequence = 3
    manifest_epoch: 1,
    issued_at: new Date().toISOString(),
    valid_until: new Date(Date.now() + 86_400_000).toISOString(),
    default_action: 'ALLOW',
    rules: []
  };

  const { jwsCompact, jwk } = generateTestJws(payload);

  // Active sequence is 5 -> Inbound 3 must be rejected as rollback
  const result = await ExtensionSignatureVerifier.verifyPolicyJws(jwsCompact, jwk, 5, 'tenant-acme');

  assert.strictEqual(result.valid, false);
  assert.strictEqual(result.errorCode, 'ERR_SEQUENCE_ROLLBACK');
});

test('POL-LIFE-04: Tenant mismatch is rejected', async () => {
  const payload = {
    package_id: 'pkg-wrong-tenant',
    tenant_id: 'tenant-attacker',
    version: 1,
    sequence_number: 10,
    manifest_epoch: 1,
    issued_at: new Date().toISOString(),
    valid_until: new Date(Date.now() + 86_400_000).toISOString(),
    default_action: 'ALLOW',
    rules: []
  };

  const { jwsCompact, jwk } = generateTestJws(payload);
  const result = await ExtensionSignatureVerifier.verifyPolicyJws(jwsCompact, jwk, 0, 'tenant-legitimate');

  assert.strictEqual(result.valid, false);
  assert.strictEqual(result.errorCode, 'ERR_TENANT_MISMATCH');
});

test('POL-LIFE-05: Time integrity monitor detects system clock rollback', () => {
  // Set server anchor time to 1 hour in the past
  const pastServerTime = new Date(Date.now() - 3_600_000).toISOString();
  ExtensionPolicyLifecycle.recordServerTimeAnchor(pastServerTime);

  // Normal clock check: OK
  const normalCheck = ExtensionPolicyLifecycle.checkClockIntegrity();
  assert.strictEqual(normalCheck.ok, true);

  // Set server anchor to future (simulating device clock rolled back by user)
  const futureServerTime = new Date(Date.now() + 3_600_000).toISOString();
  ExtensionPolicyLifecycle.recordServerTimeAnchor(futureServerTime);

  const rollbackCheck = ExtensionPolicyLifecycle.checkClockIntegrity();
  assert.strictEqual(rollbackCheck.ok, false);
  assert.strictEqual(rollbackCheck.reason, 'SYSTEM_CLOCK_ROLLBACK_DETECTED');
});

test('POL-LIFE-06: Embedded baseline policy is valid and provides fail-safe rules', async () => {
  assert.strictEqual(EMBEDDED_BASELINE_POLICY.package_id, 'pkg-embedded-baseline-v1');
  assert.ok(EMBEDDED_BASELINE_POLICY.rules.length >= 3);

  // When no active policy is deployed, getActivePolicy returns embedded baseline
  const activePolicy = await ExtensionPolicyStore.getActivePolicy();
  assert.ok(activePolicy);
  assert.strictEqual(activePolicy.rules.length >= 3, true);
});
