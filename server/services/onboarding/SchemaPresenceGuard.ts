// ============================================================================
// SKANDA TENANT ONBOARDING: SCHEMA PRESENCE GUARD (ONB-2)
// Path: server/services/onboarding/SchemaPresenceGuard.ts
//
// Read-only schema verification guard. Inspects the database catalog to verify
// whether all required Onboarding v2 foundation tables exist.
//
// INVARIANT: ZERO AUTO-DDL, ZERO STARTUP CRASHES, FAIL-SAFE TO LEGACY FLOW.
// If tables are missing on the authoritative database, v2 reports itself
// unavailable and the application continues normally without altering schemas.
// ============================================================================

export const REQUIRED_ONBOARDING_TABLES = [
  'onb_sessions',
  'onb_org_profiles',
  'onb_profile_versions',
  'onb_responses',
  'onb_provisioning_jobs',
  'tenant_module_activations',
] as const;

export interface SchemaPresenceReport {
  isAvailable: boolean;
  missingTables: string[];
  presentTables: string[];
  checkedAt: string;
}

export class SchemaPresenceGuard {
  /**
   * Inspects the provided SQLite database connection for the presence of all
   * required Onboarding foundation tables.
   */
  public static checkPresence(db: any): SchemaPresenceReport {
    const checkedAt = new Date().toISOString();
    if (!db || typeof db.prepare !== 'function') {
      return {
        isAvailable: false,
        missingTables: [...REQUIRED_ONBOARDING_TABLES],
        presentTables: [],
        checkedAt,
      };
    }

    try {
      const rows = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name IN (" +
          REQUIRED_ONBOARDING_TABLES.map(() => '?').join(',') +
          ')'
      ).all(...REQUIRED_ONBOARDING_TABLES) as Array<{ name: string }>;

      const presentSet = new Set(rows.map((r) => r.name));
      const presentTables = REQUIRED_ONBOARDING_TABLES.filter((t) => presentSet.has(t));
      const missingTables = REQUIRED_ONBOARDING_TABLES.filter((t) => !presentSet.has(t));

      return {
        isAvailable: missingTables.length === 0,
        missingTables,
        presentTables,
        checkedAt,
      };
    } catch {
      return {
        isAvailable: false,
        missingTables: [...REQUIRED_ONBOARDING_TABLES],
        presentTables: [],
        checkedAt,
      };
    }
  }
}
