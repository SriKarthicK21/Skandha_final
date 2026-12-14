# SKANDA AI GUARDIAN — Architectural Decisions Register & Decision Request Pack

| Field | Value |
|---|---|
| Program | SKANDA AI GUARDIAN: Enterprise AI DLP & Governance (v2) |
| Document ID | `SKD-AIG-DEC-001` |
| Governing Directive | `docs/ai-guardian/AIG_GUARDIAN_MASTER_EXECUTION_DIRECTIVE.md` (Section 7) |
| Version | 2.1.0 |
| Date | 2026-11-19 |
| Status | **AUTHORITATIVE DECISION REGISTER & FORMAL CLASSIFICATION MATRIX** |
| Operating Principle | Routine, reversible work proceeds under safe provisional defaults; breaking changes await executive sign-off |

---

## 1. Executive Summary

This Decision Register maintains all foundational architectural decisions governing Skanda AI Guardian. In accordance with Directive Section 7, every decision is formally classified into its governing approval category, carries an explicit status, defines an impacted phase boundary, and documents a safe provisional default for unblocking reversible engineering work.

---

## 2. Decision Index & Formal Classification Matrix (§7)

| Decision ID | Canonical Title | Formal Approval Category | Status | Safe Default Adopted | Impacted Phases |
|---|---|---|---|---|---|
| **DEC-01** (`AIG-D01`) | Dedicated Database Schema & RLS Architecture | `engineering decision within this authorization` | Provisional, awaiting approval | Dedicated `aig_*` tables + `TenantDbGuard` | AIG-DLP-1 |
| **DEC-02** (`AIG-D02`) | Inline Gateway Sensitive Data Detection Strategy | `engineering decision within this authorization` | Provisional, awaiting approval | Deterministic rule-first hybrid engine (ReDoS protected) | AIG-DLP-2 |
| **DEC-03** (`AIG-D03`) | Employee Identity Privacy & Pseudonymisation Model | `privacy or DPO approval required` | Provisional, awaiting approval | Per-tenant HMAC-SHA256 salted hash + dual-custody unmasking | AIG-DLP-2, DLP-5 |
| **DEC-04** (`AIG-D04`) | Payload Retention & Content Capture Policy | `privacy or DPO approval required` | Provisional, awaiting approval | Zero raw payload in core tables; volatile memory inspection only | AIG-DLP-1, DLP-2 |
| **DEC-05** (`AIG-D05`) | Ingestion Webhook Credential Management | `security approval required` | Provisional, awaiting approval | Per-tenant, per-integration KMS-wrapped HMAC signing keys | AIG-DLP-2, DLP-4 |
| **DEC-06** (`AIG-D06`) | Enforcement Truthfulness & Readback Protocol | `security approval required` | Provisional, awaiting approval | Multi-state machine; `CONFIRMED` requires cryptographic readback | AIG-DLP-4 |
| **DEC-07** (`AIG-D07`) | Shadow AI Discovery & Coverage Calculation | `engineering decision within this authorization` | Provisional, awaiting approval | Multi-layer correlation; unmeasured populations stay `UNKNOWN` | AIG-DLP-3 |
| **DEC-08** (`AIG-D08`) | Policy Evaluation Model & Conflict Precedence | `security approval required` | Provisional, awaiting approval | Deny-by-default, most-restrictive-wins, tri-state PDP | AIG-DLP-3 |
| **DEC-09** (`AIG-D09`) | Decommissioning of Fabricated Boot Telemetry | `engineering decision within this authorization` | Provisional, awaiting approval | Decommission mock boot timers in server.ts; quarantine fixtures | AIG-DLP-1, DLP-6 |
| **DEC-10** (`AIG-D10`) | Evidence Hub & Audit Trail Integration | `engineering decision within this authorization` | Provisional, awaiting approval | Direct reuse of `SecureEvidenceService` & `DurableAuditLedger` | AIG-DLP-1, DLP-4 |
| **DEC-11** (`AIG-D11`) | Incident Lifecycle & CAPA Integration | `engineering decision within this authorization` | Provisional, awaiting approval | Automated promotion of high-severity DLP to Findings/CAPA | AIG-DLP-4 |
| **DEC-12** (`AIG-D12`) | Inline Gateway Latency Budget & Timeout Circuit Breaker | `engineering decision within this authorization` | Provisional, awaiting approval | Strict 100ms p95 budget with 200ms hard circuit breaker | AIG-DLP-2, DLP-4 |
| **DEC-13** (`AIG-D13`) | Sensitive Data Country Validators Baseline | `executive approval required` | Provisional, awaiting approval | 8-country national ID algorithm standard (US, UK, DE, FR, IN, SG, AU, CA) | AIG-DLP-2 |
| **DEC-14** (`AIG-D14`) | Separation of Duties & Administrative RBAC | `security approval required` | Provisional, awaiting approval | Software-enforced SoD: author $\ne$ approver; requester $\ne$ unmasker | AIG-DLP-1, DLP-5 |
| **DEC-15** | Cloud KMS Provider Selection & Key Hierarchy | `production infrastructure approval required` | Provisional, awaiting approval | Azure Key Vault Managed Identity candidate; mock/local in dev | AIG-DLP-1, DLP-5 |
| **DEC-16** | Production Database Engine Selection | `production infrastructure approval required` | Provisional, awaiting approval | SQLite for local/test execution; PostgreSQL dialect with RLS prepared | AIG-DLP-1, DLP-7 |
| **DEC-17** | Production Cloud Hosting Platform Selection | `production infrastructure approval required` | Provisional, awaiting approval | Microsoft Azure candidate platform (App Service / AKS) | AIG-DLP-1, DLP-7 |
| **DEC-18** | Jurisdiction Baseline for Structured Identifiers | `executive approval required` | Provisional, awaiting approval | Published algorithms for US, UK, DE, FR, IN, SG, AU, CA | AIG-DLP-2 |
| **DEC-19** | Minimum Aggregation Group Size for Privacy | `privacy or DPO approval required` | Provisional, awaiting approval | Minimum $k \ge 5$ distinct individuals required for reporting metrics | AIG-DLP-4, DLP-6 |
| **DEC-20** | Customer-Facing AI Security Gateway Deployment Scope | `vendor or commercial approval required` | Provisional, awaiting approval | Internal AI Gateway only; customer-facing inline gateway design-only | AIG-DLP-5 |
| **DEC-21** | Named Human Independent Validator for Sign-Off | `executive approval required` | Provisional, awaiting approval | AI operates as implementer/validator; production requires named human | AIG-DLP-7 |

