# PHASE 0.1 — RBAC SECURITY REMEDIATION REPORT (`CF-F-03` / `P03-F-001`)

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Finding:** `CF-F-03` (related: AI Guardian `P03-F-001`, `SC01`, `SC01-HR01`)
- **Authorization Status:** **`PROPOSED_ONLY`** (`AIG-DEC-007` human approval absent in Invocation)
- **Authoritative Repo File Status:** `server/rbac/permissions.ts` and `src/utils/rbacFrontend.ts` are **UNMODIFIED**

---

## 1. Vulnerability Confirmation (RED Evidence)

In the unmodified `server/rbac/permissions.ts`:
- `mapLegacyRoleToCanonical(role: string)` (lines 604–639) defaults any unrecognized role string to `ROLES.GRC_ANALYST` (`25` permissions).
- `getPermissionsForRole(role: string)` (lines 594–598) delegates directly to `mapLegacyRoleToCanonical(role)` and returns `25` permissions for unknown inputs (`'UNKNOWN_ROLE_ATTACK'`, `'EMPLOYEE'`, `'VENDOR'`, `'__proto__'`, `'constructor'`) and throws a `TypeError` on non-string values (`null`).

Executed verification (`verify_rbac_proposed.ts` against unmodified `server/rbac/permissions.ts`):
- All `5/5` synthetic unknown/prototype inputs received `25` `GRC_ANALYST` permissions (`[RED VERIFIED]`).
- `mapLegacyRoleToCanonical(null as any)` threw an uncaught runtime `TypeError`.

---

## 2. Proposed Remediation Architecture (`PROPOSED_ONLY` Patch)

Because `server/rbac/permissions.ts` is shared across AI Guardian, Compliance Frameworks, Policy Generation, Live Monitoring, Onboarding, and Tenant Isolation and requires explicit `AIG-DEC-007` human sign-off, the fix is prepared exclusively as a validated scratch patch (`cf-f-03-rbac-proposed.patch`) and verification script:

1. Typed discriminated outcome `RoleResolutionResult`: `'RESOLVED' | 'UNRECOGNIZED' | 'INVALID'`.
2. Null-prototype own-property lookup maps (`Object.create(null)` + `Object.prototype.hasOwnProperty.call(...)`) eliminating prototype-chain lookup on `'__proto__'`, `'constructor'`, and `'toString'`.
3. Strict input validation (`typeof raw === 'string'`, non-empty trimmed, max length `64`), returning `{ status: 'INVALID', canonicalRole: null }` rather than throwing.
4. Unknown strings return `{ status: 'UNRECOGNIZED', canonicalRole: null }` and **0 permissions** (`[]`).
5. `AuthoritativeFrameworkRegistry.verifyReleaseReadinessConditions` enforces `rbacContainmentVerified` (`10_SHARED_RBAC_CONTAINMENT_AIG_DEC_007`) so no Phase 0.1–gated framework can reach `RELEASE_APPROVED` or `PRODUCTION_AVAILABLE` while `CF-F-03` remains `PROPOSED_ONLY`.

---

## 3. Readiness Impact

- `RBAC_CONTAINMENT_STATUS: PROPOSED_ONLY`
- Promotion of any framework to `PRODUCTION_AVAILABLE` remains blocked (`PHASE_0_1_STATUS: BLOCKED_ON_HUMAN_DECISION`) until `AIG-DEC-007` authorizes applying and merging the shared RBAC fix plus any human legacy-role normalization decisions.
