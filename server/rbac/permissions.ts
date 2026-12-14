// ============================================================================
// SKANDA ENTERPRISE GRC: CENTRALIZED RBAC PERMISSION REGISTRY
// Path: server/rbac/permissions.ts
//
// Single source of truth for:
//  - Every permission identifier in the platform
//  - The 7 canonical enterprise GRC roles
//  - Role-to-permission mappings (least-privilege defaults)
//  - Module-to-permission mappings for frontend route guards
//
// Authoring rules:
//  1. Default = DENY. Presence in the permission set = allow.
//  2. Roles cannot grant permissions they do not themselves hold.
//  3. EXTERNAL_AUDITOR is the most restricted non-anonymous role.
// ============================================================================

// ---------------------------------------------------------------------------
// 1. CANONICAL PERMISSION IDENTIFIERS
// ---------------------------------------------------------------------------
export const PERMISSIONS = {
  // ── Platform / Super-Admin ────────────────────────────────────────────────
  PLATFORM_TENANT_READ:            'platform.tenant.read',
  PLATFORM_TENANT_MANAGE:          'platform.tenant.manage',
  PLATFORM_ADMIN_READ:             'platform.admin.read',
  PLATFORM_ADMIN_MANAGE:           'platform.admin.manage',
  PLATFORM_ROLES_ASSIGN:           'platform.roles.assign',
  PLATFORM_PERMISSIONS_MANAGE:     'platform.permissions.manage',
  PLATFORM_AUDIT_LOG_READ:         'platform.audit_log.read',
  PLATFORM_CONFIG_READ:            'platform.config.read',
  PLATFORM_CONFIG_MANAGE:          'platform.config.manage',
  PLATFORM_BILLING_READ:           'platform.billing.read',

  // ── Admin / User Management ───────────────────────────────────────────────
  ADMIN_USERS_READ:                'admin.users.read',
  ADMIN_USERS_INVITE:              'admin.users.invite',
  ADMIN_USERS_UPDATE:              'admin.users.update',
  ADMIN_USERS_SUSPEND:             'admin.users.suspend',
  ADMIN_USERS_REVOKE:              'admin.users.revoke',
  ADMIN_ROLES_ASSIGN:              'admin.roles.assign',
  ADMIN_PERMISSIONS_MANAGE:        'admin.permissions.manage',
  ADMIN_AUDIT_LOG_READ:            'admin.audit_log.read',
  ADMIN_TENANT_SETTINGS_READ:      'admin.tenant_settings.read',
  ADMIN_TENANT_SETTINGS_MANAGE:    'admin.tenant_settings.manage',
  ADMIN_ENGAGEMENT_ASSIGN:         'admin.engagement.assign',
  ADMIN_EXTERNAL_ACCESS_MANAGE:    'admin.external_access.manage',

  // ── CISO / Security Leadership ────────────────────────────────────────────
  CISO_DASHBOARD_READ:             'ciso.dashboard.read',
  CISO_RISK_READ:                  'ciso.risk.read',
  CISO_RISK_REVIEW:                'ciso.risk.review',
  CISO_RISK_ACCEPT:                'ciso.risk.accept',
  CISO_COMPLIANCE_READ:            'ciso.compliance.read',
  CISO_COMPLIANCE_MANAGE:          'ciso.compliance.manage',
  CISO_FINDING_READ:               'ciso.finding.read',
  CISO_FINDING_APPROVE:            'ciso.finding.approve',
  CISO_INCIDENT_READ:              'ciso.incident.read',
  CISO_INCIDENT_MANAGE:            'ciso.incident.manage',
  CISO_REMEDIATION_READ:           'ciso.remediation.read',
  CISO_REMEDIATION_APPROVE:        'ciso.remediation.approve',
  CISO_REPORT_READ:                'ciso.report.read',
  CISO_REPORT_EXPORT:              'ciso.report.export',
  CISO_POLICY_APPROVE:             'ciso.policy.approve',
  CISO_SOA_APPROVE:                'ciso.soa.approve',

  // ── Internal Audit ────────────────────────────────────────────────────────
  AUDIT_ENGAGEMENT_READ:           'audit.engagement.read',
  AUDIT_ENGAGEMENT_MANAGE:         'audit.engagement.manage',
  AUDIT_CONTROL_READ:              'audit.control.read',
  AUDIT_CONTROL_TEST:              'audit.control.test',
  AUDIT_EVIDENCE_READ:             'audit.evidence.read',
  AUDIT_EVIDENCE_VERIFY:           'audit.evidence.verify',
  AUDIT_OBSERVATION_CREATE:        'audit.observation.create',
  AUDIT_OBSERVATION_READ:          'audit.observation.read',
  AUDIT_FINDING_CREATE:            'audit.finding.create',
  AUDIT_FINDING_READ:              'audit.finding.read',
  AUDIT_FINDING_UPDATE:            'audit.finding.update',
  AUDIT_REPORT_READ:               'audit.report.read',
  AUDIT_REPORT_EXPORT:             'audit.report.export',
  AUDIT_SCHEDULE_READ:             'audit.schedule.read',

  // ── External Audit ────────────────────────────────────────────────────────
  EXTERNAL_AUDITOR_ENGAGEMENT_READ: 'external_auditor.engagement.read',
  EXTERNAL_AUDITOR_EVIDENCE_READ:   'external_auditor.evidence.read',
  EXTERNAL_AUDITOR_OBSERVATION_CREATE: 'external_auditor.observation.create',
  EXTERNAL_AUDITOR_OBSERVATION_READ:   'external_auditor.observation.read',
  EXTERNAL_AUDITOR_REPORT_READ:     'external_auditor.report.read',
  EXTERNAL_AUDITOR_REPORT_EXPORT:   'external_auditor.report.export',

  // ── GRC Administration ────────────────────────────────────────────────────
  GRC_USERS_READ:                  'grc.users.read',
  GRC_USERS_MANAGE:                'grc.users.manage',
  GRC_WORKFLOWS_MANAGE:            'grc.workflows.manage',
  GRC_COMPLIANCE_MANAGE:           'grc.compliance.manage',
  GRC_EVIDENCE_REQUESTS_MANAGE:    'grc.evidence_requests.manage',
  GRC_AUDIT_SCHEDULE_MANAGE:       'grc.audit_schedule.manage',
  GRC_FRAMEWORK_MANAGE:            'grc.framework.manage',
  GRC_ROLES_ASSIGN:                'grc.roles.assign',

  // ── GRC Analyst / Compliance ──────────────────────────────────────────────
  GRC_TASK_READ:                   'grc.task.read',
  GRC_TASK_EXECUTE:                'grc.task.execute',
  GRC_CONTROL_READ:                'grc.control.read',
  GRC_CONTROL_MANAGE:              'grc.control.manage',
  GRC_RISK_READ:                   'grc.risk.read',
  GRC_RISK_CREATE:                 'grc.risk.create',
  GRC_RISK_UPDATE:                 'grc.risk.update',
  GRC_EVIDENCE_READ:               'grc.evidence.read',
  GRC_EVIDENCE_SUBMIT:             'grc.evidence.submit',
  GRC_ASSESSMENT_READ:             'grc.assessment.read',
  GRC_ASSESSMENT_EXECUTE:          'grc.assessment.execute',
  GRC_FINDING_READ:                'grc.finding.read',
  GRC_FINDING_CREATE:              'grc.finding.create',
  GRC_REMEDIATION_READ:            'grc.remediation.read',
  GRC_REMEDIATION_EXECUTE:         'grc.remediation.execute',

  // ── Shared Evidence / Reports ─────────────────────────────────────────────
  EVIDENCE_READ:                   'evidence.read',
  EVIDENCE_UPLOAD:                 'evidence.upload',
  EVIDENCE_VERIFY:                 'evidence.verify',
  EVIDENCE_DELETE:                 'evidence.delete',
  EVIDENCE_DOWNLOAD:               'evidence.download',
  REPORTS_READ:                    'reports.read',
  REPORTS_EXPORT:                  'reports.export',

  // ── Executive Read-Only ───────────────────────────────────────────────────
  EXECUTIVE_DASHBOARD_READ:        'executive.dashboard.read',
  EXECUTIVE_RISK_SUMMARY_READ:     'executive.risk_summary.read',
  EXECUTIVE_COMPLIANCE_STATUS_READ:'executive.compliance_status.read',
  EXECUTIVE_REPORT_READ:           'executive.report.read',

  // ── Zero Trust Network Access (ZTNA) ──────────────────────────────────────
  ZTNA_VIEWER:                     'ztna.viewer',
  ZTNA_ANALYST:                    'ztna.analyst',
  ZTNA_POLICY_ADMIN:               'ztna.policy_admin',
  ZTNA_SESSION_ADMIN:              'ztna.session_admin',
  ZTNA_APPROVER:                   'ztna.approver',
  ZTNA_INTEGRATION_ADMIN:          'ztna.integration_admin',

  // ── AI Governance & ISO/IEC 42001 (AIMS) ──────────────────────────────────
  AI_GOVERNANCE_READ:              'ai_governance.read',
  AI_GOVERNANCE_MANAGE:            'ai_governance.manage',
  AI_SYSTEM_MANAGE:                'ai_system.manage',
  AI_SIA_APPROVE:                  'ai_sia.approve',
  AI_SOA_MANAGE:                   'ai_soa.manage',
  // Gate 3b-1: single permission for "use the AI assistant" (chat, transcription,
  // policy generation, auto-tagging, copilot). Granted to every canonical role
  // below so no role loses access it has today.
  AI_ASSISTANT_USE:                'ai_assistant.use',
} as const;

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];

