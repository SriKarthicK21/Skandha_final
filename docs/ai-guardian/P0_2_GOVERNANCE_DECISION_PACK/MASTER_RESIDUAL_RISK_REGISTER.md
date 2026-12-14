# MASTER RESIDUAL RISK REGISTER

```
================================================================================
RECORD IDENTIFIER   : SKD-AIG-P0.2-DOC-007
PROGRAMME           : Skanda AI Guardian (Enterprise DLP / Increment 4)
DOCUMENT VERSION    : 0.1
CREATION DATE       : 2026-11-24
CLASSIFICATION      : RESTRICTED – INTERNAL GOVERNANCE ONLY
RESPONSIBLE ROLE    : Information Security & Risk Management (To be formally assigned)
APPROVAL STATUS     : NOT_APPROVED – PENDING HUMAN RISK OWNER DECISION
EVIDENCE REFERENCES : INC-RBAC-LMR-002; P0.1 Assurance Report (016DE2C6872D...);
                      SKD-AIG-P0.2-DOC-002; SKD-AIG-P0.2-DOC-006;
                      EMPLOYEE_MONITORING_PRIVACY_STANDARD.md (CD893AB2A06E...)
CHANGE HISTORY      : 2026-11-24 v0.1 Initial consolidation under Directive P0.2
================================================================================
```

---

## 1. EXECUTIVE SUMMARY & RISK PROFILE

This Master Residual Risk Register consolidates all verified code-level vulnerabilities, governance blockers, privacy/statutory dependencies, and design-stage architectural risks identified across the AI Guardian programme baseline.

> [!IMPORTANT]
> **Strict Separation of Risk Types:**
> In compliance with Section 6 of Directive P0.2, governance blockers (missing human authorizations or unformed committees) and privacy dependencies (statutory employee-boundary determinations) are **not** conflated with code vulnerabilities. Code-level vulnerabilities represent active exploitable flaws in existing repository source files, whereas design-stage risks represent architectural threats in unbuilt components.

### 1.1 Summary Metrics by Risk Type

| Risk Type | Total Count | Critical (15–25) | High (10–14) | Medium (5–9) | Low (1–4) | Primary Treatment |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **SECURITY_VULNERABILITY** (Code-Level) | 2 | 1 | 1 | 0 | 0 | Remediate (Code Patch) |
| **GOVERNANCE_BLOCKER** (Missing Authority) | 5 | 2 | 3 | 0 | 0 | Human Ratification / Key Ceremony |
| **PRIVACY_DEPENDENCY** (Legal / Boundary) | 4 | 1 | 2 | 1 | 0 | Legal Assessment / DPO Sign-off |
| **DELIVERY_OR_DESIGN_RISK** (Architecture) | 10 | 0 | 4 | 5 | 1 | Engineering Design & Defense-in-Depth |
| **TOTAL CONSOLIDATED RISKS** | **21** | **4** | **10** | **6** | **1** | — |

---

## 2. RISK ASSESSMENT METHODOLOGY (PROPOSED ORDINAL SCALE)

Per Directive P0.2 Section 6.1 and Invocation Default, the following ordinal scoring rubric is applied. All evaluations are marked `ASSESSOR_PROPOSED` and remain pending confirmation by the formal Risk Owner.

### 2.1 Likelihood Scale (1 to 5)
- **1 – Rare:** Highly improbable; requires theoretical conditions or extreme external failure (< 5% probability).
- **2 – Unlikely:** Unlikely to occur under standard operating conditions; non-trivial barrier to entry (5%–20%).
- **3 – Possible:** Plausible scenario; standard threat vector or recurring organizational gap (21%–50%).
- **4 – Likely:** Highly probable; known path of least resistance or common operational defect (51%–80%).
- **5 – Almost Certain:** Inevitable without immediate structural control; standard default state (> 80%).

### 2.2 Impact Scale (1 to 5)
- **1 – Negligible:** Minor cosmetic or operational inconvenience; zero compliance, security, or tenant impact.
- **2 – Minor:** Limited internal disruption; contained within synthetic or non-sensitive tenant metadata.
- **3 – Moderate:** Disruption to a single tenant subsystem; potential localized audit non-conformity.
- **4 – Major:** Significant tenant isolation breach, regulatory non-compliance (GDPR/DPDP), or cryptographic compromise.
- **5 – Severe / Catastrophic:** Systemic multi-tenant cross-talk, statutory employee-surveillance liability, root key compromise.

