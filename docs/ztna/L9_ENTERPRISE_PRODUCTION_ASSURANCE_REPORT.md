# L9 Enterprise Production Assurance Report: ZTNA Item 7

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. **Date:** 2026-11-25. **Labels:** "L8" and "L9" are internal names only (L9-PR-01). They are not readiness claims.

## 1. Executive position

**`L9_RECOMMENDATION: NOT_RECOMMENDED`.** The earlier outcome scale stays **D – NOT ACCEPTED**.

**The suspected P0 is confirmed by execution:**

- The current working-tree code changes the schema of the configured database, which is `data/skanda.sqlite` via `.env`, on first ZTNA use, on any Item 7 route and on a default job tick.
- A guard that removes this is built and verified (red 4/12 → green 12/12). It exists **only as a patch**, because applying it to the real tree was not authorized.
- **The restart notice is in force.**

Further open P1s:

- ASA-02 (development JWT secret under `npm start`);
- a hard-coded NDA HMAC fallback;
- the experimental `node:sqlite` fallback in production code;
- the unauthorized shared audit-service change;
- ZTNA-020.

The supported runtime (Node 22 with better-sqlite3) is **not verified**, because installing Node 22 was not permitted.

## 2. Scope and authority

The Invocation is blank, so every default applies:

- patch only; no database copy;
- no Node 22;
- no owner decisions;
- no edits to the real working tree;
- no stopping or restarting the running server.

Remediation was done only in ZTNA files, in scratch worktrees.

## 3. Baseline

See `L9_BASELINE_INTEGRITY_REPORT.md`.

| Item | Value |
|:--|:--|
| HEAD | `eaa2b34` (unmoved) |
| Staged set | `6daf263e…` (unchanged) |
| Code fingerprint | `7a9a901f…` (unchanged by L9) |
| Database | `bb650343…` / WAL `c5781bb7…`, unchanged at every check (15:52 → 16:23) |

## 4. Database safety (Workstream A)

See `L9_DATABASE_SAFETY_ASSESSMENT.md`.

**`DATABASE_SAFETY: P0_CONFIRMED`.**

| Trigger | Objects created |
|:--|:--|
| First ZTNA use | +5 tables, +3 indexes, `ALTER` on 8 tables |
| Item 7 route or job tick | +3 tables, +13 indexes, +8 triggers (append-only on the existing `ztna_decisions`), +1 generated column |

**Guard:** patch `ac8cfecd…` over L8. Schema creation requires an explicit opt-in, an allowlisted path and non-production; production refuses it; otherwise verify-only with 503; jobs are opt-in. Tested 12/12 green against 4/12 red.

## 5. Cross-module compatibility (Workstream F)

See `L9_CROSS_MODULE_COMPATIBILITY.md`.

- **Authorization:** `AUDIT_SERVICE_CHANGE: UNAUTHORIZED_ROUTED_TO_OWNER`.
- **Importers:** 53.
- **TypeScript:** identical 214-error sets with and without the change.
- **Other programmes' tests:** 22 files pass identically with and without the change.
- **New P2 (L9-F-02):** phantom success under a hook-ignoring double. Fixed in the patch (red 2/4 → green 4/4).

## 6. Runtime and driver (Workstream B)

See `L9_SQLITE_COMPATIBILITY_REPORT.md`.

- **Supported target:** Node 22 + better-sqlite3 11.10.0 (the binary is ABI 127). NOT_VERIFIABLE.
- **Every result in L9 and earlier:** Node 26 + `node:sqlite`, a historical, unsupported combination.
- **L9-B-01 (P1):** production code silently falls back to `node:sqlite`.

## 7. JWT (Workstream C)

See `L9_JWT_PRODUCTION_SECURITY.md`.

- **ASA-02, P1, REPRODUCED by execution:** `npm start` (`node dist/server.cjs`, no `NODE_ENV`) boots with a generated development signing secret. `NODE_ENV=production` refuses in 4/4 cases.
- **L9-C-01 (P1):** hard-coded NDA HMAC fallback.
- **Bundle scan:** no signing secret in the client bundle; one demo fixture secret (P3).

