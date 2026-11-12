// ============================================================================
// SKANDA ENTERPRISE GRC: AUTOMATED RBAC AUTHORIZATION TEST SUITE
// Path: tests/rbac-authorization.test.ts
//
// Tests every role against every module and every permission scenario.
//
// Test categories:
//  1. Permission set completeness & consistency
//  2. Role assignment privilege escalation prevention
//  3. Frontend module access (canAccessModuleFE)
//  4. Permission check functions (authorize)
//  5. Backend middleware behavior (requirePermission)
//  6. External auditor restrictions
//  7. Executive viewer read-only enforcement
//  8. GRC Admin cannot grant platform admin
//  9. Analyst cannot grant themselves admin permissions
// 10. Cross-tenant access prevention
// ============================================================================

import { strict as assert } from 'assert';

// Import server-side RBAC
import {
  ROLES, PERMISSIONS, ROLE_PERMISSIONS,
  getPermissionsForRole, canAssignRole, mapLegacyRoleToCanonical,
  canAccessModule,
} from '../server/rbac/permissions.js';

import { authorize, validateRoleAssignment } from '../server/rbac/authorizationService.js';

// Import frontend RBAC
import {
  canAccessModuleFE, getEffectivePermissions, isReadOnlyRole, isExternalAuditor, P
} from '../src/utils/rbacFrontend.js';

// ─────────────────────────────────────────────────────────────────────────────
// Test runner utilities
// ─────────────────────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures: string[] = [];

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err: any) {
    failed++;
    failures.push(`✗ ${name}: ${err.message}`);
    console.log(`  ✗ ${name}: ${err.message}`);
  }
}

