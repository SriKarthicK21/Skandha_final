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
import { enterpriseAuditService } from '../services/EnterpriseAuditService.js';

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
 * Refuses a body/header tenant that contradicts the token tenant. The token
 * tenant always wins; a contradiction is an audited 403 rather than a silent
 * downgrade. Headers are already rejected by authenticateTenant.
 */
export function rejectBodyTenantMismatch(req: Request, res: Response, next: NextFunction): void {
  const ctx = req.tenantContext;
  const bodyTenant = req.body && typeof req.body === 'object' ? (req.body as any).tenantId : undefined;

  if (!ctx || !ctx.tenantId) {
    res.status(401).json({ success: false, error: 'Unauthorized: verified token required', code: 'AUTH_TOKEN_MISSING' });
    return;
  }

  if (typeof bodyTenant === 'string' && bodyTenant.length > 0 && bodyTenant !== ctx.tenantId) {
    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: ctx.tenantId,
        actor: ctx.email || ctx.userId || 'unknown',
        actorRole: ctx.role || 'UNKNOWN',
        action: 'AI_ROUTE_TENANT_MISMATCH_BLOCKED',
        entity: 'AiRoute',
        entityId: req.originalUrl || req.path,
        reason: 'Request body carried a tenant that differs from the authenticated token tenant; request refused.',
        actorIp: (req.ip as string) || 'unknown'
      } as any);
    } catch {
      // Audit failures must never widen access: the 403 below still applies.
    }
    res.status(403).json({
      success: false,
      error: 'Forbidden: body tenant does not match the authenticated tenant',
      code: 'TENANT_MISMATCH_BLOCKED'
    });
    return;
  }

  next();
}

/** Router-level stack used by every AI router and AI route. */
export const authenticateAiTenant = [authenticateTenant, requireAiAssistantPermission, rejectBodyTenantMismatch];
