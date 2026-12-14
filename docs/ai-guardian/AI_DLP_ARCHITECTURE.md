# SKANDA AI GUARDIAN: TARGET ARCHITECTURE SPECIFICATION (v2)
## Enterprise AI Data Loss Prevention, Shadow AI Discovery & Governance Plane
**Document Reference:** `SKD-AIG-DLP-0-ARCH-001`  
**Classification:** RESTRICTED — ENTERPRISE CYBERSECURITY & DLP ARCHITECTURE  
**Program:** SKANDA AI Guardian — AI Data Loss Prevention & Shadow AI Monitoring  
**Phase:** `[AIG-DLP-0]` (Architecture & Feasibility — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** CTO, Enterprise DLP Architect, Principal Cybersecurity Architect, Application Security Architect  
**Status:** **Implemented and verified**

---

### 1. Architectural Mission & Core Use Case

The primary mission of **SKANDA AI Guardian** is to establish an enterprise-grade AI Data Loss Prevention (DLP), Shadow AI Discovery, and AI Security Governance platform. Skanda orchestrates, correlates, and governs; it does **not** replace mature endpoint DLP, CASB, or secure web gateways.

#### The Core Operational Flow
$$\mathbf{Employee\ Prompt/Upload \longrightarrow Authorised\ Source\ Observation \longrightarrow Identity\ \&\ App\ Resolution}$$
$$\mathbf{\longrightarrow Sensitive\ Data\ Detection \longrightarrow Policy\ Evaluation \longrightarrow Coordinated\ Enforcement}$$
$$\mathbf{\longrightarrow Outcome\ Verification \longrightarrow Traceable\ Incident \longrightarrow GRC\ Proposal\ (Human\ Approved)}$$

```mermaid
sequenceDiagram
    autonumber
    actor Employee as Employee / Workstation
    participant AIApp as External AI App (ChatGPT/Claude/Gemini)
    participant VendorCtrl as Vendor Control (Purview MDE / CASB / Gateway)
    participant SkandaConn as Skanda Connector & Pipeline
    participant SkandaDLP as Sensitive Data Detection Engine
    participant SkandaPolicy as Policy Engine (Tri-State)
    participant SkandaInc as Incident & GRC Manager
    actor CISO as CISO / Privacy Officer

    Employee->>AIApp: Submits Prompt / File with Sensitive Information
    alt Provider-Detected Path (Endpoint DLP / CASB)
        VendorCtrl->>VendorCtrl: Inspects Traffic / Clipboard / File Upload
        VendorCtrl-->>Employee: Issues Block / Warning (if configured in vendor)
        VendorCtrl->>SkandaConn: Emits Telemetry / Audit Event (Webhook / Polling)
        SkandaConn->>SkandaConn: Normalises Event (Truth Model & Provenance)
    else Skanda-Detected Path (Layer 5 Enterprise Gateway / Managed Browser)
        Employee->>SkandaConn: Traffic routes through Skanda Gateway
        SkandaConn->>SkandaDLP: In-Memory Content Stream Inspection
        SkandaDLP->>SkandaPolicy: Evaluates Deterministic Rules & Category
        SkandaPolicy-->>Employee: Blocks / Warns / Redacts Prompt
    end
    SkandaPolicy->>SkandaConn: Verifies Enforcement Outcome with Vendor
    SkandaPolicy->>SkandaInc: Opens Traceable Incident (Pseudonymised Identity)
    SkandaInc->>CISO: Dispatches Alert & Proposes Risk / Compliance Update
    CISO->>SkandaInc: Human Review & Formal Sign-Off
```

---

### 2. The Truth Model (Universal Fact Dimensions)

To eliminate false assurance and simulated metrics, AI Guardian strictly enforces orthogonal dimensions across all database tables, APIs, and user-facing dashboards. **No composite status fields are permitted.**

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        SKANDA AI GUARDIAN: TRUTH MODEL DIMENSIONS                      │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Fact Dimension           │ Allowlisted Values & Invariants                             │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 1. Evidence Class        │ OBSERVED (Direct cryptographic or API telemetry),           │
│                          │ INFERRED (Derived from DNS/proxy without full session data),│
│                          │ UNMONITORED (Blind spot; unmanaged path).                   │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 2. Content Visibility    │ NONE (Metadata only; default posture),                      │
│                          │ METADATA_AND_CLASSIFICATION (Vendor verdict without payload)│
│                          │ CONTENT_INSPECTED_BY_SKANDA (Legitimately received stream), │
│                          │ CONTENT_INSPECTED_BY_VENDOR (Inspected by endpoint/CASB).   │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 3. Detection Basis       │ RULE_CONFIRMED (Skanda deterministic regex/checksum rule),  │
│                          │ DLP_PROVIDER_CONFIRMED (Vendor DLP engine verdict),         │
│                          │ AI_ASSISTED (Model-suggested category; cannot lower alert), │
│                          │ ANALYST_CONFIRMED (Human review), UNVERIFIED.               │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 4. Exposure Certainty    │ POTENTIAL (Attempt observed; blocked or egress unverified), │
│                          │ CONFIRMED (Content demonstrably left enterprise boundary).  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 5. Policy Outcome        │ evaluated (Success), not evaluable (Missing context),       │
│                          │ exception applied (Approved time-bound bypass).             │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 6. Enforcement State     │ NONE, REQUESTED, ACKNOWLEDGED, CONFIRMED, FAILED,           │
│                          │ TIMED_OUT, UNSUPPORTED, UNKNOWN.                            │
│                          │ (CONFIRMED strictly requires vendor system readback proof). │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 7. Coverage State        │ FULLY_MONITORED, PARTIALLY_MONITORED, NOT_MONITORED,        │
│                          │ DISCONNECTED, STALE_TELEMETRY, PERMISSION_INSUFFICIENT,     │
│                          │ UNKNOWN (Valid state; never displayed as covered).          │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 8. Data Provenance       │ PRODUCTION_TELEMETRY, DEV_FIXTURE, TEST_FIXTURE,            │
│                          │ DEMONSTRATION, MANUAL_ENTRY, AI_GENERATED, UNKNOWN_LEGACY.  │
│                          │ (Synthetic data barred from production metrics by test gate)│
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

---

### 3. The Two Detection Paths

Skanda enforces an absolute architectural separation between the two paths through which security events enter the system:

```mermaid
graph TD
    subgraph Path1["Path 1: Provider-Detected (Vendor Control)"]
        V1["Endpoint DLP / CASB / Provider API"] --> V2["Vendor Engine Inspects Content"]
        V2 --> V3["Vendor Verdict & Metadata Emitted"]
        V3 --> V4["Skanda Connector Ingests Verdict (No Raw Payload)"]
        V4 --> V5["Normalised Event (Basis: DLP_PROVIDER_CONFIRMED)"]
    end

    subgraph Path2["Path 2: Skanda-Detected (Skanda Operates Control)"]
        S1["Enterprise AI Gateway / Managed Browser Extension"] --> S2["Legitimately Received Content Stream"]
        S2 --> S3["In-Memory Streaming Inspection (Zero Disk Storage)"]
        S3 --> S4["Deterministic Validators & Redaction Engine"]
        S4 --> S5["Normalised Event (Basis: RULE_CONFIRMED)"]
    end
```

1. **Provider-Detected Path:** The standard path for Microsoft Purview, Defender for Cloud Apps, Netskope, and OpenAI Compliance logs. Skanda ingests the **verdict, sensitive data type, user, application, and timestamp**. Skanda does **not** inspect or store raw content.
2. **Skanda-Detected Path:** Exists **only** where Skanda directly operates the traffic control plane:
   - Traffic routed through the customer-facing Layer 5 Enterprise AI Gateway.
   - Files uploaded directly to Skanda's own document stores.
   - Synthetic test payloads supplied to the evaluation harness.
   - Inspection occurs **strictly in memory**; raw prompts and files are never written to disk, databases, or logs.

---

### 4. The Five Security Layers

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        SKANDA AI GUARDIAN: FIVE-LAYER MODEL                            │
├───────────────┬───────────────────────────────┬────────────────────────────────────────┤
│ Layer         │ Integration Focus             │ Primary Capabilities & Governance      │
├───────────────┼───────────────────────────────┼────────────────────────────────────────┤
│ **Layer 1**   │ Endpoint DLP                  │ • Priority: Microsoft Purview Endpoint │
│               │                               │   DLP (Windows/macOS via MDE).         │
│               │                               │ • Ingests clipboard, paste, upload.    │
│               │                               │ • Warn/Block verdicts on AI domains.   │
├───────────────┼───────────────────────────────┼────────────────────────────────────────┤
│ **Layer 2**   │ Browser Security              │ • Design-only pending legal approval.  │
│               │ (Managed Extension / Browser) │ • Domain-allowlisted enterprise ext;   │
│               │                               │   zero history capture; local inspect. │
├───────────────┼───────────────────────────────┼────────────────────────────────────────┤
│ **Layer 3**   │ CASB, SSE & Secure Web Gateway│ • Priority: Defender for Cloud Apps.   │
│               │                               │ • Discovers 90+ GenAI applications.   │
│               │                               │ • Sanction / Unsanction block requests.│
├───────────────┼───────────────────────────────┼────────────────────────────────────────┤
│ **Layer 4**   │ AI Provider Compliance APIs   │ • OpenAI, Anthropic, Google, Microsoft.│
│               │                               │ • Post-facto audit & workspace events. │
│               │                               │ • Metadata by default; content gated.  │
├───────────────┼───────────────────────────────┼────────────────────────────────────────┤
│ **Layer 5**   │ Enterprise AI Gateway         │ • Customer-facing proxy for employees. │
│               │ (Customer-Facing Proxy)       │ • Separate boundary from SI-3B Gateway.│
│               │                               │ • Real-time prompt DLP & fail-closed.  │
└───────────────┴───────────────────────────────┴────────────────────────────────────────┘
```

---

### 5. Privacy by Design & Zero Raw Storage Mandate

In strict accordance with Section 6 (Principle 1) and Section 12:
1. **Default Metadata-Only Storage:** Database tables, caches, queues, dead-letter queues, and telemetry streams store **only**:
   - Sensitive category (e.g. `CREDENTIAL_API_KEY`, `NATIONAL_ID_IN_AADHAAR`).
   - Matched count and character offsets.
   - Keyed HMAC (per-tenant key, never a plain hash) of matched values to detect repeat leaks.
   - Masked snippet at most (e.g. `sk-proj-****...****`).
2. **Raw Content Prohibition:** Raw prompts, full files, plaintext credentials, and complete multi-turn conversation logs are **never** persisted anywhere in Skanda.
3. **Pseudonymisation by Default:** All user identities in activity logs, detection records, incidents, and dashboards are pseudonymised (e.g. `ANON-USR-7F82A1`). Re-identification requires an audited, case-bound, two-person approval workflow.
