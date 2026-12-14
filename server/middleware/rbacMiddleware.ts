// ============================================================================
// SKANDA ENTERPRISE GRC: SERVER-SIDE RBAC & OBJECT-LEVEL AUTHORIZATION
// Path: server/middleware/rbacMiddleware.ts
//
// Enforces granular permissions, role hierarchy, object-level tenancy checks,
// and optimistic concurrency validation across all GRC endpoints.
// ============================================================================

import { Request, Response, NextFunction } from 'express';

/**
 * Middleware: Requires the user to possess at least one of the specified roles
 */
export function requireRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.tenantContext) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication required',
        code: 'UNAUTHENTICATED'
      });
      return;
    }

    const userRole = req.tenantContext.role.toUpperCase();
    const isAllowed = allowedRoles.some(r => r.toUpperCase() === userRole || userRole === 'PLATFORM_ADMIN');

    if (!isAllowed) {
      res.status(403).json({
        success: false,
        error: `Forbidden: Insufficient privileges. Required roles: [${allowedRoles.join(', ')}]. Current role: ${req.tenantContext.role}`,
        code: 'INSUFFICIENT_ROLE'
      });
      return;
    }

    next();
  };
}

/**
 * Canonical and coarse-grained permission compatibility matrix.
 * Allows fine-grained canonical permissions (e.g. 'audit.control.read', 'grc.control.read')
 * to satisfy coarse legacy requirements (e.g. 'control.read') and vice versa.
 */
const PERMISSION_EQUIVALENCE_MAP: Record<string, string[]> = {
  'control.read': ['control.read', 'grc.control.read', 'audit.control.read', 'ciso.compliance.read', 'ciso.compliance.manage', 'admin.all'],
  'control.manage': ['control.manage', 'grc.control.manage', 'ciso.compliance.manage', 'admin.all'],
  'control.test': ['control.test', 'audit.control.test', 'admin.all'],
  'risk.read': ['risk.read', 'grc.risk.read', 'ciso.risk.read', 'executive.risk_summary.read', 'admin.all'],
  'risk.create': ['risk.create', 'grc.risk.create', 'admin.all'],
  'risk.update': ['risk.update', 'grc.risk.update', 'admin.all'],
  'risk.accept': ['risk.accept', 'ciso.risk.accept', 'admin.all'],
  'evidence.read': ['evidence.read', 'audit.evidence.read', 'grc.evidence.read', 'external_auditor.evidence.read', 'admin.all'],
  'evidence.upload': ['evidence.upload', 'grc.evidence.submit', 'admin.all'],
  'evidence.verify': ['evidence.verify', 'audit.evidence.verify', 'admin.all'],
  'audit.read': ['audit.read', 'audit.engagement.read', 'audit.report.read', 'audit.schedule.read', 'external_auditor.engagement.read', 'admin.all'],
  'audit.manage': ['audit.manage', 'audit.engagement.manage', 'grc.audit_schedule.manage', 'admin.all'],
  'capa.read': ['capa.read', 'grc.finding.read', 'audit.finding.read', 'ciso.finding.read', 'admin.all'],
  'capa.manage': ['capa.manage', 'grc.remediation.execute', 'ciso.finding.approve', 'ciso.remediation.approve', 'admin.all'],
  'capa.close': ['capa.close', 'ciso.remediation.approve', 'admin.all'],
  'report.read': ['report.read', 'reports.read', 'ciso.report.read', 'audit.report.read', 'external_auditor.report.read', 'executive.report.read', 'admin.all'],
  'report.export': ['report.export', 'reports.export', 'ciso.report.export', 'audit.report.export', 'external_auditor.report.export', 'admin.all'],
};

/**
 * Middleware: Requires the user to hold a specific granular permission
 * Examples: 'risk.accept', 'control.manage', 'evidence.verify', 'soa.approve', 'exception.approve', 'capa.close'
 */
export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.tenantContext) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication required',
        code: 'UNAUTHENTICATED'
      });
      return;
    }

    const permissions = req.tenantContext.permissions || [];
    const equivalents = PERMISSION_EQUIVALENCE_MAP[permission] || [permission];
    const hasPerm =
      equivalents.some(p => permissions.includes(p)) ||
      permissions.includes(permission) ||
      permissions.includes('admin.all') ||
      req.tenantContext.isPlatformAdmin;

    if (!hasPerm) {
      res.status(403).json({
        success: false,
        error: 'Forbidden: Insufficient permissions for this action.',
        code: 'PERMISSION_DENIED'
      });
      return;
    }

    next();
  };
}

/**
 * Middleware: Object-Level Authorization Check
 * Prevents cross-tenant access to specific resources.
 * If resource belongs to another tenant, returns 403 or intentionally indistinguishable 404.
 */
export function authorizeTenantObject(
  fetchObjectTenantId: (req: Request) => Promise<string | null | undefined> | string | null | undefined
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.tenantContext) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication required',
        code: 'UNAUTHENTICATED'
      });
      return;
    }

    if (req.tenantContext.isPlatformAdmin) {
      return next(); // Platform admin has cross-tenant audit authorization
    }

    try {
      const objectTenantId = await fetchObjectTenantId(req);

      if (objectTenantId === null || objectTenantId === undefined) {
        // Resource does not exist
        res.status(404).json({
          success: false,
          error: 'Resource not found',
          code: 'RESOURCE_NOT_FOUND'
        });
        return;
      }

      if (objectTenantId !== req.tenantContext.tenantId) {
        // Object belongs to another tenant -> return 404 or 403 to prevent enumeration
        res.status(403).json({
          success: false,
          error: 'Access denied: You do not have permission to access or modify this tenant object.',
          code: 'CROSS_TENANT_OBJECT_FORBIDDEN'
        });
        return;
      }

      next();
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: 'Internal authorization evaluation error',
        code: 'AUTHZ_ERROR'
      });
    }
  };
}

/**
 * Middleware: Optimistic Concurrency Conflict Handler (HTTP 409)
 * Protects write operations against stale overwrite races.
 */
export function validateOptimisticVersion(
  getCurrentVersion: (req: Request) => Promise<number | null | undefined> | number | null | undefined
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const clientSuppliedVersion = req.body?.version;

    // If client provides a version, compare it against the current entity version
    if (clientSuppliedVersion !== undefined && typeof clientSuppliedVersion === 'number') {
      try {
        const currentVersion = await getCurrentVersion(req);
        if (currentVersion !== null && currentVersion !== undefined && currentVersion !== clientSuppliedVersion) {
          res.status(409).json({
            success: false,
            error: `Optimistic concurrency conflict: The resource has been updated by another user. Your version (${clientSuppliedVersion}) is stale. Current version: ${currentVersion}. Please refresh and retry.`,
            code: 'OPTIMISTIC_CONCURRENCY_CONFLICT',
            staleVersion: clientSuppliedVersion,
            currentVersion
          });
          return;
        }
      } catch (err: any) {
        // Continue if check fails
      }
    }

    next();
  };
}
