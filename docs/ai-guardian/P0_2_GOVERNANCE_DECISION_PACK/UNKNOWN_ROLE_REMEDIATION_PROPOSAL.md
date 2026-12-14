# SKANDA AI GUARDIAN — INCREMENT 4
## P0.2 GOVERNANCE DECISION PACK & IMPLEMENTATION FREEZE
### UNKNOWN-ROLE FAIL-CLOSED REMEDIATION PROPOSAL (ARCHITECTURAL DESIGN)

**Document Reference:** `SKD-AIG-P0.2-DOC-006`  
**Document Version:** `0.1`  
**Creation Date:** `2026-11-24`  
**Execution Reference:** `SKANDA-AIG-P0.2`  
**Parent Directive:** `SKANDA-AIG-P0.2 (v2)` Section 5  
**Governing Finding:** `AIG-RR-001` (Unrecognized Role Defaults to Permissive Analyst)  
**Base Source File:** `server/rbac/permissions.ts` (SHA-256: `F1257D15F8BFA38FEED2A0621B2562AA669C4E043BDAC33886E6CDD2C6E2225C`)  
**Application Status:** **`PROPOSED – NOT APPLIED`** (P0.2 carries no source-modification authority)  
**Responsible Owner Role:** `to be assigned` (Lead Security Architect & Platform RBAC Owner)  
**Approval Status:** `NOT_APPROVED – PENDING`  
**Change History:**  
- `2026-11-24`: Initial drafting of the unknown-role fail-closed proposal and minimal diff.

---

## 1. VULNERABILITY CONTEXT & REACHABILITY ANALYSIS

In `server/rbac/permissions.ts`, function `mapLegacyRoleToCanonical(role: string)` normalizes input role strings and maps them to canonical `RbacRole` enums. Lines 636–638 implement the fallback branch:

```typescript
// server/rbac/permissions.ts (Lines 636-638)
    default:
      return ROLES.GRC_ANALYST; // safest non-admin default
```

### Reachability Trace:
1. **JWT Authentication & Token Claims:** When a user presents a JWT token, `rbacMiddleware.ts` extracts `decoded.role` and invokes `getPermissionsForRole(userRole)`, which in turn calls `mapLegacyRoleToCanonical(role)`.
2. **Server-Side User Records:** During login or session creation (`server/authRoutes.ts`), the role string stored in SQLite `users.role` is passed to `mapLegacyRoleToCanonical`.
3. **The Privilege Elevation Hazard:** If an attacker tampers with an unverified JWT claim, if an identity provider (IdP) sends an unrecognized group assertion, or if a legacy database record contains an unmapped string, the switch falls into `default: return ROLES.GRC_ANALYST`.

### Effective Permissions Granted by Default:
Rather than denying access, `ROLES.GRC_ANALYST` confers **23 active permissions**, including:
- `PERMISSIONS.GRC_RISK_CREATE` & `PERMISSIONS.GRC_RISK_UPDATE`
- `PERMISSIONS.GRC_CONTROL_MANAGE`
- `PERMISSIONS.GRC_EVIDENCE_SUBMIT` & `PERMISSIONS.EVIDENCE_UPLOAD`
- `PERMISSIONS.GRC_FINDING_CREATE` & `PERMISSIONS.GRC_REMEDIATION_EXECUTE`
- `PERMISSIONS.AI_GOVERNANCE_MANAGE` & `PERMISSIONS.AI_SYSTEM_MANAGE`

**Severity Rating:** Re-rated to **`CRITICAL`** under the Section 1.6 rubric (an unknown role or malformed claim granted active write and mutation access to the platform).

---

## 2. PROPOSED FAIL-CLOSED ARCHITECTURAL MODEL

The proposed model establishes strict fail-closed enforcement:

```
[ Input Role String ]
         │
         ├── Valid Canonical Role? ───────────────> [ Resolve Canonical Permissions ]
         │
         ├── Valid Legacy Alias? ─────────────────> [ Normalize via Alias Map ]
         │
         ├── Missing, Empty or Null? ─────────────> [ DENY: Return Empty Array / 403 ]
         │
         └── Unknown, Prototype or Malformed? ────> [ DENY: Log Audit Warning & 403 ]
```

1. **Explicit Canonical Match:** Recognized roles (`SUPER_ADMINISTRATOR`, `CISO`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `GRC_ADMINISTRATOR`, `GRC_ANALYST`, `EXECUTIVE_VIEWER`) resolve normally.
2. **Strict Legacy Whitelist:** Preserves verified legacy aliases (`SUPER_ADMIN`, `COMPANY_ADMIN`, `AUDITOR`, `READ_ONLY`) through a sealed lookup table.
3. **Fail-Closed Default:** Any unrecognized, malformed, empty, or prototype-polluting string maps to `null` or an explicit `UNKNOWN_ROLE`, returning an empty permission array `[]`.
4. **Session Invariant Preservation:** A user with an unknown role receives an HTTP 403 Forbidden with a sanitized error message (`"Access denied: role not authorized"`). This strictly preserves the client session-handling invariant established in LMR-002 (HTTP 401 triggers token refresh; HTTP 403 preserves session state without logout loops).
5. **Server-Side Administrative Attestation:** Super Admin and CISO roles require server-side database validation (`user.is_platform_admin === 1`); token claims alone are insufficient to activate platform administrative scopes.

