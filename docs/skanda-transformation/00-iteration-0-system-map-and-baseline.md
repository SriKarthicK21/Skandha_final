# SKANDA Transformation — Iteration 0: System Map and Baseline Report

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Branch | `ai-guardian/gate-3b` (work continues here; no `main` commits) |
| Baseline commit | `0c54634` + uncommitted working tree (see §2.2) |
| Runtime used for all evidence | Node **v22.23.5** (portable, `%LOCALAPPDATA%\node22\node-v22.23.5-win-x64`) |
| Evidence rule | Every number below is an observed command output, quoted in §3. Nothing here is estimated. |

---

## 1. Operating context (discovered, not assumed)

| Field | Discovered value | Evidence |
|---|---|---|
| Repository path | `C:\Users\karthikeyan.j\Downloads\Skandha` | `pwd` |
| Product | "SKANDA Enterprise GRC Platform — Desktop Edition" | `package.json:3-5` |
| Frontend | React 19 + TypeScript, Vite 6, Tailwind 4, `motion`, Recharts/D3, `lucide-react`, `react-i18next` | `package.json` dependencies; `vite.config.ts` |
| Backend | Single-process Express 4 on Node, bundled to `dist/server.cjs` by esbuild | `package.json` scripts `build`, `start`; `server.ts` |
| Persistence | **Three overlapping stores**: (a) JSON blob `data/grc_database.json` (7.2 MB), (b) SQLite `data/skanda.sqlite` (5.2 MB), (c) per-module JSON files in `data/` (e.g. `continuous_compliance_db.json`) | `ls -la data`; `server/dashboardRoutes.ts:10`; `server/db/sqliteManager.ts` |
| Optional external DB | PostgreSQL (`pg`) and MySQL (`mysql2`) adapters present; **not connected** in this environment (`.env` has no `PGUSER`/`PGPASSWORD`) | `package.json`; `.env` keys (names only) |
| Desktop shell | Electron 31 packaging | `electron/main.ts`, `electron-builder.json` (deleted in worktree — §2.2) |
| Hosting / CI-CD | **None found.** No `.github/`, no `Dockerfile`, no `azure-pipelines.yml`, no IaC | `ls -a .github` → "NO .github" |
| Environments | Local only. No staging/production target is recorded in the repository | same |
| Identity | Built-in JWT (HS256) auth, issuer/audience/expiry checked, session revocation store; SCIM 2.0 endpoint present; no OIDC/SAML/MFA implementation found | `server/middleware/authMiddleware.ts:1-395`; `server/scimRoutes.ts` |
| AI integrations | Google GenAI (`@google/genai`) via `GEMINI_API_KEY`; policy DOCX generation and chat routes | `package.json`; `server/geminiAiChatRoutes.ts`; `.env` key names |
| Constraints observed | Node LTS pin `>=22 <24` because `better-sqlite3@11.10.0` has no Node 24 prebuild; the binary currently in `node_modules` is a **manually placed** node-v127 prebuild (decision D11) | `package.json:7-9`; `.nvmrc`; observed ABI failure on Node 26 (below) |

> **Assumption A-1.** "Production" for SKANDA means a deployment the owner has not yet created; nothing in the repository names one. All work in this engagement is local and non-destructive.

---

## 2. System map

### 2.1 Size and shape

