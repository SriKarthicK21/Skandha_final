# L9 Database Safety Assessment (Workstream A)

**Status:** `DATABASE_SAFETY: P0_CONFIRMED`. Guard: **PATCH_ONLY** (not applied to the real working tree; no Invocation authorization). Restart notice: **IN FORCE.**

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

**Environment for every execution result:** Node v26.13.0, `node:sqlite` (SQLite 3.54.0). This is outside `engines`; see `L9_SQLITE_COMPATIBILITY_REPORT.md`. Disposable databases only.

> **Notice:** do not restart the development server or start the application from the working tree until the database safety guard is in place. The working-tree code changes the schema of whatever database `SQLITE_DB_PATH` names, and `.env` names `data/skanda.sqlite`. The running server (started 12:00) already contains the same Item 7 trigger paths in memory.

## 1. Areas investigated

| Area | Finding | Evidence |
|:--|:--|:--|
| Initialization paths | `SqliteManager` constructor → `initialize()` → `runMigrations()` (platform inline baseline DDL plus `schema_migrations`) → `seedInitialDataIfEmpty()`. ZTNA adds two **lazy** schema paths: `ZtnaRepository.ensureSchema` and `ZtnaDecisionRepository.ensureSchema`. | `sqliteManager.ts:124–200`; repositories |
| Path resolution | `customPath ‖ SQLITE_DB_PATH ‖ DATABASE_URL (sqlite://…) ‖ cwd/data/skanda.sqlite`. `.env` sets `SQLITE_DB_PATH=data/skanda.sqlite`, resolved against the process cwd. `server.ts:14` loads dotenv first. | `sqliteManager.ts:125–131` |
| Connection ownership | One singleton connection per process (`sqliteManager.getInstance()`), shared by the platform, ZTNA and the audit ledger | — |
| Background jobs | `server/ztnaRoutes.ts:364` starts ZTNA jobs **at module load**, 60 s, **on by default** (off only with `SKANDA_ZTNA_JOBS=off`). Each tick, for every ZTNA-enabled tenant, the sweep calls the Item 7 repository → `ensureSchema` → DDL. | `ZtnaBackgroundJobs.ts:48–53` |
| Migration execution and versioning | The platform runner tracks `schema_migrations`. ZTNA lazy DDL is **not versioned**: no version row, no checksum, no lock beyond the Item 7 `BEGIN IMMEDIATE`. The base ZTNA DDL plus `ALTER TABLE` loop is **not transactional** (partial application possible on failure). | Inspection |
| Transaction boundaries | Item 7 DDL is atomic (`BEGIN IMMEDIATE … COMMIT`). Base ZTNA DDL is not. | `ZtnaDecisionRepository.ts:113–127` vs `ZtnaRepository.ts:151–165` |
| WAL | `journal_mode=WAL` is set **before** `busy_timeout=5000` (Z7P-F-17: a process opening during a lock fails immediately) | `sqliteManager.ts:165–168` |
| Backup and recovery | No documented backup, verify or restore procedure for `data/skanda.sqlite` was found in `docs/ztna`. NOT_VERIFIABLE (no environment). | — |
| Start-up on migration failure | Platform runner failure aborts start-up (inspection). ZTNA lazy DDL failure surfaces as an operation error at first use, not at start-up. | — |
| Database unavailable | With an invalid directory, `sqliteManager` **silently creates the directory and the file** (platform behaviour, observed in G10). | `guard_green_L9.txt` G10 |

## 2. P0 determination by execution (working-tree copy, fingerprint `7a9a901f…`, identical to the real tree)

**Harness:** `docs/ztna/evidence/l9/dbsafety/` (`run_a.sh`, `snapshot.mjs`, `diff.cjs`, `seed_tenant.mts`; snapshots `s1_*.json`, `s2_*.json`). The real database was unchanged before and after (`bb650343…` / `c5781bb7…`, 15:56:21 and 15:58:07).