### 2.3 Risk Bands (Likelihood × Impact)
$$\text{Risk Score} = \text{Likelihood} \times \text{Impact} \quad (1 \text{ to } 25)$$
- **LOW (1–4):** Acceptable with standard operational hygiene.
- **MEDIUM (5–9):** Requires monitored controls and architectural review before enterprise pilot.
- **HIGH (10–14):** Blocks production gating; requires targeted mitigation before Phase 08.
- **CRITICAL (15–25):** Complete programme block; prohibits Phase progression and capability activation.

---

## 3. SECTION I: CODE-LEVEL VULNERABILITIES (EXISTING CODEBASE)

These entries represent actively verified flaws in the current repository code, requiring dedicated engineering containment directives.

### AIG-RR-001: Permissive Unknown-Role Fallback Privilege Elevation
- **Type:** `SECURITY_VULNERABILITY`
- **Category:** Authorization & Access Control
- **Description:** In `server/rbac/permissions.ts` line 637, `mapLegacyRoleToCanonical()` falls through to `default: return ROLES.GRC_ANALYST;`. Any unmapped or invalid role string in a JWT or DB confers 23 active GRC Analyst permissions.
- **Threat Scenario:** An unauthenticated or low-privilege user presenting an arbitrary role string (e.g., `role: "guest"` or `role: "test"`) is automatically granted write access to risks, controls, remediation items, and AI systems.
- **Affected Asset:** `server/rbac/permissions.ts` (SHA-256: `F1257D15F8BFA38FEED2A0621B2562AA669C4E043BDAC33886E6CDD2C6E2225C`), Platform RBAC Engine.
- **Likelihood:** 4 (Likely) | **Impact:** 5 (Severe) | **Inherent Score:** 20 (`CRITICAL`)
- **Existing Controls:** Verified P0.1 route containment middleware in `server/routes/liveMonitoringRoutes.ts`; zero controls on unshielded core GRC endpoints.
- **Residual Risk:** Likelihood 4 × Impact 5 = 20 (`CRITICAL`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Platform Engineering Owner)
- **Treatment:** Mitigate (Apply fail-closed proposal per `SKD-AIG-P0.2-DOC-006`).
- **Required Evidence:** Explicit containment directive; regression suite verifying 403 Forbidden for all unrecognized strings.
- **Closure Criteria:** `mapLegacyRoleToCanonical` returns `null`/`GUEST` with 0 permissions; synthetic test suite passes.
- **Related IDs:** `AIG-CAP-07`, `AIG-DEC-007`, `AIG-GATE-05`, `AIG-PH-03`.

### AIG-RR-002: Development Token Endpoint Exposure in Production Builds
- **Type:** `SECURITY_VULNERABILITY`
- **Category:** Authentication Security
- **Description:** The mock token generator endpoint (`/api/test/token` or mock bypasses) remains present in server routing tables without build-flag tree-shaking.
- **Threat Scenario:** An attacker in an enterprise environment invokes test token minting to obtain valid platform bearer tokens without IAM authentication.
- **Affected Asset:** Platform Server Routing (`server/server.ts`, `server/routes/auth.ts`).
- **Likelihood:** 3 (Possible) | **Impact:** 4 (Major) | **Inherent Score:** 12 (`HIGH`)
- **Existing Controls:** `NODE_ENV === 'production'` runtime checks in select handlers.
- **Residual Risk:** Likelihood 3 × Impact 4 = 12 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Platform Engineering Owner)
- **Treatment:** Mitigate (Hard compile-time exclusion of test routes in production builds).
- **Required Evidence:** Route inspection test confirming 404 Not Found on test endpoints in production bundles.
- **Closure Criteria:** Test endpoints completely excised from production server bundles.
- **Related IDs:** `AIG-CAP-14`, `AIG-DEC-007`, `AIG-GATE-05`, `AIG-PH-03`.

---

## 4. SECTION II: GOVERNANCE BLOCKERS (MISSING APPROVALS & CHARTERS)

These entries represent organizational, procedural, and compliance gates that prevent implementation authorization.

