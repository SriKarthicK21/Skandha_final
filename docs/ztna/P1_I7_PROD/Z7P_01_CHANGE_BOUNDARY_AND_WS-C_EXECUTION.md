# SKANDA-ZTNA-P1-I7-PROD-001: Change Boundary, Suite Re-run, WS-C End-to-End and Z7P-F-01 Reproduction (attempt 1, part 2)

This is an append-only record. It follows `Z7P_00_PREMISES_AND_INTERIM_FINDINGS.md`, which it does not supersede. Later revisions are written as `_REV2`.

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Environment qualifier:** every result in this record is LOCAL, run on scratch copies with disposable databases and synthetic data. Nothing here is staging or production evidence.

## 0. Invocation (appended, recorded verbatim with source; identity not verifiable)

| Field | Answer | Source |
|:--|:--|:--|
| Change boundary base | "ZTNA port + Item 7" | In-session reply, 2026-11-25 ~12:26 +05:30 |

The following fields are still blank, so their defaults apply:

- **Worktree branch:** not supplied. No branch was created in the repository. The change boundary is a separate scratch git repository (§1), which needs no branch.
- **Browser and production-build permission:** not supplied. No browser was run and no production build was made. A placeholder `dist/index.html` (an HTML stub, not a build) only stops the scratch server from starting a Vite dev server.
- **All other fields:** the defaults recorded in Z7P_00 §0.

## 1. Change boundary (isolated scratch repository; nothing in the real repository's `.git` was changed)

**Location:** `%TEMP%\claude\…\scratchpad\wt`, a separate `git init` repository with hooks disabled (`core.hooksPath=/dev/null`). It contains no database and no `.env`. `node_modules` is a read-only junction to the repository's `node_modules`.

| Layer | Scratch commit | Content | Fingerprint |
|:--|:--|:--|:--|
| L0 | `4eb9366` | `git archive HEAD` of `eaa2b34` | — |
| L1 | `86d08e3` | The uncommitted ZTNA port: ZTNA-named modified and untracked files from the working tree with `item7.patch` reversed (`patch -R` applied cleanly); 25 files | Base patch `evidence/L1_ztna_port_base.patch` SHA-256 `d8a53b3003bb29ec3749fd86e2dc7c6bb989d1601bc4dd698a3f6490d7182e17` |
| L2 | `4e590f4` | `item7.patch` (`1220323c…`) applied forward (clean); 31 files | All 31 files byte-identical to the working tree. The full port-plus-Item-7 set of 49 files is also byte-identical. |
| L3 | `4f29b92` | Dependency closure (see the deviation note below) | Manifest `evidence/L3_dependency_closure_manifest.sha256` (`13dc3242…`). Scratch tree id `1730f5a34131a758d1da7987ce65b0a2b325d4d7`. |

**L3 contents:** files imported (by static relative imports) from the ZTNA and Item 7 code or tests that differ from HEAD in the working tree. They are other programmes' uncommitted or staged work, copied unedited:

