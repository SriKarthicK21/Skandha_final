# SKANDA AI GUARDIAN: MONITORING COVERAGE MODEL (v2)
## Population-Based Monitoring, Enforcement Scope & Blind-Spot Identification
**Document Reference:** `SKD-AIG-DLP-0-COV-001`  
**Classification:** RESTRICTED — ENTERPRISE CYBERSECURITY & AUDIT  
**Program:** SKANDA AI Guardian — AI Data Loss Prevention & Shadow AI Monitoring  
**Phase:** `[AIG-DLP-0]` (Architecture & Feasibility — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** CTO, Enterprise DLP Architect, Principal Cybersecurity Architect  
**Status:** **Implemented and verified**

---

### 1. Monitoring Coverage Principles & Mathematical Foundations

Enterprise security dashboards frequently mislead executives by presenting arbitrary 90%+ coverage figures derived merely from the presence of an active integration connector. 

AI Guardian enforces the governing mathematical truth:
$$\mathbf{Coverage\ is\ computed\ from\ verified\ populations\ and\ active\ telemetry\ freshness,}$$
$$\mathbf{never\ inferred\ from\ configured\ integrations.\ Every\ figure\ must\ state\ its\ exact\ denominator.}$$
$$\mathbf{Without\ an\ authoritative\ identity\ or\ device\ directory,\ the\ answer\ is\ UNKNOWN,\ never\ 100\%.}$$

#### The Two Distinct Coverage Dimensions
1. **Monitoring Coverage (Visibility):** Can Skanda observe an employee's interaction with an external AI application?
2. **Enforcement Coverage (Control):** Can Skanda or a connected vendor control actively warn, block, or isolate an unapproved action?

$$\text{Coverage Percentage} = \frac{\text{Active Population Meeting Verified Channel Criteria}}{\text{Total Authoritative Population}} \times 100\%$$

---

### 2. Coverage States & Channel Criteria

Coverage is calculated dynamically across four primary communication channels:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        MONITORING COVERAGE STATE DEFINITIONS                           │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Coverage State           │ Definition & Channel Verification Criteria                  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `FULLY_MONITORED`        │ Device onboarded to EDR/DLP, agent healthy, policy in force,│
│                          │ telemetry received within the freshness window (e.g. < 4h). │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `PARTIALLY_MONITORED`    │ Device onboarded, but browser extension missing (restricting│
│                          │ inspection to network metadata), or mobile device with MDM. │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `NOT_MONITORED`          │ Employee or device identified in directory, but lacks any   │
│                          │ active monitoring agent or gateway route.                   │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `DISCONNECTED`           │ Integration connector healthy in the past, but current      │
│                          │ authentication failed or webhook stream terminated.         │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `STALE_TELEMETRY`        │ Device or connector has not emitted an event within the     │
│                          │ freshness window (e.g. > 24 hours without a heartbeat).    │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `PERMISSION_INSUFFICIENT`│ Connector active, but lacks required OAuth scopes (e.g.     │
│                          │ `AuditLog.Read.All` missing on Microsoft Graph).            │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `UNKNOWN`                │ Authoritative directory source not connected or population  │
│                          │ count unverified. Rendered as "Unknown", never as covered.  │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

---

### 3. Channel Telemetry Freshness Thresholds (Decision AIG-D10)

To distinguish live monitoring from stale integrations, AI Guardian enforces strict telemetry freshness windows:

| Integration Channel | Telemetry Transport | Target Ingestion Latency | Warning Threshold (Stale) | Error Threshold (Disconnected) |
| :--- | :--- | :---: | :---: | :---: |
| **Endpoint DLP (Purview)** | MDE Activity Explorer Export | $15\text{–}60\text{ min}$ | $> 4\text{ hours}$ | $> 24\text{ hours}$ |
| **CASB (Defender for Cloud Apps)** | Cloud Discovery Log Sync | $30\text{–}120\text{ min}$ | $> 6\text{ hours}$ | $> 48\text{ hours}$ |
| **Enterprise AI Gateway (Layer 5)** | Inline Streaming Proxy | $< 100\text{ ms}$ | $> 5\text{ minutes}$ | $> 15\text{ minutes}$ |
| **Managed Browser Extension** | Secure WebSocket / REST | $< 5\text{ seconds}$ | $> 1\text{ hour}$ | $> 12\text{ hours}$ |
| **Provider Compliance (OpenAI/Anthropic)**| Scheduled Audit Log Poll | $15\text{–}60\text{ min}$ | $> 12\text{ hours}$ | $> 72\text{ hours}$ |
| **Identity Directory (Entra / Okta)** | Graph SCIM Sync | $1\text{–}4\text{ hours}$ | $> 24\text{ hours}$ | $> 7\text{ days}$ |

---

### 4. The Blind-Spots Identification Matrix

AI Guardian explicitly surfaces corporate blind spots on executive and SOC dashboards, preventing false senses of security:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        AI MONITORING BLIND-SPOTS INVENTORY                             │
├───────────────────────────────┬──────────┬─────────────────────────────────────────────┤
│ Blind-Spot Vector             │ Exposure │ Root Cause & Structural Limitations         │
├───────────────────────────────┼──────────┼─────────────────────────────────────────────┤
│ 1. Unmanaged / BYOD Devices   │ CRITICAL │ Zero endpoint DLP or browser extension.     │
│                               │          │ Only observable if CASB enforces Entra CA.  │
├───────────────────────────────┼──────────┼─────────────────────────────────────────────┤
│ 2. Mobile Native AI Apps      │ HIGH     │ ChatGPT/Claude iOS & Android apps bypass    │
│                               │          │ browser extensions and desktop endpoint DLP.│
├───────────────────────────────┼──────────┼─────────────────────────────────────────────┤
│ 3. Off-Network Direct Egress  │ HIGH     │ Remote workers bypassing corporate VPN or   │
│                               │          │ secure web gateway on split-tunnel networks.│
├───────────────────────────────┼──────────┼─────────────────────────────────────────────┤
│ 4. Personal AI Accounts       │ HIGH     │ Employees using personal Gmail/Apple ID to  │
│                               │          │ access ChatGPT; invisible to enterprise SaaS│
├───────────────────────────────┼──────────┼─────────────────────────────────────────────┤
│ 5. Direct API Key Egress      │ HIGH     │ Developers sending corporate data via curl  │
│                               │          │ or Python SDK directly to api.openai.com.   │
├───────────────────────────────┼──────────┼─────────────────────────────────────────────┤
│ 6. Encrypted TLS 1.3 / ECH    │ MEDIUM   │ Network proxies without TLS inspection      │
│                               │          │ cannot see prompt contents or file uploads. │
└───────────────────────────────┴──────────┴─────────────────────────────────────────────┘
```

*Dashboard Display Contract:* Dashboards must render a dedicated **"Enterprise Blind Spots"** panel displaying the exact count of unmanaged devices, unmonitored populations, and uninspected protocols with full drill-down.
