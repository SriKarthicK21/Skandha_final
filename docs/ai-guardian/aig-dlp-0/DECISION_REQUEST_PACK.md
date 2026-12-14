# SKANDA AI GUARDIAN — Decision Request Pack (DEC-01 to DEC-14)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-14 |
| Title | Architectural Decision Request Pack: Governance Directives, Trade-Offs & Gating Approvals |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Chief Enterprise Architect, Technical Governance Board |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Architectural Governance Pack |
| Sources of Truth | Decision Register (`docs/ai-guardian/DECISIONS.md`), Threat Model (`THR-46`–`60`), Privacy Standards |

---

## Executive Summary
This Decision Request Pack details the 14 foundational architectural and strategic decisions (`DEC-01` through `DEC-14`) required to govern the implementation of Skanda AI Guardian across Phases AIG-DLP-1 through AIG-DLP-7. In strict compliance with Section 0 governance rules, all items operate under approved **provisional safe defaults** enabling design and verification work to proceed without disruption. Nothing is permanently approved without explicit executive authorization. Decisions are cross-referenced against technical dependencies, roadmap phases, legal counsel review items, and external vendor sandbox requirements.

---

## 1. Decision Status & Dependency Summary Table

| Decision ID | Decision Title & Core Question | Recommended Option (AI Proposal) | Safe Provisional Default | Approval State | Authorizing Authority | Roadmap Items Blocked if Unsettled |
|---|---|---|---|:---:|---|---|
| **DEC-01** | Multi-Tenant Database Storage & Isolation Architecture | Dedicated `aig_*` tables + `TenantDbGuard` | Dedicated `aig_*` tables | `UNDER_REVIEW` | Principal Enterprise Architect | `RMP-01` (Phase 1 DB Migrations) |
| **DEC-02** | Inline Gateway Detection Engine Strategy | Deterministic-First Hybrid (RegEx + Checksums + EDM) | Deterministic-First Hybrid | `UNDER_REVIEW` | Chief AI Architect | `RMP-02` (Phase 2 Classifier) |
| **DEC-03** | Employee Identity Privacy & Pseudonymisation | Salted `HMAC-SHA256` + Dual-Custody Unmasking | Salted Pseudonymisation | `UNDER_REVIEW` | Data Protection Officer (DPO) | `RMP-02`, `RMP-05` (Console) |
| **DEC-04** | Payload Retention & Content Capture Policy | Zero raw payload in core; volatile memory only | Zero Raw Payload Retention | `UNDER_REVIEW` | CISO / Legal Counsel | `RMP-01`, `RMP-02` |
| **DEC-05** | Webhook Credential Architecture & Ingestion | Per-tenant, per-integration KMS-wrapped HMAC keys | Per-Tenant KMS Keys | `UNDER_REVIEW` | Application Security Architect | `RMP-02` (Ingestion Pipeline) |
| **DEC-06** | Enforcement Truthfulness & Readback Protocol | Strict multi-state machine; proof required for `CONFIRMED` | Strict Multi-State Machine | `UNDER_REVIEW` | Principal GRC Architect | `RMP-04` (Gateway PEP) |
| **DEC-07** | Shadow AI Discovery & Multi-Layer Coverage | Multi-layer correlation with explicit blind spots | Multi-Layer Correlation | `UNDER_REVIEW` | VP of Product / CISO | `RMP-03` (Coverage Engine) |
| **DEC-08** | Policy Evaluation Model & Conflict Precedence | Deny-by-default, most-restrictive-wins, tri-state PDP | Most-Restrictive-Wins | `UNDER_REVIEW` | Principal Security Architect | `RMP-03` (Policy Engine) |
| **DEC-09** | Decommissioning of Synthetic & Mock Generators | Total removal of boot mock timers in production | Remove Boot Mock Timers | `UNDER_REVIEW` | CTO / VP Engineering | `RMP-01` (Phase 1 Baseline) |
| **DEC-10** | Evidence Hub & Platform Audit Trail Integration | Direct reuse of `SecureEvidenceService` & `DurableAuditLedger` | Direct Platform Reuse | `UNDER_REVIEW` | Principal Platform Architect | `RMP-01`, `RMP-04` |
| **DEC-11** | Incident Operations & CAPA Promotion Lifecycle | Automatic promotion of high-severity DLP to Findings/CAPA | Automatic CAPA Promotion | `UNDER_REVIEW` | VP Compliance / GRC Lead | `RMP-04` (Incident Workflow) |
| **DEC-12** | Inline Decision Latency Budget & Circuit Breaker | 100ms p95 budget, 200ms hard timeout | 100ms p95 / Fail Closed | `UNDER_REVIEW` | Chief Architect / Site Reliability | `RMP-02`, `RMP-04` |
| **DEC-13** | National Identity Validator Country Baseline | 8-country checksum baseline (US, UK, DE, FR, IN, SG, AU, CA) | 8-Country Baseline | `UNDER_REVIEW` | Legal Counsel / Product Lead | `RMP-02` (Detector Set) |
| **DEC-14** | Administrative RBAC & Separation of Duties | Software-enforced SoD (Author $\ne$ Approver, Dual-DPO) | Software-Enforced SoD | `UNDER_REVIEW` | Enterprise Compliance Officer | `RMP-01`, `RMP-05` |

