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
import type { PoolClient } from 'pg';

import { isSafeTenantId } from './requestIdentity.js';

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
