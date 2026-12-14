# L9 SQLite Driver and Runtime Compatibility (Workstream B)

**Status:** the supported combination is **NOT VERIFIED**. A Node 22 runtime is required, and installing one was not permitted. **P1 finding:** production code imports the experimental `node:sqlite` as an automatic fallback.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Supported combination (by evidence)

| Source | Value |
|:--|:--|
| `package.json` `engines.node` | `>=22 <24` |
| `.nvmrc` | `22` |
| `package.json` dependency / lockfile | `better-sqlite3` `^11.10.0` / `11.10.0` |
| Installed binary | `node_modules/better-sqlite3/build/Release/better_sqlite3.node`, **ABI 127 = Node 22**; it fails to instantiate on the executor's Node v26.13.0 (ABI 147) |
| Decision log | `docs/ai-guardian/00-decision-log.md:217–220`: chosen line Node 22 LTS (v22.23.5); "Do not compile for Node 26" |
| ADR-007 (ZTNA storage) | Production ZTNA writes require the STABLE driver (better-sqlite3) unless `SKANDA_ALLOW_EXPERIMENTAL_SQLITE=1` |
| Production database engine | Undecided for ZTNA (ADR-001 is AI Guardian's and Proposed) |

**Supported target:** Node 22 + better-sqlite3 11.10.0 on SQLite, with WAL, `synchronous=NORMAL`, `busy_timeout=5000` and `cache_size=-64000`. It is scoped by the pending engine decision.

## 2. Driver use in production code (import analysis)

`server/db/sqliteManager.ts:26–33`: `SKANDA_SQLITE_DRIVER=auto` (default) → try `better-sqlite3`, **probe instantiation, and on failure fall back to `node:sqlite`** (`DatabaseSync`).

**L9-B-01 (P1, REPRODUCED by inspection and execution).** Production code paths can silently run on an experimental API outside the engine range, beside the platform driver. On this machine every process ran on `node:sqlite` without warning. ZTNA writes fail closed in production on a non-STABLE driver (ADR-007, `ztna-storage-policy` 5/5), but **other modules do not**. Owner: platform (`sqliteManager`).

**Proposal:** in production, require `better-sqlite3` (fail start-up otherwise). Keep `node:sqlite` only behind an explicit development switch.

**`node:sqlite` on the pinned Node 22:** NOT_VERIFIED (no Node 22 runtime available). The availability and flag requirements of `node:sqlite` in the exact pinned 22.x release were not executed, so it is not included in the release-relevant matrix.

## 3. Matrix

| Combination | Release-relevant | Status | Evidence |
|:--|:-:|:--|:--|
| Node 26.13.0 + `node:sqlite` (SQLite 3.54.0): the historical L8 environment | **No** (comparison only) | Executed (below) | — |
| Node 22 + better-sqlite3 11.10.0 | **Yes** | **NOT_VERIFIABLE:** Node 22 install not permitted. A `node22.zip` exists in the user's Temp folder (2026-11-13, unknown provenance) and was **not** used. | — |
| Node 22 + `node:sqlite` | Only if intended | NOT_VERIFIED (availability unknown) | — |
| Production-equivalent SQLite configuration | Yes, as SQLite | The pragmas are set by `sqliteManager` in every run. The engine decision is pending. | — |

## 4. Concurrency results (historical combination only: Node 26 + `node:sqlite`)

From `ledger-concurrency-remediation.md` §8 (CARRIED_FORWARD; Item 7 files are unchanged since, except the L9b hook check), plus L9 re-runs in the final validation:

| Scenario | Repetitions | Invariants (SQL) |
|:--|:-:|:--|
| 400 pending, 2 / 4 / 8 processes | 5 / 5 / 3 | 400 explanations, 400 ledger operations (one per key), 0 missing, 0 duplicate, chain valid |
| Duplicate delivery (replay, 4 / 8 processes × 5 keys) | 5 / 3 | 5 rows, 5 ledger entries |
| Worker killed mid-transaction plus restart recovery | 14 (10 killed mid-run) | 400/400, 0 duplicate, 0 orphan |
| In-process concurrent sweeps | 2 | 400/400 |
| L9 final validation: `ztna-decision-ledger-concurrency` | 3 runs × 2 repetitions | 400/400/0/0/0 each |

**Not executed on the historical combination:** database interruption by I/O failure (no fault-injection facility without new dependencies), and retry after partial failure beyond lock contention.

**All of the above must be repeated on Node 22 + better-sqlite3 before any release-relevant claim.**

## 5. Required next step

Permission to install Node 22 outside the repository (or an existing approved Node 22 environment). Then re-run the 17 suites, the race harness (`docs/ztna/evidence/production-assurance/race2/`) and the kill/recovery harness on Node 22 + better-sqlite3.
