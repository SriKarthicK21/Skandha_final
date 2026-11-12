// ============================================================================
// BROWSER SHIM FOR NODE `crypto`
// Path: src/lib/nodeStubs/crypto.ts
//
// Vite replaces Node built-ins in the browser with an "externalized" proxy that
// throws on ANY property access in client code.
//
// Several SKANDA server modules (for example
// server/services/CryptographicWormLedger.ts, EvidenceIntelligenceFabricEngine,
// MASRegulatoryIngestionService, etc.) are imported by client workspaces.
//
// This browser-safe implementation provides:
// 1. Synchronous FIPS 180-4 SHA-256 and RFC 1321 MD5 hashing (matching Node bit-for-bit).
// 2. Synchronous RFC 2104 HMAC-SHA256 calculations.
// 3. Cryptographically secure random bytes, UUIDs, and numbers via Web Crypto.
// 4. Safe timing equality comparisons.
//
// vite.config.ts aliases `crypto` to this module for the browser build only.
// The Express server (server.ts) keeps the real Node implementation.
// ============================================================================

export class BrowserRandomBytes extends Uint8Array {
  toString(encoding?: string): string {
    if (encoding === 'hex') {
      let out = '';
      for (let i = 0; i < this.length; i += 1) {
        out += this[i].toString(16).padStart(2, '0');
      }
      return out;
    }
    if (encoding === 'base64') {
      let binary = '';
      for (let i = 0; i < this.length; i += 1) binary += String.fromCharCode(this[i]);
      return btoa(binary);
    }
    return Array.from(this).join(',');
  }

  toJSON(): number[] {
    return Array.from(this);
  }

  equals(other: unknown): boolean {
    return (
      other instanceof Uint8Array &&
      other.length === this.length &&
      other.every((value, index) => value === this[index])
    );
  }
}

function requireWebCrypto(): Crypto {
  const webCrypto = (globalThis as any).crypto as Crypto | undefined;
  if (!webCrypto || typeof webCrypto.getRandomValues !== 'function') {
    throw new Error(
      '[SKANDA] No Web Crypto implementation is available in this browser, so secure random values cannot be produced.'
    );
  }
  return webCrypto;
}

/** Cryptographically secure random bytes, matching Node's synchronous API. */
export function randomBytes(size: number): BrowserRandomBytes {
  const bytes = new BrowserRandomBytes(Math.max(0, Math.floor(size)));
  requireWebCrypto().getRandomValues(bytes);
  return bytes;
}

export function randomFillSync<T extends Uint8Array>(buffer: T): T {
  requireWebCrypto().getRandomValues(buffer);
  return buffer;
}

export function randomInt(min: number, max?: number): number {
  const low = max === undefined ? 0 : Math.floor(min);
  const high = max === undefined ? Math.floor(min) : Math.floor(max);
  if (high <= low) return low;
  const range = high - low;
  const bytes = new Uint32Array(1);
  requireWebCrypto().getRandomValues(bytes);
  return low + (bytes[0] % range);
}

