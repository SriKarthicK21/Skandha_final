// ============================================================================
// Gate 3b-3 (G-02 / ADR-001) — database tenant guard
// ----------------------------------------------------------------------------
// Two guards, one rule: no tenant, no query.
//
//  1. PostgreSQL: `withTenantScope()` validates the tenant id and issues
//     `set_config('app.tenant_id', $1, true)` inside the caller's transaction so
//     the RLS policies can be evaluated. Validation happens BEFORE the runner is
//     invoked, so an invalid tenant acquires no connection and runs no SQL.
//
//  2. SQLite (local default backend): `requireTenantId()` / `tenantScopedQuery()`
//     / `assertRowTenant()` make the explicit `WHERE tenant_id = ?` predicate
//     mandatory and parameterised. SQLite has no RLS, so the predicate IS the
//     control on that backend (documented limitation, not a claim of parity).
//
// Deliberately no dialect abstraction: repositories own their SQL; these helpers
// only make forgetting the tenant impossible.
// ============================================================================
import type { Request, Response, NextFunction } from 'express';
import type { PoolClient } from 'pg';

import { isSafeTenantId } from './requestIdentity.js';
import { enterpriseAuditService } from '../services/EnterpriseAuditService.js';

export type TenantGuardCode =
  | 'TENANT_REQUIRED'
  | 'TENANT_MISMATCH'
  | 'TENANT_PREDICATE_MISSING';

export class TenantGuardError extends Error {
  public readonly code: TenantGuardCode;

  constructor(code: TenantGuardCode, message: string) {
    super(message);
    this.name = 'TenantGuardError';
    this.code = code;
  }
}

/**
 * The single validation point. Accepts anything and returns a safe tenant id or
 * throws — never returns undefined, never falls back to a default tenant.
 */
export function requireTenantId(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    throw new TenantGuardError(
      'TENANT_REQUIRED',
      'A tenant id is required for this query. Tenant identity comes from the verified token, never from a default.'
    );
  }
  if (!isSafeTenantId(value)) {
    throw new TenantGuardError(
      'TENANT_REQUIRED',
      'The supplied tenant id is not a safe identifier (allowed: letters, digits, dot, underscore, hyphen; max 128).'
    );
  }
  return value;
}

/** Thrown when a row loaded from the database belongs to a different tenant. */
export function assertRowTenant(row: Record<string, any> | null | undefined, tenantId: unknown): void {
  const expected = requireTenantId(tenantId);
  if (!row) return;
  const actual = (row as any).tenant_id ?? (row as any).tenantId;
  if (actual === undefined || actual === null) {
    throw new TenantGuardError(
      'TENANT_MISMATCH',
      'Refusing to use a tenant-owned row that carries no tenant_id.'
    );
  }
  if (actual !== expected) {
    throw new TenantGuardError('TENANT_MISMATCH', 'Refusing to return a row owned by another tenant.');
  }
}

/**
 * Appends the mandatory, parameterised tenant predicate to a SELECT/UPDATE/DELETE.
 * The tenant is always bound as a parameter — never string-interpolated.
 * Throws if the SQL already contains a tenant predicate (double-filtering hides
 * bugs) or if no tenant was supplied.
 */
export function tenantScopedQuery(
  tenantId: unknown,
  sql: string,
  params: unknown[] = []
): { sql: string; params: unknown[] } {
  const tenant = requireTenantId(tenantId);
  if (/\btenant_id\s*=/i.test(sql)) {
    throw new TenantGuardError(
      'TENANT_PREDICATE_MISSING',
      'The statement already filters on tenant_id; pass the raw statement to tenantScopedQuery only once.'
    );
  }
  const hasWhere = /\bwhere\b/i.test(sql);
  const clause = hasWhere ? ' AND tenant_id = ?' : ' WHERE tenant_id = ?';
  // Tenant first in the parameter list so a caller appending params cannot shift it.
  return { sql: `${sql}${clause}`, params: [tenant, ...params] };
}

/**
 * Gate 3b-2 (WS-4): the ONE tenant-mismatch guard. Refuses a request whose body,
 * query or header carries a tenant that contradicts the verified token, and writes
 * an audit event. The token tenant always wins; a contradiction is an explicit 403,
 * never a silent downgrade.
 *
 * Configured as a factory so each surface keeps its own audit action name and the
 * set of sources it can actually receive (the AI routes only accept a body field;
 * headers and query strings are already refused by authenticateTenant).
 */
export function rejectTenantMismatch(options: {
  action?: string;
  sources?: Array<'body' | 'query' | 'header'>;
} = {}) {
  const { action = 'TENANT_MISMATCH_BLOCKED', sources = ['body', 'query', 'header'] } = options;

  return function tenantMismatchGuard(req: Request, res: Response, next: NextFunction): void {
    const ctx = req.tenantContext;
    if (!ctx || !ctx.tenantId) {
      res.status(401).json({ success: false, error: 'Unauthorized: verified token required', code: 'AUTH_TOKEN_MISSING' });
      return;
    }

    const candidates: Array<{ source: string; value: unknown }> = [];
    if (sources.includes('body')) {
      candidates.push({
        source: 'body',
        value: req.body && typeof req.body === 'object' ? (req.body as any).tenantId : undefined,
      });
    }
    if (sources.includes('query')) {
      candidates.push({ source: 'query', value: (req.query as any)?.tenantId });
    }
    if (sources.includes('header')) {
      candidates.push({ source: 'header', value: req.headers['x-tenant-id'] });
    }

    const offending = candidates.find(
      (c) => typeof c.value === 'string' && (c.value as string).length > 0 && c.value !== ctx.tenantId
    );

    if (offending) {
      try {
        enterpriseAuditService.recordAuditLog({
          tenantId: ctx.tenantId,
          actor: ctx.email || ctx.userId || 'unknown',
          actorRole: ctx.role || 'UNKNOWN',
          action,
          entity: 'TenantBoundary',
          entityId: req.originalUrl || req.path,
          reason: `Request ${offending.source} carried a tenant that differs from the authenticated token tenant; request refused.`,
          actorIp: (req.ip as string) || 'unknown',
        } as any);
      } catch {
        // Audit failures must never widen access: the 403 below still applies.
      }
      res.status(403).json({
        success: false,
        error: 'Forbidden: the tenant in the request does not match the authenticated tenant',
        code: 'TENANT_MISMATCH_BLOCKED',
      });
      return;
    }

    next();
  };
}

/**
 * Runs a callback inside a transaction whose session carries the tenant, using
 * the supplied transaction runner (the facade's own withTransaction in
 * production, a fake client in tests). Validation precedes the runner call.
 */
export async function withTenantScope<T>(
  tenantId: string,
  callback: (client: PoolClient) => Promise<T>,
  runner: (scoped: (client: PoolClient) => Promise<T>) => Promise<T>
): Promise<T> {
  const tenant = requireTenantId(tenantId);

  return runner(async (client) => {
    await client.query(
      "SELECT set_config('app.tenant_id', $1, true), set_config('app.current_tenant_id', $1, true)",
      [tenant]
    );
    return callback(client);
  });
}
