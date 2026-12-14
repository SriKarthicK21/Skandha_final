// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — SYNTHETIC TELEMETRY CONTAINMENT (WS-1)
// Path: server/services/aiGuardian/telemetryContainment.ts
//
// Invariant (FIND-001):
// 1. Zero unconditioned boot-time synthetic telemetry generation.
// 2. Fails closed on production, staging, or ambiguous environment classification.
// 3. Strict provenance classification and immutability.
// ============================================================================

export type EnvironmentClassification = 'production' | 'staging' | 'development' | 'test';

export type TelemetryProvenance =
  | 'DEV_FIXTURE'
  | 'TEST_FIXTURE'
  | 'DEMONSTRATION'
  | 'PRODUCTION_TELEMETRY'
  | 'UNKNOWN_LEGACY';

export interface TelemetryContainmentConfig {
  env?: string;
  allowSyntheticTelemetry?: boolean | string;
}

/**
 * Normalizes and classifies the execution environment.
 * Any missing, unknown, or ambiguous environment defaults strictly to 'production' (fail-closed).
 */
export function getEnvironmentClassification(rawEnv?: string): EnvironmentClassification {
  const env = (rawEnv || process.env.SKANDA_ENVIRONMENT || process.env.NODE_ENV || '').toLowerCase().trim();
  if (env === 'test' || env === 'testing') return 'test';
  if (env === 'dev' || env === 'development' || env === 'local') return 'development';
  if (env === 'stage' || env === 'staging' || env === 'uat') return 'staging';
  if (env === 'prod' || env === 'production') return 'production';
  // Missing or unrecognized value fails closed to production
  return 'production';
}

/**
 * Pure evaluation function deciding whether synthetic telemetry generators may start.
 * Invariant: Can ONLY return true in 'development' or 'test' with explicit opt-in.
 */
export function shouldStartSyntheticTelemetry(config?: TelemetryContainmentConfig): boolean {
  const env = getEnvironmentClassification(config?.env);

  // In production or staging, synthetic generators are categorically forbidden
  if (env === 'production' || env === 'staging') {
    return false;
  }

  // In development or test, require explicit opt-in
  const rawOptIn = config?.allowSyntheticTelemetry ?? process.env.START_SYNTHETIC_TELEMETRY;
  const optIn = rawOptIn === true || rawOptIn === 'true' || rawOptIn === '1';

  return optIn;
}

/**
 * Validates whether an incoming telemetry record's provenance is permitted in the current environment.
 * Production environments strictly reject fixture provenance.
 */
export function validateTelemetryProvenance(
  provenance: TelemetryProvenance,
  rawEnv?: string
): { valid: boolean; reason?: string } {
  const env = getEnvironmentClassification(rawEnv);

  if (env === 'production') {
    if (provenance === 'DEV_FIXTURE' || provenance === 'TEST_FIXTURE' || provenance === 'DEMONSTRATION') {
      return {
        valid: false,
        reason: `Production environment rejects fixture telemetry provenance: '${provenance}'`,
      };
    }
  }

  return { valid: true };
}

/**
 * Asserts that an existing event's provenance cannot be modified on update.
 */
export function assertProvenanceImmutable(
  existingProvenance: TelemetryProvenance,
  incomingProvenance: TelemetryProvenance
): void {
  if (existingProvenance !== incomingProvenance) {
    throw new Error(
      `PROVENANCE_IMMUTABLE: Cannot mutate provenance from '${existingProvenance}' to '${incomingProvenance}'`
    );
  }
}

/**
 * Filters telemetry read results: In production, returns only genuine PRODUCTION_TELEMETRY.
 * Legacy unclassified rows are treated as UNKNOWN_LEGACY.
 */
export function filterTelemetryByEnvironment<T extends { provenance?: TelemetryProvenance }>(
  items: T[],
  rawEnv?: string
): T[] {
  const env = getEnvironmentClassification(rawEnv);
  return items.filter((item) => {
    const prov = item.provenance || 'UNKNOWN_LEGACY';
    if (env === 'production') {
      return prov === 'PRODUCTION_TELEMETRY';
    }
    return true;
  });
}
