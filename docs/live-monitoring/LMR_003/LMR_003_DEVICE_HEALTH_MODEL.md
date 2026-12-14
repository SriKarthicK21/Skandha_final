# SKANDA ENTERPRISE GRC PLATFORM
## LIVE MONITORING & CONTINUOUS COMPLIANCE
### LMR-003: DEVICE HEALTH & FRESHNESS SPECIFICATION

**Document Reference:** SKANDA-LMR-003-DEV-001  
**Execution Reference:** SKANDA-LMR-003 (Stage LMR-003C)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Scope Boundary:** `LM_NATIVE` active / `AIG_DEPENDENT` aligned  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. CANONICAL DEVICE STATE RECONCILIATION

The Live Monitoring engine maps the six device operational states onto existing platform constructs without introducing parallel state machines:

| Brief State | Existing Canonical Model State | Definition & Transition Trigger | UI Representation | Protection Claim Permitted? |
|---|---|---|---|---|
| **ACTIVE** | `HEALTHY` / `MONITORING_ACTIVE` | Heartbeat received within $1.0 \times$ configured threshold. | Green Badge (`Active`) | **YES** (Monitored & Reporting) |
| **STALE** | `DEGRADED` / `STALE` | Heartbeat elapsed between $1.0 \times$ and $2.0 \times$ threshold. | Amber Badge (`Stale`) | **NO** (Evidence Expired) |
| **OFFLINE** | `DISCONNECTED` / `OFFLINE` | Heartbeat elapsed $> 2.0 \times$ threshold. | Slate Badge (`Offline`) | **NO** (Not Reporting) |
| **DISABLED**| `DISABLED` | Administratively paused by tenant admin. | Gray Badge (`Disabled`) | **NO** (Intentionally Disabled) |
| **REVOKED** | `REVOKED` | Enrollment certificate or token revoked. | Red Badge (`Revoked`) | **NO** (Access Terminated) |
| **UNKNOWN** | `UNKNOWN` | Newly enrolled device, zero telemetry received. | Purple Badge (`Unknown`) | **NO** (Cannot Verify State) |

---

## 2. FRESHNESS THRESHOLD & HEARTBEAT CONFIGURATION

1. **Heartbeat Interval ($H$):** Configured per integration / connector (default: 900 seconds / 15 minutes).
2. **Freshness Threshold ($T_{fresh}$):** Evaluated as a configurable multiple of the heartbeat interval:
   $$T_{fresh} = 2.0 \times H \quad (\text{Default: } 1800 \text{ seconds / 30 minutes})$$
3. **Stale Sweep Operation:** Triggered periodically or on demand via `POST /api/v1/live-monitoring/freshness/sweep`. When the delta between `now()` and `lastObservedAt` exceeds $T_{fresh}$, the control state transitions to `STALE`, and an explicit drift record is logged.

---

## 3. NON-REPORTING TRUTHFULNESS STANDARD

In strict accordance with Section 7.3 and Section 15.5 of the directive:

> **An offline, stale, revoked or non-reporting device is NEVER shown as protected or monitored.**  
> **A missing heartbeat never means absence of activity.**

When a device is in `STALE`, `OFFLINE`, or `UNKNOWN` state:
- The UI displays: `"Not reporting since [lastObservedAt]"` with the human-readable relative time and exact UTC timestamp.
- The device count is subtracted from the "Protected Endpoints" total and added to "Unmonitored / Stale Devices".
- The system prevents any security claim or compliance assertion for time intervals where telemetry was missing.
