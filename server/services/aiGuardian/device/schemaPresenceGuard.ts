// ============================================================================
// SKANDA AI GUARDIAN — DATABASE SCHEMA PRESENCE GUARD
// Path: server/services/aiGuardian/device/schemaPresenceGuard.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-5.4:
// Ensures that if the authoritative database does not contain the proposed
// device registry tables, every endpoint fails closed with HTTP 503
// and an audited unavailable event, preventing runtime crashes.
// ============================================================================

export class DatabaseSchemaUnavailableError extends Error {
  public readonly statusCode = 503;
  public readonly code = 'SERVICE_UNAVAILABLE_SCHEMA_ABSENT';

  constructor(message?: string) {
    super(message || 'Database schema for AI Guardian Device Registry is not deployed. Service fails closed.');
    this.name = 'DatabaseSchemaUnavailableError';
  }
}

export class SchemaPresenceGuard {
  private static cachedResult: boolean | null = null;

  public static resetCache(): void {
    this.cachedResult = null;
  }

  /**
   * Verifies whether `aig_device_registry` exists on the given database handle.
   */
  public static isSchemaPresent(db: any): boolean {
    if (!db) return false;
    try {
      // Check sqlite_master
      const row = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='aig_device_registry'"
      ).get();
      return !!row;
    } catch {
      return false;
    }
  }

  /**
   * Asserts that `aig_device_registry` is present; throws DatabaseSchemaUnavailableError if missing.
   */
  public static assertSchemaPresent(db: any): void {
    if (!this.isSchemaPresent(db)) {
      throw new DatabaseSchemaUnavailableError();
    }
  }
}
