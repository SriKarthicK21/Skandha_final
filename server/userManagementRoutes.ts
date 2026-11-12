// ============================================================================
// SKANDA ENTERPRISE GRC: USER & ACCESS MANAGEMENT API
// Path: server/userManagementRoutes.ts
//
// Provides the Admin → User & Access Management feature:
//   GET    /api/v1/admin/users              - List users (admin+)
//   POST   /api/v1/admin/users/invite       - Invite a new user
//   GET    /api/v1/admin/users/:id          - Get user details + access history
//   PATCH  /api/v1/admin/users/:id/role     - Change user role
//   PATCH  /api/v1/admin/users/:id/suspend  - Suspend account
//   PATCH  /api/v1/admin/users/:id/reinstate- Reinstate account
//   DELETE /api/v1/admin/users/:id          - Revoke access
//   GET    /api/v1/admin/users/:id/history  - Access/permission history
//   POST   /api/v1/admin/users/:id/engagement - Assign audit engagement
//   DELETE /api/v1/admin/users/:id/engagement/:eid - Remove engagement
//   GET    /api/v1/admin/audit-log          - Read security audit log
//   GET    /api/v1/admin/roles              - List available roles + permissions
//
// Authorization: requires admin.users.read at minimum for all list endpoints.
// All role-assignment operations validate privilege escalation.
// ============================================================================

import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import {
  loadUsers,
  saveUsers,
  StoredUser,
  hashPassword,
  revokeAllSessionsForUser,
} from './services/AuthSessionService.js';
import {
  PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
  mapLegacyRoleToCanonical,
  getPermissionsForRole,
} from './rbac/permissions.js';
import {
  requirePermission,
  requirePlatformAdmin,
  denyExternalAuditors,
  validateRoleAssignment,
  writeAuditLog,
  readAuditLog,
} from './rbac/authorizationService.js';

export const userManagementRouter = Router();

// All user management routes require authentication (applied upstream by global gate).
// We add fine-grained permission checks per route.

// ---------------------------------------------------------------------------
// GET /api/v1/admin/roles
// Returns role catalogue for UI dropdowns
// ---------------------------------------------------------------------------
userManagementRouter.get('/roles',
  requirePermission(PERMISSIONS.ADMIN_USERS_READ, PERMISSIONS.GRC_ROLES_ASSIGN),
  (_req: Request, res: Response) => {
    const roles = Object.values(ROLES).map(role => ({
      id: role,
      label: roleLabel(role),
      description: roleDescription(role),
      permissions: ROLE_PERMISSIONS[role] ?? [],
    }));
    res.json({ success: true, data: roles });
  }
);

// ---------------------------------------------------------------------------
// GET /api/v1/admin/users
// ---------------------------------------------------------------------------
userManagementRouter.get('/users',
  requirePermission(PERMISSIONS.ADMIN_USERS_READ),
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const all = loadUsers();

    // Non-platform admins see only their tenant
    const users = ctx.isPlatformAdmin
      ? all
      : all.filter(u => u.tenantId === ctx.tenantId);

    // Strip password hashes
    const safe = users.map(u => sanitizeUser(u));
    res.json({ success: true, count: safe.length, data: safe });
  }
);

