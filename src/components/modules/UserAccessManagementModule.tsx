// ============================================================================
// SKANDA ENTERPRISE GRC: USER & ACCESS MANAGEMENT MODULE
// Path: src/components/modules/UserAccessManagementModule.tsx
//
// Admin → User & Access Management page:
//   - User list with account status
//   - User invitations
//   - Role assignment and changes
//   - Tenant membership
//   - Engagement assignment (external auditors)
//   - Account suspension and revocation
//   - Permission details and access history
//   - Security audit log
//
// Authorization: displays only actions the current user is authorized to perform.
// Renders no unauthorized actions at all (not even as disabled).
// ============================================================================

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGRC } from '../../context/GRCContext';
import { PageContainer } from '../layout/PageContainer';
import { useToast } from '../common/ToastContainer';
import {
  Users, UserPlus, Shield, ShieldAlert, ShieldCheck, Lock, Unlock,
  RotateCcw, Eye, ChevronDown, ChevronUp, X, AlertCircle,
  CheckCircle2, Clock, Key, LogOut, History, ClipboardList,
  Building2, UserCheck, Edit3, Trash2, RefreshCw, Download,
  Search, Filter, Copy, ExternalLink, Info
} from 'lucide-react';
import {
  P, hasPermission, getEffectivePermissions, isReadOnlyRole, isExternalAuditor
} from '../../utils/rbacFrontend';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ManagedUser {
  id: string;
  email: string;
  tenantId: string;
  orgId: string;
  role: string;
  canonicalRole: string;
  status: 'active' | 'suspended';
  failedAttempts: number;
  lockedUntil: number | null;
  createdAt: number;
  lastLoginAt: number | null;
  assignedEngagements?: string[];
  engagementExpiresAt?: number;
}

interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: { userId: string; email: string; role: string; tenantId: string };
  action: string;
  target?: { resourceType: string; resourceId?: string; tenantId?: string };
  result: 'ALLOW' | 'DENY';
  reason?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

interface RoleDefinition {
  id: string;
  label: string;
  description: string;
}

// ── Role labels / colors ──────────────────────────────────────────────────────

