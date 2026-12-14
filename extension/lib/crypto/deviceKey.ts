// ============================================================================
// SKANDA AI GUARDIAN — DEVICE CRYPTOGRAPHIC IDENTITY FOUNDATION
// Path: extension/lib/crypto/deviceKey.ts
//
// In accordance with WS-5:
// Generates and manages non-exportable ECDSA P-256 device keypair via WebCrypto.
//
// Security Boundaries:
// 1. Private key generated with extractable: false. Cannot be exported by JS.
// 2. Initialized and stored EXCLUSIVELY in background service worker context.
// 3. Stored in extension origin IndexedDB (isolated from host page IndexedDB).
// 4. Content scripts have ZERO access or import path to this module.
// 5. Zero tenant, organization, or user identifiers stored or accepted.
// 6. Limits: Software WebCrypto key; not hardware-bound TPM / Secure Enclave.
// ============================================================================

export type IdentityState = 'ACTIVE' | 'REENROLLMENT_REQUIRED' | 'CORRUPTED';

export interface DeviceIdentityRecord {
  readonly installId: string;           // UUID v4
  readonly keyThumbprint: string;        // SHA-256 hex of SPKI public key
  readonly publicKeySpkiBase64: string;  // Base64 export of public key
  readonly state: IdentityState;
  readonly createdAt: string;           // ISO 8601 UTC
  readonly lastVerifiedAt: string;      // ISO 8601 UTC
}

export interface KeyTransitionRecord {
  readonly timestamp: string;
  readonly reasonCode: 'INITIAL_CREATION' | 'CORRUPTION_DETECTED' | 'KEY_MISSING' | 'EXPLICIT_ROTATION';
  readonly previousThumbprint: string | null;
  readonly newThumbprint: string;
}

export interface DeviceKeyBundle {
  keyPair: {
    publicKey: CryptoKey;
    privateKey: CryptoKey;
  };
  record: DeviceIdentityRecord;
}

const DB_NAME = 'skanda_guardian_identity_db';
const DB_VERSION = 1;
const STORE_KEYS = 'key_store';
const STORE_JOURNAL = 'transition_journal';
const RECORD_ID = 'device_identity';

let memoryKeyStore: { privateKey: CryptoKey; publicKey: CryptoKey; record: DeviceIdentityRecord } | null = null;

/**
 * Opens IndexedDB in extension background context.
 */
function openIdentityDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KEYS)) {
        db.createObjectStore(STORE_KEYS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_JOURNAL)) {
        db.createObjectStore(STORE_JOURNAL, { autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Calculates SHA-256 hex thumbprint of an ArrayBuffer.
 */
async function computeThumbprint(buffer: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * ArrayBuffer to Base64 utility.
 */
function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export class DeviceIdentityManager {
  private static instance: DeviceIdentityManager | null = null;
  private privateKey: CryptoKey | null = null;
  private publicKey: CryptoKey | null = null;
  private identityRecord: DeviceIdentityRecord | null = null;

  static getInstance(): DeviceIdentityManager {
    if (!DeviceIdentityManager.instance) {
      DeviceIdentityManager.instance = new DeviceIdentityManager();
    }
    return DeviceIdentityManager.instance;
  }

  getPrivateKey(): CryptoKey | null {
    return this.privateKey;
  }

  getPublicKey(): CryptoKey | null {
    return this.publicKey;
  }

  /**
   * Initializes or loads device identity.
   * Performs cryptographic self-verification on startup.
   */
  async initialize(): Promise<DeviceIdentityRecord> {
    if (typeof indexedDB === 'undefined') {
      if (memoryKeyStore) {
        this.privateKey = memoryKeyStore.privateKey;
        this.publicKey = memoryKeyStore.publicKey;
        this.identityRecord = memoryKeyStore.record;
        return this.identityRecord;
      }
      const keyPair = await crypto.subtle.generateKey(
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['sign', 'verify']
      );
      const spkiBuffer = await crypto.subtle.exportKey('spki', keyPair.publicKey);
      const thumbprint = await computeThumbprint(spkiBuffer);
      const spkiBase64 = bufferToBase64(spkiBuffer);
      const now = new Date().toISOString();
      const record: DeviceIdentityRecord = {
        installId: crypto.randomUUID(),
        keyThumbprint: thumbprint,
        publicKeySpkiBase64: spkiBase64,
        state: 'ACTIVE',
        createdAt: now,
        lastVerifiedAt: now
      };
      this.privateKey = keyPair.privateKey;
      this.publicKey = keyPair.publicKey;
      this.identityRecord = record;
      memoryKeyStore = { privateKey: keyPair.privateKey, publicKey: keyPair.publicKey, record };
      return record;
    }

    const db = await openIdentityDb();

    // Load existing stored key
    const existing = await new Promise<{ id: string; privateKey: CryptoKey; record: DeviceIdentityRecord } | null>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_KEYS, 'readonly');
        const store = tx.objectStore(STORE_KEYS);
        const req = store.get(RECORD_ID);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      }
    );

    if (existing && existing.privateKey && existing.record) {
      // Validate existing keypair with challenge-sign test
      const verified = await this.verifyKeypair(existing.privateKey, existing.record.publicKeySpkiBase64);
      if (verified) {
        this.privateKey = existing.privateKey;
        try {
          const binary = atob(existing.record.publicKeySpkiBase64);
          const spkiBuf = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) spkiBuf[i] = binary.charCodeAt(i);
          this.publicKey = await crypto.subtle.importKey(
            'spki',
            spkiBuf.buffer,
            { name: 'ECDSA', namedCurve: 'P-256' },
            true,
            ['verify']
          );
        } catch {
          // If public key import fails, regenerate
          return this.generateNewIdentity(db, existing.record.keyThumbprint);
        }
        this.identityRecord = {
          ...existing.record,
          lastVerifiedAt: new Date().toISOString()
        };
        return this.identityRecord;
      }

      // Key corrupted or broken: record in transition journal
      await this.recordTransition(db, {
        timestamp: new Date().toISOString(),
        reasonCode: 'CORRUPTION_DETECTED',
        previousThumbprint: existing.record.keyThumbprint,
        newThumbprint: 'PENDING_ROTATION'
      });
    }

    // Generate fresh non-exportable ECDSA P-256 keypair
    return this.generateNewIdentity(db, existing?.record.keyThumbprint || null);
  }

  /**
   * Generates a new non-exportable keypair and stores in IndexedDB.
   */
  private async generateNewIdentity(
    db: IDBDatabase,
    prevThumbprint: string | null
  ): Promise<DeviceIdentityRecord> {
    const keyPair = await crypto.subtle.generateKey(
      {
        name: 'ECDSA',
        namedCurve: 'P-256'
      },
      false, // EXTRACTABLE: FALSE for private key!
      ['sign', 'verify']
    );

    const spkiBuffer = await crypto.subtle.exportKey('spki', keyPair.publicKey);
    const thumbprint = await computeThumbprint(spkiBuffer);
    const spkiBase64 = bufferToBase64(spkiBuffer);
    const now = new Date().toISOString();

    const record: DeviceIdentityRecord = {
      installId: crypto.randomUUID(),
      keyThumbprint: thumbprint,
      publicKeySpkiBase64: spkiBase64,
      state: prevThumbprint ? 'REENROLLMENT_REQUIRED' : 'ACTIVE',
      createdAt: now,
      lastVerifiedAt: now
    };

    // Transactionally persist private key object and record
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_KEYS, STORE_JOURNAL], 'readwrite');
      const keyStore = tx.objectStore(STORE_KEYS);
      const journalStore = tx.objectStore(STORE_JOURNAL);

      keyStore.put({ id: RECORD_ID, privateKey: keyPair.privateKey, record });
      journalStore.add({
        timestamp: now,
        reasonCode: prevThumbprint ? 'CORRUPTION_DETECTED' : 'INITIAL_CREATION',
        previousThumbprint: prevThumbprint,
        newThumbprint: thumbprint
      });

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    this.privateKey = keyPair.privateKey;
    this.publicKey = keyPair.publicKey;
    this.identityRecord = record;
    return record;
  }

  /**
   * Cryptographic self-verification: signs random 32-byte challenge and verifies against SPKI.
   */
  private async verifyKeypair(privateKey: CryptoKey, spkiBase64: string): Promise<boolean> {
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));

      // Sign with private key
      const signature = await crypto.subtle.sign(
        { name: 'ECDSA', hash: { name: 'SHA-256' } },
        privateKey,
        challenge
      );

      // Re-import public key from SPKI Base64
      const binary = atob(spkiBase64);
      const spkiBuf = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) spkiBuf[i] = binary.charCodeAt(i);

      const pubKey = await crypto.subtle.importKey(
        'spki',
        spkiBuf.buffer,
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['verify']
      );

      // Verify signature
      return await crypto.subtle.verify(
        { name: 'ECDSA', hash: { name: 'SHA-256' } },
        pubKey,
        signature,
        challenge
      );
    } catch {
      return false;
    }
  }

  /**
   * Signs a data challenge with domain separation.
   * Internal to background context only.
   */
  async sign(data: Uint8Array): Promise<ArrayBuffer> {
    if (!this.privateKey) {
      throw new Error('Device identity not initialized');
    }
    // Prefix domain separation
    const DOMAIN_PREFIX = new TextEncoder().encode('SKANDA-AIG-EXT-V1:');
    const payload = new Uint8Array(DOMAIN_PREFIX.length + data.length);
    payload.set(DOMAIN_PREFIX, 0);
    payload.set(data, DOMAIN_PREFIX.length);

    return crypto.subtle.sign(
      { name: 'ECDSA', hash: { name: 'SHA-256' } },
      this.privateKey,
      payload
    );
  }

  /**
   * Appends an audit entry to the local transition journal.
   */
  private async recordTransition(db: IDBDatabase, entry: KeyTransitionRecord): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_JOURNAL, 'readwrite');
      tx.objectStore(STORE_JOURNAL).add(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  getRecord(): DeviceIdentityRecord | null {
    return this.identityRecord;
  }
}

/**
 * Convenience accessor returning active keypair and identity record.
 */
export async function getOrCreateDeviceKey(): Promise<DeviceKeyBundle> {
  const manager = DeviceIdentityManager.getInstance();
  const record = await manager.initialize();
  const privateKey = manager.getPrivateKey();
  const publicKey = manager.getPublicKey();
  if (!privateKey || !publicKey) {
    throw new Error('Device keypair failed to initialize');
  }
  return {
    keyPair: {
      privateKey,
      publicKey
    },
    record
  };
}
