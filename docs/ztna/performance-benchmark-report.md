# Performance Benchmark Report: ZTNA Item 7 (before and after the Z7P-F-11 fix)

- **Status:** LOCAL lab measurement. Report only (no performance targets were supplied).
- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Evidence:** `docs/ztna/evidence/production-assurance/bench/`. The pre-fix set is also in `docs/ztna/P1_I7_PROD/evidence/bench/`.

## 1. Environment

| Item | Value |
|:--|:--|
| CPU | AMD Ryzen 5 7530U, 6 cores / 12 threads, reported clock 2.0 GHz |
| Power and frequency | Windows "Balanced" power scheme (dynamic frequency scaling ON; not pinned) |
| Memory | 14.8 GB |
| OS | Windows 11 Pro 10.0.26200 |
| Runtime | Node v26.13.0 (the repository pins Node 22 LTS; deviation recorded) |
| Engine | SQLite via `node:sqlite` (EXPERIMENTAL; better-sqlite3 failed to load: ABI mismatch). WAL, `synchronous=NORMAL`, `busy_timeout=5000`, `cache_size=-64000`. One disposable database per process. |
| Concurrency | One benchmark process at a time; sequential `await evaluateAccess` |
| Corpus | Item 7's `tests/ztna-decision-latency.bench.ts`: 20 policies × 5 rules, 3 request shapes, decision write included; 200 warm-up evaluations, then N = 2,000 timed evaluations per run |
| Other load | **Not idle.** The user's dev server (`npm run dev` → `tsx server.ts`, PIDs 26164/28816/29188) ran throughout, by the user's decision. Desktop applications were open. The directive's "nothing else running" condition was **not met**. Interleaving controls drift between configurations; it does not remove load. |

## 2. Set 1: before the fix (pre-fix delta L6), recovered

**Configuration:**

- 2 configurations × 10 rounds, order alternating per round.
- **A:** pre-Item-7 baseline (scratch B0 = HEAD + ZTNA port without Item 7 + dependency closure).
- **B:** Item 7 + delta L6, full Item-7 configuration (explanation hook, schema).
- Durable ledger ON in both.

**Recovery:** the original process had exited. All 20 runs were complete and are recovered: `raw.jsonl` SHA-256 `83d80880dd32915d8f2c384415e477ccfd21ab41c238fd925718b09781fa37ed`; script `bench_interleaved.sh` `451d1970…`; bench `5ff899c8…`. Only per-run percentiles were recorded, so there is no pooled per-decision analysis for this set.

| Metric (run-level medians, 10 runs per configuration) | A | B | B vs A | 95% CI (bootstrap, ratio of medians) | Established |
|:--|:-:|:-:|:-:|:-:|:-:|
| p50 | 3.473 ms | 4.521 ms | +30.2% | +23.4 to +48.3% | yes |
| p95 | 36.78 ms | 42.15 ms | +14.6% | +4.5 to +28.1% | yes |
| p99 | 53.07 ms | 55.48 ms | +4.5% | −5.3 to +14.8% | **no** |
| CPU per evaluation | 5.25 ms | 7.46 ms | +42.1% | +33.5 to +59.3% | yes |

## 3. Set 2: after the fix (L7 + platform hook patch), with ledger ON/OFF attribution

**Configuration:**

- 4 configurations × 10 rounds; order rotated per round, so each configuration occupies each position equally.
- A_on / A_off: baseline B0, durable ledger ON / OFF.
- B_on / B_off: L7 + platform patch, full Item-7 configuration, ledger ON / OFF.

**Data:**

- 40 runs, 20,000 per-decision samples per configuration (raw files kept).
- Statistics script `bench2_stats.cjs` (standard library only), seeded bootstrap with 10,000 resamples of paired per-round differences.
- **Exclusion rule, declared before analysis: none.** Extreme outliers (above Q3 + 3·IQR) are counted, not removed.

### 3.1 Pooled per-decision latency (ms; 20,000 samples each, so p99 rests on 200 samples above it)

| Configuration | Mean | Median | p95 | p99 | SD | Min | Max | Extreme outliers |
|:--|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| A_on | 10.213 | 5.705 | 41.865 | 97.760 | 35.877 | 1.968 | 4038.686 | 1,111 (5.6%) |
| B_on | 13.620 | 7.478 | 67.216 | 145.753 | 23.446 | 2.633 | 811.149 | 1,830 (9.2%) |
| A_off | 10.413 | 5.717 | 43.528 | 140.812 | 22.451 | 2.030 | 713.240 | 1,118 (5.6%) |
| B_off | 13.468 | 7.390 | 64.516 | 156.255 | 24.232 | 2.575 | 885.568 | 1,737 (8.7%) |

### 3.2 Run-level dispersion (10 runs each)

