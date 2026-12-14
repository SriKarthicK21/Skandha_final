// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — LOCAL E2E SIMULATION TEST SUITE
// Path: tests/ai-guardian/local-e2e-simulation.test.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3.1-001 (WS-12)
// Labeled: LOCAL_E2E (Synthetic data on disposable migrated database)
// Walks entire lifecycle: Policy Authoring -> Approval -> JWS Signing ->
// Distribution Retrieval -> Signature Verification -> Outbox Enqueue ->
// Batch Ingestion -> Deduplication -> Acknowledgment Reconciliation.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { PolicyService } from '../../server/services/aiGuardian/policy/policyService.js';
import { PolicySigningService } from '../../server/services/aiGuardian/policy/signingService.js';
import { TrustManifestService } from '../../server/services/aiGuardian/policy/trustManifestService.js';
import { TelemetryIngestionService } from '../../server/services/aiGuardian/telemetry/ingestionService.js';
import type { TelemetryBatchRequest } from '../../server/services/aiGuardian/telemetry/types.js';

import { ExtensionSignatureVerifier } from '../../extension/lib/policy/signatureVerifier.js';
import { ExtensionTelemetryOutbox } from '../../extension/lib/telemetry/outbox.js';

function createDisposableDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  const ddl020 = fs.readFileSync(path.resolve(process.cwd(), 'docs/ai-guardian/proposed-migrations/020_ai_guardian_device_enrollment_registry.sql'), 'utf8');
  const ddl021 = fs.readFileSync(path.resolve(process.cwd(), 'docs/ai-guardian/proposed-migrations/021_ai_guardian_telemetry_policy_sync.sql'), 'utf8');
  db.exec(ddl020);
  db.exec(ddl021);
  return db;
}