// ---------------------------------------------------------------------------
// 2. CANONICAL ROLE IDENTIFIERS (7 Enterprise GRC Roles)
// ---------------------------------------------------------------------------
export const ROLES = {
  SUPER_ADMINISTRATOR:  'SUPER_ADMINISTRATOR',
  CISO:                 'CISO',
  INTERNAL_AUDITOR:     'INTERNAL_AUDITOR',
  EXTERNAL_AUDITOR:     'EXTERNAL_AUDITOR',
  GRC_ADMINISTRATOR:    'GRC_ADMINISTRATOR',
  GRC_ANALYST:          'GRC_ANALYST',
  EXECUTIVE_VIEWER:     'EXECUTIVE_VIEWER',
} as const;

export type RbacRole = typeof ROLES[keyof typeof ROLES];

// ---------------------------------------------------------------------------
// 3. ROLE-TO-PERMISSION MAPPINGS (least-privilege defaults)
// ---------------------------------------------------------------------------
export const ROLE_PERMISSIONS: Record<RbacRole, Permission[]> = {
  [ROLES.SUPER_ADMINISTRATOR]: [
    // Platform admin has all platform + all tenant permissions
    PERMISSIONS.PLATFORM_TENANT_READ,
    PERMISSIONS.PLATFORM_TENANT_MANAGE,
    PERMISSIONS.PLATFORM_ADMIN_READ,
    PERMISSIONS.PLATFORM_ADMIN_MANAGE,
    PERMISSIONS.PLATFORM_ROLES_ASSIGN,
    PERMISSIONS.PLATFORM_PERMISSIONS_MANAGE,
    PERMISSIONS.PLATFORM_AUDIT_LOG_READ,
    PERMISSIONS.PLATFORM_CONFIG_READ,
    PERMISSIONS.PLATFORM_CONFIG_MANAGE,
    PERMISSIONS.PLATFORM_BILLING_READ,
    // Also has all admin and GRC perms for cross-tenant management
    PERMISSIONS.ADMIN_USERS_READ,
    PERMISSIONS.ADMIN_USERS_INVITE,
    PERMISSIONS.ADMIN_USERS_UPDATE,
    PERMISSIONS.ADMIN_USERS_SUSPEND,
    PERMISSIONS.ADMIN_USERS_REVOKE,
    PERMISSIONS.ADMIN_ROLES_ASSIGN,
    PERMISSIONS.ADMIN_PERMISSIONS_MANAGE,
    PERMISSIONS.ADMIN_AUDIT_LOG_READ,
    PERMISSIONS.ADMIN_TENANT_SETTINGS_READ,
    PERMISSIONS.ADMIN_TENANT_SETTINGS_MANAGE,
    PERMISSIONS.ADMIN_ENGAGEMENT_ASSIGN,
    PERMISSIONS.ADMIN_EXTERNAL_ACCESS_MANAGE,
    PERMISSIONS.EVIDENCE_READ,
    PERMISSIONS.EVIDENCE_UPLOAD,
    PERMISSIONS.EVIDENCE_VERIFY,
    PERMISSIONS.EVIDENCE_DELETE,
    PERMISSIONS.EVIDENCE_DOWNLOAD,
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.REPORTS_EXPORT,
    PERMISSIONS.CISO_DASHBOARD_READ,
    PERMISSIONS.CISO_REPORT_READ,
    PERMISSIONS.CISO_REPORT_EXPORT,
    // ZTNA Platform Admin
    PERMISSIONS.ZTNA_VIEWER,
    PERMISSIONS.ZTNA_ANALYST,
    PERMISSIONS.ZTNA_POLICY_ADMIN,
    PERMISSIONS.ZTNA_SESSION_ADMIN,
    PERMISSIONS.ZTNA_APPROVER,
    PERMISSIONS.ZTNA_INTEGRATION_ADMIN,
    // AI Governance (AIMS) Full Admin
    PERMISSIONS.AI_GOVERNANCE_READ,
    PERMISSIONS.AI_GOVERNANCE_MANAGE,
    PERMISSIONS.AI_SYSTEM_MANAGE,
    PERMISSIONS.AI_SIA_APPROVE,
    PERMISSIONS.AI_SOA_MANAGE,
  ],

  [ROLES.CISO]: [
    // Full security leadership access within their tenant
    PERMISSIONS.CISO_DASHBOARD_READ,
    PERMISSIONS.CISO_RISK_READ,
    PERMISSIONS.CISO_RISK_REVIEW,
    PERMISSIONS.CISO_RISK_ACCEPT,
    PERMISSIONS.CISO_COMPLIANCE_READ,
    PERMISSIONS.CISO_COMPLIANCE_MANAGE,
    PERMISSIONS.CISO_FINDING_READ,
    PERMISSIONS.CISO_FINDING_APPROVE,
    PERMISSIONS.CISO_INCIDENT_READ,
    PERMISSIONS.CISO_INCIDENT_MANAGE,
    PERMISSIONS.CISO_REMEDIATION_READ,
    PERMISSIONS.CISO_REMEDIATION_APPROVE,
    PERMISSIONS.CISO_REPORT_READ,
    PERMISSIONS.CISO_REPORT_EXPORT,
    PERMISSIONS.CISO_POLICY_APPROVE,
    PERMISSIONS.CISO_SOA_APPROVE,
    // GRC read and manage within tenant
    PERMISSIONS.GRC_RISK_READ,
    PERMISSIONS.GRC_RISK_CREATE,
    PERMISSIONS.GRC_RISK_UPDATE,
    PERMISSIONS.GRC_CONTROL_READ,
    PERMISSIONS.GRC_CONTROL_MANAGE,
    PERMISSIONS.GRC_ASSESSMENT_READ,
    PERMISSIONS.GRC_ASSESSMENT_EXECUTE,
    PERMISSIONS.GRC_FINDING_READ,
    PERMISSIONS.GRC_FINDING_CREATE,
    PERMISSIONS.GRC_REMEDIATION_READ,
    PERMISSIONS.GRC_REMEDIATION_EXECUTE,
    PERMISSIONS.GRC_TASK_READ,
    PERMISSIONS.GRC_EVIDENCE_READ,
    // Evidence
    PERMISSIONS.EVIDENCE_READ,
    PERMISSIONS.EVIDENCE_UPLOAD,
    PERMISSIONS.EVIDENCE_VERIFY,
    PERMISSIONS.EVIDENCE_DELETE,
    PERMISSIONS.EVIDENCE_DOWNLOAD,
    // Reports
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.REPORTS_EXPORT,
    // Audit read
    PERMISSIONS.AUDIT_ENGAGEMENT_READ,
    PERMISSIONS.AUDIT_ENGAGEMENT_MANAGE,
    PERMISSIONS.AUDIT_FINDING_READ,
    PERMISSIONS.AUDIT_REPORT_READ,
    PERMISSIONS.AUDIT_REPORT_EXPORT,
    PERMISSIONS.AUDIT_SCHEDULE_READ,
    // Admin: can manage users within tenant
    PERMISSIONS.ADMIN_USERS_READ,
    PERMISSIONS.ADMIN_USERS_INVITE,
    PERMISSIONS.ADMIN_USERS_UPDATE,
    PERMISSIONS.ADMIN_USERS_SUSPEND,
    PERMISSIONS.ADMIN_USERS_REVOKE,
    PERMISSIONS.ADMIN_ROLES_ASSIGN,
    PERMISSIONS.ADMIN_AUDIT_LOG_READ,
    PERMISSIONS.ADMIN_TENANT_SETTINGS_READ,
    PERMISSIONS.ADMIN_TENANT_SETTINGS_MANAGE,
    PERMISSIONS.ADMIN_ENGAGEMENT_ASSIGN,
    PERMISSIONS.ADMIN_EXTERNAL_ACCESS_MANAGE,
    // ZTNA Security Leadership & Session Termination
    PERMISSIONS.ZTNA_VIEWER,
    PERMISSIONS.ZTNA_ANALYST,
    PERMISSIONS.ZTNA_POLICY_ADMIN,
    PERMISSIONS.ZTNA_SESSION_ADMIN,
    PERMISSIONS.ZTNA_APPROVER,
    PERMISSIONS.ZTNA_INTEGRATION_ADMIN,
    // AI Governance Leadership & Approval Authority
    PERMISSIONS.AI_GOVERNANCE_READ,
    PERMISSIONS.AI_GOVERNANCE_MANAGE,
    PERMISSIONS.AI_SYSTEM_MANAGE,
    PERMISSIONS.AI_SIA_APPROVE,
    PERMISSIONS.AI_SOA_MANAGE,
  ],

  [ROLES.INTERNAL_AUDITOR]: [
    // Assigned audit engagements only
    PERMISSIONS.AUDIT_ENGAGEMENT_READ,
    PERMISSIONS.AUDIT_ENGAGEMENT_MANAGE,
    PERMISSIONS.AUDIT_CONTROL_READ,
    PERMISSIONS.AUDIT_CONTROL_TEST,
    PERMISSIONS.AUDIT_EVIDENCE_READ,
    PERMISSIONS.AUDIT_EVIDENCE_VERIFY,
    PERMISSIONS.AUDIT_OBSERVATION_CREATE,
    PERMISSIONS.AUDIT_OBSERVATION_READ,
    PERMISSIONS.AUDIT_FINDING_CREATE,
    PERMISSIONS.AUDIT_FINDING_READ,
    PERMISSIONS.AUDIT_FINDING_UPDATE,
    PERMISSIONS.AUDIT_REPORT_READ,
    PERMISSIONS.AUDIT_REPORT_EXPORT,
    PERMISSIONS.AUDIT_SCHEDULE_READ,
    // Evidence read (not delete or manage)
    PERMISSIONS.EVIDENCE_READ,
    PERMISSIONS.EVIDENCE_VERIFY,
    PERMISSIONS.EVIDENCE_DOWNLOAD,
    // GRC read-only for context
    PERMISSIONS.GRC_RISK_READ,
    PERMISSIONS.GRC_CONTROL_READ,
    PERMISSIONS.GRC_FINDING_READ,
    PERMISSIONS.GRC_REMEDIATION_READ,
    PERMISSIONS.GRC_ASSESSMENT_READ,
    PERMISSIONS.GRC_EVIDENCE_READ,
    // Reports
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.REPORTS_EXPORT,
    // ZTNA Audit Read-Only
    PERMISSIONS.ZTNA_VIEWER,
    // AI Governance Audit Read-Only
    PERMISSIONS.AI_GOVERNANCE_READ,
  ],

  [ROLES.EXTERNAL_AUDITOR]: [
    // MOST RESTRICTED — only assigned engagement scope
    PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ,
    PERMISSIONS.EXTERNAL_AUDITOR_EVIDENCE_READ,
    PERMISSIONS.EXTERNAL_AUDITOR_OBSERVATION_CREATE,
    PERMISSIONS.EXTERNAL_AUDITOR_OBSERVATION_READ,
    PERMISSIONS.EXTERNAL_AUDITOR_REPORT_READ,
    PERMISSIONS.EXTERNAL_AUDITOR_REPORT_EXPORT,
    // Evidence: read-only on permitted records
    PERMISSIONS.EVIDENCE_READ,
    PERMISSIONS.EVIDENCE_DOWNLOAD,
    // ZTNA Audit Read-Only
    PERMISSIONS.ZTNA_VIEWER,
    // AI Governance Audit Read-Only
    PERMISSIONS.AI_GOVERNANCE_READ,
  ],

  [ROLES.GRC_ADMINISTRATOR]: [
    // Tenant-level administration (no platform-level grants)
    PERMISSIONS.ADMIN_USERS_READ,
    PERMISSIONS.ADMIN_USERS_INVITE,
    PERMISSIONS.ADMIN_USERS_UPDATE,
    PERMISSIONS.ADMIN_USERS_SUSPEND,
    PERMISSIONS.ADMIN_ENGAGEMENT_ASSIGN,
    PERMISSIONS.ADMIN_EXTERNAL_ACCESS_MANAGE,
    PERMISSIONS.ADMIN_AUDIT_LOG_READ,
    PERMISSIONS.ADMIN_TENANT_SETTINGS_READ,
    PERMISSIONS.ADMIN_TENANT_SETTINGS_MANAGE,
    // Can assign GRC roles (not CISO or above)
    PERMISSIONS.GRC_ROLES_ASSIGN,
    // Workflow and compliance management
    PERMISSIONS.GRC_WORKFLOWS_MANAGE,
    PERMISSIONS.GRC_COMPLIANCE_MANAGE,
    PERMISSIONS.GRC_EVIDENCE_REQUESTS_MANAGE,
    PERMISSIONS.GRC_AUDIT_SCHEDULE_MANAGE,
    PERMISSIONS.GRC_FRAMEWORK_MANAGE,
    // GRC work
    PERMISSIONS.GRC_RISK_READ,
    PERMISSIONS.GRC_CONTROL_READ,
    PERMISSIONS.GRC_ASSESSMENT_READ,
    PERMISSIONS.GRC_EVIDENCE_READ,
    PERMISSIONS.GRC_FINDING_READ,
    PERMISSIONS.GRC_TASK_READ,
    PERMISSIONS.GRC_REMEDIATION_READ,
    // Evidence
    PERMISSIONS.EVIDENCE_READ,
    PERMISSIONS.EVIDENCE_DOWNLOAD,
    PERMISSIONS.EVIDENCE_UPLOAD,
    // Reports
    PERMISSIONS.REPORTS_READ,
    PERMISSIONS.REPORTS_EXPORT,
    // Audit
    PERMISSIONS.AUDIT_ENGAGEMENT_READ,
    PERMISSIONS.AUDIT_SCHEDULE_READ,
    PERMISSIONS.AUDIT_FINDING_READ,
    PERMISSIONS.AUDIT_REPORT_READ,
    // ZTNA Governance (Separation of duties: no direct session_admin termination)
    PERMISSIONS.ZTNA_VIEWER,
    PERMISSIONS.ZTNA_ANALYST,
    PERMISSIONS.ZTNA_POLICY_ADMIN,
    PERMISSIONS.ZTNA_APPROVER,
    PERMISSIONS.ZTNA_INTEGRATION_ADMIN,
    // AI Governance Management (no unverified self-approval)
    PERMISSIONS.AI_GOVERNANCE_READ,
    PERMISSIONS.AI_GOVERNANCE_MANAGE,
    PERMISSIONS.AI_SYSTEM_MANAGE,
    PERMISSIONS.AI_SOA_MANAGE,
  ],

  [ROLES.GRC_ANALYST]: [
    // Assigned GRC work items only
    PERMISSIONS.GRC_TASK_READ,
    PERMISSIONS.GRC_TASK_EXECUTE,
    PERMISSIONS.GRC_RISK_READ,
    PERMISSIONS.GRC_RISK_CREATE,
    PERMISSIONS.GRC_RISK_UPDATE,
    PERMISSIONS.GRC_CONTROL_READ,
    PERMISSIONS.GRC_CONTROL_MANAGE,
    PERMISSIONS.GRC_EVIDENCE_READ,
    PERMISSIONS.GRC_EVIDENCE_SUBMIT,
    PERMISSIONS.GRC_ASSESSMENT_READ,
    PERMISSIONS.GRC_ASSESSMENT_EXECUTE,
    PERMISSIONS.GRC_FINDING_READ,
    PERMISSIONS.GRC_FINDING_CREATE,
    PERMISSIONS.GRC_REMEDIATION_READ,
    PERMISSIONS.GRC_REMEDIATION_EXECUTE,
    // Evidence
    PERMISSIONS.EVIDENCE_READ,
    PERMISSIONS.EVIDENCE_UPLOAD,
    PERMISSIONS.EVIDENCE_DOWNLOAD,
    // Reports: read only
    PERMISSIONS.REPORTS_READ,
    // ZTNA Operational Monitoring
    PERMISSIONS.ZTNA_VIEWER,
    PERMISSIONS.ZTNA_ANALYST,
    // AI Governance Operational Preparation
    PERMISSIONS.AI_GOVERNANCE_READ,
    PERMISSIONS.AI_GOVERNANCE_MANAGE,
    PERMISSIONS.AI_SYSTEM_MANAGE,
  ],

  [ROLES.EXECUTIVE_VIEWER]: [
    // Read-only executive access — no modification controls
    PERMISSIONS.EXECUTIVE_DASHBOARD_READ,
    PERMISSIONS.EXECUTIVE_RISK_SUMMARY_READ,
    PERMISSIONS.EXECUTIVE_COMPLIANCE_STATUS_READ,
    PERMISSIONS.EXECUTIVE_REPORT_READ,
    // Shared reports read-only
    PERMISSIONS.REPORTS_READ,
    // Evidence: read-only metadata (no downloads)
    PERMISSIONS.EVIDENCE_READ,
    // ZTNA Read-only telemetry
    PERMISSIONS.ZTNA_VIEWER,
    // AI Governance Read-Only
    PERMISSIONS.AI_GOVERNANCE_READ,
  ],
};