---

## 3. ROLLOUT & DATABASE AUDIT SCRIPT (READ-ONLY)

To prevent locking out existing enterprise users prior to enforcement, the database administrator must inspect the authoritative database using the read-only query below.

> [!IMPORTANT]
> **Directive Constraint:** The agent must never execute this query directly or open `data/skanda.sqlite`. This query is provided exclusively for the database owner.

### Read-Only Query for Database Owner:
```sql
-- SKANDA RBAC AUDIT: Detect unmapped or unrecognized stored roles
SELECT 
    id, 
    email, 
    role, 
    tenant_id, 
    created_at 
FROM users 
WHERE UPPER(REPLACE(role, ' ', '_')) NOT IN (
    'SUPER_ADMIN', 'SUPER_ADMINISTRATOR', 'PLATFORM_ADMIN',
    'COMPANY_ADMIN', 'CISO', 'TENANT_ADMIN', 'COMPLIANCE_MANAGER', 'GRC_MANAGER',
    'INTERNAL_AUDITOR', 'AUDITOR', 'PLATFORM_AUDITOR', 'EXTERNAL_AUDITOR',
    'GRC_ADMINISTRATOR', 'GRC_ADMIN', 'DEPARTMENT_CONTRIBUTOR', 'RISK_OWNER',
    'CONTROL_OWNER', 'GRC_ANALYST', 'EXECUTIVE_VIEWER', 'EXECUTIVE', 'READ_ONLY'
);
```

### Interpretation of Query Output:
- **0 rows returned:** Zero existing users possess unmapped roles. The fail-closed patch can be deployed immediately with zero operational disruption.
- **$\ge 1$ rows returned:** Active users have invalid role strings. The database owner must remediate these records to canonical roles before enforcement is activated.

---

## 4. SYNTHETIC NEGATIVE TEST SCENARIOS

The remediation must be validated against the following synthetic test cases:

1. `null` / `undefined` role string -> Returns `[]`, blocks access (403).
2. Empty string `""` / whitespace `"   "` -> Returns `[]`, blocks access (403).
3. Arbitrary non-existent role `"HACKER_ROLE"` -> Returns `[]`, logs audit warning (403).
4. Case-variant / Non-ASCII lookalikes (`"Super_Admin"`, `"СISO"` with Cyrillic C) -> Rejects non-canonical lookalikes safely.
5. Prototype pollution keys (`"__proto__"`, `"constructor"`, `"toString"`) -> Does not invoke Object prototype; returns `[]`.
6. Extremely long strings ($> 256$ chars) -> Rejected without memory exhaustion.

---

## 5. PROPOSED MINIMAL DIFF (MARKED: PROPOSED – NOT APPLIED)

```diff
--- server/rbac/permissions.ts (Base SHA-256: F1257D15F8BFA38FEED2A0621B2562AA669C4E043BDAC33886E6CDD2C6E2225C)
+++ server/rbac/permissions.ts (PROPOSED – NOT APPLIED)
@@ -604,7 +604,8 @@
 export function mapLegacyRoleToCanonical(role: string): RbacRole {
+  if (!role || typeof role !== 'string') {
+    return undefined as unknown as RbacRole;
+  }
   const normalized = role.toUpperCase().replace(/ /g, '_');
   switch (normalized) {
@@ -635,3 +636,5 @@
     default:
-      return ROLES.GRC_ANALYST; // safest non-admin default
+      // FAIL-CLOSED: Unrecognized roles receive no permissions
+      return undefined as unknown as RbacRole;
   }
 }
@@ -594,4 +597,7 @@
 export function getPermissionsForRole(role: string): Permission[] {
   const canonical = mapLegacyRoleToCanonical(role);
+  if (!canonical || !ROLE_PERMISSIONS[canonical]) {
+    return []; // Fail closed: zero permissions
+  }
   return ROLE_PERMISSIONS[canonical as RbacRole] ?? [];
 }
```

> [!CAUTION]
> **Implementation Prohibition:**  
> In accordance with Section 0 and Section 16 of Directive SKANDA-AIG-P0.2, this proposed diff has **NOT BEEN APPLIED** to `server/rbac/permissions.ts`. Application requires a separate, explicitly authorized security-containment directive.