| Measure | Value | Command |
|---|---|---|
| TypeScript files under `src`/`server`/`tests` | 1,084 | `find src server tests -name '*.ts*' \| wc -l` |
| React components (`src/components`) | 570 `.tsx` files | `find src/components -name '*.tsx' \| wc -l` |
| UI route keys | 375 | `grep -c "case '" src/App.tsx` |
| Server router files | 31 | `ls server/*Routes.ts \| wc -l` |
| Route declarations in routers | 390 | `grep -rhoE "[A-Za-z]+Router\.(get\|post\|put\|patch\|delete)\(" server/*.ts \| wc -l` |
| Route declarations in `server.ts` | 48 | `grep -cE "^app\.(get\|post\|put\|patch\|delete)\(" server.ts` |
| Mounted API prefixes | 57 | `grep -cE "app\.use\('/api" server.ts` |
| Routers importing `authenticateTenant` | **10 of 31 at baseline**, 19 of 31 after cycle 1 | `grep -rl authenticateTenant server/*.ts \| wc -l` |
| Global stylesheet | 5,393 lines (`src/index.css`, 208 KB) | `wc -l src/index.css` |
| Test files | 26 (9 legacy `tsx` suites, 8 AI-guardian, 1 unit, 4 UI under vitest, 4 ZTNA helpers/suites) | `ls tests/**` |

### 2.2 Working-tree state at baseline

`git status --porcelain` (baseline) reports staged and unstaged changes that are **not mine** and were present before this engagement:

- Deleted in worktree, still tracked: `README.md`, `LICENSE.txt`, `README-DESKTOP.md`, `electron-builder.json`, `bun.lock`, `catalogue_table.md`, `metadata.json`, `build-desktop.bat/.ps1`, two `ISMS-POL-01*.pdf` files.
- Staged: `package.json`, `server.ts`, `server/lib/persistenceKeyGuard.ts`, `server/lib/tenantGuard.ts`, `server/middleware/aiAccess.ts`, `src/context/GRCContext.tsx`, `tests/ai-guardian/persistence-tenant-isolation.test.ts`, plus two untracked root scripts (`.ws2-scan*.mjs`).

**Consequence:** `electron:dist` cannot run (`electron-builder.json` is gone) and the repository has no README. I have not restored or discarded any of these files; the owner must decide (open question Q-1).

### 2.3 Request path (as built)

```
Browser (SPA, 375 route keys, single-page shell)
  └─ window.fetch interceptor adds Bearer token  (src/main.tsx:26-64)
      └─ Express (server.ts, 57 /api mounts, 48 inline routes)
          ├─ global API gate: authenticateTenant for every non-allowlisted /api path
          ├─ per-router: some mount authenticateTenant themselves (19/31), some did not
          └─ data: JSON blob + SQLite + per-module JSON, read through
             repositories (server/repositories/*.ts) and services (106 files)
```

### 2.4 AI Guardian — what actually exists

| Claimed surface | Reality (evidence) |
|---|---|
| AI Guardian screens | **No component, route or module named AI Guardian exists.** `find src -iname '*guardian*'` returns only `src/components/dashboard/AiGrcIntelligencePanel.tsx` and locale files. |
| AI Guardian data model (`aig_*` tables) | **Not created.** `grep -rl "aig_" src server` returns only `server/lib/DbConnector.ts` and `server/lib/persistenceKeyGuard.ts` (a guard that *refuses* those keys). |
| AI Guardian API | **None.** The only `ai-guardian` strings in `server/` are the forbidden-key list in `server/lib/persistenceKeyGuard.ts:12`. |
| Connectors | `server/connectors/` has three files: `ITelemetryConnector.ts`, `TelemetryConnectors.ts`, `GitHubMonitoringConnector.ts` — **no AI-application, CASB, DLP, DNS or EDR connector.** |
| GenAI Sentinel | Exists but is **demo-only and says so**: hidden from the sidebar unless demo mode is on (`src/components/layout/Sidebar.tsx:120`), and its verdicts read "Would be flagged (demo)" (`src/components/mas/realtime/FEATGenAIRiskSentinel.tsx:91-93`). This matches the recorded decision D2. |
| Telemetry coverage of employee AI use | **Zero.** 0 OBSERVED events, 0 INFERRED events, 100% UNMONITORED. There is no ingestion source for AI usage at all. |

**This is the single largest product gap.** The differentiator in the mandate does not exist as a capability; only a correctly-labelled demo screen exists.

### 2.5 Prior engagement artefacts that this report builds on (not duplicated)

