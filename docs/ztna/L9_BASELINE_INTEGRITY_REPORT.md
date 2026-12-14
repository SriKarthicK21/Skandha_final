# L9 Baseline Integrity Report

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-25, approximately 15:52 to 16:30 +05:30.
- **Real working tree:** not changed by L9. All remediation was made in scratch worktrees.
- **Ordering note:** this report is written after the Workstream A reproduction, the guard and the ASA-02 runs. Those happened in scratch only. No real-tree change preceded this report.

## 0. Invocation

Every field is blank, so the defaults apply:

| Field | Default applied |
|:--|:--|
| Database safety guard | Patch only; the restart notice is in force |
| Database copy | None |
| Node 22 install | Not permitted |
| Engine and migration decisions | None |
| Audit-service owner review | None |
| ASA-02 owner | None |
| Webhook agreement | None |
| L8/L9 definitions | None |
| G13–G15 signatories | None |
| ZTNA decisions | None |

## 1. Premises register (L9-PR)

| ID | Premise | Status | Evidence |
|:--|:--|:--|:--|
| L9-PR-01 | Definitions of "L8" and "L9" | **NOT_VERIFIED / undefined.** "L8" is only a scratch-layer label introduced by the executor (`PRODUCTION_ASSURANCE_REPORT_REV2.md` §2: scratch commit `2569a55`). "L9" has no definition in the repository. Neither is a readiness claim. The gate ledger G01–G15 is used instead. | `grep` of `docs/` |
| L9-PR-02 | Branch, HEAD, staged set | VERIFIED: **HEAD unmoved** | `ai-guardian/gate-3b` @ `eaa2b34d3d93b146103a89ae620033d7f239e9f8`; staged 9 files, hash `6daf263e169e2e33e26d782eee9fe525d7c87c0e7150bb0abbba75adb39432db` (unchanged since Item 7); 90 unstaged modified; 1,307 untracked |
| L9-PR-03 | The L8 delta and its application | VERIFIED | `DELTA_APPLICATION_RECORD.md` (`20db9d94…`). Delta `859df74a…` was **applied to the real working tree** (unstaged) at about 15:40 on the in-session instruction "Apply it". 14 files. See §2. |
| L9-PR-04 | Running development server | VERIFIED (partly inferred) | PIDs 26164 (`npm run dev`), 28816 (`tsx server.ts`), 29188 (loader), started 12:00:07–09, **no watch mode**. The code it loaded is the working tree as of 12:00: Item 7 L2-level code with lazy schema plus jobs, **before** the L4–L8 changes. Database path: `.env` sets `SQLITE_DB_PATH=data/skanda.sqlite` and `server.ts:14` loads dotenv. Holding the file open: inferred (the `-shm` and `-wal` files exist; `-shm` mtime 12:00:15, `-wal` mtime 12:01:15.585); not verifiable without a handle tool. **Not stopped, restarted or signalled.** |
| L9-PR-05 | SQLite initialization, paths, start-up schema, jobs | VERIFIED_BY_INSPECTION | Path: `sqliteManager.ts:125`, `customPath ‖ SQLITE_DB_PATH ‖ DATABASE_URL ‖ cwd/data/skanda.sqlite`. Platform start-up runner `runMigrations()` (inline baseline DDL plus `schema_migrations`) and `seedInitialDataIfEmpty()`. PRAGMAs `journal_mode=WAL` (line 165) **before** `busy_timeout=5000` (168). ZTNA lazy schema: `ZtnaRepository.ensureSchema` (DDL plus `ALTER TABLE`) and `ZtnaDecisionRepository.ensureSchema` (Item 7 DDL). Jobs: `server/ztnaRoutes.ts:364` `startZtnaBackgroundJobs()` at module load, 60 s default, on unless `SKANDA_ZTNA_JOBS=off`. SQL migration files `server/db/migrations/001…016` (PostgreSQL); ZTNA has no governed runner allocation. |
| L9-PR-06 | Driver: production code versus tests | VERIFIED | `sqliteManager` prefers `better-sqlite3` and **falls back to `node:sqlite`** automatically. `engines.node` is `>=22 <24`, `.nvmrc` is `22`, the lock has `better-sqlite3@11.10.0`, and the repository's binary is **ABI 127 (Node 22)**. The executor's runtime is Node v26.13.0 (ABI 147, SQLite 3.54.0), where better-sqlite3 cannot instantiate, so `node:sqlite` (EXPERIMENTAL) is used. The decision log (`docs/ai-guardian/00-decision-log.md:217–220`) records Node 22.23.5 as the chosen line. **All earlier ZTNA evidence ran on the out-of-range Node 26 with `node:sqlite`.** |
| L9-PR-07 | JWT signing and verification | VERIFIED_BY_INSPECTION | `server/middleware/authMiddleware.ts` (platform authentication; modified by others in the working tree): `resolveJwtSecret()` lines 58–80, dev fallback `persistDevSecret()` lines 82–99 → `data/.dev-jwt-secret`. Production refusal keys off `NODE_ENV === 'production'` only. HS256 only (line 201); issuer and audience checked (209–215); `exp` optional (219). **Other secret literals** (location and type only): `server/trustCenterRoutes.ts:26`, an NDA HMAC secret with fallback chain `TRUST_CENTER_NDA_SECRET ‖ JWT_SECRET ‖ <hard-coded literal>`; `src/services/saas/enterpriseSaaSService.ts:283`, a demo-fixture webhook secret in front-end mock data. |
| L9-PR-08 | Audit-service change and importers | VERIFIED (count corrected) | Interface: `recordAuditLog(params)` → `recordAuditLog(params, opts?: { inTransaction })`, plus `supportsInTransactionHook()`. **53 importing files** (48 under `server/`, 5 under `tests/`), by import-statement script. The earlier figure of "47" came from a looser `grep` and is superseded. |
| L9-PR-09 | 197-test regression baseline | VERIFIED | Defined in `DELTA_APPLICATION_RECORD.md` §4: 15 suites, Node v26.13.0, `node:sqlite`. **Not a supported-runtime baseline.** |
| L9-PR-10 | ADR-001; ZTNA migration path | VERIFIED: none decided | ADR-001 belongs to AI Guardian and is Proposed (`231776a5…`); no ZTNA engine decision; no Migration Owner allocation |
| L9-PR-11 | Existing L9 records | VERIFIED: none before this attempt | `ls docs/ztna` |