### AIG-RR-003: Unratified Governance Authorization & Missing Human Approvals
- **Type:** `GOVERNANCE_BLOCKER`
- **Category:** Programme Governance
- **Description:** Zero human approvals recorded across `AIG-GATE-01` through `AIG-GATE-07`. No named authority holders designated under Section 0.3.
- **Threat Scenario:** Engineering proceeds with feature implementation without corporate sponsor backing, legal sign-off, or budget authorization, resulting in regulatory censure or abandoned code.
- **Affected Asset:** AI Guardian Master Programme Scope & Legal Standing.
- **Likelihood:** 5 (Almost Certain) | **Impact:** 4 (Major) | **Inherent Score:** 20 (`CRITICAL`)
- **Existing Controls:** Mode D governance lock; Activation Lock engaged (`ACTIVATION_LOCK: ENGAGED`).
- **Residual Risk:** Likelihood 5 × Impact 4 = 20 (`CRITICAL`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Executive Sponsor)
- **Treatment:** Avoid (Prohibit source implementation until INC4-005 template is signed).
- **Required Evidence:** Signed INC4-005 Governance Pack with valid HA-1 to HA-8 criteria met.
- **Closure Criteria:** Formal ratification of `AIG-GATE-01` by executive leadership.
- **Related IDs:** `AIG-CAP-21`, `AIG-DEC-008`, `AIG-GATE-01`, `AIG-PH-01`.

### AIG-RR-004: Production Cryptographic Trust & KMS Ceremony Unperformed
- **Type:** `GOVERNANCE_BLOCKER`
- **Category:** Cryptographic Infrastructure
- **Description:** Production root signing keys, KMS/HSM integration, dual-custody parameters, and offline ceremony protocols remain unexecuted (`EVIDENCE_PENDING`).
- **Threat Scenario:** Extension builds signed with ephemeral or development keys deployed to endpoints, allowing adversary policy spoofing or malicious update injection.
- **Affected Asset:** AI Guardian Extension Trust Anchor & Policy Manifests.
- **Likelihood:** 4 (Likely) | **Impact:** 5 (Severe) | **Inherent Score:** 20 (`CRITICAL`)
- **Existing Controls:** Hard-coded development key restriction (`DEVELOPMENT_ONLY`); Activation Lock.
- **Residual Risk:** Likelihood 4 × Impact 5 = 20 (`CRITICAL`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: CISO / Cryptographic Lead)
- **Treatment:** Avoid (Prohibit production key activation until ceremony is completed).
- **Required Evidence:** Dual-custody key ceremony video/witness logs, HSM partition audit receipts.
- **Closure Criteria:** Formal completion and verification of `AIG-GATE-03`.
- **Related IDs:** `AIG-CAP-15`, `AIG-CAP-22`, `AIG-DEC-004`, `AIG-GATE-03`, `AIG-PH-04`.

### AIG-RR-018: Activation Lock Premature or Inadvertent Disengagement
- **Type:** `GOVERNANCE_BLOCKER`
- **Category:** Safety Interlocks
- **Description:** Activation Lock (`AIG_ACTIVATION_LOCKED = true`) could be disengaged without prerequisite governance criteria being fulfilled.
- **Threat Scenario:** A developer flips the configuration flag in development, inadvertently deploying unverified monitoring code to a pilot tenant.
- **Affected Asset:** Core Activation Interlock (`server/config/activationLock.ts`).
- **Likelihood:** 2 (Unlikely) | **Impact:** 5 (Severe) | **Inherent Score:** 10 (`HIGH`)
- **Existing Controls:** Explicit build assertions and Mode D directive non-negotiables.
- **Residual Risk:** Likelihood 2 × Impact 5 = 10 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: CISO)
- **Treatment:** Mitigate (Cryptographic hardware attestation requirement for lock release).
- **Required Evidence:** Multi-party signature file validating all 8 gates before flag release.
- **Closure Criteria:** Formal ratification of `AIG-DEC-005` by CISO and DPO.
- **Related IDs:** `AIG-CAP-07`, `AIG-DEC-005`, `AIG-GATE-01`, `AIG-PH-14`.

