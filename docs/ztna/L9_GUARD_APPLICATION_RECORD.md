# L9 Database Safety Guard: Application to the Real Working Tree

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-26.
- **Supersedes:** in `L9_ENTERPRISE_PRODUCTION_ASSURANCE_REPORT.md` and `L9_DATABASE_SAFETY_ASSESSMENT.md`, the guard status "PATCH_ONLY", the restart notice, and the G08 / Z7P-F-01 status lines. Those files are unchanged.

## 1. Authorization (recorded verbatim with source; identity not verifiable; not in canonical form)

| Field | Answer | Source |
|:--|:--|:--|
| Authorization to apply the database safety guard to the real working tree (ZTNA files only), ZDR-10 | "Apply the guard" | In-session reply to "Authorize applying the database safety guard patch to the real working tree?" |

**Scope applied:**

- `git apply`, working tree only;
- unstaged; no commit, stash, reset or push;
- only the 10 ZTNA files in the patch.

## 2. Pre-checks (11:04:52 +05:30)

| Check | Result |
|:--|:--|
| Patch | `docs/ztna/evidence/l9/L9_guard_delta_L8_to_L9b.patch`, SHA-256 `ac8cfecd46d0ca0d90535ab318902a98b1f34e8f697231404f777e61e834820e` |
| Any guard file staged by anyone | None |
| Every existing file equal to the tested L8 base | Yes (5 existing files); the 5 new files were absent |
| `git apply --check` | Clean |
| Staged set | `6daf263e…` |
| Database | `bb650343…`; WAL `c5781bb7…` |
| **Development server** | **Not running.** No `node.exe` processes and nothing listening on port 3000. **The machine rebooted at 2026-11-26 10:59:51.** The server ended with that reboot, not through any action of this execution. The database WAL (mtime 2026-11-25 12:01:15.585) has not been checkpointed. The next process that opens the database will fold it into the main file, so a main-file hash change at that point is expected and is not attributable to this work. |

## 3. Application result

All 10 files are **byte-identical** to the tested scratch L9b (0 mismatches). The staged set is unchanged (`6daf263e…`). No `.rej` or `.orig` files were created. **Code fingerprint:** `7a9a901f…` → **`deb149b0670d5b4966f439eb6719f3edea012cbf66ad434942982218ba10ef58`**.

| File | Before | After | Git state |
|:--|:--|:--|:--|
| `server/services/ztna/ZtnaSchemaGuard.ts` | absent | `f3258b7a357c76a4` | `??` |
| `server/repositories/ZtnaRepository.ts` | `459a8b63ef5e37ed` | `d4d058b83a78707a` | ` M` |
| `server/repositories/ZtnaDecisionRepository.ts` | `0dc51cb5dfee0b9f` | `a98cbc0f8a41db61` | `??` |
| `server/services/ztna/ZtnaBackgroundJobs.ts` | `1db1761d14343408` | `1085fbbc72a7e56d` | ` M` |
| `server/services/ztna/decision/ZtnaDecisionExplanationService.ts` | `5b676885a31a9880` | `bf2c18a158341df4` | `??` |
| `server/services/ztna/decision/ZtnaDecisionReplayService.ts` | `68eba26ae555c2d2` | `cef301df83ba17d0` | `??` |
| `tests/ztna/env.ts` | `de87ffc3d9516036` | `b3ca72cbd1509f67` | ` M` |
| `tests/ztna-schema-guard.test.ts` | absent | `9763b938265736a0` | `??` |
| `tests/ztna/schemaGuardChild.ts` | absent | `b8df22ecfb1c012c` | `??` |
| `tests/ztna-decision-audit-double.test.ts` | absent | `470941efa5f3cd39` | `??` |

**Rollback:** `git apply -R` with the same patch.

## 4. Verification in and from the real working tree (LOCAL; Node v26.13.0, `node:sqlite`, SQLite 3.54.0)

