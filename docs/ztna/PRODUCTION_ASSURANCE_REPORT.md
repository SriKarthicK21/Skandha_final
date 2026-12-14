# ZTNA Item 7: Production Assurance Report

**Programme:** ZTNA Item 7 (Decision Intelligence). **Continues:** SKANDA-ZTNA-P1-I7-PROD-001 (records in `docs/ztna/P1_I7_PROD/`).

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. **Date:** 2026-11-25.

## 1. Executive summary

**Outcome: D – NOT ACCEPTED. Release recommendation: NOT_RECOMMENDED.** Production readiness is not declared.

**The ledger concurrency defect (Z7P-F-11, P1)** is root-caused, fixed and verified LOCAL:

- 0 duplicates across 47 multi-process and crash repetitions, against 13 to 56 per repetition before the fix;
- a red/green regression test proves it.

It is still **open in the repository**, because the fix needs a 27-line hook in the platform audit service, and that file is outside Item 7's ownership. Without it, the Item 7 code keeps its old, unsafe path.

**ZTNA-020** is fixed in a validated isolated patch (20/20 plus W21 end to end) and awaits the owning team.

**Two platform findings meet release criteria or gates:**

- ASA-02: a development JWT secret is possible in a production build.
- The shared RBAC decision AIG-DEC-007 is pending.

**Every result is LOCAL** on `node:sqlite` (EXPERIMENTAL) and Node 26, which are not the production driver (ADR-007) or the pinned runtime.

## 2. Scope, authority and Invocation

**Invocation:** every field was blank, so the defaults apply:

- patch only;
- no Migration Owner allocation;
- no ledger-owner designation;
- no webhook agreement and no legacy mode;
- no production engine decision;
- no targets;
- no dependency approvals;
- no retention decision;
- AIG-DEC-007 not supplied (repository records show `PENDING_HUMAN_DECISION`);
- no G13/G14/G15 signatories;
- no commit.

**Nothing was applied to the repository working tree**, which is HEAD `eaa2b34d3d93b146103a89ae620033d7f239e9f8`. Repository source hashes are unchanged:

| File | SHA-256 (prefix) |
|:--|:--|
| `server/ztnaDecisionRoutes.ts` | `aa4256751c01b2c1` |
| `server/ztnaRoutes.ts` | `3dcebff301a7005c` |
| `server/services/EnterpriseAuditService.ts` | `89726e19abe1d3ba` |
| `server/repositories/ZtnaDecisionRepository.ts` | `037ebff9ce515fd3` |

## 3. Premises register (ZPA-PR)

| ID | Premise | Status | Evidence |
|:--|:--|:--|:--|
| ZPA-PR-01 | "L6 validation state" | **Defined only as a scratch layer label** (scratch commit `7918d0f`, tree `091145a6…`; `P1_I7_PROD/Z7P_02` §1). It is **not** a readiness state and is not used as one. Gate status is in §15. | Z7P_02 |
| ZPA-PR-02 | Change boundary and earlier changes | VERIFIED | Scratch repo: L0 HEAD → L1 ZTNA port (`d8a53b30…`) → L2 Item 7 (`1220323c…`, 31 files byte-identical) → L3 dependency closure (manifest `13dc3242…`) → L4–L6 (delta `47e26a77…`, applies and reproduces tree `091145a6…`) → **L7** (`6059b06`, tree `4dda20de…`) |
| ZPA-PR-03 | Benchmark process and outputs | VERIFIED | Process exited; all 20/20 runs recovered (`raw.jsonl` `83d80880…`); configuration in `performance-benchmark-report.md` §2 |
| ZPA-PR-04 | Ledger defect reproduction | VERIFIED (re-reproduced) | 400/400/435/35 from Z7P_02, reproduced in kind (§5); non-disposable databases NOT_VERIFIABLE (never opened) |
| ZPA-PR-05 | Ledger design | VERIFIED_BY_INSPECTION | `platform_audit_ledger` in the same SQLite file; hash-chained, head read inside its own `BEGIN IMMEDIATE` on the shared connection; append-only triggers; no logical-key uniqueness; owner outside Item 7 (ADR-008; Invocation blank) |
| ZPA-PR-06 | Webhook | VERIFIED | Legacy `verify()` signs `input.body`, the re-serialised JSON; the keyed branch reads `rawBody`. Owners: WS-1 and the `server.ts` owner. Other team's files unchanged since the patch base. |
| ZPA-PR-07 | Database engine | VERIFIED (CONTRADICTS the assumption) | `node:sqlite` EXPERIMENTAL on Node v26.13.0; better-sqlite3 fails (ABI). ADR-001 is AI Guardian's (Proposed; PostgreSQL for AI Guardian); there is no ZTNA production-engine decision. |
| ZPA-PR-08 | Migration path | VERIFIED: none | The runtime `ensureSchema` mechanism is still active (Z7P-F-05) |
| ZPA-PR-09 | Policy modes, CAE, identity providers | VERIFIED | SIMULATE, MONITOR and ENFORCE plus rollback exist; CAE pipeline exists (30 tests); identity provider, device and ZTNA providers absent |
| ZPA-PR-10 | Shared RBAC / AIG-DEC-007 | VERIFIED | `PENDING_HUMAN_DECISION` (AI Guardian records) |

