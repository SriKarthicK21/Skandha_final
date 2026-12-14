// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — POLICY JWS SIGNING SERVICE
// Path: server/services/aiGuardian/policy/signingService.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-5)
// Implements RFC 7515 JWS ES256 Compact Signing using IEEE P1363 raw signatures.
// ============================================================================

import crypto from 'node:crypto';
import type { AuthorizedKey } from './types.js';

export interface JwsHeader {
  alg: 'ES256';
  kid: string;
  crit?: string[];
  bcf?: string;
  ten?: string;
  typ?: string;
}

export interface GeneratedKeyPair {
  privateKeyPem: string;
  publicKeyPem: string;
  jwk: AuthorizedKey;
}

export class PolicySigningService {
  /**
   * Encodes a string or buffer into Base64URL (RFC 4648).
   */
  public static base64UrlEncode(data: string | Buffer): string {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    return buf.toString('base64url');
  }

  /**
   * Decodes a Base64URL string into a Buffer.
   */
  public static base64UrlDecode(str: string): Buffer {
    return Buffer.from(str, 'base64url');
  }

  /**
   * Generates a new NIST P-256 EC key pair for policy signing.
   */
  public static generateKeyPair(kid: string, notBefore: string, notAfter: string): GeneratedKeyPair {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'prime256v1'
    });

    const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;
    const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }) as string;

    const jwkExport = publicKey.export({ format: 'jwk' });
    const jwk: AuthorizedKey = {
      kid,
      kty: 'EC',
      crv: 'P-256',
      x: jwkExport.x!,
      y: jwkExport.y!,
      not_before: notBefore,
      not_after: notAfter
    };

    return {
      privateKeyPem,
      publicKeyPem,
      jwk
    };
  }

  /**
   * Signs policy payload bytes and produces an RFC 7515 JWS Compact serialization.
   * Signature is formatted in IEEE P1363 (64 bytes raw r || s) for native WebCrypto compatibility.
   */
  public static signPolicyPayload(
    canonicalPayloadBytes: string,
    privateKeyPem: string,
    headerParams: {
      kid: string;
      tenantId: string;
      criticalExtensions?: string[];
    }
  ): { jwsCompact: string; signatureDigest: string } {
    const header: JwsHeader = {
      alg: 'ES256',
      kid: headerParams.kid,
      crit: headerParams.criticalExtensions || ['bcf', 'ten'],
      bcf: 'v1',
      ten: headerParams.tenantId,
      typ: 'JOSE'
    };

    const headerB64 = this.base64UrlEncode(JSON.stringify(header));
    const payloadB64 = this.base64UrlEncode(canonicalPayloadBytes);
    const signingInput = `${headerB64}.${payloadB64}`;

    // Generate IEEE P1363 raw signature (64 bytes: 32 bytes r + 32 bytes s)
    const signer = crypto.createSign('SHA256');
    signer.update(signingInput, 'utf8');
    const signatureRaw = signer.sign({
      key: privateKeyPem,
      dsaEncoding: 'ieee-p1363'
    });

    const signatureB64 = this.base64UrlEncode(signatureRaw);
    const jwsCompact = `${signingInput}.${signatureB64}`;
    const signatureDigest = crypto.createHash('sha256').update(jwsCompact, 'utf8').digest('hex');

    return {
      jwsCompact,
      signatureDigest
    };
  }

  /**
   * Verifies an RFC 7515 JWS ES256 Compact string against a PEM or JWK public key.
   */
  public static verifyJwsCompact(
    jwsCompact: string,
    publicKey: string | crypto.KeyObject | AuthorizedKey
  ): { valid: boolean; header: JwsHeader; payloadString: string; error?: string } {
    const parts = jwsCompact.split('.');
    if (parts.length !== 3) {
      return { valid: false, header: {} as any, payloadString: '', error: 'JWS must have 3 segments' };
    }

    const [headerB64, payloadB64, signatureB64] = parts;

    let header: JwsHeader;
    let payloadString: string;
    try {
      header = JSON.parse(this.base64UrlDecode(headerB64).toString('utf8'));
      payloadString = this.base64UrlDecode(payloadB64).toString('utf8');
    } catch (err: any) {
      return { valid: false, header: {} as any, payloadString: '', error: `JWS parsing failed: ${err.message}` };
    }

    if (header.alg !== 'ES256') {
      return { valid: false, header, payloadString, error: `Unsupported algorithm '${header.alg}', expected 'ES256'` };
    }

    const signatureBuffer = this.base64UrlDecode(signatureB64);
    if (signatureBuffer.length !== 64) {
      return { valid: false, header, payloadString, error: `Invalid signature length: ${signatureBuffer.length}, expected 64` };
    }

    const signingInput = `${headerB64}.${payloadB64}`;

    let keyObject: crypto.KeyObject;
    if (publicKey instanceof crypto.KeyObject) {
      keyObject = publicKey;
    } else if (typeof publicKey === 'string') {
      keyObject = crypto.createPublicKey(publicKey);
    } else {
      keyObject = crypto.createPublicKey({
        key: {
          kty: 'EC',
          crv: 'P-256',
          x: publicKey.x,
          y: publicKey.y
        },
        format: 'jwk'
      });
    }

    const verifier = crypto.createVerify('SHA256');
    verifier.update(signingInput, 'utf8');
    const valid = verifier.verify(
      {
        key: keyObject,
        dsaEncoding: 'ieee-p1363'
      },
      signatureBuffer
    );

    return {
      valid,
      header,
      payloadString,
      ...(valid ? {} : { error: 'Cryptographic signature verification failed' })
    };
  }
}