### AIG-RR-020: Production Key Revocation & Rotation Protocol Undefined
- **Type:** `GOVERNANCE_BLOCKER`
- **Category:** Cryptographic Operations
- **Description:** No operational runbook exists for revoking compromised intermediate signing keys or rotating root trust anchors across deployed endpoints.
- **Threat Scenario:** An extension intermediate private key leaks; administrators have no mechanism to invalidate the key on enterprise endpoints without breaking client connectivity.
- **Affected Asset:** Endpoint Trust Store & Revocation CRL/OCSP Infrastructure.
- **Likelihood:** 3 (Possible) | **Impact:** 4 (Major) | **Inherent Score:** 12 (`HIGH`)
- **Existing Controls:** Design-only lifecycle specification in INC4-006.
- **Residual Risk:** Likelihood 3 × Impact 4 = 12 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Security Operations / CISO)
- **Treatment:** Mitigate (Author and drill emergency revocation procedures).
- **Required Evidence:** Validated revocation runbook and automated CRL verification test.
- **Closure Criteria:** Sign-off of `CRYPTOGRAPHIC_TRUST_DECISION_PACK.md` operational section.
- **Related IDs:** `AIG-CAP-15`, `AIG-CAP-22`, `AIG-DEC-004`, `AIG-GATE-03`, `AIG-PH-04`.

### AIG-RR-021: Lack of Independent Third-Party Security & Privacy Assurance
- **Type:** `GOVERNANCE_BLOCKER`
- **Category:** Assurance & Compliance
- **Description:** No external penetration testing, cryptographic verification, or privacy audit has been conducted on the AI Guardian architecture (`AIG-GATE-08`).
- **Threat Scenario:** Undetected architecture flaws lead to post-launch CVEs or statutory enforcement by data protection authorities.
- **Affected Asset:** Enterprise Release Certification.
- **Likelihood:** 3 (Possible) | **Impact:** 4 (Major) | **Inherent Score:** 12 (`HIGH`)
- **Existing Controls:** Internal automated test suites (136 tests).
- **Residual Risk:** Likelihood 3 × Impact 4 = 12 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: CISO / Independent Auditor)
- **Treatment:** Transfer / Mitigate (Engage accredited external security assessor).
- **Required Evidence:** Independent Third-Party Assurance Report with zero open critical findings.
- **Closure Criteria:** Formal closure of `AIG-GATE-08`.
- **Related IDs:** `AIG-CAP-21`, `AIG-GATE-08`, `AIG-PH-14`.

---

## 5. SECTION III: PRIVACY & STATUTORY DEPENDENCIES (LEGAL DETERMINATIONS)

These entries represent requirements imposed by privacy standards, statutory labor laws, and cross-border data transfer regulations.

### AIG-RR-011: Covert Employee Monitoring Liability (BetrVG / GDPR Art. 88 / DPDP)
- **Type:** `PRIVACY_DEPENDENCY`
- **Category:** Regulatory & Statutory Compliance
- **Description:** Collecting user-level AI prompts or keystrokes triggers severe statutory labor liabilities under German Works Council Act (BetrVG §87(1) Nr. 6), GDPR Art. 88, and Indian DPDP Act.
- **Threat Scenario:** AI Guardian captures user prompt history attributed to employee identity, resulting in labor union injunctions, works council fines, and invalidation of evidence in disciplinary proceedings.
- **Affected Asset:** Corporate Legal Standing & Enterprise Contractual Terms.
- **Likelihood:** 4 (Likely) | **Impact:** 5 (Severe) | **Inherent Score:** 20 (`CRITICAL`)
- **Existing Controls:** Platform Privacy Boundary (`EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`); complete prohibition on user-attributed surveillance.
- **Residual Risk:** Likelihood 4 × Impact 5 = 20 (`CRITICAL`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Data Protection Officer & Works Council Lead)
- **Treatment:** Avoid (Permanent prohibition; strict classification as `EMPLOYEE_MONITORING = BLOCKED`).
- **Required Evidence:** Formal Works Council Co-Determination Agreement & Signed DPO Charter.
- **Closure Criteria:** DPO and Legal sign-off on `AIG-DEC-001` and `AIG-DEC-006`.
- **Related IDs:** `AIG-CAP-19`, `AIG-DEC-001`, `AIG-DEC-006`, `AIG-GATE-02`, `AIG-PH-02`.

