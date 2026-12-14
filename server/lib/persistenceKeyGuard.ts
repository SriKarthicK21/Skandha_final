// ============================================================================
// Gate 3b-2 (WS-5, F-01) — reserved-key guard for /api/persistence/*
// ----------------------------------------------------------------------------
// The persistence API is a single global JSON blob written for one tenant at a
// time. AI Guardian data does not belong in it: it belongs in the tenant-scoped
// stores (and, later, the aig_ tables with RLS). Any key beginning aig_,
// ai_guardian or ai-guardian is refused, at any depth, before anything is written.
//
// Keys only — values are never inspected, logged or returned.
// ============================================================================

export const PERSISTENCE_FORBIDDEN_KEY_PREFIXES = ['aig_', 'ai_guardian', 'ai-guardian'] as const;

/** Depth limit: a pathological payload cannot make this walk the whole heap. */
const MAX_DEPTH = 6;

/**
 * Returns the first reserved key found in `value` (depth-first, object keys only),
 * or null when the payload is acceptable. Arrays are traversed but never indexed as
 * keys.
 */
export function findForbiddenPersistenceKey(value: unknown, depth = 0): string | null {
  if (!value || typeof value !== 'object' || depth > MAX_DEPTH) return null;

  for (const key of Object.keys(value as Record<string, unknown>)) {
    const lower = key.toLowerCase();
    if (PERSISTENCE_FORBIDDEN_KEY_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
      return key;
    }
    const nested = findForbiddenPersistenceKey((value as Record<string, unknown>)[key], depth + 1);
    if (nested) return nested;
  }

  return null;
}