---

## 3. Detailed Decision Records (DEC-01 through DEC-14)

### DEC-01 (`AIG-D01`): Database Storage & Multi-Tenant Isolation Architecture
* **Category:** `engineering decision within this authorization`
* **Context:** AI Guardian requires persistent storage for policies, event metadata, applications, and metrics. Legacy code contains an unisolated `/api/persistence/*` store (`G-01`).
* **Options Considered:**
  * *Option A:* Store data in dedicated, schema-isolated `aig_*` tables with composite `tenant_id` primary/foreign keys, `TenantDbGuard` middleware, and PostgreSQL Row-Level Security (RLS).
  * *Option B:* Reuse existing generic `persistence` key-value blob store with client-supplied tenant identifiers.
  * *Option C:* Spin up completely separate physical databases per tenant.
* **Provisional Safe Default:** **Option A (Dedicated `aig_*` tables with strict programmatic and RLS isolation).**
* **Justification:** Eliminates cross-tenant data leakage risks (`T-03`, `T-32`); satisfies enterprise SOC 2 and ISO 27001 isolation criteria without excessive infrastructure overhead.

---

### DEC-02 (`AIG-D02`): Detection Strategy for In-Memory Inline Gateways
* **Category:** `engineering decision within this authorization`
* **Context:** Pre-flight prompt inspection must evaluate secrets, PII, and sensitive records within millisecond budgets without introducing external third-party data leakage.
* **Options Considered:**
  * *Option A (Deterministic First Hybrid):* Fast, in-memory deterministic detectors (compiled RegEx, Luhn/Mod-97/Verhoeff checksums, Exact Data Match hashes) run inline on every prompt. Optional LLM classifier runs asynchronously or advisively only.
  * *Option B (LLM-Only):* Route every prompt to a hosted LLM classifier (e.g. Gemini 1.5 Flash) for intent and classification analysis.
  * *Option C (Static RegEx Only):* Pure regular expressions without checksum verification or exact data matching.
