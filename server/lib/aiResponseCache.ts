// ============================================================================
// Tenant-scoped in-memory AI response cache (Gate 3b-1, G-10 / G-18)
// Path: server/lib/aiResponseCache.ts
//
// Every AI response is cached under a SHA-256 of (tenantId, model, feature,
// normalised request). A key without a tenant scope is never written and is
// always a cache MISS, so a response produced for one tenant can never be
// served to another — including entries written by the pre-3b-1 format, whose
// keys are human-readable strings rather than 64 hex characters.
//
// The cache stays in memory: no store, no persistence, no new dependency.
// ============================================================================
import crypto from 'crypto';

export interface AiCacheValue {
  text: string;
  candidates?: any[];
  modelUsed: string;
}

interface AiCacheItem {
  data: AiCacheValue;
  expiresAt: number;
}

const AI_RESPONSE_CACHE = new Map<string, AiCacheItem>();

/** A tenant-scoped key is exactly a SHA-256 hex digest. Anything else is not ours. */
const TENANT_SCOPED_KEY = /^[a-f0-9]{64}$/;

export function isTenantScopedAiCacheKey(key: unknown): key is string {
  return typeof key === 'string' && TENANT_SCOPED_KEY.test(key);
}

/**
 * Builds the cache key for one tenant. Returns null when the tenant is absent,
 * which the caller must treat as "skip the cache entirely".
 */
export function buildTenantScopedAiCacheKey(tenantId: string | undefined | null, material: unknown): string | null {
  if (!tenantId || typeof tenantId !== 'string') return null;
  return crypto
    .createHash('sha256')
    .update(JSON.stringify([tenantId, material ?? null]))
    .digest('hex');
}

/** Returns null for a missing key, an expired entry, or a tenant-less (legacy) key. */
export function getCachedAiResponse(cacheKey: string | undefined | null): AiCacheValue | null {
  if (!isTenantScopedAiCacheKey(cacheKey)) return null;
  const item = AI_RESPONSE_CACHE.get(cacheKey);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    AI_RESPONSE_CACHE.delete(cacheKey);
    return null;
  }
  return item.data;
}

/** Never writes under a tenant-less key: a legacy caller cannot create an entry. */
export function setCachedAiResponse(
  cacheKey: string | undefined | null,
  data: AiCacheValue,
  ttlMs: number = 30 * 60 * 1000
): void {
  if (!isTenantScopedAiCacheKey(cacheKey)) return;
  if (AI_RESPONSE_CACHE.size > 300) {
    const now = Date.now();
    for (const [k, v] of AI_RESPONSE_CACHE.entries()) {
      if (now > v.expiresAt) AI_RESPONSE_CACHE.delete(k);
    }
  }
  AI_RESPONSE_CACHE.set(cacheKey, { data, expiresAt: Date.now() + ttlMs });
}

export function getAiResponseCacheSize(): number {
  return AI_RESPONSE_CACHE.size;
}

/** Test helper — never called from application code paths. */
export function resetAiResponseCacheForTests(): void {
  AI_RESPONSE_CACHE.clear();
}