// ---------------------------------------------------------------------------
// 4. MODULE-TO-PERMISSION GATING (frontend route + backend guard)
// ---------------------------------------------------------------------------
export interface ModulePermissionRequirement {
  moduleId: string;
  requiredPermissions: Permission[];
  /** If true, user needs ALL permissions; if false, needs at least one */
  requireAll: boolean;
  /** Roles that are completely forbidden from this module */
  forbiddenRoles?: RbacRole[];
}

export const MODULE_PERMISSION_MAP: ModulePermissionRequirement[] = [
  // ── Super Admin only ──
  { moduleId: 'super_admin_portfolio',   requiredPermissions: [PERMISSIONS.PLATFORM_TENANT_MANAGE],    requireAll: false },
  { moduleId: 'platform_admin',          requiredPermissions: [PERMISSIONS.PLATFORM_ADMIN_MANAGE],     requireAll: false },
  { moduleId: 'platform_audit_log',      requiredPermissions: [PERMISSIONS.PLATFORM_AUDIT_LOG_READ],   requireAll: false },
  { moduleId: 'platform_config',         requiredPermissions: [PERMISSIONS.PLATFORM_CONFIG_MANAGE],    requireAll: false },

  // ── Admin / User management ──
  { moduleId: 'settings_users',          requiredPermissions: [PERMISSIONS.ADMIN_USERS_READ],          requireAll: false },
  { moduleId: 'user_access_management',  requiredPermissions: [PERMISSIONS.ADMIN_USERS_READ],          requireAll: false },
  { moduleId: 'settings',               requiredPermissions: [PERMISSIONS.ADMIN_TENANT_SETTINGS_READ], requireAll: false },
  { moduleId: 'audit_trail',             requiredPermissions: [PERMISSIONS.ADMIN_AUDIT_LOG_READ, PERMISSIONS.PLATFORM_AUDIT_LOG_READ], requireAll: false },

  // ── CISO workspace ──
  { moduleId: 'command_center',          requiredPermissions: [PERMISSIONS.CISO_DASHBOARD_READ, PERMISSIONS.EXECUTIVE_DASHBOARD_READ, PERMISSIONS.AUDIT_ENGAGEMENT_READ, PERMISSIONS.GRC_TASK_READ, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'ciso_executive_summary',  requiredPermissions: [PERMISSIONS.CISO_REPORT_READ, PERMISSIONS.REPORTS_READ], requireAll: false },
  { moduleId: 'board_deck',              requiredPermissions: [PERMISSIONS.CISO_REPORT_READ, PERMISSIONS.REPORTS_READ], requireAll: false },
  { moduleId: 'risk_assessment',         requiredPermissions: [PERMISSIONS.CISO_RISK_READ, PERMISSIONS.GRC_RISK_READ, PERMISSIONS.EXECUTIVE_RISK_SUMMARY_READ, PERMISSIONS.AUDIT_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'risk_map',                requiredPermissions: [PERMISSIONS.CISO_RISK_READ, PERMISSIONS.GRC_RISK_READ, PERMISSIONS.EXECUTIVE_RISK_SUMMARY_READ, PERMISSIONS.AUDIT_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'configurable_risk_matrix',requiredPermissions: [PERMISSIONS.CISO_RISK_READ, PERMISSIONS.GRC_RISK_READ], requireAll: false },
  { moduleId: 'risk_treatment',          requiredPermissions: [PERMISSIONS.CISO_RISK_REVIEW, PERMISSIONS.GRC_RISK_UPDATE], requireAll: false },
  { moduleId: 'exceptions',             requiredPermissions: [PERMISSIONS.CISO_RISK_ACCEPT, PERMISSIONS.GRC_RISK_CREATE], requireAll: false },
  { moduleId: 'board_risk_appetite',     requiredPermissions: [PERMISSIONS.CISO_RISK_READ, PERMISSIONS.EXECUTIVE_RISK_SUMMARY_READ], requireAll: false },
  { moduleId: 'incidents',              requiredPermissions: [PERMISSIONS.CISO_INCIDENT_READ, PERMISSIONS.GRC_FINDING_READ], requireAll: false },
  { moduleId: 'mas_incident_notification', requiredPermissions: [PERMISSIONS.CISO_INCIDENT_READ, PERMISSIONS.GRC_FINDING_READ], requireAll: false },

  // ── Internal Audit workspace ──
  { moduleId: 'internal_audit',          requiredPermissions: [PERMISSIONS.AUDIT_ENGAGEMENT_READ, PERMISSIONS.CISO_FINDING_READ], requireAll: false },
  { moduleId: 'auditor_clean_room',      requiredPermissions: [PERMISSIONS.AUDIT_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'auditor_portal',          requiredPermissions: [PERMISSIONS.AUDIT_ENGAGEMENT_READ, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'stage_gate_verifier',     requiredPermissions: [PERMISSIONS.AUDIT_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'audit_sampling_calculator',requiredPermissions: [PERMISSIONS.AUDIT_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'findings_capa',           requiredPermissions: [PERMISSIONS.AUDIT_FINDING_READ, PERMISSIONS.CISO_FINDING_READ, PERMISSIONS.GRC_FINDING_READ, PERMISSIONS.EXTERNAL_AUDITOR_OBSERVATION_READ], requireAll: false },
  { moduleId: 'remediation_desk',        requiredPermissions: [PERMISSIONS.CISO_REMEDIATION_READ, PERMISSIONS.GRC_REMEDIATION_READ, PERMISSIONS.AUDIT_FINDING_READ], requireAll: false },

  // ── External Auditor workspace ──
  { moduleId: 'external_audit',          requiredPermissions: [PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ, PERMISSIONS.AUDIT_ENGAGEMENT_READ], requireAll: false },

  // ── GRC workspaces ──
  { moduleId: 'compliance_programs',     requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_COMPLIANCE_MANAGE, PERMISSIONS.EXECUTIVE_COMPLIANCE_STATUS_READ, PERMISSIONS.AUDIT_ENGAGEMENT_READ, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'frameworks',             requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.AUDIT_CONTROL_READ], requireAll: false },
  { moduleId: 'iso27001',               requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.AUDIT_CONTROL_READ, PERMISSIONS.EXECUTIVE_COMPLIANCE_STATUS_READ, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'iso27001_dashboard',     requiredPermissions: [PERMISSIONS.CISO_DASHBOARD_READ, PERMISSIONS.GRC_ASSESSMENT_READ, PERMISSIONS.EXECUTIVE_COMPLIANCE_STATUS_READ, PERMISSIONS.AUDIT_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'iso27001_workbench',     requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_MANAGE, PERMISSIONS.GRC_CONTROL_MANAGE, PERMISSIONS.AUDIT_CONTROL_TEST, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'iso27001_clauses',       requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.AUDIT_CONTROL_READ, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'statement_of_applicability', requiredPermissions: [PERMISSIONS.CISO_SOA_APPROVE, PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.AUDIT_CONTROL_READ, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'control_library',        requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.AUDIT_CONTROL_READ, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'gap_assessment',         requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_ASSESSMENT_READ, PERMISSIONS.AUDIT_ENGAGEMENT_READ, PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ], requireAll: false },
  { moduleId: 'live_monitoring',        requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.AUDIT_CONTROL_READ], requireAll: false },

  // ── Evidence ──
  { moduleId: 'smart_evidence',         requiredPermissions: [PERMISSIONS.EVIDENCE_READ], requireAll: false },
  { moduleId: 'evidence_centre',        requiredPermissions: [PERMISSIONS.EVIDENCE_READ], requireAll: false },
  { moduleId: 'evidence_upload',        requiredPermissions: [PERMISSIONS.EVIDENCE_UPLOAD], requireAll: false, forbiddenRoles: [ROLES.EXTERNAL_AUDITOR, ROLES.EXECUTIVE_VIEWER] },
  { moduleId: 'evidence_requirements',  requiredPermissions: [PERMISSIONS.EVIDENCE_READ, PERMISSIONS.AUDIT_EVIDENCE_READ, PERMISSIONS.EXTERNAL_AUDITOR_EVIDENCE_READ], requireAll: false },

  // ── Reports ──
  { moduleId: 'reports_analytics',      requiredPermissions: [PERMISSIONS.REPORTS_READ, PERMISSIONS.CISO_REPORT_READ, PERMISSIONS.EXECUTIVE_REPORT_READ, PERMISSIONS.AUDIT_REPORT_READ, PERMISSIONS.EXTERNAL_AUDITOR_REPORT_READ], requireAll: false },
  { moduleId: 'compliance_heatmap',     requiredPermissions: [PERMISSIONS.REPORTS_READ, PERMISSIONS.EXECUTIVE_COMPLIANCE_STATUS_READ], requireAll: false },
  { moduleId: 'compliance_maturity_scorecard', requiredPermissions: [PERMISSIONS.REPORTS_READ, PERMISSIONS.EXECUTIVE_COMPLIANCE_STATUS_READ], requireAll: false },
  { moduleId: 'readiness_cert',         requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.AUDIT_REPORT_READ, PERMISSIONS.EXECUTIVE_COMPLIANCE_STATUS_READ, PERMISSIONS.EXTERNAL_AUDITOR_REPORT_READ], requireAll: false },

  // ── Governance / Policies ──
  { moduleId: 'policies',               requiredPermissions: [PERMISSIONS.CISO_POLICY_APPROVE, PERMISSIONS.GRC_COMPLIANCE_MANAGE, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.AUDIT_CONTROL_READ, PERMISSIONS.EXTERNAL_AUDITOR_EVIDENCE_READ], requireAll: false },
  { moduleId: 'policy_governance',      requiredPermissions: [PERMISSIONS.CISO_POLICY_APPROVE, PERMISSIONS.GRC_COMPLIANCE_MANAGE], requireAll: false },
  { moduleId: 'management_review',      requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_MANAGE, PERMISSIONS.GRC_COMPLIANCE_MANAGE], requireAll: false },
  { moduleId: 'org_scope',              requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_MANAGE, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.ADMIN_TENANT_SETTINGS_READ], requireAll: false },
  { moduleId: 'departments',            requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.ADMIN_USERS_READ], requireAll: false },

  // ── Assets / Third Parties ──
  { moduleId: 'assets',                 requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.GRC_RISK_READ], requireAll: false, forbiddenRoles: [ROLES.EXTERNAL_AUDITOR, ROLES.EXECUTIVE_VIEWER] },
  { moduleId: 'vendors',               requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ], requireAll: false, forbiddenRoles: [ROLES.EXTERNAL_AUDITOR, ROLES.EXECUTIVE_VIEWER] },
  { moduleId: 'data_information',       requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ], requireAll: false, forbiddenRoles: [ROLES.EXTERNAL_AUDITOR, ROLES.EXECUTIVE_VIEWER] },
  { moduleId: 'security_questionnaire', requiredPermissions: [PERMISSIONS.CISO_COMPLIANCE_READ, PERMISSIONS.GRC_CONTROL_READ, PERMISSIONS.AUDIT_CONTROL_READ], requireAll: false },

  // ── Restricted admin-only ──
  { moduleId: 'integrations',          requiredPermissions: [PERMISSIONS.ADMIN_TENANT_SETTINGS_MANAGE, PERMISSIONS.PLATFORM_CONFIG_MANAGE], requireAll: false, forbiddenRoles: [ROLES.EXTERNAL_AUDITOR, ROLES.EXECUTIVE_VIEWER, ROLES.GRC_ANALYST] },
  { moduleId: 'saas_hub',              requiredPermissions: [PERMISSIONS.PLATFORM_BILLING_READ, PERMISSIONS.ADMIN_TENANT_SETTINGS_READ], requireAll: false, forbiddenRoles: [ROLES.EXTERNAL_AUDITOR, ROLES.EXECUTIVE_VIEWER, ROLES.GRC_ANALYST, ROLES.INTERNAL_AUDITOR] },

  // ── Zero Trust Network Access (ZTNA) ──
  { moduleId: 'ztna',                  requiredPermissions: [PERMISSIONS.ZTNA_VIEWER], requireAll: false },

  // ── ISO/IEC 42001:2023 AI Management System (AIMS) ──
  { moduleId: 'iso42001_dashboard',    requiredPermissions: [PERMISSIONS.AI_GOVERNANCE_READ], requireAll: false },
  { moduleId: 'iso42001_workbench',    requiredPermissions: [PERMISSIONS.AI_GOVERNANCE_READ], requireAll: false },
  { moduleId: 'iso42001_scoping',      requiredPermissions: [PERMISSIONS.AI_GOVERNANCE_READ], requireAll: false },
  { moduleId: 'iso42001_soa',          requiredPermissions: [PERMISSIONS.AI_GOVERNANCE_READ, PERMISSIONS.AI_SOA_MANAGE], requireAll: false },
  { moduleId: 'iso42001_reporting',    requiredPermissions: [PERMISSIONS.AI_GOVERNANCE_READ], requireAll: false },
];

