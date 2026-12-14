# ZTNA Decision Intelligence: Test Report (P1 item 7)

## Scope and conditions

- **Evidence type.** Only real executions are recorded here. All runs used disposable SQLite databases and synthetic tenants. These are lab results, not production verification.
- **Environment.** Linux copy of the Skandha working tree (branch `ai-guardian/gate-3b`, HEAD `eaa2b34`). Node 22, better-sqlite3 (SQLite 3.49.2), Playwright/Chromium.
- **Source fingerprint** (write-set source files, see `ZTNA_DECISION_PHASE_LEDGER.md` §2):
  - At final verification: `a345a848e3a0c0da329f3cd6bd0a151514ea0fd58e2acea51d8ddf3b5e6b8edb`.
  - The final runs below were taken at this fingerprint.

## 1. Baseline (before the first Item 7 edit)

| Check | Command | Result |
|:--|:--|:--|
| ZTNA suites ×3 | `npm run test:ztna` | exit 0 ×3: 6/6 suites, 84/84 tests each run |
| Full regression | `npm test` | exit 1: 3 PRE_EXISTING failures (see §5) |
| AI Guardian | `npm run test:ai-guardian` | exit 0; suite totals 20, 28, 31, 25 and 13 passed, 0 failed |
| WS-1 webhooks | `npx tsx tests/ai-guardian/ws1-webhook-security.test.ts` | 15/15 |
| TypeScript and lint | `tsc --noEmit` (the lint script is tsc) | 216 errors |
| Build | `vite build` + `esbuild server.ts` | OK |
| Live evaluation latency | `tests/ztna-decision-latency.bench.ts` (5 runs × 2,000) | p50 1.837 ms, p95 16.089 ms, p99 20.711 ms, CPU 2.114 ms/eval (p95 spread 15.94–16.26) |
| Golden corpus on the pre-instrumentation engine | `tests/ztna-decision-equivalence.test.ts` | 24/24; canonical dump SHA-256 `517f1d99db92d568…` |

## 2. Final results (fingerprint `a345a848…`)

| Suite or check | Executed | Passed | Failed | Skipped | Exit |
|:--|:-:|:-:|:-:|:-:|:-:|
| `test:ztna`: PDP | 18 | 18 | 0 | 0 | 0 |
| `test:ztna`: policy lifecycle | 10 | 10 | 0 | 0 | 0 |
| `test:ztna`: pipeline / CAE / enforcement / JIT / SLO | 30 | 30 | 0 | 0 | 0 |
| `test:ztna`: HTTP route security (now includes the 11 new routes in the inventory, 403 matrix, step-up and cross-tenant 404) | 16 | 16 | 0 | 0 | 0 |
| `test:ztna`: storage policy | 5 | 5 | 0 | 0 | 0 |
| `test:ztna`: durable audit ledger | 5 | 5 | 0 | 0 | 0 |
| **new** `ztna-decision-equivalence` (×4 runs) | 24 | 24 | 0 | 0 | 0 |
| **new** `ztna-decision-schema` (×4) | 9 | 9 | 0 | 0 | 0 |
| **new** `ztna-decision-intelligence` (×4) | 25 | 25 | 0 | 0 | 0 |
| Browser, `tests/ui/ztna-decision-intelligence.ui.cjs` (production build) | 31 | 31 | 0 | 0 | 0 |
| Command Center UI regression, 15 tabs × 4 widths | 60 views | 56 | 4 findings | 0 | 1 (PRE_EXISTING Z7-F-02) |
| `npm test` (full) | — | — | 3 (baseline) | — | 1 |
| AI Guardian | 5 suites | 20 + 28 + 31 + 25 + 13 | 0 | 0 | 0 (identical to baseline) |
| WS-1 webhooks | 15 | 15 | 0 | 0 | 0 (identical) |
| tsc | — | — | 216 errors | — | (= baseline, 0 new) |
| Production build | — | OK | — | — | 0 |

The new suites are **not** in `npm run test:ztna`: `package.json` is contested (CR-Z7-02). Run them with `npx tsx tests/<suite>.test.ts`.

## 3. Key evidence

- **Decision equivalence:** the golden corpus canonical output is byte-identical before and after instrumentation (`517f1d99db92d568…` = `517f1d99db92d568…`). During evaluation there were 0 ledger writes and 0 enforcement requests, before and after, with the durable ledger registered. Files are in `evidence/item7/golden-canonical-*.json`.
- **Registry exhaustiveness:** a source scan of `decide()` found 13 `restrict()` calls, every one carrying a code. The code set equals the 17 registry entries, and the corpus emits all 17.
- **Consistency:** 0 violations across 23 golden + 150 generated + legacy decisions. All 6 seeded defects were detected:
  - reason code;
  - outcome;
  - VERIFIED signal;
  - deciding policy;
  - reason count;
  - invented text.
- **Replay:**
  - MATCH for all 23 corpus decisions.
  - NOT_REPLAYABLE reasons demonstrated:
    - NO_RECORDED_INPUTS;
    - EVALUATOR_VERSION_UNAVAILABLE;
    - POLICY_SNAPSHOT_MISSING;
    - POLICY_SNAPSHOT_HASH_MISMATCH;
    - INPUT_DIGEST_MISMATCH.
  - MISMATCH demonstrated with a SIMULATED drift record (diff field `decision`, cause `EVALUATOR_DRIFT`).
  - Isolation: the only changes across all `ztna_*` tables and the ledger were `ztna_decision_replays` +1 and `platform_audit_ledger` +1.
