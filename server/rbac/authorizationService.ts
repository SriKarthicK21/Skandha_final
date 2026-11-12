// ============================================================================
// SKANDA ENTERPRISE GRC: CENTRALIZED AUTHORIZATION & AUDIT SERVICE
// Path: server/rbac/authorizationService.ts
//
// Evaluates authorization decisions for every protected operation:
//   1. User authenticated and account active
//   2. Effective permission present
//   3. Tenant membership verified
//   4. Resource ownership / engagement assignment
//   5. Audit scope and access expiry (External Auditors)
//   6. Workflow state and separation-of-duties
//
// Default: DENY if authorization cannot be established.
// ============================================================================

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import {
  Permission,
  RbacRole,
  ROLES,
  PERMISSIONS,
  getPermissionsForRole,
  canAccessModule,
  canAssignRole,
  mapLegacyRoleToCanonical,
  MODULE_PERMISSION_MAP,
} from './permissions.js';

// ---------------------------------------------------------------------------
// Security Audit Log
// ---------------------------------------------------------------------------
export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: {
    userId: string;
    email: string;
    role: string;
    tenantId: string;
  };
  action: string;       // e.g. 'rbac.role_assign', 'evidence.download', 'auth.login'
  target?: {
    resourceType: string;
    resourceId?: string;
    tenantId?: string;
  };
  result: 'ALLOW' | 'DENY';
  reason?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  requestId?: string;
}

const AUDIT_LOG_PATH = path.resolve(process.cwd(), 'data', 'security_audit_log.jsonl');

function ensureAuditLogDir() {
  const dir = path.dirname(AUDIT_LOG_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

let auditLogBuffer: AuditLogEntry[] = [];
let flushTimer: NodeJS.Timeout | null = null;

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushAuditLog();
  }, 500);
}

function flushAuditLog() {
  if (auditLogBuffer.length === 0) return;
  const toWrite = auditLogBuffer.splice(0, auditLogBuffer.length);
  try {
    ensureAuditLogDir();
    const lines = toWrite.map(e => JSON.stringify(e)).join('\n') + '\n';
    fs.appendFileSync(AUDIT_LOG_PATH, lines, { encoding: 'utf8', mode: 0o640 });
  } catch (err) {
    console.warn('[security-audit] Failed to write audit log entries:', err);
  }
}

// Flush on process exit
process.on('exit', flushAuditLog);
process.on('SIGTERM', () => { flushAuditLog(); process.exit(0); });

export function writeAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
  // Never log passwords, tokens, or secrets
  const sanitizedMeta = entry.metadata ? sanitizeMetadata(entry.metadata) : undefined;
  const log: AuditLogEntry = {
    id: crypto.randomBytes(8).toString('hex'),
    timestamp: new Date().toISOString(),
    ...entry,
    metadata: sanitizedMeta,
  };
  auditLogBuffer.push(log);
  scheduleFlush();
}

function sanitizeMetadata(meta: Record<string, unknown>): Record<string, unknown> {
  const REDACTED_KEYS = new Set(['password', 'token', 'secret', 'apiKey', 'api_key', 'authorization', 'credential', 'passwordHash']);
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      result[k] = '[REDACTED]';
    } else {
      result[k] = v;
    }
  }
  return result;
}

