# SKANDA-ZTNA-P1-I7-PROD-001: "Proceed Now" Hardening, Isolated Patches and Benchmarks (attempt 1, part 3)

This is an append-only record. It follows `Z7P_00_…` and `Z7P_01_…`, which it does not supersede.

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Environment qualifier:** every result is LOCAL, run on scratch copies with disposable databases and synthetic data.
- **Repository state:** nothing was applied to the repository working tree. The deliverable is a delta patch (§6).

## 0. Invocation (appended, recorded verbatim with source; identity not verifiable)

| Field | Answer | Source |
|:--|:--|:--|
| Start the "proceed now" hardening, including the WS-E viewer narrowing interpretation | "Yes, as stated" | In-session reply, 2026-11-25 ~12:45 +05:30 |

All other fields are unchanged from Z7P_00 §0 and Z7P_01 §0. In particular:

- ADR-010: PENDING.
- `server.ts` authorization and the owning team's agreement: none.
- Migration path: none.
- Performance objectives: none.
- Browser: not authorized.
- Commit: none.

## 1. Scratch layers (continuing Z7P_01 §1)

| Layer | Commit | Content | Tests |
|:--|:--|:--|:--|
| L4 | `76af373` | **WS-E viewer narrowing.** `toViewerDecisionSummary` allowlist in `server/ztnaDecisionRoutes.ts`, mapped in at `GET /decisions` in `server/ztnaRoutes.ts` | `tests/ztna-decision-viewer-privacy.test.ts` (new, 8 tests) |
| L5 | `ca99429` | **WS-J.** `X-Correlation-Id` on the 11 item-7 routes; evidence reads recorded in the durable audit ledger (`ZTNA_DECISION_EVIDENCE_READ`, identifiers only) and rate limited (60 per minute) | `tests/ztna-decision-api-hardening.test.ts` (new, 7 tests) |
| L6 | `7918d0f` | **WS-A/B.** Integrity extension tests only; no source change | `tests/ztna-decision-integrity-extended.test.ts` (new, 10 tests) |

**Unchanged:** the PDP (`ZtnaPolicyEngine.ts`), the repositories, the explanation, replay and analytics services, the schema, the UI and every contested file. The delta touches no live-evaluation code path, so decision equivalence holds by construction (§4.4).

## 2. WS-E: viewer narrowing (G05)

**Defect:** Z7-F-09 / CR-Z7-05, REPRODUCED (red). With `ztna.viewer` only, `GET /decisions` returned complete decision records, including:

- `evaluatedContext.identity.email`;
- the source IP;
- the input snapshot and trace;
- `subjectUserId`, which is free text and therefore e-mail shaped when the directory uses e-mail identifiers.

Red run (`wse_red2`): 6 of 8 tests passed. The 2 failures were `GET /decisions` and `GET /decisions?limit=500`, both containing an e-mail marker.

**Fix (own file plus one declared integration point):** `GET /decisions` now returns an explicit allowlist:

- `decisionId`, `decision`, `evaluatedAt`, `evaluationLatencyMs`, `applicationId`, `isSimulation`;
- `reasons`, with e-mail addresses redacted;
- `subjectUserId`, replaced by `subj_<sha256(tenant‖id)[0:16]>` when e-mail shaped.

These are exactly the fields the Command Center table renders, so no UI change was needed (verified by inspection of `ZtnaCommandCenter.tsx`; browser not authorized). Full detail stays on the `ztna.analyst` routes, unchanged. This is narrowing only, and it is not role-based field visibility.

**Limitation:** the subject reference is an **unkeyed** hash, so a known e-mail can be confirmed by recomputation. It is a display reference, not an anonymisation control. A keyed pseudonym needs the key-management decision of WS-E (G04). This is recorded as Z7P-F-13 (P3).

**Green:** 8/8. The test checks, with a synthetic e-mail-shaped subject and a canary IP:

- every viewer-reachable endpoint and 13 query variants (limit, sort, filter, unknown keys, malformed window, e-mail in key or value);
- all 9 analyst/admin routes refuse a viewer with 403, and the refusal leaks nothing;
- 6 unknown, malformed or empty-permission principals fail closed on all 12 decision routes;
- analyst access is unchanged.