* **Provisional Safe Default:** **Option A (Deterministic First Hybrid).**
* **Justification:** Guarantees sub-50ms inline execution; eliminates prompt injection bypasses (`T-16`); avoids sending raw tenant prompts to third-party model providers (`T-17`).

---

### DEC-03 (`AIG-D03`): Employee Identity Privacy & Pseudonymisation Model
* **Category:** `privacy or DPO approval required`
* **Context:** Monitoring employee AI interactions presents acute workplace surveillance and GDPR/works council risks if identities are displayed in cleartext.
* **Options Considered:**
  * *Option A:* Pseudonymise all employee identities at ingestion using `HMAC-SHA256(email, tenant_salt)`. Identity unmasking requires formal case justification and dual-custody DPO approval.
  * *Option B:* Store and display employee emails/usernames in cleartext to security analysts.
  * *Option C:* Irreversibly hash employee identifiers with no possibility of unmasking, even during formal forensic investigations.
* **Provisional Safe Default:** **Option A (Salted Pseudonymisation with Controlled Unmasking).**
* **Justification:** Complies with GDPR Art. 25/32 (Data Protection by Design) and German Works Constitution Act (§87 BetrVG) while preserving essential forensic capability for critical data theft investigations.

---

### DEC-04 (`AIG-D04`): Payload Retention & Content Capture Policy
* **Category:** `privacy or DPO approval required`
* **Context:** Legacy `LiveMonitoringPipeline.ts` defaults to preserving full raw payloads in SQLite (`G-13`). Storing raw prompts in DLP databases turns Skanda into a high-value data leak target.
* **Options Considered:**
  * *Option A:* Strictly zero raw prompt storage in `aig_events`. Prompts inspected in volatile memory only and discarded. Content capture is a separate, default-OFF, customer-managed encrypted cage requiring dual CISO/DPO sign-off.
  * *Option B:* Persist all prompt texts and LLM responses in the database for auditing.
  * *Option C:* Ban all content capture under all circumstances with zero exception capability.
* **Provisional Safe Default:** **Option A (Zero Raw Payload in Core; Default-OFF Encrypted Cage).**
* **Justification:** Enforces data minimisation; mitigates critical data disclosure threats (`T-12`); protects Skanda from becoming a centralized repository of exfiltrated enterprise secrets.

---

### DEC-05 (`AIG-D05`): Ingestion Webhook Credential Management
* **Category:** `security approval required`
* **Context:** Current ZTNA webhook pipeline shares a single process-wide secret (`process.env.ZTNA_WEBHOOK_SECRET`) across all tenants (`G-08`).
* **Options Considered:**
  * *Option A:* Provision unique, per-tenant, per-integration HMAC-SHA256 signing keys stored as KMS-wrapped references in `aig_integration_keys`. Reject any payload where credential tenant contradicts payload tenant.
  * *Option B:* Retain global shared webhook secret across all tenants.
  * *Option C:* Unauthenticated webhooks relying solely on IP allowlists.
* **Provisional Safe Default:** **Option A (Per-Tenant KMS-Wrapped Credentials).**
* **Justification:** Eliminates cross-tenant telemetry spoofing (`T-06`, `T-07`); satisfies multi-tenant security architecture principles.

---

### DEC-06 (`AIG-D06`): Enforcement Truthfulness & Readback Protocol
* **Category:** `security approval required`
* **Context:** Past UI components (`FEATGenAIRiskSentinel.tsx`, red-team wizard) presented fabricated `BLOCKED` states with `Math.random()` hashes (`AIG-F03`).
* **Options Considered:**
  * *Option A:* Multi-state enforcement lifecycle (`REQUESTED` $\rightarrow$ `ACKNOWLEDGED` $\rightarrow$ `CONFIRMED` $\rightarrow$ `FAILED`). Enforcements marked `CONFIRMED_BLOCKED` only upon cryptographically verified PEP readback or gateway socket drop.
  * *Option B:* Optimistic reporting: mark all requested blocks as `CONFIRMED` upon webhook dispatch.
  * *Option C:* Monitor-only mode with zero blocking claims.
