// ============================================================================
// SKANDA ENTERPRISE GRC: FRONTEND RBAC PERMISSION UTILITY
// Path: src/utils/rbacFrontend.ts
//
// Frontend mirror of the server-side RBAC permission registry.
// Used by:
//   - Sidebar: hide unauthorized navigation items (not disable)
//   - Route guards: redirect unauthorized direct URL access
//   - UI components: hide unauthorized buttons, actions, and cards
//
// Security note: this is purely for UX. The backend ALWAYS enforces
// permissions independently. Never trust frontend-only access control.
// ============================================================================

import type { UserRole } from '../types';

// ---------------------------------------------------------------------------
// Permission identifiers (mirrors server/rbac/permissions.ts)
// ---------------------------------------------------------------------------
export const P = {
  // Platform
  PLATFORM_TENANT_MANAGE:     'platform.tenant.manage',
  PLATFORM_ADMIN_MANAGE:      'platform.admin.manage',
  PLATFORM_ROLES_ASSIGN:      'platform.roles.assign',
  PLATFORM_AUDIT_LOG_READ:    'platform.audit_log.read',
  PLATFORM_CONFIG_MANAGE:     'platform.config.manage',
  PLATFORM_BILLING_READ:      'platform.billing.read',

  // Admin
  ADMIN_USERS_READ:            'admin.users.read',
  ADMIN_USERS_INVITE:          'admin.users.invite',
  ADMIN_USERS_UPDATE:          'admin.users.update',
  ADMIN_ROLES_ASSIGN:          'admin.roles.assign',
  ADMIN_AUDIT_LOG_READ:        'admin.audit_log.read',
  ADMIN_TENANT_SETTINGS_READ:  'admin.tenant_settings.read',
  ADMIN_TENANT_SETTINGS_MANAGE:'admin.tenant_settings.manage',
  ADMIN_ENGAGEMENT_ASSIGN:     'admin.engagement.assign',
  ADMIN_EXTERNAL_ACCESS_MANAGE:'admin.external_access.manage',
  ADMIN_USERS_SUSPEND:         'admin.users.suspend',
  ADMIN_USERS_REVOKE:          'admin.users.revoke',

  // CISO
  CISO_DASHBOARD_READ:         'ciso.dashboard.read',
  CISO_RISK_READ:              'ciso.risk.read',
  CISO_RISK_REVIEW:            'ciso.risk.review',
  CISO_RISK_ACCEPT:            'ciso.risk.accept',
  CISO_COMPLIANCE_READ:        'ciso.compliance.read',
  CISO_COMPLIANCE_MANAGE:      'ciso.compliance.manage',
  CISO_FINDING_READ:           'ciso.finding.read',
  CISO_FINDING_APPROVE:        'ciso.finding.approve',
  CISO_INCIDENT_READ:          'ciso.incident.read',
  CISO_INCIDENT_MANAGE:        'ciso.incident.manage',
  CISO_REMEDIATION_READ:       'ciso.remediation.read',
  CISO_REMEDIATION_APPROVE:    'ciso.remediation.approve',
  CISO_REPORT_READ:            'ciso.report.read',
  CISO_REPORT_EXPORT:          'ciso.report.export',
  CISO_POLICY_APPROVE:         'ciso.policy.approve',
  CISO_SOA_APPROVE:            'ciso.soa.approve',

  // Internal Audit
  AUDIT_ENGAGEMENT_READ:       'audit.engagement.read',
  AUDIT_ENGAGEMENT_MANAGE:     'audit.engagement.manage',
  AUDIT_CONTROL_READ:          'audit.control.read',
  AUDIT_CONTROL_TEST:          'audit.control.test',
  AUDIT_EVIDENCE_READ:         'audit.evidence.read',
  AUDIT_EVIDENCE_VERIFY:       'audit.evidence.verify',
  AUDIT_OBSERVATION_CREATE:    'audit.observation.create',
  AUDIT_FINDING_READ:          'audit.finding.read',
  AUDIT_REPORT_READ:           'audit.report.read',
  AUDIT_REPORT_EXPORT:         'audit.report.export',
  AUDIT_SCHEDULE_READ:         'audit.schedule.read',

  // External Audit
  EXT_ENGAGEMENT_READ:         'external_auditor.engagement.read',
  EXT_EVIDENCE_READ:           'external_auditor.evidence.read',
  EXT_OBSERVATION_CREATE:      'external_auditor.observation.create',
  EXT_REPORT_READ:             'external_auditor.report.read',
  EXT_REPORT_EXPORT:           'external_auditor.report.export',

  // GRC Admin
  GRC_USERS_MANAGE:            'grc.users.manage',
  GRC_WORKFLOWS_MANAGE:        'grc.workflows.manage',
  GRC_COMPLIANCE_MANAGE:       'grc.compliance.manage',
  GRC_ROLES_ASSIGN:            'grc.roles.assign',
  GRC_AUDIT_SCHEDULE_MANAGE:   'grc.audit_schedule.manage',
  GRC_FRAMEWORK_MANAGE:        'grc.framework.manage',

  // GRC Analyst
  GRC_TASK_READ:               'grc.task.read',
  GRC_TASK_EXECUTE:            'grc.task.execute',
  GRC_RISK_READ:               'grc.risk.read',
  GRC_RISK_CREATE:             'grc.risk.create',
  GRC_RISK_UPDATE:             'grc.risk.update',
  GRC_CONTROL_READ:            'grc.control.read',
  GRC_CONTROL_MANAGE:          'grc.control.manage',
  GRC_EVIDENCE_READ:           'grc.evidence.read',
  GRC_EVIDENCE_SUBMIT:         'grc.evidence.submit',
  GRC_ASSESSMENT_READ:         'grc.assessment.read',
  GRC_ASSESSMENT_EXECUTE:      'grc.assessment.execute',
  GRC_FINDING_READ:            'grc.finding.read',
  GRC_FINDING_CREATE:          'grc.finding.create',
  GRC_REMEDIATION_READ:        'grc.remediation.read',
  GRC_REMEDIATION_EXECUTE:     'grc.remediation.execute',

  // Evidence
  EVIDENCE_READ:               'evidence.read',
  EVIDENCE_UPLOAD:             'evidence.upload',
  EVIDENCE_VERIFY:             'evidence.verify',
  EVIDENCE_DELETE:             'evidence.delete',
  EVIDENCE_DOWNLOAD:           'evidence.download',

  // Reports
  REPORTS_READ:                'reports.read',
  REPORTS_EXPORT:              'reports.export',

  // Executive
  EXECUTIVE_DASHBOARD_READ:    'executive.dashboard.read',
  EXECUTIVE_RISK_SUMMARY_READ: 'executive.risk_summary.read',
  EXECUTIVE_COMPLIANCE_STATUS_READ: 'executive.compliance_status.read',
  EXECUTIVE_REPORT_READ:       'executive.report.read',
} as const;