test('LOCAL_E2E: Full lifecycle policy authoring, distribution, extension verification, and telemetry ingestion', async () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_enterprise_demo';
  const authorUserId = 'usr_sec_architect_01';
  const approverUserId = 'usr_ciso_02';
  const deviceId = 'dev_laptop_endpoint_01';

  // --------------------------------------------------------------------------
  // Phase 1: Cryptographic Key Setup
  // --------------------------------------------------------------------------
  const rootKey = PolicySigningService.generateKeyPair('root-trust-key-v1', '2026-01-01T00:00:00.000Z', '2030-01-01T00:00:00.000Z');
  const policyKey = PolicySigningService.generateKeyPair('policy-signing-key-q4', '2026-11-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');

  // Publish Root Trust Manifest with authorized policy signing key
  const manifestPub = TrustManifestService.publishManifest(db, rootKey.privateKeyPem, {
    manifestEpoch: 1,
    issuedAt: '2026-11-01T00:00:00.000Z',
    validUntil: '2026-12-01T00:00:00.000Z',
    authorizedKeys: [policyKey.jwk],
    revokedKeys: []
  });
  assert.strictEqual(manifestPub.manifest.manifest_epoch, 1);

  // --------------------------------------------------------------------------
  // Phase 2: Policy Authoring & Dual-Custody Approval (SoD)
  // --------------------------------------------------------------------------
  const { packageId } = PolicyService.createDraft(db, {
    tenantId,
    createdBy: authorUserId,
    name: 'Enterprise GenAI Security Standard',
    description: 'Strict blocking on API credentials with audit for general prompts',
    rules: [
      {
        rule_id: 'rule-block-api-keys',
        name: 'Block API Key Leaks',
        action: 'BLOCK',
        priority: 10,
        destination_patterns: ['chatgpt.com', '*.anthropic.com'],
        pattern_categories: ['API_KEYS', 'PRIVATE_KEYS']
      },
      {
        rule_id: 'rule-warn-pii',
        name: 'Warn on PII Submission',
        action: 'WARN',
        priority: 20,
        destination_patterns: ['chatgpt.com', 'claude.ai'],
        pattern_categories: ['SSN', 'BANK_ACCOUNT']
      }
    ]
  });

  // Submit for review and approve by distinct user
  PolicyService.submitForReview(db, packageId);
  const { approvalHash } = PolicyService.approveDraft(db, packageId, approverUserId);
  assert.ok(approvalHash.length === 64);

  // --------------------------------------------------------------------------
  // Phase 3: Deterministic Compilation & RFC 7515 JWS Signing
  // --------------------------------------------------------------------------
  const pub = PolicyService.publishPolicy(db, {
    packageId,
    publisherUserId: approverUserId,
    signingKeyPem: policyKey.privateKeyPem,
    signingKid: policyKey.jwk.kid,
    manifestEpoch: 1
  });
  assert.strictEqual(pub.version, 1);
  assert.strictEqual(pub.sequenceNumber, 1);
  assert.ok(pub.rawJws.split('.').length === 3);

  // --------------------------------------------------------------------------
  // Phase 4: Extension Policy Verification (WebCrypto IEEE P1363)
  // --------------------------------------------------------------------------
  const verif = await ExtensionSignatureVerifier.verifyPolicyJws(
    pub.rawJws,
    policyKey.jwk,
    0, // active sequence = 0
    tenantId
  );
  assert.strictEqual(verif.valid, true);
  assert.strictEqual(verif.payload?.rules.length, 2);
  assert.strictEqual(verif.payload?.rules[0].rule_id, 'rule-block-api-keys');

  // Record endpoint activation receipt in backend
  PolicyService.recordAcknowledgment(db, {
    tenantId,
    deviceId,
    packageId,
    policyVersion: pub.version,
    sequenceNumber: pub.sequenceNumber,
    manifestEpoch: 1,
    status: 'ACTIVATED'
  });

  // --------------------------------------------------------------------------
  // Phase 5: Client Sensor Interception & Outbox Queueing
  // --------------------------------------------------------------------------
  ExtensionTelemetryOutbox.clear();

  const detectedEventId = crypto.randomUUID();
  ExtensionTelemetryOutbox.enqueue({
    event_id: detectedEventId,
    event_type: 'DLP_VIOLATION_BLOCKED',
    timestamp: new Date().toISOString(),
    sequence_number: 1,
    destination_domain: 'chatgpt.com',
    rule_id: 'rule-block-api-keys',
    action_taken: 'BLOCK',
    pattern_category: 'API_KEYS',
    match_count: 1,
    content_length: 84,
    entropy_score: 4.95
  });

  assert.strictEqual(ExtensionTelemetryOutbox.getQueueLength(), 1);

  // --------------------------------------------------------------------------
  // Phase 6: Telemetry Batch Ingestion & Deduplication
  // --------------------------------------------------------------------------
  const batchEvents = ExtensionTelemetryOutbox.getBatch(50);
  const batchReq: TelemetryBatchRequest = {
    batch_id: crypto.randomUUID(),
    sent_at: new Date().toISOString(),
    events: batchEvents as any
  };

  const ingestionRes = TelemetryIngestionService.processBatch(db, tenantId, deviceId, batchReq);
  assert.strictEqual(ingestionRes.accepted_count, 1);
  assert.strictEqual(ingestionRes.duplicate_count, 0);
  assert.strictEqual(ingestionRes.rejected_count, 0);

  // Reconcile outbox
  ExtensionTelemetryOutbox.removeAcknowledged([detectedEventId]);
  assert.strictEqual(ExtensionTelemetryOutbox.getQueueLength(), 0);

  // --------------------------------------------------------------------------
  // Phase 7: Retransmission Idempotency Assertion
  // --------------------------------------------------------------------------
  const replayRes = TelemetryIngestionService.processBatch(db, tenantId, deviceId, batchReq);
  assert.strictEqual(replayRes.accepted_count, 0);
  assert.strictEqual(replayRes.duplicate_count, 1);
  assert.strictEqual(replayRes.rejected_count, 0);

  // Verify in SQLite: exactly 1 event row stored with 'SOFTWARE_KEY'
  const rowCount = db.prepare('SELECT COUNT(*) as cnt FROM aig_telemetry_events WHERE tenant_id = ?').get(tenantId) as any;
  assert.strictEqual(rowCount.cnt, 1);
});
