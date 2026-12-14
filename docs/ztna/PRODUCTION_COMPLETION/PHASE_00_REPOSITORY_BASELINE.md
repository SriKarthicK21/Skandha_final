# PHASE 0: Repository Baseline (ZTNA Enterprise Production Completion Programme v2)

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-27, 11:44–12:10 +05:30.
- **Mode:** Phase 0 only. Read-only, except for these files under `docs/ztna/PRODUCTION_COMPLETION/`.
- **No implementation change was made.**

## Invocation (as received)

Every field is at its default **BLOCKED**:

| Field | Value |
|:--|:--|
| Phase authorized | 0 |
| Implementation location | Isolated worktree with patch export (unused) |
| Commit | None |
| Owners | None named |
| Artifact locations | Not given; located by search |
| Approved findings / patches | None |
| Schema-path ruling | Pending |
| Production database | Pending |
| Key management service | None |
| Providers | None |
| Performance targets | None |
| Retention | Pending |
| Independent reviewer | None |
| **Browser / UI testing** | **Not allowed** |

## 1. Verified facts: repository state (VERIFIED_BY_EXECUTION)

| Item | Value |
|:--|:--|
| Branch / HEAD | `ai-guardian/gate-3b` @ `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (unmoved since every earlier record) |
| Staged | 9 entries (4 A, 5 M). Staged-set hash (`git diff --cached --binary`) **`6daf263e169e2e33e26d782eee9fe525d7c87c0e7150bb0abbba75adb39432db`** (unchanged since Item 7) |
| Unstaged | 96 (85 M, 11 D) |
| Untracked | 1,459 |
| Per-entry SHA-256 | `evidence/phase0/PHASE0_ENTRY_INVENTORY.tsv`: 1,564 rows (working-tree file hash; 13 sensitive paths recorded by path only; 11 deleted) |
| Code fingerprint now | SHA-256 over sorted per-file hashes of `server/`, `src/`, `tests/`, `server.ts`, `package.json`: **`07c431de3545359b85d32791b7d0f3d19b5b2cdc5796c773974bc986d207c387`** |
| Authoritative database | `data/skanda.sqlite` **`c4712d8dce9944292f01aa069704c6fc680bd598ce6ad3a8f9f60587f4b2599b`** (5,804,032 B, mtime 2026-11-26 16:28:06); WAL `ac064d8f…` (395,552 B, mtime 2026-11-26 17:25:37); `-shm` `c3502047…`. **Identical at 11:44:30, 11:59:16 and 12:08:11.** |
| Database drift since L9C | The main file changed from `bb650343…` (5,750,784 B) to `c4712d8d…` **after 2026-11-26 16:19**. Only the development server restarted by the user at 12:49 was running then (no executor process opened the file). **Attributed to that server**: consistent with a WAL checkpoint plus start-up DDL for the new HIPAA tables (see O-01). **Not investigated by opening the file.** |
| Running server | **None** at 11:44 (no `node.exe`) |

## 2. Ownership map (`evidence/phase0/OWNERSHIP_MAP.tsv`)

**Rules:**

- explicit path markers (`ztna`, `hipaa`/`pci`, `ai-guardian`, `lira`, `ucme`, docs folders);
- the staged set: AI Guardian WS-2 (Gate 3b). Evidence: Item 7 premise Z7-PR-12, branch name, recent commits `Gate 3b-*`;
- the AI Guardian working-tree inventory (`docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/WORKING_TREE_INVENTORY.csv`, `936a773d…`) for 22 otherwise unmarked files.

**Every non-ZTNA file is CONTESTED.**

| Entries | Programme (confidence) |
|:--|:--|
| 9 staged | AI Guardian WS-2 / Gate 3b (HIGH) |
| 17 unstaged | ZTNA (HIGH) |
| 3 unstaged | LIRA (HIGH) |
| 8 unstaged (6 + 2 platform RBAC) | Live monitoring (5), policy generation (2), landing transformation (1) per the AI Guardian inventory (MEDIUM) |
| 1 + 1 + 1 + 1 + 1 + 1 unstaged | Shared modules (MEDIUM), all **CONTESTED**: `server.ts`, `package.json`, `server/db/sqliteManager.ts`, `server/middleware/authMiddleware.ts`, `server/services/EnterpriseAuditService.ts` (L8 ZTNA hook; owner authorization absent), RBAC files |
| **60 unstaged** | **UNATTRIBUTED (LOW): uncertain, need owner confirmation.** For 54 of them, the AI Guardian inventory itself says `UNATTRIBUTED`. |
| Untracked 1,459 | AI Guardian 332 + 23 probable; ZTNA 267; docs programmes (compliance-frameworks 96, policy-procedure-remediation 62, landing 48, onboarding 40 …); UCME 74; LIRA 27; **UNATTRIBUTED 355** (LOW) |

**Active concurrent work by another programme:** **HIPAA / PCI-DSS** (new `server/hipaaRoutes.ts`, `server/pciDssRoutes.ts`, `server/services/hipaa/*`, `src/components/hipaa/*`, migration `017_pci_dss_and_hipaa_production.sql`, tests). It also edits the shared `server.ts`, `src/App.tsx`, navigation and **`server/db/sqliteManager.ts`**.

## 3. Snapshot comparison (L9C validation snapshot)

**Found:** scratch repository `wt_l9c` @ `1d817c7` (code fingerprint **`deb149b0…`**). It lives in the executor's **temporary scratch directory**, which a cleanup could remove. A durable copy of its per-file hashes is in `evidence/phase0/CODE_PER_FILE_SHA256_L9C_snapshot.txt` (whose own SHA-256 equals `deb149b0…`).

**Diff to now** (`evidence/phase0/SNAPSHOT_DIFF_vs_L9C.txt`): **23 code files changed**, all HIPAA / PCI-DSS or shared:

- `server.ts`, `server/hipaaRoutes.ts`, `server/pciDssRoutes.ts`, `server/services/hipaa/*`;
- `src/App.tsx`, layout, navigation, landing, `src/index.css`, `src/data/*`, `src/utils/frameworkVisibility.ts`;
- two tests (`hipaa-compliance`, `pci-dss-compliance`);
- migration `017` and its rollback;
- **`server/db/sqliteManager.ts`** (mtime 2026-11-26 17:10:21; about 100 added lines of `CREATE TABLE IF NOT EXISTS hipaa_*` in the platform start-up DDL; the driver-selection code is unchanged).

**ZTNA-owned files changed since the snapshot: none.** The only ZTNA-relevant file changed is the shared `sqliteManager.ts` (L9C-C's target), changed by HIPAA/PCI.

## 4. Artifact verification (VERIFIED_BY_INSPECTION)

| Artifact | Path | SHA-256 (prefix) | Check |
|:--|:--|:--|:--|
| L9C delivery note | `docs/ztna/L9C_DELIVERY_NOTE.md` | `f49f898e3d443549` | Equals the pointer record (`P1_I7_PROD/Z7P_03…`) |
| L9C remediation report | `docs/ztna/L9C_ENTERPRISE_SECURITY_REMEDIATION_REPORT.md` | `fd5df4c0d91bc0e1` | Equals the pointer record |
| L9C blocker register | `docs/ztna/L9C_RELEASE_BLOCKER_REGISTER.md` | `748611329440b687` | Present |
| L9B guard record | `docs/ztna/L9_GUARD_APPLICATION_RECORD.md` | `f4c87d234bab366d` | Present |
| L9C evidence | `docs/ztna/evidence/l9c/` | 29 files | Byte-identical to the worktree copies |

**The six patches:**

| Patch | Path | SHA-256 (prefix) | Target |
|:--|:--|:--|:--|
| L9C-A | `docs/ztna/evidence/l9c/patches/L9C-A_jwt_authMiddleware.patch` | `cda0d8df98e4bd8c` | `server/middleware/authMiddleware.ts` |
| L9C-B | `…/L9C-B_nda_trustCenterRoutes.patch` | `16b51bbcc0714374` | `server/trustCenterRoutes.ts` |
| L9C-C | `…/L9C-C_driver_sqliteManager.patch` | `9f9c3ef93667237a` | `server/db/sqliteManager.ts` |
| L9C-D | `…/L9C-D_guard_protected_paths.patch` | `91ab8222c1c4eb50` | `server/services/ztna/ZtnaSchemaGuard.ts` |
| L9C-E | `…/L9C-E_ts_module_schemaGuardChild.patch` | `9b963ab041dea6b1` | `tests/ztna/schemaGuardChild.ts` |
| ZTNA-020 v2 | `docs/ztna/evidence/production-assurance/webhook/ZTNA-020_isolated_fix_v2.patch` | `50b1623502ade08a` | `server.ts`, `server/ztnaRoutes.ts` |

## 5. Patch revalidation (`git apply --check`; never applied)

| Patch | Result | Classification |
|:--|:--|:--|
| L9C-A | Applies cleanly | **TOUCHES_CONTESTED_FILE** (platform authentication; another team's unstaged changes) |
| L9C-B | Applies cleanly | **TOUCHES_CONTESTED_FILE** (Customer Trust Centre module M35; owner not established) |
| L9C-C | Applies cleanly (despite the HIPAA edit to the same file) | **TOUCHES_CONTESTED_FILE** (shared database module; HIPAA/PCI actively editing it) |
| L9C-D | Applies cleanly | APPLIES_CLEANLY (ZTNA file) |
| L9C-E | Applies cleanly | APPLIES_CLEANLY (ZTNA test file) |
| ZTNA-020 v2 | Applies cleanly (despite HIPAA edits to `server.ts`) | **TOUCHES_CONTESTED_FILE** (`server.ts` staged by AI Guardian and edited by HIPAA; webhook handler owned by WS-1) |

**OBSOLETE / CONFLICTS:** none.

## 8. Baselines (VERIFIED_BY_EXECUTION)

**Environment:**

| Item | Value |
|:--|:--|
| Copy | Disposable copy of the working tree (`p0copy`, fingerprint `07c431de…` = real) with a **private copy of `node_modules`** (915 MB), empty `data/`, no `.env` |
| Runtime | Node **v22.23.5** (existing install), better-sqlite3 11.10.0 |
| Database | A disposable `SQLITE_DB_PATH` per test file; jobs off |

**Command:** `evidence/phase0/p0_baselines.sh`. Each file listed in the scripts runs individually, so one failure cannot hide the rest. That deviates from the `&&` chains in `package.json`, deliberately.

| Group | Files | Run 1 | Run 2 | Run 3 | Tests (where countable) |
|:--|:-:|:--|:--|:--|:--|
| `npm test` (`test` script) | 9 | 9/9 exit 0 | 9/9 | 9/9 | Counts not parseable for these files (exit codes only) |
| `test:ztna` | 6 | 6/6 exit 0 | 6/6 | 6/6 | 84 pass, 0 fail |
| Item 7 suites (schema, intelligence, equivalence, viewer privacy, API hardening, integrity, ledger concurrency, adversarial, schema guard, audit double) | 10 | 10/10 | 10/10 | 10/10 | 114 pass, 0 fail |
| `test:ai-guardian` | 8 | 8/8 exit 0 | 8/8 | 8/8 | Exit codes only |
| WS-1 webhooks | 1 | exit 0 | exit 0 | exit 0 | 15 pass, 0 fail |
| **Total distinct files** | **34** | **34/34** | **34/34** | **34/34** | Runs 2 and 3 **identical** to run 1 (exit codes and counts); no flakiness |

**Static analysis and builds:**

| Check | Result |
|:--|:--|
| `tsc --noEmit` (Node 22) | Exit 2, **222 errors.** 214 PRE_EXISTING (identical set to the L9/L9C baseline, owners various) plus **8 in `tests/ztna/schemaGuardChild.ts`** (TEST_INFRASTRUCTURE; owner **ZTNA**; introduced by the L9B guard tests; fixed by patch L9C-E, not applied). `server/services/PolicyDocxGenerator.ts`: 2 errors changed text or location, count unchanged (another team). |
| Production build (repository steps: Vite 6.4.5 + esbuild server bundle) | **Both exit 0.** 99 JS assets; `dist/server.cjs` 5,904,958 B. Built in the disposable copy only; the real `node_modules` was not touched (no `.vite` created there). |
| Browser / UI checks | **BLOCKED:** the Invocation does not allow browser testing |

**Failure classification:** no test failures in any run. The only defects found are the 8 `tsc` errors above (TEST_INFRASTRUCTURE, ZTNA).

## Assumptions

- Ownership attributions marked MEDIUM or LOW are inferences and require owner confirmation.
- The deployment OS and architecture are undocumented; win32 x64 was observed.

## Attempt ledger (Phase 0)

| # | Action | Result |
|:-:|:--|:--|
| 1 | State and database hashes | Done |
| 2 | Per-entry hashing loop | Exceeded the 300 s foreground limit and was moved to the background; completed (1,564 rows) |
| 3 | Disposable copy plus private `node_modules` | Done; fingerprint matches |
| 4 | Artifact and patch checks | Done |
| 5 | Snapshot diff | Done |
| 6 | Baselines, 3 runs, plus `tsc` and the build | Done |
| 7 | Ownership map plus AI Guardian inventory enrichment | Done |