## 8. Webhook (Workstream D)

See `L9_WEBHOOK_INTEGRATION_ASSURANCE.md`.

`ZTNA-020: BLOCKED_BY_EXTERNAL_OWNERSHIP`. Unpatched 16/20; patch v2 20/20 plus W21; the 17 original cases are unchanged. Legacy mode: none.

## 9. Governance (Workstream E)

See `L9_HUMAN_DECISION_GOVERNANCE.md`. 16 of 16 decisions are not decided in canonical form, including AIG-DEC-007 (pending).

## 10. Final validation

Scratch L9b = L8 + guard + hook check; Node 26 / `node:sqlite` / SQLite 3.54.0; disposable databases.

| Run | Suites | Executed | Passed | Failed | Skipped |
|:-:|:-:|:-:|:-:|:-:|:-:|
| 1 | 17 | 213 | 213 | 0 | 0 |
| 2 | 17 | 213 | 213 | 0 | 0 |
| 3 | 17 | 213 | 213 | 0 | 0 |

- **No flakiness.**
- **Composition:** the 197-test L8 baseline (WS-1 15, route security 16, schema 9, intelligence 25, equivalence 24, policy engine 18, lifecycle 10, CAE 30, storage 5, audit ledger 5, privacy 8, API hardening 7, integrity 10, ledger concurrency 5, adversarial 10) plus guard 12 plus audit double 4.

**Other validation:**

| Check | Result |
|:--|:--|
| Concurrency (in the suite) | 400/400/0/0/0 per repetition |
| Cross-module tests | 22/22 identical with and without the change |
| JWT production configuration | 5 cases |
| Webhook end to end | 21 cases |
| Production front-end build | `vite build` succeeded (chunk-size warnings only) |
| Server bundle | esbuild succeeded |
| Static analysis | `tsc --noEmit`: 214 errors, baseline, unchanged by the changes |
| Dependency security | **NOT RUN** (no approved tool; `npm audit` would contact the registry) |
| Migration tests | NOT_APPLICABLE (no ZTNA migration path) |
| UI tests | NOT RUN (jsdom fails on Node 25+; Node 22 not permitted) |

**Evidence:** `docs/ztna/evidence/l9/` (manifest `MANIFEST.sha256`, 34 files).

## 11. Enterprise security (Workstream G)

See `L9_ENTERPRISE_SECURITY_ASSESSMENT.md`. OWASP API8 and API2 FAIL (P0 / ASA-02); API1, API3, API5, API6, API7 and API9 PASS (LOCAL).

## 12. Operating model (Workstream H)

See `L9_PRODUCTION_OPERATING_MODEL.md`. A controlled migration job, a single job instance, backup and restore drills, and Key Vault for keys are required. Azure services are assessed on paper only.

## 13. Findings register

| ID | Sev. | Status | Owner |
|:--|:-:|:--|:--|
| Z7P-F-01: start-up and lazy schema changes on the configured database | **P0** | FIXED_NOT_FULLY_VERIFIED (patch only) | ZTNA (apply, after ZDR-10) / Migration Owner |
| ASA-02: development JWT secret under `npm start` | P1 | REPRODUCED_UNRESOLVED / BLOCKED_BY_EXTERNAL_OWNERSHIP | Platform authentication |
| L9-C-01: hard-coded NDA HMAC fallback | P1 | REPRODUCED | Platform (trust center) |
| L9-B-01: experimental driver fallback in production code | P1 | REPRODUCED | Platform (`sqliteManager`) |
| L9-F-01: unauthorized shared audit-service change | P1 | UNAUTHORIZED_ROUTED_TO_OWNER | Audit-service owner |
| ZTNA-020: webhook | P1 | BLOCKED_BY_EXTERNAL_OWNERSHIP | WS-1 |
| Z7P-F-05: ungoverned schema mechanism | P1 | Contained by guard (patch); governed path pending | Migration Owner |
| Z7P-F-02: database differs from every baseline | P1 | REPRODUCED_UNRESOLVED | Repository owner |
| Z7P-F-11: ledger duplication | — | FIXED_VERIFIED LOCAL (Node 26 only); in the real tree | ZTNA |
| L9-F-02: phantom success under an audit double | P2 | FIXED_VERIFIED in patch | ZTNA |
| ASA-01, ASA-03, L9-A-01/02/03, L9-C-02, Z7P-F-17 | P3 / Observation | Open | Various |

