# SKANDA AI GUARDIAN – OFFLINE ENFORCEMENT AND FAIL-SAFE MODEL
## Operational Continuity, Embedded Baseline Safeguards, Time Integrity, and Exposure Windows

- **Directive Reference:** `SKANDA-AIG-EXT-INC3-001` (WS-7, WS-8)
- **Classification:** Enterprise Endpoint Security Specification
- **Security Scope:** Autonomous Offline Browser Protection & Tamper Resistance
- **Target Audience:** Security Architects, Reliability Engineers, Extension Developers

---

## 1. Operational Continuity Philosophy

Enterprise endpoints frequently operate outside corporate perimeters or experience network latency, airplane mode, captive portal delays, and server maintenance windows.
The Skanda AI Guardian architecture is designed under an **autonomous endpoint security philosophy**:
1. **Never Fail Open on Unknown AI Domains:** A transient server outage must never leave sensitive organizational data unprotected when employees interact with generative AI platforms.
2. **Never Indefinitely Enforce Obsolete Policies:** An endpoint isolated from policy authorities for an excessive period must degrade to a secure baseline rather than trusting stale rules indefinitely.
3. **Resilient Local Telemetry Buffering:** Security telemetry generated offline must be safely spooled and reliably delivered once connectivity is restored.

---

## 2. Comprehensive Enforcement State Matrix

The extension runtime operates across six distinct policy validity states mapped against server connectivity states:

| Policy State | Connectivity | Enforcement Behavior | Telemetry Outbox Action | User Notification |
|:---|:---|:---|:---|:---|
| **1. Fresh & Active** (`valid_from <= now <= valid_until`) | **Online** | Full enforcement of active downloaded policy. Rules evaluated in real-time. | Real-time batch delivery (flush interval ~30s). | None (Silent standard protection). |
| **2. Fresh & Active** | **Offline** | Full enforcement of active downloaded policy. Local DLP inspection fully operational. | Spool in IndexedDB outbox (up to 1,000 events / 5 MB). Backoff retry. | Offline indicator on extension badge if configured. |
| **3. In Grace Period** (`valid_until < now <= valid_until + 7d`) | **Online** | Full enforcement continues. Background sync aggressively attempts policy refresh. | Standard flushing + queue `POLICY_GRACE_PERIOD_ACTIVE` warning. | Silent background sync; administrative warning. |
| **4. In Grace Period** | **Offline** | Full enforcement continues with cached policy. Retry policy fetch with exponential backoff. | Spool in IndexedDB. Discard lowest-priority telemetry if queue exceeds 80%. | Optional warning badge indicating policy aging. |
| **5. Expired / Stale** (`now > valid_until + 7d`) | **Offline / Online** | Policy discarded. Extension switches immediately to **Embedded Baseline Policy** (fail-closed on high-risk AI). | Queue `POLICY_EXPIRED_FALLBACK_ENGAGED` event. Retry sync. | User notified: "AI Guardian operating in baseline protection mode." |
| **6. Corrupted / Signature Failed** | **Any** | Inbound package rejected. Existing valid active policy preserved. If no valid policy exists, revert to Embedded Baseline. | Queue `SECURITY_ANOMALY_TAMPER` event with error details. | Security alert logged to local diagnostics. |
| **7. Policy Revoked** | **Any** | Active policy halted immediately. Fallback to Emergency Strict Baseline (block all untrusted AI prompt transfers). | Queue urgent high-priority `POLICY_REVOKED_SHUTDOWN` event. | User alert: "Corporate AI security policy revoked. Untrusted AI access restricted." |

---

## 3. The Embedded Baseline Policy

To guarantee uninterrupted protection even on a brand-new machine with zero network connectivity or during catastrophic server loss, the extension ships with an **immutable Embedded Baseline Policy** packaged directly inside the extension bundle (`extension/assets/embedded_baseline_policy.json`).

### 3.1 Properties of the Embedded Baseline
- **Build-Time Verification:** Packaged with the extension binary and protected by Chromium's native extension signature verification.
- **Scope:** Covers universally known generative AI services (ChatGPT, Claude, Gemini, Copilot, Perplexity, DeepSeek, HuggingFace).
- **Default Actions:**
  - High-confidence Sensitive Data (PII, API Keys, Private Keys, Credentials): **BLOCK**.
  - Medium-confidence Sensitive Data: **WARN** and prompt confirmation.
  - Standard User Prompts: **AUDIT** (locally logged for spooling).