| Trigger (default configuration; scratch `.env` = `SQLITE_DB_PATH=data/skanda.sqlite`) | Schema change observed in the disposable database |
|:--|:--|
| Any ZTNA repository access, e.g. enabling a tenant's ZTNA feature flag | **+5 tables** (`ztna_drift_findings`, `ztna_enforcement_actions`, `ztna_feature_flags`, `ztna_policy_transitions`, `ztna_policy_versions`), **+3 indexes**, **`ALTER TABLE … ADD COLUMN` on 8 existing tables** (`record_json` and others) |
| Default start (jobs on, 60 s) with one ZTNA-enabled tenant; no request | After one tick: **+3 tables** (`ztna_decision_explanations`, `ztna_decision_reasons`, `ztna_decision_replays`), **+13 indexes** (including `ux_ztna_decisions_tenant_id` UNIQUE on the existing table), **+8 triggers** (including **append-only triggers on the existing `ztna_decisions`**, which block every UPDATE and DELETE), **+1 generated column** (`ztna_decisions.di_identity_risk_level`) |
| Start with jobs off, then one authenticated `GET /api/v1/ztna/decisions/explorer` | The same Item 7 DDL as the previous row |
| Start, no ZTNA activity | No ZTNA schema change. The platform seeds `cm_framework_versions` 0→4 and `cm_requirements` 0→9 on empty tables (platform behaviour; observation). |

**Conclusion:** **P0 CONFIRMED.** The current working-tree code, started in its default configuration, changes the schema of the database `SQLITE_DB_PATH` names, which is `data/skanda.sqlite` via `.env`, without an approved migration path.

- **Exact triggers:** the first ZTNA repository use; any Item 7 route; a job tick with a ZTNA-enabled tenant.
- **Shared with the running server:** yes. Its in-memory code (loaded at 12:00) contains Item 7's jobs and lazy schema, so the job tick and the Item 7 routes are live in it.
- **Whether it has already happened to `data/skanda.sqlite`:** NOT_VERIFIABLE without opening it. The WAL was last written at 12:01:15.585, about 66 s after the server started. That is consistent with a first job tick, but not proof.

## 3. Remediation: database safety guard (isolated worktree; patch only)

**Patch:** `docs/ztna/evidence/l9/L9_guard_delta_L8_to_L9b.patch`, SHA-256 `ac8cfecd46d0ca0d90535ab318902a98b1f34e8f697231404f777e61e834820e`, over the L8 tree.

- 10 files, all ZTNA-owned; none staged by anyone.
- `git apply --check` against the real working tree is clean. **Not applied.**

| Control | Implementation |
|:--|:--|
| Start-up and lazy schema changes **off by default** | New `server/services/ztna/ZtnaSchemaGuard.ts`. AUTO_CREATE requires `SKANDA_ZTNA_SCHEMA_AUTOCREATE=1` **and** a resolved database path under `SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST` **and** `NODE_ENV !== 'production'`. |
| Production refuses entirely | `NODE_ENV=production` forces VERIFY_ONLY regardless of the other variables |
| Schema compatibility check | VERIFY_ONLY checks every required table, index, trigger and column read-only (`sqlite_master`, `pragma_table_xinfo`). If any is missing: 503 `PERSISTENCE_UNAVAILABLE` naming the count. Nothing is written or repaired. |
| Applied to both ZTNA schema paths | `ZtnaRepository.ensureSchema` (base) and `ZtnaDecisionRepository.ensureSchema` (Item 7) |
| Jobs isolated from schema setup | Jobs **off unless `SKANDA_ZTNA_JOBS=on`**. When enabled, a tick still passes through the guarded `ensureSchema`, so jobs cannot bypass it. |
| Test environments | `tests/ztna/env.ts` opts in **only for each suite's own temporary database** |
| Migration ownership | No runner-path migration was created (no Migration Owner allocation). Provisioning is left to the governed runner. |

