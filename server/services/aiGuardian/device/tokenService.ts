// ============================================================================
// SKANDA AI GUARDIAN — DEVICE TOKEN SERVICE & DPoP SENDER CONSTRAINT
// Path: server/services/aiGuardian/device/tokenService.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-4:
// 1. RFC 9068 Access Token profile (ES256, at+jwt, cnf.jkt binding)
// 2. RFC 9449 DPoP sender-constraint verification & anti-replay
// 3. Platform KeyProvider port integration with production fail-closed guard
// ============================================================================

import crypto from 'node:crypto';
import type { DeviceAccessTokenClaims, DeviceRegistryRecord } from './types.js';
import { CANONICAL_AUDIENCE } from './cryptoUtils.js';

export const ISSUER_URI = 'https://api.skanda.io';
export const TOKEN_LIFETIME_SECONDS = 900; // 15 minutes
export const DPOP_ACCEPTANCE_WINDOW_SECONDS = 60; // 60 seconds

// In-memory anti-replay cache for DPoP jti nonces (fallback if DB table not passed)
const memoryReplayCache = new Map<string, number>();

// Local KeyProvider state (ES256 keypair for dev/test)
interface ManagedSigningKey {
  kid: string;
  privateKey: crypto.KeyObject;
  publicKeyPem: string;
  publicKeyDer: Buffer;
  status: 'ACTIVE' | 'RETIRED' | 'REVOKED';
  createdAt: number;
}

class LocalKeyProvider {
  private static activeKey: ManagedSigningKey | null = null;
  private static retiredKeys = new Map<string, ManagedSigningKey>();

  public static initialize(): void {
    if (this.activeKey) return;
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'P-256'
    });
    const kid = `skanda-dev-signer-${Date.now().toString(36)}`;
    const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
    const publicKeyDer = publicKey.export({ type: 'spki', format: 'der' });

    this.activeKey = {
      kid,
      privateKey,
      publicKeyPem,
      publicKeyDer,
      status: 'ACTIVE',
      createdAt: Date.now()
    };
  }

  public static getActiveSigningKey(rawEnv?: string): ManagedSigningKey {
    const env = (rawEnv || process.env.NODE_ENV || 'development').toUpperCase();
    if (env === 'PRODUCTION') {
      throw new Error(
        'PRODUCTION_KEY_PROVISIONING_LOCKED: Local development KeyProvider cannot issue tokens in production. Azure Key Vault / AWS KMS required.'
      );
    }
    this.initialize();
    return this.activeKey!;
  }

  public static getVerificationKey(kid: string): ManagedSigningKey | null {
    this.initialize();
    if (this.activeKey && this.activeKey.kid === kid) {
      if (this.activeKey.status === 'REVOKED') return null;
      return this.activeKey;
    }
    const retired = this.retiredKeys.get(kid);
    if (retired && retired.status !== 'REVOKED') return retired;
    return null;
  }

  public static revokeKey(kid: string): void {
    if (this.activeKey && this.activeKey.kid === kid) {
      this.activeKey.status = 'REVOKED';
    }
    const retired = this.retiredKeys.get(kid);
    if (retired) {
      retired.status = 'REVOKED';
    }
  }

  public static rotateKey(): string {
    this.initialize();
    if (this.activeKey) {
      this.activeKey.status = 'RETIRED';
      this.retiredKeys.set(this.activeKey.kid, this.activeKey);
    }
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'P-256'
    });
    const kid = `skanda-dev-signer-${Date.now().toString(36)}`;
    const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
    const publicKeyDer = publicKey.export({ type: 'spki', format: 'der' });

    this.activeKey = {
      kid,
      privateKey,
      publicKeyPem,
      publicKeyDer,
      status: 'ACTIVE',
      createdAt: Date.now()
    };
    return kid;
  }
}