| Check | Result | Evidence |
|:--|:--|:--|
| 17 suites in the real repository, each with an explicit disposable `SQLITE_DB_PATH` | **213/213 passed**: 16 suites with 198 tests, plus WS-1's 15; 0 failed, 0 skipped. Includes `ztna-schema-guard` 12/12, `ztna-decision-audit-double` 4/4, and `ztna-decision-ledger-concurrency` (400/400/0/0/0 × 2). | `evidence/l9/guard_applied/repo_suites_*.txt` |
| Default-start reproduction on a fresh copy of the **patched** tree (fingerprint `deb149b0…`, identical). Scratch `.env` = `SQLITE_DB_PATH=data/skanda.sqlite`. The base ZTNA schema and one ZTNA-enabled tenant were provisioned by an **opt-in** seed. | | `evidence/l9/guard_applied/*.json`, `run_a_guard.sh`, `run_s3_jobs_on.sh` |
| S1: default start with a 75 s wait (a 60 s job tick would fall inside it) | **No schema change** (0 objects, 0 columns) | `s1_*` |
| S2: one authenticated `GET /decisions/explorer` | **503**; **no schema change** | `s2_*` |
| S3: jobs explicitly ON (2 s ticks); schema creation not enabled | 5 job-tick refusals logged; **no schema change** | `s3_*` |
| Before the guard (L9 Workstream A, same harness) | +3 tables, +13 indexes, +8 triggers, +1 column on the job tick or route | `evidence/l9/dbsafety/s1_*`, `s2_*` |
| Authoritative database | `bb650343…` / WAL `c5781bb7…` at 11:04:52, 11:08:21 and 11:10:21: identical | — |

## 5. Status changes

| Item | Before | Now |
|:--|:--|:--|
| Z7P-F-01 (P0, start-up and lazy schema changes) | FIXED_NOT_FULLY_VERIFIED (patch only) | **FIXED_VERIFIED (LOCAL, real working tree).** Red 4/12 → green 12/12; default start, route and job tick no longer change schema. Remaining gaps: Node 22 / better-sqlite3 not run; `data/skanda.sqlite` not inspected for objects created before the guard. |
| `DATABASE_SAFETY` | P0_CONFIRMED, guard PATCH_ONLY | P0_CONFIRMED and **contained**; guard **APPLIED_TO_REAL_TREE** (authorized in session) |
| Restart notice | In force | **Lifted for the working-tree code in its default configuration**, under the conditions in §6 |
| L9-F-02 (phantom success under an audit double) | Fixed in patch | FIXED_VERIFIED (LOCAL, real working tree) |
| G08 | FAIL (start-up schema changes) | **BLOCKED_BY_HUMAN_DECISION.** Start-up changes are contained, but migration and rollback cannot be verified without a ZTNA migration path (ZDR-02). |
| `REAL_WORKING_TREE` | Unchanged by L9 | Changed by this authorized containment (§3) |

## 6. Conditions for starting the application from the working tree

1. **Do not set `SKANDA_ZTNA_SCHEMA_AUTOCREATE=1` with an allowlist that covers `data/`.** That deliberately re-enables schema creation on the development database, and is an owner decision.
2. **ZTNA background jobs stay off** unless `SKANDA_ZTNA_JOBS=on` is set. Even then, they cannot create schema.
3. **Expected behaviour on `data/skanda.sqlite`:** ZTNA features return **503** for any part of the schema that is not already present. Whether the base or Item 7 objects already exist there (possibly created before the guard, around 2026-11-25 12:01) is unknown until the owner inspects the database. Provisioning belongs to the governed migration (ZDR-02).
4. **The first open replays the pending WAL** into the main file. Hash the database before and after that start, and attribute the change accordingly.

## 7. Unchanged

`L9_RECOMMENDATION` remains **NOT_RECOMMENDED**. Open:

| Item | Status / owner |
|:--|:--|
| ASA-02 and L9-C-01 | P1, platform authentication / trust center |
| L9-B-01 | P1, experimental driver fallback |
| L9-F-01 | P1, audit-service authorization |
| ZTNA-020 | P1, WS-1 |
| Z7P-F-02 / Z7P-F-05 | P1 |
| Node 22 validation | Not run |
| Decisions | 15 others still pending (ZDR-10 now has an in-session answer) |

`PRODUCTION_READINESS: NOT_DECLARED`.

## Status lines (delta)

```
DATABASE_SAFETY: P0_CONFIRMED – contained; guard APPLIED_TO_REAL_TREE (in-session "Apply the guard"; patch ac8cfecd…; fingerprint deb149b0…); restart notice LIFTED for default configuration (conditions §6)
REAL_WORKING_TREE: 10 ZTNA files changed (hashes §3), unstaged; staged set unchanged 6daf263e…
RUNNING_SERVER: NOT RUNNING (ended by machine reboot 2026-11-26 10:59:51; not touched by this execution)
AUTHORITATIVE_DATABASE: bb650343… / WAL c5781bb7… — IDENTICAL at 11:04:52, 11:08:21, 11:10:21; uncheckpointed WAL pending
L9_RECOMMENDATION: NOT_RECOMMENDED
PRODUCTION_READINESS: NOT_DECLARED
INDEPENDENCE: AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION
```
