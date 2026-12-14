# Item 7 Delta Application Record (L3 → L8)

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-25.
- **Supersedes:** the "not applied" status of delta `859df74a…` in `PRODUCTION_ASSURANCE_REPORT_REV2.md`. The earlier records are unchanged.

## 1. Authorization (recorded verbatim with source; identity not verifiable; not in canonical form)

| Field | Answer | Source |
|:--|:--|:--|
| Apply the validated L8 delta to the real working tree | "Apply it" | In-session reply to "Apply the validated L8 delta to the real working tree?" |

**Scope applied:**

- working tree only (`git apply`, unstaged);
- no `git add`, commit, stash, reset or push;
- only the 14 files in the delta, none of them staged or contested.

## 2. Pre-application checks

| Check | Result |
|:--|:--|
| Delta | `docs/ztna/evidence/production-assurance/Z7P_delta_L3_to_L8.patch`, SHA-256 `859df74ae31437b7ad2f6269390b10de95ab884406295a7355327f72eec778b4` |
| `git apply --check` | Clean |
| Any of the 14 files staged by anyone | None |
| Existing files' pre-hashes equal the recorded patch base | Yes (7 files); the 7 new files were absent |
| Other team's staged set | `6daf263e…` (9 files) |
| Running dev server | `tsx server.ts`, **not** in watch mode, so it did not reload |

## 3. Application result

All 14 files are **byte-identical** to the tested scratch L8 (0 mismatches). The staged set is unchanged (`6daf263e…`, 9 files). No `.rej` or `.orig` files were created.

| File | Before | After | Git state |
|:--|:--|:--|:--|
| `server/services/EnterpriseAuditService.ts` | `89726e19abe1d3ba` | `6b1a81ad741af533` | ` M` |
| `server/ztnaRoutes.ts` | `3dcebff301a7005c` | `226ec725b5e3f015` | ` M` |
| `server/ztnaDecisionRoutes.ts` | `aa4256751c01b2c1` | `8973fa7097e3899a` | `??` |
| `server/repositories/ZtnaDecisionRepository.ts` | `037ebff9ce515fd3` | `0dc51cb5dfee0b9f` | `??` |
| `server/services/ztna/decision/ZtnaDecisionExplanationService.ts` | `eca1a8a2b44e302a` | `5b676885a31a9880` | `??` |
| `server/services/ztna/decision/ZtnaDecisionReplayService.ts` | `1d1eeb335ef1551e` | `68eba26ae555c2d2` | `??` |
| `tests/ztna-decision-intelligence.test.ts` | `20bbafe0c8ecfc14` | `c086842a6cc2fdc0` | `??` |
| `server/services/ztna/decision/ZtnaDecisionAtomicAudit.ts` | absent | `6f63d9614a74ae21` | `??` |
| `tests/ztna-decision-adversarial.test.ts` | absent | `413f4279f85146d2` | `??` |
| `tests/ztna-decision-api-hardening.test.ts` | absent | `5cb607bc669282fa` | `??` |
| `tests/ztna-decision-integrity-extended.test.ts` | absent | `b1709a49dac29b39` | `??` |
| `tests/ztna-decision-ledger-concurrency.test.ts` | absent | `e0a3a75ca2b445af` | `??` |
| `tests/ztna-decision-viewer-privacy.test.ts` | absent | `cb46f5ebe80e3f9a` | `??` |
| `tests/ztna/ledgerConcurrencyChild.ts` | absent | `9a4822b25ebe015d` | `??` |

## 4. Verification in the real working tree (LOCAL)

**Environment:** `node:sqlite` EXPERIMENTAL; Node v26.13.0; every process with an explicit disposable `SQLITE_DB_PATH`; jobs off.

| Measure | Result |
|:--|:--|
| Suites | **15**: all pre-existing ZTNA, Item 7 and WS-1 suites plus the 5 new ones |
| Tests | **197 / 197 passed**; 0 failed, 0 skipped |
| `ztna-decision-ledger-concurrency` | 4 processes × 400 decisions × 2 repetitions: 400 rows, 400 ledger entries, 0 duplicated keys, 0 orphans, 0 rows without a ledger entry; replays 3/3 |
| Authoritative database | `data/skanda.sqlite` `bb650343…` and WAL `c5781bb7…`, identical before and after; no new database file in `data/` |

Evidence: `docs/ztna/evidence/production-assurance/regression/repo_applied_results.txt`, `repo_applied_summary.txt`, and the runner `run_repo_suites.sh`.

## 5. Status changes

| Item | Before | After |
|:--|:--|:--|
| Z7P-F-11 / 11b (ledger duplication) | FIXED_NOT_FULLY_VERIFIED (in delta, not applied) | **FIXED_VERIFIED (LOCAL, working tree, tested engine and topology).** Not verified on better-sqlite3 or Node 22 (ADR-007), in staging, or against other programmes' suites (47 modules import the audit service; the change is an optional parameter, and the existing path is unchanged). |
| Z7-F-09 (viewer e-mail exposure) | FIXED in delta only | **FIXED_VERIFIED (LOCAL, working tree)** |
| G05 | PASS (LOCAL, on delta) | **PASS (LOCAL, working tree)**, EXECUTOR_ENGINEERING |
| WS-J correlation ID and evidence audit | In delta | In working tree |

**Uncommitted:** the changes are in the working tree only and are not committed (no commit permission).

## 6. Operational notes for the owner

- **The running dev server** (PIDs 26164/28816/29188, started 12:00) still runs the **old code** in memory. The new code takes effect only on restart.
- **On restart,** its background jobs still target `data/skanda.sqlite`. Item 7's lazy schema (Z7P-F-01) would then be applied by the new code just as by the old. The containment recommendation stands: `SKANDA_ZTNA_JOBS=off`, or point `SQLITE_DB_PATH` at a copy, until the owner has checked `sqlite_master`.
- **Rollback of this application:**
  - `git apply -R` with the same delta (validated as reversible);
  - or restore the 7 pre-existing files from their pre-hashes above and delete the 7 new files.

## 7. Unchanged conclusions

The outcome is still **D – NOT ACCEPTED** and the recommendation **NOT_RECOMMENDED**. Production readiness is not declared. Still open:

- Z7P-F-01 (P0 suspected), Z7P-F-02 (P1), Z7P-F-05 (P1);
- ZTNA-020 (isolated patch v2 `50b16235…`, other team);
- ASA-02 (release criterion);
- AIG-DEC-007;
- G01, G04, G07 and G13–G15.