- **Fail-Safe Invariant:** Cannot be overwritten by malicious network payloads. Only replaced when a valid, cryptographically signed policy package with a higher sequence number is activated.

---

## 4. Time Integrity and Clock Manipulation Defenses

Adversaries or malicious local software may attempt to defeat policy expiration or bypass time-based restrictions by manipulating the operating system clock (forward or backward time jumps).

```
+-----------------------------------------------------------------------------------------+
|                               TIME INTEGRITY MONITOR                                    |
+-----------------------------------------------------------------------------------------+
|                                                                                         |
|  [ Chrome Extension Worker ]                                                            |
|            |                                                                            |
|            +----> Read Date.now() (Wall Clock)                                          |
|            +----> Read performance.now() (Monotonic Millisecond Counter)                |
|            +----> Read Last Known Server Time (Stored Anchor from HTTP Headers)         |
|                                                                                         |
|  [ Clock Anomaly Detection Rules ]                                                      |
|    1. Monotonic Check: performance.now() must strictly increase during session.         |
|    2. Backward Rollback Check: Date.now() < (last_known_server_time - 300s)              |
|       ==> CLOCK ROLLBACK DETECTED: Disallow policy reactivation, retain current state.  |
|    3. Extreme Forward Jump Check: Date.now() - last_known_server_time > 30 days while   |
|       performance.now() indicates elapsed time < 1 day.                                |
|       ==> FORWARD JUMP DETECTED: Trigger immediate online time synchronization preflight|
|                                                                                         |
+-----------------------------------------------------------------------------------------+
```

### 4.1 Server Time Anchoring
Whenever the extension communicates with the Skanda backend (during telemetry flushes, status polls, or DPoP handshakes), it parses the standard RFC 7231 `Date` header from the response.
- The server time is recorded as `last_anchor_server_time` along with the matching `anchor_performance_now`.
- Effective current time is computed as:
  $$T_{effective} = T_{anchor\_server} + (performance.now() - P_{anchor\_perf})$$
- By referencing the monotonic counter against the server anchor, local operating system clock tampering cannot trick the extension into considering an expired policy valid or triggering premature expiration.

---

## 5. Offline Exposure Windows and Storage Quota Management

### 5.1 Outbox Storage Quotas
Telemetry generated during offline periods is stored in the extension's IndexedDB `telemetry_outbox` store.
To prevent uncontrolled disk consumption or browser storage quota eviction:

| Storage Metric | Hard Limit | Enforcement Action on Breach |
|:---|:---|:---|
| **Maximum Queued Events** | 1,000 events | Queue enters drop-lowest-priority mode. |
| **Maximum Storage Footprint** | 5,242,880 bytes (5 MB) | Evict oldest `AUDIT` events; preserve `BLOCK` and `TAMPER` events. |
| **Max Event Offline Age** | 30 days | Events older than 30 days discarded with `RECORD_AGED_OUT` metric. |

### 5.2 Priority Eviction Policy
When the outbox reaches capacity, records are dropped according to strict priority order:
1. `INFO` / `HEARTBEAT` (Evicted first)
2. `AUDIT_ALLOW` (Evicted second)
3. `AUDIT_WARN` (Evicted third)
4. `DLP_BLOCK` (Protected; evicted only if storage exceeds 95%)
5. `SECURITY_ANOMALY` / `TAMPER` (Never evicted; immutable alert queue)

---

## 6. Exposure Window Boundaries

| Operational Window | Duration | Acceptable Risk Profile |
|:---|:---|:---|
| **Nominal Disconnection** | 0 to 24 Hours | Low risk. Active policy remains fully valid; all telemetry buffered in memory/IndexedDB. |
| **Extended Disconnection** | 1 to 7 Days | Medium risk. Active policy valid; outbox flushes upon first reconnection. |
| **Grace Period Disconnection**| 7 to 14 Days | Elevated risk. Policy aging; administrative warning queued; DLP rules remain strictly active. |
| **Hard Isolation** | > 14 Days | High risk. Active policy terminated; fail-safe baseline takes over; user notified. |
