# SKANDA-ZTNA-P1-I7-PROD-001: Premises Register and Interim Findings (attempt 1)

This is an append-only record. Later revisions are written as `_REV2` with a supersession entry.

- **Scope of this attempt:**
  - Section 3.2 order, steps 1 to 3 only: premises, the `ensureSchema` and authoritative-database check, WS-C severity determination and WS-H assessment.
  - Everything was read-only. No source file was edited. No test, server, build or browser was run.
- **Stop reason:** the Invocation was supplied empty. Two fields have no default: the worktree branch, and the Item 7 patch with its base-commit decision. In addition, a SUSPECTED P0 (Z7P-F-01) was raised under Section 2.7.
- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 0. Invocation (recorded as received)

Every field was blank. The directive's defaults apply:

| Field | Value |
|:--|:--|
| Change boundary | Isolated worktree |
| ADR-010 | PENDING (WS-D blocked) |
| `server.ts` authorization | None (isolated patch only) |
| Migration path | None (no new schema) |
| Retention and erasure | None (design only) |
| Viewer narrowing | Not confirmed |
| Performance objectives | Proposals only |
| Providers | None |
| CI and dependency approvals | None |
| ASVS level | L2 |
| G13, G14 and G15 signatories | None |
| Browser and production-build permission | Not given |
| Commit permission | None |

No field was inferred.

## 1. Starting state (2026-11-25, approximately 12:05 to 12:23 +05:30)

