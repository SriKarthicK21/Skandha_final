# SKANDA ENTERPRISE AI GUARDIAN – TELEMETRY INGESTION & DATA INTEGRITY ASSURANCE
## Transactional Savepoint Isolation, Deduplication Consistency, and Concurrency Analysis

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-6)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:36:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Ingestion Transaction & Savepoint Architecture

The telemetry ingestion service processes batches of up to 50 events using savepoint-isolated transactions on SQLite:

```
+---------------------------------------------------------------------------------------------------------+
|                                    SAVEPOINT BATCH ISOLATION FLOW                                       |
+---------------------------------------------------------------------------------------------------------+
|                                                                                                         |
|  [ Inbound Batch Request ] (1 to 50 events)                                                             |
|            |                                                                                            |
|            v                                                                                            |
|  +---------------------------------------------------------------------------------------------------+  |
|  | For each event[i]:                                                                                |  |
|  |   1. Issue SQLite SAVEPOINT `sp_tel_{event_id}_{i}`                                               |  |
|  |   2. Execute TelemetryPrivacyGuard validation                                                     |  |
|  |      [If INVALID]                                                                                 |  |
|  |        --> ROLLBACK TO SAVEPOINT; RELEASE SAVEPOINT                                               |  |
|  |        --> Append to acknowledgments: { status: "REJECTED", error_code: ... }                     |  |
|  |        --> Continue to next event                                                                 |  |
|  |                                                                                                   |  |
|  |   3. Query `aig_telemetry_deduplication` with canonical SHA-256 payload digest                    |  |
|  |      [If DUPLICATE]                                                                               |  |
|  |        --> ROLLBACK TO SAVEPOINT; RELEASE SAVEPOINT                                               |  |
|  |        --> Append to acknowledgments: { status: "DUPLICATE" }                                     |  |
|  |        --> Continue to next event                                                                 |  |
|  |      [If CONFLICT]                                                                                |  |
|  |        --> ROLLBACK TO SAVEPOINT; RELEASE SAVEPOINT                                               |  |
|  |        --> Append to acknowledgments: { status: "REJECTED", error_code: "IDEMPOTENCY_CONFLICT" }  |  |
|  |        --> Continue to next event                                                                 |  |
|  |                                                                                                   |  |
|  |   4. Insert into `aig_telemetry_events` (attestation_level = "SOFTWARE_KEY")                      |  |
|  |   5. Insert into `aig_telemetry_deduplication` (PRIMARY KEY: tenant_id, device_id, event_id)       |  |
|  |   6. Issue SQLite RELEASE SAVEPOINT `sp_tel_{event_id}_{i}`                                       |  |
|  |   7. Append to acknowledgments: { status: "ACCEPTED" }                                            |  |
|  +---------------------------------------------------------------------------------------------------+  |
|            |                                                                                            |
|            v                                                                                            |
|  [ Compute Batch Response ] -> Return HTTP 200 with per-event acknowledgments                           |
|                                                                                                         |
+---------------------------------------------------------------------------------------------------------+
```

---

## 2. Deduplication vs Idempotency Conflict Semantics

The database enforces a composite primary key on `aig_telemetry_deduplication(tenant_id, device_id, event_id)`:

1. **Exact Replay (`status === 'DUPLICATE'`):**
   - If an endpoint resends an event because an earlier network response was lost or timed out, the server computes the canonical SHA-256 payload digest.
   - If the stored digest matches the retransmitted digest, the server returns `{ status: "DUPLICATE" }`.
   - The event is NOT re-inserted into `aig_telemetry_events`, preventing double-counting in security metrics.
   - The endpoint receives this acknowledgment and safely evicts the item from its outbox queue.

2. **Idempotency Conflict (`status === 'REJECTED'`, `code === 'IDEMPOTENCY_CONFLICT'`):**
   - If an attacker or buggy script reuses an existing `event_id` but modifies fields (e.g. changing `action_taken: "BLOCK"` to `action_taken: "ALLOW"`), the digests do not match.
   - The server rejects the event with code `IDEMPOTENCY_CONFLICT`.
   - The conflicting event is rolled back and discarded.

---

## 3. Concurrency & Multi-Process Assurance

Under concurrent submission across multiple processes or tabs:
- SQLite WAL mode allows concurrent readers while serializing write transactions via immediate savepoints.
- The unique primary key constraint guarantees that even under race conditions, **exactly one** record will be inserted as `ACCEPTED`, while all concurrent or subsequent transmissions resolve to `DUPLICATE`.