export type PermissionKey = typeof P[keyof typeof P];

// ---------------------------------------------------------------------------
// Role → permission mapping (frontend copy for UI rendering decisions)
// ---------------------------------------------------------------------------
const ROLE_PERMISSIONS_FE: Record<string, PermissionKey[]> = {
  SUPER_ADMINISTRATOR: [
    P.PLATFORM_TENANT_MANAGE, P.PLATFORM_ADMIN_MANAGE, P.PLATFORM_ROLES_ASSIGN,
    P.PLATFORM_AUDIT_LOG_READ, P.PLATFORM_CONFIG_MANAGE, P.PLATFORM_BILLING_READ,
    P.ADMIN_USERS_READ, P.ADMIN_USERS_INVITE, P.ADMIN_ROLES_ASSIGN, P.ADMIN_AUDIT_LOG_READ,
    P.ADMIN_TENANT_SETTINGS_READ, P.ADMIN_TENANT_SETTINGS_MANAGE, P.ADMIN_ENGAGEMENT_ASSIGN,
    P.ADMIN_EXTERNAL_ACCESS_MANAGE, P.ADMIN_USERS_SUSPEND, P.ADMIN_USERS_REVOKE,
    P.CISO_DASHBOARD_READ, P.CISO_RISK_READ, P.CISO_REPORT_READ, P.CISO_REPORT_EXPORT,
    P.EVIDENCE_READ, P.EVIDENCE_UPLOAD, P.EVIDENCE_VERIFY, P.EVIDENCE_DELETE, P.EVIDENCE_DOWNLOAD,
    P.REPORTS_READ, P.REPORTS_EXPORT,
  ],
  SUPER_ADMIN: [ // legacy alias
    P.PLATFORM_TENANT_MANAGE, P.PLATFORM_ADMIN_MANAGE, P.PLATFORM_ROLES_ASSIGN,
    P.PLATFORM_AUDIT_LOG_READ, P.PLATFORM_CONFIG_MANAGE, P.PLATFORM_BILLING_READ,
    P.ADMIN_USERS_READ, P.ADMIN_USERS_INVITE, P.ADMIN_ROLES_ASSIGN, P.ADMIN_AUDIT_LOG_READ,
    P.ADMIN_TENANT_SETTINGS_READ, P.ADMIN_TENANT_SETTINGS_MANAGE, P.ADMIN_ENGAGEMENT_ASSIGN,
    P.ADMIN_EXTERNAL_ACCESS_MANAGE, P.ADMIN_USERS_SUSPEND, P.ADMIN_USERS_REVOKE,
    P.CISO_DASHBOARD_READ, P.CISO_RISK_READ, P.CISO_REPORT_READ, P.CISO_REPORT_EXPORT,
    P.EVIDENCE_READ, P.EVIDENCE_UPLOAD, P.EVIDENCE_VERIFY, P.EVIDENCE_DELETE, P.EVIDENCE_DOWNLOAD,
    P.REPORTS_READ, P.REPORTS_EXPORT,
  ],
  CISO: [
    P.CISO_DASHBOARD_READ, P.CISO_RISK_READ, P.CISO_RISK_REVIEW, P.CISO_RISK_ACCEPT,
    P.CISO_COMPLIANCE_READ, P.CISO_COMPLIANCE_MANAGE, P.CISO_FINDING_READ, P.CISO_FINDING_APPROVE,
    P.CISO_INCIDENT_READ, P.CISO_INCIDENT_MANAGE, P.CISO_REMEDIATION_READ, P.CISO_REMEDIATION_APPROVE,
    P.CISO_REPORT_READ, P.CISO_REPORT_EXPORT, P.CISO_POLICY_APPROVE, P.CISO_SOA_APPROVE,
    P.GRC_RISK_READ, P.GRC_RISK_CREATE, P.GRC_RISK_UPDATE,
    P.GRC_CONTROL_READ, P.GRC_CONTROL_MANAGE, P.GRC_ASSESSMENT_READ, P.GRC_ASSESSMENT_EXECUTE,
    P.GRC_FINDING_READ, P.GRC_FINDING_CREATE, P.GRC_REMEDIATION_READ, P.GRC_REMEDIATION_EXECUTE,
    P.GRC_TASK_READ, P.GRC_EVIDENCE_READ,
    P.EVIDENCE_READ, P.EVIDENCE_UPLOAD, P.EVIDENCE_VERIFY, P.EVIDENCE_DELETE, P.EVIDENCE_DOWNLOAD,
    P.REPORTS_READ, P.REPORTS_EXPORT,
    P.AUDIT_ENGAGEMENT_READ, P.AUDIT_ENGAGEMENT_MANAGE, P.AUDIT_FINDING_READ,
    P.AUDIT_REPORT_READ, P.AUDIT_REPORT_EXPORT, P.AUDIT_SCHEDULE_READ,
    P.ADMIN_USERS_READ, P.ADMIN_USERS_INVITE, P.ADMIN_USERS_UPDATE, P.ADMIN_USERS_SUSPEND, P.ADMIN_USERS_REVOKE,
    P.ADMIN_ROLES_ASSIGN, P.ADMIN_AUDIT_LOG_READ, P.ADMIN_TENANT_SETTINGS_READ, P.ADMIN_TENANT_SETTINGS_MANAGE,
    P.ADMIN_ENGAGEMENT_ASSIGN, P.ADMIN_EXTERNAL_ACCESS_MANAGE,
  ],
  COMPANY_ADMIN: [ // legacy alias for CISO
    P.CISO_DASHBOARD_READ, P.CISO_RISK_READ, P.CISO_RISK_REVIEW, P.CISO_RISK_ACCEPT,
    P.CISO_COMPLIANCE_READ, P.CISO_COMPLIANCE_MANAGE, P.CISO_FINDING_READ, P.CISO_FINDING_APPROVE,
    P.CISO_INCIDENT_READ, P.CISO_INCIDENT_MANAGE, P.CISO_REMEDIATION_READ, P.CISO_REMEDIATION_APPROVE,
    P.CISO_REPORT_READ, P.CISO_REPORT_EXPORT, P.CISO_POLICY_APPROVE, P.CISO_SOA_APPROVE,
    P.GRC_RISK_READ, P.GRC_RISK_CREATE, P.GRC_RISK_UPDATE, P.GRC_CONTROL_READ, P.GRC_CONTROL_MANAGE,
    P.GRC_ASSESSMENT_READ, P.GRC_ASSESSMENT_EXECUTE, P.GRC_FINDING_READ, P.GRC_FINDING_CREATE,
    P.GRC_REMEDIATION_READ, P.GRC_REMEDIATION_EXECUTE, P.GRC_TASK_READ, P.GRC_EVIDENCE_READ,
    P.EVIDENCE_READ, P.EVIDENCE_UPLOAD, P.EVIDENCE_VERIFY, P.EVIDENCE_DELETE, P.EVIDENCE_DOWNLOAD,
    P.REPORTS_READ, P.REPORTS_EXPORT,
    P.AUDIT_ENGAGEMENT_READ, P.AUDIT_ENGAGEMENT_MANAGE, P.AUDIT_FINDING_READ,
    P.AUDIT_REPORT_READ, P.AUDIT_REPORT_EXPORT, P.AUDIT_SCHEDULE_READ,
    P.ADMIN_USERS_READ, P.ADMIN_USERS_INVITE, P.ADMIN_ROLES_ASSIGN, P.ADMIN_AUDIT_LOG_READ,
    P.ADMIN_TENANT_SETTINGS_READ, P.ADMIN_TENANT_SETTINGS_MANAGE, P.ADMIN_ENGAGEMENT_ASSIGN,
    P.ADMIN_EXTERNAL_ACCESS_MANAGE, P.ADMIN_USERS_SUSPEND,
  ],
  INTERNAL_AUDITOR: [
    P.AUDIT_ENGAGEMENT_READ, P.AUDIT_ENGAGEMENT_MANAGE, P.AUDIT_CONTROL_READ, P.AUDIT_CONTROL_TEST,
    P.AUDIT_EVIDENCE_READ, P.AUDIT_EVIDENCE_VERIFY, P.AUDIT_OBSERVATION_CREATE, P.AUDIT_FINDING_READ,
    P.AUDIT_REPORT_READ, P.AUDIT_REPORT_EXPORT, P.AUDIT_SCHEDULE_READ,
    P.EVIDENCE_READ, P.EVIDENCE_VERIFY, P.EVIDENCE_DOWNLOAD,
    P.GRC_RISK_READ, P.GRC_CONTROL_READ, P.GRC_FINDING_READ, P.GRC_REMEDIATION_READ,
    P.GRC_ASSESSMENT_READ, P.GRC_EVIDENCE_READ,
    P.REPORTS_READ, P.REPORTS_EXPORT,
  ],
  EXTERNAL_AUDITOR: [
    P.EXT_ENGAGEMENT_READ, P.EXT_EVIDENCE_READ, P.EXT_OBSERVATION_CREATE, P.EXT_REPORT_READ, P.EXT_REPORT_EXPORT,
    P.EVIDENCE_READ, P.EVIDENCE_DOWNLOAD,
  ],
  PLATFORM_AUDITOR: [ // legacy alias for EXTERNAL_AUDITOR
    P.EXT_ENGAGEMENT_READ, P.EXT_EVIDENCE_READ, P.EXT_OBSERVATION_CREATE, P.EXT_REPORT_READ, P.EXT_REPORT_EXPORT,
    P.EVIDENCE_READ, P.EVIDENCE_DOWNLOAD,
  ],
  GRC_ADMINISTRATOR: [
    P.ADMIN_USERS_READ, P.ADMIN_USERS_INVITE, P.ADMIN_USERS_SUSPEND,
    P.ADMIN_ENGAGEMENT_ASSIGN, P.ADMIN_EXTERNAL_ACCESS_MANAGE, P.ADMIN_AUDIT_LOG_READ,
    P.ADMIN_TENANT_SETTINGS_READ, P.ADMIN_TENANT_SETTINGS_MANAGE,
    P.GRC_ROLES_ASSIGN, P.GRC_WORKFLOWS_MANAGE, P.GRC_COMPLIANCE_MANAGE,
    P.GRC_AUDIT_SCHEDULE_MANAGE, P.GRC_FRAMEWORK_MANAGE,
    P.GRC_RISK_READ, P.GRC_CONTROL_READ, P.GRC_ASSESSMENT_READ, P.GRC_EVIDENCE_READ,
    P.GRC_FINDING_READ, P.GRC_TASK_READ, P.GRC_REMEDIATION_READ,
    P.EVIDENCE_READ, P.EVIDENCE_DOWNLOAD, P.EVIDENCE_UPLOAD,
    P.REPORTS_READ, P.REPORTS_EXPORT,
    P.AUDIT_ENGAGEMENT_READ, P.AUDIT_SCHEDULE_READ, P.AUDIT_FINDING_READ, P.AUDIT_REPORT_READ,
  ],
  GRC_ANALYST: [
    P.GRC_TASK_READ, P.GRC_TASK_EXECUTE, P.GRC_RISK_READ, P.GRC_RISK_CREATE, P.GRC_RISK_UPDATE,
    P.GRC_CONTROL_READ, P.GRC_CONTROL_MANAGE, P.GRC_EVIDENCE_READ, P.GRC_EVIDENCE_SUBMIT,
    P.GRC_ASSESSMENT_READ, P.GRC_ASSESSMENT_EXECUTE, P.GRC_FINDING_READ, P.GRC_FINDING_CREATE,
    P.GRC_REMEDIATION_READ, P.GRC_REMEDIATION_EXECUTE,
    P.EVIDENCE_READ, P.EVIDENCE_UPLOAD, P.EVIDENCE_DOWNLOAD,
    P.REPORTS_READ,
  ],
  DEPARTMENT_CONTRIBUTOR: [ // legacy alias for GRC_ANALYST
    P.GRC_TASK_READ, P.GRC_TASK_EXECUTE, P.GRC_RISK_READ, P.GRC_CONTROL_READ, P.GRC_EVIDENCE_READ,
    P.GRC_EVIDENCE_SUBMIT, P.GRC_REMEDIATION_READ, P.GRC_REMEDIATION_EXECUTE,
    P.EVIDENCE_READ, P.EVIDENCE_UPLOAD, P.EVIDENCE_DOWNLOAD,
    P.REPORTS_READ,
  ],
  EXECUTIVE_VIEWER: [
    P.EXECUTIVE_DASHBOARD_READ, P.EXECUTIVE_RISK_SUMMARY_READ,
    P.EXECUTIVE_COMPLIANCE_STATUS_READ, P.EXECUTIVE_REPORT_READ,
    P.REPORTS_READ, P.EVIDENCE_READ,
  ],
};