## 4. Baseline and protection

| Control | Value |
|:--|:--|
| Authoritative database | `data/skanda.sqlite` `bb650343…`; WAL `c5781bb7…` (mtime 12:01:15). **Identical** at every check through 14:24:48. Never opened or copied. |
| Other team's staged set | `6daf263e…`, identical |
| Contested files touched | NONE |
| Secrets | Per-run, environment-only; the evidence scan found none |

**Deviation:** a `git stash` was run in the **scratch** repository (`wt_fix`) inside a test script, to swap the platform file for the delta-only run. It was restored from backup (`6b1a81ad…`). The stash entry remains in scratch. No stash, reset or commit touched the real repository.

## 5. Ledger concurrency (Phase 2)

See `ledger-concurrency-remediation.md`.

| Stage | Result |
|:--|:--|
| Red | Duplicate keys in every multi-process repetition (2 or 4 processes, replay, kill) |
| Green | 0 duplicated keys, 0 orphan entries, 0 rows without a ledger entry, chain valid, 0 cross-tenant: 2 / 4 / 8 processes; replay with 4 / 8 processes; 14 kill-and-recover repetitions (10 killed mid-run) |
| Regression test (red → green) | 2/5 → 5/5 |

**Status:** FIXED_NOT_FULLY_VERIFIED / BLOCKED_BY_EXTERNAL_OWNERSHIP (platform patch `8b4f1db7…`).

## 6. Performance (Phase 1)

See `performance-benchmark-report.md`. Item 7's overhead after the fix (paired, ledger ON):

| Metric | Overhead | 95% CI |
|:--|:-:|:-:|
| p50 | +34.3% | [18.3, 40.3] |
| p95 | +19.5% | [14.1, 23.3] |
| CPU per evaluation | +41.0% | [30.8, 54.6] |