### AIG-RR-012: Individual User Attribution in Security Telemetry
- **Type:** `PRIVACY_DEPENDENCY`
- **Category:** Telemetry Privacy
- **Description:** Security telemetry events could inadvertently capture corporate usernames, email addresses, or SSO GUIDs linked to specific sensitive prompt inspection triggers.
- **Threat Scenario:** Security operations dashboards display "User X triggered DLP Rule Y on ChatGPT", transforming security telemetry into workplace surveillance.
- **Affected Asset:** Telemetry Ingestion Pipeline (`server/routes/telemetry.ts`).
- **Likelihood:** 3 (Possible) | **Impact:** 4 (Major) | **Inherent Score:** 12 (`HIGH`)
- **Existing Controls:** Design standard restricting telemetry to pseudonymized Device IDs and aggregate rule IDs.
- **Residual Risk:** Likelihood 3 × Impact 4 = 12 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: DPO)
- **Treatment:** Mitigate (Enforce pseudonymized device-only telemetry schema in Telemetry Schema v2).
- **Required Evidence:** Schema v2 JSON validation suite verifying total absence of user-identifiable fields.
- **Closure Criteria:** DPO ratification of `AIG-DEC-002`.
- **Related IDs:** `AIG-CAP-13`, `AIG-CAP-16`, `AIG-DEC-002`, `AIG-GATE-02`, `AIG-PH-09`.

### AIG-RR-013: Cross-Border AI Telemetry Transfer without Standard Contractual Clauses
- **Type:** `PRIVACY_DEPENDENCY`
- **Category:** International Data Transfers
- **Description:** Telemetry emitted by multinational endpoints processed in centralized multi-tenant regions without validated Standard Contractual Clauses (SCCs) or Transfer Impact Assessments (TIAs).
- **Threat Scenario:** EU employee endpoint telemetry routed to US/India data centers without Schrems II compliant supplementary measures, violating Chapter V GDPR.
- **Affected Asset:** Multi-Tenant Telemetry Ingestion Endpoints.
- **Likelihood:** 3 (Possible) | **Impact:** 4 (Major) | **Inherent Score:** 12 (`HIGH`)
- **Existing Controls:** Strict local endpoint enforcement with zero prompt egress.
- **Residual Risk:** Likelihood 3 × Impact 4 = 12 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Legal Counsel)
- **Treatment:** Mitigate (Deploy regional ingestion points; execute EU SCCs).
- **Required Evidence:** Executed Data Processing Addenda (DPA) and regional data residency verification.
- **Closure Criteria:** Legal Counsel ratification of `AIG-DEC-003`.
- **Related IDs:** `AIG-CAP-13`, `AIG-DEC-003`, `AIG-GATE-02`, `AIG-PH-02`.

### AIG-RR-014: Inadequate Data Retention & Automated Purge Scheduling
- **Type:** `PRIVACY_DEPENDENCY`
- **Category:** Data Governance & Lifecycle
- **Description:** Security telemetry, blocked event logs, and audit trails retained indefinitely without automated purge triggers or statutory time-boxing.
- **Threat Scenario:** Data retention violates the storage limitation principle (GDPR Art. 5(1)(e)), exposing Skanda to statutory penalties during compliance audits.
- **Affected Asset:** Database Telemetry Tables (`telemetry_events`, `dlp_violations`).
- **Likelihood:** 3 (Possible) | **Impact:** 3 (Moderate) | **Inherent Score:** 9 (`MEDIUM`)
- **Existing Controls:** None verified in existing SQLite schemas.
- **Residual Risk:** Likelihood 3 × Impact 3 = 9 (`MEDIUM`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: DPO)
- **Treatment:** Mitigate (Implement automated cron purge based on tenant retention policies: 30/90/180 days).
- **Required Evidence:** Automated TTL purge unit tests on synthetic records.
- **Closure Criteria:** DPO sign-off on retention matrix in `PRIVACY_AND_LEGAL_DECISION_PACK.md`.
- **Related IDs:** `AIG-CAP-13`, `AIG-DEC-001`, `AIG-GATE-02`, `AIG-PH-09`.

---

## 6. SECTION IV: DELIVERY & DESIGN-STAGE ARCHITECTURAL RISKS (UNBUILT ENGINE)

These entries represent engineering threats inherent in the proposed client-side DLP and browser interception design.

### AIG-RR-005: Device Identity Spoofing & Enrollment Bypass
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** Endpoint Identity Architecture
- **Description:** In the unbuilt client architecture, synthetic or rogue endpoints could forge hardware identifiers (`deviceId`) to register with the tenant gateway.
- **Threat Scenario:** An unauthorized personal device mimics a managed corporate laptop to download sensitive corporate DLP policy rules.
- **Affected Asset:** Device Enrollment Gateway (`server/routes/devices.ts`).
- **Likelihood:** 3 (Possible) | **Impact:** 4 (Major) | **Inherent Score:** 12 (`HIGH`)
- **Existing Controls:** Design specification requires TPM/Secure Enclave hardware-bound key attestation.
- **Residual Risk:** Likelihood 3 × Impact 4 = 12 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Architecture Lead)
- **Treatment:** Mitigate (Hardware-backed WebCrypto Device Attestation with mTLS / DPoP).
- **Required Evidence:** Synthetic enrollment test suite verifying rejection of non-attested device keys.
- **Closure Criteria:** Architecture sign-off on Phase 10 entry criteria.
- **Related IDs:** `AIG-CAP-14`, `AIG-DEC-004`, `AIG-GATE-05`, `AIG-PH-10`.

