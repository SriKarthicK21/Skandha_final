# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING: ALERTING & HEALTH DESIGN
## Alert Rules, State Machine, Incident Escalation, and Continuous Operational Health Monitoring

- **Feature Reference:** `AIG-DLP-RTM-001` (Section 3.5, 4.8, 4.9)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `DESIGN FOR REVIEW, STATUS PROPOSED`
- **Assessor Personas:** Principal Application Security Architect & DevSecOps Lead *(Working personas only; non-authorizing per Section 0.6)*
- **Execution Mode:** `MODE D (Design and Analysis Only)` `[GOVERNANCE_AUDIT]`
- **Repository Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Authoritative Database:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact & Untouched**) `[CODE_VERIFIED]`

---

## 1. Alert Rule Catalog & Sliding-Window Thresholds

Alerts in AI Guardian are objective, rule-based notifications designed to focus security operations without performing individual employee scoring or profiling. Every alert rule operates on sliding time windows:

| Rule ID | Rule Name / Condition | Threshold Window | Default Severity | Aggregation Strategy |
|:---|:---|:---|:---|:---|
| **RTM-ALR-01** | **Immediate Credential Exfiltration Attempt** | Immediate (1 match) | `CRITICAL` | Single alert per unique credential match category per device per hour. |
| **RTM-ALR-02** | **Repeated Blocked Attempts on Endpoint** | $\ge 3$ blocks in 10 minutes | `HIGH` | Coalesces subsequent blocks into `incident_count` during active window. |
| **RTM-ALR-03** | **High-Frequency Sensitive Detections** | $\ge 5$ detections in 30 minutes | `MEDIUM` | Aggregates across categories for the same device; increments counter. |
| **RTM-ALR-04** | **Repeated Inspection Failures** | $\ge 3$ timeouts/errors in 15 mins | `MEDIUM` | Groups parser/timeout failures; flags potential endpoint degradation. |
| **RTM-ALR-05** | **Unauthorized / Revoked Device Activity** | Immediate (1 attempt) | `CRITICAL` | Triggered by authentication failure on a revoked or suspended device ID. |
| **RTM-ALR-06** | **Critical Policy Sync Failure** | Policy outdated by $> 48\text{ hours}$ | `LOW` | Evaluated against `aig_device_registry.acknowledged_policy_version`. |

### Strict Anti-Profiling Guarantee
- Rules count **device-level occurrences within fixed windows**.
- Rules **never** compute a user risk score, never generate an employee rank or percentile, and never establish a behavioral baseline.
- An alert indicates a potential security policy threshold event, **not a confirmation of employee misconduct or compliance breach**.

---

## 2. Alert Lifecycle State Machine

The alert state machine enforces strict role segregation and prevents automated incident escalation:

```
                  +--------------------------------+
                  |              NEW               |
                  +--------------------------------+
                                  |
                   aig:alerts:triage (SOC Analyst)
                                  v
                  +--------------------------------+
                  |          ACKNOWLEDGED          |
                  +--------------------------------+
                                  |
                   aig:alerts:triage (SOC Analyst)
                                  v
                  +--------------------------------+
                  |         INVESTIGATING          |
                  +--------------------------------+
                     /            |              \
                    /             |               \
                   v              v                v
   +--------------------+ +--------------------+ +--------------------+
   | RESOLVED_NO_ACTION | | RESOLVED_REMEDIATED| |ESCALATED_TO_INCID'T|
   +--------------------+ +--------------------+ +--------------------+
```

### State Transition Definitions:
1. **`NEW`:** Alert automatically created by backend threshold engine upon event ingestion.
2. **`ACKNOWLEDGED`:** Analyst has claimed the alert and initiated review.
3. **`INVESTIGATING`:** Active investigation underway. Analyst may inspect event metadata and device health history.
4. **`RESOLVED_NO_ACTION`:** Analyst determines event was a benign false positive or permitted testing activity. Mandatory resolution note required.
5. **`RESOLVED_REMEDIATED`:** Endpoint user was counselled, policy adjusted, or device quarantined. Mandatory remediation note required.
6. **`ESCALATED_TO_INCIDENT`:** Human analyst determines potential exposure requires formal incident handling. Invokes the GRC Incident Management port.