// ---------------------------------------------------------------------------
// POST /api/v1/admin/users/invite
// ---------------------------------------------------------------------------
userManagementRouter.post('/users/invite',
  requirePermission(PERMISSIONS.ADMIN_USERS_INVITE),
  denyExternalAuditors,
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const { email, role, tenantId: reqTenantId, temporaryPassword } = req.body || {};

    if (!email || typeof email !== 'string') {
      res.status(400).json({ success: false, error: 'email is required' });
      return;
    }
    if (!role || typeof role !== 'string') {
      res.status(400).json({ success: false, error: 'role is required' });
      return;
    }
    if (!temporaryPassword || temporaryPassword.length < 12) {
      res.status(400).json({ success: false, error: 'temporaryPassword must be at least 12 characters' });
      return;
    }

    const targetTenantId = ctx.isPlatformAdmin && reqTenantId ? reqTenantId : ctx.tenantId;

    // Validate the actor can assign this role
    const validation = validateRoleAssignment(ctx.role, role, ctx.tenantId, targetTenantId);
    if (!validation.allowed) {
      writeAuditLog({
        actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
        action: 'admin.users.invite',
        result: 'DENY',
        reason: validation.reason,
        metadata: { targetEmail: email, targetRole: role, targetTenant: targetTenantId },
        ipAddress: req.ip,
      });
      res.status(403).json({ success: false, error: validation.reason, code: validation.code });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const all = loadUsers();

    if (all.some(u => u.email === normalizedEmail)) {
      res.status(409).json({ success: false, error: 'A user with this email already exists', code: 'EMAIL_CONFLICT' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      email: normalizedEmail,
      tenantId: targetTenantId,
      orgId: `org_${targetTenantId}`,
      role,
      passwordHash: hashPassword(temporaryPassword),
      status: 'active',
      failedAttempts: 0,
      lockedUntil: null,
      createdAt: Date.now(),
      lastLoginAt: null,
    };

    all.push(newUser);
    saveUsers(all);

    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'admin.users.invite',
      result: 'ALLOW',
      target: { resourceType: 'user', resourceId: newUser.id, tenantId: targetTenantId },
      metadata: { invitedEmail: normalizedEmail, assignedRole: role },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'User invited successfully',
      data: sanitizeUser(newUser),
    });
  }
);

// ---------------------------------------------------------------------------
// GET /api/v1/admin/users/:id
// ---------------------------------------------------------------------------
userManagementRouter.get('/users/:id',
  requirePermission(PERMISSIONS.ADMIN_USERS_READ),
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const user = findUserById(req.params.id, ctx);
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }
    res.json({
      success: true,
      data: {
        ...sanitizeUser(user),
        permissions: getPermissionsForRole(user.role),
        canonicalRole: mapLegacyRoleToCanonical(user.role),
      },
    });
  }
);

// ---------------------------------------------------------------------------
// PATCH /api/v1/admin/users/:id/role
// ---------------------------------------------------------------------------
userManagementRouter.patch('/users/:id/role',
  requirePermission(PERMISSIONS.ADMIN_ROLES_ASSIGN, PERMISSIONS.GRC_ROLES_ASSIGN),
  denyExternalAuditors,
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const { role: newRole } = req.body || {};

    if (!newRole || typeof newRole !== 'string') {
      res.status(400).json({ success: false, error: 'role is required' });
      return;
    }

    const all = loadUsers();
    const userIdx = findUserIdx(all, req.params.id, ctx);
    if (userIdx === -1) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const user = all[userIdx];
    const validation = validateRoleAssignment(ctx.role, newRole, ctx.tenantId, user.tenantId);
    if (!validation.allowed) {
      writeAuditLog({
        actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
        action: 'admin.users.role_assign',
        result: 'DENY',
        reason: validation.reason,
        target: { resourceType: 'user', resourceId: user.id },
        metadata: { previousRole: user.role, requestedRole: newRole },
        ipAddress: req.ip,
      });
      res.status(403).json({ success: false, error: validation.reason, code: validation.code });
      return;
    }

    const previousRole = user.role;
    all[userIdx] = { ...user, role: newRole };
    saveUsers(all);

    // Revoke existing sessions so the new role takes effect immediately
    revokeAllSessionsForUser(user.id);

    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'admin.users.role_assign',
      result: 'ALLOW',
      target: { resourceType: 'user', resourceId: user.id, tenantId: user.tenantId },
      metadata: { previousRole, newRole, userEmail: user.email },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: `Role updated to ${newRole}. Active sessions revoked; user must re-authenticate.`,
      data: sanitizeUser(all[userIdx]),
    });
  }
);

// ---------------------------------------------------------------------------
// PATCH /api/v1/admin/users/:id/suspend
// ---------------------------------------------------------------------------
userManagementRouter.patch('/users/:id/suspend',
  requirePermission(PERMISSIONS.ADMIN_USERS_SUSPEND),
  denyExternalAuditors,
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const all = loadUsers();
    const userIdx = findUserIdx(all, req.params.id, ctx);
    if (userIdx === -1) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const user = all[userIdx];
    if (user.status === 'suspended') {
      res.status(400).json({ success: false, error: 'User is already suspended' });
      return;
    }

    all[userIdx] = { ...user, status: 'suspended' };
    saveUsers(all);
    revokeAllSessionsForUser(user.id);

    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'admin.users.suspend',
      result: 'ALLOW',
      target: { resourceType: 'user', resourceId: user.id, tenantId: user.tenantId },
      metadata: { userEmail: user.email, reason: req.body?.reason },
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'User account suspended and sessions revoked.' });
  }
);