const ROLE_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  SUPER_ADMINISTRATOR: { bg: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500/30' },
  CISO:               { bg: 'bg-sky-500/10',   text: 'text-sky-600 dark:text-sky-400',   border: 'border-sky-500/30' },
  INTERNAL_AUDITOR:   { bg: 'bg-indigo-500/10',text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-500/30' },
  EXTERNAL_AUDITOR:   { bg: 'bg-purple-500/10',text: 'text-purple-600 dark:text-purple-400', border: 'border-purple-500/30' },
  GRC_ADMINISTRATOR:  { bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30' },
  GRC_ANALYST:        { bg: 'bg-emerald-500/10',text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30' },
  EXECUTIVE_VIEWER:   { bg: 'bg-slate-500/10', text: 'text-slate-600 dark:text-slate-400', border: 'border-slate-500/30' },
};

function getRoleStyle(canonicalRole: string) {
  return ROLE_STYLES[canonicalRole] || { bg: 'bg-slate-500/10', text: 'text-slate-600 dark:text-slate-400', border: 'border-slate-500/30' };
}

// ── API helper ────────────────────────────────────────────────────────────────

async function apiCall(path: string, options: RequestInit = {}) {
  const token =
    localStorage.getItem('grc_portal_state_v1_session_token') ||
    localStorage.getItem('skanda_auth_token') ||
    sessionStorage.getItem('skanda_auth_token');
  const res = await fetch(`/api/v1/admin${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// ── Main Component ────────────────────────────────────────────────────────────

export const UserAccessManagementModule: React.FC = () => {
  const { sessionContext, currentRole } = useGRC();
  const { showToast } = useToast();
  // Toast API is showToast({ title, type }); addToast did not exist and threw at runtime.
  const addToast = (t: { type: 'success' | 'error' | 'warning' | 'info'; message: string }) => showToast({ title: t.message, type: t.type });

  // Effective permissions for the current user
  const permissions = getEffectivePermissions(
    currentRole,
    (sessionContext as any)?.permissions
  );

  const canReadUsers   = hasPermission(permissions, P.ADMIN_USERS_READ);
  const canInvite      = (hasPermission(permissions, P.ADMIN_USERS_INVITE)) && ['SUPER_ADMIN','SUPER_ADMINISTRATOR','COMPANY_ADMIN','CISO'].includes(currentRole);
  const canSuspend     = hasPermission(permissions, P.ADMIN_USERS_SUSPEND);
  const canRevoke      = hasPermission(permissions, P.ADMIN_USERS_REVOKE);
  const canAssignRole  = (hasPermission(permissions, P.ADMIN_ROLES_ASSIGN) || hasPermission(permissions, P.GRC_ROLES_ASSIGN)) && ['SUPER_ADMIN','SUPER_ADMINISTRATOR','COMPANY_ADMIN','CISO'].includes(currentRole);
  const canAssignEng   = hasPermission(permissions, P.ADMIN_ENGAGEMENT_ASSIGN);
  const canReadAuditLog = hasPermission(permissions, P.ADMIN_AUDIT_LOG_READ) || hasPermission(permissions, P.PLATFORM_AUDIT_LOG_READ);

  const [activeTab, setActiveTab] = useState<'users' | 'audit_log'>('users');
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  // Modals
  const [inviteModal, setInviteModal] = useState(false);
  const [roleModal, setRoleModal] = useState<{ userId: string; currentRole: string } | null>(null);
  const [engagementModal, setEngagementModal] = useState<{ userId: string } | null>(null);
  const [historyModal, setHistoryModal] = useState<{ userId: string; email: string } | null>(null);
  const [historyData, setHistoryData] = useState<AuditLogEntry[]>([]);

  // Invite form
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'GRC_ANALYST', temporaryPassword: '' });
  const [inviteLoading, setInviteLoading] = useState(false);

  useEffect(() => {
    if (!inviteModal && !roleModal && !engagementModal && !historyModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setInviteModal(false);
        setRoleModal(null);
        setEngagementModal(null);
        setHistoryModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [inviteModal, roleModal, engagementModal, historyModal]);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await apiCall('/users');
      setUsers(data.data || []);
    } catch (err: any) {
      addToast({ type: 'error', message: `Failed to load users: ${err.message}` });
    }
  }, []);

  const fetchAuditLog = useCallback(async () => {
    try {
      const data = await apiCall('/audit-log?limit=200');
      setAuditLog(data.data || []);
    } catch { /* silently fail if no permission */ }
  }, []);

  const fetchRoles = useCallback(async () => {
    try {
      const data = await apiCall('/roles');
      setRoles(data.data || []);
    } catch { /* silently fail */ }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      canReadUsers ? fetchUsers() : Promise.resolve(),
      canReadAuditLog ? fetchAuditLog() : Promise.resolve(),
      fetchRoles(),
    ]).finally(() => setLoading(false));
  }, [canReadUsers, canReadAuditLog]);

  // Filtered users
  const filteredUsers = users.filter(u => {
    const matchSearch = !searchQuery || u.email.toLowerCase().includes(searchQuery.toLowerCase()) || u.role.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchSearch && matchStatus;
  });

  // ── Actions ──────────────────────────────────────────────────────────────────

  const handleInvite = async () => {
    if (!inviteForm.email || !inviteForm.role || !inviteForm.temporaryPassword) {
      addToast({ type: 'warning', message: 'All fields are required.' });
      return;
    }
    setInviteLoading(true);
    try {
      await apiCall('/users/invite', {
        method: 'POST',
        body: JSON.stringify(inviteForm),
      });
      addToast({ type: 'success', message: `User ${inviteForm.email} invited successfully.` });
      setInviteModal(false);
      setInviteForm({ email: '', role: 'GRC_ANALYST', temporaryPassword: '' });
      fetchUsers();
    } catch (err: any) {
      addToast({ type: 'error', message: err.message });
    } finally {
      setInviteLoading(false);
    }
  };

  const handleSuspend = async (userId: string, email: string) => {
    try {
      await apiCall(`/users/${userId}/suspend`, { method: 'PATCH' });
      addToast({ type: 'success', message: `${email} suspended.` });
      fetchUsers();
    } catch (err: any) {
      addToast({ type: 'error', message: err.message });
    }
  };

  const handleReinstate = async (userId: string, email: string) => {
    try {
      await apiCall(`/users/${userId}/reinstate`, { method: 'PATCH' });
      addToast({ type: 'success', message: `${email} reinstated.` });
      fetchUsers();
    } catch (err: any) {
      addToast({ type: 'error', message: err.message });
    }
  };

  const handleRevoke = async (userId: string, email: string) => {
    if (!window.confirm(`Revoke all access for ${email}? This cannot be undone.`)) return;
    try {
      await apiCall(`/users/${userId}`, { method: 'DELETE' });
      addToast({ type: 'success', message: `Access revoked for ${email}.` });
      fetchUsers();
    } catch (err: any) {
      addToast({ type: 'error', message: err.message });
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await apiCall(`/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });
      addToast({ type: 'success', message: 'Role updated. Sessions revoked; user must re-authenticate.' });
      setRoleModal(null);
      fetchUsers();
      fetchAuditLog();
    } catch (err: any) {
      addToast({ type: 'error', message: err.message });
    }
  };

  const loadHistory = async (userId: string) => {
    try {
      const data = await apiCall(`/users/${userId}/history`);
      setHistoryData(data.data || []);
    } catch (err: any) {
      addToast({ type: 'error', message: err.message });
    }
  };

  if (!canReadUsers) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <ShieldAlert className="w-12 h-12 text-rose-400 mb-4" />
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">Access Restricted</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
            You do not have permission to access User & Access Management.
            Contact your administrator.
          </p>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              User & Access Management
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Manage users, roles, permissions, and access scopes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {canReadAuditLog && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'audit_log' ? 'users' : 'audit_log')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors
                  bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700
                  hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <History className="w-3.5 h-3.5" />
                {activeTab === 'audit_log' ? 'Back to Users' : 'Audit Log'}
              </button>
            )}
            {canInvite && !isExternalAuditor(currentRole) && (
              <button
                type="button"
                onClick={() => setInviteModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors
                  bg-primary-600 hover:bg-primary-700 text-white border-primary-600"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Invite User
              </button>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Users', value: users.length, icon: Users, color: 'text-primary-600 dark:text-primary-400' },
            { label: 'Active', value: users.filter(u => u.status === 'active').length, icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400' },
            { label: 'Suspended', value: users.filter(u => u.status === 'suspended').length, icon: Lock, color: 'text-amber-600 dark:text-amber-400' },
            { label: 'External Auditors', value: users.filter(u => u.canonicalRole === 'EXTERNAL_AUDITOR').length, icon: ShieldAlert, color: 'text-purple-600 dark:text-purple-400' },
          ].map(stat => (
            <div key={stat.label} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3">
              <div className="flex items-center gap-2 mb-1">
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
                <span className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</span>
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
            </div>
          ))}
        </div>

        {activeTab === 'users' ? (
          <>
            {/* Filters */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200
                    border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as any)}
                className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
              <button type="button" onClick={fetchUsers} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Users Table */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                      <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">User</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Role</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Tenant</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Status</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Last Login</th>
                      <th className="text-right px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {loading ? (
                      <tr><td colSpan={6} className="text-center py-8 text-slate-400">Loading users…</td></tr>
                    ) : filteredUsers.length === 0 ? (
                      <tr><td colSpan={6} className="text-center py-8 text-slate-400">No users found</td></tr>
                    ) : filteredUsers.map(user => {
                      const roleStyle = getRoleStyle(user.canonicalRole);
                      const isLocked = user.lockedUntil && user.lockedUntil > Date.now();
                      return (
                        <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800 dark:text-slate-200">{user.email}</div>
                            <div className="text-slate-400 font-mono text-xs">{user.id}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}>
                              {user.canonicalRole?.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{user.tenantId}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                              user.status === 'active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                            }`}>
                              {user.status === 'active' ? <CheckCircle2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                              {isLocked ? 'Locked' : user.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                            {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'Never'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* History - always show if has permission */}
                              {canReadAuditLog && (
                                <button
                                  type="button"
                                  onClick={() => { setHistoryModal({ userId: user.id, email: user.email }); loadHistory(user.id); }}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                  title="View access history"
                                >
                                  <History className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Role change */}
                              {canAssignRole && (
                                <button
                                  type="button"
                                  onClick={() => setRoleModal({ userId: user.id, currentRole: user.role })}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-900/20 transition-colors"
                                  title="Change role"
                                >
                                  <Key className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Engagement assign (for external auditors) */}
                              {canAssignEng && user.canonicalRole === 'EXTERNAL_AUDITOR' && (
                                <button
                                  type="button"
                                  onClick={() => setEngagementModal({ userId: user.id })}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors"
                                  title="Manage engagement access"
                                >
                                  <ClipboardList className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Suspend / Reinstate */}
                              {canSuspend && (
                                user.status === 'active' ? (
                                  <button
                                    type="button"
                                    onClick={() => handleSuspend(user.id, user.email)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors"
                                    title="Suspend account"
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleReinstate(user.id, user.email)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
                                    title="Reinstate account"
                                  >
                                    <Unlock className="w-3.5 h-3.5" />
                                  </button>
                                )
                              )}

                              {/* Revoke */}
                              {canRevoke && (
                                <button
                                  type="button"
                                  onClick={() => handleRevoke(user.id, user.email)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                                  title="Revoke access"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          /* Audit Log Tab */
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <History className="w-4 h-4 text-primary-600" />
                Security Audit Ledger
              </h3>
              <span className="text-xs text-slate-400">{auditLog.length} entries</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                    <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Timestamp</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Actor</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Action</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Result</th>
                    <th className="text-left px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLog.slice(0, 100).map(entry => (
                    <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-800 dark:text-slate-200">{entry.actor.email}</div>
                        <div className="text-slate-400 text-xs">{entry.actor.role} • {entry.actor.tenantId}</div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-400">{entry.action}</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          entry.result === 'ALLOW'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'
                        }`}>
                          {entry.result === 'ALLOW' ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                          {entry.result}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 max-w-xs truncate" title={entry.reason}>
                        {entry.reason || (entry.target ? `${entry.target.resourceType}: ${entry.target.resourceId || ''}` : '—')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ── Invite User Modal ── */}
        {inviteModal && (
          <div
            onClick={e => { if (e.target === e.currentTarget) setInviteModal(false); }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Invite User"
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl w-full max-w-md"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-primary-600" /> Invite User
                </h3>
                <button type="button" onClick={() => setInviteModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={inviteForm.email}
                    onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="user@company.com"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Assign Role</label>
                  <select
                    value={inviteForm.role}
                    onChange={e => setInviteForm(f => ({ ...f, role: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                  {inviteForm.role && roles.find(r => r.id === inviteForm.role) && (
                    <p className="text-xs text-slate-400 mt-1">{roles.find(r => r.id === inviteForm.role)?.description}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Temporary Password</label>
                  <input
                    type="password"
                    value={inviteForm.temporaryPassword}
                    onChange={e => setInviteForm(f => ({ ...f, temporaryPassword: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Minimum 12 characters"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setInviteModal(false)} className="px-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInvite}
                  disabled={inviteLoading}
                  className="px-4 py-2 text-sm rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-semibold disabled:opacity-60"
                >
                  {inviteLoading ? 'Inviting…' : 'Send Invitation'}
                </button>
              </div>
            </div>
          </div>
        )}

      {/* ── Role Change Modal ── */}
      <AnimatePresence>
        {roleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Change Role"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl w-full max-w-md"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-sky-600" /> Change Role
                </h3>
                <button type="button" onClick={() => setRoleModal(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200/50 dark:border-amber-800/50 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  Changing role revokes all active sessions. The user must log in again.
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">New Role</label>
                  <select
                    defaultValue={roleModal.currentRole}
                    id="new-role-select"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none"
                  >
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 px-5 py-4 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setRoleModal(null)} className="px-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sel = document.getElementById('new-role-select') as HTMLSelectElement;
                    handleRoleChange(roleModal.userId, sel.value);
                  }}
                  className="px-4 py-2 text-sm rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold"
                >
                  Update Role
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Access History Modal ── */}
      <AnimatePresence>
        {historyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-primary-600" /> Access History — {historyModal.email}
                </h3>
                <button type="button" onClick={() => setHistoryModal(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="overflow-y-auto flex-1 p-5">
                {historyData.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">No history found.</p>
                ) : (
                  <div className="space-y-2">
                    {historyData.slice(0, 50).map(entry => (
                      <div key={entry.id} className="flex items-start gap-3 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800">
                        <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${entry.result === 'ALLOW' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-600 dark:text-slate-400">{entry.action}</span>
                            <span className="text-xs text-slate-400">{new Date(entry.timestamp).toLocaleString()}</span>
                          </div>
                          {entry.reason && <p className="text-xs text-slate-400 mt-0.5 truncate">{entry.reason}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageContainer>
  );
};

export default UserAccessManagementModule;
