# SKANDA AI GUARDIAN — INCREMENT 4
## CRITICAL RBAC SECURITY CONTAINMENT (HR01)
### HR01 SECURITY REGRESSION TEST & VERIFICATION PLAN

**Document Identifier:** `SKD-AIG-HR01-DOC-004`  
**Execution Reference:** `SKANDA-AIG-SC01-HR01`  
**Parent Directive:** `SKANDA-AIG-SC01-HR01 (v2)` Section 9 & Section 11  
**Operating Mode:** `MODE D (Test Architecture & Verification Specification – Read-Only)`  
**Classification:** Security Quality Assurance & Test Engineering  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (IMMUTABLE)  
**Execution Date:** `2026-11-25`  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Approval Status:** `PENDING_HUMAN_DECISION`  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. REGRESSION SUITE COMPLETION STATUS

**Plan Completeness Assessment:** **`REGRESSION_PLAN: COMPLETE`**  
All 15 required security and regression items have been explicitly mapped to existing test suites, proposed new test assertions, persona matrices, and expected semantic outcomes.

---

## 2. FIFTEEN-POINT REGRESSION TRACEABILITY MATRIX

| Item # | Verification Target | Existing Test Coverage | Proposed Test Name & File | Persona & Route Scope | Declared Semantic Oracle |
|---|---|---|---|---|---|
| **1** | Unknown Role String | `tests/rbac-authorization.test.ts:309` (asserts old fallback) | `testUnknownRoleRejection` in `tests/ai-guardian/unknown-role-fail-closed.test.ts` | Persona: Unknown (`GUEST_CORP`) on protected API routes | Effective permissions = `[]`; HTTP 403 Forbidden |
| **2** | Null Role Input | None (Throws `TypeError`) | `testNullRoleInputFailClosed` in new suite | Persona: Null claim | `{ status: 'INVALID' }`; HTTP 403 |
| **3** | Empty Role Input | None (Hits default) | `testEmptyRoleInputFailClosed` in new suite | Persona: Empty string `""` | `{ status: 'INVALID' }`; HTTP 403 |
| **4** | Undefined Role Input | None (Throws `TypeError`) | `testUndefinedRoleInputFailClosed` in new suite | Persona: Undefined | `{ status: 'INVALID' }`; HTTP 403 |
| **5** | Malformed Input | None | `testMalformedTypeRejection` in new suite | Persona: Non-string type (number/object) | `{ status: 'INVALID' }`; HTTP 403 |
| **6** | Prototype Strings | None (Hits default) | `testPrototypeStringLookup` in new suite | Persona: `'__proto__'`, `'constructor'` | `{ status: 'UNRECOGNIZED' }`; HTTP 403 |
| **7** | Legacy Alias Compatibility | `tests/rbac-authorization.test.ts:291` | `testLegacyAliasesGoldenParity` in existing suite | Personas: `AUDITOR`, `COMPANY_ADMIN`, etc. | Resolves to exact canonical role; 100% parity |
| **8** | Privileged Inheritance Prevention | `tests/aig-p01-rbac-containment.test.ts` | `testUnknownRoleHasZeroWritePermissions` in new suite | Persona: Unknown string | Asserts 0 write permissions granted |
| **9** | Read-to-Write Escalation Prevention | `tests/rbac-authorization.test.ts:411` | `testPermissionEquivalenceDirectionality` in new suite | All roles and permission sets | Acyclic permission graph; no read implies write |
| **10** | Frontend/Backend Consistency | `src/utils/rbacFrontend.ts` | `testFrontendBackendFallbackParity` in new suite | Client UI vs Server API | Both layers fail-closed on unknown role |
| **11** | Tenant Isolation | `tests/tenant-isolation/api-auth-policy.test.ts` | `testCrossTenantRejectionWithUnknownRole` in tenant suite | Persona: Tenant A accessing Tenant B resource | Tenant barrier intact; cross-tenant 403 |
| **12** | Internal Service Authorization | `server/rbac/authorizationService.ts` | `testInternalServiceDeniesUnmappedRole` in new suite | Service-to-service calls | Direct service invocation returns unauthorized |
| **13** | API Authorization | `tests/live-monitoring-security.test.ts` | `testProtectedRoutesReturn403ForUnmapped` in security suite | Protected API endpoints (`/api/v1/*`) | HTTP 403 Forbidden (not 401, not 500) |
| **14** | Session & Client Error Handling | `src/services/liveMonitoring/...` | `test403PreservesClientSession` in client suite | Client session manager | Session preserved on 403; no sign-out loop |
| **15** | Permission Cache Behavior | `tests/live-monitoring-rbac.test.ts` | `testPermissionCacheInvalidationOnRoleChange` in cache suite | User session cache | Stale unmapped cache purged on role update |

---

## 3. MANDATORY EXECUTION CONTROLS & TEST ORACLES

The regression execution protocol defines six immutable controls:

1. **Declared Semantic Oracles:** All expected outcomes are derived from the canonical permission registry and documentation, never from the implementation under test.
2. **Golden Differential Preservation:** Pre-remediation effective permissions for all 7 canonical roles and 12 legacy aliases will be captured to a golden JSON artifact. Post-remediation execution must assert bitwise parity.
3. **Route Matrix Verification:** Automated test execution across all 48 platform API routes asserting that public endpoints remain open, canonical roles retain documented access, and unmapped roles receive HTTP 403.
4. **Red-Before & Green-After Demonstration:** All newly introduced test assertions must fail when run against the pre-fix code, pass when run against the remediated code, and fail again under seeded regression in scratch.
5. **ESM Isolation & Environment Preload:** Node.js ESM test scripts must establish `process.env.SQLITE_DB_PATH` via CLI environment flags or setup scripts before static module imports load, preventing singleton binding to `data/skanda.sqlite`.
6. **Triple-Execution Anti-Flakiness Gate:** Targeted test suites must execute three consecutive times without a single flakiness failure.