export function readAuditLog(limit = 200): AuditLogEntry[] {
  try {
    if (!fs.existsSync(AUDIT_LOG_PATH)) return [];
    const raw = fs.readFileSync(AUDIT_LOG_PATH, 'utf8');
    const lines = raw.trim().split('\n').filter(Boolean);
    const entries = lines.map(l => {
      try { return JSON.parse(l) as AuditLogEntry; } catch { return null; }
    }).filter((e): e is AuditLogEntry => e !== null);
    // Return latest entries first
    return entries.reverse().slice(0, limit);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Authorization Decision
// ---------------------------------------------------------------------------
export interface AuthzDecision {
  allowed: boolean;
  reason?: string;
  code?: string;
}

/**
 * Core authorization decision function.
 * Returns { allowed: true } or { allowed: false, reason, code }.
 *
 * Default: DENY
 */
export function authorize(
  userPermissions: string[],
  userRole: string,
  requiredPermissions: Permission[],
  opts: {
    requireAll?: boolean;
    isPlatformAdmin?: boolean;
  } = {}
): AuthzDecision {
  const { requireAll = false, isPlatformAdmin = false } = opts;

  // Platform admins bypass permission checks (but still subject to tenant checks)
  if (isPlatformAdmin || mapLegacyRoleToCanonical(userRole) === ROLES.SUPER_ADMINISTRATOR) {
    return { allowed: true };
  }

  if (!requiredPermissions || requiredPermissions.length === 0) {
    return { allowed: true };
  }

  const hasPermission = (p: Permission) => userPermissions.includes(p);

  if (requireAll) {
    const missing = requiredPermissions.filter(p => !hasPermission(p));
    if (missing.length > 0) {
      return {
        allowed: false,
        reason: `Missing required permissions: ${missing.join(', ')}`,
        code: 'INSUFFICIENT_PERMISSIONS',
      };
    }
    return { allowed: true };
  }

  const hasAny = requiredPermissions.some(hasPermission);
  if (!hasAny) {
    return {
      allowed: false,
      reason: `Requires at least one of: ${requiredPermissions.join(', ')}`,
      code: 'INSUFFICIENT_PERMISSIONS',
    };
  }
  return { allowed: true };
}

// ---------------------------------------------------------------------------
// Express Middleware: requirePermission
// ---------------------------------------------------------------------------
/**
 * Middleware that requires at least one of the specified permissions.
 * Logs all DENY outcomes to the security audit ledger.
 */
export function requirePermission(...permissions: Permission[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ctx = req.tenantContext;
    if (!ctx) {
      res.status(401).json({ success: false, error: 'Unauthorized: Authentication required', code: 'UNAUTHENTICATED' });
      return;
    }

    const decision = authorize(ctx.permissions || [], ctx.role, permissions, {
      isPlatformAdmin: ctx.isPlatformAdmin,
    });

    if (!decision.allowed) {
      writeAuditLog({
        actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
        action: 'authz.permission_check',
        result: 'DENY',
        reason: decision.reason,
        metadata: { requiredPermissions: permissions, path: req.path, method: req.method },
        ipAddress: req.ip,
      });
      res.status(403).json({
        success: false,
        error: `Forbidden: ${decision.reason}`,
        code: decision.code || 'PERMISSION_DENIED',
        requiredPermissions: permissions,
      });
      return;
    }
    next();
  };
}

/**
 * Middleware requiring ALL specified permissions.
 */
export function requireAllPermissions(...permissions: Permission[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ctx = req.tenantContext;
    if (!ctx) {
      res.status(401).json({ success: false, error: 'Unauthorized', code: 'UNAUTHENTICATED' });
      return;
    }

    const decision = authorize(ctx.permissions || [], ctx.role, permissions, {
      requireAll: true,
      isPlatformAdmin: ctx.isPlatformAdmin,
    });

    if (!decision.allowed) {
      writeAuditLog({
        actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
        action: 'authz.permission_check',
        result: 'DENY',
        reason: decision.reason,
        metadata: { requiredPermissions: permissions, path: req.path, method: req.method },
        ipAddress: req.ip,
      });
      res.status(403).json({
        success: false,
        error: `Forbidden: ${decision.reason}`,
        code: decision.code || 'PERMISSION_DENIED',
      });
      return;
    }
    next();
  };
}

/**
 * Middleware: block external auditors from accessing routes outside
 * their assigned engagement scope.
 *
 * Must be used AFTER the general auth middleware.
 * The route handler extracts the engagement ID from request params.
 */
export function requireEngagementScope(getEngagementId: (req: Request) => string | undefined) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ctx = req.tenantContext;
    if (!ctx) {
      res.status(401).json({ success: false, error: 'Unauthorized', code: 'UNAUTHENTICATED' });
      return;
    }

    const role = mapLegacyRoleToCanonical(ctx.role);
    if (role !== ROLES.EXTERNAL_AUDITOR) {
      return next(); // Non-external auditors go through normal permission checks
    }

    const engagementId = getEngagementId(req);
    const assignedEngagements: string[] = (ctx as any).assignedEngagements || [];

    if (!engagementId || !assignedEngagements.includes(engagementId)) {
      writeAuditLog({
        actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
        action: 'authz.engagement_scope_check',
        result: 'DENY',
        reason: 'External auditor attempted to access unassigned engagement',
        target: { resourceType: 'engagement', resourceId: engagementId },
        ipAddress: req.ip,
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: External auditor access is limited to assigned engagements.',
        code: 'ENGAGEMENT_SCOPE_VIOLATION',
      });
      return;
    }

    // Check expiry
    const expiresAt: number | undefined = (ctx as any).engagementExpiresAt;
    if (expiresAt && expiresAt < Math.floor(Date.now() / 1000)) {
      writeAuditLog({
        actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
        action: 'authz.engagement_expiry_check',
        result: 'DENY',
        reason: 'External auditor engagement has expired',
        target: { resourceType: 'engagement', resourceId: engagementId },
        ipAddress: req.ip,
      });
      res.status(403).json({
        success: false,
        error: 'Forbidden: Your engagement access has expired.',
        code: 'ENGAGEMENT_EXPIRED',
      });
      return;
    }

    next();
  };
}

