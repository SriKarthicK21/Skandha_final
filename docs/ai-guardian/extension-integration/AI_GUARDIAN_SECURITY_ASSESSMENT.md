# SKANDA AI GUARDIAN – BROWSER EXTENSION INTEGRATION
# COMPREHENSIVE SECURITY ASSESSMENT & STRIDE THREAT MODEL

**Document ID:** `SKANDA-AIG-EXT-SEC-001`  
**Classification:** Enterprise Cybersecurity Assessment & Threat Analysis  
**Parent Programme:** `SKANDA-AIG-FINAL-001` | **Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Target:** Browser Extension Sensor, Integration Channel, and Skanda Backend  
**Status:** PROVISIONAL SECURITY ASSESSMENT (Subject to CISO / Security Architect Review)  
**Date:** 2026-11-19  

---

## 1. Executive Summary & Threat Profile

The Browser Extension Sensor acts as an endpoint Policy Enforcement Point (PEP) within the user's browser runtime. Because endpoint browsers execute unvetted third-party JavaScript, browser extensions operate in a hostile execution environment.

This assessment evaluates the security posture of the browser extension prototype, the communication channel, and the backend ingestion plane across the **STRIDE** methodology (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege) and provides an enterprise readiness evaluation across 14 operational dimensions.

---

## 2. STRIDE Threat Model

```
       +-------------------------------------------------------------+
       | HOSTILE HOST PAGE RUNTIME (chatgpt.com, claude.ai, etc.)    |
       |  - Page Scripts, Third-Party Trackers, Prototype Tampering  |
       +-------------------------------------------------------------+
                           |   ^
           DOM Interception|   | Shadow DOM / UI Notice
                           v   |
+---------------------------------------------------------------------------+
| BROWSER EXTENSION SENSOR (ISOLATED WORLD)                                 |
|  - Content Script (WXT isolated world)                                    |
|  - In-Memory WASM DLP Engine                                              |
|  - Extension Service Worker (MV3)                                         |
|  - Non-Exportable Crypto Keypair in IndexedDB / WebCrypto                 |
+---------------------------------------------------------------------------+
                                   |
         Mutual TLS 1.3            | Device JWT + Signed Nonce
         Encrypted JSON Channel    |
                                   v
+---------------------------------------------------------------------------+
| SKANDA BACKEND GATEWAY (server/)                                          |
|  - Reverse Proxy (TLS Termination, WAF, Rate Limiting)                    |
|  - Authentication & Tenant Guard (`aiAccess.ts`, `tenantGuard.ts`)        |
|  - Authoritative `ActivationLockGuard`                                    |
|  - Ingestion Engine & Audit Ledger (`aig_audit_events`)                   |
+---------------------------------------------------------------------------+
```

### 2.1 Boundary 1: Browser Extension Runtime

| STRIDE Threat Category | Threat Description | Prototype Vulnerability | Target Architecture Mitigation | Residual Risk |
| :--- | :--- | :--- | :--- | :--- |
| **Spoofing** | Malicious page scripts pose as extension message dispatcher. | Message listener accepts messages without validating `event.origin` or extension sender ID. | Chrome MV3 message passing strictly restricted to `chrome.runtime.onMessage` within extension extension ID context. Host page scripts have no access to `chrome.runtime`. | LOW |
| **Tampering** | Host page modifies or hides DLP warning/block notices. | **CRITICAL:** Prototype attaches notice DOM elements directly to `document.documentElement`, allowing host CSS/JS to hide or remove them. | **Mandatory Closed Shadow DOM:** Notice elements rendered inside `#shadow-root (closed)` with encapsulated styles and anti-tamper MutationObservers. | LOW |
| **Repudiation** | User disables extension or modifies local storage to deny event occurrence. | Local storage can be wiped via DevTools. | Events are buffered in memory and IndexedDB with cryptographic sequencing (`eventSequenceNumber` signed by device key). GPO installation prevents extension disablement. | MEDIUM |
| **Information Disclosure** | Host page scripts read cached DLP rules or inspection results. | Prototype stores rules and API key in plaintext `chrome.storage.local`. | Move rule execution into compiled WASM memory space. Device keys stored in non-extractable WebCrypto API keys. Zero raw prompts stored. | LOW |
| **Denial of Service** | Host page floods extension with rapid mutations or massive input paste. | Large text parsing (>10MB) can freeze browser main thread. | Input length throttling (max 64KB inspected per event); async offscreen document or web worker processing; regex execution timeouts (max 15ms). | LOW |
| **Elevation of Privilege** | Malicious script escapes sandbox via prototype pollution to execute arbitrary code. | Prototype imports `pdfjs-dist` and `mammoth` into content script bundle. | Strip complex document parsers from content scripts. Offload file parsing to sandboxed Offscreen Documents or backend parser. | LOW |

