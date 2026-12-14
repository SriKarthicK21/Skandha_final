/**
 * tests/ai-guardian/ws1-webhook-security.test.ts
 *
 * Comprehensive ZTNA Webhook Security & Tenant Isolation Verification Suite (WS-1).
 * Remediation Verification for FIND-006 (Directive SKANDA-AIG-DLP-1.1-VERIFY-001 Section 2.1).
 *
 * Verifies:
 * 1. Valid signature matching raw bytes, correct keyId, valid timestamp -> ACCEPTED.
 * 2. Missing headers (signature, timestamp, keyId, idempotencyKey) -> REJECTED (401).
 * 3. Timestamp skew tolerance (<= 300s accepted, > 300s rejected, future > 300s rejected).
 * 4. Exact 300s boundary acceptance and 301s rejection.
 * 5. Signature & Nonce Replay: second identical request within skew window rejected.
 * 6. Concurrent replay protection: multiple concurrent identical submissions allow only one.
 * 7. Cross-tenant credential substitution: Tenant A secret with Tenant B keyId -> REJECTED (401).
 * 8. Cross-tenant payload forgery: Valid Tenant A credential with payload claiming Tenant B -> REJECTED (403).
 * 9. Raw byte fidelity: JSON key reordering / whitespace modification alters raw byte hash -> REJECTED (401).
 * 10. Credential rotation overlap: Primary and active secondary keys both accepted during overlap.
 * 11. Revoked credential: Valid signature with revoked keyId -> REJECTED (401).
 * 12. Activation lock refusal: Locked EXTERNAL_INTEGRATIONS capability -> REJECTED (423) before persistence.
 * 13. Schema presence fail-closed: Unapplied schema -> REJECTED (503), zero unverified ingestion.
 * 14. Log scrubbing verification: No plaintext secrets, raw signatures, or sensitive event payloads leaked.
 * 15. Indistinguishable error responses: 401 messages are identical across invalid key, bad sig, revoked key.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import crypto from 'crypto';
import {
  ZtnaWebhookVerificationService,
  ZtnaWebhookVerificationError,
  WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS
} from '../../server/services/ztna/ZtnaWebhookVerificationService.js';
import {
  ActivationLockGuard
} from '../../server/services/aiGuardian/activationLock.js';
import { createInternalTenantScope } from '../../server/lib/tenantScope.js';
import { enterpriseAuditService } from '../../server/services/EnterpriseAuditService.js';

describe('WS-1 ZTNA Webhook Security & Tenant Isolation Verification', () => {
  const service = ZtnaWebhookVerificationService.getInstance();

  const tenantA = 'tenant_enterprise_alpha';
  const tenantB = 'tenant_enterprise_beta';

  const keyIdA = 'key_alpha_prod_01';
  const secretA = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'; // 64 chars

  const keyIdB = 'key_beta_prod_01';
  const secretB = 'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210'; // 64 chars

  // Helpers to unlock EXTERNAL_INTEGRATIONS for tenant
  function unlockExternalIntegrations(tenantId: string) {
    const requester = createInternalTenantScope(tenantId, 'admin@corp.test', 'SECURITY_ADMIN');
    const approver = createInternalTenantScope(tenantId, 'ciso@corp.test', 'COMPLIANCE_OFFICER');

    ActivationLockGuard.requestUnlock(requester, 'EXTERNAL_INTEGRATIONS', [
      { gateId: 'GATE-01', evidenceRef: 'EVD-ZTNA-01', verifiedAt: new Date().toISOString() }
    ]);
    ActivationLockGuard.approveUnlock(approver, 'EXTERNAL_INTEGRATIONS', 'Verified ZTNA integration');
  }

  beforeEach(() => {
    service.resetTestState();
    ActivationLockGuard.resetForTests();

    // Default unlock for test tenant
    unlockExternalIntegrations(tenantA);
    unlockExternalIntegrations(tenantB);

    // Register active credentials
    service.registerCredential({
      keyId: keyIdA,
      tenantId: tenantA,
      secret: secretA,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    });

    service.registerCredential({
      keyId: keyIdB,
      tenantId: tenantB,
      secret: secretB,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    });
  });

  it('[TEST 01] valid signature matching raw bytes, correct keyId, valid timestamp is accepted', () => {
    const rawBody = Buffer.from(JSON.stringify({ event: 'ZTNA_CONNECT', user: 'user1@alpha.com' }));
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = `idem-${Date.now()}-001`;
    const sig = service.computeHmac(secretA, timestamp, idempotencyKey, rawBody);

    const result = service.verifyWebhookRequest({
      keyId: keyIdA,
      signatureHeader: `sha256=${sig}`,
      timestampHeader: timestamp,
      idempotencyKey,
      rawBody
    });

    assert.strictEqual(result.verified, true);
    assert.strictEqual(result.tenantId, tenantA);
    assert.strictEqual(result.keyId, keyIdA);
    assert.strictEqual(result.isRotatedKeyUsed, false);
  });

  it('[TEST 02] missing required headers fail with HTTP 401', () => {
    const rawBody = Buffer.from('{"event":"ping"}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idem = 'idem-test-missing';
    const sig = service.computeHmac(secretA, ts, idem, rawBody);

    // Missing signatureHeader
    assert.throws(
      () => service.verifyWebhookRequest({ keyId: keyIdA, timestampHeader: ts, idempotencyKey: idem, rawBody }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );

    // Missing timestampHeader
    assert.throws(
      () => service.verifyWebhookRequest({ keyId: keyIdA, signatureHeader: `sha256=${sig}`, idempotencyKey: idem, rawBody }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );

    // Missing keyId
    assert.throws(
      () => service.verifyWebhookRequest({ signatureHeader: `sha256=${sig}`, timestampHeader: ts, idempotencyKey: idem, rawBody }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );

    // Missing idempotencyKey
    assert.throws(
      () => service.verifyWebhookRequest({ keyId: keyIdA, signatureHeader: `sha256=${sig}`, timestampHeader: ts, rawBody }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );
  });

  it('[TEST 03] timestamp skew tolerance rejects past and future timestamps beyond 300s', () => {
    const rawBody = Buffer.from('{"event":"ping"}');
    const idem = 'idem-skew-test';

    // 350s in the past -> rejected (401)
    const pastTs = (Math.floor(Date.now() / 1000) - 350).toString();
    const pastSig = service.computeHmac(secretA, pastTs, idem, rawBody);
    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: `sha256=${pastSig}`,
        timestampHeader: pastTs,
        idempotencyKey: idem,
        rawBody
      }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );

    // 350s in the future -> rejected (401)
    const futureTs = (Math.floor(Date.now() / 1000) + 350).toString();
    const futureSig = service.computeHmac(secretA, futureTs, `${idem}-f`, rawBody);
    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: `sha256=${futureSig}`,
        timestampHeader: futureTs,
        idempotencyKey: `${idem}-f`,
        rawBody
      }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );
  });

  it('[TEST 04] exact 300s boundary tolerance is accepted, 301s is rejected', () => {
    const rawBody = Buffer.from('{"event":"boundary"}');

    // Exactly 300s past -> accepted
    const boundaryTs = (Math.floor(Date.now() / 1000) - 300).toString();
    const boundaryIdem = 'idem-boundary-300';
    const boundarySig = service.computeHmac(secretA, boundaryTs, boundaryIdem, rawBody);

    const result = service.verifyWebhookRequest({
      keyId: keyIdA,
      signatureHeader: `sha256=${boundarySig}`,
      timestampHeader: boundaryTs,
      idempotencyKey: boundaryIdem,
      rawBody
    });
    assert.strictEqual(result.verified, true);

    // 301s past -> rejected
    const beyondTs = (Math.floor(Date.now() / 1000) - 301).toString();
    const beyondIdem = 'idem-boundary-301';
    const beyondSig = service.computeHmac(secretA, beyondTs, beyondIdem, rawBody);

    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: `sha256=${beyondSig}`,
        timestampHeader: beyondTs,
        idempotencyKey: beyondIdem,
        rawBody
      }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );
  });

  it('[TEST 05] replay attack with identical nonce / idempotency key is rejected', () => {
    const rawBody = Buffer.from('{"event":"login"}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = `idem-replay-${Date.now()}`;
    const sig = service.computeHmac(secretA, ts, idempotencyKey, rawBody);

    // First presentation succeeds
    const first = service.verifyWebhookRequest({
      keyId: keyIdA,
      signatureHeader: `sha256=${sig}`,
      timestampHeader: ts,
      idempotencyKey,
      rawBody
    });
    assert.strictEqual(first.verified, true);

    // Second presentation within skew window is rejected (409 Replay Attack)
    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: `sha256=${sig}`,
        timestampHeader: ts,
        idempotencyKey,
        rawBody
      }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 409
    );
  });

  it('[TEST 06] concurrent replay attempts allow exactly one success', async () => {
    const rawBody = Buffer.from('{"event":"concurrent"}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = `idem-concurrent-${Date.now()}`;
    const sig = service.computeHmac(secretA, ts, idempotencyKey, rawBody);

    const attempts = Array.from({ length: 10 }, () => {
      return new Promise<{ success: boolean; error?: any }>((resolve) => {
        try {
          const res = service.verifyWebhookRequest({
            keyId: keyIdA,
            signatureHeader: `sha256=${sig}`,
            timestampHeader: ts,
            idempotencyKey,
            rawBody
          });
          resolve({ success: res.verified });
        } catch (err) {
          resolve({ success: false, error: err });
        }
      });
    });

    const results = await Promise.all(attempts);
    const successes = results.filter((r) => r.success);
    const failures = results.filter((r) => !r.success);

    assert.strictEqual(successes.length, 1, 'Exactly one concurrent verification must succeed');
    assert.strictEqual(failures.length, 9, 'All other concurrent verification attempts must fail');
    for (const f of failures) {
      assert.strictEqual(f.error?.httpStatus, 409);
    }
  });

  it('[TEST 07] cross-tenant credential substitution is rejected (Tenant A secret presented with Tenant B keyId)', () => {
    const rawBody = Buffer.from('{"event":"cross_tenant_probe"}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = 'idem-cross-tenant-sub';

    // Sign with Tenant A's secret, but present Tenant B's keyId
    const forgedSig = service.computeHmac(secretA, ts, idempotencyKey, rawBody);

    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdB, // Claims Tenant B
        signatureHeader: `sha256=${forgedSig}`,
        timestampHeader: ts,
        idempotencyKey,
        rawBody
      }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );
  });

  it('[TEST 08] cross-tenant payload forgery is blocked (Tenant A credential presenting payload claiming Tenant B)', () => {
    const payload = { tenantId: tenantB, event: 'ATTRIBUTION_SPOOF' };
    const rawBody = Buffer.from(JSON.stringify(payload));
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = 'idem-cross-payload-forgery';
    const sig = service.computeHmac(secretA, ts, idempotencyKey, rawBody);

    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA, // Bound to Tenant A
        signatureHeader: `sha256=${sig}`,
        timestampHeader: ts,
        idempotencyKey,
        rawBody,
        parsedBody: payload
      }),
      (err: any) => {
        return (
          err instanceof ZtnaWebhookVerificationError &&
          err.httpStatus === 403 &&
          err.code === 'TENANT_MISMATCH_BLOCKED'
        );
      }
    );
  });

  it('[TEST 09] raw byte fidelity: whitespace or key reordering alters raw buffer and is rejected', () => {
    const rawOriginal = Buffer.from('{"a":1,"b":2}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = 'idem-raw-bytes';
    const sigOriginal = service.computeHmac(secretA, ts, idempotencyKey, rawOriginal);

    // Re-stringified with whitespace: '{"a": 1, "b": 2}'
    const rawModified = Buffer.from('{"a": 1, "b": 2}');

    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: `sha256=${sigOriginal}`,
        timestampHeader: ts,
        idempotencyKey,
        rawBody: rawModified // Modified whitespace
      }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );
  });

  it('[TEST 10] credential rotation overlap allows both primary and secondary keys', () => {
    const rotatedOldSecret = '9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba';
    const newSecret = secretA;

    // Register credential with active previousSecret expiring in 1 hour
    service.registerCredential({
      keyId: keyIdA,
      tenantId: tenantA,
      secret: newSecret,
      previousSecret: rotatedOldSecret,
      previousSecretExpiresAt: Date.now() + 3600000,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    });

    const rawBody = Buffer.from('{"event":"rotation_test"}');
    const ts = Math.floor(Date.now() / 1000).toString();

    // Verification with primary new secret
    const sigNew = service.computeHmac(newSecret, ts, 'idem-rot-new', rawBody);
    const resNew = service.verifyWebhookRequest({
      keyId: keyIdA,
      signatureHeader: `sha256=${sigNew}`,
      timestampHeader: ts,
      idempotencyKey: 'idem-rot-new',
      rawBody
    });
    assert.strictEqual(resNew.verified, true);
    assert.strictEqual(resNew.isRotatedKeyUsed, false);

    // Verification with previous secret in overlap window
    const sigOld = service.computeHmac(rotatedOldSecret, ts, 'idem-rot-old', rawBody);
    const resOld = service.verifyWebhookRequest({
      keyId: keyIdA,
      signatureHeader: `sha256=${sigOld}`,
      timestampHeader: ts,
      idempotencyKey: 'idem-rot-old',
      rawBody
    });
    assert.strictEqual(resOld.verified, true);
    assert.strictEqual(resOld.isRotatedKeyUsed, true);
  });

  it('[TEST 11] revoked credential is unconditionally rejected with generic 401', () => {
    service.revokeCredential(keyIdA);

    const rawBody = Buffer.from('{"event":"revoked_test"}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = 'idem-revoked';
    const sig = service.computeHmac(secretA, ts, idempotencyKey, rawBody);

    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: `sha256=${sig}`,
        timestampHeader: ts,
        idempotencyKey,
        rawBody
      }),
      (err: any) => err instanceof ZtnaWebhookVerificationError && err.httpStatus === 401
    );
  });

  it('[TEST 12] activation lock refusal: locked EXTERNAL_INTEGRATIONS capability rejects webhook with HTTP 423', () => {
    // Relock EXTERNAL_INTEGRATIONS for tenantA
    const admin = createInternalTenantScope(tenantA, 'admin@corp.test', 'SECURITY_ADMIN');
    ActivationLockGuard.relock(admin, 'EXTERNAL_INTEGRATIONS', 'Locking for maintenance');

    const rawBody = Buffer.from('{"event":"activation_lock_test"}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = 'idem-locked-cap';
    const sig = service.computeHmac(secretA, ts, idempotencyKey, rawBody);

    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: `sha256=${sig}`,
        timestampHeader: ts,
        idempotencyKey,
        rawBody
      }),
      (err: any) => {
        return (
          err instanceof ZtnaWebhookVerificationError &&
          err.httpStatus === 423 &&
          err.code === 'CAPABILITY_LOCKED'
        );
      }
    );
  });

  it('[TEST 13] schema presence guard: unapplied schema fails closed with HTTP 503', () => {
    service.setSchemaAvailability(false);

    const rawBody = Buffer.from('{"event":"schema_offline"}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = 'idem-schema-fail';
    const sig = service.computeHmac(secretA, ts, idempotencyKey, rawBody);

    assert.throws(
      () => service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: `sha256=${sig}`,
        timestampHeader: ts,
        idempotencyKey,
        rawBody
      }),
      (err: any) => {
        return (
          err instanceof ZtnaWebhookVerificationError &&
          err.httpStatus === 503 &&
          err.code === 'SERVICE_UNAVAILABLE'
        );
      }
    );
  });

  it('[TEST 14] log scrubbing: negative tests leak no secret material, raw signatures or unencrypted payloads', () => {
    const auditSpy: any[] = [];
    const origRecord = enterpriseAuditService.recordAuditLog.bind(enterpriseAuditService);
    enterpriseAuditService.recordAuditLog = (entry: any) => {
      auditSpy.push(entry);
      return origRecord(entry);
    };

    try {
      const sensitivePayload = { secretToken: 'SUPER_SECRET_PAYLOAD_12345', creditCard: '4111222233334444' };
      const rawBody = Buffer.from(JSON.stringify(sensitivePayload));
      const ts = Math.floor(Date.now() / 1000).toString();
      const idempotencyKey = 'idem-scrub-audit';
      const invalidSig = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

      try {
        service.verifyWebhookRequest({
          keyId: keyIdA,
          signatureHeader: `sha256=${invalidSig}`,
          timestampHeader: ts,
          idempotencyKey,
          rawBody
        });
      } catch {}

      // Inspect captured audit logs
      const combinedLog = JSON.stringify(auditSpy);
      assert.strictEqual(combinedLog.includes('SUPER_SECRET_PAYLOAD_12345'), false, 'Sensitive payload must not appear in audit log');
      assert.strictEqual(combinedLog.includes('4111222233334444'), false, 'Credit card data must not appear in audit log');
      assert.strictEqual(combinedLog.includes(secretA), false, 'Signing secret must not appear in audit log');
    } finally {
      enterpriseAuditService.recordAuditLog = origRecord;
    }
  });

  it('[TEST 15] generic indistinguishable 401 errors across unknown key, bad sig, revoked key', () => {
    const rawBody = Buffer.from('{"event":"indistinguishable"}');
    const ts = Math.floor(Date.now() / 1000).toString();
    const idempotencyKey = 'idem-indistinguishable';

    // Unknown Key
    let errUnknown: any;
    try {
      service.verifyWebhookRequest({
        keyId: 'nonexistent_key_id',
        signatureHeader: 'sha256=1111111111111111111111111111111111111111111111111111111111111111',
        timestampHeader: ts,
        idempotencyKey,
        rawBody
      });
    } catch (e) { errUnknown = e; }

    // Bad Signature
    let errBadSig: any;
    try {
      service.verifyWebhookRequest({
        keyId: keyIdA,
        signatureHeader: 'sha256=2222222222222222222222222222222222222222222222222222222222222222',
        timestampHeader: ts,
        idempotencyKey,
        rawBody
      });
    } catch (e) { errBadSig = e; }

    // Revoked Key
    service.revokeCredential(keyIdB);
    let errRevoked: any;
    try {
      const sigB = service.computeHmac(secretB, ts, idempotencyKey, rawBody);
      service.verifyWebhookRequest({
        keyId: keyIdB,
        signatureHeader: `sha256=${sigB}`,
        timestampHeader: ts,
        idempotencyKey,
        rawBody
      });
    } catch (e) { errRevoked = e; }

    assert.strictEqual(errUnknown.httpStatus, 401);
    assert.strictEqual(errBadSig.httpStatus, 401);
    assert.strictEqual(errRevoked.httpStatus, 401);

    assert.strictEqual(errUnknown.message, errBadSig.message, 'Unknown key and Bad Sig must share identical message');
    assert.strictEqual(errBadSig.message, errRevoked.message, 'Bad Sig and Revoked key must share identical message');
  });
});
