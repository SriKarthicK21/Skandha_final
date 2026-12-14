# PHASE 0.2 — RBAC INTEGRATION & DELTA GOVERNANCE REPORT (`AIG-DEC-007`, `P03-F-001`, `CF-F-03`)

- **RBAC Integration Status:** **`BLOCKED_ON_HUMAN_APPROVAL`** (`UNIT-06` = **Class C**, `PATCH_ONLY`)
- **Authoritative `server/rbac/permissions.ts`:** Completely **UNMODIFIED** in both real working tree (`F1257D15...`) and `scratch/cf-phase-0-2-integration/` (`HEAD`). Open CRITICAL finding (`CF-F-03` / `P03-F-001`) remains **`STILL_PRESENT`**.

---

## 1. Delta Reference to Prior Authorization Packets (§0.4 & §6.1)

- **SC01 Decision Request:** [SC01_DECISION_REQUEST.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/SECURITY_CONTAINMENT_SC01/SC01_DECISION_REQUEST.md) (`F67C26BC3E6E9A06EE6C1DB0D842EE0A223C5705067033DD22ADEAF2CBC1CC2E`)
- **SC01 Authorization Verification:** [SC01_AUTHORIZATION_VERIFICATION.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/SECURITY_CONTAINMENT_SC01/SC01_AUTHORIZATION_VERIFICATION.md) (`67606DE9F9CBBB5166F5C878CB74FEFA585BABA5C5F42A3A995DB71B0C160FE4`)
- **HR01 Decision Handoff:** [HR01_HUMAN_DECISION_HANDOFF.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/SECURITY_CONTAINMENT_SC01_HR01/HR01_HUMAN_DECISION_HANDOFF.md) (`6FA630F119AE3883086CA387E63BFB60A0803C7FF8804FEBF34DB4A8C8BBC8E4`)

### Phase 0.2 Deltas Recorded on Current `HEAD` (`eaa2b34d`)
1. **Leaked Permission Count Correction:** `ROLE_PERMISSIONS[ROLES.GRC_ANALYST]` confers **`25`** permissions (not `"24"` as stated in `HR01_HUMAN_DECISION_HANDOFF.md:32`).
2. **Implicit Fallback Exposure on Raw `HEAD`:** Unlike the uncommitted real working tree (which explicitly maps `'AUDITOR'` -> `INTERNAL_AUDITOR`), raw `HEAD` `permissions.ts` maps `'AUDITOR'` through the `default` fallback to `GRC_ANALYST` (`25` permissions), alongside `'EMPLOYEE'`, `'VENDOR'`, `'GUEST'`, `'CONTRACTOR'`, `'__proto__'`, `'constructor'`. **Per §6.1, implicit aliases are listed for the owner and never mapped by the executor.**
3. **Actual RBAC Caller / Middleware Paths (`P02-PR-07`):** `server/rbac/permissions.ts`, `server/rbac/authorizationService.ts`, `server/middleware/rbacMiddleware.ts`, `server/middleware/authMiddleware.ts` (`server/rbac/rbacMiddleware.ts` & `server/auth/authMiddleware.ts` do not exist).

---

## 2. Re-Derived Patch & 11-Case Scratch Verification (`VERIFIED_BY_EXECUTION`)

- **Re-derived `HEAD` Patch (`unit-06-rbac-head-rederived-CLASS-C.patch`):** `3,928` bytes, SHA-256 `DA72E99F6B0DB40BC2DD1C0DE1E675FE9BE7558AE59BBEF689B82C49B57C19B8`, `git apply --check` on clean `HEAD` = `exit 0`.
- **11-Case Scratch Execution (`cf-p02-rbac-11cases.ts`):** Exited **`0`** (`[PASS] RBAC 11-Case HEAD Verification: RED confirmed on HEAD (25 perms leaked), GREEN confirmed on strict resolver (0 leaks)`), covering:
  1. Canonical role golden differential (`ROLES.*` unchanged).
  2. Explicit legacy aliases unchanged.
  3. Unrecognized/implicit roles (`EMPLOYEE`, `VENDOR`, `GUEST`, `CONTRACTOR`, `UNMAPPED_IDP_GROUP`) -> `UNRECOGNIZED` (`0` perms).
  4. Prototype property strings (`__proto__`, `constructor`, `toString`, `valueOf`, `hasOwnProperty`) -> `UNRECOGNIZED` (`0` perms) via `Object.create(null)`.
  5. Malformed/null/empty/oversized (`>64` chars) inputs -> `INVALID` (no exception thrown).
  6. API Express route via `requirePermission('grc.risk.create')` returns HTTP `403` for unresolved principal and `200` for `CISO`.
  7. Background job evaluator denies unresolved role with sanitized log detail omitting raw tainted role value.
  8. Tenant membership mismatch denies cross-tenant access (`TENANT_MISMATCH`).
  9. Admin role delegation fails closed for unrecognized role string.
  10. Exception path fails closed (`INVALID` -> deny).
  11. Exact leaked permission count (`25`) confirmed on raw `HEAD`.
- **Rollback Strategy (once authorized):** `git revert` of the `UNIT-06` commit (or `git apply -R unit-06-rbac-head-rederived-CLASS-C.patch`).