`docs/ai-guardian/` (decision log D1–D19, threat model, data model, API contracts, test plan, ADRs), `docs/verification/` (inventory, tenancy, metrics, defect register), `docs/skanda-2.0/` (architecture assessment, journeys, roadmap), `docs/ztna/`, `docs/iso42001/`. The prior log's open items are carried forward in the findings register, not re-litigated.

---

## 3. Baseline measurements (observed output)

### 3.1 Build and run

| Check | Command | Result |
|---|---|---|
| Type check | `tsc --noEmit` | **FAIL — 146 errors, exit 2** (baseline and unchanged after cycle 1) |
| Production build | `npm run build` | **PASS** (exit 0); `dist` = 32 MB |
| Dev server | `tsx server.ts` on :3000 | **PASS** — `root=200`, `/api/v1/health` answered |
| Test suite | `npm test` | **PASS** (exit 0) on Node 22.23.5 |
| Test suite on the machine's default Node | `npm test` (Node 26.13.0) | **FAIL** — `ERR_DLOPEN_FAILED`, `NODE_MODULE_VERSION 127` vs `147` at `server/db/sqliteManager.ts:156` |

Type errors by file (top): `server/services/PolicyDocxGenerator.ts` 64, `server/repositories/MySqlGrcRepository.ts` 43, `src/components/common/CountryFlag.tsx` 9, `tests/map-visualization.test.ts` 6, plus 22 across 18 other files.

> The `lint` script (`tsc --noEmit`) has been failing at 146 errors since before this engagement; decision log D10 records the same 146. It is therefore **not** a quality gate today — see finding P1-04.

### 3.2 Tests actually executed

`npm test` exit 0. Suites that print an explicit assertion total:

| Suite | Assertions |
|---|---|
| `iso42001-compliance-revalidation` | 85 / 85 |
| `ai-guardian/isolation-ai-paths` | 20 / 20 |
| `ai-guardian/tenant-db-guard` | 28 / 28 |
| `ai-guardian/tenant-stream-isolation` | 31 / 31 |
| `ai-guardian/ai-context-and-docx-tenant` | 25 / 25 |
| `ai-guardian/persistence-tenant-isolation` | 13 / 13 |
| `tenant-isolation/api-auth-policy` (**added in cycle 1**) | 15 / 15 |
| `vitest` UI suite (`npm run test:ui`) | 5 files, 23 tests |

Other suites (`brandguard-regression`, `map-visualization`, `cross-framework-compliance-engine`, `rbac-authorization`, `multilingual-localization-engine`, `implementation-orchestration-engine`, `risk-intelligence-reconciliation`, `governance-foundation`, `ztna-*`, `platform-audit-ledger`) run in the same chain and the chain exits 0; they print their own formats and their totals are not summed here.

**No coverage is measured anywhere** (no `c8`/`istanbul`/`@vitest/coverage` in `package.json`, no coverage output).

### 3.3 Security posture at baseline (before cycle 1)

| Probe (anonymous, no token) | Baseline | After cycle 1 |
|---|---|---|
| `GET /api/v1/grc/evidence` | **200** — returned `tenant_skanda` evidence | 401 |
| `GET /api/v1/grc/risks` | **200** — returned risk matrix | 401 |
| `GET /api/v1/dashboard/executive-metrics` | **200** — `tenantId: "tenant_skanda"` | 401 |
| `GET /api/v1/dashboard/compliance-health` | **200** — `deterministicWeightedScore: 93.1` | 401 |
| `GET /api/v1/canonical/programs` | **200** — `tenant-acme-corp` programs | 401 |
| `GET /api/v1/context` | **200** — process-global active tenant | 401 |
| `GET /api/v1/production/incidents` | **200** (client-chosen `?tenantId=`) | 401 |

Boot log at baseline: `[auth] Global API authentication gate: OFF (development). Set SKANDA_ENFORCE_AUTH=1 to verify it.`

After cycle 1: `[auth] Global API authentication gate: ENFORCED (secure-by-default: no SKANDA_ENFORCE_AUTH opt-out was set, so the API authentication gate is enforced)`.

