# SKANDA AI GUARDIAN — Target Enterprise Architecture (AIG-DLP Target Architecture)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-04 |
| Title | Target Enterprise AI DLP Architecture, Multi-Layer Pipeline & Component Ownership |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Chief AI Architect, Principal Enterprise Software Architect |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Technical Architecture Blueprint |
| Sources of Truth | Clean Architecture Standards, ZTNA Engine Design, SI-3B Gateway Architecture |

---

## Executive Summary
This architecture blueprint specifies the enterprise AI Data Loss Prevention (DLP) and Shadow AI monitoring subsystem for Skanda. Designed under Clean Architecture principles, the platform establishes five distinct operational layers to correlate telemetry from external secure web gateways, endpoint DLP agents, and SaaS CASB platforms, while providing an authoritative, in-process Policy Enforcement Point (PEP) embedded within Skanda's customer-facing AI Gateway. Every architectural component is assigned an explicit responsibility boundary (Existing, Proposed, Vendor responsibility, or Skanda responsibility), ensuring seamless correlation across external tools while maintaining strict multi-tenant isolation, volatile in-memory prompt inspection, and zero raw payload storage.

---

## 1. Five-Layer Architecture & Responsibility Boundary Register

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

### Component Responsibility & Status Register

| Component Name | Architectural Layer | Operational Responsibility | Implementation State | Blocker / Dependency | What Crosses Trust Boundary | What Is Stored Locally |
|---|---|---|---|---|---|---|
| **Identity Directory Sync** | Layer 1 | Vendor: Entra ID / Okta / Google | `Proposed` | `PRQ-14` | User UPN, department, group GUIDs | Pseudonymised `user_pseudo_id`, department metadata |
| **Network SWG Telemetry** | Layer 2 | Vendor: Cloudflare / Zscaler / Palo Alto | `Proposed` | `PRQ-11` (Webhook HMAC) | Destination URL, client IP, action, bytes | Minimised `AigEvent` (domain, timestamp, action) |
| **Endpoint Browser Hooks** | Layer 3 | Vendor: Chrome Core / Purview DLP | `Proposed` | Vendor Agent | Browser DOM paste alert, matched rule ID | Classification label, match count, masked snippet |
| **CASB Cloud App Discovery** | Layer 4 | Vendor: MDCA / Netskope SSE | `Proposed` | Vendor API | SaaS application name, user UPN, upload meta | Discovered app record in `aig_ai_applications` |
| **Customer AI Gateway** | Layer 5 | Skanda Responsibility | `Proposed` | `PRQ-16` (KMS) | Raw user prompt & model response (in transit) | **Zero raw payload.** In-memory inspection only. |
| **Signed Ingestion Receiver** | Ingestion Core | Skanda Responsibility | `Proposed` | `PRQ-11` | Signed HMAC-SHA256 HTTP webhook payload | Event ID, idempotency key, tenant ID |
| **Pseudonymisation Engine** | Ingestion Core | Skanda Responsibility | `Proposed` | `PRQ-04` (Tenant Salt) | Cleartext employee email / UPN | Salted HMAC hash (`usr_...`); salt in KMS |
| **Deterministic Detector** | Inspection Core | Skanda Responsibility | `Proposed` | `PRQ-08` (Corpus) | Uncompressed text buffer (in volatile memory) | Classification labels, match counts, masked offsets |
| **Policy Engine (PDP)** | Decision Core | Skanda Responsibility | `Proposed` | `DEC-08` | Classification labels, actor context | Immutable policy version ID, decision trace |
| **Enforcement Tracker** | Enforcement Core | Skanda Responsibility | `Proposed` | `PRQ-06` (Readback) | Vendor block receipt / Gateway socket abort status | Enforcement state enum (`CONFIRMED_BLOCKED`, etc.) |
| **Minimised Event Store** | Persistence | Skanda Responsibility | `Proposed` | `PRQ-13` (DB Migration) | None (Internal database write) | Minimised `aig_events` row; strictly zero raw prompt |
| **Audit Ledger** | Platform Service | Skanda Responsibility | `Existing` | Fully operational | Action enum, tenant ID, SHA-256 payload digest | Append-only block chain in SQLite/PostgreSQL |
| **Evidence Hub** | Platform Service | Skanda Responsibility | `Existing` | Fully operational | Signed simulation report / coverage snapshot | Cryptographic artifact with SHA-256 digest |
| **CAPA & Risk Engine** | Platform Service | Skanda Responsibility | `Existing` | Fully operational | Critical incident findings, remediation tasks | Platform Finding & CAPA items linked to Risk ID |

---

## 2. Dual Detection Path Architecture

Skanda bifurcates telemetry into two mathematically distinct detection paths:

```
[ Ingested Traffic / Event Stream ]
                 │
        Is Skanda in the Network/Execution Path?
        ├── YES (Layer 5 Customer AI Gateway) ──> [ PATH 1: SKANDA-DETECTED PATH ]
        │                                         * Synchronous pre-flight inspection
        │                                         * In-memory deterministic detectors
        │                                         * Sub-100ms inline decision
        │                                         * Direct socket abort / HTTP 403
        │                                         * Output: CONFIRMED_BLOCKED
        │
        └── NO (Layers 2, 3, 4 External Feeds) ──> [ PATH 2: PROVIDER-DETECTED PATH ]
                                                  * Asynchronous webhook ingestion
                                                  * Vendor executes detection (SIT/Regex)
                                                  * Vendor sends alert verdict
                                                  * Output: ENFORCEMENT_REQUESTED / ACK
                                                  * Verified only upon vendor readback log
```

---

## 3. Proposed Throughput & Latency Budgets (Proposals, Not Claims)

* **Inline AI Gateway Pre-Flight Inspection (Layer 5):**
  * Target p50: $< 25\text{ ms}$ (Proposal)
  * Target p95: $< 80\text{ ms}$ (Proposal)
  * Target p99: $< 120\text{ ms}$ (Proposal)
  * Hard Circuit Breaker Timeout: $200\text{ ms}$ (Fails closed or open per tenant policy setting)
* **Ingestion Webhook Receiver (Layers 2–4):**
  * Sustained Throughput: $\ge 1{,}000\text{ events/sec}$ per node (Proposal)
  * Peak Burst Capacity: $\ge 3{,}000\text{ events/sec}$ for 60 seconds (Proposal)
  * Ingestion Response Latency: $< 10\text{ ms}$ (Acknowledged with HTTP 202 Accepted)
  * Background Queue Processing Latency: $p95 < 5\text{ seconds}$ to database commit

---

## 4. Processing Infrastructure & Queue Architecture

* **Worker Queue Engine:** Reuses Skanda's existing platform job infrastructure (`ZtnaBackgroundJobs` / BullMQ pattern backed by Redis).
* **Segregated Processing Lanes:**
  * **Lane A (Inline Fast-Path):** In-memory synchronous thread pool dedicated to Layer 5 Gateway requests. Zero external network calls.
  * **Lane B (Asynchronous Telemetry Ingestion):** Distributed BullMQ worker queue consuming webhooks, mapping schemas, and inserting into `aig_events`.
  * **Lane C (Audit & Retention Engine):** Low-priority batch worker executing daily data minimisation, retention pruning, and snapshot generation.
