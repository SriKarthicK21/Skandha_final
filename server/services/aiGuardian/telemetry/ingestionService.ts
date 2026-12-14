// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — TELEMETRY INGESTION SERVICE
// Path: server/services/aiGuardian/telemetry/ingestionService.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-3)
// Implements savepoint-isolated batch processing, privacy enforcement,
// deduplication, and untrusted sensor attestation ('SOFTWARE_KEY').
// ============================================================================

import {
  type TelemetryBatchRequest,
  type TelemetryBatchResponse,
  type PerEventAck,
  type TelemetryEvent
} from './types.js';
import { TelemetryPrivacyGuard } from './privacyGuard.js';
import { TelemetryDeduplicationService } from './deduplicationService.js';
import { TelemetrySchemaPresenceGuard } from './schemaPresenceGuard.js';

export class TelemetryIngestionService {
  /**
   * Processes a batch of telemetry events within isolated SQLite savepoints.
   */
  public static processBatch(
    db: any,
    tenantId: string,
    deviceId: string,
    batch: TelemetryBatchRequest
  ): TelemetryBatchResponse {
    // 1. Fail-closed schema presence guard check
    TelemetrySchemaPresenceGuard.assertSchemaPresent(db);

    const acknowledgments: PerEventAck[] = [];
    let acceptedCount = 0;
    let duplicateCount = 0;
    let rejectedCount = 0;

    const events = batch.events || [];

    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      const eventId = event && event.event_id ? String(event.event_id) : `unknown-${i}`;
      const savepointName = `sp_tel_${eventId.replace(/[^a-zA-Z0-9]/g, '_')}_${i}`;

      try {
        db.exec(`SAVEPOINT ${savepointName}`);

        // A. Privacy & Schema Guard validation
        const privacyResult = TelemetryPrivacyGuard.validateEvent(event);
        if (!privacyResult.valid) {
          db.exec(`ROLLBACK TO SAVEPOINT ${savepointName}`);
          db.exec(`RELEASE SAVEPOINT ${savepointName}`);
          acknowledgments.push({
            event_id: eventId,
            status: 'REJECTED',
            error_code: privacyResult.code || 'PRIVACY_VIOLATION',
            error_message: privacyResult.message || 'Event rejected by privacy guard'
          });
          rejectedCount++;
          continue;
        }

        // B. Deduplication and Idempotency verification
        const dedupResult = TelemetryDeduplicationService.checkEvent(db, tenantId, deviceId, event);

        if (dedupResult.status === 'DUPLICATE') {
          db.exec(`ROLLBACK TO SAVEPOINT ${savepointName}`);
          db.exec(`RELEASE SAVEPOINT ${savepointName}`);
          acknowledgments.push({
            event_id: eventId,
            status: 'DUPLICATE',
            error_code: null,
            error_message: 'Duplicate event already ingested'
          });
          duplicateCount++;
          continue;
        }

        if (dedupResult.status === 'CONFLICT') {
          db.exec(`ROLLBACK TO SAVEPOINT ${savepointName}`);
          db.exec(`RELEASE SAVEPOINT ${savepointName}`);
          acknowledgments.push({
            event_id: eventId,
            status: 'REJECTED',
            error_code: 'IDEMPOTENCY_CONFLICT',
            error_message: 'Event ID previously ingested with differing payload digest'
          });
          rejectedCount++;
          continue;
        }

        // C. Acceptance and Insertion (attestation_level = 'SOFTWARE_KEY')
        const insertEventStmt = db.prepare(`
          INSERT INTO aig_telemetry_events (
            event_id,
            tenant_id,
            device_id,
            event_type,
            timestamp,
            sequence_number,
            destination_domain,
            destination_path_hash,
            rule_id,
            action_taken,
            pattern_category,
            match_count,
            content_length,
            entropy_score,
            metadata,
            attestation_level,
            ingested_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insertEventStmt.run(
          event.event_id,
          tenantId,
          deviceId,
          event.event_type,
          event.timestamp,
          event.sequence_number,
          event.destination_domain,
          event.destination_path_hash ?? null,
          event.rule_id ?? null,
          event.action_taken ?? null,
          event.pattern_category ?? null,
          event.match_count ?? null,
          event.content_length ?? null,
          event.entropy_score ?? null,
          event.metadata ? JSON.stringify(event.metadata) : null,
          'SOFTWARE_KEY',
          new Date().toISOString()
        );

        // Record in deduplication table
        TelemetryDeduplicationService.recordDedup(
          db,
          tenantId,
          deviceId,
          event.event_id,
          dedupResult.payloadDigest,
          'ACCEPTED'
        );

        db.exec(`RELEASE SAVEPOINT ${savepointName}`);

        acknowledgments.push({
          event_id: event.event_id,
          status: 'ACCEPTED',
          error_code: null,
          error_message: null
        });
        acceptedCount++;
      } catch (err: any) {
        try {
          db.exec(`ROLLBACK TO SAVEPOINT ${savepointName}`);
          db.exec(`RELEASE SAVEPOINT ${savepointName}`);
        } catch {
          // Ignore secondary savepoint rollback error
        }
        acknowledgments.push({
          event_id: eventId,
          status: 'REJECTED',
          error_code: 'INGESTION_ERROR',
          error_message: err.message || 'Internal database error during event ingestion'
        });
        rejectedCount++;
      }
    }

    return {
      success: true,
      batch_id: batch.batch_id,
      received_count: events.length,
      accepted_count: acceptedCount,
      duplicate_count: duplicateCount,
      rejected_count: rejectedCount,
      acknowledgments
    };
  }
}
