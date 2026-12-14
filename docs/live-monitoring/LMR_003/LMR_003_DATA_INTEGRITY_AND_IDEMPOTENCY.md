# SKANDA ENTERPRISE GRC PLATFORM
## LIVE MONITORING & CONTINUOUS COMPLIANCE
### LMR-003: DATA INTEGRITY, IDEMPOTENCY & GATE S SCHEMA SPECIFICATION

**Document Reference:** SKANDA-LMR-003-IDP-001  
**Execution Reference:** SKANDA-LMR-003 (Stage LMR-003B)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Scope Boundary:** `LM_NATIVE` implemented / Gate S text proposed  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. IDEMPOTENCY ARCHITECTURE & TAMPER DEFENSE

In multi-tenant cloud monitoring, events are routinely delivered multiple times due to connector polling overlaps, network retries, or webhook re-deliveries.

### 1.1 Natural Event Idempotency Key
The idempotency key is derived deterministically from the natural event occurrence:

$$\text{Key} = \text{tenant\_id} \parallel \text{connector\_id} \parallel \text{provider\_event\_id} \parallel \text{provider\_event\_type} \parallel \text{resource\_ref} \parallel \text{source\_observed\_at}$$

### 1.2 Two-Dimensional Idempotency Evaluation Matrix

| Inbound Key State | Inbound Payload SHA-256 vs Existing Record | Pipeline Action | Status Code / Enum | Justification & Guarantee |
|---|---|---|---|---|
| **New Key** | N/A (no collision) | Persist & Enqueue Job | `200` / `QUEUED` | Brand new unique observation; advances state. |
| **Existing Key** | **Identical** (`hash1 == hash2`) | Suppress Duplicate | `200` / `DUPLICATE_SUPPRESSED` | Idempotent re-delivery. Event count is NOT inflated. |
| **Existing Key** | **Conflicting** (`hash1 != hash2`) | Reject Malformed / Tamper | `422` / `REJECTED_MALFORMED` | Payload conflict indicates tampering or data corruption. |

This logic was implemented in `LiveMonitoringPipeline.ts` and `signalNormalization.ts`, and verified in `tests/live-monitoring-data-integrity.test.ts` (Group 2, Tests 1–2).

---

## 2. TRANSACTION BOUNDARIES & WORKER QUEUE SEMANTICS

1. **Ingest Phase Boundary:** Individual event ingestion runs in a per-event transaction. If validation or persistence fails, the event fails cleanly without affecting adjacent batch items.
2. **Worker Queue Processing:** Batch jobs (`POST /jobs/process`) claim up to $N$ queued records using optimistic concurrency locks (`claimedAt`, `claimExpiresAt`).
3. **Dead-Letter Handling:** After 5 failed retry attempts with exponential backoff, failed jobs transition to `monitoring_dead_letters`. The dead letter contains error context, stack trace, and original signal reference, allowing authorized operators to replay via `POST /dead-letters/:id/replay`.

---

## 3. GATE S: PROPOSED ADDITIVE SCHEMA MIGRATION (PROPOSAL TEXT)

Per Section 2.4 and Section 6.3 of the LMR-003 directive:
- **No physical migration file has been numbered or placed in `server/db/migrations/`**, because migration numbering across programmes is a governed decision reserved for the designated migration owner.
- The proposed schema enhancement below is provided strictly as textual specification.

### 3.1 Proposed Migration Text (`0XX_live_monitoring_integrity_gate_s.sql`)

```sql
-- ============================================================================
-- PROPOSED SCHEMA MIGRATION: LIVE MONITORING DATA INTEGRITY & IDEMPOTENCY
-- Reference: SKANDA-LMR-003 Gate S (PROPOSED TEXT ONLY - DO NOT RUN DIRECTLY)
-- ============================================================================

-- 1. Ensure composite unique constraint on monitoring_signals
CREATE UNIQUE INDEX IF NOT EXISTS uq_monitoring_signals_tenant_idempotency
ON monitoring_signals (tenant_id, idempotency_key);

-- 2. Add payload SHA-256 column if not present for tamper detection
ALTER TABLE monitoring_signals
ADD COLUMN IF NOT EXISTS source_event_sha256 TEXT;

-- 3. Add composite tenant index for fast time-series queries
CREATE INDEX IF NOT EXISTS idx_monitoring_signals_tenant_ingested
ON monitoring_signals (tenant_id, ingested_at DESC);

-- 4. Ensure dead-letter table carries correlation and error classification
CREATE TABLE IF NOT EXISTS monitoring_dead_letters (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    signal_id TEXT NOT NULL,
    job_id TEXT NOT NULL,
    error_message TEXT NOT NULL,
    error_stack TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    dead_lettered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    replayed_at TIMESTAMP WITH TIME ZONE,
    replayed_by TEXT,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_monitoring_dead_letters_tenant
ON monitoring_dead_letters (tenant_id, dead_lettered_at DESC);
```

### 3.2 Rollback & Recovery Strategy
- **Point of No Return:** Once live telemetry has been ingested against the composite unique constraint, rolling back by dropping the index carries no data loss risk, as all changes are purely additive.
- **Recovery Preference:** If an index conflict occurs, the writer should be throttled or disabled, followed by forward-fixing the idempotency key computation rather than rolling back migrations.