### AIG-RR-006: DPoP Telemetry Replay & Proof-of-Possession Vulnerability
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** API Security
- **Description:** Telemetry submissions captured in transit could be replayed to skew enterprise risk scoring if Demonstrating Proof-of-Possession (DPoP) or nonce verification fails.
- **Threat Scenario:** A malicious insider captures their own benign telemetry payload and replays it 10,000 times to pollute enterprise security dashboards.
- **Affected Asset:** Telemetry API Endpoints.
- **Likelihood:** 2 (Unlikely) | **Impact:** 3 (Moderate) | **Inherent Score:** 6 (`MEDIUM`)
- **Existing Controls:** DPoP specification in INC4-006; nonces with 60-second expiration.
- **Residual Risk:** Likelihood 2 × Impact 3 = 6 (`MEDIUM`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Security Engineer)
- **Treatment:** Mitigate (Enforce strict server-side nonce cache with single-use replay protection).
- **Required Evidence:** Automated negative replay test demonstrating 401 Unauthorized on repeated jti.
- **Closure Criteria:** Completion of Phase 09 integration tests.
- **Related IDs:** `AIG-CAP-13`, `AIG-GATE-06`, `AIG-PH-09`.

### AIG-RR-007: Browser Extension Tampering & Sideloading Insecurity
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** Client-Side Integrity
- **Description:** In enterprise environments where developer mode is enabled, employees could disable or modify the client extension source files.
- **Threat Scenario:** A user modifies the extension `content.js` to bypass prompt submission hooks, transmitting unvetted source code to public LLMs.
- **Affected Asset:** Manifest V3 Browser Extension.
- **Likelihood:** 3 (Possible) | **Impact:** 4 (Major) | **Inherent Score:** 12 (`HIGH`)
- **Existing Controls:** Enterprise Force-Install Policy via Chrome Enterprise / Intune GPO.
- **Residual Risk:** Likelihood 3 × Impact 4 = 12 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: IT Operations / Enterprise Deploy)
- **Treatment:** Transfer / Mitigate (Deploy via Enterprise Management Console with extension uninstall blocked).
- **Required Evidence:** Enterprise deployment guide validating GPO force-install locks.
- **Closure Criteria:** Verification of `AIG-CAP-21` and Phase 13 pilot criteria.
- **Related IDs:** `AIG-CAP-03`, `AIG-CAP-21`, `AIG-GATE-04`, `AIG-PH-06`.

### AIG-RR-008: Client-Side Local DLP Evasion / Prompt Injection Bypass
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** DLP Engine Robustness
- **Description:** Adversarial prompt manipulation (base64 encoding, rot13, whitespace obfuscation, token splitting) could evade regex and keyword matching in the local browser runtime.
- **Threat Scenario:** An employee pastes an API key encoded in hex or interleaved with spaces, bypassing regex filters and transmitting secrets to an external model.
- **Affected Asset:** Local DLP Classifier Engine (`extension/dlp/engine.js`).
- **Likelihood:** 4 (Likely) | **Impact:** 3 (Moderate) | **Inherent Score:** 12 (`HIGH`)
- **Existing Controls:** Multi-stage normalizer (URL decoding, unescaping, whitespace stripping) in INC4-003 spec.
- **Residual Risk:** Likelihood 4 × Impact 3 = 12 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: DLP Engineering Lead)
- **Treatment:** Mitigate (Deploy layered normalization, high-entropy token detection, and pattern aggregation).
- **Required Evidence:** Comprehensive synthetic test suite of 100+ obfuscated evasion payloads.
- **Closure Criteria:** Detection rate exceeding 95% on synthetic evasion benchmarks.
- **Related IDs:** `AIG-CAP-01`, `AIG-CAP-02`, `AIG-GATE-04`, `AIG-PH-05`.

