// ============================================================================
// SKANDA UCME: REQUEST CONTEXT & ACTOR IDENTITY
// Path: server/services/controlMapping/context/RequestContext.ts
//
// Extracts and validates authenticated actor identity and tenant boundary.
// Rejects client-supplied tenant overrides; strictly reads from verified JWT token.
// ============================================================================

import type { Request } from 'express';
import type { TenantSecurityContext } from '../../../middleware/authMiddleware.js';

export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'CISO'
  | 'COMPLIANCE_MANAGER'
  | 'GRC_MANAGER'
  | 'CONTROL_OWNER'
  | 'AUDITOR'
  | 'READ_ONLY';

export type LicenseClass =
  | 'PUBLIC_DOMAIN'
  | 'PERMISSIVE_OPEN'
  | 'RESTRICTED_COMMERCIAL'
  | 'STATUTORY_PROTECTED';

export interface RequestContext {
  userId: string;
  email: string;
  tenantId: string;
  orgId: string;
  role: UserRole;
  permissions: string[];
  isPlatformAdmin: boolean;
  licenceEntitlements: Record<string, boolean>; // e.g., { 'iso-27001-2022': true }
  correlationId: string;
}

export function extractRequestContext(req: Request): RequestContext {
  const security = req.tenantContext as TenantSecurityContext | undefined;
  if (!security || !security.tenantId || !security.userId) {
    throw new Error('AUTH_UNAUTHORIZED: Verified authentication and tenant context are required.');
  }

  // Derive normalized role
  const rawRole = (security.role || 'READ_ONLY').toUpperCase().replace(/\s+/g, '_');
  const role: UserRole = [
    'PLATFORM_ADMIN',
    'CISO',
    'COMPLIANCE_MANAGER',
    'GRC_MANAGER',
    'CONTROL_OWNER',
    'AUDITOR',
    'READ_ONLY'
  ].includes(rawRole) ? (rawRole as UserRole) : 'READ_ONLY';

  // License entitlements attached to tenant
  // In enterprise SaaS, this comes from tenant subscriptions or header flag in dev
  const licenceEntitlements: Record<string, boolean> = {};
  const entitlementHeader = req.headers['x-licence-entitlements'];
  if (typeof entitlementHeader === 'string') {
    entitlementHeader.split(',').map(s => s.trim().toLowerCase()).forEach(id => {
      licenceEntitlements[id] = true;
    });
  }

  return {
    userId: security.userId,
    email: security.email || 'user@skanda.internal',
    tenantId: security.tenantId,
    orgId: security.orgId || 'org_primary',
    role,
    permissions: security.permissions || [],
    isPlatformAdmin: Boolean(security.isPlatformAdmin || role === 'PLATFORM_ADMIN'),
    licenceEntitlements,
    correlationId: (req.headers['x-correlation-id'] as string) || crypto.randomUUID(),
  };
}