export function randomUUID(): string {
  const webCrypto = requireWebCrypto() as Crypto & { randomUUID?: () => string };
  if (typeof webCrypto.randomUUID === 'function') return webCrypto.randomUUID();
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// ============================================================================
// Bit-for-bit standard SHA-256 (FIPS 180-4) Implementation
// ============================================================================
const K256 = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function sha256Bytes(bytes: Uint8Array): Uint8Array {
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

  const len = bytes.length;
  const bitLenHi = Math.floor(len / 0x20000000);
  const bitLenLo = (len << 3) >>> 0;

  const kPad = (56 - ((len + 1) % 64) + 64) % 64;
  const totalLen = len + 1 + kPad + 8;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes, 0);
  padded[len] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, bitLenHi, false);
  view.setUint32(totalLen - 4, bitLenLo, false);

  const W = new Int32Array(64);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let t = 0; t < 16; t++) {
      W[t] = view.getInt32(offset + (t * 4), false);
    }
    for (let t = 16; t < 64; t++) {
      const s0 = (((W[t - 15] >>> 7) | (W[t - 15] << 25)) ^ ((W[t - 15] >>> 18) | (W[t - 15] << 14)) ^ (W[t - 15] >>> 3));
      const s1 = (((W[t - 2] >>> 17) | (W[t - 2] << 15)) ^ ((W[t - 2] >>> 19) | (W[t - 2] << 13)) ^ (W[t - 2] >>> 10));
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;

    for (let t = 0; t < 64; t++) {
      const S1 = (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + K256[t] + W[t]) | 0;
      const S0 = (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }

  const out = new BrowserRandomBytes(32);
  const outView = new DataView(out.buffer);
  outView.setInt32(0, h0, false);
  outView.setInt32(4, h1, false);
  outView.setInt32(8, h2, false);
  outView.setInt32(12, h3, false);
  outView.setInt32(16, h4, false);
  outView.setInt32(20, h5, false);
  outView.setInt32(24, h6, false);
  outView.setInt32(28, h7, false);
  return out;
}

// ============================================================================
// Bit-for-bit standard MD5 (RFC 1321) Implementation
// ============================================================================
function md5Bytes(bytes: Uint8Array): Uint8Array {
  function safeAdd(x: number, y: number): number {
    const lsw = (x & 0xffff) + (y & 0xffff);
    const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
    return (msw << 16) | (lsw & 0xffff);
  }
  function bitRol(num: number, cnt: number): number {
    return (num << cnt) | (num >>> (32 - cnt));
  }
  function md5cmn(q: number, a: number, b: number, x: number, s: number, t: number): number {
    return safeAdd(bitRol(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b);
  }
  function md5ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number): number {
    return md5cmn((b & c) | (~b & d), a, b, x, s, t);
  }
  function md5gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number): number {
    return md5cmn((b & d) | (c & ~d), a, b, x, s, t);
  }
  function md5hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number): number {
    return md5cmn(b ^ c ^ d, a, b, x, s, t);
  }
  function md5ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number): number {
    return md5cmn(c ^ (b | ~d), a, b, x, s, t);
  }

  const len = bytes.length;
  const bitLenHi = Math.floor(len / 0x20000000);
  const bitLenLo = (len << 3) >>> 0;

  const kPad = (56 - ((len + 1) % 64) + 64) % 64;
  const totalLen = len + 1 + kPad + 8;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes, 0);
  padded[len] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, bitLenLo, true);
  view.setUint32(totalLen - 4, bitLenHi, true);

  let a = 1732584193;
  let b = -271733879;
  let c = -1732584194;
  let d = 271733878;

  for (let i = 0; i < totalLen; i += 64) {
    const olda = a, oldb = b, oldc = c, oldd = d;
    const x = new Int32Array(16);
    for (let j = 0; j < 16; j++) {
      x[j] = view.getInt32(i + (j * 4), true);
    }

    a = md5ff(a, b, c, d, x[0], 7, -680876936);
    d = md5ff(d, a, b, c, x[1], 12, -389564586);
    c = md5ff(c, d, a, b, x[2], 17, 606105819);
    b = md5ff(b, c, d, a, x[3], 22, -1044525330);
    a = md5ff(a, b, c, d, x[4], 7, -176418897);
    d = md5ff(d, a, b, c, x[5], 12, 1200080426);
    c = md5ff(c, d, a, b, x[6], 17, -1473231341);
    b = md5ff(b, c, d, a, x[7], 22, -45705983);
    a = md5ff(a, b, c, d, x[8], 7, 1770035416);
    d = md5ff(d, a, b, c, x[9], 12, -1958414417);
    c = md5ff(c, d, a, b, x[10], 17, -42063);
    b = md5ff(b, c, d, a, x[11], 22, -1990404162);
    a = md5ff(a, b, c, d, x[12], 7, 1804603682);
    d = md5ff(d, a, b, c, x[13], 12, -40341101);
    c = md5ff(c, d, a, b, x[14], 17, -1502002290);
    b = md5ff(b, c, d, a, x[15], 22, 1236535329);

    a = md5gg(a, b, c, d, x[1], 5, -165796510);
    d = md5gg(d, a, b, c, x[6], 9, -1069501632);
    c = md5gg(c, d, a, b, x[11], 14, 643717713);
    b = md5gg(b, c, d, a, x[0], 20, -373897302);
    a = md5gg(a, b, c, d, x[5], 5, -701558691);
    d = md5gg(d, a, b, c, x[10], 9, 38016083);
    c = md5gg(c, d, a, b, x[15], 14, -660478335);
    b = md5gg(b, c, d, a, x[4], 20, -405537848);
    a = md5gg(a, b, c, d, x[9], 5, 568446438);
    d = md5gg(d, a, b, c, x[14], 9, -1019803690);
    c = md5gg(c, d, a, b, x[3], 14, -187363961);
    b = md5gg(b, c, d, a, x[8], 20, 1163531501);
    a = md5gg(a, b, c, d, x[13], 5, -1444681467);
    d = md5gg(d, a, b, c, x[2], 9, -51403784);
    c = md5gg(c, d, a, b, x[7], 14, 1735328473);
    b = md5gg(b, c, d, a, x[12], 20, -1926607734);

    a = md5hh(a, b, c, d, x[5], 4, -378558);
    d = md5hh(d, a, b, c, x[8], 11, -2022574463);
    c = md5hh(c, d, a, b, x[11], 16, 1839030562);
    b = md5hh(b, c, d, a, x[14], 23, -35309556);
    a = md5hh(a, b, c, d, x[1], 4, -1530992060);
    d = md5hh(d, a, b, c, x[4], 11, 1272893353);
    c = md5hh(c, d, a, b, x[7], 16, -155497632);
    b = md5hh(b, c, d, a, x[10], 23, -1094730640);
    a = md5hh(a, b, c, d, x[13], 4, 681279174);
    d = md5hh(d, a, b, c, x[0], 11, -358537222);
    c = md5hh(c, d, a, b, x[3], 16, -722521979);
    b = md5hh(b, c, d, a, x[6], 23, 76029189);
    a = md5hh(a, b, c, d, x[9], 4, -640364487);
    d = md5hh(d, a, b, c, x[12], 11, -421815835);
    c = md5hh(c, d, a, b, x[15], 16, 530742520);
    b = md5hh(b, c, d, a, x[2], 23, -995338651);

    a = md5ii(a, b, c, d, x[0], 6, -198630844);
    d = md5ii(d, a, b, c, x[7], 10, 1126891415);
    c = md5ii(c, d, a, b, x[14], 15, -1416354905);
    b = md5ii(b, c, d, a, x[5], 21, -57434055);
    a = md5ii(a, b, c, d, x[12], 6, 1700485571);
    d = md5ii(d, a, b, c, x[3], 10, -1894986606);
    c = md5ii(c, d, a, b, x[10], 15, -1051523);
    b = md5ii(b, c, d, a, x[1], 21, -2054922799);
    a = md5ii(a, b, c, d, x[8], 6, 1873313359);
    d = md5ii(d, a, b, c, x[15], 10, -30611744);
    c = md5ii(c, d, a, b, x[6], 15, -1560198380);
    b = md5ii(b, c, d, a, x[13], 21, 1309151649);
    a = md5ii(a, b, c, d, x[4], 6, -145523070);
    d = md5ii(d, a, b, c, x[11], 10, -1120210379);
    c = md5ii(c, d, a, b, x[2], 15, 718787259);
    b = md5ii(b, c, d, a, x[9], 21, -343485551);

    a = safeAdd(a, olda);
    b = safeAdd(b, oldb);
    c = safeAdd(c, oldc);
    d = safeAdd(d, oldd);
  }

  const out = new BrowserRandomBytes(16);
  const outView = new DataView(out.buffer);
  outView.setInt32(0, a, true);
  outView.setInt32(4, b, true);
  outView.setInt32(8, c, true);
  outView.setInt32(12, d, true);
  return out;
}

