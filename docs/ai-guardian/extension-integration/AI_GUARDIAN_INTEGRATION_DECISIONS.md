# SKANDA AI GUARDIAN – BROWSER EXTENSION INTEGRATION
# ARCHITECTURAL DECISION REGISTER (ADR)

**Document ID:** `SKANDA-AIG-EXT-ADR-001`  
**Classification:** Enterprise Architectural Decisions & Governance  
**Parent Programme:** `SKANDA-AIG-FINAL-001` | **Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Target Environment:** Skanda GRC Platform & Browser Extension Sensor  
**Status:** PROVISIONAL RECOMMENDATIONS (Awaiting Formal Governance Review)  
**Date:** 2026-11-19  

---

## 1. Overview & Governance Rules

This register documents the 10 critical architectural decisions governing the integration of the browser extension sensor into the Skanda GRC ecosystem. 

Each entry defines the business context, evaluated options, detailed trade-offs, the provisional engineering recommendation, and the formal stakeholder approval categories required for binding ratification.

---

## 2. Decision Register (DEC-EXT-01 through DEC-EXT-10)

### DEC-EXT-01: Detection Execution Model & Bounded Context Boundary
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** The system must evaluate user input on GenAI web apps against DLP rules. We must determine whether detection occurs locally on the client, centrally on the Skanda backend, or via a hybrid compiled bundle.
- **Options Considered:**
  1. *Option (a) - Extension-Centric (Autonomous Edge):* Extension embeds its own rule definition parser and hardcoded regex list.
     - *Pros:* Zero latency overhead; works offline.
     - *Cons:* Rule drift; no parity testing with backend; hard to update policies without extension re-publishing.
  2. *Option (b) - Skanda-Centric (Server-Side Evaluation):* Extension intercepts input and sends every prompt to `/api/v1/decisions/evaluate` before allowing submit.
     - *Pros:* Centralized logic; no rule distribution needed.
     - *Cons:* Complete privacy disaster (enterprise prompts sent to Skanda); network latency (150-400ms) blocks user typing; single point of failure.
  3. *Option (c) - Shared Versioned Package (Hybrid Bounded Context):* Skanda acts as Policy Authority, compiling policies into signed `.pkg` bundles. Extension acts as local Execution Sensor, downloading bundles and evaluating in-memory.
     - *Pros:* Zero data leakage (prompts stay local); sub-15ms evaluation latency; central policy governance; parity testing via shared test vectors.
     - *Cons:* Requires building a package compiler and client-side bundle verification engine.
- **Provisional Recommendation:** **Option (c) — Shared Versioned Package**. This guarantees data privacy compliance (GDPR/DPDP) while maintaining centralized governance.
- **Required Approvers:** Enterprise Architect, Browser Security Engineer, CISO.

---

### DEC-EXT-02: Device Authentication & Cryptographic Key Exchange
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** The prototype stores a static `api_key` in `chrome.storage.local` and accepts client-supplied `organization_id` and `device_id`. This is vulnerable to key extraction, spoofing, and multi-tenant pollution.
- **Options Considered:**
  1. *Option 1 - Hardcoded / Shared API Key:* Shared tenant API key provisioned via extension configuration.
     - *Pros:* Simple implementation.
     - *Cons:* Critical security vulnerability; extraction allows arbitrary event fabrication and spoofing.
  2. *Option 2 - Enterprise SSO OAuth2 / PKCE in Browser:* Interactive OAuth popup for employee login.
     - *Pros:* Tied directly to human user.
     - *Cons:* Fails on unmanaged devices; frequent token expirations disrupt background DLP; high user friction.
  3. *Option 3 - Cryptographic Device Enrollment + Short-Lived Device JWT:* Extension generates WebCrypto non-exportable keypair on first run. Backend signs challenge; issues device-bound JWT.
     - *Pros:* Untrusted client cannot forge identity; device key cannot be extracted via DevTools; seamless background refresh; strict multi-tenant binding.
     - *Cons:* Requires stateful device registration database table and challenge-response endpoints.
- **Provisional Recommendation:** **Option 3 — Cryptographic Device Enrollment + Short-Lived Device JWT**.
- **Required Approvers:** Security Architect, DevSecOps Engineer.

---

### DEC-EXT-03: DOM Injection, Notice Presentation & CSS Isolation
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** The prototype injects notice elements directly into `document.documentElement`. Host page scripts (ChatGPT, Claude) can inspect, hide, or manipulate these dialogs.
- **Options Considered:**
  1. *Option 1 - Direct DOM Injection (Status Quo):* Append `<div>` elements to `document.body` or `document.documentElement`.
     - *Pros:* Trivially simple.
     - *Cons:* Vulnerable to clickjacking, CSS bleeding, mutation removal, and script inspection by hostile page scripts.
  2. *Option 2 - Open Shadow DOM (`mode: 'open'`):* Encapsulate HTML/CSS in a shadow root.
     - *Pros:* Style isolation.
     - *Cons:* Page scripts can traverse `element.shadowRoot` to inspect or remove notice contents.
  3. *Option 3 - Closed Shadow DOM (`mode: 'closed'`) + Anti-Tamper Observer:* Closed shadow root with randomized container ID, inline encapsulated CSS, and MutationObserver tamper alarms.
     - *Pros:* Maximum isolation; page scripts cannot access shadow DOM tree; tamper events logged to backend.
     - *Cons:* Slight complexity in unit testing.
