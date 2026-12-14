// ============================================================================
// SKANDA AI GUARDIAN — TELEMETRY SCHEMA PRESENCE GUARD
// Path: server/services/aiGuardian/telemetry/schemaPresenceGuard.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-5)
// Ensures that if the authoritative database does not contain the proposed
// telemetry tables, every ingestion endpoint fails closed with HTTP 503.
// ============================================================================

export class TelemetrySchemaUnavailableError extends Error {
  public readonly statusCode = 503;
  public readonly code = 'SERVICE_UNAVAILABLE_SCHEMA_ABSENT';

  constructor(message?: string) {
    super(message || 'Database schema for AI Guardian Telemetry Ingestion is not deployed. Ingestion fails closed.');
    this.name = 'TelemetrySchemaUnavailableError';
  }
}

export class TelemetrySchemaPresenceGuard {
  private static cachedResult: boolean | null = null;

  public static resetCache(): void {
    this.cachedResult = null;
  }

  /**
   * Verifies whether `aig_telemetry_events` and `aig_telemetry_deduplication` exist.
   */
  public static isSchemaPresent(db: any): boolean {
    if (!db) return false;
    try {
      const rowEvents = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='aig_telemetry_events'"
      ).get();
      const rowDedup = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='aig_telemetry_deduplication'"
      ).get();
      return !!rowEvents && !!rowDedup;
    } catch {
      return false;
    }
  }

  /**
   * Asserts that telemetry tables exist; throws TelemetrySchemaUnavailableError if absent.
   */
  public static assertSchemaPresent(db: any): void {
    if (!this.isSchemaPresent(db)) {
      throw new TelemetrySchemaUnavailableError();
    }
  }
}
