# PHASE 0.3 — ENTERPRISE QUALITY GATES & SECURITY REGRESSION REPORT (§10)

- **Execution Runtime:** Supported `Node v22.23.5` (`AppData\Local\Programs\Skanda-Node22`, matching `engines: >=22 <24` & `better_sqlite3.node` ABI `127`)
- **Database Isolation:** All suites executed against ephemeral `SQLITE_DB_PATH` in `%TEMP%` with ephemeral `JWT_SECRET`; `data/skanda.sqlite` untouched (`BB650343...`)

---

## 1. Integration Candidate Gate Results (`22/22` Suites Pass Under `Node v22.23.5`)

| Domain / Suite (`scratch/cf-phase-0-2-integration/`) | Executed | Passed | Failed | Skipped | Verified Detail |
|---|---:|---:|---:|---:|---|
| Phase 0.2 Compliance Units 1–4 (`phase-0-2-foundation.test.ts`) | 1 | 1 | 0 | 0 | Catalog honesty, licence `403`, §7.5 preservation, `RegulatedDataScreener`, provider readiness (`+ 3/3` N26) |
| RBAC Independent 16-Scenario Suite (`p03_rbac_independent_suite.ts`) | 16 | 16 | 0 | 0 | Proves RED `HEAD` leak vs GREEN `unit-06`, expired JWT, cross-tenant IDOR, admin & job paths |
| ISO 42001 Compliance (`iso42001-compliance-revalidation.test.ts`) | 1 | 1 | 0 | 0 | Full technical & compliance pass |
| Cross-Framework Engine (`cross-framework-compliance-engine.test.ts`) | 13 | 13 | 0 | 0 | ISO / SOC 2 / MAS TRM crosswalk (`13/13`) |
| Governance Foundation (`governance-foundation.test.ts`) | 5 | 5 | 0 | 0 | Previously failed under `v26.13.0` (`ERR_DLOPEN_FAILED`); passes `5/5` under `v22.23.5` |
| RBAC Authorization (`rbac-authorization.test.ts`) | 1 | 1 | 0 | 0 | `Failed: 0` |
| Platform Audit Ledger & ZTNA (`platform-audit-ledger`, `ztna-policy-engine` 18/18, `ztna-cae-pipeline` 30/30, `ztna-security-verification` 16/16, `ztna-storage-policy` 5/5) | 5 suites | 5 | 0 | 0 | All 5 pass under `v22.23.5` (previously failed under `v26.13.0`) |
| AI Guardian (`7/7` suites: `iso42001-title`, `no-fabricated-enforcement`, `no-ai-content-in-logs`, `isolation-ai-paths`, `tenant-db-guard` 28/28, `tenant-stream-isolation` 31/31, `ai-context-and-docx-tenant` 25/25) | 7 suites | 7 | 0 | 0 | Zero prompt leaks, zero cross-tenant leaks |
| Orchestration, BrandGuard (`12/12`), Map (`26/26`), Multilingual (`16/16`), Risk Intelligence | 5 suites | 5 | 0 | 0 | Continuous Compliance, Evidence Hub, Risk Heatmap & localization pass |

---

## 2. Uncommitted Real-WT Domain Suites (`11/11` Pass Under `Node v22.23.5`)

- `auth-security-hardening.test.ts` (PASS), `ai/import-boundary.test.ts` (PASS), `control-mapping/readiness-engine.test.ts` (`32/32`), `seeded-attestations.test.ts` (`12/12`), `api-and-services.test.ts` (`51/51`), `import-engine.test.ts` (`185/185`), `tenant-isolation/api-auth-policy.test.ts` (`15/15`), `tenant-isolation/tenant-records.test.ts` (`14/14`), `live-monitoring-rbac.test.ts` (`Failed: 0`), `live-monitoring-security.test.ts` (`38/38`), `onboarding/run-all.ts` (`19/19`).

---

## 3. Static, Dependency, Build & Sandbox Gates

- **TypeScript (`tsc --noEmit`):** **`146` errors** (`HEAD` baseline = `146`, **delta = `0`**; `phase02FileErrors = 0`).
- **ESLint:** `NOT_CONFIGURED_IN_REPO` (`hasEslint: false`).
- **Dependency Validation (`npm ls --depth=0`):** Exited `0` (clean tree).
- **Production Client Build (`vite build scratch/cf-phase-0-2-integration`):** Exited `0` (`4,236` modules).
- **Vitest (`vitest.config.ts`):** `0/5` files due to pre-existing Windows sandbox `EPERM: realpath` inside Vite worker pools (`NOT_VERIFIABLE` in sandbox).
- **New Critical Regressions Introduced:** **`NONE`** (open CRITICAL `CF-F-03` RBAC fallback pre-dates Phase 0.1 and remains blocked on `AIG-DEC-007`).