// ---------------------------------------------------------------------------
// Module access map (mirrors server/rbac/permissions.ts MODULE_PERMISSION_MAP)
// ---------------------------------------------------------------------------
type ModuleRule = {
  any?: PermissionKey[];   // allow if user has any of these
  all?: PermissionKey[];   // allow if user has all of these
  forbidRoles?: string[];  // always deny these roles
};

const MODULE_RULES: Record<string, ModuleRule> = {
  // ── Super Admin only ──
  super_admin_portfolio:     { any: [P.PLATFORM_TENANT_MANAGE] },
  platform_admin:            { any: [P.PLATFORM_ADMIN_MANAGE] },
  platform_audit_log:        { any: [P.PLATFORM_AUDIT_LOG_READ] },
  platform_config:           { any: [P.PLATFORM_CONFIG_MANAGE] },
  saas_hub:                  { any: [P.PLATFORM_BILLING_READ, P.ADMIN_TENANT_SETTINGS_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER', 'GRC_ANALYST', 'DEPARTMENT_CONTRIBUTOR', 'INTERNAL_AUDITOR'] },

  // ── Admin ──
  settings_users:            { any: [P.ADMIN_USERS_READ, P.GRC_ROLES_ASSIGN] },
  user_access_management:    { any: [P.ADMIN_USERS_READ, P.GRC_ROLES_ASSIGN] },
  settings:                  { any: [P.ADMIN_TENANT_SETTINGS_READ, P.PLATFORM_CONFIG_MANAGE] },
  audit_trail:               { any: [P.ADMIN_AUDIT_LOG_READ, P.PLATFORM_AUDIT_LOG_READ] },
  integrations:              { any: [P.ADMIN_TENANT_SETTINGS_MANAGE, P.PLATFORM_CONFIG_MANAGE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER', 'GRC_ANALYST', 'DEPARTMENT_CONTRIBUTOR'] },
  workflows:                 { any: [P.GRC_WORKFLOWS_MANAGE, P.ADMIN_TENANT_SETTINGS_MANAGE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },

  // ── Dashboard / Home ──
  command_center:            { any: [P.CISO_DASHBOARD_READ, P.EXECUTIVE_DASHBOARD_READ, P.AUDIT_ENGAGEMENT_READ, P.GRC_TASK_READ, P.EXT_ENGAGEMENT_READ] },
  executive_view:            { any: [P.CISO_DASHBOARD_READ, P.EXECUTIVE_DASHBOARD_READ, P.REPORTS_READ] },
  next_best_action:          { any: [P.CISO_COMPLIANCE_READ, P.GRC_TASK_READ, P.AUDIT_ENGAGEMENT_READ] },
  guided_journey:            { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },

  // ── My Work ──
  tasks:                     { any: [P.GRC_TASK_READ, P.GRC_TASK_EXECUTE, P.AUDIT_ENGAGEMENT_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  remediation_queue:         { any: [P.GRC_REMEDIATION_READ, P.CISO_REMEDIATION_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  my_evidence:               { any: [P.EVIDENCE_UPLOAD, P.GRC_EVIDENCE_SUBMIT], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  my_policies:               { any: [P.CISO_POLICY_APPROVE, P.GRC_CONTROL_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },

  // ── Governance ──
  org_scope:                 { any: [P.CISO_COMPLIANCE_MANAGE, P.GRC_CONTROL_READ, P.ADMIN_TENANT_SETTINGS_READ] },
  departments:               { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.ADMIN_USERS_READ] },
  organizational_discovery:  { any: [P.CISO_COMPLIANCE_MANAGE, P.GRC_CONTROL_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  policy_governance:         { any: [P.CISO_POLICY_APPROVE, P.GRC_COMPLIANCE_MANAGE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  stakeholder_obligations:   { any: [P.CISO_COMPLIANCE_MANAGE, P.GRC_CONTROL_READ] },
  policies:                  { any: [P.CISO_POLICY_APPROVE, P.GRC_COMPLIANCE_MANAGE, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_EVIDENCE_READ] },
  management_review:         { any: [P.CISO_COMPLIANCE_MANAGE, P.GRC_COMPLIANCE_MANAGE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },

  // ── Compliance ──
  compliance_programs:       { any: [P.CISO_COMPLIANCE_READ, P.GRC_COMPLIANCE_MANAGE, P.EXECUTIVE_COMPLIANCE_STATUS_READ, P.AUDIT_ENGAGEMENT_READ, P.EXT_ENGAGEMENT_READ] },
  frameworks:                { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ] },
  mapping_explorer:          { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_ENGAGEMENT_READ] },
  iso27001:                  { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXECUTIVE_COMPLIANCE_STATUS_READ, P.EXT_ENGAGEMENT_READ] },
  iso27001_dashboard:        { any: [P.CISO_DASHBOARD_READ, P.GRC_ASSESSMENT_READ, P.EXECUTIVE_COMPLIANCE_STATUS_READ, P.AUDIT_ENGAGEMENT_READ] },
  iso27001_workbench:        { any: [P.CISO_COMPLIANCE_MANAGE, P.GRC_CONTROL_MANAGE, P.AUDIT_CONTROL_TEST, P.EXT_ENGAGEMENT_READ] },
  iso27001_clauses:          { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_ENGAGEMENT_READ] },
  mas_trm:                   { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_ENGAGEMENT_READ, P.EXT_ENGAGEMENT_READ] },
  mas_dashboard:             { any: [P.CISO_DASHBOARD_READ, P.GRC_ASSESSMENT_READ, P.EXECUTIVE_COMPLIANCE_STATUS_READ] },
  mas_overview:              { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_ENGAGEMENT_READ] },
  mas_assessment_workbench:  { any: [P.CISO_COMPLIANCE_MANAGE, P.GRC_CONTROL_MANAGE, P.AUDIT_CONTROL_TEST, P.EXT_ENGAGEMENT_READ] },
  mas_checklist:             { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_ENGAGEMENT_READ] },
  mas_reporting:             { any: [P.CISO_REPORT_READ, P.AUDIT_REPORT_READ, P.EXECUTIVE_REPORT_READ, P.EXT_REPORT_READ] },
  mas_policy_generator:      { any: [P.CISO_POLICY_APPROVE, P.GRC_COMPLIANCE_MANAGE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER', 'GRC_ANALYST', 'DEPARTMENT_CONTRIBUTOR', 'INTERNAL_AUDITOR'] },
  iso42001:                  { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ] },
  iso42001_dashboard:        { any: [P.CISO_DASHBOARD_READ, P.GRC_ASSESSMENT_READ, P.EXECUTIVE_COMPLIANCE_STATUS_READ] },
  iso42001_workbench:        { any: [P.CISO_COMPLIANCE_MANAGE, P.GRC_CONTROL_MANAGE, P.AUDIT_CONTROL_TEST] },
  iso42001_scoping:          { any: [P.CISO_COMPLIANCE_MANAGE, P.GRC_COMPLIANCE_MANAGE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  iso42001_reporting:        { any: [P.CISO_REPORT_READ, P.AUDIT_REPORT_READ, P.EXECUTIVE_REPORT_READ] },
  dpdp:                      { any: [P.CISO_COMPLIANCE_READ, P.GRC_COMPLIANCE_MANAGE, P.GRC_CONTROL_READ] },
  live_monitoring:           { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ] },
  gap_assessment:            { any: [P.CISO_COMPLIANCE_READ, P.GRC_ASSESSMENT_READ, P.AUDIT_ENGAGEMENT_READ, P.EXT_ENGAGEMENT_READ] },
  crosswalk:                 { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_ENGAGEMENT_READ] },
  cross_framework_crosswalk: { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_ENGAGEMENT_READ] },
  statement_of_applicability:{ any: [P.CISO_SOA_APPROVE, P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_ENGAGEMENT_READ] },

  // ── Risk ──
  risk_assessment:           { any: [P.CISO_RISK_READ, P.GRC_RISK_READ, P.EXECUTIVE_RISK_SUMMARY_READ, P.AUDIT_ENGAGEMENT_READ] },
  configurable_risk_matrix:  { any: [P.CISO_RISK_READ, P.GRC_RISK_READ] },
  risk_map:                  { any: [P.CISO_RISK_READ, P.GRC_RISK_READ, P.EXECUTIVE_RISK_SUMMARY_READ, P.AUDIT_ENGAGEMENT_READ] },
  risk_treatment:            { any: [P.CISO_RISK_REVIEW, P.GRC_RISK_UPDATE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  exceptions:                { any: [P.CISO_RISK_ACCEPT, P.GRC_RISK_CREATE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  board_risk_appetite:       { any: [P.CISO_RISK_READ, P.EXECUTIVE_RISK_SUMMARY_READ] },

  // ── Controls & Evidence ──
  control_library:           { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ, P.EXT_ENGAGEMENT_READ] },
  control_testing:           { any: [P.AUDIT_CONTROL_TEST, P.CISO_COMPLIANCE_MANAGE, P.GRC_CONTROL_MANAGE], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  smart_evidence:            { any: [P.EVIDENCE_READ] },
  evidence_centre:           { any: [P.EVIDENCE_READ, P.AUDIT_EVIDENCE_READ, P.EXT_EVIDENCE_READ] },
  evidence_upload:           { any: [P.EVIDENCE_UPLOAD], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  evidence_requirements:     { any: [P.EVIDENCE_READ, P.AUDIT_EVIDENCE_READ, P.EXT_EVIDENCE_READ] },
  entity_lineage_graph:      { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ] },

  // ── Audit ──
  internal_audit:            { any: [P.AUDIT_ENGAGEMENT_READ, P.CISO_FINDING_READ] },
  auditor_clean_room:        { any: [P.AUDIT_ENGAGEMENT_READ] },
  auditor_portal:            { any: [P.AUDIT_ENGAGEMENT_READ, P.EXT_ENGAGEMENT_READ] },
  external_audit:            { any: [P.EXT_ENGAGEMENT_READ, P.AUDIT_ENGAGEMENT_READ] },
  findings_capa:             { any: [P.AUDIT_FINDING_READ, P.CISO_FINDING_READ, P.GRC_FINDING_READ, P.EXT_OBSERVATION_CREATE] },
  remediation_desk:          { any: [P.CISO_REMEDIATION_READ, P.GRC_REMEDIATION_READ, P.AUDIT_FINDING_READ] },
  stage_gate_verifier:       { any: [P.AUDIT_ENGAGEMENT_READ] },
  audit_sampling_calculator: { any: [P.AUDIT_ENGAGEMENT_READ] },

  // ── Assets & Third Parties ──
  assets:                    { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.GRC_RISK_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  vendors:                   { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  security_questionnaire:    { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_CONTROL_READ] },
  trust_center:              { any: [P.CISO_REPORT_READ, P.REPORTS_READ, P.EXT_REPORT_READ] },
  mas_critical_systems:      { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ, P.AUDIT_ENGAGEMENT_READ] },
  data_information:          { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },

  // ── Reports ──
  reports_analytics:         { any: [P.REPORTS_READ, P.CISO_REPORT_READ, P.EXECUTIVE_REPORT_READ, P.AUDIT_REPORT_READ, P.EXT_REPORT_READ] },
  ciso_executive_summary:    { any: [P.CISO_REPORT_READ, P.REPORTS_READ] },
  board_deck:                { any: [P.CISO_REPORT_READ, P.REPORTS_READ, P.EXECUTIVE_REPORT_READ] },
  compliance_heatmap:        { any: [P.REPORTS_READ, P.EXECUTIVE_COMPLIANCE_STATUS_READ] },
  compliance_maturity_scorecard: { any: [P.REPORTS_READ, P.EXECUTIVE_COMPLIANCE_STATUS_READ] },
  readiness_cert:            { any: [P.CISO_COMPLIANCE_READ, P.AUDIT_REPORT_READ, P.EXECUTIVE_COMPLIANCE_STATUS_READ, P.EXT_REPORT_READ] },
  standards_academy:         { any: [P.REPORTS_READ, P.GRC_CONTROL_READ] },

  // ── Incidents / Service ──
  incidents:                 { any: [P.CISO_INCIDENT_READ, P.GRC_FINDING_READ] },
  mas_incident_notification: { any: [P.CISO_INCIDENT_READ, P.GRC_FINDING_READ] },
  support_centre:            { any: [P.CISO_COMPLIANCE_READ, P.GRC_TASK_READ, P.ADMIN_USERS_READ] },
  my_cases:                  { any: [P.GRC_TASK_READ] },
  sla_monitor:               { any: [P.CISO_COMPLIANCE_READ, P.ADMIN_TENANT_SETTINGS_READ] },
  problem_management:        { any: [P.CISO_INCIDENT_MANAGE, P.GRC_COMPLIANCE_MANAGE] },

  // ── Intelligence (restricted) ──
  ai_advisor:                { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  brandguard:                { any: [P.CISO_COMPLIANCE_READ, P.GRC_CONTROL_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR'] },
  attack_surface:            { any: [P.CISO_COMPLIANCE_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER', 'GRC_ANALYST', 'DEPARTMENT_CONTRIBUTOR'] },
  threat_intel:              { any: [P.CISO_COMPLIANCE_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  dark_web:                  { any: [P.CISO_COMPLIANCE_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER', 'GRC_ANALYST', 'DEPARTMENT_CONTRIBUTOR'] },
  logo_monitoring:           { any: [P.CISO_COMPLIANCE_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER'] },
  takedowns:                 { any: [P.CISO_COMPLIANCE_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER', 'GRC_ANALYST', 'DEPARTMENT_CONTRIBUTOR', 'INTERNAL_AUDITOR'] },
  cyber_crisis_war_room:     { any: [P.CISO_INCIDENT_READ], forbidRoles: ['EXTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXECUTIVE_VIEWER', 'GRC_ANALYST', 'DEPARTMENT_CONTRIBUTOR'] },
};

// ---------------------------------------------------------------------------
// Core access-check function
// ---------------------------------------------------------------------------

/**
 * Returns true if the user (identified by role + permission array) can
 * access the given module. Used by both Sidebar and route guards.
 *
 * The function returns `false` (DENY) for any module with a rule if the
 * user doesn't satisfy it. Modules without a rule default to ALLOW
 * (general utility modules accessible to all authenticated users).
 */
export function canAccessModuleFE(
  role: string,
  permissions: string[],
  moduleId: string
): boolean {
  const rule = MODULE_RULES[moduleId];
  if (!rule) {
    // No rule = accessible to all authenticated users
    return true;
  }

  // Forbidden role check (always deny regardless of permissions)
  if (rule.forbidRoles?.includes(role)) {
    return false;
  }

  // Super admin bypass
  const normalizedRole = role.toUpperCase().replace(/ /g, '_');
  if (normalizedRole === 'SUPER_ADMIN' || normalizedRole === 'SUPER_ADMINISTRATOR') {
    return true;
  }

  // 'any' check
  if (rule.any && rule.any.length > 0) {
    return rule.any.some(p => permissions.includes(p));
  }
  // 'all' check
  if (rule.all && rule.all.length > 0) {
    return rule.all.every(p => permissions.includes(p));
  }

  return false;
}

/**
 * Returns the effective permissions for a role (frontend).
 * Falls back to the role-based map if no server-issued permission list is available.
 */
export function getEffectivePermissions(role: string, serverPermissions?: string[]): PermissionKey[] {
  const normalizedRole = role.toUpperCase().replace(/ /g, '_');
  const roleDefaults = ROLE_PERMISSIONS_FE[normalizedRole] ?? ROLE_PERMISSIONS_FE['EXECUTIVE_VIEWER'];
  if (serverPermissions && serverPermissions.length > 0) {
    // Only treat serverPermissions as authoritative when they use the canonical dot vocabulary
    // (ignoring legacy colon-delimited persona descriptors like "risk:all").
    const canonicalPerms = serverPermissions.filter((p) => p.includes('.')) as PermissionKey[];
    if (canonicalPerms.length > 0) {
      return Array.from(new Set([...canonicalPerms, ...roleDefaults]));
    }
  }
  return roleDefaults;
}

/**
 * Check a single permission for the current user.
 */
export function hasPermission(
  permissions: string[],
  permission: PermissionKey
): boolean {
  return permissions.includes(permission);
}

/**
 * Returns true if the user can perform any write/mutation action
 * (used to hide action buttons for read-only roles).
 */
export function isReadOnlyRole(role: string): boolean {
  const normalizedRole = role.toUpperCase().replace(/ /g, '_');
  return normalizedRole === 'EXECUTIVE_VIEWER' || normalizedRole === 'READ_ONLY';
}

/**
 * Returns true if the user is an external auditor (most restricted role).
 */
export function isExternalAuditor(role: string): boolean {
  const normalizedRole = role.toUpperCase().replace(/ /g, '_');
  return normalizedRole === 'EXTERNAL_AUDITOR' || normalizedRole === 'PLATFORM_AUDITOR';
}
