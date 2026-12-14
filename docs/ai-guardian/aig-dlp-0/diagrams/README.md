# SKANDA AI GUARDIAN — Architectural Diagrams & Flowcharts (Phase AIG-DLP-0)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DIA-00 |
| Title | Architectural Diagrams, Flowcharts & System Boundary Specifications |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Principal Enterprise Architect |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Architectural Artifacts |

---

## 1. Diagram 01: Target Enterprise AI DLP Architecture

### Mermaid Specification
```mermaid
flowchart TB
    subgraph L1["Layer 1: Identity & Directory Context"]
        IDP["Entra ID / Okta / Google Workspace\n(Vendor Responsibility)"]
    end

    subgraph L2["Layer 2: Network & Web Egress Telemetry"]
        SWG["Cloudflare / Zscaler / Palo Alto / Umbrella\n(Vendor Responsibility)"]
    end

    subgraph L3["Layer 3: Endpoint & Managed Browser Telemetry"]
        ENDP["Purview DLP / Chrome Enterprise / CrowdStrike\n(Vendor Responsibility)"]
    end

    subgraph L4["Layer 4: SaaS & CASB Telemetry"]
        CASB["Defender for Cloud Apps / Netskope SSE\n(Vendor Responsibility)"]
    end

    subgraph L5["Layer 5: Enterprise AI Gateway (Direct PEP)"]
        GW["Skanda Customer-Facing AI Gateway\n(Skanda Responsibility - Proposed)"]
    end

    subgraph Core["Skanda AI Guardian Core Subsystem (Clean Architecture)"]
        INGEST["Signed Ingestion & Idempotency Receiver\n(Skanda Responsibility - Proposed)"]
        NORM["Normalisation & Pseudonymisation Engine\n(Skanda Responsibility - Proposed)"]
        DET["Deterministic Detection Suite\n(Skanda Responsibility - Proposed)"]
        PDP["Policy Decision Point\n(Skanda Responsibility - Proposed)"]
        PEP_TRK["Enforcement Readback Tracker\n(Skanda Responsibility - Proposed)"]
        EVT_STORE["Minimised AigEvent Store\n(Skanda Responsibility - Proposed)"]
    end

    subgraph Platform["Skanda Core Platform Services (Reused)"]
        AUDIT["DurableAuditLedger (Existing)"]
        EVIDENCE["SecureEvidenceService (Existing)"]
        CAPA["CapaLifecycleEngine (Existing)"]
        UCME["Control Mapping Engine (Existing)"]
    end

    IDP -->|"Directory Sync (OAuth/Graph)"| NORM
    SWG -->|"Signed Webhooks (HMAC)"| INGEST
    ENDP -->|"DLP Alert Events"| INGEST
    CASB -->|"SaaS Activity Logs"| INGEST
    GW <-->|"Synchronous Pre-Flight Inspect (<100ms)"| DET
    GW <-->|"Evaluate & Decide"| PDP
    GW -->|"Direct Readback Proof"| PEP_TRK

    INGEST --> NORM --> DET --> PDP --> PEP_TRK --> EVT_STORE
    EVT_STORE --> AUDIT
    EVT_STORE --> EVIDENCE
    EVT_STORE --> CAPA
    PDP --> UCME
```

### Comprehensive Text Description
This diagram depicts the end-to-end data flow and architectural decomposition across the five ingestion and enforcement layers. Identity providers (Layer 1) stream directory and group context to the normalisation engine. Secure web gateways (Layer 2), endpoint agents (Layer 3), and CASBs (Layer 4) push out-of-band telemetry and DLP alerts through a signed, idempotent webhook receiver. The customer-facing AI Gateway (Layer 5) operates as an authoritative in-process PEP, performing synchronous pre-flight inspection and policy evaluation ($p95 < 100\text{ ms}$) prior to forwarding prompts to model providers. Inspected events are stripped of raw payloads, pseudonymised, and stored in `aig_events`, while audit blocks, evidence artifacts, and corrective actions are committed to existing platform services.

---

## 2. Diagram 02: Truth Model Workforce Coverage & Blind Spot Identification