- **Browser (31/31; screenshots in `evidence/item7/ui/`):**
  - Dashboard KPIs equal the API and independent SQL counts: decisions 72, allowed 24, denied 36, remediation 12, challenged 0, restricted 0, explanations 72 built.
  - Explorer page 1 and "Load more" match the SQL keyset order (25 and 50 rows).
  - The DENY filter matches SQL.
  - The drawer shows 10 sections, and the API response equals the stored row.
  - Session MFA is displayed as "Unavailable".
  - The timeline distinguishes executed-failed, never-executed and not-available stages.
  - Policy trace shows Deciding / Not evaluated / Not applicable.
  - Replay from the UI created exactly one DB row with result MATCH.
  - Cross-tenant requests return a 404 identical to a nonexistent ID.
  - A viewer-only token gets a permission error in the explorer.
  - WCAG AA contrast (worst-case gradient stop) passes at 1440, 1024 and 768 px with no horizontal overflow.
  - Keyboard: Enter opens, focus moves into the dialog, Escape closes.

## 4. Performance (lab; Invocation supplied no targets → gate NOT_ASSESSABLE)

### Live evaluation, 5 runs × 2,000 evaluations, 20 policies × 5 rules

| Configuration | p50 | p95 | p99 | CPU/eval | p95 spread |
|:--|:-:|:-:|:-:|:-:|:-:|
| Baseline (pre-item-7) | 1.837 | 16.089 | 20.711 | 2.114 | 15.94–16.26 |
| Trace capture only | 1.966 | 16.566 | 19.732 | 2.231 | 16.24–16.84 |
| Trace + item-7 schema (indexes, generated column) | 2.472 | 17.919 | 21.808 | 2.788 | 17.74–18.49 |
| **Full production config** (+ async explanation + durable ledger) | **2.586** | **19.045** | **24.653** | **3.722** | 18.21–19.52 |

All latencies are in ms.

The full production configuration adds p50 +0.75 ms (+41%), p95 +2.96 ms (+18%) and CPU +76% over the baseline. This is reported as observation Z7-F-08.

### Volume: 100,000 synthetic rows inserted, 30 days

All latencies are p50 / p95 in ms, measured over HTTP.

| Measure | Result |
|:--|:--|
| Explorer, first page | 2.52 / 8.45 |
| Explorer, outcome filter | 1.80 / 3.60 |
| Explorer, reason filter | 1.93 / 3.77 |
| Explorer, user filter | 7.65 / 16.18 |
| Keyset walk, 40 × 100 rows | 3.86 / 6.30 |
| Detail | 1.24 / 1.31 |
| Explanation | 1.22 / 1.30 |
| Timeline | 1.33 / 5.23 |
| Policy trace | 1.23 / 1.57 |
| Evidence | 1.71 / 3.70 |
| Explanation generation | 0.51 / 1.34 |
| 25 concurrent requests × 8 | 28.6 / 35.3 |
| Analytics, 30-day window | **2,154 before → 293 after** the Z7-F-05 fix |

- **Contention:** a separate writer process ran 5,601 live evaluations alongside 3,464 investigation queries, with 0 errors and 0 SQLITE_BUSY.
- **Explorer plan:** `SEARCH … USING COVERING INDEX idx_ztna_decisions_keyset`.
- **Source files:** `evidence/item7/volume-100k-*.json` and `latency-*.json`.

## 5. Baseline failures (not caused by item 7; never suppressed)

| Test | Class | Attribution |
|:--|:--|:--|
| `tests/ui/LandingAndLayout.test.tsx` › "has one H1 and the two entry actions" | PRE_EXISTING | Landing page work, another workstream |
| `tests/ui/LandingAndLayout.test.tsx` › "shows no invented statistics" | PRE_EXISTING | Same |
| `tests/ui/tokens.test.ts` › "no component uses an arbitrary font size below 12px" | PRE_EXISTING | 123 offenders in other modules, before and after (none in `src/components/ztna`) |

`npm test` stops at the vitest stage, so `test:ai-guardian` was run separately (above).

## 6. Attempt ledger (failures and repeats included)

| # | Run | Outcome |
|:-:|:--|:--|
| 1 | Golden corpus pre-instrumentation | 24/24; re-run with the durable ledger registered for valid ledger-effect evidence: 24/24 |
| 2 | Golden corpus post-instrumentation | 24/24, byte-identical |
| 3 | `test:ztna` after the route addition | **2 failures**: the route inventory guard and the 403 matrix fired on the unreviewed routes. Matrix updated, then 16/16 |
| 4 | Intelligence suite, first run | **5 failures**: registry regex, lint on a CRITICAL fixture, ledger not registered in the test, isolation diff, legacy explanation needing the sweep. Fixed in the tests, not the product; then 25/25 |
| 5 | Browser | **1 failure** (Escape key, Z7-F-01) → fixed → 30/30. Scanner hardened → **3 failures** (Z7-F-03) → fixed → 30/30. New hit-test check → **1 failure** (Z7-F-04) → fixed → 31/31 |
| 6 | Volume bench | **Timed out**: 100 k rows plus accumulated multi-GB temp databases (Z7-F-06), then a child-process close race in the bench. Fixed in the bench; completed |
| 7 | Volume bench after Z7-F-05 | Analytics 2,154 → 404 → 293 ms (two iterations) |
| 8 | Final verification at fingerprint `a345a848…` | All rows of §2 |