* **Provisional Safe Default:** **Option A (Verifiable Readback Confirmation).**
* **Justification:** Prevents fraudulent compliance reporting (`T-24`, `T-51`); delivers defensible audit evidence for ISO 42001 and SOC 2 audits.

---

### DEC-07 (`AIG-D07`): Shadow AI Discovery & Multi-Layer Coverage Engine
* **Category:** `engineering decision within this authorization`
* **Context:** Organisations cannot monitor 100% of devices or browsers. Claiming "total enterprise coverage" is misleading.
* **Options Considered:**
  * *Option A:* Multi-layer coverage engine correlating Layer 1 (IdP) directory baselines against Layers 2–5 telemetry. Explicitly report unmonitored populations and blind spots as `NOT_MONITORED`.
  * *Option B:* Assume all active employees are covered if an SWG is connected.
  * *Option C:* Only report discovered apps without population coverage context.
* **Provisional Safe Default:** **Option A (Multi-Layer Correlation with Explicit Blind Spots).**
* **Justification:** Mathematical truthfulness; alerts CISOs to critical unmonitored gaps (e.g. personal unmanaged devices, uninspected browsers) without false confidence (`T-49`, `T-54`).

---

### DEC-08 (`AIG-D08`): Policy Evaluation Model & Conflict Precedence
* **Category:** `security approval required`
* **Context:** Policies define whether sensitive data transfers to AI applications are allowed, blocked, warned, or redacted.
* **Options Considered:**
  * *Option A:* Deterministic PDP reusing ZTNA algorithms: Deny-by-default, most-restrictive-action wins (`BLOCK` > `REDACT` > `WARN` > `ALLOW`), immutable versioning, full decision trace, and pre-deployment simulation.
  * *Option B:* First-matching rule execution order (firewall style).
  * *Option C:* Permissive default: allow all traffic unless explicitly blocked.
* **Provisional Safe Default:** **Option A (Deny-by-Default, Most-Restrictive-Wins PDP).**
* **Justification:** Predictable security behavior; mathematical determinism; prevents rule ordering race conditions and policy bypasses (`T-19`).

---

### DEC-09 (`AIG-D09`): Decommissioning of Fabricated Telemetry & Mock Enforcements
* **Category:** `engineering decision within this authorization`
* **Context:** `server.ts:7293` boots `TelemetryIngestionPipeline.ts`, which generates synthetic Microsoft telemetry and passes for `tenant-acme` (`AIG-F01`).
* **Options Considered:**
  * *Option A:* Completely disable and decommission mock generators in production; replace with authenticated telemetry receivers. Remove random hash generators from UI wizards.
  * *Option B:* Keep mock generators active for demo tenants alongside real tenants.
  * *Option C:* Gated by an environment variable, defaulting to enabled.
* **Provisional Safe Default:** **Option A (Decommission Synthetic Generators in Production).**
* **Justification:** Preserves audit integrity; prevents contaminated data in multi-tenant persistence stores.

---

### DEC-10 (`AIG-D10`): Evidence Hub & Audit Trail Integration
* **Category:** `engineering decision within this authorization`
* **Context:** AI Guardian must log decisions and generate compliance artifacts.
* **Options Considered:**
  * *Option A:* Directly reuse platform `DurableAuditLedger` (append-only hash chain) and `SecureEvidenceService` (canonical SHA-256 artifacts).
  * *Option B:* Create a separate, isolated audit log file for AI Guardian.
  * *Option C:* Write audit logs directly to standard application stdout/stderr logs.
* **Provisional Safe Default:** **Option A (Direct Reuse of Platform Audit & Evidence Hub).**
* **Justification:** Unifies enterprise audit trail; leverages existing tamper-evident Merkle hash chaining; eliminates redundant logging infrastructure.

---

### DEC-11 (`AIG-D11`): Incident Lifecycle & CAPA Integration
* **Category:** `engineering decision within this authorization`
* **Context:** When a critical sensitive data exposure occurs, how should the incident be tracked and remediated?
* **Options Considered:**
  * *Option A:* High-severity DLP incidents automatically generate platform Findings linked to `CapaLifecycleEngine` and update the enterprise Risk Register.
  * *Option B:* Maintain a siloed, standalone DLP incident list within AI Guardian.
  * *Option C:* Send email alerts only without platform incident tracking.
