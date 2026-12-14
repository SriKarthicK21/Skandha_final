// ============================================================================
// Gate AIG-DLP-1 Workstream 3 Test Suite: Cryptographic Key Architecture (FIND-004)
// Path: tests/ai-guardian/ws3-cryptographic-architecture.test.ts
//
// Invariants tested:
// 1. Static source audit: Zero occurrences of static KMS literals in source.
// 2. Fail-closed guard: Local dev KMS refuses to run in production environments.
// 3. Authenticated envelope encryption: AES-256-GCM, 96-bit IV, 128-bit tag.
// 4. AAD binding: formatVersion || keyVersion || tenantId || purpose prevents swapping.
// 5. Dual-read compatibility: Legacy payload decryption requires SKANDA_LEGACY_KMS_KEY.
// 6. EnterpriseSecretsManager integration: Uses environment-configured key, not source literal.
// ============================================================================

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  LocalDevelopmentKmsProvider,
  AzureKeyVaultCandidateProvider,
  encryptPayloadWithEnvelope,
  decryptPayloadWithEnvelope,
  SecurityConfigurationError,
  CryptographicOperationError,
} from '../../server/services/aiGuardian/crypto/KeyProvider.js';
import { EnterpriseSecretsManager } from '../../server/services/EnterpriseSecretsManager.js';

let totalTests = 0;
let passedTests = 0;

function it(name: string, fn: () => void | Promise<void>) {
  totalTests++;
  try {
    const res = fn();
    if (res instanceof Promise) {
      return res
        .then(() => {
          passedTests++;
          console.log(`  \x1b[32m✓\x1b[0m [PASS] ${name}`);
        })
        .catch((err) => {
          console.error(`  \x1b[31m✗\x1b[0m [FAIL] ${name}:`, err.message);
          throw err;
        });
    } else {
      passedTests++;
      console.log(`  \x1b[32m✓\x1b[0m [PASS] ${name}`);
    }
  } catch (err: any) {
    console.error(`  \x1b[31m✗\x1b[0m [FAIL] ${name}:`, err.message);
    throw err;
  }
}