export class DeviceTokenService {
  /**
   * Issues short-lived RFC 9068 access token bound to device public key thumbprint.
   */
  public static issueAccessToken(
    device: DeviceRegistryRecord,
    scopes: string[] = ['ai_guardian.heartbeat'],
    rawEnv?: string
  ): { accessToken: string; expiresIn: number; tokenType: string; jti: string } {
    const key = LocalKeyProvider.getActiveSigningKey(rawEnv);
    const now = Math.floor(Date.now() / 1000);
    const jti = crypto.randomUUID();

    // cnf.jkt: RFC 7638 JWK thumbprint derived from public_key_spki or raw hex fingerprint
    let jkt = device.key_fingerprint.startsWith('aig_dev_')
      ? device.key_fingerprint.substring(8)
      : device.key_fingerprint;
    if (device.public_key_spki) {
      try {
        const pubKey = crypto.createPublicKey({
          key: Buffer.from(device.public_key_spki, 'base64'),
          format: 'der',
          type: 'spki'
        });
        const jwk = pubKey.export({ format: 'jwk' }) as any;
        jkt = computeJwkThumbprint(jwk);
      } catch {}
    }

    const header = {
      typ: 'at+jwt',
      alg: 'ES256',
      kid: key.kid
    };

    const payload: DeviceAccessTokenClaims = {
      iss: ISSUER_URI,
      sub: device.id,
      aud: CANONICAL_AUDIENCE,
      exp: now + TOKEN_LIFETIME_SECONDS,
      nbf: now,
      iat: now,
      jti,
      client_id: 'skanda-browser-extension',
      scope: scopes.join(' '),
      tenant_id: device.tenant_id,
      cnf: {
        jkt
      }
    };

    const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signingInput = `${encodedHeader}.${encodedPayload}`;

    const signer = crypto.createSign('SHA256');
    signer.update(signingInput);
    signer.end();

    const signature = signer.sign(key.privateKey);
    // Convert DER signature to IEEE P1363 (64 bytes raw r|s) for JWT
    const p1363Sig = derToP1363(signature);
    const accessToken = `${signingInput}.${p1363Sig.toString('base64url')}`;

    return {
      accessToken,
      expiresIn: TOKEN_LIFETIME_SECONDS,
      tokenType: 'DPoP',
      jti
    };
  }

