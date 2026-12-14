# L9C Enterprise Security Remediation Report: ZTNA

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. **Date:** 2026-11-26.

**Executor recommendation only:** release decisions, risk acceptance and approvals belong to named humans.

## 1. Executive summary

**`RELEASE_RECOMMENDATION: REL-D NOT_RECOMMENDED`.**

- **One open P0:** the NDA seal key falls back to a **committed literal** on the `npm start` path.
- **Seven open P1s:** JWT development trust; silent driver fallback; guard opt-in on the repository data directory; unauthorized audit-service change; webhook; migration path; unattributed database state.

All four in-scope code defects (JWT, NDA, driver, guard) have **patch proposals validated on the supported runtime**:

| Measure | Result |
|:--|:--|
| L9C tests | 19 move from fail to pass |
| Baseline (213) | Per-test identical with the patches |
| Other programmes' files (22) | Unchanged |
| Repeat runs | 254/254 in three identical runs |

None is applied: no implementation authorization and no owner approval. **Node 22 is now VERIFIED_BY_EXECUTION** with an existing Node 22.23.5 runtime.

## 2. Scope and authority

The Invocation is blank: assessment only, no edits, documents as worktree patches only, no network, no database copy.

- **Worktree:** an unregistered scratch repository; no branch was named, so nothing was registered in the real `.git`.
- **Deliverable patch:** §15.
- **Real working tree:** UNCHANGED (code fingerprint `deb149b0…` before and after).

## 3. Baseline

See `L9C_BASELINE_RECORD.md`.

- L9B files: no drift.
- Regression baseline: **213/213 on Node 22 (better-sqlite3) and Node 26 (`node:sqlite`), identical identifiers.**
- Premises contradicted: the guard refusing an opt-in on the data directory (PR-03); 47 importers (54); 15 open decisions (16). The 17 webhook cases pass only with the patch (14/17 without).

## 4. JWT (ASA-02)

See `L9C_ASA02_JWT_SECURITY_REMEDIATION.md`.

- **P1, REMEDIATION_PROPOSED.** The development key is not committed and not in the bundle.
- `l9c-jwt-production`: base 12/21 → L9C-A 21/21.

## 5. NDA integrity

See `L9C_NDA_CRYPTOGRAPHIC_INTEGRITY.md`.

- **P0 (criterion), REMEDIATION_PROPOSED.** The seal is never verified. The committed key is used without configured keys, and the JWT key is reused.
- `l9c-nda-integrity`: base 4/10 → L9C-B 10/10.
- **Historical records:** no persisted seals; event count PENDING_DATA_OWNER_QUERY.

## 6. Driver

See `L9C_DATABASE_DRIVER_ASSURANCE.md`.

- **SILENT_FALLBACK_PRESENT, P1.**
- `l9c-driver-selection`: base 3/6 → L9C-C 6/6.
- Removing the fallback breaks Node 26 environments: owner decision.

## 7. Node 22

See `L9C_NODE22_COMPATIBILITY.md`.

- **VERIFIED_BY_EXECUTION.**
- **Limits:** the real `node_modules` used read-only; front-end build not run on Node 22; deployment OS not documented.

## 8. Audit service

See `L9C_AUDIT_SERVICE_AUTHORIZATION.md`.

- **BLOCKED_ON_OWNER.**
- 54 importers; only Item 7 uses the new parameter; compatibility unchanged on Node 22.

## 9. Webhook

See `L9C_ZTNA020_WEBHOOK_ASSURANCE.md`.

- **PATCH_APPLIED_IN_INTEGRATION_WORKTREE.**
- Node 22: v2 20/20 plus W21; current tree 16/20.

## 10. Decisions

See `L9C_OUTSTANDING_DECISION_REGISTER.md`.

- **16 open.** NO_NEW_AUTHORIZATION_EVIDENCE_RECEIVED.
- Five new candidates (ZDR-17 to ZDR-21).

## 11. Integrated security

See `L9C_INTEGRATED_SECURITY_ASSESSMENT.md`.

- API2 and API8 FAIL on the current tree; tenant isolation PASS.
- **Six further committed secret fallbacks outside ZTNA** flagged to their owners.

