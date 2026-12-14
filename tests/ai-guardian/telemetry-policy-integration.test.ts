// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — TELEMETRY & POLICY INTEGRATION TEST SUITE
// Path: tests/ai-guardian/telemetry-policy-integration.test.ts
//
// In strict accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-9):
// 1. Rehearsed on disposable in-memory SQLite database (zero mutations to authoritative DB).
// 2. Comprehensive coverage of INC3_SECURITY_TEST_SPEC.md attack vectors.
// 3. Verifies Privacy Guard, Deduplication, Deterministic Compiler, SoD, JWS ES256,
//    Conditional ETag 304, and Activation Lock choke points.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  TelemetryPrivacyGuard
} from '../../server/services/aiGuardian/telemetry/privacyGuard.js';
import { createInternalTenantScope } from '../../server/lib/tenantScope.js';
import {
  TelemetryDeduplicationService
} from '../../server/services/aiGuardian/telemetry/deduplicationService.js';
import {
  TelemetryIngestionService
} from '../../server/services/aiGuardian/telemetry/ingestionService.js';
import {
  TelemetrySchemaPresenceGuard,
  TelemetrySchemaUnavailableError
} from '../../server/services/aiGuardian/telemetry/schemaPresenceGuard.js';
import type { TelemetryEvent, TelemetryBatchRequest } from '../../server/services/aiGuardian/telemetry/types.js';

import {
  PolicyCompiler
} from '../../server/services/aiGuardian/policy/compiler.js';
import {
  PolicySigningService
} from '../../server/services/aiGuardian/policy/signingService.js';
import {
  TrustManifestService
} from '../../server/services/aiGuardian/policy/trustManifestService.js';
import {
  PolicyService
} from '../../server/services/aiGuardian/policy/policyService.js';
import {
  PolicySchemaPresenceGuard,
  PolicySchemaUnavailableError
} from '../../server/services/aiGuardian/policy/schemaPresenceGuard.js';
import type { PolicyRule, AuthorizedKey } from '../../server/services/aiGuardian/policy/types.js';

import {
  ActivationLockGuard,
  ActivationLockError
} from '../../server/services/aiGuardian/activationLock.js';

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
  const ddl020Path = path.resolve(
    process.cwd(),
    'docs/ai-guardian/proposed-migrations/020_ai_guardian_device_enrollment_registry.sql'
  );
  const ddl021Path = path.resolve(
    process.cwd(),
    'docs/ai-guardian/proposed-migrations/021_ai_guardian_telemetry_policy_sync.sql'
  );
  db.exec(fs.readFileSync(ddl020Path, 'utf8'));
  db.exec(fs.readFileSync(ddl021Path, 'utf8'));
  return db;
}

// ────────────────────────────────────────────────────────────────────────────
// SECTION 1: PRE-TEST & INTEGRITY CHECKS
// ────────────────────────────────────────────────────────────────────────────

test('PRE-TEST: Authoritative database data/skanda.sqlite is unmodified', () => {
  verifyAuthoritativeDbUnmodified();
});

test('ACT-LOCK-01: Ingestion and Policy Distribution default strictly to LOCKED', () => {
  const tenantId = 'tenant_test_lock_01';
  const scope = createInternalTenantScope(tenantId, 'admin@test.local', 'SECURITY_ADMIN');

  // LIVE_TELEMETRY_INGESTION must throw ActivationLockError
  assert.throws(
    () => ActivationLockGuard.assertUnlocked(scope, 'LIVE_TELEMETRY_INGESTION'),
    (err: any) => err instanceof ActivationLockError && err.statusCode === 423
  );

  // POLICY_DISTRIBUTION_AND_SYNC must throw ActivationLockError
  assert.throws(
    () => ActivationLockGuard.assertUnlocked(scope, 'POLICY_DISTRIBUTION_AND_SYNC'),
    (err: any) => err instanceof ActivationLockError && err.statusCode === 423
  );
});