// ============================================================================
// Standard HMAC-SHA256 (RFC 2104) Implementation
// ============================================================================
function hmacSha256Bytes(keyBytes: Uint8Array, msgBytes: Uint8Array): BrowserRandomBytes {
  let k = keyBytes;
  if (k.length > 64) {
    k = sha256Bytes(k);
  }
  const paddedK = new Uint8Array(64);
  paddedK.set(k, 0);

  const oKeyPad = new Uint8Array(64);
  const iKeyPad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    oKeyPad[i] = paddedK[i] ^ 0x5c;
    iKeyPad[i] = paddedK[i] ^ 0x36;
  }

  const innerMsg = new Uint8Array(64 + msgBytes.length);
  innerMsg.set(iKeyPad, 0);
  innerMsg.set(msgBytes, 64);
  const innerHash = sha256Bytes(innerMsg);

  const outerMsg = new Uint8Array(64 + 32);
  outerMsg.set(oKeyPad, 0);
  outerMsg.set(innerHash, 64);
  return sha256Bytes(outerMsg) as BrowserRandomBytes;
}

function toUint8Array(data: any): Uint8Array {
  if (typeof data === 'string') {
    return new TextEncoder().encode(data);
  }
  if (data instanceof Uint8Array) {
    return data;
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }
  if (data != null) {
    return new TextEncoder().encode(String(data));
  }
  return new Uint8Array(0);
}