- 179 files in total, including `server/middleware/authMiddleware.ts`, `server/rbac/permissions.ts`, `server/db/sqliteManager.ts`, `server/lib/tenantScope.ts`, `server/services/aiGuardian/*`, `src/context/GRCContext.tsx` (staged by the other team) and the i18n resources it imports;
- plus `tests/ai-guardian/ws1-webhook-security.test.ts` (the other team's, unedited, SHA-256 `77afb46b…`).

The closure became stable after 3 passes. It shares no file with Item 7.

**Deviation (Z7P-PR-11, VERIFIED):** "ZTNA port + Item 7" on HEAD alone cannot reproduce Item 7's runtime. The port imports the other programmes' uncommitted versions of authentication, RBAC and storage. L3 was added so that every file the ZTNA code reaches equals the tree Item 7 was tested against. No L3 file is in this directive's change boundary, and none may be edited.

**Delta patch base:** this directive's future delta is taken against L3 (`4f29b92`). Source changes so far: **NONE**.

## 2. Re-run of the Item 7, security, tenant and webhook suites (Section 0.4: always re-run)

Each suite ran in its own process with `SQLITE_DB_PATH` set to a disposable file (or `tests/ztna/env.ts`'s own temp database), `SKANDA_ZTNA_JOBS=off` and `TMP` pointed at scratch. The runner aborts if any database path resolves inside the repository. Evidence: `evidence/suite-summary-item7-scratch.txt`, `evidence/suite-result-lines.txt`.

| Suite | Executed | Passed | Failed | Skipped | Evidence class |
|:--|:-:|:-:|:-:|:-:|:--|
| `tests/ai-guardian/ws1-webhook-security.test.ts` (other team, service level) | 15 | 15 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/ztna-security-verification.test.ts` | 16 | 16 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/ztna-decision-schema.test.ts` | 9 | 9 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/ztna-decision-intelligence.test.ts` | 25 | 25 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/ztna-decision-equivalence.test.ts` (23 golden cases plus a dump step) | 24 | 24 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/ztna-policy-engine.test.ts` | 18 | 18 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/ztna-policy-lifecycle.test.ts` | 10 | 10 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/ztna-cae-pipeline.test.ts` | 30 | 30 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/ztna-storage-policy.test.ts` | 5 | 5 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| `tests/platform-audit-ledger.test.ts` | 5 | 5 | 0 | 0 | VERIFIED_BY_EXECUTION (LOCAL) |
| **Total** | **157** | **157** | **0** | **0** | |

**Not run in this attempt:**

- UI scripts (`tests/ui/*.ui.cjs`): they need a browser, which is not authorized.
- Benchmarks.
- TypeScript, lint and build.

**Limitation (Z7P-F-08, Observation):** the HTTP webhook test in `ztna-security-verification` mounts the router on its own `express()` with `express.json()` and signs `JSON.stringify(payload)`. By construction it cannot detect ZTNA-020. A pass there is not evidence for the application path.

## 3. WS-C: ZTNA-020 end to end on the complete application

**Setup:**

- The scratch `server.ts` was started with `tsx` on port 3917 (your dev server on 3000 was not touched).
- `NODE_ENV=test`, `SKANDA_ZTNA_JOBS=off`, and a disposable `SQLITE_DB_PATH`. The seed process confirmed that the database target equals the disposable path, and the server log never mentions `skanda.sqlite`.
- One synthetic tenant was seeded with ZTNA enabled.
- `JWT_SECRET` and `ZTNA_WEBHOOK_SECRET` were generated per run, held only in the process environment and unset afterwards.
- Requests went to `POST /api/v1/ztna/events/webhook` through the full global middleware stack, on the legacy global-secret branch (see the note after the table).

Evidence: `evidence/ws-c-e2e-webhook-cases.json` (`729064ea…`), the client `evidence/ws-c-e2e-client.mjs` and the runner `evidence/ws-c-e2e-run.sh`.

| Case | Declared expectation | Actual | Result |
|:--|:-:|:-:|:--|
| W01 Valid signature, canonical bytes | 202 | 202 | PASS |
| W02 Exact replay of W01 | Rejected, or deduplicated without reprocessing | 200 `duplicate:true` | PASS (deduplicated; no second event) |
| W03 Valid signature over exact non-canonical bytes (pretty-printed) | 202 | **401 `WEBHOOK_SIGNATURE_INVALID`** | **FAIL: ZTNA-020 REPRODUCED** |
| W04 Valid signature over exact bytes with a `é` escape | 202 | **401** | **FAIL: ZTNA-020** |
| W05 Valid signature over exact bytes, raw UTF-8 `é` | 202 | 202 | PASS (re-serialization happens to preserve the bytes) |
| W06 Valid signature over exact bytes containing `1.0` | 202 | **401** | **FAIL: ZTNA-020** |
| W07 Invalid signature | 401 | 401 | PASS |
| W08 Payload altered after signing | 401 | 401 | PASS |
| W09 Idempotency header altered after signing | 401 | 401 | PASS |
| W10 Expired timestamp (−1000 s) | 401 | 401 `WEBHOOK_TIMESTAMP_INVALID` | PASS |
| W11 Signature with a different secret | 401 | 401 | PASS |
| W12 Malformed JSON | 400 or 401 | 400 (body parser, before verification; no internals leaked) | PASS |
| W13 Empty body signed over `""` | 400 or 401 | 401 (verified string is `{}`, not the empty bytes) | PASS on status, but not byte-exact |
| W14 Missing signature | 401 | 401 | PASS |
| W15 5 MB body with an invalid signature | 401 or 413 | 401 after 87 ms: **the whole body was buffered and parsed before verification** | PASS on status; P2 stays open |
| W16 Valid signature, caller holds only `ztna.viewer` | 403 | 403 | PASS |
| W17 Valid signature, no bearer token | 401 | 401 `AUTH_TOKEN_MISSING` | PASS |

**After the run:**

- The disposable database holds `security_events_for_tenant=2`, from W01 and W05 only. Failed verifications created no event.
- The canary check found no webhook secret, JWT secret, signature or synthetic subject identifier in the server log. No response body contained SQL, a stack trace or a source path.

**Keyed branch (not covered):** this branch (`x-ztna-key-id`) was not exercised end to end. Its credentials, replay nonce store and failure tracker are in-memory `Map`s in `ZtnaWebhookVerificationService.ts`, lines 71 to 75, and no server route registers credentials. In the running application the keyed branch therefore has no credentials, and they cannot be seeded from outside the process. Status: NOT_VERIFIED (LOCAL). See Z7P-F-07.

**Conclusions:**

- **ZTNA-020 severity:** AVAILABILITY_DEFECT, now VERIFIED_BY_EXECUTION (LOCAL). No unsigned, altered, expired or wrong-secret request was processed. Correctly signed non-canonical bytes are rejected.
- **Containment:** none is required for exposure.
- **Fix:** not started in this attempt. It will be an isolated patch for `server.ts` raw-body capture before parsing, scoped to the webhook route, in L3-based scratch only. Applying it needs the owning team's agreement and `server.ts` authorization (default: none).

## 4. Z7P-F-01 reproduced on a disposable database

**Run:** the same scratch application and synthetic tenant with ZTNA enabled, `SKANDA_ZTNA_JOBS=on` and `SKANDA_ZTNA_JOB_INTERVAL_MS=2000`. No request was sent, and the server ran for 10 seconds. Evidence: `evidence/ws-h-z7p-f01-disposable-reproduction.txt` (`04b12ddb…`).

| Run | Jobs | Item 7 schema objects in the disposable database after start |
|:--|:-:|:--|
| `e2e_item7_r2` (control) | off | `[]` |
| `f01_jobs_on` | on | `["trg_ztna_decisions_no_update","ztna_decision_explanations","ztna_decision_reasons","ztna_decision_replays"]` |

**Ladder:** Z7P-F-01 moves from SUSPECTED to **REPRODUCED** (mechanism, LOCAL). A plain application start with background jobs on and at least one ZTNA-enabled tenant applies Item 7's DDL to whatever database `SQLITE_DB_PATH` names. The DDL includes append-only triggers on the existing `ztna_decisions` table. No user action is needed.

**Still NOT_VERIFIABLE by the executor:** whether `data/skanda.sqlite` has a ZTNA-enabled tenant, and therefore whether the running dev server (PIDs 26164/28816/29188, left running by your decision) has already applied it. Severity stays P0 until the owner checks `sqlite_master`. The containment recommendation in Z7P_00 §3 stands.

## 5. New findings

| ID | Sev. | Ladder | Description | Owner |
|:--|:-:|:--|:--|:--|
| Z7P-F-07 | P2 | REPRODUCED by inspection | Keyed webhook credentials, the replay nonce store and the failure tracker are in process memory only. They are lost on restart, not shared across instances, and there is no registration path in the running application. Durable replay protection needs schema, and therefore the migration path. | Webhook owning team |
| Z7P-F-08 | Observation | — | The existing HTTP webhook test cannot detect ZTNA-020 (§2). | Webhook owning team / QA |
| Z7P-PR-11 | — | VERIFIED | The ZTNA port depends on other programmes' uncommitted files (§1, L3). | Programme owner |

## 6. Protection controls

| Control | Value |
|:--|:--|
| `data/skanda.sqlite` | `bb650343…` at 12:05, 12:23, 12:25 and 12:37:45: identical |
| `data/skanda.sqlite-wal` | `c5781bb7…`, mtime 12:01:15.585 throughout: identical |
| Other team's staged set | `6daf263e…` at the start and at 12:37:45: identical |
| Repository files written by this attempt | Only `docs/ztna/P1_I7_PROD/**` (untracked). No source file, no `git add`, no commit. |
| Disposable databases | Removed after the run (21 MB). Per-suite temp directories were removed after each suite. |
| Secrets | Generated per run in the process environment, never written, unset afterwards. A grep of the evidence for `JWT_SECRET=` / `ZTNA_WEBHOOK_SECRET=` values found none. |

## 7. Attempt ledger (continued from Z7P_00 §5)

| # | Action | Outcome |
|:-:|:--|:--|
| 7 | Built the scratch base L0 to L2; reverse and forward patch | Clean; 31/31 and 49/49 byte-identical |
| 8 | Import-closure scan; L3 added (3 passes) | 179 files |
| 9 | 10 suites in scratch | 157/157 pass |
| 10 | End-to-end run 1 | **Invalid run:** the seed failed (tsx CJS transform rejected top-level await). All cases returned 403 `ZTNA_FEATURE_DISABLED`. Kept in the ledger and not counted. |
| 11 | End-to-end run 2 (`e2e_item7_r2`) | 17 cases; 3 FAIL as ZTNA-020 reproductions |
| 12 | Z7P-F-01 reproduction (`f01_jobs_on`) | Reproduced |

## 8. Status lines (interim)

```
ZTNA-P1-I7-PROD-RESULT: NOT_REACHED (steps 1–3 complete; "proceed now" items not started)
ZTNA-020_SEVERITY: AVAILABILITY_DEFECT – VERIFIED_BY_EXECUTION (LOCAL, full application, legacy branch); keyed branch NOT_VERIFIED; containment: none required for exposure
ENSURE_SCHEMA_AUTHORITATIVE_IMPACT: NOT_VERIFIABLE by executor; mechanism REPRODUCED on a disposable DB (Z7P-F-01, P0 pending owner check)
AUTHORITATIVE_DATABASE: bb650343… throughout this attempt, identical; differs from every recorded baseline, attribution UNKNOWN (Z7P-F-02)
CONTESTED_FILES_TOUCHED: NONE
SOURCE_CHANGES: NONE (delta base: scratch L3 4f29b92, tree 1730f5a3…)
PRODUCTION_RELEASE: NOT_AUTHORIZED
PRODUCTION_READINESS: NOT_DECLARED
INDEPENDENCE: AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION
```
