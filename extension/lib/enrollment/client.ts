// ============================================================================
// SKANDA AI GUARDIAN — EXTENSION BACKGROUND ENROLLMENT CLIENT
// Path: extension/lib/enrollment/client.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-7:
// 1. Background-only cryptographic enrollment client
// 2. Non-exportable WebCrypto ECDSA P-256 private key binding
// 3. RFC 9449 DPoP sender-constraint proof generation
// 4. Enrollment state machine (UNENROLLED, ENROLLING, ENROLLED, REVOKED_OR_SUSPENDED, REENROLLMENT_REQUIRED)
// 5. Fixed backend URL (never user-entered)
// ============================================================================

import { getOrCreateDeviceKey } from '../crypto/deviceKey';

export type ExtensionEnrollmentState =
  | 'UNENROLLED'
  | 'ENROLLING'
  | 'ENROLLED'
  | 'REVOKED_OR_SUSPENDED'
  | 'REENROLLMENT_REQUIRED';

export const BACKEND_BASE_URL = 'https://api.skanda.io/v1/ai-guardian/device';

export interface StoredEnrollmentContext {
  state: ExtensionEnrollmentState;
  deviceId?: string;
  deviceThumbprint?: string;
  accessToken?: string;
  tokenExpiresAt?: number;
  lastHeartbeat?: number;
  lastServerStatus?: string;
  enrolledAt?: number;
}

// In-memory or storage fallback
let activeContext: StoredEnrollmentContext = {
  state: 'UNENROLLED'
};

export class ExtensionEnrollmentClient {
  public static getContext(): StoredEnrollmentContext {
    return { ...activeContext };
  }

  public static setContext(ctx: Partial<StoredEnrollmentContext>): void {
    activeContext = { ...activeContext, ...ctx };
  }

  /**
   * Constructs the canonical binary message matching server buildCanonicalEnrollmentMessage.
   */
  public static async buildCanonicalEnrollmentMessage(params: {
    enrollmentId: string;
    deviceId: string;
    challengeNonce: string; // hex
    spkiBuffer: ArrayBuffer;
    audience?: string;
  }): Promise<Uint8Array> {
    const prefix = new TextEncoder().encode('AIG_DEV_ENROLL_V1:');
    const enrBuf = new TextEncoder().encode(params.enrollmentId);
    const devBuf = new TextEncoder().encode(params.deviceId);
    const audBuf = new TextEncoder().encode(params.audience || 'https://api.skanda.io/v1/ai-guardian/device');

    // SHA-256 of challenge nonce
    const nonceBytes = new TextEncoder().encode(params.challengeNonce);
    const nonceDigest = new Uint8Array(await crypto.subtle.digest('SHA-256', nonceBytes));

    // SHA-256 of SPKI
    const spkiDigest = new Uint8Array(await crypto.subtle.digest('SHA-256', params.spkiBuffer));

    const totalLen =
      prefix.length +
      2 + enrBuf.length +
      2 + devBuf.length +
      32 + // nonce
      32 + // fingerprint
      2 + audBuf.length;

    const result = new Uint8Array(totalLen);
    let offset = 0;

    // Prefix
    result.set(prefix, offset); offset += prefix.length;

    // enrLen + enrBuf
    result[offset++] = (enrBuf.length >> 8) & 0xff;
    result[offset++] = enrBuf.length & 0xff;
    result.set(enrBuf, offset); offset += enrBuf.length;

    // devLen + devBuf
    result[offset++] = (devBuf.length >> 8) & 0xff;
    result[offset++] = devBuf.length & 0xff;
    result.set(devBuf, offset); offset += devBuf.length;

    // Nonce (32 bytes)
    result.set(nonceDigest, offset); offset += 32;

    // Key Fingerprint (32 bytes)
    result.set(spkiDigest, offset); offset += 32;

    // audLen + audBuf
    result[offset++] = (audBuf.length >> 8) & 0xff;
    result[offset++] = audBuf.length & 0xff;
    result.set(audBuf, offset); offset += audBuf.length;

    return result;
  }