  /**
   * Verifies RFC 9068 access token.
   */
  public static verifyAccessToken(tokenString: string): {
    valid: boolean;
    error?: string;
    claims?: DeviceAccessTokenClaims;
  } {
    try {
      const parts = tokenString.split('.');
      if (parts.length !== 3) {
        return { valid: false, error: 'Invalid JWT structure' };
      }

      const [headerB64, payloadB64, sigB64] = parts;
      const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
      const payload: DeviceAccessTokenClaims = JSON.parse(
        Buffer.from(payloadB64, 'base64url').toString('utf8')
      );

      // 1. Header validations
      if (header.typ !== 'at+jwt') {
        return { valid: false, error: `Invalid header typ: expected 'at+jwt', got '${header.typ}'` };
      }
      if (header.alg !== 'ES256') {
        return { valid: false, error: `Invalid header alg: expected 'ES256', got '${header.alg}'` };
      }
      if (header.jwk || header.jku || header.x5u) {
        return { valid: false, error: 'Untrusted embedded key header rejected' };
      }
      if (!header.kid) {
        return { valid: false, error: 'Missing kid header' };
      }

      // 2. Resolve verification key
      const key = LocalKeyProvider.getVerificationKey(header.kid);
      if (!key) {
        return { valid: false, error: `Unknown or revoked key kid: ${header.kid}` };
      }

      // 3. Cryptographic signature check
      const signingInput = `${headerB64}.${payloadB64}`;
      const sigBuf = Buffer.from(sigB64, 'base64url');
      const derSig = sigBuf.length === 64 ? p1363ToDerSignature(sigBuf) : sigBuf;

      const verifier = crypto.createVerify('SHA256');
      verifier.update(signingInput);
      verifier.end();

      const keyObject = crypto.createPublicKey(key.publicKeyPem);
      const isSigValid = verifier.verify(keyObject, derSig);
      if (!isSigValid) {
        return { valid: false, error: 'Invalid token signature' };
      }

      // 4. Claims validation
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp < now - 5) {
        return { valid: false, error: 'Token expired' };
      }
      if (payload.nbf > now + 5) {
        return { valid: false, error: 'Token not yet valid' };
      }
      if (payload.iss !== ISSUER_URI) {
        return { valid: false, error: `Invalid issuer: expected ${ISSUER_URI}, got ${payload.iss}` };
      }
      if (payload.aud !== CANONICAL_AUDIENCE) {
        return { valid: false, error: `Invalid audience: expected ${CANONICAL_AUDIENCE}, got ${payload.aud}` };
      }
      if (!payload.cnf || !payload.cnf.jkt) {
        return { valid: false, error: 'Missing cnf.jkt device confirmation claim' };
      }

      return { valid: true, claims: payload };
    } catch (err: any) {
      return { valid: false, error: `Token verification failed: ${err.message}` };
    }
  }

  /**
   * Verifies RFC 9449 DPoP proof against incoming request and token.
   */
  public static verifyDPoPProof(params: {
    proofString: string;
    expectedMethod: string;
    expectedUrlPath: string;
    accessToken: string;
    expectedJkt: string;
    db?: any;
  }): { valid: boolean; error?: string } {
    try {
      const parts = params.proofString.split('.');
      if (parts.length !== 3) {
        return { valid: false, error: 'Invalid DPoP proof JWT structure' };
      }

      const [headerB64, payloadB64, sigB64] = parts;
      const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
      const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));

      // 1. Header checks
      if (header.typ !== 'dpop+jwt') {
        return { valid: false, error: `Invalid DPoP typ: expected 'dpop+jwt', got '${header.typ}'` };
      }
      if (header.alg !== 'ES256') {
        return { valid: false, error: `Invalid DPoP alg: expected 'ES256', got '${header.alg}'` };
      }
      if (!header.jwk || header.jwk.kty !== 'EC' || header.jwk.crv !== 'P-256') {
        return { valid: false, error: 'DPoP header must carry EC P-256 jwk' };
      }

      // 2. Compute JWK thumbprint & match against expectedJkt
      const jwkThumbprint = computeJwkThumbprint(header.jwk);
      const normalizedExpected = params.expectedJkt.toLowerCase();
      let matches = (jwkThumbprint.toLowerCase() === normalizedExpected);
      if (!matches) {
        // Also check if expectedJkt was the raw SPKI hash
        try {
          const spkiDer = (jwkToPem(header.jwk) as any).export({ type: 'spki', format: 'der' });
          const spkiFingerprint = crypto.createHash('sha256').update(spkiDer).digest('hex');
          if (spkiFingerprint.toLowerCase() === normalizedExpected) {
            matches = true;
          }
        } catch {}
      }
      if (!matches) {
        return {
          valid: false,
          error: `DPoP key thumbprint mismatch: proof jkt '${jwkThumbprint}' != token cnf.jkt '${normalizedExpected}'`
        };
      }

      // 3. Verify DPoP signature using JWK
      const signingInput = `${headerB64}.${payloadB64}`;
      const sigBuf = Buffer.from(sigB64, 'base64url');
      const derSig = sigBuf.length === 64 ? p1363ToDerSignature(sigBuf) : sigBuf;

      const pubKeyPem = jwkToPem(header.jwk);
      const verifier = crypto.createVerify('SHA256');
      verifier.update(signingInput);
      verifier.end();

      if (!verifier.verify(pubKeyPem, derSig)) {
        return { valid: false, error: 'Invalid DPoP proof signature' };
      }

      // 4. HTTP Method & URL binding
      if (payload.htm?.toUpperCase() !== params.expectedMethod.toUpperCase()) {
        return {
          valid: false,
          error: `DPoP method mismatch: proof htm '${payload.htm}' != request method '${params.expectedMethod}'`
        };
      }

      // Normalize URL paths: compare without query or hash
      const cleanProofUrl = (payload.htu || '').split('?')[0].split('#')[0];
      const cleanExpectedUrl = params.expectedUrlPath.split('?')[0].split('#')[0];
      if (cleanProofUrl !== cleanExpectedUrl) {
        return {
          valid: false,
          error: `DPoP URL mismatch: proof htu '${cleanProofUrl}' != request path '${cleanExpectedUrl}'`
        };
      }

      // 5. Access Token hash binding (ath)
      if (payload.ath) {
        const expectedAth = crypto.createHash('sha256').update(params.accessToken).digest('base64url');
        if (payload.ath !== expectedAth) {
          return { valid: false, error: 'DPoP access token hash (ath) mismatch' };
        }
      }

      // 6. Freshness check
      const now = Math.floor(Date.now() / 1000);
      if (Math.abs(now - payload.iat) > DPOP_ACCEPTANCE_WINDOW_SECONDS) {
        return { valid: false, error: 'DPoP proof timestamp outside acceptance window' };
      }

      // 7. Anti-replay check on jti
      if (!payload.jti) {
        return { valid: false, error: 'DPoP proof missing jti' };
      }

      if (params.db) {
        try {
          const existing = params.db.prepare(
            'SELECT jti FROM aig_device_dpop_replays WHERE jti = ?'
          ).get(payload.jti);
          if (existing) {
            return { valid: false, error: 'DPoP proof jti replayed' };
          }
          const expiryIso = new Date(Date.now() + 120000).toISOString();
          params.db.prepare(
            'INSERT INTO aig_device_dpop_replays (jti, device_id, expires_at) VALUES (?, ?, ?)'
          ).run(payload.jti, params.expectedJkt, expiryIso);
        } catch {
          // Fall back to memory cache if DB fails or table absent
          if (memoryReplayCache.has(payload.jti)) {
            return { valid: false, error: 'DPoP proof jti replayed' };
          }
          memoryReplayCache.set(payload.jti, Date.now() + 120000);
        }
      } else {
        if (memoryReplayCache.has(payload.jti)) {
          return { valid: false, error: 'DPoP proof jti replayed' };
        }
        memoryReplayCache.set(payload.jti, Date.now() + 120000);
      }

      return { valid: true };
    } catch (err: any) {
      return { valid: false, error: `DPoP proof verification error: ${err.message}` };
    }
  }

  public static rotateKey(): string {
    return LocalKeyProvider.rotateKey();
  }

  public static revokeKey(kid: string): void {
    LocalKeyProvider.revokeKey(kid);
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────────────

function computeJwkThumbprint(jwk: { crv: string; kty: string; x: string; y: string }): string {
  // Canonical JSON per RFC 7638
  const canonical = JSON.stringify({
    crv: jwk.crv,
    kty: jwk.kty,
    x: jwk.x,
    y: jwk.y
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function jwkToPem(jwk: { x: string; y: string }): crypto.KeyObject {
  const x = Buffer.from(jwk.x, 'base64url');
  const y = Buffer.from(jwk.y, 'base64url');
  // Uncompressed EC point: 0x04 || x || y
  const point = Buffer.concat([Buffer.from([0x04]), x, y]);
  // Build SPKI ASN.1 DER buffer for P-256
  // Header: 30 59 30 13 06 07 2a 86 48 ce 3d 02 01 06 08 2a 86 48 ce 3d 03 01 07 03 42 00
  const spkiHeader = Buffer.from('3059301306072a8648ce3d020106082a8648ce3d030107034200', 'hex');
  const der = Buffer.concat([spkiHeader, point]);
  return crypto.createPublicKey({ key: der, format: 'der', type: 'spki' });
}

function derToP1363(der: Buffer): Buffer {
  // Parses DER SEQUENCE { INTEGER r, INTEGER s } to 64 bytes raw r|s
  let offset = 2; // skip 0x30, len
  if (der[1] & 0x80) offset += (der[1] & 0x7f);

  offset++; // skip 0x02
  const rLen = der[offset++];
  const r = der.subarray(offset, offset + rLen);
  offset += rLen;

  offset++; // skip 0x02
  const sLen = der[offset++];
  const s = der.subarray(offset, offset + sLen);

  const pad32 = (b: Buffer) => {
    let stripped = b;
    while (stripped.length > 32 && stripped[0] === 0) stripped = stripped.subarray(1);
    if (stripped.length === 32) return stripped;
    const res = Buffer.alloc(32);
    stripped.copy(res, 32 - stripped.length);
    return res;
  };

  return Buffer.concat([pad32(r), pad32(s)]);
}

function p1363ToDerSignature(p1363: Buffer): Buffer {
  const r = p1363.subarray(0, 32);
  const s = p1363.subarray(32, 64);
  const encodeInteger = (num: Buffer): Buffer => {
    let start = 0;
    while (start < num.length && num[start] === 0) start++;
    let slice = num.subarray(start);
    if (slice.length === 0) slice = Buffer.from([0]);
    if (slice[0] & 0x80) slice = Buffer.concat([Buffer.from([0]), slice]);
    return Buffer.concat([Buffer.from([0x02, slice.length]), slice]);
  };
  const rDer = encodeInteger(r);
  const sDer = encodeInteger(s);
  return Buffer.concat([Buffer.from([0x30, rDer.length + sDer.length]), rDer, sDer]);
}