### AIG-RR-009: Attachment Extraction Latency & Browser Thread Blocking
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** Client Performance & Reliability
- **Description:** Extracting and inspecting large PDF/DOCX attachments client-side using JavaScript could freeze the main browser thread or crash tab processes.
- **Threat Scenario:** An employee drags a 50MB PDF into an AI interface; the browser hangs for 15 seconds, prompting the user to force-kill the browser or report IT disruption.
- **Affected Asset:** Browser Extension Web Worker / Content Script.
- **Likelihood:** 3 (Possible) | **Impact:** 3 (Moderate) | **Inherent Score:** 9 (`MEDIUM`)
- **Existing Controls:** WebWorker isolation design; 10MB size ceiling with fallback `UNAVAILABLE`.
- **Residual Risk:** Likelihood 3 × Impact 3 = 9 (`MEDIUM`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Extension Tech Lead)
- **Treatment:** Mitigate (Offload to background WebWorker with strict 200ms timeout budget).
- **Required Evidence:** Browser performance profiling benchmarks under memory pressure.
- **Closure Criteria:** Attachment inspection benchmarks under 250ms for 5MB payloads.
- **Related IDs:** `AIG-CAP-05`, `AIG-CAP-12`, `AIG-GATE-04`, `AIG-PH-07`.

### AIG-RR-010: Clipboard Monitoring Race Conditions & Data Loss
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** Client-Side Interception
- **Description:** Asynchronous clipboard paste interception (`navigator.clipboard`) may suffer race conditions with native browser paste handlers, allowing partial text leaks.
- **Threat Scenario:** Rapid paste operations trigger the default paste before the async classification worker returns a `BLOCK` decision.
- **Affected Asset:** DOM Clipboard Event Handlers (`extension/content/clipboard.js`).
- **Likelihood:** 3 (Possible) | **Impact:** 3 (Moderate) | **Inherent Score:** 9 (`MEDIUM`)
- **Existing Controls:** Synchronous `preventDefault()` on `paste` event before asynchronous classification.
- **Residual Risk:** Likelihood 3 × Impact 3 = 9 (`MEDIUM`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Extension Tech Lead)
- **Treatment:** Mitigate (Synchronous interception: cancel native event, classify in memory, simulate paste only on `ALLOW`).
- **Required Evidence:** Automated browser event-loop race condition tests.
- **Closure Criteria:** Zero leakage confirmed across 1,000 synthetic rapid-paste cycles.
- **Related IDs:** `AIG-CAP-06`, `AIG-CAP-10`, `AIG-GATE-04`, `AIG-PH-07`.

### AIG-RR-015: Tenant Isolation Breach in Multi-Tenant AI Telemetry Indexing
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** Multi-Tenant Architecture
- **Description:** High-volume telemetry ingestion pipeline could intermingle event aggregates across tenant boundaries if database partitioning or tenant ID binding fails.
- **Threat Scenario:** Tenant A's administrative dashboard displays aggregated AI usage metrics belonging to Tenant B due to shared unindexed queries.
- **Affected Asset:** Telemetry Database & Analytics Aggregator.
- **Likelihood:** 2 (Unlikely) | **Impact:** 5 (Severe) | **Inherent Score:** 10 (`HIGH`)
- **Existing Controls:** Verified platform tenant isolation middleware (`tenantIsolationMiddleware.ts`); tenant foreign keys on all tables.
- **Residual Risk:** Likelihood 2 × Impact 5 = 10 (`HIGH`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Platform Engineering Owner)
- **Treatment:** Mitigate (Row-level security enforcement and automated cross-tenant leakage tests).
- **Required Evidence:** Cross-tenant telemetry regression test suite (12+ test cases).
- **Closure Criteria:** Automated cross-tenant tests pass with 100% isolation verification.
- **Related IDs:** `AIG-CAP-13`, `AIG-CAP-20`, `AIG-GATE-07`, `AIG-PH-12`.