### 3.4 Dependency advisories

`npm audit --json` → **23 advisories: 3 critical, 15 high, 5 moderate.** Packages: `tar` (critical), `tinypool` (critical), `vitest` (critical), `electron`, `electron-builder`, `app-builder-lib`, `builder-util*`, `node-gyp`, `pptxgenjs`, `image-size`, `make-fetch-happen`, `extract-zip`, `cacache`, `glob`, `minimatch`, `dmg-builder`, `electron-publish`, `config-file-ts`, `@electron/rebuild`, `@electron/universal`, `@vitest/mocker`, `electron-builder-squirrel-windows`. All sit in the build/packaging/test toolchain, not in the served bundle — but they are unpatchable-by-ignore and need a decision (P2-02).

### 3.5 Frontend weight

Largest emitted chunks (Vite build log): `ComplianceWorkspace` 3,123.07 kB (689.74 gzip), `index` 2,321.72 kB (633.54 gzip), `CommandCenterDashboard` 1,313.15 kB, `SkandaIntelligenceWorkspace` 1,233.29 kB, `GovernanceWorkspace` 799.62 kB, CSS 870.12 kB. Vite warns "Some chunks are larger than 2000 kB".

### 3.6 Tooling gaps that block Phase 8 quality gates

| Capability | Status |
|---|---|
| CI pipeline | Absent |
| End-to-end (Playwright) | Not installed (`grep -c "playwright\|axe-core\|k6\|@axe" package.json` → 0) |
| Accessibility scanning | Not installed |
| Load/performance testing | Not installed |
| Coverage reporting | Not installed |
| SAST/DAST | Not installed |
| Secret scanning | Not installed (`.env` is gitignored; no history scan has been run) |

---

## 4. Assumptions register

| ID | Assumption | Impact if wrong |
|---|---|---|
| A-1 | No production environment exists yet; local is the only target | Any "production readiness" statement would need re-validation |
| A-2 | Node 22 LTS is the supported runtime (D10) | Node 26 breaks SQLite via ABI mismatch |
| A-3 | The JSON blob is the effective system of record in this deployment (`storageStrategy: "JSON_PERSISTENT"` from `/api/v1/health`) | If PostgreSQL were primary, tenancy analysis changes |
| A-4 | Demo mode is off for real users (`?demo=1` / `localStorage.skanda_demo_tools`) | Demo screens would be visible to customers |
| A-5 | `data/` contents are the owner's local working dataset, not customer data | Any test that writes must be avoided (none were) |

## 5. Open questions for the owner

| ID | Question | Why it blocks |
|---|---|---|
| Q-1 | Restore or discard the deleted tracked files (`README.md`, `LICENSE.txt`, `electron-builder.json`, `bun.lock`, PDFs)? | Packaging is broken and the repo has no README |
| Q-2 | Is PostgreSQL the intended system of record (decision D1 says yes) or is SQLite/JSON the shipped model? | Determines whether tenancy hardening is SQL-level or application-level |
| Q-3 | Which KMS/hosting provider is approved (open item O-3)? | Blocks AI Guardian evidence encryption (Gate 3c) |
| Q-4 | Is the AI Guardian programme (Gates 3e–5) still the intended next build, or does this mandate supersede it? | Determines whether to continue the recorded gate plan or re-plan |

---

## 6. Iteration 0 gate

| Gate criterion | Result |
|---|---|
| App builds locally | **Met** (`npm run build` exit 0) |
| App runs locally | **Met** (server on :3000, all probes answered) |
| Test suite runs | **Met** (`npm test` exit 0 on Node 22) |
| Baseline recorded with real numbers | **Met** (§3) |
| Blockers documented | **Met**: type gate failing (146), no CI, Node 26 ABI incompatibility, packaging config deleted |

**Iteration 0: PASSED.** Proceeded to Iteration 1 (audit) and cycle 1 remediation of the P0 tenant-boundary defects.
