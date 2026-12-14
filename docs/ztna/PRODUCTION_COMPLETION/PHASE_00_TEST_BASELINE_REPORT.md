# PHASE 0: Test Baseline Report (v3 Final Evidence Closure)

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-27.
- **Scope:** all runs used disposable environments. No test, discovery rule or application file was edited, skipped or re-scoped.

**Evidence root:** `evidence/phase0/closure/`, indexed in `EVIDENCE_INDEX.tsv`. Paths below are relative to it.

**Tags:**

| Tag | Meaning |
|:--|:--|
| VBE | VERIFIED_BY_EXECUTION |
| VBI | VERIFIED_BY_INSPECTION |
| INF | Inferred |
| NE | NOT_EXECUTED |
| NF | NOT_FOUND |

## 1. Environments

| | CURRENT | HEAD |
|:--|:--|:--|
| Source | Copy of the working tree taken 2026-11-27 ≈ 08:00 UTC; code fingerprint `d4489cf6…` = the real tree at that time (`v3/fp_cur3.txt`, `v3/fp_real_cur3time.txt`) | `git archive HEAD` (`eaa2b34`), 1,934 files |
| Dependencies | Private copy of `node_modules` | Own copy of CURRENT's `node_modules`, with `node_modules/22` removed |
| Dependency note | — | **`npm ci` from HEAD's lockfile: NOT_EXECUTED.** `npm ci --offline` failed with `ENOTCACHED` for `yauzl-2.10.0` (`v3/headenv_npm_ci.log`), and network installation is not authorized. Fallback: the lockfiles differ only by the added package `22@0.0.0` plus `engines` and `allowScripts` (VBI, `git diff HEAD -- package-lock.json`). Every other locked version is identical. |
| Lockfile SHA-256 | `9fe68b5d…` | `529b0342…` |
| Node / driver / SQLite | v22.23.5 / `better-sqlite3` 11.10.0 (STABLE) / 3.49.2 (VBE, `v3/runs/*/driver.json`) | Same; identical `better_sqlite3.node` binary (`c6770a96…`) |
| Databases | One empty `SQLITE_DB_PATH` per test file under `scratchpad/v3/dbs`; `data/` empty | Same; `data/` holds only `.gitkeep` |
| Environment | `SKANDA_ZTNA_JOBS=off`; `JWT_SECRET`, `NODE_ENV`, `SKANDA_ENV`, `DATABASE_URL` and `CM_PG_ADMIN_URL` unset (the project's default `npm test` environment) | Same |

## 2. Suite inventory (94 entries, `v3/suite_list_v3.tsv`)

| Source | Entries |
|:--|:--|
| `npm test` constituents, expanded recursively | 9 direct, plus `test:ztna` (6), `test:tenant` (2), `test:control-mapping` (3, including PostgreSQL `migration-013.pg`), `test:ui` (vitest, 1 entry), `test:ai-guardian` (8) |
| ZTNA P1 item 7 | 9 `ztna-decision-*` suites plus the L9B schema guard |
| WS-1 webhooks | 1 |
| Discovered outside the scripts | 53: `tests/ai-guardian` (13), `onboarding` (19), `control-mapping` (2), `agx` (2), `ai` (2), `security` (1), `ci` (1), live-monitoring (3), policy-procedure (3), `executive-intelligence`, `auth-security-hardening`, `aig-p01`, HIPAA, PCI |

**NOT_EXECUTED:**

- `tests/ui/*.ui.cjs` (2): these drive Playwright Chromium, and browser execution is not authorized.
- `tests/ui/security-architecture-v2.test.ts` under vitest is included in the inventory and reports "No test suite found". It was also run once, for information, under `node --import tsx --test`.

## 3. Results

Each run recorded the exact command, Node version, driver, SQLite version, database path, UTC timestamp, exit code, counts, log path and log SHA-256, probe totals, disposable-database fingerprints and the real-database metadata check (`v3/runs/<label>/results.tsv`).

| Run | Files | Exit 0 | Non-zero | Absent | Counted tests (exec / pass / fail) | Probe: processes / SQLite opens / alerts |
|:--|:-:|:-:|:-:|:-:|:--|:--|
| CURRENT 1 (`v3/runs/cur1`, `a23b24e1…`) | 94 | 83 | 11 | 0 | 1,478 / 1,435 / 9, plus **34 cancelled** (onboarding) | 279 / 170 / **0** |
| CURRENT 2, 3 | 94 | 83 | 11 | 0 | Identical to run 1, per file and per test | 279–280 / 170 / **0** |
| CURRENT, probe **off** (`cur_noprobe`, `39b31474…`) | 94 | 83 | 11 | 0 | Identical to run 1 per test. **Probe neutrality VBE.** | — |
| HEAD 1 (`v3/runs/head1`, `4442c7ea…`) | 94 | 21 | 1 (vitest) | 72 | — | 60 / 8 / **0** |
| HEAD 2, 3 | 94 | 22 | 0 | 72 | 548 / 548 / 0 | 60 / 8 / **0** |

**Count notes:**

- 15 files state a verdict but not a count (for example `PASS — no new differences`). They are reported by exit code only.
- `migration-013.pg` **SKIPPED itself:** "set CM_PG_ADMIN_URL to a PostgreSQL superuser URL". **NOT_EXECUTED; no PostgreSQL available.** PostgreSQL compatibility is not inferred from the SQLite results.

## 4. Failures in CURRENT, classified

Owners come from the ownership register.

| File | Failing | Diagnostic (log) | HEAD | Class | Owner |
|:--|:--|:--|:--|:--|:--|
| vitest: `tests/ui/navConfig.test.ts` | 1 test | `expected [ 'hipaa_compliance', …(8) ] to deeply equal []`: legacy route keys in `App.tsx` with no new location | Passes | **NEW_IN_WORKING_TREE** (`src/App.tsx`, `src/navigation/*`, unstaged; keys indicate HIPAA additions, INF) | UNATTRIBUTED (HIPAA, INF) |
| vitest: `tests/ui/LandingAndLayout.test.tsx` | 2 tests | No `button` named "set up my organisation"; page text matches `/\d+%/` ("no invented statistics") | Pass | **NEW_IN_WORKING_TREE** (`src/components/landing/LandingPage.tsx`, modified 12:29:34 IST today) | Landing transformation (MEDIUM) |
| vitest: `tests/ui/tokens.test.ts` (font size < 12 px) | 1 test | `expected [ …(161) ] to deeply equal []` | **FLAKY at HEAD:** `Test timed out in 5000ms` in run 1; passed in runs 2–3 | **NEW_IN_WORKING_TREE** (assertion); timeout flake PRE_EXISTING_AT_HEAD | UNATTRIBUTED |
| vitest: `tests/ui/security-architecture-v2.test.ts` | Suite error | `No test suite found`. It imports `node:test`; vitest's include glob picks it up. Under `node --import tsx --test`: **12/12 pass** (`v3/runs/nodetest_secarch`). | Absent (untracked) | **TEST_INFRASTRUCTURE.** Post-Phase-0 action for its owner: run it under `node --test`, or exclude it from vitest's include. | UNATTRIBUTED |
| `tests/live-monitoring-data-integrity.test.ts` | Suite | `First ingest must not be duplicate` | Absent | **FLAKY:** failed 4 of 4 baseline runs, passed 5 of 5 L4 runs whose patches do not touch live monitoring | Live monitoring |
| `tests/ai-guardian/device-enrollment-integration.test.ts`; `telemetry-policy-integration.test.ts` | 1; 2 | `ENOENT … cur3\data\skanda.sqlite`: the test hashes `<cwd>/data/skanda.sqlite` before and after | Absent | **ENVIRONMENT.** The disposable copy has no database by design. See TEST-SAFETY-01. | AI Guardian |
| `tests/aig-p01-rbac-containment.test.ts`; `tests/control-mapping/migration-016.test.ts` | Suite | `ENOENT, copyfile '…\cur3\data\skanda.sqlite'` | Absent | **ENVIRONMENT** (TEST-SAFETY-01) | AI Guardian; control mapping |
| `tests/onboarding/migration-018-rehearsal.test.ts` | 1 | `unable to open database file`: opens `data/skanda.sqlite` read-only (line 89) | Absent | **ENVIRONMENT** (TEST-SAFETY-01) | Onboarding |
| `tests/onboarding/api-v2-routes`, `persona-walkthroughs`, `security-and-regression` | 34 tests **cancelled** | `test did not finish before its parent and was cancelled` (duration 0 ms) under `tsx <file>` | Absent | **TEST_INFRASTRUCTURE** (INF). Not retried under `node --test` (NE). | Onboarding |
| `tests/ai-guardian/ws4-payload-privacy.test.ts` | 1 (TEST 04, metadata-only DB byte scan) | Sub-test failure; cause not established | Absent | **UNVERIFIED** (NEW_IN_WORKING_TREE: untracked file) | AI Guardian |

**No ZTNA suite fails.** All 16 ZTNA and item 7 suites plus WS-1 exit 0 in every CURRENT run. Where they exist at HEAD, they also pass there.

## 5. Traced figures

| Figure | Source (path, SHA-256) | Finding |
|:--|:--|:--|
| "41/42" | `v2/runs/base1/results.tsv` (`5a0fe933…`): 42 entries, 41 exit 0. Runs 2 and 3 identical (`d9b82da5…`, `d0cf8e21…`). | The failing entry is `test:ui` (vitest): 4 tests (navConfig, Landing ×2, tokens) plus the `security-architecture-v2` suite error. Log `31576de9…`. At HEAD only the tokens test fails, as a timeout flake; the rest are NEW_IN_WORKING_TREE. The v3 inventory (94) supersedes 42. |
| "222" | `v2/runs/tsc_base.txt` (`1dd13766…`); `v3/runs/tsc_cur3.txt` (`dba3db9b…`) | Same 222 diagnostics, except two messages differ only in the embedded scratch path. Reconciled in §6. |
| "216" | `docs/ztna/progress.md:29,65`; `docs/ztna/ZTNA_DECISION_TEST_REPORT.md:19` (`27cde0c9…`) | Recorded for the 2026-11-24/25 tree, before the L9B guard tests (+8) and later changes by other programmes. The difference is tree state (INF), not environment. |
| "214" | L9C report §13; `v3/runs/tsc_pc3_cur3_E.txt` | **VBE:** CURRENT with patch L9C-E gives 214 = 222 − 8. |
| "9 staged / 96 unstaged" | `v2/state_entry.json` (`0152d38d…`) | VBE at 12:14 IST. At exit: 9 staged / **100** unstaged / 1,474 untracked (`v3/state_exit.json`, `11b5bce8…`); see the integrity report. |

## 6. TypeScript reconciliation (`v3/runs/tsc_delta.tsv`, `2f56363a…`)

**Method:** each diagnostic is keyed on file + TS code + message, with line, column and embedded environment paths removed, then multiset-matched between CURRENT (222) and HEAD (146).

| Delta class | Count | Ownership |
|:--|:-:|:--|
| PRE_EXISTING | **144** | 143 UNCLASSIFIED, 1 OTHER_PROGRAMME |
| NEW_WORKING_TREE_REGRESSION | **78** | 49 OTHER_PROGRAMME, 20 UNCLASSIFIED, **9 ZTNA_RELATED** |
| RESOLVED | **2** | SHARED_PLATFORM (`server/db/sqliteManager.ts`) |

**Arithmetic:** 144 + 78 = 222 (CURRENT); 144 + 2 = 146 (HEAD).

**ZTNA_RELATED (9):**

- `tests/ztna/schemaGuardChild.ts`: 8 × TS1375, fixed by L9C-E (VBE: 214);
- `server/services/ztna/ZtnaWebhookVerificationService.ts`: 1 × TS2612 (webhook path; ownership CONTESTED).

**Largest other-programme regressions:**

| File | New errors |
|:--|:-:|
| `tests/live-monitoring-data-integrity.test.ts` | 11 |
| `tests/ai-guardian/device-enrollment-integration.test.ts` | 8 |
| `server/services/controlMapping/serializers/DtoSerializer.ts` | 8 |
| `controlMappingRepository.ts` | 5 |
| `server/policyGenerationRoutes.ts` | 5 |
| `PolicyDocxGenerator.ts` | 4 |
| `QuestionnaireAdminService.ts` | 4 |

## 7. L9C patch matrix (never applied to the real tree; `IMPLEMENTATION_AUTHORIZED: NO` for Phase 0)

**Test method:**

- **L1:** `git apply --check` in a disposable copy.
- **L2:** apply, then `tsc` (baseline 222 CURRENT / 146 HEAD).
- **L3:** related tests, run in L9C mode (`NODE_ENV=test SKANDA_ENV=test`, as L9C did). The comparator is the same tree plus the L9C test files, without the code patch (`L3_*_BASE`).
- **L4:** full 94-entry regression (npm default environment) against CURRENT run 1.

| Patch (SHA-256) | Target (owner) | CURRENT L1 | L2 | L3 | L4 vs baseline | HEAD L1 | HEAD L2–L4 |
|:--|:--|:-:|:-:|:--|:--|:-:|:--|
| L9C-A `cda0d8df…` | `authMiddleware.ts` (platform auth) | ✓ | 222 (Δ0) | `l9c-jwt-production` 12/21 → **21/21** | **15 files newly fail**, all with `FATAL: JWT_SECRET is not set. Refusing to start (SKANDA_ENV resolved to production)`: intended fail-closed behaviour under the default test environment. Needs a test-configuration change. | ✓ | 146 (Δ0); L3 21/21; L4 4 files JWT refusal |
| L9C-B `16b51bbc…` | `trustCenterRoutes.ts` (M35) | ✓ | 222 | `l9c-nda-integrity` 4/10 → **10/10** | No per-test change | ✓ | 146; 10/10; no change |
| L9C-C `9f9c3ef9…` | `sqliteManager.ts` (platform DB) | ✓ | 222 | `l9c-driver-selection` 3/6 → **6/6** | No per-test change | ✓ | 146; 6/6 (HEAD base also 6/6); no change |
| L9C-D `91ab8222…` | `ZtnaSchemaGuard.ts` (ZTNA) | ✓ | 222 | guard premise 3/4 → **4/4**, schema guard **12/12** | No per-test change | ✗ target file absent at HEAD | — |
| L9C-E `9b963ab0…` | `tests/ztna/schemaGuardChild.ts` (ZTNA) | ✓ | **214 (Δ −8)** | schema guard **12/12** | No per-test change | ✗ target absent | — |
| ZTNA-020 v2 `50b16235…` | `server.ts` + `server/ztnaRoutes.ts` | ✓ | 222 | 3 suites 57/57; webhook end-to-end **16/20 → 20/20** (fails W03, W04, W06, W19 without the patch); no secret or signature in the server log | No per-test change | ✗ `server/ztnaRoutes.ts` hunk does not match HEAD (`server.ts` hunk applies at offset −11) | — |

**L4 note:** the "no per-test change" verdicts exclude the single flaky live-monitoring file (§4).

**Dependencies:** A requires a test-environment change (`SKANDA_ENV=test` for test runs, and a development setting for `npm run dev`). V2 depends on the WS-1 verification service, and its route hunk only fits the current ZTNA route file.

**Approval records:** ABSENT for every patch in Phase 0. Implementation authorization was given after Phase 0; see the exit assessment.

## 8. Pending approvals, external dependencies, assumptions, residual risk

**Pending:**

- owners of the failing other-programme suites;
- the TEST-SAFETY-01 owners.

**External dependencies:**

- PostgreSQL (migration-013 and other `.pg` suites);
- npm registry access (HEAD `npm ci`);
- browser permission (`*.ui.cjs`).

**Assumptions:** HEAD dependencies are approximated as described in §1.

**Residual risk:**

- The flaky live-monitoring file and the HEAD tokens timeout.
- Suites that expect the authoritative database are unsafe to run in the real tree.
