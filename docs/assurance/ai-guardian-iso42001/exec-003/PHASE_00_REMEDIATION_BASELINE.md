# SKANDA-AI-GUARDIAN-EXEC-003 — Phase 0 Remediation Baseline Verification

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-P0-BASE` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0 (`directive v2.0`) |
| **Timestamp (IST)** | `2026-12-02T18:55:00+05:30` |
| **Branch & `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Mode & Scope** | Strictly Read-Only for app/tests/deps/migrations/Git; writes limited to `docs/assurance/ai-guardian-iso42001/exec-003/**` |
| **Verification Status** | **COMPLETE** (`exit.sha256` verification pending at Phase 0 close) |
| **Outstanding Decisions** | `DEC-001`..`DEC-006` (implementation stays `BLOCKED_BY_REPOSITORY_STATE` until `DEC-001` approved) |

> **Label Legend:** **`[FACT]`** Verified from executed command/file hash | **`[ASSUMPTION]`** Environment premise | **`[RECOMMENDATION]`** Proposed action. **Confidence:** `High`.

---

## 1. Concurrency Check (§2.5) (`[FACT]`)
- `Test-Path .git/index.lock` = `False` (`EVD-001`).
- `manage_task(list)` = `0` running agent background tasks prior to Phase 0 start (`EVD-002`).
- `Get-Process -Name node,chrome,msedge` inside sandbox returned zero visible active processes (`EVD-003`). *(Metadata note: user browser tab `http://localhost:3000/signin` runs on the host desktop outside the sandbox process namespace; zero sandbox dev servers or test runners were running concurrently.)*
- `git worktree list` (`EVD-004`):
  1. `C:/Users/karthikeyan.j/Downloads/Skandha` (`eaa2b34` `[ai-guardian/gate-3b]`)
  2. `C:/Users/karthikeyan.j/Downloads/Skandha/scratch/skanda-aig-exec002` (`eaa2b34` `[aig-exec-002-integration]` — clean working tree verified via `git -C scratch/skanda-aig-exec002 status --short` = empty)
  3. Two prunable detached-HEAD kilo pool entries at `0c54634`.

---

## 2. Git State & Full Repository File Manifest (§4.1–§4.4) (`[FACT]`)

| Artefact | Observed Value | Evidence File & Digest / Count |
|---|---|---|
| **Branch / `HEAD`** | `ai-guardian/gate-3b` @ `eaa2b34d3d93b146103a89ae620033d7f239e9f8` | `runs/p0-baseline/baseline_capture.json` |
| **`git status --porcelain=v2`** | `442` lines total (`156` tracked modified/staged entries, `286` untracked entries) | `runs/p0-baseline/git_status_porcelain_v2.txt` |
| **Repository File Manifest** | **`10,223` files** hashed cleanly (excluding `node_modules`, `.git`, `dist`, `release`, `.wxt`, `.output`, `.vite`, `coverage`, Chromium profile/dist caches & nested `.git` checkouts inside `scratch/`, and `exec-003/`) | [baseline.sha256](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/exec-003/manifests/baseline.sha256) |
| **Prior Assurance Intactness** | `SKANDA-AI-ASSURANCE-001`: **`317`** files · `EXEC-001`: **`54`** files · `EXEC-002`: **`26`** files — all intact and SHA-256 recorded | [prior_programmes_sha256.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/exec-003/manifests/prior_programmes_sha256.json) |
| **Authoritative `data/skanda.sqlite`** | `SHA-256 c4712d8dce9944292f01aa069704c6fc680bd598ce6ad3a8f9f60587f4b2599b` (invariant) | `git status data/` = clean |

---

## 3. Dependency Manifests, Lockfiles & Runtime Versions (§4.5–§4.6) (`[FACT]`)

| File / Tool | Version / Size | SHA-256 / Anomaly Notes |
|---|---|---|
| `package.json` | `5,217 B` | `ad0b59860054622413b56ea773673bfccc0b5c170d00d7e29ee77b3525b43171` *(contains accidental `"22": "^0.0.0"` dependency in dirty WT; omits `@azure/keyvault-keys` / `@azure/identity`)* |
| `package-lock.json` | `454,341 B` | `9fe68b5dc4651247987344ec356cd0ad984d8b3f540759f4a4d1a49e6cfc764c` |
| `extension/package.json` | `356 B` | `b8d640dd7aec69a836172180fccb8372330c38ab4613ce741cd8906f6c5a14d2` (`wxt ^0.20.6`) |
| `extension/package-lock.json` | `192,391 B` | `76e9641b1ed97ad997aedecd693cb448424d46c6d4b7f27c75804696e587afa7` |
| **Node.js / npm / TypeScript** | `Node v26.13.0` · `npm 12.2.2` · `tsc 5.8.3` | Note `package.json` `engines.node` declares `>=22 <24` while host executes `v26.13.0`. |
| **PostgreSQL / Docker / pnpm / ESLint** | **Absent** on `PATH` | `Get-Command psql,pg_ctl,postgres,docker,pnpm,eslint` returned nothing; Playwright absent from `node_modules`. |

---

## 4. Redacted Database Configuration (§4.7 & §2.6) (`[FACT]`)
- **Env key locations (all credential values strictly excluded):**
  - `.env` defines keys: `GEMINI_API_KEY`, `PGDATABASE`, `PGPORT`, `PGSSLMODE`, `SKANDA_DB_TYPE`, `SQLITE_DB_PATH`, `PORT`, `APP_PORT`, `JWT_SECRET`, `SKANDA_SQLITE_DRIVER`.
  - `.env.example` documents keys for Gemini/Anthropic/OpenAI, PostgreSQL, MySQL, and SQLite.