- **Provisional Recommendation:** **Option 3 — Closed Shadow DOM (`mode: 'closed'`) + Anti-Tamper Observer**.
- **Required Approvers:** Browser Security Engineer, Frontend Lead.

---

### DEC-EXT-04: Host Permissions Scoping & Least Privilege
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** Prototype manifest declares `https://*/*`, giving the extension read access to every HTTPS page the user visits (banking, medical records, personal email).
- **Options Considered:**
  1. *Option 1 - Universal Permissions (`https://*/*`):* Broad permission string across all web traffic.
     - *Pros:* Catches all emerging shadow AI platforms immediately.
     - *Cons:* Severe privacy violation; triggers alarming browser security warnings during install; immediate rejection during enterprise security reviews.
  2. *Option 2 - Strict Statically Scoped Manifest:* Explicit match patterns for known GenAI domains (`chatgpt.com`, `claude.ai`, `copilot.microsoft.com`, `perplexity.ai`).
     - *Pros:* Least privilege; zero access to unrelated websites; clean enterprise security approval.
     - *Cons:* Adding a new domain requires extension store update.
  3. *Option 3 - Scoped Core Domains + Dynamic Enterprise Optional Permissions:* Pre-declare top GenAI domains in manifest; use `chrome.permissions.request()` or enterprise managed policy to dynamically expand monitored domains without store updates.
     - *Pros:* Least privilege by default with enterprise extensibility.
     - *Cons:* Moderate complexity in permission management logic.
- **Provisional Recommendation:** **Option 3 — Scoped Core Domains + Dynamic Enterprise Optional Permissions**.
- **Required Approvers:** CISO, Enterprise Architect, Data Protection Officer.

---

### DEC-EXT-05: Telemetry Privacy & Data Minimization Protocol
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** When a sensitive data leak is blocked or detected, the platform needs evidence for auditing, but forwarding full prompts violates employee privacy and privacy regulations.
- **Options Considered:**
  1. *Option 1 - Full Content Transmission:* Send intercepted prompt text and full URL to Skanda backend.
     - *Pros:* Complete forensic inspection for security analysts.
     - *Cons:* Severe violation of GDPR Art. 5(1)(c) and India DPDP Act; creates massive liability and data breach exposure in Skanda database.
  2. *Option 2 - Metadata Only (Zero Content, Zero Hash):* Send only rule ID, domain, and timestamp.
     - *Pros:* Maximum privacy.
     - *Cons:* Zero forensic auditability; impossible to prove what was blocked or investigate false positives.
  3. *Option 3 - Cryptographic Fingerprinting + Pseudonymized Telemetry:* Send classification metadata, character count, rule ID, and a SHA-256 HMAC content fingerprint. Raw prompt is never stored or transmitted. Employee ID is pseudonymized.
     - *Pros:* Satisfies GDPR data minimization; enables verifiable proof of integrity; zero prompt storage liability.
     - *Cons:* Requires client-side hashing and pseudonym derivation.
- **Provisional Recommendation:** **Option 3 — Cryptographic Fingerprinting + Pseudonymized Telemetry**.
- **Required Approvers:** Data Protection Officer, Compliance Director, Security Architect.

---

### DEC-EXT-06: Database Schema & Multi-Tenancy Strategy
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** Skanda uses SQLite in development and PostgreSQL in production. Extension device inventory and telemetry must adhere to Skanda's existing multi-tenancy model.
- **Options Considered:**
  1. *Option 1 - Generic JSON Event Store:* Store all extension events in a generic schemaless document table.
     - *Pros:* Flexible schema.
     - *Cons:* Slow queries; cannot enforce relational foreign keys; difficult to partition or index.
  2. *Option 2 - Dedicated Strongly-Typed Tables with Tenant Foreign Keys:* Author migrations 020-022 introducing `aig_endpoint_devices`, `aig_detector_packages`, and `aig_extension_events` with `tenant_id` foreign keys and PostgreSQL RLS compatibility.
     - *Pros:* Strict referential integrity; optimized indexing on `(tenant_id, created_at)`; seamless fit with existing Skanda migration patterns.
     - *Cons:* Requires disciplined schema migration management.
