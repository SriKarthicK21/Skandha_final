# SKANDA AI GUARDIAN: ENFORCEMENT ARCHITECTURE SPECIFICATION (v2)
## Enforcement State Machine, Vendor Action Orchestration & Blast-Radius Governance
**Document Reference:** `SKD-AIG-DLP-0-ENF-001`  
**Classification:** RESTRICTED — ENTERPRISE CYBERSECURITY ENFORCEMENT  
**Program:** SKANDA AI Guardian — AI Data Loss Prevention & Shadow AI Monitoring  
**Phase:** `[AIG-DLP-0]` (Architecture & Feasibility — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** CTO, Enterprise DLP Architect, Application Security Architect  
**Status:** **Implemented and verified**

---

### 1. Enforcement Architecture & The Confirmation Invariant

Enforcement in AI Guardian coordinates defensive actions across both Skanda-operated controls (Layer 5 Enterprise Gateway) and third-party vendor controls (Defender for Endpoint, Defender for Cloud Apps, Secure Web Gateways).

$$\mathbf{Skanda\ natively\ blocks\ only\ on\ paths\ Skanda\ directly\ operates.}$$
$$\mathbf{For\ vendor\ controls,\ Skanda\ requests\ an\ action\ and\ marks\ it\ CONFIRMED\ only\ after\ readback\ verification.}$$
$$\mathbf{Skanda\ NEVER\ converts\ a\ request\ into\ a\ confirmed\ result,\ and\ NEVER\ reports\ 'blocked'\ without\ confirmation.}$$

```mermaid
stateDiagram-v2
    [*] --> NONE : Initial Event Assessment
    NONE --> REQUESTED : Policy Triggers Action (e.g. Block/Sanction)
    REQUESTED --> ACKNOWLEDGED : Vendor API Accepts Request (HTTP 202)
    ACKNOWLEDGED --> CONFIRMED : Readback Verification Confirms Policy in Force
    REQUESTED --> FAILED : Vendor API Rejects Request (4xx/5xx)
    REQUESTED --> TIMED_OUT : No Confirmation within SLA Window
    ACKNOWLEDGED --> TIMED_OUT : Telemetry Readback Missing after Timeout
    NONE --> UNSUPPORTED : Channel Cannot Enforce Action
    CONFIRMED --> [*]
    FAILED --> [*]
    TIMED_OUT --> [*]
    UNSUPPORTED --> [*]
```

---

### 2. Enforcement State Definitions & Invariants

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        ENFORCEMENT STATE MACHINE DEFINITIONS                           │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Enforcement State        │ Definition, Validation & Transition Rules                   │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `NONE`                   │ Policy mode is Monitor/Alert; no active blocking requested. │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `REQUESTED`              │ Action command dispatched to integration API or local PEP.  │
│                          │ • Displayed as "Action Requested", NEVER as "Blocked".      │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `ACKNOWLEDGED`           │ Vendor API returned HTTP 200/202 accepting policy push.     │
│                          │ • Displayed as "Pending Enforcement Confirmation".          │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `CONFIRMED`              │ Vendor's audit log or endpoint telemetry verifies the block │
│                          │ is active in the controlling system's own records.          │
│                          │ • The ONLY state that increments "Blocked Attempts" counts. │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `FAILED`                 │ Vendor API returned an error, authentication failed, or     │
│                          │ quota was exceeded. Triggers SOC remediation alert.         │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `TIMED_OUT`              │ Vendor failed to emit confirmation telemetry within SLA     │
│                          │ window (e.g. 6 hours). Escalated to SOC analyst.            │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `UNSUPPORTED`            │ Integration capability registry indicates channel lacks     │
│                          │ blocking mechanisms (e.g. DNS log without blocking proxy). │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `UNKNOWN`                │ Telemetry transport disconnected; outcome cannot be deduced.│
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

---

### 3. Vendor Action Blast-Radius Controls

Pushing an enterprise-wide enforcement action (e.g. unsanctioning an AI tool in Defender for Cloud Apps or pushing a tenant-wide Purview policy) has a catastrophic potential blast radius. Skanda enforces mandatory safety controls:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        BLAST-RADIUS GOVERNANCE CONTROLS                                │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Safety Control           │ Implementation Standard & Verification Gate                 │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 1. Telemetry Preview     │ Must display real telemetry count of employees and devices  │
│                          │ active on the target application in the last 30 days.       │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 2. Four-Eyes Approval    │ Pushing a vendor-side block requires independent approval:  │
│                          │ `approver_id !== requester_id` (CISO + Legal/IT approval).  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 3. Staged Rollout        │ Phased rollout: Test pilot group (Day 1) ──► Department    │
│                          │ (Day 3) ──► Full Tenant (Day 7). Zero instant global block. │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 4. Emergency Auto-Expiry │ Emergency unsanction actions carry a maximum 72-hour TTL;   │
│                          │ automatically reverts to monitor mode unless re-certified.  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 5. Rollback Scripting    │ Every vendor action generates a cryptographic rollback      │
│                          │ payload ready for instant one-click execution.              │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 6. Global Kill Switch    │ An administrative emergency kill switch that halts all      │
│                          │ outbound API enforcement actions in < 500ms.                │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

*Prohibition:* Enforcement actions may **never** be triggered automatically by AI-assisted detections or unverified heuristic models.