| Item | Value |
|:--|:--|
| Branch / HEAD | `ai-guardian/gate-3b` / `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| Staged set (others) | `.ws2-scan.mjs`, `.ws2-scan2.mjs`, `package.json`, `server.ts`, `server/lib/persistenceKeyGuard.ts`, `server/lib/tenantGuard.ts`, `server/middleware/aiAccess.ts`, `src/context/GRCContext.tsx`, `tests/ai-guardian/persistence-tenant-isolation.test.ts` |
| Staged set hash, `git diff --cached --binary \| sha256sum` | `6daf263e169e2e33e26d782eee9fe525d7c87c0e7150bb0abbba75adb39432db`. Equals the Item 7 record (Z7-PR-12 `6daf263e169e2e33…`), so it is unchanged since Item 7. |
| Unstaged modified files | 89 (`git diff --name-status`) |
| `data/skanda.sqlite` | SHA-256 `bb650343f518d2ae8ae961a6c9553167ed53dc72eb5ca740956b0eb978359857`, 5,750,784 bytes, mtime 2026-11-24 14:35:30 |
| `data/skanda.sqlite-wal` | SHA-256 `c5781bb788d1bd0c6f38bf4dbec5dc1542b38a22afa4f323a46849c27084dcfa`, 37,112 bytes, mtime 2026-11-25 12:01:15.585 |
| `data/skanda.sqlite-shm` | SHA-256 `e51aeda0dda1f91b3e1f64a27b292626e15de3639ad7e523483398190968db57` |
| Control hashes at 12:23:19 | Main file and WAL identical to the start. Nothing in this attempt wrote to them. |

The database files were hashed as bytes only. They were never opened with SQLite and never copied.

## 2. Premises register

| ID | Premise | Status | Evidence |
|:--|:--|:--|:--|
| Z7P-PR-01 | Item 7 records exist and match | VERIFIED | SHA-256 values: `ZTNA_DECISION_PHASE_LEDGER.md` `916d31d9…09736`; `ZTNA_DECISION_TEST_REPORT.md` `27cde0c9…41bd`; `adr/ADR-010-access-decision-intelligence.md` `3f941646…17369` (equals the ledger); `evidence/item7/item7.patch` `1220323ce6ce8b3783f595c747206164788b71bb7a228cbbf075722aa914c9eb`. Z7-F-05 and ZTNA-020 (as Z7-F-07) are present in the ledger §4 and §5. |
| Z7P-PR-01a | ADR-010 number is unique | CONTRADICTED | `docs/skanda-transformation/adr/ADR-010-fail-closed-api-auth.md` (`cd4c06a7…`) also uses ADR-010 in another ADR series. Z7-PR-02 says "ADR-010 was free", which holds only within `docs/ztna/adr/`. Any approval must cite the full path. Observation Z7P-F-06. |
| Z7P-PR-02 | Item 7 files in the tree match the Item 7 record | VERIFIED | All 20 per-file SHA-256 prefixes in ledger §2 match the working tree (12 code, 6 test or UI, the rollback SQL and `progress.md`). State: 7 tracked-modified (unstaged), 13 untracked, none staged, none deleted. Item 7 results are eligible for CARRIED_FORWARD, except the security, tenant and webhook suites, which Section 0.4 requires to be re-run. |
| Z7P-PR-02a | Item 7 patch applies to a clean HEAD copy | CONTRADICTED | `patch -p1 --dry-run` on a scratch `git archive HEAD` copy fails several hunks, and `tests/ui/ztna-command-center.ui.cjs` is not in HEAD. The patch is a `diff -ruN` of 31 files over the uncommitted ZTNA port, not over HEAD. The isolated-worktree default (Section 2.2) needs a base decision: a base patch of the uncommitted ZTNA port plus `item7.patch`, or in-place work. **BLOCKED (Invocation).** |
| Z7P-PR-03 | Item 7 figures (23 cases, 17 codes, 11 routes, 15/15, benchmark table) | NOT_VERIFIED | Not re-run in this attempt. The evidence files exist and were hashed (§4). The median, p95 and CPU figures in the ledger (Z7-F-08) are single-configuration figures with no variance or confidence interval recorded, so they do not meet the WS-G method. |
| Z7P-PR-04 | `ensureSchema` cannot have targeted `data/skanda.sqlite` | **CONTRADICTED** | See Z7P-F-01. |
| Z7P-PR-05 | Ownership of the webhook code and `server.ts` | VERIFIED_BY_INSPECTION | `server.ts` is staged by the other team. `server/services/ztna/ZtnaWebhookVerificationService.ts` is untracked and was listed by Item 7 as another team's file. `ZtnaSecurityEventPipeline.ts` is modified by the other team. None of these was touched. |
| Z7P-PR-06 | ZTNA policies are signed | NOT_VERIFIED | Ledger Z7-PR-04 records content hashes for policy versions, not signatures. If confirmed, the invalid-signature cases become NOT_APPLICABLE. To be confirmed in WS-A. |
| Z7P-PR-07 | A CI pipeline exists | NOT_VERIFIED (none found) | No `.github/**/*.yml`, `.gitlab-ci.yml`, `Jenkinsfile` or `azure-pipelines.yml`. `package.json` `test:ztna` does not include the Item 7 suites (CR-Z7-02). `package.json` is staged by the other team. |
| Z7P-PR-08 | Step-up, limiter, events, logger, metrics | CARRIED_FORWARD | From ledger Z7-PR-10: `requireStepUp` exists, there is no shared rate limiter, and the outbox is the decision row. Logger and metrics facilities were not inspected in this attempt. |
| Z7P-PR-09 | Shared RBAC unknown-role fallback | NOT_VERIFIED | Not inspected in this attempt. `docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md` exists. Needed before G03. |
| Z7P-PR-10 | Earlier attempt of this directive | VERIFIED: none | `docs/ztna/P1_I7_PROD/` did not exist before this record. |

## 3. Findings

| ID | Sev. | Ladder | Description |
|:--|:-:|:--|:--|
| **Z7P-F-01** | **P0 (suspected)** | SUSPECTED | **A running development server has Item 7's lazy `ensureSchema` wired to the authoritative database.** Details below the table. |
| Z7P-F-02 | P1 | REPRODUCED by inspection | **The authoritative database no longer matches any recorded baseline, and Item 7 recorded no database hash.** Details below the table. |
| Z7P-F-03 | — | ROOT_CAUSE_CONFIRMED by inspection | **ZTNA-020 severity: an availability and interoperability defect, not a P0 exposure.** Details below the table. |
| Z7P-F-04 | P2 | SUSPECTED | **The webhook tenant comes from the key, not from the authenticated principal.** On the `keyId` branch, `tenantId = result.tenantId` replaces `getTenantId(req)` (pipeline line 141). Nothing shown checks that the key's tenant equals the caller's tenant. Exploitation needs the other tenant's secret. Owner: the webhook owning team. |
| Z7P-F-05 | P1 | REPRODUCED by inspection (WS-H) | **`ensureSchema` is not a governed migration.** It runs DDL lazily on first use. It has no schema-version table, checksum, lock or transaction around the DDL set. It can add a column with `ALTER TABLE … GENERATED … VIRTUAL` and install append-only triggers on the existing `ztna_decisions` table. It applies itself to whatever database the process opens, including production. The application cannot fail safely when the schema is absent: it creates the schema instead. Recommendation: a controlled migration job with a recorded version and checksum, and an application start that refuses on a version mismatch. The migration path is a Migration Owner decision. |
| Z7P-F-06 | Observation | — | ADR-010 number collision (Z7P-PR-01a). |

### Z7P-F-01 details

**Path, by inspection:**

- `.env` sets `SQLITE_DB_PATH`. Its value names `data/skanda.sqlite`.
- `server.ts:14` loads `dotenv/config`.
- `sqliteManager` takes `SQLITE_DB_PATH` (`server/db/sqliteManager.ts:125`).
- `server/ztnaRoutes.ts:363` calls `startZtnaBackgroundJobs()` at module load. The default interval is 60 s.
- On each tick, for each ZTNA-enabled tenant, the job calls `ztnaDecisionExplanationService.sweep()` → `pendingExplanationIds()` → `ZtnaDecisionRepository.ensureSchema()` → `applyDecisionIntelligenceSchema()` (Item 7 DDL).

The Item 7 DDL does the following:

- creates 3 tables;
- adds a unique index on `ztna_decisions(tenant_id, id)` and 6 or more other indexes;
- adds a generated column with `ALTER TABLE ztna_decisions`;
- adds append-only UPDATE and DELETE triggers on `ztna_decisions`.

**Observed:** `npm run dev` → `tsx server.ts` has been running since 2026-11-25 12:00:07 to 12:00:09 (PIDs 26164, 28816, 29188). This session did not start it. The WAL was last written at 12:01:15.585, which is about 66 s after start and consistent with the first 60-second job tick.

**Not verifiable without opening the database:**

- whether a ZTNA-enabled tenant exists, so whether the sweep ran;
- whether that WAL write contains the Item 7 DDL, rather than another writer's.

This attempt did not open the database.

**Containment recommendation (to the repository owner and the Migration Owner; not an authorization):**

1. Stop the dev server, or restart it with `SKANDA_ZTNA_JOBS=off` and `SQLITE_DB_PATH` pointed at a disposable copy.
2. Have the owner inspect `sqlite_master` of `data/skanda.sqlite` (with the WAL) for `ztna_decision_explanations`, `ztna_decision_reasons`, `ztna_decision_replays`, `trg_ztna_decisions_no_update` and `di_identity_risk_level`.
3. If any are present, decide whether to roll back with `docs/ztna/migrations/ztna_decision_intelligence_rollback.sql`. That is an owner action on the authoritative database.

### Z7P-F-02 details

The current main file is `bb650343…`, 5,750,784 bytes, mtime 2026-11-24 14:35:30. The recorded baselines are:

- `995c0230…`, 5,566,464 bytes (AI Guardian and others, many records);
- `a89de070…`, 5,566,464 bytes;
- `6e5e8a59…` (`docs/lira/LIRA_1B_0_*`, "pristine pre-016").

The file grew by 184,320 bytes. Item 7's ledger §6 says the before-hash "is recorded in the final report", but no Item 7 record contains a `skanda.sqlite` hash. Attribution of the change: **UNKNOWN**. It may come from Item 7, another programme, or normal application use.

### Z7P-F-03 details (ZTNA-020)

**Defect:** `server.ts:136` mounts the global `express.json({ limit: '50mb' })` before the routers. Nothing sets `req.rawBody`. `POST /events/webhook` (`server/ztnaRoutes.ts:289`) passes `rawBody: req.rawBody || JSON.stringify(req.body)`. Both verification branches therefore sign and verify the re-serialization, not the original bytes:

- the `keyId` branch, `ZtnaWebhookVerificationService.verifyWebhookRequest`;
- the legacy branch, `ZtnaSecurityEventPipeline.verify`, lines 98 to 117 (HMAC-SHA256, `timingSafeEqual`, ±skew window, throws on mismatch).

**Effect:**

- A sender that signs its exact bytes is rejected whenever those bytes differ from `JSON.stringify(JSON.parse(bytes))`, for example because of whitespace, `\u` escapes, number forms such as `1.0`, or duplicate keys.
- Both branches throw on a bad or missing signature before business processing.
- The verified string is the canonical form of exactly the object that is processed, so no altered content is processed unverified.
- The route also requires an authenticated `ztna.integration_admin` principal.

**Residual issues:**

| Issue | Severity |
|:--|:-:|
| A 50 MB parse happens before verification | P2 |
| The `keyId` branch's replay store is an in-memory `Map`, so it is lost on restart and not shared across instances | P2; the fix needs schema and therefore a migration path |
| Tenant binding (Z7P-F-04) | P2 |

**Status:**

- Dynamic confirmation against the running application endpoint on a disposable database: NOT_VERIFIED (not run).
- Containment: none required for an exposure. The owning team should receive the byte-exact fix (raw-body capture before parsing, scoped to the webhook route). It is to be prepared as an isolated patch in scratch.

## 4. Item 7 evidence fingerprints

| File | SHA-256 |
|:--|:--|
| `item7.patch` (31 files, `diff -ruN`) | `1220323ce6ce8b3783f595c747206164788b71bb7a228cbbf075722aa914c9eb` |
| `golden-canonical-pre-instrumentation.json` | `517f1d99db92d568ac477bbf19b9de64d32d3faed0bbaeca453a7b10901d0b9d` |
| `golden-canonical-post-instrumentation.json` | `517f1d99db92d568ac477bbf19b9de64d32d3faed0bbaeca453a7b10901d0b9d` (identical to pre) |
| `latency-baseline-pre-item7.json` | `e3fe53573d9cd91d25170013411c4399368f124402856501f77e22ec6dd0cc54` |
| `latency-full-production-config.json` | `9191be5d561a4fd48af92667f10e044e434e8bd7507b0c00b234c51cf24518b8` |
| `latency-trace-capture-only.json` | `70f90343fb6177818126a63dfcfbed9979f81436bfd458a031166f068372391e` |
| `latency-trace-plus-schema.json` | `6cd4da039e736b20418a9999d636b136f86a48ef325728e34e5ef540dbf5bcfe` |
| `route-inventory.txt` | `9f4d680bb42ba8ea187f8ab8fa48af595c65859008b1b1ce972fd351e058c6f6` |
| `volume-100k-before-Z7-F-05.json` | `99144f55722ccb0cabd0c6041dbfbce4bb6098e3a02a96ca4b72e8d03dada79d` |
| `volume-100k-final.json` | `6cfd4cc4108a0fabf6da179805c3740fa33705421b5a31cef49b8fcc561d47b0` |

## 5. Attempt ledger

| # | Action | Outcome |
|:-:|:--|:--|
| 1 | Starting state, database byte hashes, process list | Done |
| 2 | Item 7 record and evidence hashes; per-file fingerprint check (20 files) | All match |
| 3 | `patch -p1 --dry-run` of `item7.patch` on a scratch `git archive HEAD` copy | FAILED: not based on HEAD |
| 4 | `ensureSchema` and job-loop inspection; `.env` variable check (name and path target only; no secret read) | Z7P-F-01 |
| 5 | Webhook route and verification inspection | Z7P-F-03 and Z7P-F-04 |
| 6 | Control hashes at 12:23:19 | Unchanged |

No test, benchmark, server or browser run was performed.

## 6. Status lines (interim; this is not the final report)

```
ZTNA-P1-I7-PROD-RESULT: NOT_REACHED (attempt stopped at Section 3.2 step 3; Invocation incomplete; SUSPECTED P0 Z7P-F-01)
ZTNA-020_SEVERITY: AVAILABILITY_DEFECT (by inspection; dynamic confirmation NOT_VERIFIED); containment: none required for exposure
ENSURE_SCHEMA_AUTHORITATIVE_IMPACT: NOT_VERIFIABLE without opening the DB; path to it CONFIRMED by inspection and a live process is running it (Z7P-F-01)
AUTHORITATIVE_DATABASE: bb650343… before and after this attempt, identical; differs from every recorded baseline, attribution UNKNOWN (Z7P-F-02)
CONTESTED_FILES_TOUCHED: NONE
SOURCE_CHANGES: NONE (this record only)
PRODUCTION_RELEASE: NOT_AUTHORIZED
PRODUCTION_READINESS: NOT_DECLARED
INDEPENDENCE: AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION
```

## 7. Session decisions (appended; recorded verbatim with source, identity not verifiable)

| Time (+05:30) | Question | Answer | Source |
|:--|:--|:--|:--|
| 2026-11-25 ~12:25 | Should I stop the running dev server (npm run dev, PIDs 26164/28816/29188)? | "Leave it running" | In-session reply |

**Consequences recorded:**

1. **Z7P-F-01 stays SUSPECTED and uncontained.** The 60-second ZTNA job keeps its path to `data/skanda.sqlite`. Nothing found in this attempt is an executor action against that process.
2. **The hash control is weaker.** The WAL can change at any time from that process, so the authoritative-database hash can no longer show that a future executor run did not touch the database. From here on, attribution rests on proof that each executor process ran against a disposable database: the path override, `SKANDA_ZTNA_JOBS=off`, and an `ensureSchema` path probe. The before and after hashes are still recorded, and any change is attributed to the running dev server unless shown otherwise.
3. **Control hashes at 12:25:10 are unchanged:**
   - main file `bb650343…`;
   - WAL `c5781bb7…`, mtime still 12:01:15.585.
