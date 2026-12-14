# PHASE 0.2 — SECURITY & REGRESSION GATES REPORT (§13)

- **Overall Assessment:** Zero security regressions introduced by `UNIT-01..04`; `UNIT-05` & `UNIT-06` remain isolated as Class C `PATCH_ONLY` (`STILL_PRESENT` on authoritative code pending human decisions).
- **Authoritative SQLite (`data/skanda.sqlite`):** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (never opened or mutated).

---

## 1. Per-Unit & Post-Integration Suite Execution (`scratch/cf-phase-0-2-integration/`)

| Suite / Check | Runtime | Executed | Passed | Failed | Outcome / Evidence |
|---|---|---:|---:|---:|---|
| `phase-0-2-foundation.test.ts` (Units 1–4, 3 runs) | `Node v26.13.0` | 3 runs | 3 | 0 | `EXIT 0` (`1114ms`, `821ms`, `842ms`): Catalog honesty, PCI strip, licence `403`, §7.5 existing-activation preservation, snapshot, provider readiness, `RegulatedDataScreener`, 12-condition gates |
| `phase-0-2-foundation.test.ts` (Units 1–4) | `Node v22.23.5` *(pre-existing binary)* | 1 run | 1 | 0 | `EXIT 0` (`1604ms`) |
| `cf-p02-rbac-11cases.ts` (Class C `UNIT-06` scratch) | `Node v26.13.0` | 11 cases | 11 | 0 | `EXIT 0`: RED `6/6` leaked `25` perms on `HEAD` (`'AUDITOR'` included) -> GREEN `0` perms across API (`403`), job, admin, prototype, malformed |
| **21 Committed `HEAD` Suites** (ISO 27001/42001, cross-framework, RBAC, ZTNA, AI Guardian, governance, BrandGuard, risk, maps, i18n, orchestration) | `Node v22.23.5` *(pre-existing)* | 21 suites | **21** | **0** | **`21/21 PASS` (`100%` matching raw `HEAD` Node 22 baseline)** |
| **21 Committed `HEAD` Suites** | Default `PATH` `Node v26.13.0` | 21 suites | 15 | **6** | Identical 6 pre-existing `ERR_DLOPEN_FAILED` failures (`better_sqlite3.node` ABI `127` vs `147`) observed on raw `HEAD` |
| `vitest run` (`test:ui`) | Sandbox Windows | 5 files | 0 | 5 errors | Pre-existing Windows sandbox `EPERM: realpath .../vitest/dist/spy.js` on both real root & `HEAD` (`NOT_VERIFIABLE` in sandbox) |
| `checkMigrationAllocation.cjs --live-only` | `Node v26.13.0` | 1 | 1 | 0 | `EXIT 0` (`12` `HEAD` migrations, `0` collisions) |
| `checkMigrationAllocation.cjs` *(pointing at real WT `docs/` + `server/db/migrations/`)* | `Node v26.13.0` | 1 | 0 | 1 | `EXIT 1` (accurately detects pre-existing `017` and `018` proposed collisions across `16` live + `7` proposed) |

---

## 2. Explicit Scope Boundaries (§13.3)

- `vite build` (`EXIT 0`, `4,236` modules) confirms client compilation only and does **not** certify backend compliance, authentication, RBAC containment, or production deployment readiness.
- Untracked suites present in the real working tree (`tests/control-mapping/*`, `tests/onboarding/*`, `tests/tenant-isolation/*`) are absent at committed `HEAD` (`eaa2b34d`) and require human integration of those respective programmes' branches before joint execution on an integrated branch.