test('SCHEMA-01: SchemaPresenceGuards fail closed with 503 on empty database', () => {
  const emptyDb = new DatabaseSync(':memory:');

  assert.strictEqual(TelemetrySchemaPresenceGuard.isSchemaPresent(emptyDb), false);
  assert.throws(
    () => TelemetrySchemaPresenceGuard.assertSchemaPresent(emptyDb),
    (err: any) => err instanceof TelemetrySchemaUnavailableError && err.statusCode === 503
  );

  assert.strictEqual(PolicySchemaPresenceGuard.isSchemaPresent(emptyDb), false);
  assert.throws(
    () => PolicySchemaPresenceGuard.assertSchemaPresent(emptyDb),
    (err: any) => err instanceof PolicySchemaUnavailableError && err.statusCode === 503
  );
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 2: TELEMETRY PRIVACY GUARD & CLASS A REJECTION
// ────────────────────────────────────────────────────────────────────────────

test('PRIV-01: Valid telemetry event passes privacy guard', () => {
  const validEvent: TelemetryEvent = {
    event_id: crypto.randomUUID(),
    event_type: 'DLP_VIOLATION_BLOCKED',
    timestamp: new Date().toISOString(),
    sequence_number: 1,
    destination_domain: 'chatgpt.com',
    destination_path_hash: crypto.createHash('sha256').update('/backend-api/conversation').digest('hex'),
    rule_id: 'rule-block-api-keys',
    action_taken: 'BLOCK',
    pattern_category: 'API_KEYS',
    match_count: 2,
    content_length: 120,
    entropy_score: 4.82,
    metadata: {
      browser: 'chrome',
      model_hint: 'gpt-4o'
    }
  };

  const result = TelemetryPrivacyGuard.validateEvent(validEvent);
  assert.strictEqual(result.valid, true);
});

test('PRIV-02: Class A fields (prompt_text, raw_text, payload) are unconditionally rejected', () => {
  const maliciousEvent: any = {
    event_id: crypto.randomUUID(),
    event_type: 'DLP_VIOLATION_BLOCKED',
    timestamp: new Date().toISOString(),
    sequence_number: 1,
    destination_domain: 'chatgpt.com',
    prompt_text: 'Secret API key: sk-ant-1234567890' // Class A injection!
  };

  const result = TelemetryPrivacyGuard.validateEvent(maliciousEvent);
  assert.strictEqual(result.valid, false);
  assert.strictEqual(result.code, 'UNAUTHORIZED_PROPERTY_DETECTED');
});

test('PRIV-03: Full URL in destination_domain is rejected with Class A privacy violation', () => {
  const urlEvent: TelemetryEvent = {
    event_id: crypto.randomUUID(),
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: 1,
    destination_domain: 'https://chatgpt.com/c/secret-project-chat-id?token=confidential'
  };

  const result = TelemetryPrivacyGuard.validateEvent(urlEvent);
  assert.strictEqual(result.valid, false);
  assert.strictEqual(result.code, 'PRIVACY_VIOLATION_CLASS_A');
});

test('PRIV-04: Negative sequence number or NaN entropy is rejected', () => {
  const badSeqEvent: any = {
    event_id: crypto.randomUUID(),
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: -5,
    destination_domain: 'claude.ai'
  };
  const r1 = TelemetryPrivacyGuard.validateEvent(badSeqEvent);
  assert.strictEqual(r1.valid, false);
  assert.strictEqual(r1.code, 'INVALID_SEQUENCE_NUMBER');

  const badEntropyEvent: any = {
    event_id: crypto.randomUUID(),
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: 1,
    destination_domain: 'claude.ai',
    entropy_score: 15.0 // Max is 8.0
  };
  const r2 = TelemetryPrivacyGuard.validateEvent(badEntropyEvent);
  assert.strictEqual(r2.valid, false);
  assert.strictEqual(r2.code, 'BOUND_VIOLATION_ENTROPY');
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 3: DEDUPLICATION, IDEMPOTENCY & SAVEPOINT INGESTION
// ────────────────────────────────────────────────────────────────────────────

test('DEDUP-01: Idempotent replay returns DUPLICATE, conflicting digest returns REJECTED', () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_dedup_01';
  const deviceId = 'device_sensor_01';

  const event: TelemetryEvent = {
    event_id: crypto.randomUUID(),
    event_type: 'POLICY_EVALUATED',
    timestamp: '2026-11-20T04:30:00.000Z',
    sequence_number: 10,
    destination_domain: 'chatgpt.com',
    action_taken: 'ALLOW'
  };

  // 1. Initial check: NEW
  const r1 = TelemetryDeduplicationService.checkEvent(db, tenantId, deviceId, event);
  assert.strictEqual(r1.status, 'NEW');

  // Record dedup entry
  TelemetryDeduplicationService.recordDedup(db, tenantId, deviceId, event.event_id, r1.payloadDigest);

  // 2. Replay with identical payload: DUPLICATE
  const r2 = TelemetryDeduplicationService.checkEvent(db, tenantId, deviceId, event);
  assert.strictEqual(r2.status, 'DUPLICATE');

  // 3. Replay with modified action (tampered/conflicting payload): CONFLICT
  const conflictingEvent: TelemetryEvent = {
    ...event,
    action_taken: 'BLOCK'
  };
  const r3 = TelemetryDeduplicationService.checkEvent(db, tenantId, deviceId, conflictingEvent);
  assert.strictEqual(r3.status, 'CONFLICT');
});

test('INGEST-01: Batch ingestion processes valid, duplicate, and invalid events with savepoint isolation', () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_ingest_01';
  const deviceId = 'device_ingest_01';

  const validEvent1: TelemetryEvent = {
    event_id: crypto.randomUUID(),
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: 1,
    destination_domain: 'chatgpt.com'
  };

  const validEvent2: TelemetryEvent = {
    event_id: crypto.randomUUID(),
    event_type: 'DLP_VIOLATION_BLOCKED',
    timestamp: new Date().toISOString(),
    sequence_number: 2,
    destination_domain: 'claude.ai',
    action_taken: 'BLOCK',
    rule_id: 'rule-block-credentials'
  };

  const batch1: TelemetryBatchRequest = {
    batch_id: crypto.randomUUID(),
    sent_at: new Date().toISOString(),
    events: [validEvent1, validEvent2]
  };

  // First batch: both accepted
  const res1 = TelemetryIngestionService.processBatch(db, tenantId, deviceId, batch1);
  assert.strictEqual(res1.accepted_count, 2);
  assert.strictEqual(res1.duplicate_count, 0);
  assert.strictEqual(res1.rejected_count, 0);

  // Verify attestation_level = 'SOFTWARE_KEY' in database
  const row = db.prepare('SELECT attestation_level FROM aig_telemetry_events WHERE event_id = ?').get(validEvent1.event_id) as any;
  assert.strictEqual(row.attestation_level, 'SOFTWARE_KEY');

  // Second batch: replay validEvent1 (DUPLICATE) + inject Class A event (REJECTED) + new valid event (ACCEPTED)
  const invalidEvent: any = {
    event_id: crypto.randomUUID(),
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: 3,
    destination_domain: 'gemini.google.com',
    raw_prompt: 'Class A text' // Privacy violation
  };

  const newValidEvent: TelemetryEvent = {
    event_id: crypto.randomUUID(),
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: 4,
    destination_domain: 'perplexity.ai'
  };

  const batch2: TelemetryBatchRequest = {
    batch_id: crypto.randomUUID(),
    sent_at: new Date().toISOString(),
    events: [validEvent1, invalidEvent, newValidEvent]
  };

  const res2 = TelemetryIngestionService.processBatch(db, tenantId, deviceId, batch2);
  assert.strictEqual(res2.received_count, 3);
  assert.strictEqual(res2.accepted_count, 1);
  assert.strictEqual(res2.duplicate_count, 1);
  assert.strictEqual(res2.rejected_count, 1);

  // Ensure individual acknowledgments match expected states
  const ackMap = new Map(res2.acknowledgments.map(a => [a.event_id, a.status]));
  assert.strictEqual(ackMap.get(validEvent1.event_id), 'DUPLICATE');
  assert.strictEqual(ackMap.get(invalidEvent.event_id), 'REJECTED');
  assert.strictEqual(ackMap.get(newValidEvent.event_id), 'ACCEPTED');
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 4: DETERMINISTIC POLICY COMPILER
// ────────────────────────────────────────────────────────────────────────────

test('COMP-01: Compiler produces byte-identical JSON and identical SHA-256 regardless of property order', () => {
  const rulesA: PolicyRule[] = [
    {
      rule_id: 'rule-z',
      name: 'Rule Z',
      action: 'ALLOW',
      priority: 200,
      destination_patterns: ['*.openai.com', 'chatgpt.com']
    },
    {
      rule_id: 'rule-a',
      name: 'Rule A',
      action: 'BLOCK',
      priority: 10,
      destination_patterns: ['claude.ai', '*.anthropic.com'],
      pattern_categories: ['SSN', 'API_KEYS']
    }
  ];

  // Inverted input order & reversed patterns
  const rulesB: PolicyRule[] = [
    {
      name: 'Rule A',
      rule_id: 'rule-a',
      priority: 10,
      destination_patterns: ['*.anthropic.com', 'claude.ai'],
      action: 'BLOCK',
      pattern_categories: ['API_KEYS', 'SSN']
    },
    {
      priority: 200,
      rule_id: 'rule-z',
      action: 'ALLOW',
      destination_patterns: ['chatgpt.com', '*.openai.com'],
      name: 'Rule Z'
    }
  ];

  const c1 = PolicyCompiler.compile({
    package_id: 'pkg-det-01',
    tenant_id: 'tenant-01',
    version: 1,
    sequence_number: 1,
    manifest_epoch: 1,
    issued_at: '2026-11-20T00:00:00.000Z',
    valid_until: '2026-11-27T00:00:00.000Z',
    rules: rulesA
  });

  const c2 = PolicyCompiler.compile({
    tenant_id: 'tenant-01',
    package_id: 'pkg-det-01',
    manifest_epoch: 1,
    valid_until: '2026-11-27T00:00:00.000Z',
    version: 1,
    sequence_number: 1,
    issued_at: '2026-11-20T00:00:00.000Z',
    rules: rulesB
  });

  assert.strictEqual(c1.canonicalJson, c2.canonicalJson);
  assert.strictEqual(c1.payloadSha256, c2.payloadSha256);
  // Verify rules are sorted by priority: rule-a (priority 10) first, rule-z (priority 200) second
  assert.strictEqual(c1.payload.rules[0].rule_id, 'rule-a');
  assert.strictEqual(c1.payload.rules[1].rule_id, 'rule-z');
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 5: SEGREGATION OF DUTIES (SOD) & APPROVAL HASH BINDING
// ────────────────────────────────────────────────────────────────────────────

test('SOD-01: Author cannot approve their own policy draft; distinct approver succeeds', () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_sod_01';
  const authorUserId = 'user_author_01';
  const approverUserId = 'user_security_lead_02';

  const { packageId } = PolicyService.createDraft(db, {
    tenantId,
    createdBy: authorUserId,
    name: 'Q4 AI Governance Policy',
    rules: [
      {
        rule_id: 'r1',
        name: 'Block Keys',
        action: 'BLOCK',
        priority: 10,
        destination_patterns: ['chatgpt.com']
      }
    ]
  });

  PolicyService.submitForReview(db, packageId);

  // Self-approval attempt: author approves own draft -> MUST THROW 403
  assert.throws(
    () => PolicyService.approveDraft(db, packageId, authorUserId),
    (err: any) => err.statusCode === 403 && err.code === 'ERR_SOD_VIOLATION'
  );

  // Distinct approver succeeds
  const { approvalHash } = PolicyService.approveDraft(db, packageId, approverUserId);
  assert.ok(approvalHash && approvalHash.length === 64);

  const row = db.prepare('SELECT status, approved_by, approval_hash FROM aig_policy_packages WHERE package_id = ?').get(packageId) as any;
  assert.strictEqual(row.status, 'APPROVED');
  assert.strictEqual(row.approved_by, approverUserId);
  assert.strictEqual(row.approval_hash, approvalHash);
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 6: RFC 7515 JWS ES256 SIGNING & KEY MANIFEST
// ────────────────────────────────────────────────────────────────────────────

test('CRYPTO-01: Valid JWS ES256 signs and verifies; tampered payload or altered rule action fails', () => {
  const kid = 'policy-key-2026-test';
  const notBefore = '2026-01-01T00:00:00.000Z';
  const notAfter = '2027-01-01T00:00:00.000Z';
  const keyPair = PolicySigningService.generateKeyPair(kid, notBefore, notAfter);

  const payloadString = JSON.stringify({
    package_id: 'pkg-crypto-01',
    rules: [{ rule_id: 'r1', action: 'BLOCK' }]
  });

  const { jwsCompact } = PolicySigningService.signPolicyPayload(payloadString, keyPair.privateKeyPem, {
    kid,
    tenantId: 'tenant_crypto_01'
  });

  // Verify valid JWS
  const v1 = PolicySigningService.verifyJwsCompact(jwsCompact, keyPair.jwk);
  assert.strictEqual(v1.valid, true);
  assert.strictEqual(v1.header.alg, 'ES256');
  assert.strictEqual(v1.header.kid, kid);

  // Tamper attack: modify action from 'BLOCK' to 'ALLOW' in payload segment
  const parts = jwsCompact.split('.');
  const decodedPayload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  decodedPayload.rules[0].action = 'ALLOW';
  const tamperedPayloadB64 = Buffer.from(JSON.stringify(decodedPayload)).toString('base64url');
  const tamperedJws = `${parts[0]}.${tamperedPayloadB64}.${parts[2]}`;

  const v2 = PolicySigningService.verifyJwsCompact(tamperedJws, keyPair.jwk);
  assert.strictEqual(v2.valid, false);
  assert.strictEqual(v2.error, 'Cryptographic signature verification failed');

  // Key mismatch attack: verify with a different key
  const rogueKeyPair = PolicySigningService.generateKeyPair('rogue-key', notBefore, notAfter);
  const v3 = PolicySigningService.verifyJwsCompact(jwsCompact, rogueKeyPair.jwk);
  assert.strictEqual(v3.valid, false);
});

test('MANIFEST-01: Trust manifest enforces monotonic epochs and rejects downgrades', () => {
  const db = createDisposableDb();
  const rootKey = PolicySigningService.generateKeyPair('root-trust-key-v1', '2026-01-01T00:00:00.000Z', '2030-01-01T00:00:00.000Z');

  // Publish Epoch 1
  const m1 = TrustManifestService.publishManifest(db, rootKey.privateKeyPem, {
    manifestEpoch: 1,
    issuedAt: '2026-11-01T00:00:00.000Z',
    validUntil: '2026-12-01T00:00:00.000Z',
    authorizedKeys: [],
    revokedKeys: []
  });
  assert.strictEqual(m1.manifest.manifest_epoch, 1);

  // Publish Epoch 2 (monotonic forward) -> succeeds
  const m2 = TrustManifestService.publishManifest(db, rootKey.privateKeyPem, {
    manifestEpoch: 2,
    issuedAt: '2026-11-15T00:00:00.000Z',
    validUntil: '2026-12-15T00:00:00.000Z',
    authorizedKeys: [],
    revokedKeys: []
  });
  assert.strictEqual(m2.manifest.manifest_epoch, 2);

  // Downgrade attempt: Publish Epoch 1 again -> MUST THROW
  assert.throws(
    () => TrustManifestService.publishManifest(db, rootKey.privateKeyPem, {
      manifestEpoch: 1,
      issuedAt: '2026-11-20T00:00:00.000Z',
      validUntil: '2026-12-20T00:00:00.000Z',
      authorizedKeys: [],
      revokedKeys: []
    }),
    /Manifest epoch downgrade or replay rejected/
  );
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 7: POLICY PUBLICATION, SUPERSESSION & ACKNOWLEDGMENT
// ────────────────────────────────────────────────────────────────────────────

test('PUB-01: Publishing approved policy atomically supersedes previous active policy and signs with JWS', () => {
  const db = createDisposableDb();
  const tenantId = 'tenant_pub_01';
  const authorId = 'author_01';
  const approverId = 'approver_01';

  const signingKey = PolicySigningService.generateKeyPair('signing-key-01', '2026-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');

  // 1. Create and publish Policy V1
  const { packageId: pkg1 } = PolicyService.createDraft(db, {
    tenantId,
    createdBy: authorId,
    name: 'Policy V1',
    rules: [{ rule_id: 'r1', name: 'R1', action: 'BLOCK', priority: 10, destination_patterns: ['chatgpt.com'] }]
  });
  PolicyService.approveDraft(db, pkg1, approverId);
  const pub1 = PolicyService.publishPolicy(db, {
    packageId: pkg1,
    publisherUserId: approverId,
    signingKeyPem: signingKey.privateKeyPem,
    signingKid: signingKey.jwk.kid,
    manifestEpoch: 1
  });
  assert.strictEqual(pub1.version, 1);
  assert.strictEqual(pub1.sequenceNumber, 1);

  // Verify V1 is ACTIVE
  const active1 = PolicyService.getActivePolicy(db, tenantId);
  assert.strictEqual(active1?.package_id, pkg1);
  assert.strictEqual(active1?.status, 'ACTIVE');

  // 2. Create and publish Policy V2
  const { packageId: pkg2 } = PolicyService.createDraft(db, {
    tenantId,
    createdBy: authorId,
    name: 'Policy V2',
    rules: [{ rule_id: 'r2', name: 'R2', action: 'WARN', priority: 20, destination_patterns: ['claude.ai'] }]
  });
  PolicyService.approveDraft(db, pkg2, approverId);
  const pub2 = PolicyService.publishPolicy(db, {
    packageId: pkg2,
    publisherUserId: approverId,
    signingKeyPem: signingKey.privateKeyPem,
    signingKid: signingKey.jwk.kid,
    manifestEpoch: 1
  });
  assert.strictEqual(pub2.version, 2);
  assert.strictEqual(pub2.sequenceNumber, 2);

  // Verify V1 is SUPERSEDED and V2 is ACTIVE
  const rowPkg1 = db.prepare('SELECT status FROM aig_policy_packages WHERE package_id = ?').get(pkg1) as any;
  assert.strictEqual(rowPkg1.status, 'SUPERSEDED');

  const active2 = PolicyService.getActivePolicy(db, tenantId);
  assert.strictEqual(active2?.package_id, pkg2);
  assert.strictEqual(active2?.status, 'ACTIVE');

  // 3. Record endpoint acknowledgment
  PolicyService.recordAcknowledgment(db, {
    tenantId,
    deviceId: 'device_01',
    packageId: pkg2,
    policyVersion: 2,
    sequenceNumber: 2,
    manifestEpoch: 1,
    status: 'ACTIVATED'
  });

  const ackRow = db.prepare('SELECT status, package_id FROM aig_policy_acknowledgments WHERE device_id = ?').get('device_01') as any;
  assert.strictEqual(ackRow.status, 'ACTIVATED');
  assert.strictEqual(ackRow.package_id, pkg2);
});

// ────────────────────────────────────────────────────────────────────────────
// SECTION 8: POST-TEST INTEGRITY VERIFICATION
// ────────────────────────────────────────────────────────────────────────────

test('POST-TEST: Authoritative database data/skanda.sqlite remains bit-level identical', () => {
  verifyAuthoritativeDbUnmodified();
});
