// ============================================================================
// SKANDA ENTERPRISE GRC: POLICY ACKNOWLEDGEMENT SECURITY & SIGNATURE ENGINE
// Path: server/services/PolicyAcknowledgementSecurityService.ts
// Governing Directive: AGX-MASTER-EXEC-001 (Section 8)
//
// Manages HMAC-SHA256 digital signature generation, verification, and audit provenance
// for employee policy acknowledgements. Eliminates hardcoded secrets and enforces
// RFC 5869 HKDF-SHA-256 per-tenant key derivation with constant-time verification.
// ============================================================================

import crypto from 'crypto';

export type AckVerificationClassification =
  | 'VERIFIED_CURRENT_KEY'
  | 'VERIFIED_LEGACY_KEY'
  | 'UNVERIFIED_LEGACY_KEY_NOT_CONFIGURED'
  | 'FAILED';

export interface GenerateAckSignatureParams {
  tenantId: string;
  campaignId: string;
  documentId: string;
  documentVersion: string;
  documentDigest: string;
  userEmail: string;
  userRole: string;
  timestamp: string;
  keyVersion?: string;
  purpose?: string;
}

export interface VerifyAckSignatureParams {
  tenantId: string;
  campaignId: string;
  documentId: string;
  documentVersion: string;
  documentDigest: string;
  userEmail: string;
  userRole: string;
  timestamp: string;
  signature: string;
  keyVersion?: string;
  purpose?: string;
}

export interface VerifyAckSignatureResult {
  isValid: boolean;
  classification: AckVerificationClassification;
  computedSignature: string;
  expectedSignature: string;
  mismatchReason?: string;
}

export class PolicyAcknowledgementSecurityError extends Error {
  constructor(message: string, public readonly code: string) {
    super(`[POLICY_ACK_SECURITY_ERROR] ${code}: ${message}`);
    this.name = 'PolicyAcknowledgementSecurityError';
  }
}

export class PolicyAcknowledgementSecurityService {
  private static instance: PolicyAcknowledgementSecurityService;
  private currentKeyVersion = 'v1';
  private masterSecretKeyRing: Map<string, string> = new Map();
  private legacyKeyRing: Map<string, string> = new Map();
  private readonly fixedHkdfSalt = Buffer.from('skanda-policy-ack-hkdf-salt-v1', 'utf8');

  private constructor() {
    this.initializeKeyRing();
  }

  public static getInstance(): PolicyAcknowledgementSecurityService {
    if (!PolicyAcknowledgementSecurityService.instance) {
      PolicyAcknowledgementSecurityService.instance = new PolicyAcknowledgementSecurityService();
    }
    return PolicyAcknowledgementSecurityService.instance;
  }

  /**
   * Initializes master keyring from environment variables.
   * Fail-Closed (Section 8.2.5): Never falls back to hardcoded string literals.
   */
  private initializeKeyRing(): void {
    const primarySecret =
      process.env.SKANDA_POLICY_ACK_HMAC_SECRET || process.env.POLICY_ACK_HMAC_SECRET;

    if (primarySecret && this.validateSecretStrength(primarySecret)) {
      this.masterSecretKeyRing.set(this.currentKeyVersion, primarySecret);
    }

    // Load configured legacy verification keys if provided via environment
    const legacyKeysConfig = process.env.LEGACY_POLICY_ACK_HMAC_KEYS;
    if (legacyKeysConfig) {
      try {
        const parsed = JSON.parse(legacyKeysConfig);
        if (typeof parsed === 'object' && parsed !== null) {
          for (const [ver, key] of Object.entries(parsed)) {
            if (typeof key === 'string') {
              this.legacyKeyRing.set(ver, key);
            }
          }
        }
      } catch {
        // Failed parsing legacy key config
      }
    }
  }

  /**
   * Checks whether the security service has a valid, active master secret.
   */
  public isConfigured(): boolean {
    const secret = this.masterSecretKeyRing.get(this.currentKeyVersion);
    return !!secret && this.validateSecretStrength(secret);
  }

  /**
   * Validates secret entropy and length requirements (min 32 characters).
   */
  public validateSecretStrength(secret: string): boolean {
    if (!secret || typeof secret !== 'string') return false;
    if (secret.trim().length < 32) return false;
    // Reject common placeholder patterns
    if (/^(placeholder|changeme|secret|password|default)/i.test(secret)) return false;
    return true;
  }