## 4. Negative tests (`tests/ztna-schema-guard.test.ts`)

Each scenario runs in a child process with its own environment and database. Integrity is checked by an independent read-only connection hashing `sqlite_master` plus columns.

| Scenario | L8 (no guard) | L9 (guard) |
|:--|:--|:--|
| G1 Default configuration: operations fail safely (503); schema unchanged | FAIL | PASS |
| G2 Jobs not started at module load by default; a tick changes nothing; `on` starts them | FAIL | PASS |
| G3 Opt-in for a path outside the allowlist (stand-in for an unexpected production path) | FAIL | PASS |
| G4 Production refuses even when opted in and allowlisted | FAIL | PASS |
| G5 Opt-in with an empty allowlist | FAIL | PASS |
| G6 Positive control: opted in and allowlisted (non-production) creates the schema | PASS | PASS |
| G7 Provisioned database plus default configuration: verify-only passes, nothing changes | PASS | PASS |
| G8 Partial schema (one index missing): refused, **not repaired** | FAIL | PASS |
| G9 Missing path (default under cwd): no ZTNA schema | FAIL | PASS |
| G10 Invalid path: no ZTNA schema (platform still creates the directory and file: observation) | FAIL | PASS |
| G11 Database write-locked by another connection: nothing written | PASS | PASS |
| **Total** | **4/12** (red) | **12/12** (green) |

Evidence: `guard_red_L8.txt`, `guard_green_L9.txt`.

**Migration scenarios** (missing, duplicate, interrupted or partial migration; restart during migration): **NOT_APPLICABLE** to ZTNA today. No ZTNA migration runner path is allocated, and the guard ensures no implicit migration happens. They become testable once the Migration Owner allocates numbers in the governed runner.

**Base-schema non-atomicity:** the base `ensureSchema` remains non-atomic when AUTO_CREATE is enabled (development and test only). Recorded as finding L9-A-02 (P3).

## 5. Behaviour change (owner awareness)

With the guard, a developer's fresh database will return 503 for ZTNA until either:

- the governed migration provisions the schema, or
- for local development only, `.env` sets `SKANDA_ZTNA_SCHEMA_AUTOCREATE=1` and `SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST=<absolute path of the local data directory>`. Pointing this at `data/` is an **owner decision**, because it re-enables schema creation there.

Jobs need `SKANDA_ZTNA_JOBS=on`.

## 6. Findings

| ID | Sev. | Status | Owner |
|:--|:-:|:--|:--|
| Z7P-F-01 (ZTNA start-up and lazy schema changes on the configured database) | **P0** | **FIXED_NOT_FULLY_VERIFIED: patch only.** Red/green verified LOCAL; not applied to the real working tree; not run on Node 22 / better-sqlite3. | ZTNA (apply), Migration Owner (provisioning path) |
| Z7P-F-05 (`ensureSchema` not a governed migration) | P1 | Contained by the guard (patch); a governed runner path is still required | Migration Owner |
| L9-A-01 (`sqliteManager` creates missing directories and database files silently) | P3 | REPRODUCED | Platform |
| L9-A-02 (base ZTNA DDL non-atomic when AUTO_CREATE is on) | P3 | REPRODUCED by inspection | ZTNA |
| L9-A-03 (platform start-up seeds `cm_*` rows on empty tables) | Observation | REPRODUCED | Platform (UCME) |
| Z7P-F-17 (`journal_mode` before `busy_timeout`) | P3 | Open | Platform |

**Backup, verification and rollback strategy (proposal; infrastructure NOT_VERIFIABLE):**

- an online backup (`VACUUM INTO` or the SQLite backup API) before any migration;
- verification of the copy with `PRAGMA integrity_check` and a schema hash;
- rollback by restoring the verified copy;
- ZTNA's existing `docs/ztna/migrations/ztna_decision_intelligence_rollback.sql` for Item 7 objects;
- executed only by the controlled migration job, never at application start.