| Configuration | Run p50 range (SD) | Run p95 range | CPU ms per evaluation, median (SD) |
|:--|:--|:--|:--|
| A_on | 3.68 – 7.81 (1.43) | 36.7 – 72.9 | 8.50 (1.91) |
| B_on | 5.00 – 9.65 (1.58) | 45.3 – 81.9 | 11.89 (2.26) |
| A_off | 3.63 – 7.98 (1.54) | 37.2 – 76.0 | 8.32 (2.06) |
| B_off | 5.02 – 10.09 (1.81) | 42.8 – 89.6 | 11.74 (2.71) |

Absolute latencies are about 1.6× set 1's. The between-run spread is about 2×. Both reflect host load, which varied during the session. Absolute values are therefore **not comparable across sets**; paired within-round differences are the evidence.

### 3.3 Item 7 overhead after the fix (paired by round, B − A)

| Metric | Ledger | Median difference | 95% CI | Median % | 95% CI % | Established |
|:--|:-:|:-:|:-:|:-:|:-:|:-:|
| p50 | ON | +1.593 ms | [+1.306, +2.008] | +34.3% | [+18.3, +40.3] | yes |
| p50 | OFF | +1.629 ms | [+1.071, +2.754] | +34.9% | [+20.7, +45.2] | yes |
| p95 | ON | +9.446 ms | [+7.644, +13.122] | +19.5% | [+14.1, +23.3] | yes |
| p95 | OFF | +9.758 ms | [+7.023, +14.328] | +17.3% | [+13.1, +24.6] | yes |
| p99 | ON | +37.21 ms | [+8.01, +72.77] | +33.3% | [+8.8, +94.1] | yes (very wide) |
| p99 | OFF | +7.35 ms | [+3.85, +39.34] | +8.3% | [+3.3, +48.2] | yes (wide) |
| CPU per evaluation | ON | +3.188 ms | [+2.890, +3.801] | +41.0% | [+30.8, +54.6] | yes |
| CPU per evaluation | OFF | +3.141 ms | [+2.528, +4.605] | +45.3% | [+33.0, +53.1] | yes |

### 3.4 Durable-ledger attribution (paired, ON − OFF)

| Tree | p50 | p95 | p99 | CPU per evaluation |
|:--|:--|:--|:--|:--|
| Baseline | +0.6% [−7.3, +12.2] | −3.6% [−8.8, +4.2] | −9.5% [−37.6, +38.3] | −1.3% [−8.4, +6.7] |
| Item 7 + fix | −3.0% [−8.0, +2.4] | −3.6% [−9.0, +3.1] | +1.1% [−7.3, +42.3] | −2.3% [−7.4, +3.9] |

**Every interval includes zero, so the ledger's cost is not established at this noise level.** Two explanations are possible:

- In this workload the PDP writes no ledger entry per decision. Item 7's ledger entries are written by the asynchronous explanation build, which shares the event loop and is only partly inside the timed window.
- The host noise exceeds the effect.

Ledger overhead therefore remains **not separable** with this design and environment.

## 4. Before versus after the fix

The fix changes the explanation and replay write path: one transaction instead of two, with the check moved inside it.

| Metric | B vs A before (set 1) | B vs A after (set 2, ledger ON) |
|:--|:--|:--|
| p50 | +30.2% [+23.4, +48.3] | +34.3% [+18.3, +40.3] |
| p95 | +14.6% [+4.5, +28.1] | +19.5% [+14.1, +23.3] |
| CPU per evaluation | +42.1% [+33.5, +59.3] | +41.0% [+30.8, +54.6] |

The intervals overlap on every metric, so **a performance effect of the fix is not established**. The sets were taken under different host load, and set 1 used ratio-of-medians while set 2 used paired differences, so they cannot be differenced directly.

## 5. Limits and recommendation

- Ten paired rounds give intervals of roughly ±10 to 20 points for p50 and p95, and much wider for p99. The p99 claims rest on 200 tail samples per configuration, under heavy outlier load (5–9% extreme).
- The host was not idle, and CPU frequency was not pinned.
- `node:sqlite` is not the production driver (ADR-007), and Node 26 is not the pinned runtime.
- Memory was not measured. No heap or CPU profile was taken in this attempt.
- **No performance targets were supplied, so no compliance claim is made.** The earlier proposal of p95 ≤ 10% overhead would not be met by any measured interval.
- **Recommended:** re-run on an idle host with the dev server stopped, a pinned power plan, the pinned Node 22 runtime and better-sqlite3, ≥ 30 paired rounds, a CPU profile of `evaluateAccess` (trace capture, snapshot digest, JSON serialisation) and a heap snapshot. Add a sustained-load run (≥ 30 minutes) with concurrent API traffic, to measure the Z7-F-05 residual (analytics on the live process).