### Mermaid Specification
```mermaid
flowchart TD
    POP["Total Workforce Population\n(Primary Identity Provider Directory)"] --> CHARTER{"Is Department in\nActive Monitoring Charter?"}
    CHARTER -->|NO| EXCL["Excluded from Scope\n(GDPR Art. 6 Notice Not Issued)\nStatus: NOT_MONITORED"]
    CHARTER -->|YES| SCOPE["In-Scope Population\n(Authoritative Denominator)"]

    SCOPE --> CHANNELS["Access Channels & Telemetry Evaluation"]
    CHANNELS --> CH1["Managed Device + Managed Browser\n(Layer 3 Telemetry Active)\nStatus: FULLY_MONITORED"]
    CHANNELS --> CH2["Corporate Network Egress Only\n(Layer 2 SWG Active; Non-Chrome)\nStatus: PARTIALLY_MONITORED"]
    CHANNELS --> CH3["Customer AI Gateway Only\n(Layer 5 API Proxy Invocations)\nStatus: FULLY_MONITORED (API Scope)"]
    CHANNELS --> CH4["Personal BYOD / Home Hotspot / Cellular\n(Zero Telemetry Received in 14 Days)\nStatus: NOT_MONITORED (BLIND SPOT)"]

    CH1 --> AGG["Coverage Calculation Engine\nNumerator: Observed Cohorts\nDenominator: IdP In-Scope Roster"]
    CH2 --> AGG
    CH3 --> AGG
    CH4 --> BLS["Blind Spot Register\n(Surfaced to CISO Dashboard)"]
    AGG --> DASH["Truthful Executive Metric Dashboard\n(Universal 100% Claims Prohibited)"]
```

### Comprehensive Text Description
This flowchart illustrates the mathematical truth methodology for workforce AI monitoring coverage. Rather than assuming all employees are monitored upon deploying an SWG or gateway, the system derives an immutable denominator from the tenant's primary IdP directory, filtered strictly by departments in an active Monitoring Charter. Individual employees are classified across operational channels: those with both endpoint DOM hooks and SWG inspection are `FULLY_MONITORED`; those on network egress only without DOM inspection are `PARTIALLY_MONITORED`; and employees on personal BYOD devices or cellular connections lacking telemetry in 14 days are classified as `NOT_MONITORED` and recorded in the Blind Spot Register.

---

## 3. Diagram 03: Fail-Closed Employee Monitoring Charter State Machine

### Mermaid Specification
```mermaid
stateDiagram-v2
    [*] --> NOT_CONFIGURED : Tenant Provisioned
    NOT_CONFIGURED --> DRAFT : Security Admin Initiates Charter
    DRAFT --> PENDING_LEGAL_REVIEW : Covered Units & Legal Basis Selected
    PENDING_LEGAL_REVIEW --> ACTIVE : Designated DPO Signs & Attests (Dual-Custody)
    PENDING_LEGAL_REVIEW --> REJECTED : Insufficient Purpose / Scope Denied
    ACTIVE --> SUSPENDED : Annual Recertification Window Expired
    SUSPENDED --> ACTIVE : Recertification Signed by DPO
    ACTIVE --> [*]

    note right of ACTIVE
        Ingestion Gate Status: UNLOCKED
        Telemetry Pseudonymised at Ingestion
        Audit Entry Committed to DurableAuditLedger
    end note

    note left of NOT_CONFIGURED
        Ingestion Gate Status: LOCKED (Fail-Closed)
        Incoming Telemetry Dropped with 403
    end note
```

### Comprehensive Text Description
This state diagram models the lifecycle of the Employee Monitoring Charter as an automated platform control. In the initial `NOT_CONFIGURED` state, the ingestion receiver operates in a fail-closed mode, dropping incoming user-attributed telemetry with HTTP 403. A security administrator drafts the charter by selecting covered business units, retention policies, and legal bases. The charter transitions to `ACTIVE` only upon formal cryptographic signature by a user holding the `DPO` / `LEGAL_OFFICER` role (Separation of Duties). If the annual re-certification window lapses, the charter automatically transitions to `SUSPENDED`, locking user-level ingestion until recertified.

---