- **Provisional Recommendation:** **Option 2 — Dedicated Strongly-Typed Tables with Tenant Foreign Keys**.
- **Required Approvers:** Lead Database Administrator, Backend Platform Architect.

---

### DEC-EXT-07: Activation Lock Gating for Extension Capabilities
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** Skanda enforces phased monetization and activation lock gates (`ActivationLockGuard`). Extension capabilities must be aligned with the governance hierarchy.
- **Options Considered:**
  1. *Option 1 - Ungated Extension Deployment:* All tenants receive extension support by default.
     - *Pros:* Quick adoption.
     - *Cons:* Violates the governing directive; creates uncontrolled database growth; breaks enterprise tiering.
  2. *Option 2 - Authoritative Capability Gating:* Bind extension endpoints to `ENDPOINT_AGENT_DEPLOYMENT`, fallback inspection to `HIGH_RISK_PROMPT_INSPECTION`, and unmasking to `EMPLOYEE_MONITORING`.
     - *Pros:* Strict compliance with `ActivationLockGuard`; fail-closed security; clean tier monetization.
     - *Cons:* None.
- **Provisional Recommendation:** **Option 2 — Authoritative Capability Gating**.
- **Required Approvers:** Product Director, Governance Committee, Security Architect.

---

### DEC-EXT-08: Emergency Kill-Switch & Remote Disable Protocol
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** If a rogue policy freezes user browsers or false-positives disrupt business operations, administrators need an instant kill-switch.
- **Options Considered:**
  1. *Option 1 - Uninstall via MDM Only:* Rely on IT to push an uninstallation policy.
     - *Pros:* Standard IT process.
     - *Cons:* Propagation takes hours or days; cannot provide instant relief.
  2. *Option 2 - Dynamic Remote Kill Signal:* Heartbeat response and policy check return `killSwitch: true`, causing the extension to immediately enter dormant passthrough mode.
     - *Pros:* Propagation <60 seconds; preserves device enrollment while disabling interception; verifiable via audit ledger.
     - *Cons:* Requires extension to check kill state before blocking prompts.
- **Provisional Recommendation:** **Option 2 — Dynamic Remote Kill Signal**.
- **Required Approvers:** CISO, Head of Enterprise Operations.

---

### DEC-EXT-09: Enterprise Distribution & Packaging Model
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** Enterprise endpoints require reliable, automated deployment without individual user setup.
- **Options Considered:**
  1. *Option 1 - Developer Mode / Unpacked Sideloading:* Distribute `.zip` or uncompressed directory.
     - *Pros:* No app store approval required.
     - *Cons:* Blocked on enterprise managed endpoints; security warning banners; impossible to manage at scale.
  2. *Option 2 - Self-Hosted CRX with Private Update Manifest:* Host `.crx` on internal Skanda servers.
     - *Pros:* Independent of Google Chrome Web Store.
     - *Cons:* Complex Windows Registry and macOS profile configuration; Chrome frequently disables self-hosted extensions on non-domain joined devices.
  3. *Option 3 - Private Chrome Web Store Listing + Managed Enterprise Policy (GPO):* Publish to Chrome Web Store (Unlisted / Enterprise Private), force-installed via `ExtensionInstallForcelist` and pre-configured via `managed_storage`.
     - *Pros:* Gold standard enterprise deployment; automatic background updates; zero user friction; non-removable by standard users.
     - *Cons:* Requires Google Chrome Web Store developer account registration.
- **Provisional Recommendation:** **Option 3 — Private Chrome Web Store Listing + Managed Enterprise Policy (GPO)**.
- **Required Approvers:** DevSecOps Lead, Enterprise IT Administrator.

---

### DEC-EXT-10: Integration with Skanda Incident & GRC Governance
- **Status:** PROVISIONAL RECOMMENDATION
- **Context:** Security events generated by the extension must bridge into Skanda's core GRC value proposition (audit readiness, continuous compliance, incident management).
- **Options Considered:**
  1. *Option 1 - Siloed Security Log:* Keep extension events isolated in an AI Guardian log tab.
     - *Pros:* Low coupling.
     - *Cons:* Defeats Skanda's core mission of unified GRC; security events don't feed compliance evidence.
  2. *Option 2 - Automated GRC Incident Escalation & Cross-Framework Mapping:* Critical policy blocks automatically generate GRC incident candidates and link directly to ISO/IEC 27001 (A.8.12), SOC 2 (CC6.6), and ISO/IEC 42001 (B.7.2) controls.
     - *Pros:* Drives real compliance value; provides automated audit evidence; unifies SecOps with Risk & Compliance teams.
     - *Cons:* Requires mapping logic between DLP rule categories and GRC control frameworks.
- **Provisional Recommendation:** **Option 2 — Automated GRC Incident Escalation & Cross-Framework Mapping**.
- **Required Approvers:** GRC Lead Architect, CISO, Head of Compliance.
