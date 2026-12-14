// ============================================================================
// SKANDA AI GUARDIAN — CRYPTOGRAPHIC UTILITIES & SIGNATURE VERIFIER
// Path: server/services/aiGuardian/device/cryptoUtils.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-3:
// 1. P-256 SPKI public key validation (named curve only, off-curve protection)
// 2. Canonical binary domain-separated message builder
// 3. ECDSA P-256 verification (IEEE P1363 & DER encodings)
// 4. Constant-time comparison & CSPRNG secret generators
// ============================================================================

import crypto from 'node:crypto';

// ANSI X9.62 / SECG / NIST P-256 Object Identifiers
// id-ecPublicKey: 1.2.840.10045.2.1
// secp256r1 (prime256v1): 1.2.840.10045.3.1.7
const P256_OID_HEX = '2a8648ce3d030107'; // 1.2.840.10045.3.1.7 encoded
const EC_PUBKEY_OID_HEX = '2a8648ce3d0201'; // 1.2.840.10045.2.1 encoded

export const CANONICAL_AUDIENCE = 'https://api.skanda.io/v1/ai-guardian/device';

/**
 * Validates SPKI base64 string strictly for named curve P-256.
 * Rejects explicit parameters, RSA keys, and non-P256 curves.
 */
export function validateP256SpkiPublicKey(spkiBase64: string): {
  valid: boolean;
  error?: string;
  rawSpki?: Buffer;
  keyFingerprint?: string;
} {
  try {
    const rawSpki = Buffer.from(spkiBase64, 'base64');
    if (rawSpki.length < 80 || rawSpki.length > 120) {
      return { valid: false, error: 'Invalid SPKI public key byte length' };
    }

    const hex = rawSpki.toString('hex');
    if (!hex.includes(EC_PUBKEY_OID_HEX)) {
      return { valid: false, error: 'Public key algorithm is not ecPublicKey' };
    }

    if (!hex.includes(P256_OID_HEX)) {
      return { valid: false, error: 'Public key curve is not named curve P-256 (prime256v1)' };
    }

    // Verify key can be parsed by Node crypto
    const keyObject = crypto.createPublicKey({
      key: rawSpki,
      format: 'der',
      type: 'spki'
    });

    if (keyObject.asymmetricKeyType !== 'ec') {
      return { valid: false, error: 'Key is not an elliptic curve key' };
    }

    // Calculate deterministic SHA-256 thumbprint
    const hash = crypto.createHash('sha256').update(rawSpki).digest('hex');
    const keyFingerprint = `aig_dev_${hash}`;

    return {
      valid: true,
      rawSpki,
      keyFingerprint
    };
  } catch (err: any) {
    return { valid: false, error: `Invalid SPKI encoding or curve point: ${err.message}` };
  }
}

/**
 * Builds canonical length-prefixed domain-separated binary message for enrollment complete.
 */
export function buildCanonicalEnrollmentMessage(params: {
  enrollmentId: string;
  deviceId: string;
  challengeNonce: Buffer;     // Exactly 32 bytes
  keyFingerprint: Buffer;     // Exactly 32 bytes
  audience?: string;
}): Buffer {
  const prefix = Buffer.from('AIG_DEV_ENROLL_V1:', 'ascii');
  const enrBuf = Buffer.from(params.enrollmentId, 'utf8');
  const devBuf = Buffer.from(params.deviceId, 'utf8');
  const audBuf = Buffer.from(params.audience || CANONICAL_AUDIENCE, 'utf8');

  const enrLen = Buffer.alloc(2); enrLen.writeUInt16BE(enrBuf.length);
  const devLen = Buffer.alloc(2); devLen.writeUInt16BE(devBuf.length);
  const audLen = Buffer.alloc(2); audLen.writeUInt16BE(audBuf.length);

  return Buffer.concat([
    prefix,
    enrLen, enrBuf,
    devLen, devBuf,
    params.challengeNonce,
    params.keyFingerprint,
    audLen, audBuf
  ]);
}

/**
 * Converts IEEE P1363 (64 bytes raw r|s) to DER ASN.1 Sequence.
 */
export function p1363ToDer(p1363: Buffer): Buffer {
  if (p1363.length !== 64) {
    throw new Error(`Invalid IEEE P1363 signature length: expected 64, got ${p1363.length}`);
  }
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

/**
 * Verifies ECDSA P-256 SHA-256 signature supporting both IEEE P1363 and DER formats.
 */
export function verifyEcdsaP256Signature(params: {
  publicKeySpki: Buffer;
  canonicalMessage: Buffer;
  signature: Buffer;
  encoding?: 'P1363' | 'DER';
}): boolean {
  try {
    let derSignature = params.signature;
    // Auto-detect or normalize IEEE P1363
    if (params.signature.length === 64 && params.encoding !== 'DER') {
      derSignature = p1363ToDer(params.signature);
    }

    const verifier = crypto.createVerify('SHA256');
    verifier.update(params.canonicalMessage);
    verifier.end();

    const keyObject = crypto.createPublicKey({
      key: params.publicKeySpki,
      format: 'der',
      type: 'spki'
    });

    return verifier.verify(keyObject, derSignature);
  } catch {
    return false;
  }
}

/**
 * Constant-time string comparison preventing timing side-channel attacks.
 */
export function constantTimeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Hash both to equalize length and time before failing
    crypto.createHash('sha256').update(bufA).digest();
    crypto.createHash('sha256').update(bufB).digest();
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Generates CSPRNG 256-bit enrollment secret and its SHA-256 hash.
 */
export function generateEnrollmentSecret(): { rawSecret: string; secretHash: string } {
  const rawBytes = crypto.randomBytes(32);
  const rawSecret = `sec_${rawBytes.toString('hex')}`;
  const secretHash = crypto.createHash('sha256').update(rawSecret).digest('hex');
  return { rawSecret, secretHash };
}

/**
 * Generates CSPRNG 256-bit challenge nonce.
 */
export function generateChallengeNonce(): string {
  return `chn_${crypto.randomBytes(32).toString('hex')}`;
}