// ---------------------------------------------------------------------------
// PATCH /api/v1/admin/users/:id/reinstate
// ---------------------------------------------------------------------------
userManagementRouter.patch('/users/:id/reinstate',
  requirePermission(PERMISSIONS.ADMIN_USERS_SUSPEND),
  denyExternalAuditors,
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const all = loadUsers();
    const userIdx = findUserIdx(all, req.params.id, ctx);
    if (userIdx === -1) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const user = all[userIdx];
    all[userIdx] = { ...user, status: 'active', failedAttempts: 0, lockedUntil: null };
    saveUsers(all);

    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'admin.users.reinstate',
      result: 'ALLOW',
      target: { resourceType: 'user', resourceId: user.id, tenantId: user.tenantId },
      metadata: { userEmail: user.email },
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'User account reinstated.' });
  }
);

// ---------------------------------------------------------------------------
// DELETE /api/v1/admin/users/:id
// ---------------------------------------------------------------------------
userManagementRouter.delete('/users/:id',
  requirePermission(PERMISSIONS.ADMIN_USERS_REVOKE),
  denyExternalAuditors,
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const all = loadUsers();
    const userIdx = findUserIdx(all, req.params.id, ctx);
    if (userIdx === -1) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Prevent self-deletion
    if (all[userIdx].id === ctx.userId) {
      res.status(400).json({ success: false, error: 'Cannot revoke your own account.' });
      return;
    }

    const user = all[userIdx];
    revokeAllSessionsForUser(user.id);

    // Soft-delete: mark as suspended rather than hard delete to preserve audit trail
    all[userIdx] = { ...user, status: 'suspended' };
    saveUsers(all);

    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'admin.users.revoke',
      result: 'ALLOW',
      target: { resourceType: 'user', resourceId: user.id, tenantId: user.tenantId },
      metadata: { userEmail: user.email },
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Access revoked. All sessions terminated.' });
  }
);

// ---------------------------------------------------------------------------
// POST /api/v1/admin/users/:id/engagement
// Assign an audit engagement to an external auditor
// ---------------------------------------------------------------------------
userManagementRouter.post('/users/:id/engagement',
  requirePermission(PERMISSIONS.ADMIN_ENGAGEMENT_ASSIGN),
  denyExternalAuditors,
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const { engagementId, expiresAt } = req.body || {};

    if (!engagementId) {
      res.status(400).json({ success: false, error: 'engagementId is required' });
      return;
    }

    const all = loadUsers();
    const userIdx = findUserIdx(all, req.params.id, ctx);
    if (userIdx === -1) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const user = all[userIdx] as StoredUser & { assignedEngagements?: string[]; engagementExpiresAt?: number };
    const existing = user.assignedEngagements || [];
    if (!existing.includes(engagementId)) {
      existing.push(engagementId);
    }

    all[userIdx] = {
      ...user,
      assignedEngagements: existing,
      ...(expiresAt ? { engagementExpiresAt: new Date(expiresAt).getTime() / 1000 } : {}),
    };
    saveUsers(all);

    // Revoke sessions so updated claims are re-issued on next login
    revokeAllSessionsForUser(user.id);

    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'admin.engagement.assign',
      result: 'ALLOW',
      target: { resourceType: 'user', resourceId: user.id, tenantId: user.tenantId },
      metadata: { userEmail: user.email, engagementId, expiresAt },
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Engagement assigned.' });
  }
);

