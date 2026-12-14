# SKANDA AI GUARDIAN — BROWSER EXTENSION INTEGRATION
## ARCHITECTURE COMPATIBILITY, OWNERSHIP & GAP ANALYSIS

**Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Document ID:** `AIG-EXT-GAP-ANALYSIS-001`  
**Phase:** `Architecture Discovery & Technical Assessment (Read-Only)`  
**Scope:** `Comparative Architecture, Bounded Context Ownership & GAP Register`  
**Status:** `AUDITED & VERIFIED`  
**Execution Date:** 2026-11-19  

---

### 1. Executive Summary & Comparative Architectural Alignment

The `ai-guard-phase1` prototype was engineered as an isolated, standalone proof-of-concept comprising a TypeScript browser extension and a Python/FastAPI backend with local SQLite/PostgreSQL storage. 

To integrate this capability into the enterprise-grade **Skanda GRC & AI Guardian platform**, we must avoid creating duplicate backend silos, disparate database instances, or divergent detection engines. This gap analysis evaluates how the extension interfaces with existing Skanda platform capabilities, defines single-ownership boundaries, analyzes the strategic detection source of truth, and registers all technical gaps (`GAP-001` through `GAP-015`).

---

### 2. Single-Ownership Domain Bounded Context Map

In accordance with Directive Section 4.2, every enterprise capability is assigned to exactly **one owning module**. Cross-module collaboration occurs strictly via documented ports, domain events, and service interfaces:

```mermaid
flowchart TD
    subgraph Client["Untrusted Client Boundary"]
        EXT["AI Guardian Browser Extension\n(MV3 Chromium)"]
    end

    subgraph Platform["Platform Core Boundary"]
        AUTH["Authentication & Tenant Gateway\n(TenantScope / Token Port)"]
        AUDIT["Enterprise Audit Ledger\n(DurableAuditLedger)"]
        APPROV["Approval Engine\n(Enterprise Approval Workflow)"]
    end

    subgraph AIGuardian["AI Guardian Bounded Context"]
        EP_MGR["Endpoint & Device Registry Port"]
        POL_ENG["Policy & Detector Distribution Port"]
        TEL_ING["Telemetry Ingestion & Replay Guard"]
        LOCK["ActivationLockGuard\n(7 Capabilities LOCKED)"]
    end

    subgraph EnterpriseGRC["Integrated Enterprise GRC Modules"]
        UCME["Continuous Assurance (UCME)\n(Control Evidence Port)"]
        LIRA["Risk Intelligence (LIRA)\n(Risk Scenario Port)"]
        INC["Incident Management Module\n(Incident Promotion Port)"]
        NAV["Navigator & Shell Experience"]
        AGX["AGX Claims & Terminology Governance"]
    end

    EXT -->|Authenticated Metadata Ingress| AUTH
    AUTH -->|Verified TenantScope| EP_MGR
    AUTH -->|Verified TenantScope| TEL_ING
    TEL_ING -->|Assert UNLOCKED| LOCK
    TEL_ING -->|Immutable Record| AUDIT
    TEL_ING -->|High-Severity Findings| INC
    TEL_ING -->|Aggregate Exposure Metrics| LIRA
    TEL_ING -->|Attested Control Signals| UCME
    POL_ENG -->|Signed Detector Packages| EXT
    APPROV -->|Review & Unlock Decisions| LOCK
    NAV -.->|UI Shell Registration| EP_MGR
    AGX -.->|Terminology & Claim Standards| EnterpriseGRC
```

#### Detailed Ownership Allocations:
1. **AI Guardian Module:** Exclusively owns browser DLP policy definitions, detector package compilation, telemetry ingestion, finding evaluations, and enforcement decisions.
2. **Platform Core:** Exclusively owns user authentication, tenant identity derivation (`TenantScope`), the tamper-evident audit ledger (`EnterpriseAuditService`), and cross-tenant isolation.
3. **Approval Engine:** Exclusively owns human-in-the-loop exception approvals and dual-custody unlock sign-offs.
4. **Unified Control Mapping Engine (UCME):** Exclusively owns evidence structures, control crosswalks, and compliance framework mappings (SOC 2, ISO 27001, ISO 42001).
5. **Legal & Regulatory Intelligence (LIRA):** Exclusively owns regulatory risk scoring, exposure impact calculations, and risk register reconciliation.
6. **Incident Management:** Exclusively owns security incident tickets, escalation workflows, and forensic case records.
7. **Navigator & Intelligent Experience:** Exclusively owns UI shell navigation, module layout, and contextual guidance.
8. **Guided Experience (AGX):** Exclusively owns claims governance, dual-terminology resolution, and document generation templates.

---

### 3. Strategic Evaluation: Detection Source of Truth

