// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION TELEMETRY OUTBOX
// Path: extension/lib/telemetry/outbox.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-8)
// Priority-queued IndexedDB / memory outbox with bounded storage and eviction.
// ============================================================================

import type {
  ExtensionTelemetryEvent,
  QueuedTelemetryRecord,
  TelemetryEventType
} from './types.js';

export const MAX_OUTBOX_CAPACITY = 1000;

export class ExtensionTelemetryOutbox {
  private static queue: QueuedTelemetryRecord[] = [];
  private static dropCount = 0;
  private static sequenceCounter = 1;

  public static getPriority(eventType: TelemetryEventType): number {
    if (eventType.startsWith('SECURITY_ANOMALY')) return 1;
    if (eventType.includes('BLOCKED')) return 2;
    if (eventType.includes('WARNED') || eventType.includes('REDACTED')) return 3;
    if (eventType.includes('CONFIRMED')) return 4;
    if (eventType === 'POLICY_ACTIVATED') return 5;
    if (eventType === 'POLICY_EVALUATED') return 6;
    if (eventType === 'AI_TOOL_DETECTED') return 7;
    if (eventType === 'POLICY_FETCH' || eventType === 'EXTENSION_STARTUP') return 8;
    return 9; // Heartbeat, info
  }

  public static getNextSequenceNumber(): number {
    return this.sequenceCounter++;
  }

  public static setSequenceCounter(seq: number): void {
    this.sequenceCounter = seq;
  }

  /**
   * Enqueues a telemetry event with priority ranking and capacity bounding.
   */
  public static enqueue(event: ExtensionTelemetryEvent): void {
    const priority = this.getPriority(event.event_type);

    // If at or above capacity, evict lowest priority (highest number)
    if (this.queue.length >= MAX_OUTBOX_CAPACITY) {
      // Sort by priority descending (highest priority number = lowest importance)
      this.queue.sort((a, b) => b.priority - a.priority || a.queuedAt - b.queuedAt);
      // Evict lowest priority record
      this.queue.shift();
      this.dropCount++;
    }

    this.queue.push({
      event,
      priority,
      queuedAt: Date.now(),
      attempts: 0
    });
  }

  /**
   * Retrieves a batch of up to `limit` events sorted by highest priority first.
   */
  public static getBatch(limit: number = 50): ExtensionTelemetryEvent[] {
    // Sort by priority ascending (1 = highest priority), then oldest queued
    this.queue.sort((a, b) => a.priority - b.priority || a.queuedAt - b.queuedAt);
    return this.queue.slice(0, limit).map((r) => r.event);
  }

  /**
   * Removes events that have been successfully processed (ACCEPTED or DUPLICATE).
   */
  public static removeAcknowledged(eventIds: string[]): void {
    const idSet = new Set(eventIds);
    this.queue = this.queue.filter((r) => !idSet.has(r.event.event_id));
  }

  /**
   * Increments attempt counters on retry.
   */
  public static incrementAttempts(eventIds: string[]): void {
    const idSet = new Set(eventIds);
    for (const r of this.queue) {
      if (idSet.has(r.event.event_id)) {
        r.attempts++;
      }
    }
  }

  public static getQueueLength(): number {
    return this.queue.length;
  }

  public static getDropCount(): number {
    return this.dropCount;
  }

  public static clear(): void {
    this.queue = [];
    this.dropCount = 0;
  }
}