  /**
   * Rotates master signing key with a new version identifier.
   */
  public rotateMasterKey(newMasterSecret: string, newKeyVersion: string): void {
    if (!this.validateSecretStrength(newMasterSecret)) {
      throw new PolicyAcknowledgementSecurityError(
        'Cannot rotate key: new master secret does not meet 32-character strength requirement',
        'INSUFFICIENT_SECRET_STRENGTH'
      );
    }
    this.masterSecretKeyRing.set(newKeyVersion, newMasterSecret);
    this.currentKeyVersion = newKeyVersion;
  }

  /**
   * Sets custom key for testing environments.
   */
  public setKeySecret(secret: string, keyVersion: string = 'v1'): void {
    if (!this.validateSecretStrength(secret)) {
      throw new PolicyAcknowledgementSecurityError(
        'Test secret does not meet strength requirement',
        'INSUFFICIENT_SECRET_STRENGTH'
      );
    }
    this.masterSecretKeyRing.set(keyVersion, secret);
    this.currentKeyVersion = keyVersion;
  }

  public getCurrentKeyVersion(): string {
    return this.currentKeyVersion;
  }

  /**
   * Derives a tenant-isolated cryptographic key using HKDF-SHA-256 (RFC 5869).
   *
   * Provides domain separation between tenants and purposes:
   * Info: [len(domain):domain][len(purpose):purpose][len(tenantId):tenantId][len(keyVer):keyVer]
   */
  public deriveTenantKey(
    tenantId: string,
    keyVersion: string = this.currentKeyVersion,
    purpose: string = 'PURPOSE:POLICY_ACKNOWLEDGEMENT'
  ): string {
    const masterSecret = this.masterSecretKeyRing.get(keyVersion);
    if (!masterSecret) {
      throw new PolicyAcknowledgementSecurityError(
        `Master secret for key version "${keyVersion}" is not configured. Service unavailable.`,
        'KEY_VERSION_NOT_CONFIGURED'
      );
    }

    const normTenant = (tenantId || '').trim();
    if (!normTenant) {
      throw new PolicyAcknowledgementSecurityError(
        'Cannot derive tenant key: tenantId is empty',
        'INVALID_TENANT_ID'
      );
    }

    // Construct length-prefixed info buffer to guarantee purpose and tenant separation
    const domain = 'SKANDA-POLICY-ACK';
    const infoPayload = [domain, purpose, normTenant, keyVersion]
      .map(segment => {
        const buf = Buffer.from(segment, 'utf8');
        const lenBuf = Buffer.alloc(4);
        lenBuf.writeUInt32BE(buf.length, 0);
        return Buffer.concat([lenBuf, buf]);
      });
    const info = Buffer.concat(infoPayload);

    // RFC 5869 HKDF-SHA-256 derivation (32 bytes)
    const derivedBuffer = crypto.hkdfSync(
      'sha256',
      Buffer.from(masterSecret, 'utf8'),
      this.fixedHkdfSalt,
      info,
      32
    );

    return Buffer.from(derivedBuffer).toString('hex');
  }

  /**
   * Constructs length-prefixed canonical preimage string to defeat delimiter injection.
   */
  public buildCanonicalAckPreimage(params: GenerateAckSignatureParams): string {
    const formatSegment = (label: string, val: string): string => {
      const v = (val || '').trim();
      return `${label.length}:${label}:${v.length}:${v};`;
    };

    const normTenant = params.tenantId;
    const normCamp = params.campaignId;
    const normDoc = params.documentId;
    const normVer = params.documentVersion;
    const normDigest = (params.documentDigest || '').toLowerCase();
    const normEmail = (params.userEmail || '').toLowerCase();
    const normRole = (params.userRole || '').toUpperCase();
    const normTime = new Date(params.timestamp).toISOString();
    const keyVer = params.keyVersion || this.currentKeyVersion;
    const purpose = params.purpose || 'PURPOSE:POLICY_ACKNOWLEDGEMENT';

    return (
      'SKANDA-ACK-V2;' +
      formatSegment('purpose', purpose) +
      formatSegment('tenant', normTenant) +
      formatSegment('camp', normCamp) +
      formatSegment('doc', normDoc) +
      formatSegment('ver', normVer) +
      formatSegment('digest', normDigest) +
      formatSegment('user', normEmail) +
      formatSegment('role', normRole) +
      formatSegment('ts', normTime) +
      formatSegment('keyVer', keyVer)
    );
  }