// ---------------------------------------------------------------------------
// DELETE /api/v1/admin/users/:id/engagement/:eid
// ---------------------------------------------------------------------------
userManagementRouter.delete('/users/:id/engagement/:eid',
  requirePermission(PERMISSIONS.ADMIN_ENGAGEMENT_ASSIGN),
  denyExternalAuditors,
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const all = loadUsers();
    const userIdx = findUserIdx(all, req.params.id, ctx);
    if (userIdx === -1) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const user = all[userIdx] as StoredUser & { assignedEngagements?: string[] };
    all[userIdx] = {
      ...user,
      assignedEngagements: (user.assignedEngagements || []).filter(e => e !== req.params.eid),
    };
    saveUsers(all);
    revokeAllSessionsForUser(user.id);

    writeAuditLog({
      actor: { userId: ctx.userId, email: ctx.email, role: ctx.role, tenantId: ctx.tenantId },
      action: 'admin.engagement.revoke',
      result: 'ALLOW',
      target: { resourceType: 'engagement', resourceId: req.params.eid, tenantId: user.tenantId },
      metadata: { userEmail: user.email },
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Engagement assignment removed.' });
  }
);

// ---------------------------------------------------------------------------
// GET /api/v1/admin/audit-log
// ---------------------------------------------------------------------------
userManagementRouter.get('/audit-log',
  requirePermission(PERMISSIONS.ADMIN_AUDIT_LOG_READ, PERMISSIONS.PLATFORM_AUDIT_LOG_READ),
  (req: Request, res: Response) => {
    const limit = Math.min(Number(req.query.limit) || 100, 500);
    const entries = readAuditLog(limit);
    res.json({ success: true, count: entries.length, data: entries });
  }
);

// ---------------------------------------------------------------------------
// GET /api/v1/admin/users/:id/history
// ---------------------------------------------------------------------------
userManagementRouter.get('/users/:id/history',
  requirePermission(PERMISSIONS.ADMIN_USERS_READ),
  (req: Request, res: Response) => {
    const ctx = req.tenantContext!;
    const all = loadUsers();
    const user = all.find(u => u.id === req.params.id && (ctx.isPlatformAdmin || u.tenantId === ctx.tenantId));
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const allLogs = readAuditLog(1000);
    const userHistory = allLogs.filter(
      e => e.target?.resourceId === user.id || e.actor?.userId === user.id
    );

    res.json({ success: true, data: userHistory });
  }
);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function findUserById(id: string, ctx: NonNullable<Request['tenantContext']>): StoredUser | undefined {
  const all = loadUsers();
  return all.find(u => u.id === id && (ctx.isPlatformAdmin || u.tenantId === ctx.tenantId));
}

function findUserIdx(all: StoredUser[], id: string, ctx: NonNullable<Request['tenantContext']>): number {
  return all.findIndex(u => u.id === id && (ctx.isPlatformAdmin || u.tenantId === ctx.tenantId));
}

function sanitizeUser(user: StoredUser): Omit<StoredUser, 'passwordHash'> & { canonicalRole: string } {
  const { passwordHash: _hash, ...safe } = user as any;
  return {
    ...safe,
    canonicalRole: mapLegacyRoleToCanonical(user.role),
  };
}

function roleLabel(role: string): string {
  const labels: Record<string, string> = {
    SUPER_ADMINISTRATOR: 'Super Administrator',
    CISO: 'CISO / Security Leader',
    INTERNAL_AUDITOR: 'Internal Auditor',
    EXTERNAL_AUDITOR: 'External Auditor',
    GRC_ADMINISTRATOR: 'GRC Administrator',
    GRC_ANALYST: 'GRC Analyst / Compliance Officer',
    EXECUTIVE_VIEWER: 'Read-Only Executive',
  };
  return labels[role] || role;
}

function roleDescription(role: string): string {
  const descriptions: Record<string, string> = {
    SUPER_ADMINISTRATOR: 'Platform configuration, tenant management, global roles, and platform audit logs.',
    CISO: 'Security dashboards, risks, compliance frameworks, findings, incidents, remediation, approvals, and reports.',
    INTERNAL_AUDITOR: 'Assigned audit engagements, controls, evidence, observations, findings, and audit reports.',
    EXTERNAL_AUDITOR: 'Only explicitly assigned audit engagements, approved evidence, and authorized reports.',
    GRC_ADMINISTRATOR: 'Tenant-level user management, compliance workflows, evidence requests, and audit schedules.',
    GRC_ANALYST: 'Assigned GRC tasks, controls, risks, evidence, assessments, findings, and remediation.',
    EXECUTIVE_VIEWER: 'Authorized dashboards, risk summaries, compliance status, and reports (read-only).',
  };
  return descriptions[role] || '';
}

export default userManagementRouter;