---

### 2.2 Boundary 2: Communication Channel

| STRIDE Threat Category | Threat Description | Attack Vector | Target Architecture Mitigation | Residual Risk |
| :--- | :--- | :--- | :--- | :--- |
| **Spoofing** | Rogue gateway impersonates Skanda backend to deliver fake policies. | DNS spoofing / untrusted proxy in corporate network. | TLS 1.3 with certificate transparency. Policy packages are cryptographically signed with Skanda offline Ed25519 root key; extension verifies signature before applying. | LOW |
| **Tampering** | MITM actor modifies policy rules in transit to allow sensitive data leaks. | Proxy inspection / SSL decryption middlebox. | Content-addressable package hashing (SHA-256) and Ed25519 cryptographic signature checked by client prior to loading rules. | NEGLIGIBLE |
| **Repudiation** | Network drop causes telemetry loss; sensor claims events were delivered. | Packet loss during network roaming. | Event batches enforce transactional acknowledgment (`HTTP 202 Accepted` with `processedBatchId`). Unacknowledged events remain in persistent local buffer. | LOW |
| **Information Disclosure** | Network observer sniffs sensitive prompt content in telemetry. | Telemetry payloads captured by corporate proxy. | **Data Minimization:** No prompt text in telemetry. Only rule IDs, domain, character count, and SHA-256 fingerprint are transmitted. | NEGLIGIBLE |
| **Denial of Service** | Replay of old event batches to overwhelm backend database. | Capture and replay of batch payloads. | Nonce-based authentication + `X-Idempotency-Key` headers with a 24-hour deduplication sliding cache in Redis/SQLite. | LOW |
| **Elevation of Privilege** | Replay of old policy bundle to roll back security definitions. | Attacker replays validly signed older policy version. | Extension enforces monotonic version numbering; strictly rejects packages with version number lower than active local version. | LOW |

---

### 2.3 Boundary 3: Backend Ingestion Plane (`server/`)

| STRIDE Threat Category | Threat Description | Attack Vector | Target Architecture Mitigation | Residual Risk |
| :--- | :--- | :--- | :--- | :--- |
| **Spoofing** | Attacker crafts forged device JWTs to ingest fraudulent events. | Stolen or fabricated device identity. | Backend signs Device JWTs using RS256/EdDSA private key. Device public keys enrolled in `aig_endpoint_devices` table. | LOW |
| **Tampering** | Attacker sends request with conflicting `tenant_id` to pollute another tenant's logs. | Multi-tenant cross-contamination attempt. | `tenantGuard.ts` strictly extracts tenant from verified JWT and rejects any mismatched body `tenant_id` with HTTP 403 and audit log entry. | NEGLIGIBLE |
| **Repudiation** | Rogue admin deletes device audit trail or tampers with event records. | Malicious privileged insider. | Immutable append-only audit ledger (`aig_audit_events`); audit table triggers prevent `UPDATE` or `DELETE` operations. | LOW |
| **Information Disclosure** | Unauthorized analyst accesses employee identity associated with prompt blocks. | Insider browsing security logs. | Employee identifiers are pseudonymized by default. Unmasking requires `EMPLOYEE_MONITORING` activation lock capability + dual-admin approval workflow. | LOW |
| **Denial of Service** | Compromised endpoints flood ingestion API with telemetry calls. | Botnet or malfunctioning client loop. | Tiered rate limiting per device ID (max 60 req/min) and per tenant IP (max 1000 req/min). Non-conforming endpoints are throttled with HTTP 429. | LOW |
| **Elevation of Privilege** | Unlicensed tenant accesses AI Guardian endpoints without purchasing capability. | Direct API calling without activation. | Authoritative `ActivationLockGuard` middleware checks tenant capability status before executing any route handler. | NEGLIGIBLE |