- **Engines & Tenant Context Mechanism:**
  - Local/default engine: SQLite via `node:sqlite` (`EXPERIMENTAL` driver in `server/db/sqliteManager.ts:54-58`) using explicit `WHERE tenant_id = ?` (`server/lib/tenantGuard.ts:82-98`). `data/skanda.sqlite` contains **`58`** core tables, **`0` `aig_*` tables**, **`0` `iso42001*`/`aims*` tables**.
  - PostgreSQL engine (`pg ^8.23.0` installed, server absent in sandbox): `server/lib/tenantGuard.ts:173-187` provides `withTenantScope()` setting transaction-local `set_config('app.tenant_id', $1, true), set_config('app.current_tenant_id', $1, true)` inside pooled transactions. **Critical finding:** neither AI Guardian routes/services nor `iso42001Routes.ts` invoke `withTenantScope()`; `003`/`004`/`005`/`009`/`016` enable RLS **without `FORCE ROW LEVEL SECURITY`**; `003:295` includes `tenant_id IS NULL OR ...`; `013:374` defines `SECURITY DEFINER SET search_path = public`; `018` comments out RLS (`-- ALTER TABLE`); and `019`–`021` have zero RLS. Live DB roles (`skanda_app`, `NOBYPASSRLS`) could not be inspected (`BLOCKED_BY_ENVIRONMENT`, `PRQ-01`).

---

## 5. Complete Migration Registry & Collisions (§4.8) (`[FACT]`)

`40` `.sql` files catalogued in `runs/p0-baseline/baseline_capture.json`:

| Path Group | Sequence / Count | Purpose / Scope | RLS Status (`ENABLE` / `FORCE`) | Collisions & Gaps |
|---|---|---|---|---|
| `server/db/migrations/` (`001`–`012` committed; `013`–`017` WT + `5` `.down.sql`) | `001`–`017` (`17` fwd, `5` down) | Core schema, RLS (`002`, `014`), Risk, TPRM, Policy, Questionnaire, Monitoring, Cross-Framework, RBAC, Governance, ZTNA, Control Mapping, UCME, PCI/HIPAA | Mixed: `002`, `006`, `007`, `008`, `013`, `014`, `015`, `017` have executable `FORCE`; `003`–`005`, `009`, `016` have `ENABLE` **without `FORCE`** | **`001`** collides with `server/migrations/001_canonical_mysql.sql`; **`017`** collides 3-way with onboarding & PPG_003; **`0` AI Guardian or ISO/IEC 42001 files present** |
| `docs/ai-guardian/proposed-migrations/` (+ `rollback/`) | `018`–`021` (`4` fwd, `4` rollback) | `018` security foundation, `019` ZTNA webhooks, `020` device registry, `021` telemetry/policy | **`0` executable RLS** (`018:76-86` commented out only; `019`–`021` none) | **`018` collides directly** with `docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql`; `021` `aig_telemetry_events.event_id` global PK collides across tenants |
| `docs/skanda-onboarding/proposed-migrations/` | `017`–`018` (`2` fwd, `1` down) | Tenant onboarding & enterprise questionnaire | `0` executable RLS | Collides cleanly on `017` and `018` |
| `docs/policy-procedure-remediation/PPG_003/migrations/` | `017` (+ rollback) | Policy/procedure relationships | `0` executable RLS | Collides 3-way on `017` |
| `src/db/*.sql`, `docs/compliance-frameworks/.../UNNUMBERED_*.sql`, `docs/control-mapping/.../db-bypass-probe.sql` | Unnumbered (`4` files) | Client SQL ref, unnumbered checksum proposal, RLS bypass probe | N/A | Unnumbered / non-runner paths |

---

## 6. Test Configuration & Baseline Execution (§4.9–§4.10) (`[FACT]`)

- **Test Runners:** `vitest run` (`vitest.config.ts`) covers **only** `tests/ui/**/*.test.{ts,tsx}` and `tests/unit/**/*.test.ts` (`JSDOM` environment, `tests/vitest.setup.ts` LocalStorage polyfill, **explicitly excludes** `tests/ui/security-architecture-v2.test.ts`). Backend tests run sequentially via `tsx` (`package.json` `test`, `test:ztna`, `test:tenant`, `test:control-mapping`, `test:ai-guardian`). ESLint is absent (`npm run lint` runs `tsc --noEmit`).
- **Fresh Phase 0 Baseline Captures (`SAFE`, output redirected):**
  - `npx tsc --noEmit` -> **`EXIT 0`** ([tsc_root.log](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/exec-003/runs/p0-baseline/tsc_root.log))
  - `npx tsc -p extension/tsconfig.json --noEmit` -> **`EXIT 0`** ([tsc_ext.log](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/exec-003/runs/p0-baseline/tsc_ext.log))
  - `npx vitest run` -> **`EXIT 0` (`14/14` suites, `29/29` unit tests passed)** ([vitest-results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/exec-003/runs/p0-baseline/vitest-results.json))
  - `npx tsx tests/rbac-authorization.test.ts` -> **`EXIT 1` (`46` passed, `1` failed)** ([rbac_test.log](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/exec-003/runs/p0-baseline/rbac_test.log))
  - Mutating suites (`validatePhase12*`, `validatePhase14*`) classified `MUTATING` and **NOT executed** (`PRQ-06`).