**Guard test detects a seeded defect:** an unknown role temporarily defaulted to `ztna.viewer` in scratch `authMiddleware.ts` gave 7/8 (fail-closed test FAILED). The file was reverted with no diff (`seeded_unknown_role`).

**Accessibility of other viewer routes:** `/decisions/meta` (static) and `/decisions/analytics` (aggregates only: outcome, reason, policy, application, trend, risk level; no per-subject dimension) leaked nothing in any variant.

**G05 status:** PASS (EXECUTOR_ENGINEERING, LOCAL), on the delta. It takes effect in the repository only when the delta is applied.

## 3. WS-J: API hardening

- **Route count:** 11 item-7 routes VERIFIED (`meta`, `explorer`, `analytics`, `compare`, `:id`, `explanation`, `timeline`, `policy-trace`, `evidence`, `replays`, `replay`), plus the pre-existing `GET /decisions`.
- **Cross-tenant indistinguishability:** on all 7 `:id` routes, another tenant's decision returns a status (404), body and stable headers byte-identical to a missing decision. Date, connection and correlation headers are excluded as volatile. This already held on L4 (red run passed this test).
- **Timing:** measured, not asserted. Over 200 interleaved pairs after 20 warm-up pairs, on L5:

  | Request | p50 | p95 |
  |:--|:-:|:-:|
  | Other tenant's decision | 0.737 ms | 1.334 ms |
  | Missing decision | 0.727 ms | 1.350 ms |

  Δp50 is +0.009 ms, inside run-to-run variation (other runs gave +0.002 and −0.017 ms). It is not claimed to be zero.
- **Correlation ID:** red 0/1, green 1/1. It is present on all 11 routes, including route refusals. A valid inbound ID is echoed; an invalid one (markup) is replaced. A 401 from the router-level `authenticateTenant` is answered before the item-7 middleware runs, so it carries no ID (documented limitation).
- **Evidence access audit:** red, green. Exactly one ledger record per successful evidence read, containing the decision ID and correlation ID and no evidence content (digests, summaries and sources checked). Refused (403), missing (404) and cross-tenant (404) reads record nothing. A rate limit of 60 per minute was added (red, green).
- **Not changed:**
  - versioning (routes are under `/api/v1/ztna`);
  - output schema validation beyond the existing allowlist;
  - idempotency (replay already requires an `Idempotency-Key`; `compare` is read-only).

  These were found adequate or out of the delta's scope by inspection.

## 4. WS-A and WS-B: decision integrity, reasons and explanations

### 4.1 Decision record field audit (VERIFIED_BY_INSPECTION, `src/types/ztnaTypes.ts` lines 442–498)

| Required field | Present as | Status |
|:--|:--|:--|
| Identifier, tenant, evaluation time, outcome | `decisionId`, `tenantId`, `evaluatedAt`, `decision` | Present |
| Complete reason-code set | `reasonDetails[]` (code, outcome, params, text), schema v2 | Present |
| Inputs | `inputSnapshot` (minimised) plus `inputDigest` (SHA-256) | Present |
| Exact policy identifiers and versions | `policySet[]` (id, version, content hash), `policyId`, `policyVersion` | Present |
| Evaluation order | `combiningAlgorithm` plus ordered `trace[]` | Present |
| Engine and schema version | `engineVersion`, `recordSchemaVersion` | Present |
| Correlation ID | `correlationId` | Present |
| Integrity metadata | `inputDigest`. The record digest is bound into the ledger by the explanation entry. There is no per-record signature. | Partial; the tamper evidence is the ledger chain |
| **Configuration version** | Absent. Feature flags and step-up mode that influence evaluation are not versioned on the record. | **Z7P-F-09 (P2).** Needs a migration to add. |
| **Opaque subject reference** | `subjectUserId` is free text (it may be an e-mail) | **Z7P-F-10 (P2).** Part of the WS-E separated identity-store design; needs a migration. |

### 4.2 Extended corpus (`tests/ztna-decision-integrity-extended.test.ts`, 10/10, VERIFIED_BY_EXECUTION LOCAL)

The 23-case golden corpus is unchanged. Added cases:

| Case | Result |
|:--|:--|
| **Replay after supersession** | v1 ALLOW enforced, decision recorded; v2 (DENY all) authored by a third admin and enforced by a second (separation of duties). The live decision is now DENY, but replay of the old decision = **MATCH, replayed ALLOW**. The newer version is not substituted (P0 check). |
| Corrupted record (malformed JSON) | **Refused at INSERT** by the item-7 schema: SQLite reports "malformed JSON", because the generated column `di_identity_risk_level` uses `json_extract` and is indexed. Observation Z7P-F-14: a protection, but also a new failure mode. Any pre-existing malformed row would make index creation, and therefore `ensureSchema`, fail. |
| Corrupted record (valid JSON, wrong structure) | NOT_REPLAYABLE with a reason; explanation not BUILT; list still served |
| Missing inputs | NOT_REPLAYABLE `NO_RECORDED_INPUTS` |
| Tampered inputs | NOT_REPLAYABLE `INPUT_DIGEST_MISMATCH`; never replayed on altered inputs |
| Unregistered reason code | BUILT, with limitation `UNREGISTERED_REASON_CODE`. The code is shown verbatim with null category and remediation (nothing borrowed) and the recorded outcome kept. |
| Incomplete reason codes (count mismatch) | BUILT. All recorded reasons shown as recorded text with `code: null`; none dropped, none fabricated. **Z7P-F-12 (P3):** no limitation tells the reader that structured codes were missing. A fix needs an explanation-template version bump, and therefore a rebuild of every explanation. Proposed, not applied. |
| Concurrent evaluation (40 in parallel, one process) | 40 distinct decisions; one explanation and one ledger entry each |
| Cross-tenant replay | NOT_FOUND |
| Invalid policy signatures | **NOT_APPLICABLE.** ZTNA policies carry content hashes, not signatures (Z7P-PR-06 now VERIFIED by inspection of `ZtnaPolicyService.ts`). No signature system was built. |
| Erasure-induced NOT_REPLAYABLE | NOT_APPLICABLE until an erasure mechanism exists (WS-E, blocked) |

**Test-semantics note:** my first declaration ("an unknown or incomplete code is never BUILT") was stricter than the directive's semantics (no contradiction, no dropped reason, no fabricated code). It was re-declared before acceptance, and the first run is kept in the attempt ledger (`wsa_1`, 5/9).

### 4.3 Z7P-F-11 (P1, REPRODUCED, BLOCKED): duplicate explanation ledger entries across instances

**Run** (`runs/race_*`; disposable database; 400 decisions seeded with explanations pending):

- two processes swept the same database at the same instant;
- result: 400 explanation rows (the idempotent insert held), but **435 `ZTNA_DECISION_EXPLAINED` ledger entries: 35 decisions have duplicates**.

**Cause:** `buildAndStore` writes the ledger entry before the `BEGIN IMMEDIATE` existence check in `insertExplanation`. The loser of the race has already appended to the append-only ledger.

**Why it can't be fixed inside the boundary:**

- `DurableAuditLedger.append` opens its own `BEGIN IMMEDIATE`, so it cannot be nested. That file is platform-owned and outside the boundary.
- A lease or claim (`PROCESSING` state with owner and expiry) needs schema, and therefore the migration path.

**Status:** BLOCKED (migration path, or the platform ledger owner).

**Containment recommendation (to the owner; not an authorization):** run the ZTNA background jobs in exactly one process per database (`SKANDA_ZTNA_JOBS=off` everywhere else). The currently running dev server is one sweeper on `data/skanda.sqlite`; any second process started against that file with jobs on would reproduce this.

**Release impact:** P1 → blocking.

### 4.4 Equivalence

- **Golden corpus:** re-run on L6. 24/24 in the §7 regression; the canonical pre- and post-instrumentation dumps from Item 7 are identical (`517f1d99…`).
- **Delta:** changes no evaluation code (diff stat in §6), so decisions before and after this directive's delta are identical by construction.
- **Systematic generated corpus over combining rules, conditions and outcomes:** NOT_VERIFIED. Not built in this attempt; the existing seeded 150-decision corpus checks explanation consistency, not before/after equivalence. It is still owed before outcome B can be claimed.

## 5. WS-C: ZTNA-020 isolated patch (not applied to the repository)

