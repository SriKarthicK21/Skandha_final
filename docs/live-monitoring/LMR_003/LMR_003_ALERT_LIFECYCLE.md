# SKANDA ENTERPRISE GRC PLATFORM
## LIVE MONITORING & CONTINUOUS COMPLIANCE
### LMR-003: ALERT LIFECYCLE, CORRELATION & AUDIT SPECIFICATION

**Document Reference:** SKANDA-LMR-003-ALT-001  
**Execution Reference:** SKANDA-LMR-003 (Stage LMR-003D)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Scope Boundary:** `LM_NATIVE` implemented / GRC Core integration  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. ALERT LIFECYCLE & FINDS RECONCILIATION

The Live Monitoring engine reconciles monitoring alerts with the core GRC finding register (`findings_capa`). An alert entity does not duplicate the finding entity; rather, active monitoring alerts manifest as deduplicated **Monitoring Finding Links** (`MonitoringFindingLink`).

```mermaid
stateDiagram-v2
    [*] --> OPEN: Rule Evaluates FALSE (Violation Detected)
    OPEN --> ACKNOWLEDGED: Operator Triage / Assignment
    ACKNOWLEDGED --> INVESTIGATING: Active Remediation Work
    INVESTIGATING --> AWAITING_RETEST: Remediation Submitted
    AWAITING_RETEST --> CLOSED_VERIFIED: Observation Confirms Fact Rectified
    AWAITING_RETEST --> REOPENED: Retest Observation Evaluates FALSE
    INVESTIGATING --> CLOSED_UNVERIFIED: Administrative Close (Justified & Audited)
    CLOSED_VERIFIED --> [*]
    CLOSED_UNVERIFIED --> [*]
```

### 1.1 State Transition Definitions

| State Name | Entry Condition | Authorized Actor | Audit Evidence Generated |
|---|---|---|---|
| **OPEN** | Evaluated condition fails compliance rule. | Automatic Engine | State transition & finding entity created. |
| **ACKNOWLEDGED**| Security analyst acknowledges finding receipt. | `CISO`, `CONTROL_OWNER` | User ID, timestamp, and SLA target logged. |
| **INVESTIGATING**| Assigned owner initiates root cause remediation. | Assigned Owner | Work notes and ticket link logged. |
| **AWAITING_RETEST**| Owner reports fix; waiting for provider sync. | Assigned Owner | Transition logged; pending retest flag set. |
| **CLOSED_VERIFIED**| Fresh provider observation confirms rule evaluates TRUE.| Automatic Engine | WORM ledger hash and observation sealed. |
| **CLOSED_UNVERIFIED**| Risk acceptance or administrative override. | `CISO` (`capa.close`) | Required written justification permanently logged. |
| **REOPENED** | Retest fails or new violation observed. | Automatic Engine | Reopen count incremented; alert escalated. |

---

## 2. CORRELATION IDENTIFIERS & SLIDING WINDOW DEDUPLICATION

1. **Correlation Key Structure:**  
   $$\text{CorrelationId} = \text{SHA256}(\text{tenant\_id} \parallel \text{connector\_id} \parallel \text{resource\_ref} \parallel \text{window\_start})$$
   This groups observations across sliding 1-hour windows into a coherent investigation stream, separating distinct interaction IDs from the overarching condition correlation.
2. **Finding Deduplication Key:**  
   $$\text{DedupKey} = \text{tenant\_id} \parallel \text{control\_code} \parallel \text{resource\_ref}$$
   As long as a non-compliant state persists on a specific resource, subsequent incoming violation signals update the existing open finding's `occurrenceCount` and `lastObservedAt` rather than generating duplicate finding records.

---

## 3. SUPPRESSION & AUDIT TRACEABILITY

- **Suppression Controls:** Suppression of noisy or expected alerts requires the `control.manage` permission, is bounded by an explicit expiration timestamp, and requires an auditable justification.
- **Audit View Preservation:** Suppressed alerts are filtered from operational dashboards but **NEVER hidden from the audit trail or historical ledger**.
- **Human-Driven Incident Escalation:** Detections and alerts **NEVER** automatically create GRC incident records. Escalation to the incident register is an explicit, authenticated human action performed via `POST /api/v1/incidents/from-finding`.