* **Provisional Safe Default:** **Option A (Automated Promotion to Platform Findings & CAPA).**
* **Justification:** Integrates AI risk directly into enterprise GRC; ensures formal remediation, root-cause analysis, and verified closure for ISO 42001 compliance.

---

### DEC-12 (`AIG-D12`): Performance & Inline Latency Budget
* **Category:** `engineering decision within this authorization`
* **Context:** Pre-flight gateway inspection sits directly in the user interaction path. Excessive latency degrades adoption and invites shadow AI bypasses.
* **Options Considered:**
  * *Option A:* Enforce strict latency budget ($p95 < 100\text{ ms}$, hard circuit breaker at $200\text{ ms}$). In-memory deterministic detectors first. Configurable fail-closed or fail-open policy on timeout.
  * *Option B:* Allow unbounded inspection latency to guarantee deep content analysis.
  * *Option C:* Asynchronous inspection only (inspect after prompt has already reached LLM).
* **Provisional Safe Default:** **Option A (Strict 100ms Budget with Hard Circuit Breaker).**
* **Justification:** Protects user experience while preventing data exfiltration before network transmission (`T-25`).

---

### DEC-13 (`AIG-D13`): Sensitive Data Country Validators Baseline
* **Category:** `executive approval required`
* **Context:** National identity numbers (e.g. SSN, Aadhaar, NIR) must be detected accurately without overwhelming false positive rates.
* **Options Considered:**
  * *Option A:* Standardize on an initial 8-country baseline (US, UK, DE, FR, IN, SG, AU, CA) implementing official government mathematical checksum algorithms (Mod-11, Mod-97, Verhoeff, Luhn).
  * *Option B:* Implement regex-only pattern matching for all 195 countries without checksums.
  * *Option C:* Restrict detection strictly to US SSN and international credit cards.
* **Provisional Safe Default:** **Option A (8-Country Checksum Validated Baseline).**
* **Justification:** High accuracy ($\ge 98\%$ recall, $\ge 95\%$ precision); minimizes false positive alert fatigue; verified against official government specifications.

---

### DEC-14 (`AIG-D14`): Separation of Duties & Administrative RBAC
* **Category:** `security approval required`
* **Context:** Prevention of insider snooping and rogue policy tampering.
* **Options Considered:**
  * *Option A:* Enforce software-level Separation of Duties (SoD): Policy author $\ne$ Policy approver; Unmasking requester $\ne$ Unmasking approver; Dual CISO/DPO sign-off for content capture.
  * *Option B:* Single platform super-admin role with unrestricted permissions.
  * *Option C:* Rely on organizational policy without software enforcement.
* **Provisional Safe Default:** **Option A (Software-Enforced Separation of Duties).**
* **Justification:** Essential for SOC 2 Type II trust criteria, ISO 27001 Annex A.6.1.2, and EU AI Act governance requirements.

---

## 4. Open & Extended Decisions Register (DEC-15 through DEC-21)

### DEC-15: Cloud KMS Provider Selection & Key Hierarchy
* **Category:** `production infrastructure approval required`
* **Context:** Decommissioning static master key (`FIND-004`). Requires hardware-backed envelope encryption for per-tenant DEKs with zero static secrets on disk.
* **Options Considered:**
  * *Option A (Azure Key Vault with Managed Identity):* Cloud-native HSM envelope encryption via `@azure/identity` (`DefaultAzureCredential`). Workload identity authenticates the runtime with zero disk credentials.
  * *Option B (AWS KMS with IRSA):* Cloud-native AWS envelope encryption using IAM pod identity.
  * *Option C (HashiCorp Vault Enterprise):* Self-hosted transit secrets engine.
* **Provisional Safe Default:** **Option A (Azure Key Vault Managed Identity Candidate)**. In development/test environments, use `LocalDevelopmentKmsProvider` that refuses to run in production.
* **Status:** `Provisional, awaiting approval`.
* **Impacted Phases:** `AIG-DLP-1`, `AIG-DLP-5`.

---