## 2. L8 delta per-file authorization (as recorded)

**Authorization basis for all files:** the in-session replies "Apply it", plus earlier "Yes, as stated" (viewer narrowing). None is in canonical form.

| File | Owner per L9 directive §2.5 | Authorization recorded |
|:--|:--|:--|
| `server/services/EnterpriseAuditService.ts` | **Shared module (audit service)** | In-session "Item 7 owns it" (not canonical; no named owner, authority or date). **Under the L9 directive this is a shared file.** See `L9_CROSS_MODULE_COMPATIBILITY.md` §1. |
| `server/ztnaRoutes.ts` | ZTNA (the `GET /decisions` handler); the webhook handler in the same file is WS-1's and was **not** changed by L8 | Item 7 declared integration point |
| `server/ztnaDecisionRoutes.ts`, `server/repositories/ZtnaDecisionRepository.ts`, `server/services/ztna/decision/*` (3 changed, 1 new), `tests/*` (8) | Item 7 / ZTNA | Item 7's own files |
| `server.ts` | Contested (other team) | **Not touched by L8** |

## 3. Authoritative database

| Time (+05:30) | `skanda.sqlite` | `-wal` | `-shm` |
|:--|:--|:--|:--|
| 15:52:27 | `bb650343f518d2ae…` (5,750,784 B, mtime 2026-11-24 14:35:30) | `c5781bb788d1bd0c…` (mtime 12:01:15.585) | `e51aeda0dda1f91b…` |
| 15:56:21 / 15:58:07 (around Workstream A runs) | `bb650343…` | `c5781bb7…` | — |

The file was never opened or copied. It is unchanged throughout this attempt. Its difference from every recorded baseline remains unattributed (Z7P-F-02).

## 4. Working-tree fingerprint and evidence identity

**Code fingerprint** (SHA-256 over sorted per-file hashes of `server/`, `src/`, `tests/`, `server.ts`, `package.json`): `7a9a901fa88421692efa9c95d639d50bdd41af9170ca01036cbecb6148856334`. The scratch copy used for Workstreams A and C has the identical fingerprint.

**Runtime used for every L9 result unless stated:** Node v26.13.0, `node:sqlite` (SQLite 3.54.0). This is **outside** `engines`; Node 22 was not permitted.
