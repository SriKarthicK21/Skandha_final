# ADR-009 — Retention and deletion

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposed** |
| Decision owner | KarthicK |
| Implements | D6, G-15 (finding) |
| Affects | `05-data-model.md` §2, §3.6–§3.9; Gate 3d |

## Context

Privacy rule 5 and D6 require that prompt-derived data does not outlive its purpose, and that content is not stored at all by default. Today there is no retention mechanism of any kind:

- No scheduled purge or retention job: a search for purge/retention logic in `server/` returned document text and UI copy only — **"Not found in repository"** for an executable retention job.
- The event-like stores that do exist keep everything: `monitoring_signals` retains the full payload (`server/db/migrations/007_live_monitoring_pipeline.sql:82-118`), and `LiveMonitoringPipeline.ts:349` sets `rawPayloadPreserved: true`.
- The audit ledger is append-only with triggers preventing UPDATE/DELETE (`server/services/audit/DurableAuditLedger.ts:33-36`) — correct for audit, and **not** a place to put event data that must expire.

Two different things must not be confused:

1. **Audit evidence** — append-only, hash-chained, kept for the audit period. Deleting it would be the vulnerability, not the fix.
2. **Operational event metadata** — useful for a short window, then a liability.

## Options

### (a) Class-based retention with a scheduled, tenant-scoped deletion job, legal hold honoured — **chosen**

Pros: one mechanism for every `aig_` table; classes are a column, so "should this exist" is queryable; legal hold is explicit; counts-only audit entries satisfy auditability without retaining the data.

Cons: deletion is irreversible, so a bug is destructive; needs careful dry-run and monitoring.

### (b) Unbounded retention with manual purge

Pros: simplest.

Cons: violates the privacy rule outright; makes D6 meaningless. Rejected.

### (c) TTL on the storage layer only

Pros: less application code.

Cons: no legal-hold concept; no per-tenant control; no audit of what was deleted; not available on the SQLite test backend. Rejected.

## Decision

1. **Retention classes** as defined in `05-data-model.md` §2: `RC0_NONE` (content never stored), `RC1_EVENT_90D`, `RC2_CASE_365D`, `RC3_CONFIG_7Y`, `RC4_INTEGRATION`, `RC5_LEDGER`.
2. **Content is class RC0 by construction:** no `aig_` column can hold a prompt, completion, file body or credential. `redacted_snippet` (≤ 160 chars, matched value removed) is the only content-shaped field and it is `RC1`.
3. **Every row that expires carries `retention_class` and `retention_until`.** The retention job deletes where `retention_until < NOW() AND legal_hold = false`.
4. **Legal hold blocks deletion** and is settable only with `ai_guardian.investigate`; a held record is reported by the job as held, never silently skipped.
5. **Per tenant, per batch, one audit event with counts only** — no record identifiers of deleted content, no content. A run that deletes 0 rows still writes a run entry, so a *missing* run is detectable (threat T-35).
6. **Monitoring:** a run older than 48 h raises an operational signal. Silence must be interpretable as failure.
7. **Case records** (`aig_exceptions`, `aig_reveal_requests`) run on their own clock from `closed_at` (365 days), so an open case is never truncated mid-investigation.
8. **Key destruction** (`RC4`): 90 days after an integration is disabled, the wrapped key material is destroyed. The row remains for audit; verification with that key fails afterwards.
9. **Anonymisation at the end of `RC3`:** actor emails are pseudonymised while the configuration history row is retained, because policy history is evidence.
10. **The job is a job in the shared runner (ADR-006)**, tenant-scoped, with a dry-run mode used by tests.

## Consequences

- Positive: D6 becomes enforceable and provable; the privacy claim on the transparency page is backed by a mechanism; content cannot quietly accumulate because there is no column for it.
- Negative: deletion is destructive and depends on correct `retention_until` computation — an off-by-one deletes early. Mitigations: dry-run in every test, a first production run that reports counts before deleting, and per-tenant opt-in for the automatic mode.
- Neutral: RC3 and RC5 rows are retained by design and will grow; partitioning is noted in `05-data-model.md` as a future step.

## New dependencies

**None.**

## Verification

`07-test-plan.md` RET-01…RET-06 and PRIV-01/PRIV-02/PRIV-09.
