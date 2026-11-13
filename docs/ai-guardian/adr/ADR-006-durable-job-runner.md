# ADR-006 — Durable job runner

| Field | Value |
|---|---|
| Status | **Proposed** |
| Date | 2026-11-13 |
| Decision owner | KarthicK |
| Implements | G-12 (finding) |
| Affects | Gate 3d; `06-api-contracts.md` §5 (enqueue-and-return) |

## Context

Classification, correlation and retention must not run on the request path, and a job must not be lost when the process restarts. Today jobs run inline:

- `server/liveMonitoringRoutes.ts:307` — ingest handler calls `processPendingJobs(tenantId, 10)` before responding.
- `:323` — `/jobs/process` processes up to 25 jobs synchronously in the HTTP handler.
- `:426` — reconciliation enqueues then immediately processes 5 jobs inline.
- `:556` — connector collection processes 25 jobs inline.

A durable store exists and is well shaped: `monitoring_jobs` with `status`, `attempt_count`, `max_attempts`, `next_attempt_at`, `last_error`, `correlation_id` and `UNIQUE(tenant_id, idempotency_key)` (`server/db/migrations/007_live_monitoring_pipeline.sql:120-136`), plus `monitoring_dead_letters` (`:145-163`). Repository access is tenant-scoped through `withTenant` (`server/repositories/LiveMonitoringRepository.ts:575-594`).

What does not exist: a worker loop, a lease/lock so two processes do not claim the same job, per-tenant concurrency limits, or graceful shutdown. The only periodic pattern is `server/services/ztna/ZtnaBackgroundJobs.ts:1-20` — tenant-scoped, `unref()`'d timers with a `SKANDA_ZTNA_JOBS=off` switch.

## Options

### (a) Extend the existing job store and the ZTNA timer pattern into a worker — **chosen**

Pros: reuses a durable, tenant-scoped store that already survives restart; no new infrastructure; the dead-letter/replay mechanics already exist; the `unref()` timer pattern is understood and tested.

Cons: single-process by default; the lease design must be correct for a multi-instance future; adds a loop that must be observable.

### (b) Add a message broker (SQS, Redis queue, Kafka)

Pros: horizontal scale, back-pressure, visibility timeouts.

Cons: a new external dependency and a new operational surface for a system that currently has none; would need its own ADR and approval. Rejected for Gate 3d; revisit when multi-instance deployment is a real requirement.

### (c) Leave processing inline and rely on HTTP retries

Pros: no new code.

Cons: G-12 stays open; a request that times out mid-classification loses work; retention and notifications cannot be scheduled at all. Rejected.

## Decision

1. Build one worker on `monitoring_jobs` (extended additively with `lease_owner`, `lease_expires_at`, `locked_at`), reusing `UNIQUE(tenant_id, idempotency_key)` for exactly-once enqueue.
2. Claim with a **lease**: `UPDATE … SET lease_owner = $worker, lease_expires_at = NOW() + INTERVAL '60 seconds' WHERE id = $id AND (lease_expires_at IS NULL OR lease_expires_at < NOW()) RETURNING *`. An expired lease returns the job to the pool, which also covers a crashed worker.
3. Retry with exponential backoff and jitter, capped by `max_attempts`; on exhaustion, move to `monitoring_dead_letters` with the failure reason and **no content** (AI Guardian jobs carry minimised payloads only).
4. Per-tenant concurrency limit (configurable, default 2 for classification, 1 for retention) so one tenant cannot starve another.
5. Graceful shutdown: stop claiming, finish in-flight leases, release the rest; timers are `unref()`'d, following `ZtnaBackgroundJobs.ts:8-10`.
6. HTTP contracts are unchanged: the four inline call sites move to enqueue-and-return, and their response bodies keep advertising job status rather than a processed result. Where a response currently contains a `processing` summary, it is replaced by `{queued: true, jobId}` in a versioned way — **this is a response-shape change and must be called out in the Gate 3d report**, not slipped in.
7. AI Guardian retention, coverage snapshots and notification delivery run as jobs in the same runner. No second scheduler.

## Consequences

- Positive: work survives restart; back-pressure exists; retention and notifications become possible at all.
- Negative: at-least-once execution means every job handler must be idempotent; the response-shape change at the four sites needs product sign-off.
- Neutral: a single process is the supported deployment for now, stated plainly in the Gate 3d report rather than implied to be distributed.

## New dependencies

**None.**

## Verification

`07-test-plan.md` PERF-04; a restart test (kill the worker mid-lease, restart, assert the job completes exactly once in effect); RET-01…RET-06 for the scheduled jobs.
