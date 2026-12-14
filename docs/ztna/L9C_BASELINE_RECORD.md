# L9C Baseline Record

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. **Date:** 2026-11-26.

**Delivery:** this record lives in the isolated L9C worktree and is delivered as a patch. The Invocation does not authorize writing documents into the real tree.

## 0. Invocation

Every field is blank, so the defaults apply:

| Field | Default applied |
|:--|:--|
| Mode | Assessment only; no implementation authorization; no owner approvals |
| Worktree branch | Not named, so no worktree was registered in the real repository |
| Isolated tree | An unregistered scratch repository (`git init` with hooks disabled), base commit `1d817c7` = a copy of the real working tree |
| Documents | Worktree patches only |
| Network | Not authorized |
| Database copy | None |

## 1. Premises register (L9C-PR)

| ID | Premise | Status | Evidence |
|:--|:--|:--|:--|
| PR-01 | HEAD, branch, entries and owners | VERIFIED | `ai-guardian/gate-3b` @ `eaa2b34…` (unmoved). Staged: 9 files (other team), `6daf263e…` (unchanged). 91 unstaged; 1,406 untracked. Owners of the files relevant here: `server/middleware/authMiddleware.ts` (platform auth; unstaged changes by another team; **contested**), `server/trustCenterRoutes.ts` (trust center; committed, unmodified), `server/db/sqliteManager.ts` (shared database module; unstaged changes by another team; **contested**), `server/services/EnterpriseAuditService.ts` (audit service; L8 change unstaged, owner authorization not recorded), webhook handler in `server/ztnaRoutes.ts` (WS-1) and `server.ts` (staged by another team, contested), ZTNA files (ZTNA). |
| PR-02 | L9B records and files | **VERIFIED: no drift** | `L9_GUARD_APPLICATION_RECORD.md` `f4c87d23…`; pointer `Z7P_03…` `934289b3…`; guard patch `ac8cfecd…`. All 10 L9B files on disk equal the recorded hashes. Code fingerprint `deb149b0670d5b4966f439eb6719f3edea012cbf66ad434942982218ba10ef58`. |
| PR-03 | The guard refuses AUTOCREATE=1 with an allowlist covering the real data directory | **CONTRADICTED by test** | `tests/l9c-guard-premise.test.ts` PR-03, with a stand-in repository directory whose `./data` holds a disposable database (the real one is never used). **The schema WAS created** (`ztnaBase=OK`, `item7=OK`, `schemaChanged=true`). The L9B guard treats that configuration as an explicit opt-in; the L9B record lists it only as a condition. NODE_ENV=production and the default configuration are refused (PR-03b, PR-03c PASS). Finding **L9C-F-01**. |
| PR-04 | Regression baseline: 213 tests | **VERIFIED** | 213 test identifiers, all PASS, **identical on Node 22.23.5 (better-sqlite3) and Node 26.13.0 (`node:sqlite`)**: 17 suites. Per-test list in `evidence/l9c/baseline_per_test_n22.tsv`. |
| PR-05 | Audit-service importers: 47 | **CONTRADICTED** | Generated list: **54 importers** (48 `server/`, 6 `tests/`). `evidence/l9c/importer_map.tsv`. The earlier "47" was superseded in L9 by 53; L9B added a sixth test importer. |
| PR-06 | Decision register and 15 open decisions | **CONTRADICTED** | Register: `docs/ztna/L9_HUMAN_DECISION_GOVERNANCE.md` (`8147f18d…`), 16 entries ZDR-01…16. **16 open** under the HA rule. ZDR-10 has only the in-session answer "Apply the guard", which is not an HA record. |
| PR-07 | Webhook end-to-end suite: 17 cases | VERIFIED with qualification | 17 original cases W01–W17, plus W18–W21. Last full pass before today: scratch L9b, Node 26, with isolated patch v2. **On the current tree without the patch, 14/17** (W03, W04, W06 fail), on both runtimes. |
| PR-08 | Runtime | VERIFIED | `engines.node` `>=22 <24`; `.nvmrc` `22`; lockfile `9fe68b5dc4651247…`. **A Node 22 runtime exists:** `%LOCALAPPDATA%\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe` (sha256 `247e9693…`), ABI 127, bundled SQLite 3.54.1; better-sqlite3 11.10.0 loads (SQLite **3.49.2**). The executor shell's default is Node v26.13.0 (ABI 147; better-sqlite3 cannot load, so `node:sqlite` 3.54.0 is used). Deployment target: **not documented** (OS and architecture assumed to be win32 x64, as observed). |
| PR-09 | JWT, NDA and driver code paths | VERIFIED_BY_INSPECTION | JWT: `server/middleware/authMiddleware.ts:58–101` (secret resolution), `:174–234` (verify), `:123` (sign). NDA: `server/trustCenterRoutes.ts:26` (key with committed fallback literal), `:162–171` (`generateNdaToken`), `:174–208` (`verifyNdaToken`, registry lookup only), `:350–450` (`/nda-request`). Driver: `server/db/sqliteManager.ts:26–51`. |
| PR-10 | Authoritative database | VERIFIED | `data/skanda.sqlite` **`bb650343…` (= historical value; no main-file drift)**; WAL `c5781bb7…` (mtime 2026-11-25 12:01:15, unchanged); `-shm` changed to `e90d0685…` (mtime **2026-11-26 11:22:01**). That is consistent with the running server opening the database; attributed to the server and not investigated. |
| PR-11 | Running server | VERIFIED (not touched) | PIDs 15076 and 13792, started **2026-11-26 11:21:56** by the user, **Node 22.23.5**, `tsx server.ts`. It started after the L9B guard was applied (about 11:04), so it runs the guarded code. The machine rebooted at 10:59:51. |

## 2. Baseline run

| Runtime | Driver | Suites | Tests | Passed | Failed | Exit codes ≠ 0 |
|:--|:--|:-:|:-:|:-:|:-:|:-:|
| Node 22.23.5 | better-sqlite3 11.10.0 (SQLite 3.49.2) | 17 | 213 | 213 | 0 | 0 |
| Node 26.13.0 (out of `engines`; comparison) | `node:sqlite` (SQLite 3.54.0) | 17 | 213 | 213 | 0 | 0 |

**Scope:** disposable database per suite (path override set before modules load), jobs off. The guard suite (`ztna-schema-guard`, 12 tests) is part of the 213.

**Note on the runner:** the TAP output of `node:test` on Node 22 needed an extra parser; the WS-1 per-test results were re-parsed from the same logs (15/15, `# pass 15`).

## 3. Deviations recorded (from L9; not caused in L9C)

- `node_modules/.vite` in the real repository was deleted by an L9 scratch build (already recorded).
- **New:** that same L9 build left an **empty `node_modules/.vite-temp/` directory** (created 2026-11-25 16:17). It is left as is, because L9C forbids changes to the real `node_modules`. L9C ran **no** front-end build, to avoid writing to the shared `node_modules` again.
