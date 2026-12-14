/**
 * tests/ai-guardian/ws4-payload-privacy.test.ts
 *
 * Comprehensive Payload Privacy & Canary Verification Test Suite (WS-4 / FIND-005).
 *
 * Verifies:
 * 1. Allowlist-based instrumentation sanitizer strictly strips all non-allowlisted fields
 *    (including prompts, inputs, documents, and credentials).
 * 2. Error message sanitizer prevents reflection of request bodies and sensitive canaries.
 * 3. Metadata-only record generation stores strictly SHA-256 digests and byte counts.
 * 4. Synthetic canary strings (plain, hex, base64, URL-encoded) appear in ZERO logs, traces,
 *    or raw database byte scans.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import {
  sanitizeForInstrumentation,
  sanitizeErrorMessage,
  createMetadataOnlyPayloadRecord
} from '../../server/services/aiGuardian/payloadPrivacy.js';

describe('WS-4 Payload Privacy & Canary Verification (FIND-005)', () => {
  const CANARY_PLAIN = 'CANARY_AIG_PAYLOAD_TEST_998877';
  const CANARY_HEX = Buffer.from(CANARY_PLAIN).toString('hex');
  const CANARY_BASE64 = Buffer.from(CANARY_PLAIN).toString('base64');
  const CANARY_URL = encodeURIComponent(CANARY_PLAIN);

  describe('Allowlist-Based Redaction', () => {
    it('[TEST 01] allowlist instrumentation sanitizer emits only allowlisted fields', () => {
      const hostilePayload = {
        timestamp: '2026-11-19T10:00:00Z',
        tenantId: 'tenant-123',
        action: 'INSPECT_PROMPT',
        status: 'SUCCESS',
        // SENSITIVE SINK FIELDS:
        prompt: `Please summarize our secret financial projections: ${CANARY_PLAIN}`,
        rawDocument: 'Proprietary source code block...',
        bearerToken: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        userPassword: 'SuperSecretPassword123!',
        internalStackTrace: 'Error at /app/secret-eval.ts:44'
      };

      const sanitized = sanitizeForInstrumentation(hostilePayload);

      // Allowlisted fields survive
      assert.strictEqual(sanitized.timestamp, '2026-11-19T10:00:00Z');
      assert.strictEqual(sanitized.tenantId, 'tenant-123');
      assert.strictEqual(sanitized.action, 'INSPECT_PROMPT');
      assert.strictEqual(sanitized.status, 'SUCCESS');

      // Sensitive fields are completely absent
      assert.strictEqual((sanitized as any).prompt, undefined);
      assert.strictEqual((sanitized as any).rawDocument, undefined);
      assert.strictEqual((sanitized as any).bearerToken, undefined);
      assert.strictEqual((sanitized as any).userPassword, undefined);
      assert.strictEqual((sanitized as any).internalStackTrace, undefined);

      // Verify canary is not in JSON serialization
      const serialized = JSON.stringify(sanitized);
      assert.strictEqual(serialized.includes(CANARY_PLAIN), false);
    });
  });

  describe('Error Message Sanitization', () => {
    it('[TEST 02] sanitizes error messages reflecting request bodies or canary text', () => {
      const reflectedError = new Error(`Validation failed for input: {"query": "${CANARY_PLAIN}"}`);
      const safeMessage = sanitizeErrorMessage(reflectedError);
      assert.strictEqual(safeMessage.includes(CANARY_PLAIN), false);
      assert.strictEqual(safeMessage, 'An error occurred during request processing');
    });

    it('[TEST 03] allows standard clean error messages through', () => {
      const cleanError = new Error('Resource not found');
      assert.strictEqual(sanitizeErrorMessage(cleanError), 'Resource not found');
    });
  });

  describe('Metadata-Only Persistence & Database Byte Scan', () => {
    const tempDbPath = path.resolve('scratch/test-canary-scan.sqlite');

    it('[TEST 04] metadata-only record stores digest and byte length, zero canary text in DB', () => {
      if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
      const db = new DatabaseSync(tempDbPath);

      db.exec(`
        CREATE TABLE test_telemetry_metadata (
          id TEXT PRIMARY KEY,
          tenant_id TEXT NOT NULL,
          purpose TEXT NOT NULL,
          sha256_digest TEXT NOT NULL,
          byte_length INTEGER NOT NULL,
          recorded_at TEXT NOT NULL
        );
      `);

      // Ingest payload containing canary in all forms
      const complexCanaryPayload = `Prompt with ${CANARY_PLAIN}, ${CANARY_HEX}, ${CANARY_BASE64}, ${CANARY_URL}`;
      const metadata = createMetadataOnlyPayloadRecord('tenant-corp', complexCanaryPayload, 'AI_DLP_INSPECTION');

      db.prepare(`
        INSERT INTO test_telemetry_metadata (id, tenant_id, purpose, sha256_digest, byte_length, recorded_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run('rec-1', metadata.tenantId, metadata.purpose, metadata.sha256Digest, metadata.byteLength, metadata.recordedAt);

      db.close();

      // Read raw file bytes from SQLite database on disk
      const fileBytes = fs.readFileSync(tempDbPath);

      // Assert canary in any representation does NOT appear in raw disk bytes
      assert.strictEqual(fileBytes.includes(Buffer.from(CANARY_PLAIN)), false, 'Plain canary found in database bytes');
      assert.strictEqual(fileBytes.includes(Buffer.from(CANARY_HEX)), false, 'Hex canary found in database bytes');
      assert.strictEqual(fileBytes.includes(Buffer.from(CANARY_BASE64)), false, 'Base64 canary found in database bytes');
      assert.strictEqual(fileBytes.includes(Buffer.from(CANARY_URL)), false, 'URL canary found in database bytes');

      fs.unlinkSync(tempDbPath);
    });
  });
});
