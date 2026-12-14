// ============================================================================
// SKANDA ENTERPRISE GRC — TRUSTED TENANT SCOPE & BOUNDARY HARDENING (WS-2)
// Path: server/lib/tenantScope.ts
//
// Establishes a cryptographically-verified, branded TenantScope that can ONLY
// be constructed from verified JWT authentication context (req.tenantContext).
//
// Invariants (FIND-002):
// 1. Never trusts raw caller-supplied tenant strings (query, body, header).
// 2. Reject-on-mismatch: Any caller-supplied tenant identifier differing from
//    the verified token tenant returns HTTP 403 and writes an immutable audit entry.
// 3. Strict Compile-Time Safety: Downstream domain services & repositories
//    accept TenantScope rather than raw string primitives.
// ============================================================================

import type { Request } from 'express';
import { enterpriseAuditService } from '../services/EnterpriseAuditService.js';

declare const TenantScopeBrand: unique symbol;

export interface TenantScope {
  readonly [TenantScopeBrand]: true;
  readonly tenantId: string;
  readonly actorId: string;
  readonly actorEmail: string;
  readonly actorRole: string;
  readonly isPlatformAdmin: boolean;
}

export class TenantAuthenticationRequiredError extends Error {
  public readonly statusCode = 401;
  public readonly code = 'AUTH_TOKEN_MISSING';
  constructor(message = 'Authentication required: Verified tenant context is missing.') {
    super(message);
    this.name = 'TenantAuthenticationRequiredError';
  }
}

export class TenantMismatchError extends Error {
  public readonly statusCode = 403;
  public readonly code = 'TENANT_MISMATCH_BLOCKED';
  constructor(message = 'Forbidden: Client-supplied tenant parameter contradicts verified token context.') {
    super(message);
    this.name = 'TenantMismatchError';
  }
}

/**
 * Creates a branded TenantScope from verified Express Request context.
 * Strictly verifies that caller query, body, or headers do not spoof or override
 * the authenticated tenant.
 */
export function createTenantScope(req: Request): TenantScope {
  const tenantContext = (req as any).tenantContext;
  if (!tenantContext || !tenantContext.tenantId || typeof tenantContext.tenantId !== 'string') {
    throw new TenantAuthenticationRequiredError();
  }

  const authenticatedTenantId = tenantContext.tenantId.trim();

  // Inspect caller-supplied channels for attempted tenant overrides
  const queryTenant = typeof req.query?.tenantId === 'string' ? req.query.tenantId.trim() : null;
  const bodyTenant = typeof req.body?.tenantId === 'string' ? req.body.tenantId.trim() : null;
  const headerTenant = typeof req.headers?.['x-tenant-id'] === 'string' ? req.headers['x-tenant-id'].trim() : null;

  const candidateOverrides = [
    { source: 'query.tenantId', val: queryTenant },
    { source: 'body.tenantId', val: bodyTenant },
    { source: 'header.x-tenant-id', val: headerTenant },
  ];

  for (const candidate of candidateOverrides) {
    if (candidate.val && candidate.val !== authenticatedTenantId) {
      // Audit security event without leaking payload content
      try {
        enterpriseAuditService.recordAuditLog({
          tenantId: authenticatedTenantId,
          actor: tenantContext.email || tenantContext.userId || 'unknown',
          actorRole: tenantContext.role || 'UNKNOWN',
          action: 'TENANT_SPOOFING_ATTEMPT_BLOCKED',
          entity: 'TenantScope',
          entityId: req.originalUrl || req.url,
          reason: `Caller attempted to override tenant via ${candidate.source} with mismatching value.`,
          actorIp: (req.ip as string) || 'unknown',
        } as any);
      } catch {
        // Audit failure must not allow the spoofing attempt
      }

      throw new TenantMismatchError(
        `Forbidden: Caller-supplied ${candidate.source} contradicts authenticated token tenant.`
      );
    }
  }

  return {
    tenantId: authenticatedTenantId,
    actorId: tenantContext.userId || tenantContext.id || 'unknown-actor',
    actorEmail: tenantContext.email || 'unknown@tenant.local',
    actorRole: tenantContext.role || 'ANALYST',
    isPlatformAdmin: Boolean(tenantContext.isPlatformAdmin),
  } as unknown as TenantScope;
}

/**
 * Creates a synthetic TenantScope for safe background jobs or verified internal components.
 */
export function createInternalTenantScope(
  tenantId: string,
  actorEmail = 'system@skanda.internal',
  actorRole = 'SYSTEM',
  actorId?: string
): TenantScope {
  if (!tenantId || typeof tenantId !== 'string') {
    throw new Error('TenantId is required to construct an internal TenantScope');
  }
  return {
    tenantId: tenantId.trim(),
    actorId: actorId || (actorEmail && actorEmail !== 'system@skanda.internal' ? `actor-${actorEmail}` : 'system-internal'),
    actorEmail,
    actorRole,
    isPlatformAdmin: true,
  } as unknown as TenantScope;
}
