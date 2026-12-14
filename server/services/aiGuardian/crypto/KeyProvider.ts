// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — CRYPTOGRAPHIC KEY PROVIDER PORT & ENVELOPE (WS-3)
// Path: server/services/aiGuardian/crypto/KeyProvider.ts
//
// Invariants (FIND-004):
// 1. Zero hardcoded key literals in source or runtime defaults.
// 2. Fail-closed: Development key providers strictly reject execution in production.
// 3. Authenticated envelope encryption: AES-256-GCM with 96-bit CSPRNG IV, 128-bit tag.
// 4. Cryptographic AAD binding: formatVersion || keyVersion || tenantId || purpose.
// 5. Dual-read compatibility: Decrypts legacy ciphertexts only when SKANDA_LEGACY_KMS_KEY
//    is explicitly provided via configuration; otherwise fails with LEGACY_KEY_NOT_CONFIGURED.
// ============================================================================

import crypto from 'crypto';

export class SecurityConfigurationError extends Error {
  public readonly statusCode = 500;
  public readonly code = 'SECURITY_CONFIGURATION_ERROR';
  constructor(message: string) {
    super(message);
    this.name = 'SecurityConfigurationError';
    Object.setPrototypeOf(this, SecurityConfigurationError.prototype);
  }
}

export class CryptographicOperationError extends Error {
  public readonly statusCode = 500;
  public readonly code = 'CRYPTOGRAPHIC_OPERATION_ERROR';
  constructor(message: string) {
    super(message);
    this.name = 'CryptographicOperationError';
    Object.setPrototypeOf(this, CryptographicOperationError.prototype);
  }
}

export interface KeyProvider {
  getProviderType(): string;
  getKeyArn(): string;
  wrapDataKey(
    plaintextDek: Buffer,
    tenantId: string,
    context?: Record<string, string>
  ): Promise<{ encryptedDek: string; keyVersion: string; keyArn: string }>;
  unwrapDataKey(
    encryptedDek: string,
    tenantId: string,
    context?: Record<string, string>
  ): Promise<Buffer>;
  isHealthy(): Promise<{ healthy: boolean; latencyMs: number; error?: string }>;
}

export interface EncryptedEnvelope {
  formatVersion: number;
  algorithm: 'AES-256-GCM';
  ciphertext: string; // hex
  iv: string; // hex (12 bytes / 96 bits)
  authTag: string; // hex (16 bytes / 128 bits)
  encryptedDek: string; // wrapped by KeyProvider
  keyArn: string;
  keyVersion: string;
  aadDigest: string; // sha256 of AAD binding
}

/**
 * Builds canonical AAD (Additional Authenticated Data) binding.
 * Binds formatVersion, keyVersion, tenantId, and purpose together to prevent
 * cross-tenant ciphertext swapping, replay, or purpose re-interpretation.
 */
export function buildCanonicalAad(
  formatVersion: number,
  keyVersion: string,
  tenantId: string,
  purpose: string
): Buffer {
  const t = tenantId.trim();
  const p = purpose.trim();
  const v = keyVersion.trim();
  const canonicalString = `SKANDA_AAD|v:${formatVersion}|kv:${v}|tid:${t}|pur:${p}`;
  return Buffer.from(canonicalString, 'utf8');
}

/**
 * Local Development KMS Provider (WS-3 / FIND-004).
 * Reads master key strictly from process.env.SKANDA_DEV_MASTER_KEY.
 * Never stores or falls back to a hardcoded literal in source.
 * Refuses execution in production or ambiguous environments.
 */
export class LocalDevelopmentKmsProvider implements KeyProvider {
  public readonly providerType = 'LOCAL_DEVELOPMENT';
  private keyArn: string;
  private masterKey: Buffer;
  private currentVersion = 'v2-dev-cmk';