---

## 3. Enterprise Readiness Evaluation (14 Dimensions)

### 3.1 MV3 Service Worker Lifecycle & Dormancy Handling
- **Evaluation:** MV3 terminates idle service workers after 30 seconds of inactivity.
- **Finding:** The prototype relies on continuous in-memory state in the service worker, which is lost when Chrome terminates the worker.
- **Hardening Requirement:** State must be persisted to `chrome.storage.session` or IndexedDB. Alarms API (`chrome.alarms`) must replace `setInterval` for heartbeat and policy polling.

### 3.2 Memory Footprint & Resource Consumption
- **Evaluation:** High memory usage risks browser sluggishness and user uninstallation.
- **Finding:** Bundling PDF and XLSX parsers (`pdfjs-dist`, `xlsx`) in content scripts consumes >50MB per tab.
- **Hardening Requirement:** Eliminate file parsing from content scripts. Target memory footprint: <15MB per content script, <30MB for the background service worker.

### 3.3 Enterprise Deployment Readiness (GPO / Intune)
- **Evaluation:** Scalable deployment across thousands of managed workstations.
- **Requirement:** Extension must support `managed_schema.json` via Chrome/Edge Enterprise Management Policies:
  - `ExtensionInstallForcelist` (Enforces installation; prevents user disable/removal).
  - Managed Storage: Pre-provisions `EnrollmentToken`, `TenantSlug`, and `BackendUrl` via Windows Registry / macOS `.plist`.

### 3.4 Privacy Compliance & Regulatory Alignment
- **GDPR Art. 5 (Data Minimization):** Zero prompt content transmitted. Telemetry is restricted to classification metadata and cryptographic hashes.
- **EU AI Act Art. 50 (Transparency & Governance):** Clear user notices when prompt interception occurs; explainable policy rationale presented in-context.
- **India DPDP Act 2023 (Purpose Limitation):** Employee activity logging restricted to data security purposes; personal browsing strictly unmonitored.

### 3.5 Tamper Resistance & Detection
- **Mechanisms:**
  1. Content script injects closed Shadow DOM with randomized root ID.
  2. MutationObserver monitors shadow root presence; triggers emergency re-attach and heartbeat alert if removed.
  3. Context invalidation listener detects if extension was uninstalled or disabled mid-session.

### 3.6 Offline Resilience & Event Buffer Overflow Protection
- **Mechanism:**
  - Local buffer capped at 500 events in `indexedDB`.
  - FIFO eviction policy for low-severity events if buffer exceeds threshold during extended offline periods.
  - Critical security events are preserved and prioritized during reconnection flush.

### 3.7 Cross-Browser Compatibility
- **Support Matrix:**
  - Google Chrome (MV3, Version 116+) -> FULL SUPPORT.
  - Microsoft Edge (MV3, Version 116+) -> FULL SUPPORT.
  - Brave / Opera (Chromium-based MV3) -> FULL SUPPORT.
  - Mozilla Firefox -> DEFERRED (Requires MV2/MV3 webextension polyfill; slated for Increment 5).