**File:** `evidence/ZTNA-020_isolated_fix.patch`, SHA-256 `7070781b38a122d8cfa8fc610f4077b13a754b0612bd14727a76869b8e4f04c6`. It is written against the **working-tree** (other team's staged) `server.ts` and `server/ztnaRoutes.ts`, and also applies to HEAD's `server.ts` (offset −11).

1. **`server.ts`:** on the two webhook paths only, before the global `express.json`:
   - `express.raw` with a 256 KB limit enforced while buffering;
   - non-UTF-8 bodies refused (lossless check);
   - `req.rawBody` set, then JSON parsed from the same bytes.
2. **`server/ztnaRoutes.ts` webhook handler:** `body` and `rawBody` are the captured bytes when present.

**Finding (new):** Item 7's CR-Z7-07 ("raw-body capture in `server.ts`") is **necessary but not sufficient**. With hunk 1 alone (`e2e_wsc_patched`), W03, W04 and W06 still failed, because the legacy branch `ZtnaSecurityEventPipeline.verify()` signs `input.body`, which the route set to `JSON.stringify(req.body)`.

**Results, full application, disposable DB, both hunks applied temporarily in scratch then reverted** (`e2e_wsc_fix2`):

| Before → after | Cases |
|:--|:--|
| 401 → 202 | W03 (pretty-printed), W04 (`\u` escape), W06 (`1.0`): **FIXED_VERIFIED (LOCAL)** |
| 401 → 413 while buffering | W15 (5 MB) |
| 401 → 400 | W13 (empty body signed over `""`): the signature now verifies over the true bytes and the empty payload is rejected by validation |
| Unchanged | W01, W02, W05, W07–W12, W14, W16, W17 |

- Accepted events: W01, W03, W04, W05, W06 (5).
- Canary: no secret, signature or synthetic identifier in the server log.

**Regression with the patch applied:**

| Suite | Result |
|:--|:-:|
| WS-1 webhook | 15/15 |
| HTTP route security | 16/16 |
| CAE | 30/30 |
| Decision intelligence | 25/25 |

**Not addressed by this patch:**

- the keyed branch's in-memory credential and nonce store (Z7P-F-07, needs schema);
- tenant binding of `keyId` (Z7P-F-04).

**Application:** only with the owning team's agreement and `server.ts` authorization (default: none). Until then, **G02: BLOCKED_BY_HUMAN_DECISION**.

## 6. Source change manifest (delta patch, not applied)

**Delta patch:** `evidence/Z7P_delta_L3_to_L6.patch`, SHA-256 `47e26a77e38e706c6c14b92059eb080a1ba944904263fffb2ef7f5697bc0cc26`.

**Validation:**

- applied to a clean `git archive` of L3, it reproduces the L6 tree exactly (`091145a6c23a18714c88ea00f77ecd3c97d1693f`);
- `git apply --check` against the repository working tree is clean (check only; nothing written).

| File | Pre SHA-256 | Post SHA-256 | Class |
|:--|:--|:--|:--|
| `server/ztnaDecisionRoutes.ts` | `aa4256751c01b2c1946e980e49cfb843f6c88085bf22bab4cde7498fa8085dc5` | `8973fa7097e3899ac33185e889c209b7e36731d9c3ec14ad505fcf023ac1cec3` | Item 7 own file |
| `server/ztnaRoutes.ts` | `3dcebff301a7005c8a2180ae4f2d1948628e35e01e343d12055fe95777a8a0f5` | `226ec725b5e3f0151ffb6e4c350470adbcc361a8ba8ac7b4d6730b7e2e8148fe` | Item 7 declared integration point (`GET /decisions` handler and import only) |
| `tests/ztna-decision-viewer-privacy.test.ts` | — | `cb46f5ebe80e3f9a7c358d1c6a334ab59a4b17c4cf105adbdc0eea2d34809913` | New |
| `tests/ztna-decision-api-hardening.test.ts` | — | `5cb607bc669282fab9d898d93bc771766bf9c5fa4acf2b2767e2f042dd07879d` | New |
| `tests/ztna-decision-integrity-extended.test.ts` | — | `b1709a49dac29b39b46d78c29ed8af87a22f7c4d4efcc291f3d9653d88361a55` | New |

**Contested files touched:** NONE. The ZTNA-020 patch touching `server.ts` is isolated, unapplied and separately hashed.

## 7. WS-G performance (LOCAL, interleaved A/B)

**Method:**

- **A:** pre-Item-7 baseline (scratch worktree B0 = L1 plus the L3 dependency layer).
- **B:** Item 7 plus this delta (L6) in the full Item 7 configuration (explanation hook, item-7 schema).
- The durable ledger is ON in both, so only Item 7's own cost differs.
- Same machine, runtime and synthetic corpus (Item 7's `tests/ztna-decision-latency.bench.ts`: 20 policies × 5 rules, 3 request shapes, decision write included). Disposable databases.
- 200-evaluation warm-up, then 2,000 timed evaluations per process.
- **10 rounds**, order alternating per round.
- 95% CIs by seeded bootstrap (5,000 resamples) of the ratio of medians.

Raw runs: `evidence/bench/raw.jsonl`. Statistics: `evidence/bench/stats.json`. Scripts are alongside them.

| Metric | A median (SD) | B median (SD) | B vs A | 95% CI | Significant |
|:--|:-:|:-:|:-:|:-:|:-:|
| p50 latency | 3.473 ms (0.269) | 4.521 ms (0.427) | **+30.2%** | +23.4 to +48.3% | Yes |
| p95 latency | 36.78 ms (3.20) | 42.15 ms (3.34) | **+14.6%** | +4.5 to +28.1% | Yes |
| p99 latency | 53.07 ms (4.30) | 55.48 ms (17.12) | +4.5% | −5.3 to +14.8% | **No** (within noise) |
| CPU per evaluation | 5.25 ms (0.40) | 7.46 ms (0.60) | **+42.1%** | +33.5 to +59.3% | Yes |
| Wall time per 2,000 evaluations | 12.2 s | 17.1 s | +40.0% | +25.6 to +59.7% | Yes |
| Memory | — | — | NOT_MEASURED (the bench records no heap; no profile taken in this attempt) | — | — |

**Conditions:** the host was not idle. The user's dev server (PIDs 26164/28816/29188) ran throughout, which is why absolute figures are about 2× Item 7's single-configuration table. Interleaving controls drift between A and B, not the load level.

**Comparison with Item 7's claim:** Item 7 reported p50 +41%, p95 +18% and CPU +76%, with 5 runs, no interleaving and no interval. Its p95 lies inside this CI; its p50 and CPU figures do not. Item 7's figures are superseded by this measurement for the record, and should be read as LOCAL lab figures only.

**Objectives** (p95 overhead ≤ 10% against an approved baseline): **PROPOSED, not approved.** Measured p95 overhead is +14.6% (CI +4.5 to +28.1%). If the proposal were approved as written, this would not meet it. No compliance is claimed.

**Not done in this attempt:**

- CPU and heap profiling with the runtime's built-in profilers;
- sustained-load and concurrency benchmarks;
- the WS-F measurement of dashboard aggregation contention on live evaluation.

## 8. Final regression on L6 (LOCAL, disposable databases)

| Suite | Executed | Passed | Failed | Skipped |
|:--|:-:|:-:|:-:|:-:|
| WS-1 webhook (other team) | 15 | 15 | 0 | 0 |
| HTTP route security | 16 | 16 | 0 | 0 |
| Decision schema | 9 | 9 | 0 | 0 |
| Decision intelligence | 25 | 25 | 0 | 0 |
| Decision equivalence (23 golden cases plus dump) | 24 | 24 | 0 | 0 |
| Policy engine | 18 | 18 | 0 | 0 |
| Policy lifecycle | 10 | 10 | 0 | 0 |
| CAE pipeline | 30 | 30 | 0 | 0 |
| Storage policy | 5 | 5 | 0 | 0 |
| Platform audit ledger | 5 | 5 | 0 | 0 |
| **New:** viewer privacy | 8 | 8 | 0 | 0 |
| **New:** API hardening | 7 | 7 | 0 | 0 |
| **New:** integrity extended | 10 | 10 | 0 | 0 |
| **Total** | **182** | **182** | **0** | **0** |

Evidence: `evidence/final-regression-L6-summary.txt`, `evidence/final-regression-L6-results.txt`.

**Not run:**

- UI and browser suites (browser not authorized);
- TypeScript (`tsc`), lint and production build (the scratch tree contains only the ZTNA closure, so a full-project `tsc` there would not be meaningful).

The single local command set requested by WS-K is `evidence/run_suites.sh` with the 13 suites above. `package.json` was not changed (contested; CI owner authorization absent).

## 9. Protection controls

| Control | Result |
|:--|:--|
| `data/skanda.sqlite` | `bb650343…` before and after every run in this part: identical |
| WAL | `c5781bb7…`: identical |
| Other team's staged set | `6daf263e…`: identical |
| Repository writes | Only `docs/ztna/P1_I7_PROD/**` (untracked). No source file in the repository changed; the deltas are patches. |
| Secrets | Per-run, environment-only, unset afterwards. The leak canaries passed. |
| Disposable databases | Removed |

## 10. Findings added in this part

| ID | Sev. | Ladder | Summary | Owner |
|:--|:-:|:--|:--|:--|
| Z7-F-09 / CR-Z7-05 | P2 | **FIXED_VERIFIED (LOCAL, in delta; not applied)** | Viewer e-mail exposure on `GET /decisions` | Item 7 |
| ZTNA-020 | Availability | **FIXED_VERIFIED in isolated patch (LOCAL); not applied** | Needs the route hunk as well as `server.ts` | Webhook owning team |
| Z7P-F-09 | P2 | REPRODUCED by inspection | No configuration version on decision records | Item 7 plus Migration Owner |
| Z7P-F-10 | P2 | REPRODUCED by inspection | Subject reference not opaque | Item 7 / WS-E (DPO) |
| **Z7P-F-11** | **P1** | **REPRODUCED; BLOCKED** | Duplicate explanation ledger entries across instances | Item 7 plus Migration Owner / platform ledger owner |
| Z7P-F-12 | P3 | REPRODUCED | Incomplete reason codes not flagged as a limitation | Item 7 |
| Z7P-F-13 | P3 | By design | Viewer subject reference is an unkeyed hash | WS-E key management |
| Z7P-F-14 | Observation | REPRODUCED | Malformed `record_json` is refused at insert (generated column) | Item 7 |
| Z7P-F-15 | Observation | REPRODUCED | Item 7's performance figures lacked variance; superseded (§7) | Item 7 |

**Open blocking findings in the executed scope:**

- Z7P-F-01 (P0 suspected, mechanism reproduced; authoritative impact NOT_VERIFIABLE);
- Z7P-F-02 (P1);
- Z7P-F-05 (P1);
- Z7P-F-11 (P1).

## 11. Gates (executor sets PASS only for its own evidence class)

| Gate | Status | Evidence class | Note |
|:--|:--|:--|:--|
| G01 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION | ADR-010 PENDING |
| G02 | BLOCKED_BY_HUMAN_DECISION | EXECUTOR_ENGINEERING after owner authorization | Isolated fix verified LOCAL; not applied |
| G03 | NOT_VERIFIABLE (partial) | EXECUTOR_ENGINEERING | Local tenant isolation and fail-closed checks pass. Interim permission mappings remain (4). The keyed webhook tenant binding (Z7P-F-04) is open. The shared RBAC dependency was not independently assessed. |
| G04 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION | — |
| G05 | PASS (LOCAL, on delta) | EXECUTOR_ENGINEERING | Takes effect when the delta is applied |
| G06 | BLOCKED_BY_HUMAN_DECISION | EXECUTOR_ENGINEERING after migration path | — |
| G07 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION plus EXECUTOR_ENGINEERING | Measured (§7); objectives PROPOSED |
| G08 | BLOCKED_BY_HUMAN_DECISION | EXECUTOR_ENGINEERING plus ENVIRONMENT | No migration path. Item 7's rollback rehearsal (schema 9/9) was re-run; a 100k-row rehearsal was not re-run. |
| G09 | BLOCKED_BY_HUMAN_DECISION | ENVIRONMENT / HUMAN_DECISION | — |
| G10 | BLOCKED_BY_ENVIRONMENT | EXECUTOR_ENGINEERING plus ENVIRONMENT | Local command set exists; no CI |
| G11 | NOT_VERIFIABLE | EXECUTOR_ENGINEERING | Browser not authorized |
| G12 | BLOCKED_BY_ENVIRONMENT | ENVIRONMENT | — |
| G13 | BLOCKED_BY_HUMAN_DECISION | THIRD_PARTY_ASSURANCE | No assessor named |
| G14 | BLOCKED_BY_ENVIRONMENT | ENVIRONMENT plus HUMAN_DECISION | — |
| G15 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION | — |

## 12. Status lines

```
ZTNA-P1-I7-PROD-RESULT: D – NOT ACCEPTED (open P1 Z7P-F-11 reproduced in executed scope; P0 Z7P-F-01 mechanism reproduced, authoritative impact unverified; "proceed now" items incomplete: WS-G profiling/sustained load, WS-A systematic equivalence corpus, WS-J UI/browser)
GATES: G01 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G02 BLOCKED_BY_HUMAN_DECISION(EXECUTOR_ENGINEERING); G03 NOT_VERIFIABLE(EXECUTOR_ENGINEERING); G04 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G05 PASS-LOCAL-ON-DELTA(EXECUTOR_ENGINEERING); G06 BLOCKED_BY_HUMAN_DECISION(EXECUTOR_ENGINEERING); G07 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G08 BLOCKED_BY_HUMAN_DECISION(EXECUTOR_ENGINEERING+ENVIRONMENT); G09 BLOCKED_BY_HUMAN_DECISION; G10 BLOCKED_BY_ENVIRONMENT; G11 NOT_VERIFIABLE; G12 BLOCKED_BY_ENVIRONMENT; G13 BLOCKED_BY_HUMAN_DECISION(THIRD_PARTY_ASSURANCE); G14 BLOCKED_BY_ENVIRONMENT; G15 BLOCKED_BY_HUMAN_DECISION
AUTHORIZATION_MATRIX: A proceeded (tests; migration-dependent fields BLOCKED); B proceeded (tests; lifecycle/lease BLOCKED: migration path); C proceeded to isolated patch (apply NOT_AUTHORIZED: owner agreement + server.ts); D BLOCKED (ADR-010); E viewer narrowing proceeded, rest BLOCKED (DPO/owner decisions, key management, migration); F BLOCKED (migration path), measurement not done; G proceeded (benchmark), objectives PROPOSED; H assessed, BLOCKED (migration path); I BLOCKED (providers); J proceeded (routes), UI NOT_AUTHORIZED (browser); K local command set only, CI NOT_AUTHORIZED; L correlation id + evidence audit only, rest proposal; M not started
ZTNA-020_SEVERITY: AVAILABILITY_DEFECT – VERIFIED_BY_EXECUTION (LOCAL); isolated fix FIXED_VERIFIED (LOCAL), not applied; containment: none required for exposure
ENSURE_SCHEMA_AUTHORITATIVE_IMPACT: NOT_VERIFIABLE by executor (mechanism REPRODUCED on disposable DB; owner check of data/skanda.sqlite outstanding)
INTERIM_PERMISSION_MAPPINGS: 4 – decision.read/evidence/compare→ztna.analyst; decision.analytics→ztna.viewer; decision.replay→ztna.policy_admin+step-up; decision list (pre-existing GET /decisions)→ztna.viewer. Fail-closed proven by test (unknown/malformed/empty principals, 12 routes). On release blocker list.
PERFORMANCE: LOCAL, 10 interleaved runs/config: p50 +30.2% [23.4, 48.3]; p95 +14.6% [4.5, 28.1]; p99 +4.5% [−5.3, 14.8] n.s.; CPU/eval +42.1% [33.5, 59.3]; memory NOT_MEASURED; objectives PROPOSED
RELEASE_RECOMMENDATION: NOT_RECOMMENDED
PRODUCTION_RELEASE: NOT_AUTHORIZED
PRODUCTION_READINESS: NOT_DECLARED
AUTHORITATIVE_DATABASE: bb650343… / WAL c5781bb7… before and after, IDENTICAL during this attempt; differs from every recorded baseline (attribution UNKNOWN, Z7P-F-02)
CONTESTED_FILES_TOUCHED: NONE (server.ts change exists only as an unapplied isolated patch 7070781b…)
SOURCE_CHANGES: server/ztnaDecisionRoutes.ts aa425675…→8973fa70…; server/ztnaRoutes.ts 3dcebff3…→226ec725…; 3 new test files; delta patch 47e26a77… (validated, not applied)
INDEPENDENCE: AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION
```
