# PHASE 0.3 — INDEPENDENT RBAC SECURITY REVIEW (`CF-F-03` / `P03-F-001`)

- **Finding Severity:** **CRITICAL** (`STILL_PRESENT` in both real WT & integration `HEAD`)
- **Authorization Status:** **`BLOCKED_ON_HUMAN_APPROVAL`** (`AIG-DEC-007` & `CF-DEC-01` absent)
- **Authoritative File Hashes:** Real WT `server/rbac/permissions.ts` = `F1257D15F8BFA38FEED2A0621B2562AA669C4E043BDAC33886E6CDD2C6E2225C` (unmodified)
- **Proposed Remediation Patch:** `unit-06-rbac-head-rederived-CLASS-C.patch` (`3,928` bytes, SHA-256 `DA72E99F6B0DB40BC2DD1C0DE1E675FE9BE7558AE59BBEF689B82C49B57C19B8`)

---

## 1. Authoritative Code Audit Findings

1. **`server/rbac/permissions.ts`:**
   - `mapLegacyRoleToCanonical(role: string)` unconditionally coerces `default:` to `ROLES.GRC_ANALYST` (**25 permissions**, verified programmatically; `HR01_HUMAN_DECISION_HANDOFF.md:32` under-counted as `"24"`).
   - Non-string inputs (`null`/`undefined`) throw an uncaught `TypeError` on `role.toUpperCase()`.
   - `switch (normalized)` on plain JS strings allows prototype property lookup risks if callers index `ROLE_PERMISSIONS` directly without `Object.create(null)` / `hasOwnProperty` (`__proto__`, `constructor`, `toString`).
   - **Raw `HEAD` vs Real WT Legacy Exposure:** Raw `HEAD` lacks `case 'AUDITOR':`, so `'AUDITOR'` silently falls through to `GRC_ANALYST` (25 write-capable permissions!) rather than read-focused `INTERNAL_AUDITOR`. In real WT, an uncommitted edit added `case 'AUDITOR':`.
2. **Actual Middleware & Caller Paths (`P02-PR-07` verified):**
   - `server/middleware/authMiddleware.ts` (`authenticateTenant`, `signJwtToken`, `verifyJwtToken`) — enforces JWT expiry/issuer/audience and extracts `tenantContext`.
   - `server/middleware/rbacMiddleware.ts` (`requireRole`, `requirePermission`, equivalence matrix) — **bug note for owner:** line 26 allows `userRole === 'PLATFORM_ADMIN'` implicitly on `requireRole`.
   - `server/rbac/authorizationService.ts` (`PERMISSIONS`, `authorizeOperation` / `requirePermission`, audit log) — directly calls `mapLegacyRoleToCanonical` / `getPermissionsForRole` (internal/job callers inherit the fallback flaw until `permissions.ts` fails closed).

---

## 2. Independent 16-Scenario Verification Results (`Node v22.23.5`)

Script: `p03_rbac_independent_suite.ts` -> **Exited `0` (`ALL 16 RBAC ASSURANCE SCENARIOS PASSED`)**:
- **Scenarios 1–5 (RED on HEAD / GREEN on `unit-06`):** `UNKNOWN_ROLE`, `EMPLOYEE`, `VENDOR`, `__proto__`, `constructor`, `toString` leaked **`25` permissions** on `HEAD`, vs **`UNRECOGNIZED` / `0` permissions (`null` map)** on `unit-06`; `null`, `undefined`, `''`, `'   '`, `12345`, `{}`, 80-char strings crashed on `HEAD` (`TypeError` on `null`), vs safe **`INVALID` / `0` permissions** on `unit-06`.
- **Scenario 6 (`AUDITOR` alias):** Raw `HEAD` mapped `'AUDITOR'` -> `'GRC_ANALYST'`; `unit-06` returns `UNRECOGNIZED` unless explicitly ratified in `CF-DEC-01`.
- **Scenarios 7–9 & 16 (Compatibility & Inheritance):** `GRC_ANALYST` (25 perms), `GRC_ADMIN` (`GRC_ADMINISTRATOR`), `CISO`, `SUPER_ADMIN` (`SUPER_ADMINISTRATOR`) preserve 100% golden differential compatibility and privilege hierarchy (`CISO` > `GRC_ANALYST`).
- **Scenarios 10–15 (Runtime Enforcement & Tenant Isolation):** Expired JWT (`-60s`) rejected HTTP `401`; Tenant A `GRC_ANALYST` authorized on Tenant A evidence (`200`), denied HTTP `403` (`TENANT_ISOLATION_DENIED`) on Tenant B evidence (cross-tenant IDOR); denied `403` on `/api/admin/roles` & `canAssignRole('GRC_ANALYST', 'CISO') === false`; background job resolution of `'UNMAPPED_BG_JOB_ROLE'` fails closed (`null`) in `unit-06`.

---

## 3. Closure Posture

- **RBAC Integration Status:** **`BLOCKED_ON_HUMAN_APPROVAL`** (patch `unit-06` kept `PATCH_ONLY`; NOT merged or applied to authoritative `permissions.ts`).
- **Residual Risk:** CRITICAL privilege-escalation fallback remains live in authoritative source until `AIG-DEC-007` closes.
