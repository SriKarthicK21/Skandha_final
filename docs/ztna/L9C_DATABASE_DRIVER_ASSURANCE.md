# L9C Workstream C: Database Driver Determinism

**Status:** `DRIVER_SELECTION: SILENT_FALLBACK_PRESENT`. P1, REMEDIATION_PROPOSED (validated in the integration worktree).

**Blocked on:** the shared-database-module owner (contested file), plus the human decision on the supported runtime, given the effect on Node 26 environments.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Inventory (VERIFIED_BY_INSPECTION)

- **Single selection point:** `server/db/sqliteManager.ts:26–51`, using `SKANDA_SQLITE_DRIVER` (default `auto`).
  - Every value tries its preferred driver and **silently falls back** to the other.
  - An explicit `better-sqlite3` falls back to `node:sqlite`, and an explicit `node-sqlite` falls back to better-sqlite3.
- **Abstraction:** both drivers are used through the same synchronous `exec` / `prepare().all|get|run` surface.
- **ADR-007** makes ZTNA writes fail closed on a non-STABLE driver in production. Other modules have no such check.
- **Dependency:** `better-sqlite3@11.10.0` (lockfile), binary ABI 127 (Node 22).

| Aspect | better-sqlite3 11.10.0 (Node 22) | `node:sqlite` (Node 22.23.5 / 26.13.0) |
|:--|:--|:--|
| Stability | Stable, widely deployed | Experimental (Node prints `ExperimentalWarning`) |
| SQLite library | 3.49.2 | 3.54.1 / 3.54.0 |
| Transactions | Manual `BEGIN IMMEDIATE` (used); `.transaction()` helper (unused) | Manual `BEGIN IMMEDIATE` |
| Busy / timeout | `PRAGMA busy_timeout=5000` (set after `journal_mode`: Z7P-F-17) | Same |
| WAL and connection lifecycle | Same PRAGMAs; one connection per process | Same |
| Errors | `SqliteError` with `code` (for example `SQLITE_BUSY`) | `ERR_SQLITE_ERROR` with `errcode`/`errstr`; Item 7's transient-error check handles both by message |

## 2. Tests (`tests/l9c-driver-selection.test.ts`; parent on Node 22.23.5; alternate runtime Node 26.13.0)

| Test | Base | With patch L9C-C |
|:--|:-:|:-:|
| C1 Node 22, `better-sqlite3` named → better-sqlite3 | PASS | PASS |
| C2 Node 22, `node-sqlite` named explicitly → `node:sqlite` (explicit choice allowed) | PASS | PASS |
| C3 Node 26, `better-sqlite3` named but unavailable → start-up error, no silent `node:sqlite` | **FAIL** (silently `node:sqlite`) | PASS |
| C4 Node 26, `SKANDA_ENV=production`, no driver named → never an automatic experimental choice | **FAIL** | PASS |
| C5 Node 26, default configuration → no silent fallback | **FAIL** | PASS |

## 3. Patch proposal L9C-C

`evidence/l9c/patches/L9C-C_driver_sqliteManager.patch`, SHA-256 prefix `9f9c3ef93667237a`. It checks clean against the real tree; **not applied.**

- Exactly one driver: `SKANDA_SQLITE_DRIVER = better-sqlite3` (default) or `node-sqlite`.
- `auto` is rejected.
- An unavailable named driver is a start-up error naming the runtime and ABI. **No fallback.**

**Effect:** environments running Node 26, including this executor's default shell, **will fail to start** unless they set `SKANDA_SQLITE_DRIVER=node-sqlite` explicitly or move to Node 22. Owner decision required before application (Invocation field blank).

## 4. Supported combination (PROPOSED)

- **Proposed:** Node 22.x (22.23.5 observed) + better-sqlite3 11.10.0, from `engines >=22 <24`, `.nvmrc 22`, the lockfile and the decision log (`00-decision-log.md:217–220`).
- **Node 26:** outside `engines`, so unsupported. The executor's shell defaults to Node 26; the user's running server uses Node 22.
- **Status:** `SUPPORTED_RUNTIME: node22/better-sqlite3 PROPOSED` (no owner approval).

## 5. Regression on the supported combination (Node 22 + better-sqlite3; disposable databases)

| Area | Result |
|:--|:--|
| 400-record, multi-process ledger concurrency (`ztna-decision-ledger-concurrency`: 4 OS processes × 400 decisions × 2 repetitions, WAL) | 400 rows / 400 ledger entries / 0 duplicates / 0 orphans / chain valid, in the baseline and in every final run |
| Transaction rollback and interruption | Covered by `ztna-decision-integrity-extended` and the guard tests (G11 lock), which pass |
| Kill/recovery harness (14 repetitions) | Run on Node 26 / `node:sqlite` in Production Assurance v2; **not re-run on Node 22** in L9C (NOT_VERIFIED on the supported combination) |
| Duplicate delivery | Replay concurrency in the ledger suite (3 keys × 4 processes) passes on Node 22 |
| Migrations from empty to current | NOT_APPLICABLE for ZTNA (no governed runner allocation, CF-DEC-07). The platform runner's own start-up DDL ran on every disposable database. |

**`node:sqlite` comparison:** the same 213 tests also pass on Node 26 with `node:sqlite` (labelled comparison only).