  /**
   * Legacy V1 preimage generator for backward compatibility verification only.
   */
  private buildLegacyV1Preimage(params: GenerateAckSignatureParams): string {
    const normTenant = (params.tenantId || '').trim();
    const normCamp = (params.campaignId || '').trim();
    const normDoc = (params.documentId || '').trim();
    const normVer = (params.documentVersion || '').trim();
    const normDigest = (params.documentDigest || '').trim().toLowerCase();
    const normEmail = (params.userEmail || '').trim().toLowerCase();
    const normRole = (params.userRole || '').trim().toUpperCase();
    const normTime = new Date(params.timestamp).toISOString();
    const keyVer = (params.keyVersion || this.currentKeyVersion).toUpperCase();

    return `SKANDA-ACK-${keyVer}|tenant:${normTenant}|camp:${normCamp}|doc:${normDoc}|ver:${normVer}|digest:${normDigest}|user:${normEmail}|role:${normRole}|ts:${normTime}`;
  }

  /**
   * Computes HMAC-SHA256 signature using HKDF per-tenant derived key.
   */
  public generateAcknowledgementSignature(params: GenerateAckSignatureParams): string {
    if (!this.isConfigured()) {
      throw new PolicyAcknowledgementSecurityError(
        'Policy acknowledgement signing service is currently unavailable. Master secret not configured.',
        'SECURITY_SERVICE_UNAVAILABLE'
      );
    }

    const keyVer = params.keyVersion || this.currentKeyVersion;
    const purpose = params.purpose || 'PURPOSE:POLICY_ACKNOWLEDGEMENT';
    const tenantKeyHex = this.deriveTenantKey(params.tenantId, keyVer, purpose);
    const preimage = this.buildCanonicalAckPreimage(params);

    return crypto
      .createHmac('sha256', Buffer.from(tenantKeyHex, 'hex'))
      .update(preimage, 'utf8')
      .digest('hex');
  }

  /**
   * Constant-time string equality check using crypto.timingSafeEqual.
   */
  public constantTimeEqual(a: string, b: string): boolean {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  /**
   * Independently verifies the authenticity, tenant-isolation, and integrity of an acknowledgement.
   */
  public verifyAcknowledgementSignature(params: VerifyAckSignatureParams): VerifyAckSignatureResult {
    const keyVer = params.keyVersion || this.currentKeyVersion;

    // 1. Attempt verification with current HKDF-derived tenant key
    if (this.isConfigured()) {
      try {
        const computedSignature = this.generateAcknowledgementSignature({
          tenantId: params.tenantId,
          campaignId: params.campaignId,
          documentId: params.documentId,
          documentVersion: params.documentVersion,
          documentDigest: params.documentDigest,
          userEmail: params.userEmail,
          userRole: params.userRole,
          timestamp: params.timestamp,
          keyVersion: keyVer,
          purpose: params.purpose
        });

        if (this.constantTimeEqual(params.signature, computedSignature)) {
          return {
            isValid: true,
            classification: 'VERIFIED_CURRENT_KEY',
            computedSignature,
            expectedSignature: params.signature
          };
        }
      } catch {
        // Continue to legacy check if current key derivation fails
      }
    }

    // 2. Compatibility check: Check legacy V1 verification keys if configured
    const legacyKey = this.legacyKeyRing.get(keyVer);
    if (legacyKey) {
      const legacyPreimage = this.buildLegacyV1Preimage(params);
      const computedLegacy = crypto
        .createHmac('sha256', legacyKey)
        .update(legacyPreimage, 'utf8')
        .digest('hex');

      if (this.constantTimeEqual(params.signature, computedLegacy)) {
        return {
          isValid: true,
          classification: 'VERIFIED_LEGACY_KEY',
          computedSignature: computedLegacy,
          expectedSignature: params.signature
        };
      }
    }

    // 3. Fallback check for unconfigured legacy records
    if (!legacyKey && params.keyVersion === 'v1-legacy') {
      return {
        isValid: false,
        classification: 'UNVERIFIED_LEGACY_KEY_NOT_CONFIGURED',
        computedSignature: '',
        expectedSignature: params.signature,
        mismatchReason: 'Legacy verification key is not configured in LEGACY_POLICY_ACK_HMAC_KEYS environment.'
      };
    }

    return {
      isValid: false,
      classification: 'FAILED',
      computedSignature: '',
      expectedSignature: params.signature,
      mismatchReason: 'Cryptographic HMAC signature verification failed. Preimage or key mismatch.'
    };
  }
}

export const policyAcknowledgementSecurityService = PolicyAcknowledgementSecurityService.getInstance();