## 4. Diagram 04: Synthetic Evaluation Harness Architecture

### Mermaid Specification
```mermaid
flowchart LR
    CORPUS["Curated Synthetic Corpus\n(1,200 Labeled Samples)"] --> SPLIT["70% Tuning / 30% Held-Out Split\n(Deterministic Seed)"]
    SPLIT --> ENGINE["Deterministic Detection Engine\n(In-Memory Node.js)"]
    ENGINE --> EVAL["Evaluation Metrics Engine\n(Confusion Matrix: TP, FP, TN, FN)"]
    EVAL --> STATS["Wilson Score 95% Confidence Intervals\nPrecision, Recall, Specificity"]
    STATS --> GATES{"Quality Gate Compliance\nCritical Secrets: R >= 99.5%, P >= 98.0%\nNational IDs: R >= 98.0%, P >= 95.0%"}
    GATES -->|PASS| CERT["Certified for Deployment"]
    GATES -->|FAIL| BLOCK["Build Blocked / Reverted"]
```

### Comprehensive Text Description
This diagram represents the automated evaluation harness gating the deployment of regular expressions, algorithmic checksums, and Exact Data Matching dictionaries. A synthetic corpus of 1,200 non-sensitive fixtures is partitioned into a 70% tuning split and 30% held-out test split using a deterministic pseudo-random seed. The detection engine processes the corpus in memory, generating a confusion matrix ($TP, FP, TN, FN$). The evaluation runner calculates Wilson score 95% confidence intervals for Precision, Recall, and Specificity. If recall on critical cloud secrets falls below 99.5% or precision falls below 98.0%, the CI/CD pipeline immediately breaks the build and prevents deployment.

---

## 5. Diagram 05: Multi-Phase Program Dependency Graph

### Mermaid Specification
```mermaid
flowchart TD
    RMP01["RMP-01: Phase AIG-DLP-0\nArchitecture & Feasibility (Gate 0)\n[COMPLETED & VERIFIED]"]
    RMP02["RMP-02: Phase AIG-DLP-1\nSchema, Migrations & KMS Integration"]
    RMP03["RMP-03: Phase AIG-DLP-2\nIn-Memory Classifier & Ingestion Pipeline"]
    RMP04["RMP-04: Phase AIG-DLP-3\nPolicy Engine (PDP) & Coverage Engine"]
    RMP05["RMP-05: Phase AIG-DLP-4\nGateway PEP & Readback Protocol"]
    RMP06["RMP-06: Phase AIG-DLP-5\nInvestigator Console & Privacy Workflow"]
    RMP07["RMP-07: Phase AIG-DLP-6\nEnterprise UI Workspaces & De-Mocking"]
    RMP08["RMP-08: Phase AIG-DLP-7\nEnd-to-End Enterprise Certification"]

    RMP01 -->|"Executive Approval"| RMP02
    RMP02 -->|"KMS & DB Verified (PG-1, PG-2)"| RMP03
    RMP03 -->|"Detectors Verified (PG-3, PG-4)"| RMP04
    RMP04 -->|"PDP Verified (DEC-08)"| RMP05
    RMP05 -->|"Gateway PEP Verified (PG-6)"| RMP06
    RMP06 -->|"Privacy Controls Verified (DEC-03)"| RMP07
    RMP07 -->|"UI Verified"| RMP08

    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d;
    classDef path stroke:#b91c1c,stroke-width:3px;
    class RMP01 done;
    class RMP02,RMP03,RMP04,RMP05,RMP08 path;
```

### Comprehensive Text Description
This dependency graph details the execution path across all eight phases of the AI Guardian program (`RMP-01` to `RMP-08`). The highlighted critical path runs sequentially from Phase 0 (Architecture) through Phase 1 (Schema and KMS), Phase 2 (Classifiers and Ingestion), Phase 3 (Policy Engine and Coverage), Phase 4 (Gateway PEP and Readback Protocol), and Phase 7 (Enterprise Certification). Reordering the phases—such as attempting to author UI workspaces (Phase 6) before backend policy enforcement (Phases 3–4)—is architecturally prohibited to prevent the recurrence of mock or simulated data.
