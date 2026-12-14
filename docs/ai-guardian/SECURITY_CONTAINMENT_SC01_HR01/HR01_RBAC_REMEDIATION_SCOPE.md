# SKANDA AI GUARDIAN — INCREMENT 4
## CRITICAL RBAC SECURITY CONTAINMENT (HR01)
### HR01 RBAC REMEDIATION SPECIFICATION & CONTAINMENT SCOPE (DESIGN PROPOSAL)

**Document Identifier:** `SKD-AIG-HR01-DOC-003`  
**Execution Reference:** `SKANDA-AIG-SC01-HR01`  
**Parent Directive:** `SKANDA-AIG-SC01-HR01 (v2)` Section 8 & Section 11  
**Operating Mode:** `MODE D (Architectural Design Proposal – Read-Only)`  
**Classification:** Security Architecture & Containment Specification  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (IMMUTABLE)  
**Execution Date:** `2026-11-25`  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Approval Status:** `PENDING_HUMAN_DECISION`  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. DESIGN PROPOSAL BOUNDARIES & LIMITATIONS

> [!IMPORTANT]
> This document is an **architectural specification and design proposal only**. No code has been modified in the repository, and no patch has been generated. Implementation will only occur under a separately issued implementation directive after formal human authorization (`AIG-DEC-007`).

---

## 2. CALL-SITE INVENTORY OF CORE RESOLUTION FUNCTIONS

A complete static analysis of the codebase identified every invocation of `mapLegacyRoleToCanonical`, `getEffectivePermissions`, and `canAccessModule`:

| Consumer File | Line Number | Call Site Context | Current Missing-Result Handling | Required Fail-Closed Handling |
|---|---|---|---|---|
| `server/rbac/permissions.ts` | 596 | `canAccessModule()` | Falls into `ROLES.GRC_ANALYST` default | Explicit check: if role unmapped, return `false` |
| `server/rbac/permissions.ts` | 646, 647 | `canAssignRole()` | Resolves actor & target to `GRC_ANALYST` | Explicit check: deny role assignment if either unmapped |
| `server/rbac/permissions.ts` | 677 | `canPerformAction()` | Resolves actor to `GRC_ANALYST` | Explicit check: deny action if unmapped |
| `server/rbac/authorizationService.ts` | 159 | Platform admin evaluation | Falls back to `GRC_ANALYST` (non-admin) | Explicit check: require exact `SUPER_ADMINISTRATOR` |
| `server/rbac/authorizationService.ts` | 283 | Context role resolution | Falls back to `GRC_ANALYST` | Set context permissions to `[]` (unauthorized) |
| `server/rbac/authorizationService.ts` | 339 | External auditor check | Falls back to `GRC_ANALYST` | Explicit check: require exact `EXTERNAL_AUDITOR` |
| `server/rbac/authorizationService.ts` | 365 | Executive viewer check | Falls back to `GRC_ANALYST` | Explicit check: require exact `EXECUTIVE_VIEWER` |
| `server/rbac/authorizationService.ts` | 397 | Platform admin scope guard | Falls back to `GRC_ANALYST` | Deny platform configuration scope |
| `server/rbac/authorizationService.ts` | 426, 446 | Role assignment check | Falls back to `GRC_ANALYST` | Deny assignment if unmapped |
| `server/userManagementRoutes.ts` | 189, 507 | User serialization | Maps stored user role string | Return `canonicalRole: null` or `'UNKNOWN'` |
| `tests/rbac-authorization.test.ts` | 304, 309 | Test assertions | Asserts fallback to `GRC_ANALYST` | Update assertion to assert fail-closed rejection |

---

## 3. PROPOSED BEHAVIOR ACROSS INPUT CLASSES

The proposed remediation refactors `mapLegacyRoleToCanonical` to return a typed result:
```ts
export type RoleResolutionResult =
  | { status: 'RESOLVED'; role: RbacRole }
  | { status: 'UNRECOGNIZED'; rawRole: string }
  | { status: 'INVALID'; reason: string };
```