### AIG-RR-016: Telemetry Schema v2 Drift & Pipeline Ingestion Backpressure
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** System Reliability & Data Pipeline
- **Description:** Ingestion pipeline overwhelmed by burst telemetry events during enterprise work hours, dropping events or crashing ingestion workers.
- **Threat Scenario:** 10,000 endpoints simultaneously connect at 09:00 AM; API queue fills, rejecting valid security notifications and causing gateway timeouts.
- **Affected Asset:** Telemetry Event Ingest Worker.
- **Likelihood:** 3 (Possible) | **Impact:** 3 (Moderate) | **Inherent Score:** 9 (`MEDIUM`)
- **Existing Controls:** Client-side local batching (up to 50 events) and exponential backoff retry.
- **Residual Risk:** Likelihood 3 × Impact 3 = 9 (`MEDIUM`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Platform Infrastructure Lead)
- **Treatment:** Mitigate (Deploy asynchronous Redis/BullMQ ingestion queue with rate limiting).
- **Required Evidence:** Load test report demonstrating graceful degradation at 5,000 req/sec.
- **Closure Criteria:** Pipeline resilience benchmarks verified in Phase 09.
- **Related IDs:** `AIG-CAP-16`, `AIG-CAP-17`, `AIG-GATE-06`, `AIG-PH-09`.

### AIG-RR-017: Policy Signing & Distribution Synchronization Desync
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** Configuration Management
- **Description:** Endpoints operating offline or behind aggressive enterprise proxies fail to synchronize newly published signed policies, enforcing stale rules.
- **Threat Scenario:** Security team publishes a critical BLOCK rule for a newly discovered zero-day data leak path; offline endpoints allow submissions for 24+ hours.
- **Affected Asset:** Policy Distribution Service (`server/routes/policyDistribution.ts`).
- **Likelihood:** 3 (Possible) | **Impact:** 3 (Moderate) | **Inherent Score:** 9 (`MEDIUM`)
- **Existing Controls:** Short cache TTL (1 hour); fallback to cached policy if network unavailable.
- **Residual Risk:** Likelihood 3 × Impact 3 = 9 (`MEDIUM`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Security Engineer)
- **Treatment:** Mitigate (Push notification triggers via WebPush/WebSocket on critical policy updates).
- **Required Evidence:** Offline sync recovery test verifying immediate policy reload on reconnect.
- **Closure Criteria:** Verification of `AIG-CAP-15` in Phase 08.
- **Related IDs:** `AIG-CAP-15`, `AIG-GATE-04`, `AIG-PH-08`.

### AIG-RR-019: Alert Fatigue & Dashboard Over-Saturation
- **Type:** `DELIVERY_OR_DESIGN_RISK`
- **Category:** Operational Usability
- **Description:** Overly broad regex patterns trigger excessive `WARN` events, flooding GRC administrator dashboards with non-actionable noise.
- **Threat Scenario:** Administrators ignore DLP alerts due to 90% false positive rates, missing a genuine exfiltration incident.
- **Affected Asset:** Real-Time Monitoring Alert Dashboard.
- **Likelihood:** 4 (Likely) | **Impact:** 2 (Minor) | **Inherent Score:** 8 (`MEDIUM`)
- **Existing Controls:** Alert severity thresholds and configurable sensitivity tiers in RTM specification.
- **Residual Risk:** Likelihood 4 × Impact 2 = 8 (`MEDIUM`) (Assessor Proposed)
- **Risk Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Product Manager)
- **Treatment:** Mitigate (Implement noise-filtering algorithms, anomaly clustering, and tenant tuning).
- **Required Evidence:** Alert volume simulation report showing manageable incident queues.
- **Closure Criteria:** Pilot customer operational sign-off in Phase 13.
- **Related IDs:** `AIG-CAP-18`, `AIG-GATE-06`, `AIG-PH-11`.

---

## 7. RISK TREATMENT & GOVERNANCE ACTION SUMMARY

```
+-------------------------------------------------------------------------------+
|                      MASTER RESIDUAL RISK PROFILE SUMMARY                     |
+-------------------+-----------------------------------+-----------------------+
| Inherent Critical | 4 Risks (AIG-RR-001, 003, 004, 011) | IMMEDIATE BLOCK       |
| Inherent High     | 10 Risks (AIG-RR-002, 005, 007, etc) | PHASE ENTRY GATES     |
| Inherent Medium   | 6 Risks (AIG-RR-006, 009, 010, etc)  | DESIGN REFINEMENT     |
| Inherent Low      | 1 Risk  (AIG-RR-019)                | OPERATIONAL TUNING    |
+-------------------+-----------------------------------+-----------------------+
```

Every risk listed in this register has an associated stakeholder decision in [STAKEHOLDER_DECISION_REGISTER.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/STAKEHOLDER_DECISION_REGISTER.md) and maps directly to the phase gates in [DEPENDENCY_BASED_IMPLEMENTATION_ROADMAP.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/DEPENDENCY_BASED_IMPLEMENTATION_ROADMAP.md).
