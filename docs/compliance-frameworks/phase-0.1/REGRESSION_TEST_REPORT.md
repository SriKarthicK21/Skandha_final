# PHASE 0.1 — REGRESSION & CLEAN-ROOM TEST REPORT

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Execution Environment:** Isolated change boundary (`scratch/cf-phase-0-1-worktree/`) using disposable per-run SQLite databases (`$env:SQLITE_DB_PATH`) and synthetic test JWT secret (`JWT_SECRET`)
- **Authoritative DB Integrity Verification:** `data/skanda.sqlite` SHA-256 = `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (identical before and after all test runs)

---

## 1. Phase 0.1 Remediation Suite (3 Clean-Room Consecutive Runs)

Test file: [phase-0-1-remediation.test.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-1-worktree/tests/compliance-frameworks/phase-0-1-remediation.test.ts)

| Run | Exit Code | Duration (ms) | Verified Scope |
|---|---|---|---|
| Clean-Room Run 1/3 | `0` (`PASS`) | `2627` | CF-F-01 static honesty & stripped PCI text; CF-F-02/04 licence blocks & 12-condition segregated release gates; real Express HTTP `403`/`409`/`200` routes (`frameworkFactoryRouter`, `grcCoreRouter`); `RegulatedDataScreener` & `TruthfulProviderReadiness`; disposable SQLite activation audit query |
| Clean-Room Run 2/3 | `0` (`PASS`) | `2131` | Identical 5-group full verification against fresh disposable DB |
| Clean-Room Run 3/3 | `0` (`PASS`) | `2104` | Identical 5-group full verification against fresh disposable DB |

---

## 2. RBAC `PROPOSED_ONLY` Verification (`CF-F-03`)

Script: `scratch/verify_rbac_proposed.ts`
- **Exit Code:** `0` (`PASS`)
- **RED against unmodified `server/rbac/permissions.ts`:** Confirmed `25` `GRC_ANALYST` permissions leaked to `5/5` unknown/prototype test strings (`UNKNOWN_ROLE_ATTACK`, `EMPLOYEE`, `VENDOR`, `__proto__`, `constructor`) and `TypeError` thrown on `null`.
- **GREEN against proposed fail-closed resolver (`resolveRoleStrict`):** Confirmed `0` permissions on all invalid/unknown/prototype inputs with 100% golden differential compatibility across canonical roles and explicit aliases.

---

## 3. Existing Platform Regression Suites Executed in Isolated Worktree

| Suite | Exit Code | Reported Assertions / Summary |
|---|---|---|
| `tests/cross-framework-compliance-engine.test.ts` | `0` (`PASS`) | `ALL 13/13 TESTS PASSED` |
| `tests/iso42001-compliance-revalidation.test.ts` | `0` (`PASS`) | `85 passed / 0 failed` |
| `tests/governance-foundation.test.ts` | `0` (`PASS`) | `ALL 5 GOVERNANCE FOUNDATION TESTS PASSED` |
| `tests/rbac-authorization.test.ts` | `0` (`PASS`) | `Failed: 0` |
| `tests/auth-security-hardening.test.ts` | `0` (`PASS`) | `14/14 PASSED` |
| `tests/ai/import-boundary.test.ts` | `0` (`PASS`) | Passed (`cancelled 0, skipped 0`) |
| `tests/control-mapping/readiness-engine.test.ts` | `0` (`PASS`) | `32/32 PASSED` |
| `tests/control-mapping/seeded-attestations.test.ts` | `0` (`PASS`) | `12/12 PASSED` |
| `tests/control-mapping/api-and-services.test.ts` | `0` (`PASS`) | `51/51 PASSED` |
| `tests/control-mapping/import-engine.test.ts` | `0` (`PASS`) | `185/185 PASSING (100%)` |
| `tests/tenant-isolation/api-auth-policy.test.ts` | `0` (`PASS`) | `15/15 PASSED` |
| `tests/tenant-isolation/tenant-records.test.ts` | `0` (`PASS`) | `14/14 PASSED` |
| `tests/onboarding/run-all.ts` | `1` (`15/19 PASSED`) | **Pre-existing environment failure (identical on unmodified baseline & worktree):** 4 `better-sqlite3` onboarding subtests (`security-and-regression.test.ts`, `migration-018-rehearsal.test.ts`, etc.) fail with `ERR_DLOPEN_FAILED` (`NODE_MODULE_VERSION 127` binary vs Node `v26.13.0` `ABI 147`, whereas `package.json` specifies `node >=22 <24`). Zero regressions attributable to Phase 0.1 changes. |

---

## 4. Production Build & CI Checkers

- **Vite Production Build (`vite build scratch/cf-phase-0-1-worktree`):** Exited **`0`** (`✓ built in 1m 14s`, `4407 modules transformed`).
- **CI Migration Checker (`node scripts/checkMigrationAllocation.cjs --live-only`):** Exited **`0`** (`16` live migrations, `0` live collisions). Full cross-programme check (`without --live-only`) exits **`1`** as expected, detecting the existing proposed collisions on `017` and `018`.