## 12. Findings new in L9C

| ID | Sev. | Description | Status |
|:--|:-:|:--|:--|
| L9C-F-01 | P1 | Guard opt-in permits schema creation on the repository data directory (premise contradicted) | REMEDIATION_PROPOSED (L9C-D) |
| L9C-F-02 | P3 | L9B test child adds 9 `tsc` errors | REMEDIATION_PROPOSED (L9C-E) |
| L9-C-01 | **P0** (raised from P1 under the L9C criterion) | Committed NDA key fallback on a production path | REMEDIATION_PROPOSED (L9C-B) |
| ZDR-21 | — | Committed fallbacks in 6 non-ZTNA modules | Routed to owners; not assessed |

## 13. Final validation (Node 22.23.5, better-sqlite3 11.10.0 / SQLite 3.49.2; disposable databases)

| Run | Tree | Tests | Pass | Fail | Notes |
|:--|:--|:-:|:-:|:-:|:--|
| Base | Current state (L9B + L9C tests) | 254 | 235 | 19 | The 19 failures are the L9C tests that document open defects (cause established per test) |
| Integration 1 | L9C patches A–D applied | 254 | 254 | 0 | — |
| Integration 2 | Same | 254 | 254 | 0 | Identical to run 1 |
| Integration 3 | Same | 254 | 254 | 0 | Identical to run 1 |

**Per test, base → integration:** 235 unchanged pass; **19 newly passing**; 0 newly failing; 0 flaky.

**Also run:**

- other programmes' 22 files, unpatched vs patched: identical, all exit 0;
- webhook end to end on Node 22 (above);
- `tsc`: 214, identical to L9 after L9C-E;
- server bundle built on Node 22;
- tree secret scan (61 pattern hits, presence only).

**Not run:**

| Item | Reason |
|:--|:--|
| Front-end build on Node 22 | Would write into the real `node_modules` |
| Dependency assessment (`npm audit`) | **Network not authorized** |
| Migration tests | No ZTNA migration path (CF-DEC-07) |
| Kill/recovery harness on Node 22 | Not re-run |

## 14. Release recommendation

Any NOT_MET condition, open P0, or P1 without a named owner's disposition gives REL-D. REL-B is unavailable because no staging environment is identified.

| # | Mandatory condition | Status |
|:-:|:--|:--|
| 1 | No open P0 | **NOT_MET** (NDA) |
| 2 | Every P1 closed or dispositioned by a named risk owner | **NOT_MET** (7 open; no risk owner named) |
| 3 | Database guard effective, including protected locations | **NOT_MET** (L9C-F-01; patch D not applied) |
| 4 | JWT production configuration fails closed | **NOT_MET** (patch A not applied) |
| 5 | No committed or fallback signing keys | **NOT_MET** (NDA, plus 6 flagged outside ZTNA) |
| 6 | Explicit driver selection | **NOT_MET** |
| 7 | Supported runtime validated and approved | Validation MET (Node 22); approval REQUIRES_HUMAN_DECISION |
| 8 | Webhook verification integrated | **NOT_MET** (BLOCKED_ON_OWNER) |
| 9 | Shared-module changes authorized | **NOT_MET** (audit service) |
| 10 | Governed migration path | REQUIRES_HUMAN_DECISION |
| 11 | Independent security review | REQUIRES_HUMAN_DECISION (none named) |
| 12 | Staging acceptance and release authority | REQUIRES_HUMAN_DECISION (none named) |

**Earlier ZTNA outcome scale:** D – NOT ACCEPTED (unchanged).

| Gate | L9C change |
|:--|:--|
| G08 | Remains BLOCKED_BY_HUMAN_DECISION |
| G11 | NOT_VERIFIABLE |
| G05 | PASS (LOCAL) |
| Others | Per `L9_ENTERPRISE_PRODUCTION_ASSURANCE_REPORT.md` §14 |

## 15. Deliverables and patches (worktree only)

**Code patch proposals** (`docs/ztna/evidence/l9c/patches/`). Each checks clean against the real working tree (check only); none is applied.