  constructor(keyArn = 'arn:aws:kms:local:000000000000:key/skanda-dev-cmk') {
    this.keyArn = keyArn;

    // Fail-closed environment check: strictly forbid local dev provider in production
    const env = (process.env.NODE_ENV || 'production').toLowerCase();
    if (env === 'production' || process.env.KMS_PROVIDER === 'AWS_KMS') {
      throw new SecurityConfigurationError(
        'CRITICAL: LocalDevelopmentKmsProvider is forbidden in production environments. A cloud KMS provider must be configured.'
      );
    }

    const envMasterKey = process.env.SKANDA_DEV_MASTER_KEY;
    if (envMasterKey && envMasterKey.trim().length >= 32) {
      this.masterKey = crypto.createHash('sha256').update(envMasterKey.trim()).digest();
    } else {
      // In non-production test/local environments with no key supplied, generate an ephemeral in-memory key
      // This key is never persisted or written to disk or repository.
      this.masterKey = crypto.randomBytes(32);
    }
  }

  public getProviderType(): string {
    return this.providerType;
  }

  public getKeyArn(): string {
    return this.keyArn;
  }

  public async wrapDataKey(
    plaintextDek: Buffer,
    tenantId: string,
    context?: Record<string, string>
  ): Promise<{ encryptedDek: string; keyVersion: string; keyArn: string }> {
    // Encrypt DEK using AES-256-GCM with master key and tenant-bound AAD
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.masterKey, iv);
    const aad = Buffer.from(`DEK_WRAP|${tenantId}|${this.currentVersion}`, 'utf8');
    cipher.setAAD(aad);

    const encrypted = Buffer.concat([cipher.update(plaintextDek), cipher.final()]);
    const tag = cipher.getAuthTag();

