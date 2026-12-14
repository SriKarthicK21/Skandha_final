# SKANDA ENTERPRISE PRODUCT ASSURANCE — Performance & Resilience Test Report (Phase 8)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P8-PERF` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §13) |
| **Execution Artifact** | [p8_performance_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p8-performance/p8_performance_results.json) |
| **Runtime Environment** | Node.js `v26.13.0`, single-process Windows sandbox, `:memory:` `node:sqlite` |
| **Date (IST)** | `2026-12-02T17:16:00+05:30` |

> **IMPORTANT REPRESENTATIVENESS DISCLAIMER (`[FACT]`):** These benchmarks measure CPU-bound micro-latencies in single-process Node and `:memory:` SQLite. They are **non-representative of multi-node production latency** involving Chrome extension IPC/DOM extraction, TLS handshakes, Azure Key Vault KMS hops, PostgreSQL RLS evaluation, or external LLM API round-trips (`PRQ-01`, `PRQ-02`, `PRQ-09`).

---

## 1. Measured Micro-Benchmarks & Concurrency Bursts (`[FACT]`)

| Benchmark | Sample Size (`N`) | `min (ms)` | `p50 (ms)` | `p95 (ms)` | `p99 (ms)` | `max (ms)` | Throughput (`ops/s`) | Notes |
|---|---|---|---|---|---|---|---|---|
| **Extension Regex DLP (`scanText` + `redactText`, ~100 B prompt)** | `1,000` | `0.008` | **`0.011`** | **`0.028`** | **`0.046`** | `1.360` | **`68,191`** | Sub-millisecond regex scan (note Phase 1 `59.26%` recall accuracy gap). |
| **Extension Regex DLP (`32 KB` large prompt)** | `200` | `0.641` | **`0.706`** | **`0.959`** | **`1.645`** | `4.430` | **`1,307`** | Linear CPU scaling; <`2 ms` p99 on `32 KB` text without browser UI frame blocking. |
| **`PolicyCompiler.normalizeRules` (`25` rules)** | `500` | `0.010` | **`0.027`** | **`0.060`** | **`0.096`** | `3.574` | **`27,247`** | Fast deterministic normalization on valid rules. |
| **End-to-End `PolicyService` ECDSA P-256 Sign + `ExtensionSignatureVerifier` Verify** | `50` | `0.928` | **`1.314`** | **`2.849`** | **`7.426`** | `15.658` | **`537`** | Includes draft creation, SoD approval, JWS sign & WebCrypto P-256 verification. |
| **`TelemetryIngestionService.processBatch` (`10` events/batch, `:memory:` savepoints)** | `100` *(1,000 events)* | `0.119` | **`0.138`** | **`0.279`** | **`0.299`** | `1.035` | **`5,984`** batches/s | **`totalEventsPersisted: 0`**: synthetic `event_type: 'PROMPT_BLOCKED'` tripped `TelemetryPrivacyGuard` rollback on every item — measures validation + SQLite `SAVEPOINT`/`ROLLBACK` overhead cleanly. |
| **`OutboundDataProtection` 200-Concurrent Burst** | `200` parallel | — | — | — | — | Total `3.35 ms` | **`59,701`** req/s | Zero concurrency lockups under 200 simultaneous Node promises. |

---

## 2. Resilience & Failure Injection Findings (`[FACT]`)

| Failure Mode Tested / Observed | Behaviour Observed | Verdict |
|---|---|---|
| **`ProviderRouter` External Provider Timeout (`FakeProvider.setTimeout(true)`)** | Throws `SkandaAIError('TIMEOUT')` cleanly and invokes `QuotaManager.reconcile(tenantId, estimated, 0)` | **`PASS`** |
| **Audit Sink Outage (`OutboundDataProtection`, Phase 2 `SEC-AI-02`)** | Aborts outbound AI transmission before egress when audit write fails | **`PASS`** |
| **Extension `contenteditable` `writeBackText` Missing `InputEvent` (Phase 1)** | Mutates DOM partially **then catches missing constructor and returns `false`** instead of pre-flight check | **`FAIL` (`AIA-FND-004`)** |
| **`PolicyCompiler` Malformed Rule Missing `.name` (Phase 1)** | Crashes uncaught `TypeError` instead of clean validation rejection | **`FAIL` (`AIA-FND-006`)** |
| **Backend Policy & Telemetry HTTP Routes (`ESC-AIA-P0-03`, Phase 2)** | **100% connection hang (`599`)** on `5/5` routes due to uninvoked `authenticateDevice` factory (connection exhaustion risk under real client retries!) | **`CRITICAL FAIL` (`ESC-AIA-P0-03`)** |
| **Process Restart Durability (`ESC-AIA-P0-01`, `ESC-AIA-P0-02`)** | Wipes all ISO/IEC 42001 tenant data, `CryptographicWormLedger` chain, `LocalKeyProvider` keys, & fallback DPoP replay map | **`CRITICAL FAIL` (Volatile RAM)** |
| **Distributed PG / KMS / Multi-Tab Browser Extension Memory Growth** | Cannot run in sandbox (`psql`/Azure KMS/Playwright absent) | **`BLOCKED_BY_ENVIRONMENT`** |