---

## 3. Human Escalation to GRC Incident Management

In strict accordance with Section 4.2 and Section 4.8.3:
1. **No Automatic Incidents:** The threshold engine is strictly forbidden from creating a security incident automatically.
2. **Human Triage Required:** Escalation to an incident is performed exclusively by an authorized analyst via `POST /api/v1/ai-guardian/monitoring/alerts/:id/escalate-to-incident`.
3. **Canonical GRC Port:** The escalation endpoint calls the platform's canonical incident service (`server/services/incidentService.ts` or `governanceFoundationRoutes.ts`), creating an incident entity with:
   - Incident Title: `AI Guardian Security Event [Alert ID]`
   - Source Module: `AI_GUARDIAN_DLP`
   - Classification: `SUSPECTED_DATA_EXPOSURE`
   - Linkage: Bi-directional foreign reference (`linked_incident_id`).
4. **Notification Scope:** Escalations trigger internal in-platform notifications only. Dispatch to external webhooks, PagerDuty, Slack, or email is blocked behind the locked `EXTERNAL_INTEGRATIONS` capability.

---

## 4. Continuous Operational Health Monitoring

Operational monitoring provides real-time visibility into the health of both the backend ingestion infrastructure and the distributed endpoint sensors:

### 4.1 Server-Side Measured Metrics
The backend tracks real-time ingestion health metrics recorded in rolling 1-minute and 5-minute buckets:
- **Ingestion Throughput:** Ingested events per second ($\text{EPS}$).
- **Ingestion Processing Latency:** Time from HTTP request arrival to database commit (Target: $\le 50\text{ ms}$ at p95).
- **Ingestion Rejection Rate:** Percentage of events rejected due to DPoP failure, tenant mismatch, or privacy violations (Target: $< 0.1\%$).
- **Database Write Backlog:** Queue depth of pending batch transactions.

### 4.2 Device-Reported Sensor Health
The extension transmits health and status codes within its periodic heartbeat:
- **Heartbeat Recency:** Timestamp of last successful heartbeat communication.
- **Extension Health Codes (Enumerated):**
  - `HEALTHY`: Extension functioning normally.
  - `DEGRADED_STORAGE`: IndexedDB approaching quota or encountering write errors.
  - `OUTBOX_BACKLOG`: Outbox contains $> 100$ unacknowledged events.
  - `INSPECTION_TIMEOUT`: Local detector execution exceeded the 100 ms timeout on recent prompts.
- **Policy Synchronization State:** `SYNCED`, `OUTDATED`, `VERIFICATION_FAILED`.
- **Outbox Depth Band:** `0-10`, `11-50`, `51-200`, `200+`.

---

## 5. Strict Device Coverage & Offline Reporting Rules

In compliance with Directive `AIG-DLP-RTM-001` Section 4.9:

1. **The Offline Classification Rule:**
   - Any device that is powered down, suspended, disconnected, or whose browser extension is uninstalled/disabled is classified as:
     $$\mathbf{\text{"Not reporting since <timestamp>"}}$$
   - A non-reporting device is **never presented as "protected" or "covered"** in any UI card, metric rollup, or executive report.
2. **Missing Heartbeats are Not Inactive:**
   - Attackers or compromised endpoints can intentionally suppress telemetry.
   - The platform strictly enforces: **"Absence of telemetry is never evidence of absence of activity."**
   - The dashboard displays a dedicated **Coverage Warning Banner** when $> 5\%$ of enrolled devices have failed to report a heartbeat within 60 minutes.
3. **Empty States & Truthfulness:**
   - If zero alerts have fired during a time window, the UI displays: *"No policy alerts triggered during this window"*.
   - The UI **never** renders phrases such as *"100% Secure"*, *"Zero Threat Activity"*, or *"All Systems Safe"*.