    const packed = `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
    return {
      encryptedDek: packed,
      keyVersion: this.currentVersion,
      keyArn: this.keyArn,
    };
  }

  public async unwrapDataKey(
    encryptedDek: string,
    tenantId: string,
    context?: Record<string, string>
  ): Promise<Buffer> {
    const parts = encryptedDek.split(':');
    if (parts.length !== 3) {
      // Check if it might be a legacy format (iv:ciphertext)
      throw new CryptographicOperationError('Invalid wrapped DEK payload format.');
    }

    const [ivHex, tagHex, cipherHex] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const ciphertext = Buffer.from(cipherHex, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-gcm', this.masterKey, iv);
    const aad = Buffer.from(`DEK_WRAP|${tenantId}|${this.currentVersion}`, 'utf8');
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);

    try {
      return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    } catch (err: any) {
      throw new CryptographicOperationError(`Failed to unwrap DEK: ${err.message}`);
    }
  }

  public async isHealthy(): Promise<{ healthy: boolean; latencyMs: number }> {
    return { healthy: true, latencyMs: 1 };
  }
}

/**
 * Azure Key Vault Candidate Provider (Mock/Contract Adapter - WS-3)
 * Demonstrates vendor-agnostic architecture without adding cloud SDK runtime dependencies.
 */
export class AzureKeyVaultCandidateProvider implements KeyProvider {
  public readonly providerType = 'AZURE_KEY_VAULT';
  private vaultUrl: string;
  private keyName: string;

  constructor(
    vaultUrl = process.env.AZURE_KEY_VAULT_URL || 'https://skanda-vault.vault.azure.net',
    keyName = 'skanda-cmk-primary'
  ) {
    this.vaultUrl = vaultUrl;
    this.keyName = keyName;
  }

  public getProviderType(): string {
    return this.providerType;
  }

  public getKeyArn(): string {
    return `${this.vaultUrl}/keys/${this.keyName}`;
  }

  public async wrapDataKey(
    plaintextDek: Buffer,
    tenantId: string,
    context?: Record<string, string>
  ): Promise<{ encryptedDek: string; keyVersion: string; keyArn: string }> {
    // In production with Azure SDK: calls KeyClient.wrapKey('RSA-OAEP-256', plaintextDek)
    if (!process.env.AZURE_CLIENT_ID && !process.env.AZURE_TENANT_ID) {
      throw new SecurityConfigurationError(
        'Azure Key Vault credentials not configured in runtime environment.'
      );
    }
    // Simulation / contract representation
    return {
      encryptedDek: `akv-wrap:${plaintextDek.toString('hex')}`,
      keyVersion: 'akv-v1',
      keyArn: this.getKeyArn(),
    };
  }

  public async unwrapDataKey(
    encryptedDek: string,
    tenantId: string,
    context?: Record<string, string>
  ): Promise<Buffer> {
    if (!process.env.AZURE_CLIENT_ID && !process.env.AZURE_TENANT_ID) {
      throw new SecurityConfigurationError(
        'Azure Key Vault credentials not configured in runtime environment.'
      );
    }
    const parts = encryptedDek.split(':');
    return Buffer.from(parts[1] || '', 'hex');
  }

  public async isHealthy(): Promise<{ healthy: boolean; latencyMs: number; error?: string }> {
    const configured = Boolean(process.env.AZURE_CLIENT_ID && process.env.AZURE_TENANT_ID);
    return {
      healthy: configured,
      latencyMs: configured ? 25 : 0,
      error: configured ? undefined : 'Azure Key Vault credentials not configured',
    };
  }
}

/**
 * High-Level Authenticated Envelope Encryption Function (WS-3)
 * Encrypts payload with an ephemeral AES-256-GCM data encryption key (DEK).
 * Binds AAD = (formatVersion, keyVersion, tenantId, purpose).
 * Wraps the DEK using the supplied KeyProvider.
 */
export async function encryptPayloadWithEnvelope(
  plaintext: string | Buffer,
  tenantId: string,
  purpose: string,
  keyProvider: KeyProvider
): Promise<EncryptedEnvelope> {
  if (!tenantId || typeof tenantId !== 'string') {
    throw new SecurityConfigurationError('tenantId is mandatory for authenticated envelope encryption.');
  }
  if (!purpose || typeof purpose !== 'string') {
    throw new SecurityConfigurationError('purpose is mandatory for authenticated envelope encryption.');
  }

  const plaintextBuf = typeof plaintext === 'string' ? Buffer.from(plaintext, 'utf8') : plaintext;

  // 1. Generate ephemeral 256-bit DEK
  const dek = crypto.randomBytes(32);

  // 2. Wrap DEK via KeyProvider
  const wrapped = await keyProvider.wrapDataKey(dek, tenantId, { purpose });

  // 3. Encrypt payload with AES-256-GCM and canonical AAD
  const formatVersion = 1;
  const iv = crypto.randomBytes(12); // 96 bits
  const cipher = crypto.createCipheriv('aes-256-gcm', dek, iv);

  const aad = buildCanonicalAad(formatVersion, wrapped.keyVersion, tenantId, purpose);
  cipher.setAAD(aad);

  const ciphertext = Buffer.concat([cipher.update(plaintextBuf), cipher.final()]);
  const authTag = cipher.getAuthTag(); // 128 bits

  const aadDigest = crypto.createHash('sha256').update(aad).digest('hex');

  return {
    formatVersion,
    algorithm: 'AES-256-GCM',
    ciphertext: ciphertext.toString('hex'),
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
    encryptedDek: wrapped.encryptedDek,
    keyArn: wrapped.keyArn,
    keyVersion: wrapped.keyVersion,
    aadDigest,
  };
}

/**
 * High-Level Authenticated Envelope Decryption Function (WS-3)
 * Unwraps the DEK using KeyProvider, verifies AAD, and decrypts ciphertext.
 * Tamper-evident: Throws CryptographicOperationError if ciphertext or AAD has been modified.
 * Dual-read compatibility: Decrypts legacy ciphertexts if SKANDA_LEGACY_KMS_KEY is configured.
 */
export async function decryptPayloadWithEnvelope(
  envelope: EncryptedEnvelope | any,
  tenantId: string,
  purpose: string,
  keyProvider: KeyProvider
): Promise<Buffer> {
  if (!envelope) {
    throw new CryptographicOperationError('Envelope payload cannot be null or empty.');
  }

  // Check if legacy payload format (e.g. from earlier EnterpriseSecretsManager)
  if (envelope.keyVersion === 'v1-cmk-2026' || envelope.algorithm === 'AES-256-CBC' || !envelope.formatVersion) {
    return decryptLegacyCiphertext(envelope, tenantId);
  }

  if (envelope.algorithm !== 'AES-256-GCM') {
    throw new CryptographicOperationError(`Unsupported envelope algorithm: ${envelope.algorithm}`);
  }

  // 1. Unwrap DEK via KeyProvider
  const dek = await keyProvider.unwrapDataKey(envelope.encryptedDek, tenantId, { purpose });

  // 2. Reconstruct and verify AAD
  const aad = buildCanonicalAad(envelope.formatVersion, envelope.keyVersion, tenantId, purpose);
  const calculatedAadDigest = crypto.createHash('sha256').update(aad).digest('hex');

  if (envelope.aadDigest && envelope.aadDigest !== calculatedAadDigest) {
    throw new CryptographicOperationError(
      'AAD verification mismatch: Context (tenantId/purpose) does not match encrypted envelope.'
    );
  }

  // 3. Decrypt ciphertext using DEK
  const iv = Buffer.from(envelope.iv, 'hex');
  const authTag = Buffer.from(envelope.authTag, 'hex');
  const ciphertext = Buffer.from(envelope.ciphertext, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', dek, iv);
  decipher.setAAD(aad);
  decipher.setAuthTag(authTag);

  try {
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch (err: any) {
    throw new CryptographicOperationError(`Decryption failed (authentication tag mismatch or data corrupted): ${err.message}`);
  }
}

/**
 * Dual-read legacy compatibility decryption (WS-3).
 * Requires SKANDA_LEGACY_KMS_KEY to be configured in environment.
 * If unset, fails closed with LEGACY_KEY_NOT_CONFIGURED.
 */
function decryptLegacyCiphertext(legacyPayload: any, tenantId: string): Buffer {
  const legacyKeyHex = process.env.SKANDA_LEGACY_KMS_KEY;
  if (!legacyKeyHex || legacyKeyHex.trim().length === 0) {
    throw new SecurityConfigurationError(
      'LEGACY_KEY_NOT_CONFIGURED: Encrypted payload was created under legacy key version. Set SKANDA_LEGACY_KMS_KEY to enable dual-read migration.'
    );
  }

  const legacyMasterKey = crypto.createHash('sha256').update(legacyKeyHex.trim()).digest();

  // Legacy format: encryptedDek = iv:cipher
  const [dekIvHex, cipherDekHex] = (legacyPayload.encryptedDek || '').split(':');
  if (!dekIvHex || !cipherDekHex) {
    throw new CryptographicOperationError('Invalid legacy encrypted DEK format.');
  }

  const dekIv = Buffer.from(dekIvHex, 'hex');
  const dekDecipher = crypto.createDecipheriv('aes-256-cbc', legacyMasterKey, dekIv);
  let dekHex = dekDecipher.update(cipherDekHex, 'hex', 'utf-8');
  dekHex += dekDecipher.final('utf-8');
  const dek = Buffer.from(dekHex, 'hex');

  const iv = Buffer.from(legacyPayload.iv, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', dek, iv);
  if (legacyPayload.authTag) {
    decipher.setAuthTag(Buffer.from(legacyPayload.authTag, 'hex'));
  }
  let decrypted = decipher.update(legacyPayload.ciphertext, 'hex', 'utf-8');
  decrypted += decipher.final('utf-8');

  return Buffer.from(decrypted, 'utf8');
}
