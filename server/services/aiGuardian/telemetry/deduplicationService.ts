// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — TELEMETRY DEDUPLICATION SERVICE
// Path: server/services/aiGuardian/telemetry/deduplicationService.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-3)
// Enforces cryptographic payload-digest deduplication and conflict detection.
// ============================================================================

import crypto from 'node:crypto';
import type { TelemetryEvent } from './types.js';

export type DedupCheckResult =
  | { status: 'NEW'; payloadDigest: string }
  | { status: 'DUPLICATE'; payloadDigest: string }
  | { status: 'CONFLICT'; payloadDigest: string; existingDigest: string };

export class TelemetryDeduplicationService {
  /**
   * Computes deterministic canonical SHA-256 payload digest for an event.
   */
  public static computePayloadDigest(event: TelemetryEvent): string {
    const canonicalObject = {
      event_id: event.event_id,
      event_type: event.event_type,
      timestamp: event.timestamp,
      sequence_number: event.sequence_number,
      destination_domain: event.destination_domain,
      destination_path_hash: event.destination_path_hash ?? null,
      rule_id: event.rule_id ?? null,
      action_taken: event.action_taken ?? null,
      pattern_category: event.pattern_category ?? null,
      match_count: event.match_count ?? null,
      content_length: event.content_length ?? null,
      entropy_score: event.entropy_score ?? null,
      metadata: event.metadata ?? null
    };

    const canonicalJson = JSON.stringify(canonicalObject, Object.keys(canonicalObject).sort());
    return crypto.createHash('sha256').update(canonicalJson, 'utf8').digest('hex');
  }

  /**
   * Evaluates deduplication state on the provided SQLite database connection.
   */
  public static checkEvent(
    db: any,
    tenantId: string,
    deviceId: string,
    event: TelemetryEvent
  ): DedupCheckResult {
    const payloadDigest = this.computePayloadDigest(event);

    const query = `
      SELECT payload_digest, status
      FROM aig_telemetry_deduplication
      WHERE tenant_id = ? AND device_id = ? AND event_id = ?
    `;

    const row = db.prepare(query).get(tenantId, deviceId, event.event_id) as
      | { payload_digest: string; status: string }
      | undefined;

    if (!row) {
      return { status: 'NEW', payloadDigest };
    }

    if (row.payload_digest === payloadDigest) {
      return { status: 'DUPLICATE', payloadDigest };
    }

    return {
      status: 'CONFLICT',
      payloadDigest,
      existingDigest: row.payload_digest
    };
  }

  /**
   * Records deduplication entry for a newly accepted event.
   */
  public static recordDedup(
    db: any,
    tenantId: string,
    deviceId: string,
    eventId: string,
    payloadDigest: string,
    status: string = 'ACCEPTED'
  ): void {
    const insert = `
      INSERT INTO aig_telemetry_deduplication (
        tenant_id, device_id, event_id, payload_digest, received_at, status
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;
    db.prepare(insert).run(
      tenantId,
      deviceId,
      eventId,
      payloadDigest,
      new Date().toISOString(),
      status
    );
  }
}