### DEC-16: Production Database Engine Selection
* **Category:** `production infrastructure approval required`
* **Context:** Authoritative database in local repository is SQLite (`data/skanda.sqlite`). Enterprise production deployment requires PostgreSQL with Row-Level Security (`FORCE ROW LEVEL SECURITY`).
* **Options Considered:**
  * *Option A (Dual Dialect):* SQLite for local development and test automation (strictly guarded from authoritative DB); PostgreSQL 15+ for staging and production deployments.
  * *Option B (PostgreSQL Only):* Eliminate SQLite entirely; require PostgreSQL for all local runs.
  * *Option C (SQLite in Production):* Deploy SQLite in production with application-level tenant isolation.
* **Provisional Safe Default:** **Option A (Dual Dialect: SQLite in Dev/Test, PostgreSQL in Staging/Prod).**
* **Status:** `Provisional, awaiting approval`.
* **Impacted Phases:** `AIG-DLP-1`, `AIG-DLP-7`.

---

### DEC-17: Production Cloud Hosting Platform Selection
* **Category:** `production infrastructure approval required`
* **Context:** Determining deployment topology and container execution environment for production activation.
* **Options Considered:**
  * *Option A (Microsoft Azure AKS / Container Apps):* Aligns with Microsoft 365, Purview, Entra ID, and Key Vault integration strategy.
  * *Option B (AWS EKS / ECS):* Alternative cloud target.
  * *Option C (On-Premises Kubernetes):* Self-hosted enterprise installation.
* **Provisional Safe Default:** **Option A (Microsoft Azure AKS / App Service candidate).**
* **Status:** `Provisional, awaiting approval`.
* **Impacted Phases:** `AIG-DLP-1`, `AIG-DLP-7`.

---

### DEC-18: Jurisdiction Baseline for Structured Identifiers
* **Category:** `executive approval required`
* **Context:** Scope of statutory structured identifiers to detect and validate out of the box.
* **Options Considered:**
  * *Option A (Tier-1 G20 8-Jurisdiction Standard):* US (SSN, EIN), UK (NINO, NHS), DE (Steuer-ID), FR (NIR), IN (Aadhaar, PAN), SG (NRIC/FIN), AU (TFN), CA (SIN).
  * *Option B (US-Only):* Restrict out-of-the-box detection to US identifiers.
  * *Option C (Global Unvalidated Regex):* 50+ jurisdictions with pattern-only regex.
* **Provisional Safe Default:** **Option A (Tier-1 8-Jurisdiction Standard with Cited Algorithms).**
* **Status:** `Provisional, awaiting approval`.
* **Impacted Phases:** `AIG-DLP-2`.

---

### DEC-19: Minimum Aggregation Group Size for Privacy
* **Category:** `privacy or DPO approval required`
* **Context:** Department-level and team-level metrics risk re-identifying individuals if team sizes are small (k-anonymity violation).
* **Options Considered:**
  * *Option A:* Minimum $k \ge 5$ distinct employees required before aggregated department DLP metrics are displayed. Smaller groups report `INSUFFICIENT_COHORT_SIZE`.
  * *Option B:* Minimum $k \ge 10$ distinct employees.
  * *Option C:* No minimum cohort threshold (display metrics regardless of cohort size).
* **Provisional Safe Default:** **Option A ($k \ge 5$ Minimum Cohort Threshold).**
* **Status:** `Provisional, awaiting approval`.
* **Impacted Phases:** `AIG-DLP-4`, `AIG-DLP-6`.

---