The browser extension embeds local regex detectors ([`detectors.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/extension_source/extension/lib/detectors.ts)), while the Skanda AI Guardian roadmap plans a comprehensive server-side deterministic detection suite in Phase **AIG-DLP-2** (FIND-013). Establishing two divergent detection rule sets would create an unmaintainable architectural conflict.

Three strategic options were evaluated:

| Evaluation Criterion | Option (a): On-Device Only (Local Heuristics) | Option (b): Server-Side Only (Cloud Inspection) | Option (c): Shared Versioned Package (Hybrid Parity) [RECOMMENDED] |
|:---|:---|:---|:---|
| **Data Privacy & Minimization** | **Highest:** Prompt text never leaves the client device. | **Critical Risk:** Employee prompts and document contents transmitted across network to server. | **Highest:** Local on-device execution; zero raw prompt upload by default. |
| **Inspection Latency** | **Fastest:** In-memory execution ($< 15\text{ms}$). Zero network round-trip delay. | **Poor:** Network round-trip ($150\text{--}600\text{ms}$) introduces visible typing/submit lag. | **Fastest:** Sub-millisecond to $15\text{ms}$ local execution. |
| **Offline Operation** | **Supported:** Scans continue when offline. | **Fails:** No inspection or blocking possible offline without local engine. | **Supported:** Cached local detector package operates offline with fail-closed policy. |
| **Tamper Resistance** | **Weak:** Client-side regex can be inspected or bypassed by local root/debugger. | **Strong:** Rules execute in secure server enclave. | **Strong:** Packages are cryptographically signed by Skanda; integrity verified before load. |
| **Rule Synchronization** | **Static:** Requires full extension binary updates for rule changes. | **Instant:** Server updates rules immediately. | **Agile:** Extension polls/pulls signed detector package independent of binary updates. |
| **Algorithmic Parity** | **Divergent:** Extension regex diverges from server-side AIG-DLP-2 logic. | **Unified:** Single engine, but breaks local privacy. | **Unified:** Shared detector definitions compiled to JSON/WASM for client, verified by server tests. |

#### Architectural Recommendation: Option (c) — Shared Versioned Detector Packages
* **Architecture:** Skanda AI Guardian serves as the central authoring authority for detection rules. The server compiles verified rules into an immutable, versioned, cryptographically signed **Detector Package** (`.pkg` containing JSON regex tables, checksum validators, and classification thresholds).
* **Execution:** The extension downloads, verifies the signature, and executes the package locally in browser memory.
* **Parity Assurance:** The exact same test corpora and detection suites run against both the browser client engine and the server-side AIG-DLP-2 ingestion engine.
* **Privacy Guarantee:** Sensitive employee prompt text and document bytes remain strictly contained on the local device.

---

### 4. Comprehensive Integration Gap Register (GAP-001 through GAP-015)

The following register documents all functional, architectural, security, and infrastructure gaps between the prototype extension and the Skanda enterprise platform:

| Gap ID | Category | Gap Description & Current State in Code | Severity | Owning Module | Recommended Phase |
|:---:|:---|:---|:---:|:---|:---:|
| **GAP-001** | Missing Backend Service | **Absence of Device Registration & Enrolment Service:** Skanda has no `devices` table or endpoint to issue/validate device credentials. Prototype passes client-generated UUIDs. | **P0 (Critical)** | AI Guardian / Platform Core | Increment 1 (Locked) |
| **GAP-002** | Authentication Gap | **Static Plaintext API Key Authentication:** Extension uses shared static API key (`X-AI-GUARD-Key`) stored in `chrome.storage.local`. Skanda requires tenant-bound JWT tokens or mutual HMAC credentials. | **P0 (Critical)** | Platform Core / Security | Increment 1 (Locked) |
| **GAP-003** | Missing API | **Absence of Extension Telemetry Ingestion Ingress:** Prototype calls `POST /v1/events` and `POST /v1/decisions/evaluate`. Zero matching routes exist in Skanda. | **P0 (Critical)** | AI Guardian | Increment 2 (Synthetic) |
| **GAP-004** | Missing Backend Service | **Absence of Dynamic Policy Distribution Engine:** Extension hardcodes rules in `detectors.ts`. Skanda lacks an endpoint to distribute signed detector packages (`GET /api/v1/guardian/extension/policies`). | **P1 (High)** | AI Guardian | Increment 2 (Synthetic) |
| **GAP-005** | Security & Privacy Gap | **Over-Broad Extension Host Permissions (`https://*/*`):** Extension manifest requests broad access to all HTTPS sites, creating major privacy exposure and Chrome Web Store review blockers. | **P1 (High)** | Browser Extension | Increment 2 (Synthetic) |
| **GAP-006** | Security & Privacy Gap | **DOM-Level Notice Injection without Shadow DOM:** Content script appends notice modals directly to page DOM (`document.documentElement`), exposing modals to host page JS/CSS tampering. | **P1 (High)** | Browser Extension | Increment 2 (Synthetic) |
| **GAP-007** | Database Integration | **Missing Extension Relational Tables:** Skanda lacks relational tables for `aig_endpoint_devices`, `aig_extension_enrollments`, `aig_detector_packages`, and `aig_extension_events`. | **P1 (High)** | AI Guardian / DBA | Increment 1 (Staged DDL) |
| **GAP-008** | Reliability Gap | **Absence of Client-Side Offline Event Buffer:** When network is offline, extension prototype silently drops security audit events (`catch(() => null)`). Must use durable IndexedDB queue. | **P2 (Medium)** | Browser Extension | Increment 3 (Parity) |
| **GAP-009** | Security Gap | **Unprotected Extension Settings UI:** Prototype options page allows employees to disable backend or alter tenant UUID. Enterprise deployment must enforce `chrome.storage.managed`. | **P1 (High)** | Browser Extension | Increment 1 (Locked) |
| **GAP-010** | Algorithmic Gap | **Missing National ID Checksum Algorithms:** `detectors.ts` detects Aadhaar and PAN via basic regex without Verhoeff checksum or Mod-97 validation, generating high false positive rates. | **P2 (Medium)** | AI Guardian (AIG-DLP-2) | Increment 3 (Parity) |
| **GAP-011** | Governance Gap | **Unlinked Approval Requests:** Prototype `/v1/approvals` records an isolated row without linking into Skanda's existing GRC approval workflow or triggering `ActivationLockGuard` checks. | **P1 (High)** | Platform Approvals | Increment 4 (Pilot) |
| **GAP-012** | Performance Gap | **Client-Side Heavy Parsing Overhead:** Bundling `pdfjs-dist`, `mammoth`, and `xlsx` into client web pages consumes excessive browser memory (50-100MB per tab). | **P2 (Medium)** | Browser Extension | Increment 3 (Parity) |
| **GAP-013** | Governance Gap | **Absence of Extension Remote Kill-Switch:** Skanda lacks a real-time push mechanism to instantly revoke or disable compromised extension clients in the field. | **P1 (High)** | AI Guardian | Increment 1 (Locked) |
| **GAP-014** | Reporting Gap | **Unmapped Control Evidence Integration:** Extension discovery events (`ai_applications`) are not wired into Skanda's `UnifiedControlMappingEngine` or ISO 42001 AI Catalog. | **P2 (Medium)** | UCME / AI Guardian | Increment 4 (Pilot) |
| **GAP-015** | Observability Gap | **Missing Extension Telemetry Health Metrics:** Zero metrics tracking extension versions, heartbeat failure rates, or detection latency distributions. | **P3 (Low)** | DevSecOps / Monitoring | Increment 4 (Pilot) |

---

### 5. Dependency Audit Against AIG-DLP-1 & AIG-DLP-1.1 Foundation

The extension integration target architecture directly relies on the foundational security controls established in **AIG-DLP-1** and independently verified in **AIG-DLP-1.1**:

| Foundational Security Control | AIG-DLP-1.1 Verification Status | Dependency for Browser Extension Integration | Architectural Sequencing Consequence |
|:---|:---:|:---|:---|
| **Branded `TenantScope` (`server/lib/tenantScope.ts`)** | **`VERIFIED_REMEDIATED`** | Extension ingress APIs must derive tenant identity strictly from verified token context; reject-on-mismatch must block spoofing. | Extension ingress endpoints can safely bind to `TenantScope` immediately. |
| **`ActivationLockGuard` (`server/services/aiGuardian/activationLock.ts`)** | **`VERIFIED_REMEDIATED`** | Extension telemetry ingestion, employee monitoring, and enforcement capabilities must refuse operations while `LOCKED`. | Must register `BROWSER_EXTENSION_INGESTION` as a governed capability before live deployment. |
| **`KeyProvider` & Envelope Encryption (`KeyProvider.ts`)** | **`OWNER_ACTION_REQUIRED`** (OAR-001/002) | Stored extension telemetry metadata, enrollment tokens, and signing keys must be encrypted using KMS-wrapped per-tenant DEKs. | **BLOCKING PREREQUISITE:** Operator must provision external KMS (OAR-001) before extension touches production customer data. |
| **Payload Privacy Sanitizer (`payloadPrivacy.ts`)** | **`VERIFIED_REMEDIATED`** | Guarantees zero prompt text enters application logs, console streams, or error traces. | Clean instrumentation allowlist is ready for extension log validation. |
| **Partitioned Cache & Replay Storage (`aiResponseCache.ts`)** | **`VERIFIED_REMEDIATED`** | Extension nonce replay checks and policy cache keys must be partitioned by `tenantId`. | Replay storage patterns from WS-1/WS-6 can be reused directly for extension nonces. |
| **ZTNA Webhook Verification Pattern (`ZtnaWebhookVerificationService.ts`)** | **`VERIFIED_REMEDIATED`** | Provides tested model for per-tenant credential binding, raw byte signing, timestamp skew, and atomic replay caching. | Direct architectural template for browser extension telemetry ingress. |
