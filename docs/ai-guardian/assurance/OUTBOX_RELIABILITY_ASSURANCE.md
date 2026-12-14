# SKANDA ENTERPRISE AI GUARDIAN – OUTBOX & DELIVERY RELIABILITY ASSURANCE
## Priority Queueing Architecture, Bounded Capacity Eviction, and Acknowledgment Reconciliation

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-9)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:39:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Outbox Queue Architecture & Priority Tiering

The extension telemetry outbox (`ExtensionTelemetryOutbox`) buffers events generated offline or during network latency.
Events are assigned numerical priority tiers ($1 = \text{highest}, 9 = \text{lowest}$):

```
+-----------------------------------------------------------------------------------------+
|                                  OUTBOX PRIORITY TIERS                                  |
+-----------------------------------------------------------------------------------------+
|  Tier 1: SECURITY_ANOMALY_* (Tamper, Clock, Integrity)         [Priority: 1] (Immune)   |
|  Tier 2: DLP_VIOLATION_BLOCKED, AI_TOOL_BLOCKED                [Priority: 2] (High)     |
|  Tier 3: DLP_VIOLATION_WARNED, DLP_REDACTED                    [Priority: 3]            |
|  Tier 4: DLP_VIOLATION_CONFIRMED                               [Priority: 4]            |
|  Tier 5: POLICY_ACTIVATED                                      [Priority: 5]            |
|  Tier 6: POLICY_EVALUATED                                      [Priority: 6]            |
|  Tier 7: AI_TOOL_DETECTED                                      [Priority: 7]            |
|  Tier 8: POLICY_FETCH, EXTENSION_STARTUP                       [Priority: 8]            |
|  Tier 9: HEARTBEAT_TELEMETRY, Info Diagnostics                 [Priority: 9] (Evict 1st)|
+-----------------------------------------------------------------------------------------+
```

---

## 2. Bounded Capacity & Eviction Algorithm

To guarantee that offline buffering cannot exhaust browser storage quotas or degrade browser performance:
- **Maximum Event Capacity:** 1,000 records.
- **Eviction Protocol:**
  - When an event is enqueued and `queue.length >= 1000`, the outbox executes priority-based eviction.
  - The queue is sorted by priority descending (priority 9 first) and queued timestamp ascending (oldest first).
  - The lowest-priority record is evicted, and `dropCount` is incremented.
- **Preservation Invariant:**
  - Critical security events (`SECURITY_ANOMALY_*`, `DLP_VIOLATION_BLOCKED`) are **never evicted** to make room for telemetry heartbeats or audit events.
  - Empirical verification confirmed: filling the queue to 1,000 heartbeats and enqueuing a BLOCK event evicts 1 heartbeat and retains the BLOCK event at index 0.

---

## 3. Acknowledgment Reconciliation & Heartbeat Boundary

### 3.1 Acknowledgment Reconciliation
When the ingestion gateway responds to `POST /events/batch`:
- Events marked `ACCEPTED` or `DUPLICATE` are permanently purged from the queue via `removeAcknowledged()`.
- Events marked `REJECTED` (e.g. `PRIVACY_VIOLATION`, `IDEMPOTENCY_CONFLICT`) are purged from the queue and logged locally to prevent infinite retry storms.
- Unreachable/network failures increment the `attempts` counter for exponential backoff retry.

### 3.2 Heartbeat Boundary Clarification (DEC-INC3.1-02)
- **Device Liveness Heartbeat:** Dedicated endpoint `POST /api/v1/ai-guardian/device/heartbeat` manages cryptographic device liveness, token renewal, and server status.
- **Telemetry Heartbeat:** Event type `HEARTBEAT_TELEMETRY` is an optional lowest-priority telemetry event indicating sensor activity.
- **Clarification:** Telemetry ingestion is NOT a device heartbeat channel. Extensions maintain distinct cycles for device liveness versus security event ingestion.