### 3.8 CSP Compatibility on Target GenAI Platforms
- **Evaluation:** Web applications (e.g., ChatGPT, Claude) employ strict `Content-Security-Policy` headers.
- **Finding:** Extension content scripts execute in an "Isolated World" sharing the DOM but having their own execution environment. Content scripts are not bound by the host page's CSP for script execution, but DOM-injected CSS must use inline styles or extension web accessible resources.
- **Requirement:** All UI styling must be encapsulated within the closed Shadow DOM to prevent host CSP violations or style bleeding.

### 3.9 Dual-Custody De-anonymization Protocol
- **Specification:**
  - Employee pseudonyms are generated using HMAC-SHA256(`employee_work_email`, `tenant_salt`).
  - Salt is rotated annually and stored in Skanda Key Vault.
  - De-anonymization requires two independent Security Administrators to submit digital signatures with a documented GRC Incident Reference ID.

### 3.10 Cryptographic Integrity of Policy Packages
- **Mechanism:**
  - Policy packages are compiled into `.pkg` binaries containing the rule AST and pre-compiled regex automata.
  - Signed using Ed25519 private key held by Skanda Governance Authority.
  - Extension contains pre-installed public key; validates signature and SHA-256 before compiling into memory.

### 3.11 Multi-Tenant Isolation
- **Mechanism:**
  - Enforced at database layer via `tenant_id` foreign keys and PostgreSQL Row-Level Security (RLS) in production.
  - Enforced at application layer via `tenantGuard.ts` on all incoming requests.

### 3.12 Rate Limiting & DoS Protection
- **Mechanism:**
  - Device rate limits: 60 req/min for telemetry; 10 req/min for heartbeats.
  - IP rate limits: 1,000 req/min per corporate egress gateway.
  - Circuit breaker trips to passthrough mode if backend latency exceeds 2,500ms.

### 3.13 Remote Kill-Switch Propagation Latency
- **SLAs:**
  - Next HTTP call: <1 second (immediate kill header in response).
  - Normal heartbeat cycle: <60 seconds across all online endpoints.
  - Offline endpoints: Immediate shutoff upon network reconnection before processing prompts.

### 3.14 Auditability & Non-Repudiation
- **Mechanism:**
  - Every policy deployment, device registration, and kill-switch trigger produces an immutable entry in `aig_audit_events`.
  - Audit logs are hashed in a cryptographic Merkle sequence for forensic integrity.

---

## 4. Prioritized Hardening Recommendations

| Priority | Vulnerability / Finding | Recommended Remediation | Target Increment |
| :--- | :--- | :--- | :--- |
| **P0 - CRITICAL** | Over-broad host permissions (`https://*/*`) in prototype manifest. | Scope manifest strictly to monitored GenAI domains; dynamically request user/admin consent for additions. | Increment 1 |
| **P0 - CRITICAL** | UI notice attached directly to `document.documentElement` without Shadow DOM. | Implement closed Shadow DOM with encapsulated CSS and MutationObserver integrity checks. | Increment 1 |
| **P0 - CRITICAL** | Plaintext static API key and client-supplied `tenant_id`. | Replace with WebCrypto asymmetric key pair, challenge-response enrollment, and short-lived Device JWTs. | Increment 2 |
| **P1 - HIGH** | Heavy document parsers (`pdfjs-dist`, `xlsx`) bundled in content scripts. | Remove document parsers from content scripts. Restrict inspection to text inputs, textareas, and clipboard paste. | Increment 1 |
| **P1 - HIGH** | In-memory state lost during MV3 service worker dormancy. | Transition all state management to `chrome.storage.session` and `chrome.alarms`. | Increment 1 |
| **P2 - MEDIUM** | Employee identifiers exposed directly in prototype event payloads. | Implement client-side pseudonymization and dual-custody unmasking workflow. | Increment 4 |
| **P2 - MEDIUM** | Missing offline event buffering in prototype. | Implement IndexedDB persistent event queue with FIFO eviction. | Increment 4 |
| **P3 - LOW** | Firefox webextension compatibility gap. | Abstract browser APIs behind WXT cross-browser runtime adapter. | Increment 5 |