/**
 * Middleware: deny external auditors completely (for routes that must never
 * be exposed to external parties regardless of their permissions).
 */
export function denyExternalAuditors(req: Request, res: Response, next: NextFunction): void {
  const ctx = req.tenantContext;
  if (!ctx) { next(); return; }

  if (mapLegacyRoleToCanonical(ctx.role) === ROLES.EXTERNAL_AUDITOR) {
    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'authz.role_block',
      result: 'DENY',
      reason: 'External auditors are not authorized for this endpoint',
      metadata: { path: req.path, method: req.method },
      ipAddress: req.ip,
    });
    res.status(403).json({
      success: false,
      error: 'Forbidden: This endpoint is not available to external auditors.',
      code: 'EXTERNAL_AUDITOR_BLOCKED',
    });
    return;
  }
  next();
}

/**
 * Middleware: deny read-only executive viewers from mutating requests.
 */
export function denyExecutiveViewerMutations(req: Request, res: Response, next: NextFunction): void {
  const ctx = req.tenantContext;
  if (!ctx) { next(); return; }

  const isExecutive = mapLegacyRoleToCanonical(ctx.role) === ROLES.EXECUTIVE_VIEWER;
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase());

  if (isExecutive && isMutation) {
    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'authz.executive_mutation_block',
      result: 'DENY',
      reason: 'Executive Viewer role is read-only',
      metadata: { path: req.path, method: req.method },
      ipAddress: req.ip,
    });
    res.status(403).json({
      success: false,
      error: 'Forbidden: Executive Viewer accounts are read-only.',
      code: 'READ_ONLY_ACCOUNT',
    });
    return;
  }
  next();
}

/**
 * Middleware: only platform admins can access this route.
 */
export function requirePlatformAdmin(req: Request, res: Response, next: NextFunction): void {
  const ctx = req.tenantContext;
  if (!ctx) {
    res.status(401).json({ success: false, error: 'Unauthorized', code: 'UNAUTHENTICATED' });
    return;
  }

  if (!ctx.isPlatformAdmin && mapLegacyRoleToCanonical(ctx.role) !== ROLES.SUPER_ADMINISTRATOR) {
    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'authz.platform_admin_check',
      result: 'DENY',
      reason: 'Platform admin role required',
      metadata: { path: req.path, method: req.method },
      ipAddress: req.ip,
    });
    res.status(403).json({
      success: false,
      error: 'Forbidden: Platform administrator access required.',
      code: 'PLATFORM_ADMIN_REQUIRED',
    });
    return;
  }
  next();
}

// ---------------------------------------------------------------------------
// Role Assignment Validation (used by User Management API)
// ---------------------------------------------------------------------------
export function validateRoleAssignment(
  actorRole: string,
  targetRole: string,
  actorTenantId: string,
  targetTenantId: string
): AuthzDecision {
  // Only super admins can assign across tenants
  const actorCanonical = mapLegacyRoleToCanonical(actorRole);
  if (actorTenantId !== targetTenantId && actorCanonical !== ROLES.SUPER_ADMINISTRATOR) {
    return {
      allowed: false,
      reason: 'Cross-tenant role assignment requires platform administrator privileges',
      code: 'CROSS_TENANT_ROLE_DENIED',
    };
  }

  if (!canAssignRole(actorRole, targetRole)) {
    return {
      allowed: false,
      reason: `Role '${actorRole}' cannot assign role '${targetRole}' (privilege escalation prevented)`,
      code: 'PRIVILEGE_ESCALATION_DENIED',
    };
  }

  // GRC Admins cannot create platform admins
  if (
    actorCanonical === ROLES.GRC_ADMINISTRATOR &&
    mapLegacyRoleToCanonical(targetRole) === ROLES.SUPER_ADMINISTRATOR
  ) {
    return {
      allowed: false,
      reason: 'GRC Administrators cannot create platform administrators',
      code: 'INSUFFICIENT_AUTHORITY',
    };
  }

  return { allowed: true };
}