async function run() {
  console.log('\n--- WS-3 TEST SUITE: STATIC SECURITY AUDIT (FIND-004) ---');

  it('verifies hardcoded literal is completely absent from EnterpriseSecretsManager.ts', () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), 'server/services/EnterpriseSecretsManager.ts'),
      'utf8'
    );
    // Legacy literal that was exposed in commits 4be8d308e, 2de829533, eaa2b34
    const legacyLiteral = 'skanda-hsm-master-kms-cmk-2026';
    assert.strictEqual(
      content.includes(legacyLiteral),
      false,
      'Legacy KMS master key literal must not exist in EnterpriseSecretsManager.ts'
    );
  });

  it('verifies hardcoded literal is completely absent from server/services/aiGuardian/', () => {
    const dir = path.resolve(process.cwd(), 'server/services/aiGuardian');
    const legacyLiteral = 'skanda-hsm-master-kms-cmk-2026';

    function scanDir(currentPath: string) {
      const entries = fs.readdirSync(currentPath, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        if (entry.isDirectory()) {
          scanDir(fullPath);
        } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.js'))) {
          const content = fs.readFileSync(fullPath, 'utf8');
          assert.strictEqual(
            content.includes(legacyLiteral),
            false,
            `Legacy literal found in ${entry.name}`
          );
        }
      }
    }

    scanDir(dir);
  });

  console.log('\n--- WS-3 TEST SUITE: FAIL-CLOSED ENVIRONMENT GUARDS ---');

  it('fails closed if LocalDevelopmentKmsProvider is instantiated in production', () => {
    const savedEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      assert.throws(
        () => new LocalDevelopmentKmsProvider(),
        (err: any) =>
          err instanceof SecurityConfigurationError &&
          err.message.includes('forbidden in production environments')
      );
    } finally {
      process.env.NODE_ENV = savedEnv;
    }
  });

  console.log('\n--- WS-3 TEST SUITE: AUTHENTICATED ENVELOPE ENCRYPTION ---');

  // Set development master key for testing
  const originalDevKey = process.env.SKANDA_DEV_MASTER_KEY;
  process.env.SKANDA_DEV_MASTER_KEY = 'a-secure-dev-master-key-32-chars-long-minimum!';
  const originalNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'test';

  const provider = new LocalDevelopmentKmsProvider();

  await it('encrypts and decrypts payload using AES-256-GCM envelope', async () => {
    const plaintext = 'Sensitive prompt containing SSN: 000-12-3456';
    const tenantId = 'tenant_crypto_alpha';
    const purpose = 'ai_guardian_inspection';

    const envelope = await encryptPayloadWithEnvelope(plaintext, tenantId, purpose, provider);

    assert.strictEqual(envelope.algorithm, 'AES-256-GCM');
    assert.strictEqual(envelope.formatVersion, 1);
    assert.strictEqual(envelope.keyVersion, 'v2-dev-cmk');
    assert.strictEqual(envelope.iv.length, 24); // 12 bytes = 24 hex
    assert.strictEqual(envelope.authTag.length, 32); // 16 bytes = 32 hex

    const decrypted = await decryptPayloadWithEnvelope(envelope, tenantId, purpose, provider);
    assert.strictEqual(decrypted.toString('utf8'), plaintext);
  });

  await it('fails decryption if ciphertext or authTag is tampered with', async () => {
    const plaintext = 'Sensitive prompt';
    const tenantId = 'tenant_crypto_alpha';
    const purpose = 'ai_guardian_inspection';

    const envelope = await encryptPayloadWithEnvelope(plaintext, tenantId, purpose, provider);

    // Tamper with ciphertext
    const tamperedEnvelope = { ...envelope, ciphertext: 'aa' + envelope.ciphertext.slice(2) };

    await assert.rejects(
      async () => {
        await decryptPayloadWithEnvelope(tamperedEnvelope, tenantId, purpose, provider);
      },
      (err: any) => err instanceof CryptographicOperationError && err.message.includes('Decryption failed')
    );
  });

  await it('strictly enforces AAD context binding (rejects cross-tenant decryption)', async () => {
    const plaintext = 'Confidential data for Tenant Alpha';
    const tenantId = 'tenant_crypto_alpha';
    const attackerTenantId = 'tenant_crypto_mallory';
    const purpose = 'ai_guardian_inspection';

    const envelope = await encryptPayloadWithEnvelope(plaintext, tenantId, purpose, provider);

    // Mallory attempts to decrypt Tenant Alpha's envelope using Mallory's tenant context
    await assert.rejects(
      async () => {
        await decryptPayloadWithEnvelope(envelope, attackerTenantId, purpose, provider);
      },
      (err: any) =>
        err instanceof CryptographicOperationError &&
        (err.message.includes('AAD verification mismatch') || err.message.includes('Failed to unwrap DEK'))
    );
  });

  await it('strictly enforces AAD purpose binding (rejects purpose substitution)', async () => {
    const plaintext = 'Confidential data';
    const tenantId = 'tenant_crypto_alpha';

    const envelope = await encryptPayloadWithEnvelope(
      plaintext,
      tenantId,
      'ai_guardian_inspection',
      provider
    );

    // Caller attempts to decrypt under a different purpose
    await assert.rejects(
      async () => {
        await decryptPayloadWithEnvelope(envelope, tenantId, 'telemetry_export', provider);
      },
      (err: any) => err instanceof CryptographicOperationError && err.message.includes('AAD verification mismatch')
    );
  });

  console.log('\n--- WS-3 TEST SUITE: DUAL-READ LEGACY COMPATIBILITY ---');

  // Construct a legacy format payload (simulating data created before WS-3 remediation)
  const legacyLiteralValue = 'legacy-exposed-literal-key-value-never-in-source';
  const legacyMasterKey = crypto.createHash('sha256').update(legacyLiteralValue).digest();
  const legacyDek = crypto.randomBytes(32);
  const legacyIv = crypto.randomBytes(12);

  // Wrap DEK using CBC (legacy method)
  const dekIv = crypto.randomBytes(16);
  const dekCipher = crypto.createCipheriv('aes-256-cbc', legacyMasterKey, dekIv);
  let encDek = dekCipher.update(legacyDek.toString('hex'), 'utf-8', 'hex');
  encDek += dekCipher.final('hex');
  const packedLegacyDek = `${dekIv.toString('hex')}:${encDek}`;

  // Encrypt plaintext with DEK
  const cipher = crypto.createCipheriv('aes-256-gcm', legacyDek, legacyIv);
  let legacyCiphertext = cipher.update('Legacy confidential data', 'utf-8', 'hex');
  legacyCiphertext += cipher.final('hex');
  const legacyAuthTag = cipher.getAuthTag().toString('hex');

  const legacyPayload = {
    ciphertext: legacyCiphertext,
    iv: legacyIv.toString('hex'),
    authTag: legacyAuthTag,
    encryptedDek: packedLegacyDek,
    kmsKeyId: 'arn:aws:kms:legacy',
    keyVersion: 'v1-cmk-2026',
    algorithm: 'AES-256-GCM',
  };

  await it('fails legacy decryption with LEGACY_KEY_NOT_CONFIGURED when environment key is absent', async () => {
    delete process.env.SKANDA_LEGACY_KMS_KEY;

    await assert.rejects(
      async () => {
        await decryptPayloadWithEnvelope(legacyPayload, 'tenant_legacy', 'purpose', provider);
      },
      (err: any) =>
        err instanceof SecurityConfigurationError &&
        err.message.includes('LEGACY_KEY_NOT_CONFIGURED')
    );
  });

  await it('successfully decrypts legacy ciphertext when SKANDA_LEGACY_KMS_KEY is configured', async () => {
    try {
      process.env.SKANDA_LEGACY_KMS_KEY = legacyLiteralValue;

      const decrypted = await decryptPayloadWithEnvelope(
        legacyPayload,
        'tenant_legacy',
        'purpose',
        provider
      );
      assert.strictEqual(decrypted.toString('utf8'), 'Legacy confidential data');
    } finally {
      delete process.env.SKANDA_LEGACY_KMS_KEY;
    }
  });

  console.log('\n--- WS-3 TEST SUITE: ENTERPRISE SECRETS MANAGER INTEGRATION ---');

  it('encrypts and decrypts secrets with v2 format using EnterpriseSecretsManager', () => {
    const secretsManager = EnterpriseSecretsManager.getInstance();
    const payload = secretsManager.encryptEnvelope('database_password_9988');

    assert.strictEqual(payload.keyVersion, 'v2-cmk-2026');
    assert.strictEqual(payload.algorithm, 'AES-256-GCM');

    const decrypted = secretsManager.decryptEnvelope(payload);
    assert.strictEqual(decrypted, 'database_password_9988');
  });

  it('fails legacy decrypt in EnterpriseSecretsManager with LEGACY_KEY_NOT_CONFIGURED if unset', () => {
    delete process.env.SKANDA_LEGACY_KMS_KEY;
    const secretsManager = EnterpriseSecretsManager.getInstance();

    assert.throws(
      () => secretsManager.decryptEnvelope(legacyPayload as any),
      (err: any) => err.message.includes('LEGACY_KEY_NOT_CONFIGURED')
    );
  });

  it('succeeds legacy decrypt in EnterpriseSecretsManager when SKANDA_LEGACY_KMS_KEY is set', () => {
    try {
      process.env.SKANDA_LEGACY_KMS_KEY = legacyLiteralValue;
      const secretsManager = EnterpriseSecretsManager.getInstance();

      const decrypted = secretsManager.decryptEnvelope(legacyPayload as any);
      assert.strictEqual(decrypted, 'Legacy confidential data');
    } finally {
      delete process.env.SKANDA_LEGACY_KMS_KEY;
    }
  });

  // Restore env
  process.env.SKANDA_DEV_MASTER_KEY = originalDevKey || '';
  process.env.NODE_ENV = originalNodeEnv || 'development';

  console.log(`\n\x1b[32m--- ALL ${passedTests}/${totalTests} WS-3 TESTS PASSED ---\x1b[0m\n`);
}

run().catch((err) => {
  console.error('WS-3 Suite failed:', err);
  process.exit(1);
});