// ---------------------------------------------------------------------------
// 5. PERMISSION CHECK HELPERS
// ---------------------------------------------------------------------------

/**
 * Returns true if the user's permission list satisfies the module requirement.
 */
// Gate 3b-1: every canonical role keeps the AI assistant permission it already
// had implicitly (the AI routes were unauthenticated before this gate).
for (const role of Object.keys(ROLE_PERMISSIONS) as RbacRole[]) {
  const list = ROLE_PERMISSIONS[role];
  if (!list.includes(PERMISSIONS.AI_ASSISTANT_USE)) list.push(PERMISSIONS.AI_ASSISTANT_USE);
}

export function canAccessModule(
  userPermissions: string[],
  userRole: string,
  moduleId: string
): boolean {
  const req = MODULE_PERMISSION_MAP.find(m => m.moduleId === moduleId);
  if (!req) {
    // Module not in map = accessible to all authenticated users by default
    return true;
  }

  // Check forbidden roles first
  if (req.forbiddenRoles?.includes(userRole as RbacRole)) {
    return false;
  }

  const hasPermission = (p: Permission) => userPermissions.includes(p);

  if (req.requireAll) {
    return req.requiredPermissions.every(hasPermission);
  }
  return req.requiredPermissions.some(hasPermission);
}

/**
 * Returns the permissions for a given role (server-side / JWT payload generation).
 */
