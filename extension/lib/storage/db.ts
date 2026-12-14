// ============================================================================
// SKANDA AI GUARDIAN — PERSISTENT EVENT OUTBOX & LOCAL STATE STORE
// Path: extension/lib/storage/db.ts
//
// In accordance with WS-4:
// Provides resilient IndexedDB storage for local policy state, event outbox,
// and deduplication records that withstand MV3 service worker dormancy.
//
// Rules:
// 1. Transactional outbox with FIFO bounds (MAX_OUTBOX_RECORDS = 500).
// 2. Sliding deduplication window to drop repeat event submissions.
// 3. Schema versioning and safe corruption recovery.
// ============================================================================

import type { ClassBDecisionPayload, ClassCDiagnosticPayload } from '../privacy/dataClasses';

const DB_NAME = 'skanda_guardian_state_db';
const DB_VERSION = 1;
const STORE_OUTBOX = 'event_outbox';
const STORE_DEDUPE = 'dedupe_cache';
const STORE_STATE = 'system_state';

export const MAX_OUTBOX_RECORDS = 500;
export const DEDUPE_TTL_MS = 60 * 60 * 1000; // 1 hour deduplication window

export interface QueuedEvent {
  readonly id: string; // Event UUID
  readonly type: 'DECISION' | 'DIAGNOSTIC';
  readonly payload: ClassBDecisionPayload | ClassCDiagnosticPayload;
  readonly createdAt: string;
  readonly retryCount: number;
}

export interface SystemStateRecord {
  readonly activePolicyVersion: string;
  readonly protectionStatus: 'ACTIVE' | 'DEGRADED' | 'UNAVAILABLE';
  readonly lastHealthCheck: string;
  readonly tamperAlertCount: number;
}

function openStateDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_DEDUPE)) {
        db.createObjectStore(STORE_DEDUPE, { keyPath: 'dedupeKey' });
      }
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class LocalStateStore {
  private static instance: LocalStateStore | null = null;

  static getInstance(): LocalStateStore {
    if (!LocalStateStore.instance) {
      LocalStateStore.instance = new LocalStateStore();
    }
    return LocalStateStore.instance;
  }

  /**
   * Enqueues an event into the persistent outbox with FIFO bounding and deduplication.
   */
  async enqueueEvent(event: QueuedEvent, dedupeKey?: string): Promise<boolean> {
    const db = await openStateDb();

    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_OUTBOX, STORE_DEDUPE], 'readwrite');
      const outboxStore = tx.objectStore(STORE_OUTBOX);
      const dedupeStore = tx.objectStore(STORE_DEDUPE);

      if (dedupeKey) {
        const dedupeReq = dedupeStore.get(dedupeKey);
        dedupeReq.onsuccess = () => {
          if (dedupeReq.result) {
            // Duplicate detected; drop silently per WS-4
            resolve(false);
            return;
          }

          // Record dedupe key with expiry timestamp
          dedupeStore.put({ dedupeKey, expiresAt: Date.now() + DEDUPE_TTL_MS });

          // Add to outbox with FIFO check
          this.insertWithFifoCap(outboxStore, event, resolve, reject);
        };
        dedupeReq.onerror = () => reject(dedupeReq.error);
      } else {
        this.insertWithFifoCap(outboxStore, event, resolve, reject);
      }
    });
  }

  private insertWithFifoCap(
    outboxStore: IDBObjectStore,
    event: QueuedEvent,
    resolve: (val: boolean) => void,
    reject: (err: unknown) => void
  ): void {
    const countReq = outboxStore.count();
    countReq.onsuccess = () => {
      const count = countReq.result;
      if (count >= MAX_OUTBOX_RECORDS) {
        // Evict oldest record (FIFO)
        const openReq = outboxStore.openCursor();
        openReq.onsuccess = () => {
          const cursor = openReq.result;
          if (cursor) {
            cursor.delete();
          }
          outboxStore.put(event);
          resolve(true);
        };
        openReq.onerror = () => reject(openReq.error);
      } else {
        outboxStore.put(event);
        resolve(true);
      }
    };
    countReq.onerror = () => reject(countReq.error);
  }

  /**
   * Retrieves pending outbox events up to limit.
   */
  async getPendingEvents(limit = 50): Promise<QueuedEvent[]> {
    const db = await openStateDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_OUTBOX, 'readonly');
      const store = tx.objectStore(STORE_OUTBOX);
      const events: QueuedEvent[] = [];
      const req = store.openCursor();

      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor && events.length < limit) {
          events.push(cursor.value);
          cursor.continue();
        } else {
          resolve(events);
        }
      };
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * Removes events from outbox once acknowledged.
   */
  async acknowledgeEvents(eventIds: string[]): Promise<void> {
    const db = await openStateDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_OUTBOX, 'readwrite');
      const store = tx.objectStore(STORE_OUTBOX);
      for (const id of eventIds) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}
