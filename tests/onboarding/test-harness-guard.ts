// ============================================================================
// SKANDA TENANT ONBOARDING: TEST HARNESS DATABASE GUARD (ONB-2)
// Path: tests/onboarding/test-harness-guard.ts
//
// Invariant Guard: Aborts if any test resolves or opens data/skanda.sqlite.
// Protects the authoritative database from test side-effects and accidental writes.
// ============================================================================

import path from 'path';

export const AUTHORITATIVE_DB_PATH = path.resolve(process.cwd(), 'data', 'skanda.sqlite');

export class HarnessDatabaseGuardError extends Error {
  public readonly code = 'AUTHORITATIVE_DATABASE_ACCESS_BLOCKED';
  constructor(attemptedPath: string) {
    super(`[TEST HARNESS GUARD] CRITICAL: Test execution attempted to access authoritative database: ${attemptedPath}`);
    this.name = 'HarnessDatabaseGuardError';
  }
}

/**
 * Asserts that a target test database path is strictly NOT the authoritative database.
 * Throws HarnessDatabaseGuardError if paths resolve to the same file.
 */
export function assertSafeTestDbPath(targetPath: string): void {
  const resolved = path.resolve(targetPath);
  if (resolved.toLowerCase() === AUTHORITATIVE_DB_PATH.toLowerCase()) {
    throw new HarnessDatabaseGuardError(resolved);
  }
}

/**
 * Verifies that the guard correctly intercepts and throws on authoritative database path.
 */
export function verifyGuardBehavior(): boolean {
  try {
    assertSafeTestDbPath(AUTHORITATIVE_DB_PATH);
    return false; // Guard failed to throw!
  } catch (err: any) {
    return err instanceof HarnessDatabaseGuardError;
  }
}