export function getPermissionsForRole(role: string): Permission[] {
  // Map legacy roles to new canonical roles
  const canonical = mapLegacyRoleToCanonical(role);
  return ROLE_PERMISSIONS[canonical as RbacRole] ?? [];
}

/**
 * Maps the legacy role strings used in the DB / JWT to the new canonical roles.
 * The old system used: SUPER_ADMIN, COMPANY_ADMIN, INTERNAL_AUDITOR, DEPARTMENT_CONTRIBUTOR, EXECUTIVE_VIEWER, PLATFORM_AUDITOR
 */
export function mapLegacyRoleToCanonical(role: string): RbacRole {
  const normalized = role.toUpperCase().replace(/ /g, '_');
  switch (normalized) {
    case 'SUPER_ADMIN':
    case 'SUPER_ADMINISTRATOR':
    case 'PLATFORM_ADMIN':
      return ROLES.SUPER_ADMINISTRATOR;
    case 'COMPANY_ADMIN':
    case 'CISO':
    case 'TENANT_ADMIN':
    case 'COMPLIANCE_MANAGER':
    case 'GRC_MANAGER':
      return ROLES.CISO;
    case 'INTERNAL_AUDITOR':
    case 'AUDITOR':
      return ROLES.INTERNAL_AUDITOR;
    case 'PLATFORM_AUDITOR':
    case 'EXTERNAL_AUDITOR':
      return ROLES.EXTERNAL_AUDITOR;
    case 'GRC_ADMINISTRATOR':
    case 'GRC_ADMIN':
      return ROLES.GRC_ADMINISTRATOR;
    case 'DEPARTMENT_CONTRIBUTOR':
    case 'RISK_OWNER':
    case 'CONTROL_OWNER':
    case 'GRC_ANALYST':
      return ROLES.GRC_ANALYST;
    case 'EXECUTIVE_VIEWER':
    case 'EXECUTIVE':
    case 'READ_ONLY':
    case 'READ ONLY':
      return ROLES.EXECUTIVE_VIEWER;
    default:
      return ROLES.GRC_ANALYST; // safest non-admin default
  }
}