| Patch | File | Owner | SHA-256 (prefix) |
|:--|:--|:--|:--|
| L9C-A | `server/middleware/authMiddleware.ts` | Platform authentication (contested) | `cda0d8df98e4bd8c` |
| L9C-B | `server/trustCenterRoutes.ts` | Trust center | `16b51bbcc0714374` |
| L9C-C | `server/db/sqliteManager.ts` | Shared database module (contested) | `9f9c3ef93667237a` |
| L9C-D | `server/services/ztna/ZtnaSchemaGuard.ts` | ZTNA | `91ab8222c1c4eb50` |
| L9C-E | `tests/ztna/schemaGuardChild.ts` | ZTNA (L9B file) | `9b963ab041dea6b1` |

**Note:** L9C-B necessarily contains the removed line with the committed NDA literal. That value is already in HEAD and in git history (`4be8d30`), so the patch adds no new exposure.

**Documents, tests and evidence** are delivered as one worktree patch (`L9C_worktree_delivery.patch`; hash in the delivery note). It contains these 12 L9C records, 8 test files and `docs/ztna/evidence/l9c/`.

## 16. Protection controls

| Control | Value |
|:--|:--|
| Authoritative database | `bb650343…` / WAL `c5781bb7…` at 12:00:09 and 12:30:35: unchanged. `-shm` updated at 11:22:01 by the running server (attributed, not investigated). |
| Running server | PIDs 15076 and 13792 (Node 22, user-started at 11:21:56): untouched |
| Real working tree | Unchanged; staged set `6daf263e…` unchanged |
| Real `node_modules` | Not changed in L9C (no front-end build) |

## 17. Human decisions required

ZDR-01 to ZDR-21; see `L9C_OUTSTANDING_DECISION_REGISTER.md`. Priority:

1. ZDR-19 (NDA P0);
2. ZDR-17 (JWT);
3. ZDR-18 and ZDR-14 (driver and runtime);
4. ZDR-20 (guard);
5. ZDR-12 (audit service);
6. ZDR-04 (webhook);
7. ZDR-02 (migration);
8. ZDR-21 (other modules' fallbacks);
9. release authority, risk owners, staging and assessor.

## 18. Status lines

```
L9B_BASELINE: VERIFIED
DB_GUARD: EFFECTIVE_BY_TEST for default and production configurations; opt-in on the repository data directory NOT refused (L9C-F-01, P1; patch L9C-D proposed)
ASA02_JWT: P1 / REMEDIATION_PROPOSED (L9C-A; BLOCKED_ON_OWNER)
NDA_INTEGRITY: P0 / REMEDIATION_PROPOSED (L9C-B; BLOCKED_ON_OWNER); HISTORICAL_RECORDS: PENDING_DATA_OWNER_QUERY (no persisted seals by inspection)
DRIVER_SELECTION: SILENT_FALLBACK_PRESENT (L9C-C proposed; BLOCKED_ON_OWNER + HUMAN_DECISION)
SUPPORTED_RUNTIME: node22/better-sqlite3 PROPOSED
NODE22: VERIFIED_BY_EXECUTION (Node 22.23.5, existing runtime; limits recorded)
AUDIT_SERVICE_AUTHORIZATION: BLOCKED_ON_OWNER
ZTNA020: PATCH_APPLIED_IN_INTEGRATION_WORKTREE
OPEN_DECISIONS: 16 (+5 new candidates)
REGRESSION: none vs baseline (213 per-test identical with patches; 22 other-programme files identical)
OPEN_P0: 1; OPEN_P1: 7 (plus 6 outside-scope fallbacks flagged, unassessed)
RELEASE_RECOMMENDATION: REL-D NOT_RECOMMENDED (executor recommendation only)
INDEPENDENT_REVIEW: NOT_PERFORMED
PRODUCTION_READINESS: NOT_DECLARED
AUTHORITATIVE_DATABASE: UNTOUCHED (bb650343… at 12:00:09 and 12:30:35)
RUNNING_SERVER: UNTOUCHED
REAL_WORKING_TREE: UNCHANGED
```