### DEC-20: Customer-Facing AI Security Gateway Deployment Scope
* **Category:** `vendor or commercial approval required`
* **Context:** Distinguishing between internal AI Gateway (routing Skanda's own model calls) and customer-facing AI security gateway (inspecting all enterprise employee AI traffic).
* **Options Considered:**
  * *Option A:* Internal AI Gateway implemented in core platform; customer-facing proxy gateway built as design-only specification and decoupled microservice candidate.
  * *Option B:* Build and deploy customer-facing reverse proxy directly inside main Skanda monolith.
  * *Option C:* Discard customer-facing gateway; rely exclusively on API connectors.
* **Provisional Safe Default:** **Option A (Internal AI Gateway Core; Customer Proxy Design-Only).**
* **Status:** `Provisional, awaiting approval`.
* **Impacted Phases:** `AIG-DLP-5`.

---

### DEC-21: Named Human Independent Validator for Production Sign-Off
* **Category:** `executive approval required`
* **Context:** Directive Section 1.8 dictates that AI assistant cannot serve as independent validator for production release certification.
* **Options Considered:**
  * *Option A:* Designate Lead External Security Assessor or corporate Head of Infosec as Named Independent Human Validator for Gates 4–7.
  * *Option B:* Allow automated CI/CD test passes to serve as final production sign-off.
* **Provisional Safe Default:** **Option A (Named Independent Human Validator Required for Production Release).**
* **Status:** `Provisional, awaiting approval`.
* **Impacted Phases:** `AIG-DLP-7`.

---

## 4. Phase AIG-DLP-1 Decision Implementation Summary (2026-11-19)

During Phase AIG-DLP-1, the following provisional safe defaults were formally implemented and verified via automated test suites:
- **DEC-01 (Database Schema & RLS Architecture):** Additive DDL proposal `018_ai_guardian_security_foundation.sql` authored with composite primary keys and PostgreSQL RLS policies; `SchemaPresenceGuard` implemented and verified via disposable rehearsal test.
- **DEC-04 (Payload Retention & Content Capture):** `rawPayloadPreserved: false` hardcoded; allowlist instrumentation filter and SHA-256 metadata-only persistence verified with raw DB canary byte scan.
- **DEC-09 (Decommissioning Boot Telemetry):** Unconditioned timer removed from `server.ts`; fail-closed pure function `shouldStartSyntheticTelemetry` and immutable provenance verified.
- **DEC-10 (Evidence Hub & Audit Trail):** State transitions and activation approvals integrated with `EnterpriseAuditService`.
- **DEC-14 (Separation of Duties & Administrative RBAC):** Dual-custody `ActivationLockGuard` programmatically prevents requester from self-approving capability activations (`SELF_APPROVAL_PROHIBITED`).
- **DEC-15 (KMS Provider & Key Hierarchy):** Abstract `KeyProvider` port implemented; static literal eradicated from source; AES-256-GCM envelope with canonical AAD context binding verified; fail-closed production guards and dual-read legacy support active.
- **DEC-16 (Database Engine Selection):** SQLite supported in local/test; PostgreSQL additive DDL and RLS specification prepared; authoritative SQLite database protected with zero writes.

---

## 5. Phase AIG-DLP-1.1 Decision Implementation Summary (2026-11-19)

During Phase AIG-DLP-1.1, the following formal architectural decisions were adopted, implemented, and verified:

### DEC-22: ZTNA Webhook Per-Tenant Credential Binding & Replay Isolation
* **Category:** `security approval required`
* **Context:** Remediation of `FIND-006` (shared global webhook secret permitting cross-tenant event forgery).
* **Decision:** Implemented [`server/services/ztna/ZtnaWebhookVerificationService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/ztna/ZtnaWebhookVerificationService.ts). Tenant identity is derived strictly from cryptographic credentials resolved via `x-ztna-key-id` rather than caller-supplied body or query parameters. Signatures are calculated on raw request buffers before JSON parsing. Enforces constant-time `crypto.timingSafeEqual`, $\pm 300\text{s}$ timestamp skew tolerance, atomic durable replay caching (`tenantId\0nonce`), zero-downtime rotation overlap, immediate revocation, fail-closed schema presence guards, and `ActivationLockGuard` check on `EXTERNAL_INTEGRATIONS`. Verified via `tests/ai-guardian/ws1-webhook-security.test.ts` (15/15 PASS, 3 mutants killed).

### DEC-23: Activation Lock Principal-Based Segregation of Duties & Distributed Multi-Process Persistence
* **Category:** `security approval required`
* **Context:** Remediation of `FIND-015` (email-alias SoD bypass and in-memory process volatility).
* **Decision:** Hardened `ActivationLockGuard` in [`server/services/aiGuardian/activationLock.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/activationLock.ts). Enforces dual custody on immutable principal identifiers (`scope.actorId`), strictly preventing same-principal approval via email aliases. Integrated SQLite database backing (`aig_activation_gates`) enabling multi-process distributed synchronization with fail-closed behavior on unapplied schemas, and measured sub-millisecond revocation propagation latency ($0.08\text{ms}$). Verified via `tests/ai-guardian/ws3-activation-lock-multiprocess.test.ts` (5/5 PASS, 3 mutants killed).