---

## 2. Detailed Decision Dossiers

### DEC-01: Multi-Tenant Database Storage & Isolation Architecture
* **Question:** How should AI Guardian persist policies, application inventories, minimised event metadata, and metric snapshots?
* **Options Considered:**
  * *Option A:* Dedicated `aig_*` relational tables isolated with composite `tenant_id` primary/foreign keys, `TenantDbGuard` programmatic enforcement, and PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`).
  * *Option B:* Shared generic key-value store (`/api/persistence/*`) with client-supplied tenant overrides (`[FIND-007]`).
  * *Option C:* Isolated physical database instances provisioned per tenant.
* **Architectural & Security Implications:** Option A provides ironclad isolation against cross-tenant data leaks (`[T-03]`, `[T-32]`), satisfies SOC 2 Type II audit criteria, and avoids the extreme cost and connection exhaustion of Option C. Option B is vulnerable to multi-tenant spoofing.
* **AI Recommendation:** **Option A (Dedicated schema-isolated tables with programmatic and RLS guards).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-02: Inline Gateway Detection Engine Strategy
* **Question:** What inspection architecture should evaluate prompt text passing through the Layer 5 AI Gateway?
* **Options Considered:**
  * *Option A (Deterministic First Hybrid):* Fast, in-memory compiled regular expressions, algorithmic checksums (Luhn, Mod-97, Verhoeff), and Exact Data Matching (EDM) execute synchronously on every prompt. Optional LLM intent classifier runs advisively only.
  * *Option B (LLM-Only):* Dispatch every prompt to a third-party hosted LLM classifier (e.g. Gemini Flash).
  * *Option C (Static Regex Only):* Pure regex pattern matching without checksums.
* **Architectural & Security Implications:** Option A guarantees sub-50ms latency, eliminates prompt injection bypasses (`[T-16]`), and avoids transmitting tenant secrets to third-party providers (`[T-17]`). Option B adds 300–800ms latency and creates data egress liability. Option C suffers from intolerable false-positive rates on 16-digit numbers.
* **AI Recommendation:** **Option A (Deterministic-First Hybrid Engine).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-03: Employee Identity Privacy & Pseudonymisation Model
* **Question:** How should employee identifiers (email, UPN, username) be stored and displayed to security analysts?
* **Options Considered:**
  * *Option A:* Salted `HMAC-SHA256` pseudonymisation at the ingestion boundary using per-tenant KMS salts. Re-identification requires a formal justification, case reference, and independent DPO approval (`SECOND_PERSON_REQUIRED`).
  * *Option B:* Store and display employee emails in cleartext across all dashboards.
  * *Option C:* Irreversible hashing with zero possibility of re-identification even for critical insider threat investigations.
* **Privacy & Legal Implications:** Option A complies with GDPR Art. 25/32 (Data Protection by Design) and German Works Council co-determination requirements (BetrVG §87) while preserving essential forensic capability. Option B exposes the enterprise to severe workplace surveillance litigation.
* **AI Recommendation:** **Option A (Salted Pseudonymisation with Dual-Custody Unmasking).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-04: Payload Retention & Content Capture Policy
* **Question:** Should raw prompt text, file attachments, and LLM completions be persisted in Skanda's database?
* **Options Considered:**
  * *Option A:* Zero raw payload retention in core tables. Content resides in volatile RAM for inspection ($<100\text{ ms}$) and is wiped immediately. Content capture is a separate, default-OFF, customer-managed encrypted cage requiring dual CISO/DPO sign-off.
  * *Option B:* Retain full raw payloads indefinitely in SQLite/PostgreSQL (legacy behavior in `LiveMonitoringPipeline.ts:349`, `[FIND-005]`).
  * *Option C:* Permanent ban on content capture under all circumstances.
* **Security & Compliance Implications:** Option A eliminates the catastrophic risk of Skanda becoming a high-value data leak repository of enterprise secrets (`[THR-60]`). Option B violates data minimisation principles.
* **AI Recommendation:** **Option A (Zero Raw Payload in Core; Volatile Memory Only).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-05: Ingestion Webhook Credential Management
* **Question:** How should incoming webhooks from external telemetry vendors (Layers 2–4) be authenticated?
* **Options Considered:**
  * *Option A:* Unique, per-tenant, per-integration HMAC-SHA256 signing keys stored encrypted in KMS (`aig_integration_keys`). Signature verified over `${timestamp}.${idempotencyKey}.${body}`.
  * *Option B:* Shared global process-wide webhook secret across all tenants (legacy behavior in `ZtnaSecurityEventPipeline.ts:45`, `[FIND-006]`).
  * *Option C:* Unauthenticated webhooks relying solely on caller IP allowlisting.
* **Security Implications:** Option A completely eliminates cross-tenant telemetry forgery (`[THR-47]`). Option B allows any compromised vendor key to forge data for all tenants.
* **AI Recommendation:** **Option A (Per-Tenant KMS-Wrapped HMAC Keys).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-06: Enforcement Truthfulness & Readback Protocol
* **Question:** When should an enforcement action be reported as `CONFIRMED_BLOCKED`?
* **Options Considered:**
  * *Option A:* Multi-state enforcement lifecycle (`REQUESTED` $\rightarrow$ `ACKNOWLEDGED` $\rightarrow$ `CONFIRMED` $\rightarrow$ `FAILED`). Enforcements marked `CONFIRMED_BLOCKED` only upon cryptographically verified PEP readback or gateway socket drop proof.
  * *Option B:* Optimistic reporting: immediately report all requested blocks as confirmed upon webhook dispatch (legacy behavior in `FEATGenAIRiskSentinel.tsx`, `[FIND-003]`).
  * *Option C:* Monitor-only mode with zero active blocking claims.
* **GRC Implications:** Option A enforces mathematical truthfulness, providing defensible compliance audit evidence for ISO 42001 and SOC 2 audits (`[THR-59]`).
* **AI Recommendation:** **Option A (Multi-State Verifiable Readback Confirmation).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-07: Shadow AI Discovery & Multi-Layer Coverage Engine
* **Question:** How should enterprise monitoring coverage and shadow AI discovery be calculated?
* **Options Considered:**
  * *Option A:* Multi-layer correlation comparing primary IdP directory active users against Layers 2–5 telemetry. Explicitly report unmonitored populations and blind spots as `NOT_MONITORED`.
  * *Option B:* Assume 100% of the enterprise is monitored if a corporate SWG is deployed.
  * *Option C:* Display discovered applications without workforce denominator context.
* **Truth Model Implications:** Option A prevents false executive confidence by highlighting unmonitored BYOD devices and personal browsers (`[BLS-01]`, `[BLS-02]`).
* **AI Recommendation:** **Option A (Multi-Layer Correlation with Explicit Blind Spots).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-08: Policy Evaluation Model & Conflict Precedence
* **Question:** What algorithm governs DLP policy evaluation and conflict resolution?
* **Options Considered:**
  * *Option A:* Deterministic PDP reusing ZTNA algorithms: Deny-by-default, most-restrictive-action wins (`BLOCK` > `REDACT` > `WARN` > `ALLOW`), immutable versioning, full decision trace, and pre-deployment simulation.
  * *Option B:* First-matching rule execution order (firewall style).
  * *Option C:* Permissive default: allow all traffic unless explicitly blocked.
* **Security Implications:** Option A eliminates rule ordering race conditions and prevents inadvertent policy bypasses (`[T-19]`).
* **AI Recommendation:** **Option A (Deny-by-Default, Most-Restrictive-Wins PDP).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-09: Decommissioning of Fabricated Telemetry & Mock Enforcements
* **Question:** How should legacy boot-time mock generators and fake UI wizard hashes be addressed?
* **Options Considered:**
  * *Option A:* Completely disable and decommission mock generators in production (`TelemetryIngestionPipeline.ts:7293`, `[FIND-001]`). Remove fake random SHA digests from UI wizards (`[FIND-003]`).
  * *Option B:* Retain mock generators active for demo tenants alongside production tenants.
  * *Option C:* Gate mock generators by a runtime environment flag defaulting to enabled.
* **Audit Integrity Implications:** Option A is mandatory to prevent synthetic test data from polluting production compliance audit records.
* **AI Recommendation:** **Option A (Complete Removal of Production Mock Timers).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-10: Evidence Hub & Platform Audit Trail Integration
* **Question:** How should AI Guardian store decision logs, policy snapshots, and attestations?
* **Options Considered:**
  * *Option A:* Directly reuse platform `DurableAuditLedger` (append-only hash chain) and `SecureEvidenceService` (canonical SHA-256 artifacts).
  * *Option B:* Create a separate, isolated audit log file for AI Guardian.
  * *Option C:* Write audit logs directly to standard application stdout/stderr logs.
* **Architecture Implications:** Option A unifies enterprise audit trails and eliminates redundant storage systems (`[ERM-02]`, `[ERM-03]`).
* **AI Recommendation:** **Option A (Direct Platform Reuse).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-11: Incident Operations & CAPA Promotion Lifecycle
* **Question:** How should critical DLP exfiltration incidents be tracked and remediated?
* **Options Considered:**
  * *Option A:* High-severity DLP incidents automatically generate platform Findings linked to `CapaLifecycleEngine` and update the enterprise Risk Register.
  * *Option B:* Maintain a siloed, standalone DLP incident list within AI Guardian.
  * *Option C:* Dispatch email alerts only without platform incident tracking.
* **GRC Implications:** Option A integrates AI risks directly into the central GRC workflow, ensuring formal root-cause analysis and verified closure (`[ERM-05]`, `[ERM-06]`).
* **AI Recommendation:** **Option A (Automated Promotion to Platform Findings & CAPA).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-12: Inline Decision Latency Budget & Circuit Breaker
* **Question:** What latency ceilings and timeout behaviors govern inline gateway inspection?
* **Options Considered:**
  * *Option A:* Enforce strict latency budget ($p95 < 100\text{ ms}$, hard circuit breaker at $200\text{ ms}$). Configurable fail-closed or fail-open policy on timeout.
  * *Option B:* Unbounded synchronous wait to guarantee deep inspection.
  * *Option C:* Asynchronous post-facto inspection only (inspect after prompt dispatch).
* **Reliability Implications:** Option A prevents user experience degradation and avoids driving employees toward unmonitored shadow AI bypasses (`[THR-56]`).
* **AI Recommendation:** **Option A (Strict 100ms Budget with 200ms Hard Circuit Breaker).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-13: National Identity Validator Country Baseline
* **Question:** Which national identity numbering systems should be included in the Phase 2 detector baseline?
* **Options Considered:**
  * *Option A:* Standardize on an initial 8-country baseline (US, UK, DE, FR, IN, SG, AU, CA) implementing published mathematical checksum algorithms (Mod-11, Mod-97, Verhoeff, Luhn). Pattern-only numbers (Philippines, Nigeria) restricted to warning/coaching.
  * *Option B:* Attempt regex pattern matching for all 195 global jurisdictions without checksum validation.
  * *Option C:* Restrict detection strictly to US SSN and international credit cards.
* **Detection Accuracy Implications:** Option A delivers high precision ($\ge 95\%$), minimizing alert fatigue while covering primary enterprise markets (`[DET-01]`–`16`).
* **AI Recommendation:** **Option A (8-Country Algorithmic Checksum Baseline).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

### DEC-14: Administrative RBAC & Separation of Duties
* **Question:** What authorization controls govern policy publishing, identity unmasking, and content capture?
* **Options Considered:**
  * *Option A:* Enforce software-level Separation of Duties (SoD): Policy author $\ne$ Policy approver; Unmasking requester $\ne$ Unmasking approver; Dual CISO/DPO sign-off for content capture.
  * *Option B:* Single platform super-admin role with unrestricted authority.
  * *Option C:* Procedural policy guidelines without software-level enforcement.
* **Security & Governance Implications:** Option A is mandatory to satisfy SOC 2 Type II trust criteria, ISO 27001 Annex A.6.1.2, and prevent insider surveillance abuse (`[THR-46]`).
* **AI Recommendation:** **Option A (Software-Enforced Separation of Duties).**
* **Safe Provisional Default:** Option A.
* **Approval State:** `UNDER_REVIEW`.

---

## 3. Specialized Action Lists

### Items Requiring External Legal Counsel Review (Before Live Telemetry):
1. **PRV-01:** Legitimate Interests Assessment (LIA) documentation for employee DLP monitoring under GDPR Article 6(1)(f).
2. **PRV-05:** German Works Constitution Act (BetrVG §87) co-determination requirements and mandatory *Betriebsvereinbarung*.
3. **PRV-06 & 07:** India DPDP Act 2023 Section 7(i) employment use rules and statutory gazette commencement status.
4. **PRV-08 & 10:** Statutory bans on raw storage of Indian Aadhaar numbers and Singapore NRIC numbers.
5. **PRV-13 & 14:** US Electronic Communications Privacy Act (ECPA) and state-specific electronic monitoring notification rules (e.g. NY Civil Rights Law § 52-c).

### Items Requiring Customer / Vendor Sandbox Access (For Integration Testing):
1. **Microsoft 365 E5 Developer Tenant:** Required for live testing of Purview Endpoint DLP and Defender for Cloud Apps Graph API webhooks (`[IFR-01]`, `[IFR-02]`).
2. **Cloudflare Zero Trust / Gateway Account:** Required for live validation of Cloudflare Logpush webhook payloads (`[IFR-04]`).
3. **Zscaler ZIA Cloud NSS Sandbox:** Required for live streaming validation of ZIA Nanolog feeds (`[IFR-10]`).
4. **OpenAI / Claude Enterprise Workspace:** Required for validating Compliance API JSON export formats (`[IFR-05]`, `[IFR-06]`).