  /**
   * Generates RFC 9449 DPoP proof JWT signed by the extension's WebCrypto private key.
   */
  public static async generateDPoPProof(params: {
    method: string;
    urlPath: string;
    accessToken: string;
    keyPair: CryptoKeyPair;
  }): Promise<string> {
    // 1. Export public key as JWK
    const jwk = await crypto.subtle.exportKey('jwk', params.keyPair.publicKey);

    const header = {
      typ: 'dpop+jwt',
      alg: 'ES256',
      jwk: {
        kty: jwk.kty,
        crv: jwk.crv,
        x: jwk.x,
        y: jwk.y
      }
    };

    // 2. Compute SHA-256 hash of access token for ath claim
    const tokenBytes = new TextEncoder().encode(params.accessToken);
    const tokenHash = await crypto.subtle.digest('SHA-256', tokenBytes);
    const ath = base64UrlEncode(new Uint8Array(tokenHash));

    const payload = {
      jti: crypto.randomUUID(),
      htm: params.method.toUpperCase(),
      htu: params.urlPath,
      iat: Math.floor(Date.now() / 1000),
      ath
    };

    const encodedHeader = base64UrlEncode(new TextEncoder().encode(JSON.stringify(header)));
    const encodedPayload = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
    const signingInput = `${encodedHeader}.${encodedPayload}`;

    const sigBuf = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      params.keyPair.privateKey,
      new TextEncoder().encode(signingInput)
    );

    const sigBase64 = base64UrlEncode(new Uint8Array(sigBuf));
    return `${signingInput}.${sigBase64}`;
  }

  /**
   * Executes full cryptographic enrollment with server.
   */
  public static async enrollWithSecret(
    enrollmentSecret: string,
    fetchFn: typeof fetch = fetch,
    baseUrl: string = BACKEND_BASE_URL
  ): Promise<{ success: boolean; deviceId: string; accessToken: string }> {
    this.setContext({ state: 'ENROLLING' });

    // 1. Ensure local non-exportable WebCrypto key exists
    const deviceKey = await getOrCreateDeviceKey();
    const spkiBuf = await crypto.subtle.exportKey('spki', deviceKey.keyPair.publicKey);
    const spkiBase64 = bufferToBase64(spkiBuf);

    // 2. Begin Phase
    const beginRes = await fetchFn(`${baseUrl}/enroll/begin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enrollmentSecret,
        publicKeySpki: spkiBase64,
        metadata: {
          browserFamily: 'CHROMIUM',
          extensionVersion: '0.1.0'
        }
      })
    });

    if (!beginRes.ok) {
      this.setContext({ state: 'UNENROLLED' });
      throw new Error(`Enrollment begin failed with HTTP ${beginRes.status}`);
    }

    const beginData = await beginRes.json();
    const { deviceId, challengeNonce } = beginData;

    // 3. Complete Phase: sign canonical binary message
    const canonicalMsg = await this.buildCanonicalEnrollmentMessage({
      enrollmentId: beginData.enrollmentId || 'enr_session',
      deviceId,
      challengeNonce,
      spkiBuffer: spkiBuf
    });

    const signatureBuf = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      deviceKey.keyPair.privateKey,
      canonicalMsg.buffer as ArrayBuffer
    );

    const signatureBase64 = bufferToBase64(signatureBuf);

    const completeRes = await fetchFn(`${baseUrl}/enroll/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enrollmentId: beginData.enrollmentId || 'enr_session',
        deviceId,
        signature: signatureBase64,
        encoding: 'P1363'
      })
    });

    if (!completeRes.ok) {
      this.setContext({ state: 'UNENROLLED' });
      throw new Error(`Enrollment complete failed with HTTP ${completeRes.status}`);
    }

    const completeData = await completeRes.json();

    this.setContext({
      state: 'ENROLLED',
      deviceId,
      deviceThumbprint: completeData.deviceThumbprint,
      accessToken: completeData.accessToken,
      tokenExpiresAt: Date.now() + (completeData.expiresIn || 900) * 1000,
      enrolledAt: Date.now()
    });

    return {
      success: true,
      deviceId,
      accessToken: completeData.accessToken
    };
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────────────

function bufferToBase64(buf: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
