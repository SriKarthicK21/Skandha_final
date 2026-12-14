# SKANDA AI GUARDIAN — D11: Production Operations and Reliability Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D15` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D11 — Production Operations and Reliability` (Deliverable #15) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope & Runtime Reality (`FACT` + `NOT MEASURED`)
Evaluates scalability, queuing, latency, DB connection pooling, failover, DR, observability, alerting, and runbooks solely from repository code and configuration (`§7 D11`). Per Directive §2.2, **runtime throughput, concurrent scale, and DB failover latency are `NOT MEASURED`**.

---

## 2. Reliability & Scalability Findings from Code (`FACT`, `EVD-011`, `EVD-016`)
- **Single-Node In-Memory Locks & Keys:** `ActivationLockGuard` (`activationLock.ts:76-80` in `server.ts`), `DeviceHeartbeatService` write-coalescing cache (`heartbeatService.ts:27`), `DeviceTokenService` `LocalKeyProvider` (`tokenService.ts:33`) & `memoryReplayCache` (`line 20`), and `AiGuardianPersistenceService` (`store` Map) ALL keep critical state in single-process Node RAM when PostgreSQL is not wired (`AIG-FND-002`, `004`, `005`, `019`). Horizontal autoscaling across 2+ pods immediately breaks tokens, replay tracking, lock state, and coalescing!
- **Database Bottleneck:** `telemetryRoutes.ts` & `ingestionService.ts` execute synchronous blocking SQLite (`db.exec('SAVEPOINT ...')` + row-by-row `INSERT`) on the Express event-loop thread (`AIG-FND-016`). Zero `pg.Pool` async batching (`PostgresConnectionManager.ts`) is connected to AI Guardian.
- **No Rate Limiting or DLQ:** `telemetryValidationMiddleware.ts` bounds single request size (`<= 256 KB`, `<= 50` events) ONLY; zero per-device or per-tenant requests/min rate limiter, zero dead-letter table/queue, and volatile RAM queue in `extension/lib/telemetry/outbox.ts` (`AIG-FND-013`, `016`).
- **Extension Performance:** T2 evaluation of `extension/lib/detectors.ts` over 26 short strings executed in `4.162 ms` total (`EVD-012`); however large 2MB plain-text attachments, regex backtracking behaviour under adversarial input (`ReDoS`), and DOM `MutationObserver`/listener overhead inside real Chrome SPAs remain **`NOT MEASURED`**.
- **DR, Backups, Metrics & Runbooks:** Zero retention/TTL purge cron (`aig_telemetry_events`, `aig_device_dpop_replays`), zero Prometheus/OpenTelemetry metrics (`ingestion_accepted_total`, `dpop_failures_total`, `dlp_latency_ms`), zero backup-restore scripts for AIG tables, and zero compromise/key-rotation/incident runbooks (`AIG-FND-024`). Note: `server.ts:205-223` provides generic platform `/health/live` & `/health/ready`, which do **not** probe KMS health or AIG schema health.

---

## 3. Proposed Enterprise SLOs (Clearly Labelled as Proposals — `RECOMMENDATION`)

| SLO Metric | Proposed Target | Measurement Method |
|---|---|---|
| Telemetry & Policy API Availability | **99.9%** monthly (excluding scheduled maintenance) | Synthetic DPoP health probe + HTTP 5xx ratio excluding valid 401/423/429 |
| Telemetry Batch Ingestion Latency (API Server) | `p95 <= 150 ms` · `p99 <= 400 ms` | Server-side histogram per `/events/batch` (`<= 50` events) |
| Extension On-Device DLP Scan Latency | `p95 <= 15 ms` · `p99 <= 50 ms` (prompt `< 16 KB`) | Extension Class C diagnostic timing telemetry |
| End-to-End Ingestion -> Incident/Alert Latency | `p95 <= 15 s` (`BLOCK`/Critical) · `<= 60 s` (Standard) | Timestamp delta (`event.timestamp` vs `CAPA`/`alert.created_at`) |
| Telemetry Event-Loss Tolerance | **`<= 0.01%`** for `BLOCK`/`ANOMALY` (prioritised durable IndexedDB outbox -> DLQ) | Outbox sequence gap monitoring + DLQ drain rate |
| Database / State RPO | `<= 5 minutes` (PostgreSQL WAL continuous archiving) | Managed PG WAL lag telemetry |
| Service Recovery Time Objective (RTO) | `<= 30 minutes` (regional pod & PG failover) | Automated DR restore drill verification |
| Max Sustained Ingestion Capacity | Baseline `>= 500 events/sec` (`100k` enrolled devices scaled cleanly via PG partitioning) | K6/Artillery T3 staging benchmark |

---

## 4. Illustrative Capacity & Storage Sizing Model (`ASM-04`)

Using the required formula: **`Throughput = Devices × Interactions/Device/Hr × Peak Factor / 3600`**, under `ASM-04` mid-enterprise baseline (`5,000` enrolled devices per large tenant, `30` AI prompt interactions/device/hour, peak burst factor `3×`, average Class B metadata payload `1.2 KB` JSON + `~0.8 KB` index/dedup overhead = `2.0 KB/event` stored):
- **Average Rate:** `(5,000 × 30) / 3600` = **`41.7 events/sec`** (`3.6M events/day` for `24h` flat, or `~1.2M events/8h` workday assuming ~8 active work hours -> `150k/hr × 8 = 1.2M/day`).
- **Peak Burst Rate (`3×`):** `41.7 × 3` = **`125.0 events/sec`** per 5,000-device tenant (`~150 KB/sec` compressed ingress; ~2.5 batch POSTs/sec at 50 events/batch, OR ~125 req/sec if low-latency 1-event flush used for immediate `BLOCK` alerts!).
- **Storage Growth (`1.2M workday events/day × 2.0 KB`):** **`~2.4 GB / day`** -> **`~72 GB / 30 days`** -> **`~876 GB / year`** per 5,000-device tenant before compression/partition drop (plus DPoP `jti` replay churn of ~1 row per poll/batch -> MUST use short TTL `2h` partitioned/unlogged prune or Redis to avoid bloat!).
- *Notice:* Scaling across 20 enterprise tenants (`100,000` devices) requires `2,500 events/sec` peak and `~48 GB/day` — **completely unachievable on single-node SQLite (`WAL` write lock saturates)**. Requires PostgreSQL range-partitioned `aig_telemetry_events` (`monthly/weekly DROP PARTITION` retention) + Redis/PG rate limiters.

---

## 5. Findings (`AIG-FND-*`), Gaps (`AIG-GAP-*`) & Domain Maturity
- **Linked Findings & Gaps:** `AIG-FND-013`, `AIG-FND-016`, `AIG-FND-024` -> Gap **`AIG-GAP-019`**, **`AIG-GAP-024`**.
- **Required Tests:** Stage T3 isolated load test (`125+` to `2,500` events/sec across partitioned PostgreSQL), ReDoS fuzz test on detector regexes with 2MB payloads, PG failover & backup-restore timing drill, and automated TTL partition drop verification.
- **Domain Maturity:** Raw Assessed Level **0 (Not Implemented)** (zero PG async ingestion, zero rate limits/DLQ, single-process RAM locks, zero observability/SLOs/runbooks, runtime performance `NOT MEASURED`). -> **Final Maturity: Level 0**.
- **Open Questions:** `OQ-05` (target customer fleet sizes, RTO/RPO SLA tier commitments, and retention windows).