| Input Class | Example Input | Current Implementation Behavior | Proposed Remediated Behavior |
|---|---|---|---|
| **1. Valid Canonical** | `'GRC_ANALYST'`, `'CISO'` | Returns canonical role | `{ status: 'RESOLVED', role: ROLES.xxx }` |
| **2. Valid Legacy Alias** | `'AUDITOR'`, `'COMPANY_ADMIN'` | Returns canonical mapped role | `{ status: 'RESOLVED', role: ROLES.xxx }` |
| **3. Unknown Role String** | `'CUSTOM_ROLE'`, `'SECURITY_ENG'` | Returns `ROLES.GRC_ANALYST` (VULNERABLE) | `{ status: 'UNRECOGNIZED', rawRole: '...' }` (FAIL-CLOSED) |
| **4. Empty String** | `""`, `"   "` | Returns `ROLES.GRC_ANALYST` (VULNERABLE) | `{ status: 'INVALID', reason: 'EMPTY_STRING' }` (FAIL-CLOSED) |
| **5. Null Input** | `null` | Throws `TypeError: Cannot read properties of null` | `{ status: 'INVALID', reason: 'NULL_INPUT' }` (FAIL-CLOSED) |
| **6. Undefined Input** | `undefined` | Throws `TypeError` | `{ status: 'INVALID', reason: 'UNDEFINED_INPUT' }` (FAIL-CLOSED) |
| **7. Malformed Non-String** | `12345`, `{}`, `[]` | Throws `TypeError` or unexpected execution | `{ status: 'INVALID', reason: 'NON_STRING_TYPE' }` (FAIL-CLOSED) |
| **8. Prototype Properties** | `'__proto__'`, `'constructor'` | Falls into `default: GRC_ANALYST` | Uses `Map.get()` or null-prototype lookup $\rightarrow$ `UNRECOGNIZED` |
| **9. Case Variants** | `'grc_analyst'`, `'ciso'` | Normalizes to uppercase $\rightarrow$ resolves | Normalizes to uppercase $\rightarrow$ `{ status: 'RESOLVED' }` |
| **10. Whitespace Variants** | `' CISO '`, `'INTERNAL AUDITOR'` | Trims and replaces space $\rightarrow$ resolves | Trims and replaces space $\rightarrow$ `{ status: 'RESOLVED' }` |

---

## 4. ROLE STRING INVENTORY & ALIAS CLASSIFICATION

A scan across repository migrations, seed data, and code catalogs established the following role classifications:

### A. Canonical Roles (7 Roles)
`SUPER_ADMINISTRATOR`, `CISO`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `GRC_ADMINISTRATOR`, `GRC_ANALYST`, `EXECUTIVE_VIEWER`.

### B. Explicitly Mapped Legacy Aliases (Preserved)
- `SUPER_ADMIN`, `PLATFORM_ADMIN` $\rightarrow$ `SUPER_ADMINISTRATOR`
- `COMPANY_ADMIN`, `TENANT_ADMIN`, `COMPLIANCE_MANAGER`, `GRC_MANAGER` $\rightarrow$ `CISO`
- `AUDITOR` $\rightarrow$ `INTERNAL_AUDITOR`
- `PLATFORM_AUDITOR` $\rightarrow$ `EXTERNAL_AUDITOR`
- `GRC_ADMIN` $\rightarrow$ `GRC_ADMINISTRATOR`
- `DEPARTMENT_CONTRIBUTOR`, `RISK_OWNER`, `CONTROL_OWNER` $\rightarrow$ `GRC_ANALYST`
- `EXECUTIVE`, `READ_ONLY`, `READ ONLY` $\rightarrow$ `EXECUTIVE_VIEWER`

### C. Implicit Aliases (`ALIAS_DECISION_REQUIRED` – Owner Action Needed)
Any role string not in Groups A or B currently reaches `GRC_ANALYST` solely via the default branch. Under the proposed fix, all such strings will become `UNRECOGNIZED` (0 permissions). The Platform Engineering Owner must review whether any deprecated alias requires explicit mapping before rollout.

---

## 5. CLIENT & SERVICE INTEGRATION SCOPE EXCLUSIONS

- **Live Monitoring Client (`src/services/liveMonitoring/liveMonitoringApiClient.ts`):**  
  Line 131 checks `if (res.status === 401) clearMonitoringSession();`. It does **not** clear on 403. Consequently, HTTP 403 responses generated by unmapped roles will preserve the session and avoid a sign-out loop. This file remains **excluded** from the containment scope.
- **Frontend Fallback (`src/utils/rbacFrontend.ts`):**  
  Line 423 falls back to `EXECUTIVE_VIEWER`. Synchronizing this fallback to fail-closed (`[]`) is recommended under Scope Option 3.
