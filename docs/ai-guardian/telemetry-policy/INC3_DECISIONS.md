# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# PROVISIONAL ARCHITECTURE DECISIONS REGISTER

**Document ID:** `SKANDA-AIG-EXT-INC3-DEC-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `ARCHITECTURE DECISIONS REGISTER (PROVISIONAL)`  
**Status:** `PROVISIONAL – AWAITING FORMAL STAKEHOLDER APPROVAL`  
**Target Branch:** `ai-guardian/gate-3b`  
**Date:** 2026-11-20  

---

## 1. PURPOSE & DECISION CATEGORIES

In accordance with Directive `SKANDA-AIG-EXT-INC3-001` Section 0.1, Section 1, and the Invocation block, this register records all architectural decisions adopted in Increment 3. Every decision is categorized as **Provisional, awaiting approval**, documents the context, alternatives considered, technical rationale, and impact.

---

## 2. DECISIONS REGISTER (DEC-INC3-01 TO DEC-INC3-10)

### DEC-INC3-01: Offline and Degraded-State Enforcement Matrix (Fail-Open vs. Fail-Closed)
* **Category:** Security & Privacy Policy (Category: Core Safety Boundary)
* **Context:** When the browser extension is disconnected from Skanda (`SERVER_UNAVAILABLE`) or the cached policy is expired (`EXPIRED_CACHED`), the system must determine the default enforcement mode.
* **Options Considered:**
  1. Universal Block-All: Block all prompt submissions across all platforms when policy cannot be verified.
  2. Unrestricted Allow: Allow all prompts without inspection when server is offline.
  3. Restricted Baseline (Recommended): Enforce the embedded, versioned baseline shipped inside the extension build. High-risk patterns (private keys, AWS API keys, cleartext credentials) are BLOCKED; moderate risk (PII, confidential marks) triggers WARN; normal prompts are ALLOWED. Display "Extension protection degraded" banner.
* **Decision:** **Adopt Option 3 (Restricted Baseline).**
* **Rationale:** A universal block-all breaks enterprise productivity when employees travel or experience temporary offline conditions. An unrestricted allow creates an invisible data leakage hole. The embedded baseline ensures known critical secrets are blocked locally while keeping productivity intact.
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-02: Trust Path Architecture (Pinned Root vs. Pinned Signing Keys)
* **Category:** Cryptographic Architecture (Category: Trust Roots)
* **Context:** The extension needs a method to authenticate policy packages signed by the backend.
* **Options Considered:**
  1. Pinned Signing Keys Only: Pin individual ES256 policy signing public keys in extension code.
  2. Pinned Root Public Key + Signed Trust Manifest (Recommended): Pin one or two Trust Root public keys in extension code. Deliver signing keys dynamically via a Trust Manifest (JWS signed by the Root Key) with monotonic epochs and expiration.
* **Decision:** **Adopt Option 2 (Pinned Root + Signed Trust Manifest).**
* **Rationale:** Option 1 requires an extension web store release every time a signing key rotates or is revoked. Option 2 enables immediate server-side key rotation and emergency revocation via a new epoch manifest, while maintaining a mathematically anchored root of trust.
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-03: Policy Signature Format (JWS over Transmitted Bytes vs. Canonical JSON)
* **Category:** Cryptographic Verification (Category: Signature Integrity)
* **Context:** Digital signatures over structured JSON can diverge due to key ordering, float serialization, and whitespace canonicalization differences between Node.js and browser runtimes.
* **Options Considered:**
  1. Canonical JSON (RFC 8785) with raw signature.
  2. JSON Web Signature (JWS, RFC 7515) over exact transmitted payload bytes (Recommended).
* **Decision:** **Adopt Option 2 (JWS ES256 over exact transmitted payload bytes).**
* **Rationale:** JWS verifies the raw UTF-8 octets as transmitted before parsing. The extension verifies the signature over `headerB64.payloadB64` directly, eliminating any canonicalization ambiguity. Furthermore, JWS ES256 uses IEEE P1363 raw $r \parallel s$ signatures which WebCrypto natively generates and validates without ASN.1 DER conversion traps.
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-04: Session Lifecycle & Platform Detection Events
* **Category:** Privacy & Surveillance Boundary (Category: Data Minimization)
* **Context:** Candidate event types `AI_SESSION_STARTED`, `AI_SESSION_ENDED`, and `AI_PLATFORM_DETECTED` reveal employee workday activity patterns.
* **Options Considered:**
  1. Enabled by default with full timestamp logging.
  2. Disabled by default; enabled only by explicit policy setting and governing capability (Recommended).
  3. Aggregate-only server-side analytics.
* **Decision:** **Adopt Option 2 (Disabled by default; explicit policy opt-in).**
* **Rationale:** In accordance with the Employee Monitoring Privacy Standard and GDPR Article 5(1)(c), intrusive session tracking must not be active by default. Security decision events (`PROMPT_BLOCKED`, `PROMPT_WARNED`) provide full DLP coverage without behavioral surveillance.
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-05: Deferral of Custom Tenant Regex & Dictionaries
* **Category:** Scope & Safety Engineering (Category: Architecture Scope)
* **Context:** Tenant administrators may desire custom regular expressions or keyword dictionaries delivered via policy.
* **Options Considered:**
  1. Implement custom regex evaluation in Increment 3.
  2. Defer custom patterns to the Advanced Detection Increment (Recommended).
* **Decision:** **Adopt Option 2 (Defer custom patterns to Advanced Detection Increment).**
* **Rationale:** Distributing custom regex to every browser extension exposes sensitive tenant intellectual property to endpoint memory scraping and risks catastrophic Regular Expression Denial of Service (ReDoS) in the extension background worker. Safe custom evaluation requires an isolated sandboxed engine.
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-06: Tenant Policy Composition Bounds over Platform Baseline
* **Category:** Policy Governance (Category: Governance Hierarchy)
* **Context:** Determining how tenant-specific settings compose with platform baseline rules.
* **Options Considered:**
  1. Tenant settings can override any rule, including platform security minimums.
  2. Tenant settings can strengthen or tune categories, but cannot weaken platform floor rules (Recommended).
* **Decision:** **Adopt Option 2 (Strict platform floor bounds).**
* **Rationale:** Skanda platform mandates that critical secret leak prevention (e.g. AWS root keys, unencrypted private keys) cannot be disabled by a tenant administrator. Tenant policy can elevate warnings to blocks or adjust thresholds, but cannot disable core safety floors.
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-07: Time Bounds & Batch Limits (Default Values)
* **Category:** Operational Thresholds (Category: Performance & Resource Limits)
* **Context:** Defining operational parameters for telemetry ingestion and policy freshness.
* **Decision:**
  * `MAX_BATCH_SIZE`: 100 events per request.
  * `MAX_EVENT_AGE`: 30 days (older events rejected).
  * `MAX_CLOCK_SKEW_FUTURE`: 300 seconds (future events beyond 5m rejected).
  * `MAX_OFFLINE_AGE`: 7 days (policy transitions to `EXPIRED_CACHED` after 7 days without server sync).
  * `STATUS_DOCUMENT_VALIDITY`: 24 hours (signed policy status document expires after 1 day to prevent freeze attacks).
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-08: Telemetry Retention Defaults & Legal Hold
* **Category:** Data Governance (Category: Retention)
* **Context:** Data lifecycle management for ingested telemetry events.
* **Decision:**
  * Retention default: 90 days.
  * Purge mechanism in Increment 3: Dry-run planning only (no automated destructive purges).
  * Legal Hold flag on tenant: overrides retention rules; records under legal hold are preserved indefinitely.
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-09: Policy Administration Role & Permission Mapping
* **Category:** Identity & Access Management (Category: RBAC)
* **Context:** Authoring and approving policies in the absence of a dedicated UI.
* **Decision:**
  * `POLICY_AUTHOR`: Mapped to `SECURITY_ADMIN` or `COMPLIANCE_OFFICER`.
  * `POLICY_APPROVER`: Mapped to `EXECUTIVE` or `CISO`.
  * Segregation of Duties: Author ID and Approver ID must be strictly distinct. Single-actor author+approve is prohibited.
* **Status:** Provisional, awaiting formal approval.

### DEC-INC3-10: Pinned Route Namespace
* **Category:** API Governance (Category: Architecture Alignment)
* **Context:** Alignment of route namespaces across increments.
* **Decision:**
  * Telemetry routes: `/api/v1/ai-guardian/telemetry/*`
  * Policy routes: `/api/v1/ai-guardian/policy/*`
  * Device routes (from Inc 2): `/api/v1/ai-guardian/device/*`
* **Rationale:** Matches repository conventions established in Increment 1 and Increment 2.
* **Status:** Provisional, awaiting formal approval.
