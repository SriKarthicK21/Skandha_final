// ============================================================================
// Tenant-scoped in-memory AI response cache (Gate 3b-1, G-10 / G-18 / WS-5)
// Path: server/lib/aiResponseCache.ts
//
// Every AI response is cached under a SHA-256 digest.
// WS-5: Length-prefixed canonical encoding: (tenant, purpose, model, version, inputDigest)
// Prevents cross-tenant leakage, cache pollution, and delimiter collision attacks.
// ============================================================================
import crypto from 'crypto';

export interface AiCacheValue {
  text: string;
  candidates?: any[];
  modelUsed: string;
}

interface AiCacheItem {
  tenantId: string;
  data: AiCacheValue;
  expiresAt: number;
}

const AI_RESPONSE_CACHE = new Map<string, AiCacheItem>();
const TENANT_CACHE_KEYS = new Map<string, Set<string>>();
const MAX_ENTRIES_PER_TENANT = 50;

/** A tenant-scoped key is exactly a SHA-256 hex digest. Anything else is not ours. */
const TENANT_SCOPED_KEY = /^[a-f0-9]{64}$/;

export function isTenantScopedAiCacheKey(key: unknown): key is string {
  return typeof key === 'string' && TENANT_SCOPED_KEY.test(key);
}

/**
 * Builds the cache key for one tenant using array serialization (legacy compatibility).
 */
export function buildTenantScopedAiCacheKey(tenantId: string | undefined | null, material: unknown): string | null {
  if (!tenantId || typeof tenantId !== 'string') return null;
  return crypto
    .createHash('sha256')
    .update(JSON.stringify([tenantId.trim(), material ?? null]))
    .digest('hex');
}

/**
 * Canonical length-prefixed AI cache key generator (WS-5 / FIND-008).
 * Encodes: L(tenant):tenant|L(purpose):purpose|L(model):model|L(version):version|L(digest):digest
 * Hashed with SHA-256. Completely immune to delimiter injection or collisions.
 */
export function buildCanonicalAiCacheKey(
  tenantId: string | undefined | null,
  purpose: string,
  model: string,
  version: string,
  inputDigest: string
): string | null {
  if (!tenantId || typeof tenantId !== 'string') return null;
  const t = tenantId.trim();
  const p = (purpose || 'default').trim();
  const m = (model || 'default').trim();
  const v = (version || '1').trim();
  const d = (inputDigest || '').trim();

  const canonicalString = `${t.length}:${t}|${p.length}:${p}|${m.length}:${m}|${v.length}:${v}|${d.length}:${d}`;
  return crypto.createHash('sha256').update(canonicalString).digest('hex');
}

/** Returns null for a missing key, an expired entry, or a tenant-less (legacy) key. */
export function getCachedAiResponse(cacheKey: string | undefined | null): AiCacheValue | null {
  if (!isTenantScopedAiCacheKey(cacheKey)) return null;
  const item = AI_RESPONSE_CACHE.get(cacheKey);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    AI_RESPONSE_CACHE.delete(cacheKey);
    const tenantKeys = TENANT_CACHE_KEYS.get(item.tenantId);
    if (tenantKeys) tenantKeys.delete(cacheKey);
    return null;
  }
  return item.data;
}

/**
 * Sets cached AI response with per-tenant quota enforcement.
 */
export function setCachedAiResponse(
  cacheKey: string | undefined | null,
  data: AiCacheValue,
  ttlMs: number = 30 * 60 * 1000,
  tenantId?: string
): void {
  if (!isTenantScopedAiCacheKey(cacheKey)) return;

  const tId = tenantId || 'default-tenant';
  let tenantKeys = TENANT_CACHE_KEYS.get(tId);
  if (!tenantKeys) {
    tenantKeys = new Set<string>();
    TENANT_CACHE_KEYS.set(tId, tenantKeys);
  }

  // Per-tenant quota enforcement (prevents one tenant from exhausting cache)
  if (tenantKeys.size >= MAX_ENTRIES_PER_TENANT) {
    const oldestKey = tenantKeys.values().next().value;
    if (oldestKey) {
      tenantKeys.delete(oldestKey);
      AI_RESPONSE_CACHE.delete(oldestKey);
    }
  }

  tenantKeys.add(cacheKey);
  AI_RESPONSE_CACHE.set(cacheKey, { tenantId: tId, data, expiresAt: Date.now() + ttlMs });
}

/**
 * Invalidates all cache entries for a specific tenant.
 */
export function invalidateTenantAiCache(tenantId: string): void {
  if (!tenantId) return;
  const keys = TENANT_CACHE_KEYS.get(tenantId);
  if (keys) {
    for (const key of keys) {
      AI_RESPONSE_CACHE.delete(key);
    }
    TENANT_CACHE_KEYS.delete(tenantId);
  }
}

export function getAiResponseCacheSize(): number {
  return AI_RESPONSE_CACHE.size;
}

/** Test helper — never called from application code paths. */
export function resetAiResponseCacheForTests(): void {
  AI_RESPONSE_CACHE.clear();
  TENANT_CACHE_KEYS.clear();
}