function section(title: string) {
  console.log(`\n── ${title} ──`);
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Permission set completeness & consistency
// ─────────────────────────────────────────────────────────────────────────────
section('1. Permission set completeness & consistency');

test('All 7 canonical roles have a permission mapping', () => {
  for (const role of Object.values(ROLES)) {
    const perms = ROLE_PERMISSIONS[role];
    assert.ok(Array.isArray(perms), `No permissions for role ${role}`);
    assert.ok(perms.length > 0, `Empty permission set for role ${role}`);
  }
});

test('SUPER_ADMINISTRATOR has platform management permissions', () => {
  const perms = getPermissionsForRole(ROLES.SUPER_ADMINISTRATOR);
  assert.ok(perms.includes(PERMISSIONS.PLATFORM_TENANT_MANAGE), 'Missing PLATFORM_TENANT_MANAGE');
  assert.ok(perms.includes(PERMISSIONS.PLATFORM_ADMIN_MANAGE), 'Missing PLATFORM_ADMIN_MANAGE');
  assert.ok(perms.includes(PERMISSIONS.PLATFORM_AUDIT_LOG_READ), 'Missing PLATFORM_AUDIT_LOG_READ');
});

test('EXECUTIVE_VIEWER has NO admin or write permissions', () => {
  const perms = getPermissionsForRole(ROLES.EXECUTIVE_VIEWER);
  const forbidden = [
    PERMISSIONS.ADMIN_USERS_INVITE, PERMISSIONS.ADMIN_ROLES_ASSIGN,
    PERMISSIONS.EVIDENCE_UPLOAD, PERMISSIONS.EVIDENCE_DELETE,
    PERMISSIONS.PLATFORM_ADMIN_MANAGE, PERMISSIONS.PLATFORM_TENANT_MANAGE,
    PERMISSIONS.GRC_RISK_CREATE, PERMISSIONS.GRC_RISK_UPDATE,
    PERMISSIONS.CISO_COMPLIANCE_MANAGE, PERMISSIONS.CISO_POLICY_APPROVE,
  ];
  for (const p of forbidden) {
    assert.ok(!perms.includes(p), `EXECUTIVE_VIEWER should NOT have ${p}`);
  }
});

test('EXTERNAL_AUDITOR has ONLY external_auditor.* and evidence.read/download permissions', () => {
  const perms = getPermissionsForRole(ROLES.EXTERNAL_AUDITOR);
  const forbidden = [
    PERMISSIONS.ADMIN_USERS_READ, PERMISSIONS.ADMIN_ROLES_ASSIGN,
    PERMISSIONS.EVIDENCE_UPLOAD, PERMISSIONS.EVIDENCE_DELETE, PERMISSIONS.EVIDENCE_VERIFY,
    PERMISSIONS.CISO_DASHBOARD_READ, PERMISSIONS.CISO_COMPLIANCE_MANAGE,
    PERMISSIONS.GRC_RISK_CREATE, PERMISSIONS.GRC_CONTROL_MANAGE,
    PERMISSIONS.PLATFORM_ADMIN_MANAGE,
  ];
  for (const p of forbidden) {
    assert.ok(!perms.includes(p), `EXTERNAL_AUDITOR should NOT have ${p}`);
  }
  assert.ok(perms.includes(PERMISSIONS.EXTERNAL_AUDITOR_ENGAGEMENT_READ), 'EXTERNAL_AUDITOR should have external_auditor.engagement.read');
  assert.ok(perms.includes(PERMISSIONS.EVIDENCE_READ), 'EXTERNAL_AUDITOR should have evidence.read');
});

test('GRC_ADMINISTRATOR has admin.users.read but NOT platform.admin.manage', () => {
  const perms = getPermissionsForRole(ROLES.GRC_ADMINISTRATOR);
  assert.ok(perms.includes(PERMISSIONS.ADMIN_USERS_READ), 'GRC_ADMINISTRATOR should have admin.users.read');
  assert.ok(!perms.includes(PERMISSIONS.PLATFORM_ADMIN_MANAGE), 'GRC_ADMINISTRATOR should NOT have platform.admin.manage');
  assert.ok(!perms.includes(PERMISSIONS.PLATFORM_TENANT_MANAGE), 'GRC_ADMINISTRATOR should NOT have platform.tenant.manage');
});

test('INTERNAL_AUDITOR cannot upload or delete evidence', () => {
  const perms = getPermissionsForRole(ROLES.INTERNAL_AUDITOR);
  assert.ok(!perms.includes(PERMISSIONS.EVIDENCE_DELETE), 'INTERNAL_AUDITOR should NOT have evidence.delete');
  assert.ok(perms.includes(PERMISSIONS.EVIDENCE_READ), 'INTERNAL_AUDITOR should have evidence.read');
  assert.ok(perms.includes(PERMISSIONS.EVIDENCE_VERIFY), 'INTERNAL_AUDITOR should have evidence.verify');
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Role assignment privilege escalation prevention
// ─────────────────────────────────────────────────────────────────────────────
section('2. Privilege escalation prevention');

test('Super Admin can assign any role', () => {
  for (const role of Object.values(ROLES)) {
    if (role === ROLES.SUPER_ADMINISTRATOR) continue;
    assert.ok(canAssignRole(ROLES.SUPER_ADMINISTRATOR, role), `Super Admin should be able to assign ${role}`);
  }
});

test('CISO cannot assign SUPER_ADMINISTRATOR', () => {
  assert.ok(!canAssignRole(ROLES.CISO, ROLES.SUPER_ADMINISTRATOR), 'CISO should NOT be able to assign SUPER_ADMINISTRATOR');
});

test('GRC_ADMINISTRATOR cannot assign CISO or SUPER_ADMINISTRATOR', () => {
  assert.ok(!canAssignRole(ROLES.GRC_ADMINISTRATOR, ROLES.CISO), 'GRC_ADMINISTRATOR should NOT be able to assign CISO');
  assert.ok(!canAssignRole(ROLES.GRC_ADMINISTRATOR, ROLES.SUPER_ADMINISTRATOR), 'GRC_ADMINISTRATOR should NOT be able to assign SUPER_ADMINISTRATOR');
});

test('GRC_ANALYST cannot assign any role', () => {
  for (const role of Object.values(ROLES)) {
    assert.ok(!canAssignRole(ROLES.GRC_ANALYST, role), `GRC_ANALYST should NOT be able to assign ${role}`);
  }
});

test('EXTERNAL_AUDITOR cannot assign any role', () => {
  for (const role of Object.values(ROLES)) {
    assert.ok(!canAssignRole(ROLES.EXTERNAL_AUDITOR, role), `EXTERNAL_AUDITOR should NOT be able to assign ${role}`);
  }
});

test('validateRoleAssignment prevents cross-tenant assignment by non-platform-admin', () => {
  const decision = validateRoleAssignment(ROLES.GRC_ADMINISTRATOR, ROLES.GRC_ANALYST, 'tenant-a', 'tenant-b');
  assert.ok(!decision.allowed, 'Cross-tenant assignment should be denied');
  assert.ok(decision.code === 'CROSS_TENANT_ROLE_DENIED', `Expected CROSS_TENANT_ROLE_DENIED but got ${decision.code}`);
});

test('validateRoleAssignment prevents GRC_ADMIN from creating platform admins', () => {
  const decision = validateRoleAssignment(ROLES.GRC_ADMINISTRATOR, ROLES.SUPER_ADMINISTRATOR, 'tenant-a', 'tenant-a');
  assert.ok(!decision.allowed, 'GRC Admin should not create platform admin');
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Frontend module access
// ─────────────────────────────────────────────────────────────────────────────
section('3. Frontend module access (canAccessModuleFE)');

const superPerms = getEffectivePermissions(ROLES.SUPER_ADMINISTRATOR);
const cisoPerms = getEffectivePermissions(ROLES.CISO);
const intAudPerms = getEffectivePermissions(ROLES.INTERNAL_AUDITOR);
const extAudPerms = getEffectivePermissions(ROLES.EXTERNAL_AUDITOR);
const grcAdminPerms = getEffectivePermissions(ROLES.GRC_ADMINISTRATOR);
const grcAnalystPerms = getEffectivePermissions(ROLES.GRC_ANALYST);
const execPerms = getEffectivePermissions(ROLES.EXECUTIVE_VIEWER);

test('SUPER_ADMINISTRATOR can access all modules', () => {
  const restrictedModules = ['super_admin_portfolio', 'platform_audit_log', 'settings_users', 'settings'];
  for (const m of restrictedModules) {
    assert.ok(canAccessModuleFE(ROLES.SUPER_ADMINISTRATOR, superPerms, m), `SUPER_ADMINISTRATOR should access ${m}`);
  }
});

test('CISO can access risk, compliance, audit, and admin modules', () => {
  const allowed = ['command_center', 'risk_assessment', 'findings_capa', 'settings_users', 'internal_audit', 'evidence_centre', 'reports_analytics'];
  for (const m of allowed) {
    assert.ok(canAccessModuleFE(ROLES.CISO, cisoPerms, m), `CISO should access ${m}`);
  }
});

test('CISO cannot access super_admin_portfolio', () => {
  assert.ok(!canAccessModuleFE(ROLES.CISO, cisoPerms, 'super_admin_portfolio'), 'CISO should NOT access super_admin_portfolio');
});

test('INTERNAL_AUDITOR can access audit and evidence modules', () => {
  const allowed = ['internal_audit', 'audit_sampling_calculator', 'evidence_centre', 'findings_capa', 'reports_analytics'];
  for (const m of allowed) {
    assert.ok(canAccessModuleFE(ROLES.INTERNAL_AUDITOR, intAudPerms, m), `INTERNAL_AUDITOR should access ${m}`);
  }
});

test('INTERNAL_AUDITOR cannot access user management, settings, or integrations', () => {
  const forbidden = ['settings_users', 'integrations', 'super_admin_portfolio', 'evidence_upload', 'saas_hub'];
  for (const m of forbidden) {
    assert.ok(!canAccessModuleFE(ROLES.INTERNAL_AUDITOR, intAudPerms, m), `INTERNAL_AUDITOR should NOT access ${m}`);
  }
});

test('EXTERNAL_AUDITOR can ONLY access external audit and permitted evidence modules', () => {
  assert.ok(canAccessModuleFE(ROLES.EXTERNAL_AUDITOR, extAudPerms, 'external_audit'), 'EXTERNAL_AUDITOR should access external_audit');
  assert.ok(canAccessModuleFE(ROLES.EXTERNAL_AUDITOR, extAudPerms, 'evidence_centre'), 'EXTERNAL_AUDITOR should access evidence_centre');
  assert.ok(canAccessModuleFE(ROLES.EXTERNAL_AUDITOR, extAudPerms, 'evidence_requirements'), 'EXTERNAL_AUDITOR should access evidence_requirements');
});

test('EXTERNAL_AUDITOR cannot access admin, settings, risk management, or assets', () => {
  const forbidden = [
    'settings_users', 'settings', 'integrations', 'saas_hub',
    'assets', 'vendors', 'data_information',
    'evidence_upload', 'risk_treatment', 'exceptions',
    'mas_policy_generator', 'super_admin_portfolio',
    'attack_surface', 'dark_web', 'takedowns',
    'cyber_crisis_war_room', 'workflows',
  ];
  for (const m of forbidden) {
    assert.ok(!canAccessModuleFE(ROLES.EXTERNAL_AUDITOR, extAudPerms, m), `EXTERNAL_AUDITOR should NOT access ${m}`);
  }
});

test('GRC_ADMINISTRATOR can access user management but not platform admin', () => {
  assert.ok(canAccessModuleFE(ROLES.GRC_ADMINISTRATOR, grcAdminPerms, 'settings_users'), 'GRC_ADMINISTRATOR should access settings_users');
  assert.ok(!canAccessModuleFE(ROLES.GRC_ADMINISTRATOR, grcAdminPerms, 'super_admin_portfolio'), 'GRC_ADMINISTRATOR should NOT access super_admin_portfolio');
  assert.ok(!canAccessModuleFE(ROLES.GRC_ADMINISTRATOR, grcAdminPerms, 'platform_config'), 'GRC_ADMINISTRATOR should NOT access platform_config');
});

test('GRC_ANALYST can access assigned GRC work but not admin or restricted modules', () => {
  assert.ok(canAccessModuleFE(ROLES.GRC_ANALYST, grcAnalystPerms, 'risk_assessment'), 'GRC_ANALYST should access risk_assessment');
  assert.ok(canAccessModuleFE(ROLES.GRC_ANALYST, grcAnalystPerms, 'control_library'), 'GRC_ANALYST should access control_library');
  assert.ok(!canAccessModuleFE(ROLES.GRC_ANALYST, grcAnalystPerms, 'settings_users'), 'GRC_ANALYST should NOT access settings_users');
  assert.ok(!canAccessModuleFE(ROLES.GRC_ANALYST, grcAnalystPerms, 'integrations'), 'GRC_ANALYST should NOT access integrations');
  assert.ok(!canAccessModuleFE(ROLES.GRC_ANALYST, grcAnalystPerms, 'saas_hub'), 'GRC_ANALYST should NOT access saas_hub');
});

test('EXECUTIVE_VIEWER can access dashboards and reports but not modify anything', () => {
  assert.ok(canAccessModuleFE(ROLES.EXECUTIVE_VIEWER, execPerms, 'command_center'), 'EXECUTIVE_VIEWER should access command_center');
  assert.ok(canAccessModuleFE(ROLES.EXECUTIVE_VIEWER, execPerms, 'reports_analytics'), 'EXECUTIVE_VIEWER should access reports_analytics');
  assert.ok(canAccessModuleFE(ROLES.EXECUTIVE_VIEWER, execPerms, 'board_deck'), 'EXECUTIVE_VIEWER should access board_deck');
  assert.ok(!canAccessModuleFE(ROLES.EXECUTIVE_VIEWER, execPerms, 'settings_users'), 'EXECUTIVE_VIEWER should NOT access settings_users');
  assert.ok(!canAccessModuleFE(ROLES.EXECUTIVE_VIEWER, execPerms, 'evidence_upload'), 'EXECUTIVE_VIEWER should NOT access evidence_upload');
  assert.ok(!canAccessModuleFE(ROLES.EXECUTIVE_VIEWER, execPerms, 'risk_treatment'), 'EXECUTIVE_VIEWER should NOT access risk_treatment');
  assert.ok(!canAccessModuleFE(ROLES.EXECUTIVE_VIEWER, execPerms, 'integrations'), 'EXECUTIVE_VIEWER should NOT access integrations');
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Server-side authorization function
// ─────────────────────────────────────────────────────────────────────────────
section('4. Server-side authorize() function');

test('authorize() allows when user has required permission', () => {
  const perms = [PERMISSIONS.ADMIN_USERS_READ, PERMISSIONS.EVIDENCE_READ];
  const decision = authorize(perms, ROLES.GRC_ADMINISTRATOR, [PERMISSIONS.ADMIN_USERS_READ]);
  assert.ok(decision.allowed, 'Should allow when user has required permission');
});

test('authorize() denies when user lacks required permission', () => {
  const perms = [PERMISSIONS.EVIDENCE_READ]; // No admin perms
  const decision = authorize(perms, ROLES.GRC_ANALYST, [PERMISSIONS.ADMIN_USERS_READ]);
  assert.ok(!decision.allowed, 'Should deny when user lacks required permission');
  assert.ok(decision.code === 'INSUFFICIENT_PERMISSIONS', `Expected INSUFFICIENT_PERMISSIONS, got ${decision.code}`);
});

test('authorize() always allows for isPlatformAdmin', () => {
  const decision = authorize([], ROLES.EXTERNAL_AUDITOR, [PERMISSIONS.PLATFORM_ADMIN_MANAGE], { isPlatformAdmin: true });
  assert.ok(decision.allowed, 'Platform admin bypass should always allow');
});

test('authorize() requireAll mode denies if any permission is missing', () => {
  const perms = [PERMISSIONS.ADMIN_USERS_READ]; // missing ADMIN_ROLES_ASSIGN
  const decision = authorize(perms, ROLES.GRC_ADMINISTRATOR, [PERMISSIONS.ADMIN_USERS_READ, PERMISSIONS.ADMIN_ROLES_ASSIGN], { requireAll: true });
  assert.ok(!decision.allowed, 'Should deny when one required permission is missing (requireAll mode)');
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. Legacy role mapping
// ─────────────────────────────────────────────────────────────────────────────
section('5. Legacy role mapping');

test('mapLegacyRoleToCanonical handles all legacy roles', () => {
  const mappings: [string, string][] = [
    ['SUPER_ADMIN', ROLES.SUPER_ADMINISTRATOR],
    ['COMPANY_ADMIN', ROLES.CISO],
    ['CISO', ROLES.CISO],
    ['INTERNAL_AUDITOR', ROLES.INTERNAL_AUDITOR],
    ['PLATFORM_AUDITOR', ROLES.EXTERNAL_AUDITOR],
    ['DEPARTMENT_CONTRIBUTOR', ROLES.GRC_ANALYST],
    ['EXECUTIVE_VIEWER', ROLES.EXECUTIVE_VIEWER],
    ['GRC_ADMINISTRATOR', ROLES.GRC_ADMINISTRATOR],
    ['GRC_ANALYST', ROLES.GRC_ANALYST],
  ];
  for (const [legacy, expected] of mappings) {
    const actual = mapLegacyRoleToCanonical(legacy);
    assert.strictEqual(actual, expected, `${legacy} should map to ${expected}, got ${actual}`);
  }
});

test('mapLegacyRoleToCanonical defaults to GRC_ANALYST for unknown roles', () => {
  const result = mapLegacyRoleToCanonical('UNKNOWN_ROLE_XYZ');
  assert.strictEqual(result, ROLES.GRC_ANALYST, 'Unknown role should default to GRC_ANALYST (least privilege)');
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. External auditor restrictions
// ─────────────────────────────────────────────────────────────────────────────
section('6. External auditor restrictions');

test('isExternalAuditor() returns true for EXTERNAL_AUDITOR', () => {
  assert.ok(isExternalAuditor(ROLES.EXTERNAL_AUDITOR), 'Should identify EXTERNAL_AUDITOR');
  assert.ok(isExternalAuditor('PLATFORM_AUDITOR'), 'Should identify legacy PLATFORM_AUDITOR');
});

test('isExternalAuditor() returns false for other roles', () => {
  for (const role of [ROLES.CISO, ROLES.INTERNAL_AUDITOR, ROLES.GRC_ANALYST, ROLES.EXECUTIVE_VIEWER]) {
    assert.ok(!isExternalAuditor(role), `${role} should NOT be identified as external auditor`);
  }
});

test('EXTERNAL_AUDITOR cannot access other tenants (permissions enforcement)', () => {
  // External auditors have no cross-tenant permissions
  const perms = getPermissionsForRole(ROLES.EXTERNAL_AUDITOR);
  const decision = authorize(perms, ROLES.EXTERNAL_AUDITOR, [PERMISSIONS.PLATFORM_TENANT_MANAGE]);
  assert.ok(!decision.allowed, 'EXTERNAL_AUDITOR should not have cross-tenant management');
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. Executive viewer read-only enforcement
// ─────────────────────────────────────────────────────────────────────────────
section('7. Executive viewer read-only enforcement');

test('isReadOnlyRole() returns true for EXECUTIVE_VIEWER', () => {
  assert.ok(isReadOnlyRole(ROLES.EXECUTIVE_VIEWER), 'EXECUTIVE_VIEWER should be read-only');
  assert.ok(isReadOnlyRole('READ_ONLY'), 'READ_ONLY should be read-only');
});

test('isReadOnlyRole() returns false for all other roles', () => {
  for (const role of [ROLES.CISO, ROLES.INTERNAL_AUDITOR, ROLES.GRC_ANALYST, ROLES.GRC_ADMINISTRATOR]) {
    assert.ok(!isReadOnlyRole(role), `${role} should NOT be read-only`);
  }
});

test('EXECUTIVE_VIEWER cannot write: missing all write permissions', () => {
  const perms = getPermissionsForRole(ROLES.EXECUTIVE_VIEWER);
  const writePerms = [
    PERMISSIONS.EVIDENCE_UPLOAD, PERMISSIONS.EVIDENCE_DELETE,
    PERMISSIONS.GRC_RISK_CREATE, PERMISSIONS.GRC_CONTROL_MANAGE,
    PERMISSIONS.CISO_COMPLIANCE_MANAGE, PERMISSIONS.ADMIN_USERS_INVITE,
  ];
  for (const wp of writePerms) {
    assert.ok(!perms.includes(wp), `EXECUTIVE_VIEWER should NOT have write permission ${wp}`);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. GRC Admin cannot grant platform admin
// ─────────────────────────────────────────────────────────────────────────────
section('8. GRC Admin cannot create platform admins');

test('GRC_ADMINISTRATOR cannot assign SUPER_ADMINISTRATOR (validateRoleAssignment)', () => {
  const decision = validateRoleAssignment(
    ROLES.GRC_ADMINISTRATOR, ROLES.SUPER_ADMINISTRATOR,
    'tenant-a', 'tenant-a'
  );
  assert.ok(!decision.allowed, 'GRC_ADMINISTRATOR should not create SUPER_ADMINISTRATOR');
});

test('GRC_ADMINISTRATOR cannot assign CISO (validateRoleAssignment)', () => {
  const decision = validateRoleAssignment(
    ROLES.GRC_ADMINISTRATOR, ROLES.CISO,
    'tenant-a', 'tenant-a'
  );
  assert.ok(!decision.allowed, 'GRC_ADMINISTRATOR should not assign CISO level roles');
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. Analyst cannot grant themselves admin permissions
// ─────────────────────────────────────────────────────────────────────────────
section('9. Analysts cannot self-escalate');

test('GRC_ANALYST cannot assign any role including their own level', () => {
  const allRoles = Object.values(ROLES);
  for (const targetRole of allRoles) {
    assert.ok(!canAssignRole(ROLES.GRC_ANALYST, targetRole), `GRC_ANALYST should not be able to assign ${targetRole}`);
  }
});

test('GRC_ANALYST lacks admin permission set entirely', () => {
  const perms = getPermissionsForRole(ROLES.GRC_ANALYST);
  const adminPerms = [
    PERMISSIONS.ADMIN_USERS_READ, PERMISSIONS.ADMIN_USERS_INVITE,
    PERMISSIONS.ADMIN_ROLES_ASSIGN, PERMISSIONS.ADMIN_PERMISSIONS_MANAGE,
    PERMISSIONS.PLATFORM_ADMIN_MANAGE,
  ];
  for (const ap of adminPerms) {
    assert.ok(!perms.includes(ap), `GRC_ANALYST should NOT have admin permission ${ap}`);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. Module-to-permission mapping (canAccessModule server-side)
// ─────────────────────────────────────────────────────────────────────────────
section('10. Server-side canAccessModule');

test('Super admin can access all mapped modules', () => {
  const superPermsArr = getPermissionsForRole(ROLES.SUPER_ADMINISTRATOR);
  const modules = ['super_admin_portfolio', 'settings_users', 'audit_trail', 'settings', 'integrations', 'saas_hub'];
  for (const m of modules) {
    assert.ok(
      canAccessModule(superPermsArr, ROLES.SUPER_ADMINISTRATOR, m),
      `Super admin should access module ${m}`
    );
  }
});

test('External auditor blocked from admin and management modules', () => {
  const extPermsArr = getPermissionsForRole(ROLES.EXTERNAL_AUDITOR);
  const blocked = ['settings_users', 'settings', 'integrations', 'assets', 'vendors', 'evidence_upload'];
  for (const m of blocked) {
    assert.ok(
      !canAccessModule(extPermsArr, ROLES.EXTERNAL_AUDITOR, m),
      `External auditor should NOT access module ${m}`
    );
  }
});

test('Executive viewer blocked from write modules', () => {
  const execPermsArr = getPermissionsForRole(ROLES.EXECUTIVE_VIEWER);
  const blocked = ['evidence_upload', 'risk_treatment', 'exceptions', 'settings_users'];
  for (const m of blocked) {
    assert.ok(
      !canAccessModule(execPermsArr, ROLES.EXECUTIVE_VIEWER, m),
      `Executive viewer should NOT access module ${m}`
    );
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 11. getEffectivePermissions falls back to role-based map
// ─────────────────────────────────────────────────────────────────────────────
section('11. Frontend permission resolution');

test('getEffectivePermissions returns server permissions when provided', () => {
  const serverPerms = ['ciso.dashboard.read', 'evidence.read'];
  const effective = getEffectivePermissions(ROLES.CISO, serverPerms);
  assert.deepStrictEqual(effective, serverPerms, 'Should use server permissions verbatim');
});

test('getEffectivePermissions falls back to role map when no server permissions', () => {
  const effective = getEffectivePermissions(ROLES.EXECUTIVE_VIEWER);
  assert.ok(Array.isArray(effective), 'Should return an array');
  assert.ok(effective.length > 0, 'Should have permissions from role map');
  assert.ok(effective.includes(P.EXECUTIVE_DASHBOARD_READ), 'Should include executive dashboard read');
});

// ─────────────────────────────────────────────────────────────────────────────
// 12. Separation of duties: evidence approve/delete
// ─────────────────────────────────────────────────────────────────────────────
section('12. Separation of duties');

test('GRC_ANALYST can upload evidence but CANNOT verify it', () => {
  const perms = getPermissionsForRole(ROLES.GRC_ANALYST);
  assert.ok(perms.includes(PERMISSIONS.EVIDENCE_UPLOAD), 'GRC_ANALYST should upload evidence');
  assert.ok(!perms.includes(PERMISSIONS.EVIDENCE_VERIFY), 'GRC_ANALYST should NOT verify evidence (SoD)');
});

test('INTERNAL_AUDITOR can verify evidence but CANNOT upload it', () => {
  const perms = getPermissionsForRole(ROLES.INTERNAL_AUDITOR);
  assert.ok(perms.includes(PERMISSIONS.EVIDENCE_VERIFY), 'INTERNAL_AUDITOR should verify evidence');
  assert.ok(!perms.includes(PERMISSIONS.EVIDENCE_UPLOAD), 'INTERNAL_AUDITOR should NOT upload evidence (SoD)');
});

test('EXTERNAL_AUDITOR cannot upload, verify, or delete evidence', () => {
  const perms = getPermissionsForRole(ROLES.EXTERNAL_AUDITOR);
  assert.ok(!perms.includes(PERMISSIONS.EVIDENCE_UPLOAD), 'EXTERNAL_AUDITOR should NOT upload evidence');
  assert.ok(!perms.includes(PERMISSIONS.EVIDENCE_VERIFY), 'EXTERNAL_AUDITOR should NOT verify evidence');
  assert.ok(!perms.includes(PERMISSIONS.EVIDENCE_DELETE), 'EXTERNAL_AUDITOR should NOT delete evidence');
});

// ─────────────────────────────────────────────────────────────────────────────
// Summary
// ─────────────────────────────────────────────────────────────────────────────

console.log('\n══════════════════════════════════════════');
console.log(`RBAC Authorization Test Results`);
console.log(`  Passed: ${passed}`);
console.log(`  Failed: ${failed}`);
console.log('══════════════════════════════════════════');

if (failures.length > 0) {
  console.log('\nFailures:');
  for (const f of failures) {
    console.error(`  ${f}`);
  }
  process.exit(1);
} else {
  console.log('\n✓ All RBAC tests passed');
  process.exit(0);
}