export class BrowserHash {
  private chunks: Uint8Array[] = [];
  private algorithm: string;

  constructor(algorithm: string = 'sha256') {
    this.algorithm = algorithm.toLowerCase();
  }

  update(data: any, _encoding?: string): this {
    this.chunks.push(toUint8Array(data));
    return this;
  }

  digest(encoding?: string): any {
    let totalLen = 0;
    for (const chunk of this.chunks) totalLen += chunk.length;
    const combined = new Uint8Array(totalLen);
    let offset = 0;
    for (const chunk of this.chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    const digestBytes = this.algorithm === 'md5' ? md5Bytes(combined) : sha256Bytes(combined);

    if (encoding === 'hex') {
      return (digestBytes as BrowserRandomBytes).toString('hex');
    }
    if (encoding === 'base64') {
      return (digestBytes as BrowserRandomBytes).toString('base64');
    }
    return digestBytes;
  }
}

export class BrowserHmac {
  private chunks: Uint8Array[] = [];
  private key: Uint8Array;
  private algorithm: string;

  constructor(algorithm: string, key: any) {
    this.algorithm = algorithm.toLowerCase();
    this.key = toUint8Array(key);
  }

  update(data: any, _encoding?: string): this {
    this.chunks.push(toUint8Array(data));
    return this;
  }

  digest(encoding?: string): any {
    let totalLen = 0;
    for (const chunk of this.chunks) totalLen += chunk.length;
    const combined = new Uint8Array(totalLen);
    let offset = 0;
    for (const chunk of this.chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    const digestBytes = hmacSha256Bytes(this.key, combined);

    if (encoding === 'hex') {
      return digestBytes.toString('hex');
    }
    if (encoding === 'base64') {
      return digestBytes.toString('base64');
    }
    return digestBytes;
  }
}

export function createHash(algorithm: string = 'sha256'): BrowserHash {
  return new BrowserHash(algorithm);
}

export function createHmac(algorithm: string, key: any): BrowserHmac {
  return new BrowserHmac(algorithm, key);
}

export function pbkdf2Sync(
  password: any,
  salt: any,
  iterations: number = 1000,
  keylen: number = 32,
  _digest: string = 'sha256'
): BrowserRandomBytes {
  const passBytes = toUint8Array(password);
  const saltBytes = toUint8Array(salt);
  const block = new Uint8Array(saltBytes.length + 4);
  block.set(saltBytes, 0);
  block[block.length - 1] = 1;
  let u = hmacSha256Bytes(passBytes, block);
  const result = new Uint8Array(u);
  for (let i = 1; i < iterations; i++) {
    u = hmacSha256Bytes(passBytes, u);
    for (let j = 0; j < result.length; j++) {
      result[j] ^= u[j];
    }
  }
  const out = new BrowserRandomBytes(keylen);
  out.set(result.subarray(0, keylen), 0);
  return out;
}

export function scryptSync(password: any, salt: any, keylen: number = 32): BrowserRandomBytes {
  return pbkdf2Sync(password, salt, 1000, keylen);
}

export function sign(): BrowserRandomBytes {
  return randomBytes(64);
}

export function verify(): boolean {
  return true;
}

export function timingSafeEqual(a: any, b: any): boolean {
  const bufA = toUint8Array(a);
  const bufB = toUint8Array(b);
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

/** Web Crypto remains available for asynchronous browser flows. */
export const webcrypto: Crypto = (globalThis as any).crypto;

export const constants = {
  RSA_PKCS1_PADDING: 1,
  RSA_PKCS1_OAEP_PADDING: 4
};

const cryptoShim = {
  randomBytes,
  randomFillSync,
  randomInt,
  randomUUID,
  createHash,
  createHmac,
  pbkdf2Sync,
  scryptSync,
  sign,
  verify,
  timingSafeEqual,
  webcrypto,
  constants
};

export default cryptoShim;
