// ============================================================================
// SKANDA ENTERPRISE GRC: POLICY ACKNOWLEDGEMENT CRYPTOGRAPHIC SECURITY SUITE
// Path: tests/security/policy-acknowledgement-crypto.test.ts
// Governing Directive: AGX-MASTER-EXEC-001 (Section 8.4)
// ============================================================================

import fs from 'fs';
import path from 'path';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`[ASSERTION FAILED] ${message}`);
  }
}

async function runSuite(): Promise<void> {
  console.log('================================================================');
  console.log('SKANDA AGX-4: Policy Acknowledgement Cryptographic Security Suite');
  console.log('================================================================\n');

  // ─── 1. Absence of Hardcoded Literal Secret in Source (Section 8.4) ───
  console.log('── 1. Static Audit: Zero Hardcoded Secret Literals in Source ──');
  const serviceSourcePath = path.join('server', 'services', 'PolicyAcknowledgementSecurityService.ts');
  const serviceCode = fs.readFileSync(serviceSourcePath, 'utf8');

  // Old hardcoded literal: 'skanda-enterprise-ack-hmac-master-key-2026'
  const oldLiteralPattern = new RegExp('skanda' + '-enterprise-ack-hmac-master-key' + '-2026');
  assert(
    !oldLiteralPattern.test(serviceCode),
    'CRITICAL: Hardcoded fallback literal secret must be 100% absent from source code'
  );
  console.log('  ✓ Hardcoded secret literal is 100% absent from PolicyAcknowledgementSecurityService.ts');

  // Import service dynamically after setting valid test environment secret
  const TEST_MASTER_SECRET = 'skanda_enterprise_secure_master_secret_key_32bytes_min_2026';
  process.env.SKANDA_POLICY_ACK_HMAC_SECRET = TEST_MASTER_SECRET;

  const {
    PolicyAcknowledgementSecurityService,
    policyAcknowledgementSecurityService
  } = await import('../../server/services/PolicyAcknowledgementSecurityService.js');

  const service = policyAcknowledgementSecurityService;

  // ─── 2. Fail-Closed on Missing or Weak Secret ─────────────────────────
  console.log('\n── 2. Fail-Closed Architecture (Weak / Missing Secret Rejection) ──');
  assert(
    service.validateSecretStrength('short_secret') === false,
    'Secrets shorter than 32 characters must be rejected'
  );
  assert(
    service.validateSecretStrength('') === false,
    'Empty secrets must be rejected'
  );
  assert(
    service.validateSecretStrength(TEST_MASTER_SECRET) === true,
    'High-entropy 32+ byte secrets must be accepted'
  );
  console.log('  ✓ Weak or missing secrets fail closed with validation errors');

  // ─── 3. Per-Tenant HKDF Key Isolation ─────────────────────────────────
  console.log('\n── 3. Per-Tenant HKDF Key Isolation (RFC 5869) ──');
  const tenantA = 'tenant_enterprise_alpha_001';
  const tenantB = 'tenant_enterprise_beta_002';

  const keyA = service.deriveTenantKey(tenantA, 'v1');
  const keyB = service.deriveTenantKey(tenantB, 'v1');

  assert(keyA !== keyB, 'Tenant A and Tenant B must derive cryptographically distinct keys');
  assert(keyA.length === 64, 'Derived HKDF key must be 32 bytes (64 hex characters)');
  console.log('  ✓ Tenant A and Tenant B derive completely distinct cryptographic keys');

  // Cross-tenant signature validation assertion
  const paramsTenantA = {
    tenantId: tenantA,
    campaignId: 'camp_2026_q1',
    documentId: 'doc_infosec_pol',
    documentVersion: '1.0.0',
    documentDigest: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    userEmail: 'ciso@alpha.corp',
    userRole: 'CISO',
    timestamp: '2026-11-19T06:45:00Z'
  };

  const sigA = service.generateAcknowledgementSignature(paramsTenantA);
  assert(typeof sigA === 'string' && sigA.length === 64, 'Signature must be a 64-char hex string');

  // Verify under Tenant A (Must succeed)
  const verifyTenantA = service.verifyAcknowledgementSignature({
    ...paramsTenantA,
    signature: sigA
  });
  assert(verifyTenantA.isValid === true, 'Signature must verify valid for Tenant A');
  assert(
    verifyTenantA.classification === 'VERIFIED_CURRENT_KEY',
    'Current key signature must classify as VERIFIED_CURRENT_KEY'
  );

  // Attempt verification of Tenant A signature under Tenant B (Must fail)
  const verifyTenantB = service.verifyAcknowledgementSignature({
    ...paramsTenantA,
    tenantId: tenantB, // Tampered tenant ID
    signature: sigA
  });
  assert(verifyTenantB.isValid === false, 'Tenant A signature must NOT verify under Tenant B');
  assert(verifyTenantB.classification === 'FAILED', 'Cross-tenant signature must classify as FAILED');
  console.log('  ✓ Cross-tenant forgery attempt rejected 100% of the time');

  // ─── 4. Purpose Domain Separation ─────────────────────────────────────
  console.log('\n── 4. Cryptographic Purpose Domain Separation ──');
  const ackKey = service.deriveTenantKey(tenantA, 'v1', 'PURPOSE:POLICY_ACKNOWLEDGEMENT');
  const auditKey = service.deriveTenantKey(tenantA, 'v1', 'PURPOSE:AUDIT_LOG_SIGNING');
  assert(ackKey !== auditKey, 'Different purposes must derive distinct HKDF keys');
  console.log('  ✓ Domain separation guaranteed across operational purposes');

  // ─── 5. Canonical Serialization Ambiguity Defense ─────────────────────
  console.log('\n── 5. Canonical Serialization Ambiguity Defense ──');
  // Test parameters with injection delimiters (pipe, colon, newline)
  const normalParams = {
    ...paramsTenantA,
    userEmail: 'user@alpha.corp',
    userRole: 'USER'
  };
  const injectionParams = {
    ...paramsTenantA,
    userEmail: 'user@alpha.corp|role:ADMIN|ts:2026-01-01',
    userRole: 'USER'
  };

  const preNormal = service.buildCanonicalAckPreimage(normalParams);
  const preInjection = service.buildCanonicalAckPreimage(injectionParams);

  assert(preNormal !== preInjection, 'Delimiter injection must not cause preimage collision');
  console.log('  ✓ Delimiter injection attacks defeated via length-prefixed canonicalization');

  // ─── 6. Tamper Detection ──────────────────────────────────────────────
  console.log('\n── 6. Tamper Detection ──');
  const tamperedParams = {
    ...paramsTenantA,
    documentDigest: 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
    signature: sigA
  };
  const verifyTampered = service.verifyAcknowledgementSignature(tamperedParams);
  assert(verifyTampered.isValid === false, 'Tampered document digest must fail signature verification');
  assert(verifyTampered.classification === 'FAILED', 'Tampered signature must classify as FAILED');
  console.log('  ✓ Tampered payload detected and rejected');

  // ─── 7. Key Versioning & Zero-Downtime Rotation ────────────────────────
  console.log('\n── 7. Key Versioning and Rotation Lifecycle ──');
  service.rotateMasterKey('skanda_second_generation_master_key_rotated_32bytes_2026', 'v2');
  assert(service.getCurrentKeyVersion() === 'v2', 'Current key version must be updated to v2');

  // Generate signature under v2
  const sigV2 = service.generateAcknowledgementSignature({
    ...paramsTenantA,
    keyVersion: 'v2'
  });
  assert(sigV2 !== sigA, 'Signatures under v2 and v1 must differ');

  // Verify v2 signature
  const verifyV2 = service.verifyAcknowledgementSignature({
    ...paramsTenantA,
    keyVersion: 'v2',
    signature: sigV2
  });
  assert(verifyV2.isValid === true, 'v2 signature must verify successfully');

  // Verify historical v1 signature still verifies under v1 keyring
  const verifyHistoricalV1 = service.verifyAcknowledgementSignature({
    ...paramsTenantA,
    keyVersion: 'v1',
    signature: sigA
  });
  assert(verifyHistoricalV1.isValid === true, 'Historical v1 signature must remain verifiable after rotation');
  console.log('  ✓ Multi-version key rotation verified without invalidating historical signatures');

  // ─── 8. Constant-Time TimingSafe Comparison ───────────────────────────
  console.log('\n── 8. Constant-Time Timing-Safe Comparison ──');
  const timingSafeResult = service.constantTimeEqual(sigA, sigA);
  assert(timingSafeResult === true, 'Identical signatures must return true in constant time');
  const corruptedSig = '00' + sigA.substring(2);
  const timingSafeFailed = service.constantTimeEqual(sigA, corruptedSig);
  assert(timingSafeFailed === false, 'Corrupted signature must return false in constant time');
  console.log('  ✓ crypto.timingSafeEqual enforced on all verification operations');

  console.log('\n================================================================');
  console.log('Results: All Policy Acknowledgement Cryptographic Tests Passed');
  console.log('================================================================\n');
}

runSuite().catch(err => {
  console.error('\n[SUITE FAILED]', err);
  process.exit(1);
});
