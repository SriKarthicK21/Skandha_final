// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION SIGNATURE VERIFIER
// Path: extension/lib/policy/signatureVerifier.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-7)
// Verifies RFC 7515 JWS ES256 Compact signatures using native WebCrypto SubtleCrypto.
// Enforces IEEE P1363 raw signature validation over exact transmitted octets.
// ============================================================================

import type {
  AuthorizedKeyJwk,
  ExtensionPolicyPackage
} from './types.js';

export interface VerificationResult {
  valid: boolean;
  header?: { alg: string; kid: string; crit?: string[]; bcf?: string; ten?: string };
  payload?: ExtensionPolicyPackage;
  errorCode?: string;
  errorMessage?: string;
}

export class ExtensionSignatureVerifier {
  /**
   * Base64URL decodes a string to a Uint8Array.
   */
  public static base64UrlToBytes(str: string): Uint8Array {
    let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Decodes a Base64URL string to a UTF-8 string.
   */
  public static base64UrlToString(str: string): string {
    const bytes = this.base64UrlToBytes(str);
    return new TextDecoder().decode(bytes);
  }

  /**
   * Verifies an RFC 7515 JWS ES256 Compact policy string using WebCrypto.
   */
  public static async verifyPolicyJws(
    jwsCompact: string,
    authorizedKey: AuthorizedKeyJwk,
    activeSequenceNumber: number = 0,
    enrolledTenantId?: string
  ): Promise<VerificationResult> {
    if (!jwsCompact || typeof jwsCompact !== 'string') {
      return { valid: false, errorCode: 'ERR_EMPTY_JWS', errorMessage: 'Policy package string is empty' };
    }

    const segments = jwsCompact.split('.');
    if (segments.length !== 3) {
      return { valid: false, errorCode: 'ERR_JWS_FORMAT', errorMessage: 'JWS must have exactly 3 segments' };
    }

    const [headerB64, payloadB64, signatureB64] = segments;

    // 1. Parse and validate header
    let header: any;
    try {
      header = JSON.parse(this.base64UrlToString(headerB64));
    } catch {
      return { valid: false, errorCode: 'ERR_HEADER_PARSE', errorMessage: 'Failed to parse JWS header JSON' };
    }

    if (header.alg !== 'ES256') {
      return {
        valid: false,
        errorCode: 'ERR_UNSUPPORTED_ALGORITHM',
        errorMessage: `Algorithm '${header.alg}' rejected. Only 'ES256' is permitted.`
      };
    }

    if (!header.kid) {
      return { valid: false, errorCode: 'ERR_MISSING_KID', errorMessage: 'Header missing required key ID (kid)' };
    }

    if (header.kid !== authorizedKey.kid) {
      return {
        valid: false,
        errorCode: 'ERR_KEY_MISMATCH',
        errorMessage: `Header kid '${header.kid}' does not match key '${authorizedKey.kid}'`
      };
    }

    // 2. Decode raw IEEE P1363 signature bytes (64 bytes)
    const signatureBytes = this.base64UrlToBytes(signatureB64);
    if (signatureBytes.length !== 64) {
      return {
        valid: false,
        errorCode: 'ERR_INVALID_SIGNATURE_LENGTH',
        errorMessage: `Signature length ${signatureBytes.length} invalid, expected 64 bytes (IEEE P1363)`
      };
    }

    // 3. Import public key into WebCrypto
    const jwk: JsonWebKey = {
      kty: 'EC',
      crv: 'P-256',
      x: authorizedKey.x,
      y: authorizedKey.y,
      ext: false
    };

    let cryptoKey: CryptoKey;
    try {
      cryptoKey = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['verify']
      );
    } catch (err: any) {
      return {
        valid: false,
        errorCode: 'ERR_KEY_IMPORT_FAILED',
        errorMessage: `Failed to import public key into WebCrypto: ${err.message}`
      };
    }

    // 4. Verify cryptographic signature over exact ASCII octets of `${headerB64}.${payloadB64}`
    const signedOctets = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    let isSigValid = false;
    try {
      isSigValid = await crypto.subtle.verify(
        { name: 'ECDSA', hash: { name: 'SHA-256' } },
        cryptoKey,
        signatureBytes as unknown as BufferSource,
        signedOctets as unknown as BufferSource
      );
    } catch (err: any) {
      return {
        valid: false,
        errorCode: 'ERR_CRYPTO_VERIFY_EXCEPTION',
        errorMessage: `WebCrypto verify error: ${err.message}`
      };
    }

    if (!isSigValid) {
      return {
        valid: false,
        errorCode: 'ERR_SIGNATURE_INVALID',
        errorMessage: 'Cryptographic signature verification failed'
      };
    }

    // 5. Parse and semantically validate payload
    let payload: ExtensionPolicyPackage;
    try {
      payload = JSON.parse(this.base64UrlToString(payloadB64));
    } catch {
      return { valid: false, errorCode: 'ERR_PAYLOAD_PARSE', errorMessage: 'Failed to parse payload JSON' };
    }

    // 6. Tenant binding check
    if (enrolledTenantId && payload.tenant_id !== enrolledTenantId) {
      return {
        valid: false,
        errorCode: 'ERR_TENANT_MISMATCH',
        errorMessage: `Policy tenant '${payload.tenant_id}' does not match device tenant '${enrolledTenantId}'`
      };
    }

    // 7. Anti-Rollback Sequence Monotonicity
    if (payload.sequence_number <= activeSequenceNumber && activeSequenceNumber > 0) {
      return {
        valid: false,
        errorCode: 'ERR_SEQUENCE_ROLLBACK',
        errorMessage: `Policy sequence (${payload.sequence_number}) <= active sequence (${activeSequenceNumber}). Rollback rejected.`
      };
    }

    // 8. Time integrity check
    const now = Date.now();
    const validUntilMs = Date.parse(payload.valid_until);
    if (!isNaN(validUntilMs) && now > validUntilMs + 7 * 86_400_000) {
      return {
        valid: false,
        errorCode: 'ERR_POLICY_EXPIRED',
        errorMessage: 'Policy validity has expired beyond maximum allowable grace window.'
      };
    }

    return {
      valid: true,
      header,
      payload
    };
  }
}