- The fix's own effect and the ledger's own cost are **not established**.
- The host was not idle (the user's dev server was running), and the engine is not the production driver.

## 7. Webhook (Phase 3)

See `webhook-security-assurance.md`. Isolated patch v2 `50b16235…`: 20/20 plus W21; unpatched: 16/20.

- **Properties not met:** 5 (configurable window).
- **Properties partial:** 6 (keyed replay store), 11 (rotation end to end).

**Status:** BLOCKED_BY_EXTERNAL_OWNERSHIP; no legacy mode.

## 8. Adversarial assessment (Phase 4)

See `advanced-security-assessment.md`. New findings:

- ASA-02 (P2): dev trust in a production build. **Release criterion.**
- ASA-01 (P3): token without `exp` accepted.
- ASA-03 (P3): no optimistic concurrency on policy edits.

OWASP API Security Top 10 (2023):

| Status | Risks |
|:--|:--|
| PASS (LOCAL) | API1, API3, API5, API6, API7, API9 |
| Partial | API2, API4 |
| FAIL | API8 |
| N/A | API10 |

## 9. Observability (Phase 5)

See `observability-and-monitoring.md`.

- **Validated:** correlation IDs, the evidence-access audit, chain verification and the logging canaries.
- **Design only (no mechanism, no approval):** structured logging, metrics, health and readiness endpoints, and 10 alert rules.

## 10. Production readiness evaluation (Phase 6)

| Item | Result | Environment |
|:--|:--|:--|
| Restart recovery / worker crash | PASS: 14 kill-and-recover repetitions, invariants hold | LOCAL, disposable |
| Retries | Transient lock errors stay PENDING and retry (fixed). Permanent FAILED rows are never retried (by design; dead letter); a lease and backoff are proposed. | LOCAL |
| Locking / contention | 8 processes: invariants hold. One startup crash: Z7P-F-17 (`journal_mode` before `busy_timeout`). | LOCAL |
| Failure isolation | Explainer failure never changes a decision (integrity and intelligence suites) | LOCAL |
| Concurrent evaluation | 40 parallel evaluations: distinct decisions, one explanation and one ledger entry each | LOCAL |
| Graceful shutdown | NOT_VERIFIED (not exercised) | — |
| Query and ledger performance | §6; Z7-F-05 residual (aggregates in the API process) open | LOCAL |
| Scalability | Single-host SQLite with serialised writers; no infrastructure recommended without workload evidence | — |
| Encryption in transit and at rest; backup and DR | NOT_VERIFIABLE: no staging or production environment exists | — |
| Data protection | Tenant scoping, viewer minimisation (WS-E) and the access audit are tested. Retention is an owner decision. | LOCAL |

## 11. Final regression (Phase 7)

**Tree:** scratch L7 + platform hook. **Environment:** LOCAL, disposable databases.

| Run | Suites | Tests | Passed | Failed | Skipped |
|:-:|:-:|:-:|:-:|:-:|:-:|
| 1 | 15 | 197 | 197 | 0 | 0 |
| 2 | 15 | 197 | 197 | 0 | 0 |
| 3 | 15 | 197 | 197 | 0 | 0 |
| Delta only (no platform hook) | 15 | 197 | 195 | **2** | 0 |

- No flakiness was observed across 3 runs.
- The two delta-only failures are the expected red state of `ztna-decision-ledger-concurrency` (explanations, 4 processes), which shows that Z7P-F-11 stays open without the platform hook.
- **Suites:**
  - pre-existing: WS-1 webhook 15, route security 16, schema 9, intelligence 25, equivalence 24, policy engine 18, lifecycle 10, CAE 30, storage policy 5, audit ledger 5;
  - new: viewer privacy 8, API hardening 7, integrity extended 10, ledger concurrency 5, adversarial 10.
- **Not run:**
  - UI and browser (not authorized);
  - TypeScript, lint and build;
  - database migration tests (no migration path);
  - the brief's twelve-suite list beyond those available.

## 12. Source changes

**Delta L3 → L7** (not applied; validated on a clean L3 copy; `git apply --check` clean on the working tree): `evidence/production-assurance/Z7P_delta_L3_to_L7.patch`, SHA-256 `5abfc40b5650b4db57ea444d22fc88d3462f0934e71305d887342331fc18647e`. It supersedes `47e26a77…`.

| File | Pre (working tree) | Post (L7) |
|:--|:--|:--|
| `server/ztnaDecisionRoutes.ts` | `aa4256751c01b2c1` | `8973fa7097e3899a` |
| `server/ztnaRoutes.ts` | `3dcebff301a7005c` | `226ec725b5e3f015` |
| `server/repositories/ZtnaDecisionRepository.ts` | `037ebff9ce515fd3` | `0dc51cb5dfee0b9f` |
| `server/services/ztna/decision/ZtnaDecisionExplanationService.ts` | `eca1a8a2b44e302a` | `5b676885a31a9880` |
| `server/services/ztna/decision/ZtnaDecisionReplayService.ts` | `1d1eeb335ef1551e` | `68eba26ae555c2d2` |
| `tests/ztna-decision-intelligence.test.ts` | `20bbafe0c8ecfc14` | `c086842a6cc2fdc0` |
| `server/services/ztna/decision/ZtnaDecisionAtomicAudit.ts` | new | `6f63d9614a74ae21` |
| `tests/ztna-decision-ledger-concurrency.test.ts` | new | `e0a3a75ca2b445af` |
| `tests/ztna/ledgerConcurrencyChild.ts` | new | `9a4822b25ebe015d` |
| `tests/ztna-decision-adversarial.test.ts` | new | `413f4279f85146d2` |
| `tests/ztna-decision-viewer-privacy.test.ts` | new | `cb46f5ebe80e3f9a` |
| `tests/ztna-decision-api-hardening.test.ts` | new | `5cb607bc669282fa` |
| `tests/ztna-decision-integrity-extended.test.ts` | new | `b1709a49dac29b39` |

**Isolated (other owners; not applied):**

| Patch | SHA-256 | File | Pre → post |
|:--|:--|:--|:--|
| Platform audit hook | `8b4f1db7…` | `server/services/EnterpriseAuditService.ts` | `89726e19abe1d3ba` → `6b1a81ad741af533` |
| ZTNA-020 v2 | `50b16235…` | `server.ts`, `server/ztnaRoutes.ts` | — |

## 13. Findings register (this directive and still-open earlier items)

| ID | Sev. | Status | Owner |
|:--|:-:|:--|:--|
| Z7P-F-11 / 11b ledger duplication (explain / replay) | P1 | FIXED_NOT_FULLY_VERIFIED / BLOCKED_BY_EXTERNAL_OWNERSHIP | Audit-service owner (apply hook) |
| Z7P-F-01 Item 7 schema reachable on the authoritative DB by a running dev server | P0 (suspected; mechanism reproduced) | REPRODUCED_UNRESOLVED (owner check outstanding) | Repository owner / Migration Owner |
| Z7P-F-02 authoritative DB differs from every recorded baseline | P1 | REPRODUCED_UNRESOLVED | Repository owner |
| Z7P-F-05 `ensureSchema` not a governed migration | P1 | REPRODUCED_UNRESOLVED | Migration Owner |
| ZTNA-020 webhook re-serialisation | Availability | BLOCKED_BY_EXTERNAL_OWNERSHIP (fix validated) | WS-1 / `server.ts` owner |
| ASA-02 dev trust in a production build | P2 | REPRODUCED | Platform |
| Z7P-F-16 silent non-durable audit fallback | P2 | REPRODUCED by inspection | Audit-service owner |
| Z7P-F-07, Z7P-F-04, Z7P-F-09, Z7P-F-10 | P2 | Open (see P1_I7_PROD) | WS-1 / Migration Owner / DPO |
| ASA-01, ASA-03, Z7P-F-12, Z7P-F-13, Z7P-F-17, webhook window | P3 | Open | Various |
| Z7-F-09 viewer exposure | P2 | FIXED_VERIFIED (LOCAL, in delta; not applied) | Item 7 |

## 14. Release criteria check

| Criterion | Hit? |
|:--|:--|
| Unresolved concurrency defect | **YES** (Z7P-F-11 open in the repository) |
| Incomplete webhook verification | **YES** (ZTNA-020 not integrated) |
| Cross-tenant access | No (LOCAL evidence) |
| Decision data exposure | **YES in the repository** (Z7-F-09 fixed only in the unapplied delta) |
| Authorization failing open | No for ZTNA routes; shared RBAC pending (AIG-DEC-007) |
| Critical test failures | No (3/3 runs green on the remediated tree) |
| Development trust configuration in a production build | **YES** (ASA-02) |
| Unsafe migrations | **YES** (runtime `ensureSchema`, Z7P-F-05; Z7P-F-01) |
| Critical observability gaps | **YES** (no metrics or health facility; alerting is design only) |

## 15. Gates (delta from Z7P_02 §11)

| Gate | Status | Evidence class | Change |
|:--|:--|:--|:--|
| G01 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION | — |
| G02 | BLOCKED_BY_HUMAN_DECISION | EXECUTOR_ENGINEERING after owner | v2 patch 20/20 + W21 |
| G03 | NOT_VERIFIABLE | EXECUTOR_ENGINEERING | Adversarial suite added; AIG-DEC-007 pending |
| G04 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION | — |
| G05 | PASS (LOCAL, on delta; not applied) | EXECUTOR_ENGINEERING | Unchanged |
| G06 | BLOCKED_BY_HUMAN_DECISION | EXECUTOR_ENGINEERING after migration path | — |
| G07 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION | Re-measured (§6) |
| G08 | BLOCKED_BY_HUMAN_DECISION | EXECUTOR_ENGINEERING + ENVIRONMENT | — |
| G09 | BLOCKED_BY_HUMAN_DECISION | ENVIRONMENT / HUMAN_DECISION | — |
| G10 | BLOCKED_BY_ENVIRONMENT | ENVIRONMENT | Local command set extended (15 suites) |
| G11 | NOT_VERIFIABLE | EXECUTOR_ENGINEERING | Browser not authorized |
| G12 | BLOCKED_BY_ENVIRONMENT | ENVIRONMENT | Alert design delivered |
| G13 | BLOCKED_BY_HUMAN_DECISION | THIRD_PARTY_ASSURANCE | — |
| G14 | BLOCKED_BY_ENVIRONMENT | ENVIRONMENT + HUMAN_DECISION | — |
| G15 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION | — |

## 16. External dependencies and owners

| Dependency | Owner | Needed for |
|:--|:--|:--|
| Apply the audit-service hook patch, or designate the ledger owner | Platform / audit-service owner | Z7P-F-11 closure |
| Migration path and numbers | Migration Owner | Ledger idempotency key, lease table, webhook nonce store, replacing `ensureSchema` |
| Webhook agreement plus `server.ts` authorization | WS-1 / `server.ts` owner | ZTNA-020, G02 |
| AIG-DEC-007 | Platform Engineering Owner | G03 |
| ADR-010 | Programme | G01 |
| Production engine and runtime (better-sqlite3 / Node 22 or another engine) | Platform | Validity of all concurrency and performance evidence |
| Identity provider integration | Programme | ZTNA-011, MFA, revocation |
| Staging environment | — | G12, G14, encryption, backup |
| Retention decision | DPO / owner | Telemetry, WS-E |

## 17. Production prerequisites

1. Apply the audit-service hook (or an equivalent owner-built mechanism), apply the Item 7 delta, and re-run `ztna-decision-ledger-concurrency` on the production driver and runtime.
2. Integrate the ZTNA-020 fix through the owning team.
3. Resolve ASA-02 (enforce production mode wherever `dist/` is served).
4. Replace runtime `ensureSchema` with a governed migration, and resolve Z7P-F-01 and Z7P-F-02 on the authoritative database.
5. Record decisions on G01, G04, G07 and AIG-DEC-007.
6. Provide a staging environment for G12 and G14.
7. Obtain an independent review (G13).
8. Re-run the performance benchmark on an idle host with the production driver.

## 18. Evidence index

| Area | Location |
|:--|:--|
| This programme's evidence (manifest of 45 files: `MANIFEST.sha256`) | `docs/ztna/evidence/production-assurance/` |
| Race harness and results | `race2/` |
| Benchmark set 1 and set 2 (raw per-decision samples, runs, stats, scripts) | `bench/` |
| Webhook end-to-end clients and results, patch v2 | `webhook/` |
| Regression result lines (3 full runs, delta-only, adversarial, red/green ledger test) | `regression/` |
| Delta and platform patch | `Z7P_delta_L3_to_L7.patch`, `PLATFORM_EnterpriseAuditService_inTransaction_hook.patch` |
| Earlier records | `docs/ztna/P1_I7_PROD/` (Z7P_00, Z7P_01, Z7P_02 and evidence) |

## Status lines

```
ZTNA-PA-RESULT: D
LEDGER_CONCURRENCY: Z7P-F-11 FIXED_NOT_FULLY_VERIFIED / BLOCKED_BY_EXTERNAL_OWNERSHIP; invariants 0 dup keys / 0 orphan / 0 rows-without-ledger / chain valid / 0 cross-tenant across 2,4,8 processes, replay 4,8, 14 kill-recover reps; scope: SQLite node:sqlite (EXPERIMENTAL) Node v26.13.0, single host, multi-process; effectively once per logical key, not distributed exactly-once
BENCHMARK: set 1 complete (20/20 recovered) – p50 +30.2% [23.4, 48.3], p95 +14.6% [4.5, 28.1] (pre-fix, ratio of medians); set 2 re-run after fix (40/40) – p50 +34.3% [18.3, 40.3], p95 +19.5% [14.1, 23.3], CPU +41.0% [30.8, 54.6] (paired); fix effect and ledger cost not established; host not idle
WEBHOOK: BLOCKED_BY_EXTERNAL_OWNERSHIP (isolated patch v2 50b16235… 20/20 + W21); legacy mode: none
ADVERSARIAL_FINDINGS: P2 1 (ASA-02 REPRODUCED), P3 2 (ASA-01, ASA-03 REPRODUCED); plus Z7P-F-16 P2, Z7P-F-17 P3 from Phase 2
GATES: G01 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G02 BLOCKED_BY_HUMAN_DECISION(EXECUTOR_ENGINEERING); G03 NOT_VERIFIABLE(EXECUTOR_ENGINEERING); G04 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G05 PASS-LOCAL-ON-DELTA(EXECUTOR_ENGINEERING); G06 BLOCKED_BY_HUMAN_DECISION(EXECUTOR_ENGINEERING); G07 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G08 BLOCKED_BY_HUMAN_DECISION(EXECUTOR_ENGINEERING+ENVIRONMENT); G09 BLOCKED_BY_HUMAN_DECISION(ENVIRONMENT/HUMAN_DECISION); G10 BLOCKED_BY_ENVIRONMENT(ENVIRONMENT); G11 NOT_VERIFIABLE(EXECUTOR_ENGINEERING); G12 BLOCKED_BY_ENVIRONMENT(ENVIRONMENT); G13 BLOCKED_BY_HUMAN_DECISION(THIRD_PARTY_ASSURANCE); G14 BLOCKED_BY_ENVIRONMENT(ENVIRONMENT+HUMAN_DECISION); G15 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION)
EXTERNAL_DEPENDENCIES: migration path NONE; ledger/audit-service owner UNDESIGNATED; webhook owning team agreement NONE; AIG-DEC-007 PENDING_HUMAN_DECISION; identity provider ABSENT; staging/production environments ABSENT; production engine/runtime UNDECIDED (tested node:sqlite + Node 26)
RELEASE_RECOMMENDATION: NOT_RECOMMENDED
PRODUCTION_READINESS: NOT_DECLARED
AUTHORITATIVE_DATABASE: bb650343… / WAL c5781bb7… before and after, IDENTICAL (attribution of the earlier baseline difference still UNKNOWN, Z7P-F-02)
SOURCE_CHANGES: delta L3→L7 5abfc40b… (13 files, listed §12; not applied); isolated: platform hook 8b4f1db7…, ZTNA-020 v2 50b16235… (not applied)
CONTESTED_FILES_TOUCHED: NONE
INDEPENDENCE: AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION
```
