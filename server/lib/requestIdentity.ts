// ============================================================================
// Request identity helpers (architecture findings F-03, F-05, F-07)
// ----------------------------------------------------------------------------
// When the request carries a verified token, the tenant and the acting user
// come ONLY from that token (req.tenantContext). Client-supplied headers,
// query strings and body fields are ignored. The legacy fallback is kept for
// local development without sign-in, where tenantContext is absent.
// ============================================================================
import type { Request } from 'express';

const SAFE_ID = /^[A-Za-z0-9_.-]{1,128}$/;

export function isSafeTenantId(value: unknown): value is string {
  return typeof value === 'string' && SAFE_ID.test(value) && !value.includes('..');
}

export function resolveTenantId(req: Request, legacyFallback: () => string | undefined): string | undefined {
  const fromToken = req.tenantContext?.tenantId;
  if (fromToken) return fromToken;
  const legacy = legacyFallback();
  return isSafeTenantId(legacy) ? legacy : undefined;
}

export function resolveActor(req: Request, legacyFallback: () => string): string {
  const ctx = req.tenantContext;
  if (ctx) return ctx.email || ctx.userId;
  return legacyFallback();
}