/**
 * Check if a given role can assign another role (privilege escalation prevention).
 * GRC Admins cannot grant CISO or above. Only Super Admin can create other Super Admins.
 */
export function canAssignRole(actorRole: string, targetRole: string): boolean {
  const actor = mapLegacyRoleToCanonical(actorRole);
  const target = mapLegacyRoleToCanonical(targetRole);

  // Only roles with role assignment permission can assign any roles
  const actorPerms = ROLE_PERMISSIONS[actor] || [];
  if (!actorPerms.includes(PERMISSIONS.ADMIN_ROLES_ASSIGN)) {
    return false;
  }

  const rolePriority: Record<RbacRole, number> = {
    [ROLES.EXECUTIVE_VIEWER]:   1,
    [ROLES.GRC_ANALYST]:        2,
    [ROLES.EXTERNAL_AUDITOR]:   2,
    [ROLES.INTERNAL_AUDITOR]:   3,
    [ROLES.GRC_ADMINISTRATOR]:  4,
    [ROLES.CISO]:               5,
    [ROLES.SUPER_ADMINISTRATOR]:10,
  };

  const actorPriority = rolePriority[actor] ?? 0;
  const targetPriority = rolePriority[target] ?? 0;

  // Can only assign roles strictly below your own level
  return actorPriority > targetPriority;
}

/**
 * Return all permissions that a role is allowed to grant to others
 * (i.e., only permissions the actor themselves hold).
 */
export function getDelegatablePermissions(actorRole: string): Permission[] {
  const canonical = mapLegacyRoleToCanonical(actorRole);
  return ROLE_PERMISSIONS[canonical] ?? [];
}
