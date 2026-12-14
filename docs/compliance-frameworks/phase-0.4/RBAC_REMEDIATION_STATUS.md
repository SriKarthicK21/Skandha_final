# SKANDA ENTERPRISE GRC — RBAC REMEDIATION STATUS

**Document ID:** `SKD-CF-P04-006`  
**Security Finding:** `CF-F-03` / `AIG-DEC-007`  
**Status:** **`OPEN_AWAITING_AIG-DEC-007`** (Authoritative `server/rbac/permissions.ts` `UNCHANGED`)

---

## 1. Exact Risk Quantification (Verified via Node v22.23.5 Execution)

In unmodified `server/rbac/permissions.ts` lines `636-637`:
```ts
default:
  return ROLES.GRC_ANALYST; // safest non-admin default
```
Any unrecognized, blank, legacy, or tampered role string resolves silently to `ROLES.GRC_ANALYST`. Direct execution of `ROLE_PERMISSIONS[ROLES.GRC_ANALYST]` proves **`25`** effective permissions granted by default (**`unknownFallbackCount: 25`**):

### 1.1 Mutating / Write / Governance Permissions (`11` Total)
1. `grc.task.execute`
2. `grc.risk.create`
3. `grc.risk.update`
4. `grc.control.manage`
5. `grc.evidence.submit`
6. `grc.assessment.execute`
7. `grc.finding.create`
8. `grc.remediation.execute`
9. `evidence.upload`
10. `ai_governance.manage`
11. `ai_system.manage`

### 1.2 Read / Viewer / Assistant Permissions (`14` Total)
1. `grc.task.read`
2. `grc.risk.read`
3. `grc.control.read`
4. `grc.evidence.read`
5. `grc.assessment.read`
6. `grc.finding.read`
7. `grc.remediation.read`
8. `evidence.read`
9. `evidence.download`
10. `reports.read`
11. `ztna.viewer`
12. `ztna.analyst`
13. `ai_governance.read`
14. `ai_assistant.use`

---

## 2. Class C Patch Governance & Verification Evidence

- **Disposition:** **`CLASS C — APPROVAL_REQUIRED` (`PATCH_ONLY`)**. Real `server/rbac/permissions.ts` (`HEAD` & WT) and `scratch/cf-phase-0-2-integration/server/rbac/permissions.ts` remain intentionally unmodified per Non-Negotiable Rule 2.
- **Standalone Re-Derived Patch:** `cf-p02-patches/unit-06-rbac-head-rederived-CLASS-C.patch` (`3,928` bytes), introducing fail-closed `resolveLegacyRole()` returning `{ status: 'UNRECOGNIZED', canonicalRole: null }` on unknown strings and prototype-polluted keys.
- **Verification Execution (`p03_rbac_independent_suite.ts` under Node `v22.23.5`):**
  - **Command:** `node-v22.23.5 --import tsx .../p03_rbac_independent_suite.ts`
  - **Result:** **`EXIT=0`** — **All `16` independent RBAC assurance scenarios PASSED** (unknown, `null`, empty, malformed, `__proto__`, `AUDITOR` alias delta verified against HEAD vs proposed, cross-tenant IDOR, privilege escalation, expired sessions, API & background jobs).

---

## 3. Required Call-Site Closure Conditions Once `AIG-DEC-007` Is Signed

Before merging `UNIT-06`:
1. Update every caller of `mapLegacyRoleToCanonical()` across `server/authRoutes.ts`, `server/scimRoutes.ts`, `server/userManagementRoutes.ts`, `server/middleware/rbacMiddleware.ts`, and ZTNA auth resolvers to handle `{ status: 'UNRECOGNIZED' }` -> **HTTP `403 FORBIDDEN`** with structured security audit emission.
2. Coordinate landing through `REPO-BLOCKER-01` across AI Guardian (`AIG-DEC-007`), ZTNA, Live Monitoring, Onboarding, and Compliance Frameworks simultaneously.
