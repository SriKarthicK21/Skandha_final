# SKANDA ZTNA — Measured SLO Report

| Field | Value |
|:--|:--|
| Measured | 2026-11-12T12:27Z |
| Hardware | AMD Ryzen 5 7530U, 2 vCPU, 4 GB (local Linux VM), Node v22.23.4, SQLite via `node:sqlite` |
| Harness | `npx tsx tests/ztna-load.bench.ts` (raw output reproduced below) |
| Live view | `GET /api/v1/ztna/slo?windowHours=24` and the "Measured latency SLOs" panel on the Command Center overview |

## 1. What is measured and how

All values are percentiles of **recorded timestamps** (`ztna_decisions.evaluation_duration_ms`, `ztna_enforcement_actions.eventReceivedAt / decidedAt / requestedAt / confirmedAt`). If a window has no samples the API returns `null` and status `NO_DATA`; nothing is estimated.

| Metric | Definition |
|:--|:--|
| `pdpEvaluation` | PDP evaluation time inside `evaluateAccess` (excludes the ledger write) |
| `eventToDecision` | signed event received → CAE decided the action |
| `eventToEnforcementRequest` | event received → enforcement command recorded |
| `eventToConfirmation` | event received → provider confirmation (CONFIRMED actions only) |

## 2. Results

> **Important:** the event-path numbers below were produced with an in-process **test-double provider** (no network, instant confirmation). They prove the instrumentation and SKANDA-side overhead only. **They are not pilot evidence.** Real provider latency is BLOCKED on P0 item 3 (pilot provider not selected).

| Metric | p50 | p95 | p99 | Proposed target (p95) | Status |
|:--|--:|--:|--:|--:|:--|
| PDP evaluation (no ledger write), 100 published rules | 0.63 ms | 1.53 ms | 2.93 ms | 25 ms | MET |
| PDP `/evaluate` incl. synchronous ledger write | 3.25 ms | **35.13 ms** | 49.64 ms | 25 ms | **BREACHED** (see 3) |
| `pdpEvaluation` as reported by `/slo` | 0.98 ms | 1.71 ms | — | 25 ms | MET |
| Event → decision (test double) | 1 ms | 3 ms | — | 1 000 ms | MET (not pilot evidence) |
| Event → enforcement request (test double) | 1 ms | 3 ms | — | 2 000 ms | MET (not pilot evidence) |
| Event → confirmation (test double) | 1 ms | 4 ms | — | 60 000 ms | MET (not pilot evidence) |
| Event pipeline end-to-end (verify → persist → outbox → CAE → enforce) | 1.67 ms | 6.25 ms | 30.91 ms | — | informational |
| Event → confirmation, **real provider** | — | — | — | 60 000 ms | **BLOCKED** (no provider) |

Throughput on this hardware: 1 259 evaluations/s without ledger write; 152/s including the synchronous SQLite write.

## 3. Findings

1. The decision API's tail latency is dominated by the synchronous SQLite insert of the decision record (record now includes the full trace). p95 35 ms exceeds the proposed 25 ms target on a 2-vCPU laptop VM. Options: asynchronous/batched ledger writes via the outbox, or a trace size cap. Not changed in this session (needs a design decision: write-ahead durability vs latency).
2. Millisecond resolution of ISO timestamps limits event-path precision to 1 ms.
3. Targets are **proposed** (ADR R-02 stated p95 < 25 ms for the PDP; the event-path targets are new). Please confirm or replace them.

## 4. Raw benchmark output

```json
{
  "pdpNoWrite": { "evaluations": 5000, "p50Ms": 0.631, "p95Ms": 1.531, "p99Ms": 2.926, "throughputPerSec": 1259 },
  "pdpWithLedgerWrite": { "evaluations": 5000, "p50Ms": 3.252, "p95Ms": 35.134, "p99Ms": 49.635, "throughputPerSec": 152 },
  "eventPipelineEndToEnd": { "events": 500, "p50Ms": 1.67, "p95Ms": 6.249, "p99Ms": 30.91 },
  "slo": [
    { "metric": "pdpEvaluation", "providerType": "ALL", "samples": 500, "p50Ms": 0.98, "p95Ms": 1.707, "targetP95Ms": 25, "status": "MET" },
    { "metric": "eventToDecision", "providerType": "TWINGATE (test double)", "samples": 500, "p50Ms": 1, "p95Ms": 3, "targetP95Ms": 1000, "status": "MET" },
    { "metric": "eventToEnforcementRequest", "providerType": "TWINGATE (test double)", "samples": 500, "p50Ms": 1, "p95Ms": 3, "targetP95Ms": 2000, "status": "MET" },
    { "metric": "eventToConfirmation", "providerType": "TWINGATE (test double)", "samples": 500, "p50Ms": 1, "p95Ms": 4, "targetP95Ms": 60000, "status": "MET" }
  ]
}
```
