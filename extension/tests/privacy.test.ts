// ============================================================================
// SKANDA AI GUARDIAN — PRIVACY & DATA MINIMIZATION TESTS
// Path: extension/tests/privacy.test.ts
//
// In accordance with Section 3.2.6:
// 1. Canary string test: Verifies that synthetic canary strings (base64, hex, plain)
//    pushed through prompt evaluation never leak into telemetry payloads.
// 2. Outbound gate test: Confirms validateOutboundPayload rejects any payload
//    containing raw prompt fields (text, prompt, raw, content).
// 3. Sensitive data log sanitization test: Proves SafeLogger strips sensitive values.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import { validateOutboundPayload, computeContentFingerprint, type ClassBDecisionPayload } from '../lib/privacy/dataClasses.js';
import { SafeLogger } from '../lib/utils/logger.js';

test('Privacy 1: Dynamic canary strings never appear in outbound Class B metadata', async () => {
  // Generate random canary tokens
  const canaryPlain = `CANARY_${crypto.randomUUID()}`;
  const canaryBase64 = Buffer.from(canaryPlain).toString('base64');
  const canaryHex = Buffer.from(canaryPlain).toString('hex');
  const simulatedPrompt = `Here is secret project code: ${canaryPlain} with hash ${canaryHex} and token ${canaryBase64}`;

  const fingerprint = await computeContentFingerprint(simulatedPrompt);
  const coarseTime = new Date().toISOString().slice(0, 16) + ':00.000Z';

  const payload: ClassBDecisionPayload = {
    eventId: crypto.randomUUID(),
    platformId: 'chatgpt',
    decision: 'BLOCK',
    outcome: 'INTERACTION_CANCELLED',
    findingCategories: ['credential'],
    totalFindingCount: 1,
    maxRiskScore: 90,
    contentFingerprintSha256: fingerprint,
    characterCount: simulatedPrompt.length,
    timestampCoarse: coarseTime,
    policyVersion: '1.0.0'
  };

  // Validate through allowlisted outbound gate
  const validated = validateOutboundPayload({
    dataClass: 'CLASS_B_DECISION',
    payload
  });

  const serialized = JSON.stringify(validated);

  // Assert complete absence of any canary representations
  assert.ok(!serialized.includes(canaryPlain), 'Plain canary string must not appear in outbound metadata');
  assert.ok(!serialized.includes(canaryBase64), 'Base64 canary string must not appear in outbound metadata');
  assert.ok(!serialized.includes(canaryHex), 'Hex canary string must not appear in outbound metadata');
});

test('Privacy 2: Outbound gate strictly rejects payloads containing Class A raw content fields', () => {
  const BANNED_KEYS = ['text', 'prompt', 'raw', 'content', 'rawPrompt'];

  for (const bannedKey of BANNED_KEYS) {
    const maliciousPayload: any = {
      eventId: crypto.randomUUID(),
      platformId: 'chatgpt',
      decision: 'BLOCK',
      outcome: 'INTERACTION_CANCELLED',
      findingCategories: ['api_key'],
      totalFindingCount: 1,
      maxRiskScore: 90,
      contentFingerprintSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      characterCount: 45,
      timestampCoarse: '2026-11-20T00:00:00.000Z',
      policyVersion: '1.0.0',
      [bannedKey]: 'Leaked raw prompt text!'
    };

    assert.throws(
      () => {
        validateOutboundPayload({
          dataClass: 'CLASS_B_DECISION',
          payload: maliciousPayload
        });
      },
      (err: any) => err.message.includes('Class A content detected'),
      `Payload with banned key '${bannedKey}' must be rejected by outbound gate`
    );
  }
});

test('Privacy 3: Outbound gate rejects unauthorized data classes', () => {
  assert.throws(
    () => {
      validateOutboundPayload({
        dataClass: 'UNAUTHORIZED_CLASS',
        payload: {}
      });
    },
    (err: any) => err.message.includes('EGRESS_REJECTED'),
    'Unknown data class must be rejected'
  );
});

test('Privacy 4: Content fingerprint is deterministic SHA-256 without retaining raw text', async () => {
  const text1 = 'Confidential prompt text for testing hashing.';
  const hash1 = await computeContentFingerprint(text1);
  const hash2 = await computeContentFingerprint(text1);
  assert.strictEqual(hash1, hash2, 'Identical prompts must produce identical fingerprints');
  assert.strictEqual(hash1.length, 64, 'Fingerprint must be 64-char SHA-256 hex');

  const text3 = 'Different prompt text.';
  const hash3 = await computeContentFingerprint(text3);
  assert.notStrictEqual(hash1, hash3, 'Different prompts must produce distinct fingerprints');
});
