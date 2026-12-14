// ============================================================================
// SKANDA AI GUARDIAN — POLICY SCHEMA PRESENCE GUARD
// Path: server/services/aiGuardian/policy/schemaPresenceGuard.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-4, WS-6)
// Ensures that if the authoritative database does not contain the proposed
// policy distribution tables, every policy endpoint fails closed with HTTP 503.
// ============================================================================

export class PolicySchemaUnavailableError extends Error {
  public readonly statusCode = 503;
  public readonly code = 'SERVICE_UNAVAILABLE_SCHEMA_ABSENT';

  constructor(message?: string) {
    super(message || 'Database schema for AI Guardian Policy Distribution is not deployed. Service fails closed.');
    this.name = 'PolicySchemaUnavailableError';
  }
}

export class PolicySchemaPresenceGuard {
  private static cachedResult: boolean | null = null;

  public static resetCache(): void {
    this.cachedResult = null;
  }

  /**
   * Verifies whether `aig_policy_packages` and `aig_policy_trust_manifest` exist.
   */
  public static isSchemaPresent(db: any): boolean {
    if (!db) return false;
    try {
      const rowPackages = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='aig_policy_packages'"
      ).get();
      const rowManifest = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='aig_policy_trust_manifest'"
      ).get();
      return !!rowPackages && !!rowManifest;
    } catch {
      return false;
    }
  }

  /**
   * Asserts that policy distribution tables exist; throws PolicySchemaUnavailableError if absent.
   */
  public static assertSchemaPresent(db: any): void {
    if (!this.isSchemaPresent(db)) {
      throw new PolicySchemaUnavailableError();
    }
  }
}
