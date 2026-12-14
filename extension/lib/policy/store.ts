// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION POLICY STORE
// Path: extension/lib/policy/store.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-7, WS-8)
// Staged-then-atomic IndexedDB storage for verified policies and trust manifests.
// ============================================================================

import type {
  ExtensionPolicyPackage,
  PolicyPointerRecord,
  StagedPolicyRecord,
  ExtensionTrustManifest
} from './types.js';
import { EMBEDDED_BASELINE_POLICY } from './baselinePolicy.js';

const DB_NAME = 'skanda_guardian_policy_db';
const DB_VERSION = 1;

const STORE_POINTER = 'active_pointer';
const STORE_STAGED = 'staged_policies';
const STORE_ACTIVE = 'active_policies';
const STORE_HISTORY = 'historical_policies';
const STORE_MANIFEST = 'trust_manifest';

export class ExtensionPolicyStore {
  private static memoryFallbackPointer: PolicyPointerRecord | null = null;
  private static memoryFallbackActive: ExtensionPolicyPackage | null = null;
  private static memoryFallbackManifest: ExtensionTrustManifest | null = null;

  public static async openDb(): Promise<IDBDatabase | null> {
    if (typeof indexedDB === 'undefined') {
      return null; // Test or Node.js environment fallback
    }

    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_POINTER)) {
          db.createObjectStore(STORE_POINTER, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_STAGED)) {
          db.createObjectStore(STORE_STAGED, { keyPath: 'package_id' });
        }
        if (!db.objectStoreNames.contains(STORE_ACTIVE)) {
          db.createObjectStore(STORE_ACTIVE, { keyPath: 'package_id' });
        }
        if (!db.objectStoreNames.contains(STORE_HISTORY)) {
          db.createObjectStore(STORE_HISTORY, { keyPath: 'package_id' });
        }
        if (!db.objectStoreNames.contains(STORE_MANIFEST)) {
          db.createObjectStore(STORE_MANIFEST, { keyPath: 'manifest_epoch' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * Stages a newly verified policy package into staged_policies store.
   */
  public static async stagePolicy(record: StagedPolicyRecord): Promise<void> {
    const db = await this.openDb();
    if (!db) return;

    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_STAGED], 'readwrite');
      const store = tx.objectStore(STORE_STAGED);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  /**
   * Atomically activates a staged policy package.
   */
  public static async activateStagedPolicy(packageId: string): Promise<PolicyPointerRecord> {
    const db = await this.openDb();
    if (!db) {
      // Memory fallback for tests
      const pointer: PolicyPointerRecord = {
        key: 'CURRENT',
        package_id: packageId,
        version: 1,
        sequence_number: 1,
        manifest_epoch: 1,
        activated_at: new Date().toISOString(),
        valid_until: new Date(Date.now() + 7 * 86_400_000).toISOString()
      };
      this.memoryFallbackPointer = pointer;
      return pointer;
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_STAGED, STORE_ACTIVE, STORE_POINTER, STORE_HISTORY], 'readwrite');
      const stagedStore = tx.objectStore(STORE_STAGED);
      const activeStore = tx.objectStore(STORE_ACTIVE);
      const pointerStore = tx.objectStore(STORE_POINTER);
      const historyStore = tx.objectStore(STORE_HISTORY);

      const stagedReq = stagedStore.get(packageId);
      stagedReq.onsuccess = () => {
        const staged = stagedReq.result as StagedPolicyRecord | undefined;
        if (!staged) {
          reject(new Error(`Staged policy package '${packageId}' not found.`));
          return;
        }

        const pointerReq = pointerStore.get('CURRENT');
        pointerReq.onsuccess = () => {
          const currentPointer = pointerReq.result as PolicyPointerRecord | undefined;

          // Archive old active policy if exists
          if (currentPointer) {
            const oldActiveReq = activeStore.get(currentPointer.package_id);
            oldActiveReq.onsuccess = () => {
              const oldActive = oldActiveReq.result;
              if (oldActive) {
                historyStore.put(oldActive);
                activeStore.delete(currentPointer.package_id);
              }
            };
          }

          // Move staged to active
          activeStore.put({
            package_id: packageId,
            raw_jws: staged.raw_jws,
            parsed_package: staged.parsed_package
          });
          stagedStore.delete(packageId);

          const newPointer: PolicyPointerRecord = {
            key: 'CURRENT',
            package_id: packageId,
            version: staged.parsed_package.version,
            sequence_number: staged.parsed_package.sequence_number,
            manifest_epoch: staged.parsed_package.manifest_epoch,
            activated_at: new Date().toISOString(),
            valid_until: staged.parsed_package.valid_until
          };

          pointerStore.put(newPointer);

          tx.oncomplete = () => resolve(newPointer);
          tx.onerror = () => reject(tx.error);
        };
      };
    });
  }

  /**
   * Retrieves the currently active policy package, falling back to embedded baseline.
   */
  public static async getActivePolicy(): Promise<ExtensionPolicyPackage> {
    const db = await this.openDb();
    if (!db) {
      return this.memoryFallbackActive || EMBEDDED_BASELINE_POLICY;
    }

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_POINTER, STORE_ACTIVE], 'readonly');
      const pointerStore = tx.objectStore(STORE_POINTER);
      const activeStore = tx.objectStore(STORE_ACTIVE);

      const pointerReq = pointerStore.get('CURRENT');
      pointerReq.onsuccess = () => {
        const pointer = pointerReq.result as PolicyPointerRecord | undefined;
        if (!pointer) {
          resolve(EMBEDDED_BASELINE_POLICY);
          return;
        }

        const activeReq = activeStore.get(pointer.package_id);
        activeReq.onsuccess = () => {
          const activeRecord = activeReq.result as { parsed_package: ExtensionPolicyPackage } | undefined;
          if (activeRecord && activeRecord.parsed_package) {
            resolve(activeRecord.parsed_package);
          } else {
            resolve(EMBEDDED_BASELINE_POLICY);
          }
        };
        activeReq.onerror = () => resolve(EMBEDDED_BASELINE_POLICY);
      };
      pointerReq.onerror = () => resolve(EMBEDDED_BASELINE_POLICY);
    });
  }

  /**
   * Retrieves the active pointer record.
   */
  public static async getActivePointer(): Promise<PolicyPointerRecord | null> {
    const db = await this.openDb();
    if (!db) {
      return this.memoryFallbackPointer;
    }

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_POINTER], 'readonly');
      const store = tx.objectStore(STORE_POINTER);
      const req = store.get('CURRENT');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  /**
   * Stores a verified trust manifest.
   */
  public static async saveTrustManifest(manifest: ExtensionTrustManifest): Promise<void> {
    const db = await this.openDb();
    if (!db) {
      this.memoryFallbackManifest = manifest;
      return;
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_MANIFEST], 'readwrite');
      const store = tx.objectStore(STORE_MANIFEST);
      store.put(manifest);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  /**
   * Retrieves the latest stored trust manifest.
   */
  public static async getLatestTrustManifest(): Promise<ExtensionTrustManifest | null> {
    const db = await this.openDb();
    if (!db) {
      return this.memoryFallbackManifest;
    }

    return new Promise((resolve) => {
      const tx = db.transaction([STORE_MANIFEST], 'readonly');
      const store = tx.objectStore(STORE_MANIFEST);
      const req = store.openCursor(null, 'prev');
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          resolve(cursor.value as ExtensionTrustManifest);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  }
}
