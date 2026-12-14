// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION TELEMETRY API CLIENT
// Path: extension/lib/telemetry/client.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-3)
// Transmits priority batches to the Ingestion Gateway and reconciles acknowledgments.
// ============================================================================

import { ExtensionEnrollmentClient } from '../enrollment/client.js';
import { ExtensionTelemetryOutbox } from './outbox.js';
import type { ExtensionTelemetryEvent } from './types.js';

export const TELEMETRY_BASE_URL = 'http://localhost:3000/api/v1/ai-guardian/telemetry';

export interface BatchIngestionResult {
  success: boolean;
  acceptedCount: number;
  duplicateCount: number;
  rejectedCount: number;
  error?: string;
}

export class ExtensionTelemetryClient {
  private static baseUrl = TELEMETRY_BASE_URL;

  public static setBaseUrl(url: string): void {
    this.baseUrl = url;
  }

  /**
   * Flushes up to `batchSize` queued events from the outbox to the ingestion gateway.
   */
  public static async flushOutbox(batchSize: number = 50): Promise<BatchIngestionResult> {
    const events = ExtensionTelemetryOutbox.getBatch(batchSize);
    if (events.length === 0) {
      return { success: true, acceptedCount: 0, duplicateCount: 0, rejectedCount: 0 };
    }

    const batchId = crypto.randomUUID();
    const sentAt = new Date().toISOString();

    const ctx = ExtensionEnrollmentClient.getContext();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };
    if (ctx.accessToken) {
      headers['Authorization'] = `Bearer ${ctx.accessToken}`;
    }

    try {
      const res = await fetch(`${this.baseUrl}/events/batch`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          batch_id: batchId,
          sent_at: sentAt,
          events
        })
      });

      if (!res.ok) {
        ExtensionTelemetryOutbox.incrementAttempts(events.map((e) => e.event_id));
        return {
          success: false,
          acceptedCount: 0,
          duplicateCount: 0,
          rejectedCount: events.length,
          error: `HTTP ${res.status}`
        };
      }

      const data = await res.json();
      const acks = data.acknowledgments || [];

      const acknowledgedIds: string[] = [];
      const failedIds: string[] = [];

      for (const ack of acks) {
        if (ack.status === 'ACCEPTED' || ack.status === 'DUPLICATE') {
          acknowledgedIds.push(ack.event_id);
        } else {
          failedIds.push(ack.event_id);
        }
      }

      // Remove ACCEPTED and DUPLICATE records from outbox
      ExtensionTelemetryOutbox.removeAcknowledged(acknowledgedIds);
      ExtensionTelemetryOutbox.incrementAttempts(failedIds);

      return {
        success: true,
        acceptedCount: data.accepted_count || 0,
        duplicateCount: data.duplicate_count || 0,
        rejectedCount: data.rejected_count || 0
      };
    } catch (err: any) {
      ExtensionTelemetryOutbox.incrementAttempts(events.map((e) => e.event_id));
      return {
        success: false,
        acceptedCount: 0,
        duplicateCount: 0,
        rejectedCount: events.length,
        error: err.message
      };
    }
  }
}
