// ============================================================================
// AI assistant access guard (Gate 3b-1, G-10)
// Path: server/middleware/aiAccess.ts
//
// Router-level authentication for every AI route, independent of the global
// API gate (which is OFF outside production, server.ts:147-164). The tenant
// always comes from the verified token (req.tenantContext), never from the
// body, query or headers. A body `tenantId` that contradicts the token is
// refused with 403 and written to the audit ledger.
// ============================================================================
import type { Request, Response, NextFunction } from 'express';
import { authenticateTenant } from './authMiddleware.js';
import { getPermissionsForRole, PERMISSIONS } from '../rbac/permissions.js';
// Gate 3b-2 (WS-4): the mismatch guard has ONE implementation, in tenantGuard.
import { rejectTenantMismatch } from '../lib/tenantGuard.js';

export const AI_ASSISTANT_PERMISSION = PERMISSIONS.AI_ASSISTANT_USE;

/**
 * Requires the AI assistant permission. Fail-closed: no verified tenant context
 * is a 401, never an implicit allow. Grants the permission when the token
 * carries it, when the role's canonical permission set carries it (every
 * canonical role does — see ROLE_PERMISSIONS), or for a platform admin.
 */
export function requireAiAssistantPermission(req: Request, res: Response, next: NextFunction): void {
  const ctx = req.tenantContext;
  if (!ctx || !ctx.tenantId) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: verified token required for AI routes',
      code: 'AUTH_TOKEN_MISSING'
    });
    return;
  }

  const held = ctx.permissions || [];
  const allowed =
    ctx.isPlatformAdmin === true ||
    held.includes('admin.all') ||
    held.includes(AI_ASSISTANT_PERMISSION) ||
    getPermissionsForRole(ctx.role || '').includes(PERMISSIONS.AI_ASSISTANT_USE);

  if (!allowed) {
    res.status(403).json({
      success: false,
      error: `Forbidden: Missing required permission ${AI_ASSISTANT_PERMISSION}`,
      code: 'INSUFFICIENT_PERMISSIONS'
    });
    return;
  }

  next();
}

/**
 * Refuses a body tenant that contradicts the token tenant (AI routes). Behaviour is
 * unchanged from Gate 3b-1; the implementation now lives in server/lib/tenantGuard.ts
 * so the legacy routers and the AI routes share one guard instead of two copies.
 * Headers are already rejected by authenticateTenant.
 */
export const rejectBodyTenantMismatch = rejectTenantMismatch({
  action: 'AI_ROUTE_TENANT_MISMATCH_BLOCKED',
  sources: ['body']
});

/** Router-level stack used by every AI router and AI route. */
export const authenticateAiTenant = [authenticateTenant, requireAiAssistantPermission, rejectBodyTenantMismatch];