## 14. Gates (delta from `PRODUCTION_ASSURANCE_REPORT.md` §15)

| Gate | Status | Evidence class |
|:--|:--|:--|
| G01 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION |
| G02 | BLOCKED_BY_HUMAN_DECISION | EXECUTOR_ENGINEERING after owner |
| G03 | NOT_VERIFIABLE | EXECUTOR_ENGINEERING (AIG-DEC-007) |
| G04 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION |
| G05 | PASS (LOCAL, real working tree) | EXECUTOR_ENGINEERING |
| G06 | BLOCKED_BY_HUMAN_DECISION | EXECUTOR_ENGINEERING after migration path |
| G07 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION |
| G08 | **FAIL** (start-up schema changes; guard not applied) | EXECUTOR_ENGINEERING |
| G09 | BLOCKED_BY_HUMAN_DECISION | ENVIRONMENT / HUMAN_DECISION |
| G10 | BLOCKED_BY_ENVIRONMENT | ENVIRONMENT |
| G11 | NOT_VERIFIABLE | EXECUTOR_ENGINEERING |
| G12 | BLOCKED_BY_ENVIRONMENT | ENVIRONMENT |
| G13 | BLOCKED_BY_HUMAN_DECISION | THIRD_PARTY_ASSURANCE |
| G14 | BLOCKED_BY_ENVIRONMENT | ENVIRONMENT + HUMAN_DECISION |
| G15 | BLOCKED_BY_HUMAN_DECISION | HUMAN_DECISION |

## 15. Source changes

**Real working tree:** UNCHANGED by L9 (code fingerprint `7a9a901f…` before and after). L9 added only documents under `docs/ztna/`.

**Patch (not applied):** `docs/ztna/evidence/l9/L9_guard_delta_L8_to_L9b.patch`, SHA-256 `ac8cfecd46d0ca0d90535ab318902a98b1f34e8f697231404f777e61e834820e`. `git apply --check` against the real tree is clean. Files:

| File | Change |
|:--|:--|
| `server/services/ztna/ZtnaSchemaGuard.ts` | new |
| `server/repositories/ZtnaRepository.ts` | modified |
| `server/repositories/ZtnaDecisionRepository.ts` | modified |
| `server/services/ztna/ZtnaBackgroundJobs.ts` | modified |
| `server/services/ztna/decision/ZtnaDecisionExplanationService.ts` | modified |
| `server/services/ztna/decision/ZtnaDecisionReplayService.ts` | modified |
| `tests/ztna/env.ts` | modified |
| `tests/ztna-schema-guard.test.ts` | new |
| `tests/ztna/schemaGuardChild.ts` | new |
| `tests/ztna-decision-audit-double.test.ts` | new |

## 16. Deviations (recorded, not hidden)

1. **Vite cache deleted in the real repository.** A scratch build command deleted the **real repository's `node_modules/.vite`** (a Vite dependency cache, ignored and regenerable). `wtcopy/node_modules` is a junction to the real `node_modules`. Impact on the running server: none (it serves the static `dist/`, with no Vite middleware). The cache regenerates on the next Vite dev start.
2. **One request to the running server.** A single read-only `GET /` was sent to it (port 3000) to confirm it was healthy. It was not otherwise signalled.
3. **Report ordering.** The baseline report was written after the scratch-only Workstream A and C runs. No real-tree change preceded it.

## 17. Production prerequisites

