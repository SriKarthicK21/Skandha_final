// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION TELEMETRY OUTBOX TESTS
// Path: extension/tests/telemetryOutbox.test.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-8)
// Tests priority ordering, bounded storage, eviction, and acknowledgment purging.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';

import {
  ExtensionTelemetryOutbox,
  MAX_OUTBOX_CAPACITY
} from '../lib/telemetry/outbox.js';
import type { ExtensionTelemetryEvent } from '../lib/telemetry/types.js';

test('OUTBOX-01: Priority ordering ranks security anomalies and blocks above audit logs', () => {
  ExtensionTelemetryOutbox.clear();

  const auditEvent: ExtensionTelemetryEvent = {
    event_id: 'ev-audit',
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: 1,
    destination_domain: 'chatgpt.com'
  };

  const blockEvent: ExtensionTelemetryEvent = {
    event_id: 'ev-block',
    event_type: 'DLP_VIOLATION_BLOCKED',
    timestamp: new Date().toISOString(),
    sequence_number: 2,
    destination_domain: 'chatgpt.com',
    action_taken: 'BLOCK'
  };

  const tamperEvent: ExtensionTelemetryEvent = {
    event_id: 'ev-tamper',
    event_type: 'SECURITY_ANOMALY_TAMPER',
    timestamp: new Date().toISOString(),
    sequence_number: 3,
    destination_domain: 'chatgpt.com'
  };

  // Enqueue in reverse order of priority
  ExtensionTelemetryOutbox.enqueue(auditEvent);
  ExtensionTelemetryOutbox.enqueue(blockEvent);
  ExtensionTelemetryOutbox.enqueue(tamperEvent);

  // Batch retrieval must return in priority order: TAMPER (1) -> BLOCK (2) -> AUDIT (7)
  const batch = ExtensionTelemetryOutbox.getBatch(10);
  assert.strictEqual(batch.length, 3);
  assert.strictEqual(batch[0].event_id, 'ev-tamper');
  assert.strictEqual(batch[1].event_id, 'ev-block');
  assert.strictEqual(batch[2].event_id, 'ev-audit');
});

test('OUTBOX-02: Bounded capacity evicts lowest-priority items when full', () => {
  ExtensionTelemetryOutbox.clear();

  // Enqueue events up to MAX_OUTBOX_CAPACITY
  for (let i = 0; i < MAX_OUTBOX_CAPACITY; i++) {
    ExtensionTelemetryOutbox.enqueue({
      event_id: `ev-fill-${i}`,
      event_type: 'HEARTBEAT_TELEMETRY', // Priority 9 (lowest)
      timestamp: new Date().toISOString(),
      sequence_number: i + 1,
      destination_domain: 'chatgpt.com'
    });
  }

  assert.strictEqual(ExtensionTelemetryOutbox.getQueueLength(), MAX_OUTBOX_CAPACITY);
  assert.strictEqual(ExtensionTelemetryOutbox.getDropCount(), 0);

  // Enqueue a high-priority block event: must evict one low-priority heartbeat
  ExtensionTelemetryOutbox.enqueue({
    event_id: 'ev-urgent-block',
    event_type: 'DLP_VIOLATION_BLOCKED',
    timestamp: new Date().toISOString(),
    sequence_number: MAX_OUTBOX_CAPACITY + 1,
    destination_domain: 'claude.ai',
    action_taken: 'BLOCK'
  });

  assert.strictEqual(ExtensionTelemetryOutbox.getQueueLength(), MAX_OUTBOX_CAPACITY);
  assert.strictEqual(ExtensionTelemetryOutbox.getDropCount(), 1);

  // The urgent event must be in the batch
  const batch = ExtensionTelemetryOutbox.getBatch(10);
  assert.strictEqual(batch[0].event_id, 'ev-urgent-block');
});

test('OUTBOX-03: removeAcknowledged purges confirmed events from queue', () => {
  ExtensionTelemetryOutbox.clear();

  const ev1: ExtensionTelemetryEvent = {
    event_id: 'ev-ack-1',
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: 1,
    destination_domain: 'chatgpt.com'
  };

  const ev2: ExtensionTelemetryEvent = {
    event_id: 'ev-ack-2',
    event_type: 'AI_TOOL_DETECTED',
    timestamp: new Date().toISOString(),
    sequence_number: 2,
    destination_domain: 'claude.ai'
  };

  ExtensionTelemetryOutbox.enqueue(ev1);
  ExtensionTelemetryOutbox.enqueue(ev2);
  assert.strictEqual(ExtensionTelemetryOutbox.getQueueLength(), 2);

  // Acknowledge ev1
  ExtensionTelemetryOutbox.removeAcknowledged(['ev-ack-1']);
  assert.strictEqual(ExtensionTelemetryOutbox.getQueueLength(), 1);

  const remaining = ExtensionTelemetryOutbox.getBatch(10);
  assert.strictEqual(remaining[0].event_id, 'ev-ack-2');
});