1. Authorize and apply the guard (ZDR-10), or keep the server down. Then provision the ZTNA schema through a governed migration (ZDR-02), and check `data/skanda.sqlite` for objects already created (Z7P-F-01 / Z7P-F-02).
2. Platform authentication fixes ASA-02 and L9-C-01, and rotates or invalidates secrets if they were used beyond local development (ZDR-13).
3. Validate on Node 22 + better-sqlite3 (ZDR-14). The platform removes the `node:sqlite` production fallback (L9-B-01).
4. The audit-service owner authorizes or reverts the L8 change (ZDR-12).
5. The webhook team integrates ZTNA-020 (ZDR-04).
6. Record the remaining decisions: AIG-DEC-007, ADR-010, retention, engine, staging, assessor, approver.

## 18. Status lines

```
L9_RECOMMENDATION: NOT_RECOMMENDED
DATABASE_SAFETY: P0_CONFIRMED; guard PATCH_ONLY (ac8cfecd…); restart notice IN FORCE
AUDIT_SERVICE_CHANGE: UNAUTHORIZED_ROUTED_TO_OWNER; compatibility: tsc identical (214/214), 22/22 other-programme tests identical, L9-F-02 fixed in patch
RUNTIME_DRIVER: tested Node v26.13.0 + node:sqlite (SQLite 3.54.0) only — historical/unsupported; Node 22 + better-sqlite3 NOT_VERIFIABLE (install not permitted); production code imports node:sqlite as automatic fallback (L9-B-01, P1)
ASA-02: P1 REPRODUCED_UNRESOLVED (npm start boots with a development signing secret; NODE_ENV=production refuses 4/4); bundle scan: no signing secret in client bundle; rotation owner action PENDING (ZDR-13)
ZTNA-020: BLOCKED_BY_EXTERNAL_OWNERSHIP (patch v2 50b16235… 20/20 + W21); legacy mode: none
LEDGER_CONCURRENCY: Node 26/node:sqlite — 0 duplicates (suite 400/400 ×2 per run ×3 runs; harness evidence carried forward); Node 22/better-sqlite3 — NOT_VERIFIED
GATES: G01 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G02 BLOCKED_BY_HUMAN_DECISION(EXECUTOR_ENGINEERING); G03 NOT_VERIFIABLE(EXECUTOR_ENGINEERING); G04 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G05 PASS-LOCAL(EXECUTOR_ENGINEERING); G06 BLOCKED_BY_HUMAN_DECISION(EXECUTOR_ENGINEERING); G07 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION); G08 FAIL(EXECUTOR_ENGINEERING); G09 BLOCKED_BY_HUMAN_DECISION(ENVIRONMENT/HUMAN_DECISION); G10 BLOCKED_BY_ENVIRONMENT(ENVIRONMENT); G11 NOT_VERIFIABLE(EXECUTOR_ENGINEERING); G12 BLOCKED_BY_ENVIRONMENT(ENVIRONMENT); G13 BLOCKED_BY_HUMAN_DECISION(THIRD_PARTY_ASSURANCE); G14 BLOCKED_BY_ENVIRONMENT(ENVIRONMENT+HUMAN_DECISION); G15 BLOCKED_BY_HUMAN_DECISION(HUMAN_DECISION)
DECISIONS_PENDING: 16 (ZDR-01 … ZDR-16, incl. AIG-DEC-007)
AUTHORITATIVE_DATABASE: bb650343… / WAL c5781bb7… at 15:52:27, 15:56:21, 15:58:07, 16:23:43 — IDENTICAL; earlier baseline difference unattributed (Z7P-F-02)
RUNNING_SERVER: UNTOUCHED (one read-only GET / for a health check; see §16)
REAL_WORKING_TREE: UNCHANGED (code fingerprint 7a9a901f… before and after; documents added under docs/ztna/; node_modules/.vite cache deleted — deviation §16)
SOURCE_CHANGES: guard patch ac8cfecd… (10 ZTNA files; not applied)
PRODUCTION_READINESS: NOT_DECLARED
INDEPENDENCE: AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION
```
