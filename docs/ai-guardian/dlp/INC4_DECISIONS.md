# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 DECISION REGISTER
## Architectural and Operational Decisions (DEC-INC4-01 through DEC-INC4-10)

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, 3, Invocation Block)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`
- **Standing Rule:** In accordance with Section 3, all new decisions continue the sequential numbering and are formally recorded as **"Provisional, awaiting approval"** with their designated approval category.

---

## Decision Ledger

### DEC-INC4-01: Shared Detector Library Mechanism
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `ARCHITECTURAL_APPROVAL`
- **Context:** The detection logic must be identical between the browser extension runtime and backend policy compiler/CI test suites to prevent behavioral drift.
- **Decision:** Implement the detection engine as an isomorphic package (`packages/dlp-engine`) with zero DOM or Node.js runtime dependencies. It will be bundled directly into the browser extension and imported by backend services for validation and CI parity tests.
- **Alternatives Considered:** Generated copy with hash check (rejected as prone to build-phase desynchronization).

### DEC-INC4-02: Tenant Pattern Matching Mechanism
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `SECURITY_APPROVAL`
- **Context:** Custom regular expressions authored by tenant administrators introduce extreme risks of Catastrophic Backtracking (ReDoS).
- **Decision:** Mandate **Declarative Matchers** (Aho-Corasick linear-time keyword dictionaries and token templates) as the primary mechanism. Permit custom regular expressions only if they pass a static AST validator (no nested quantifiers, no backreferences) and execute within a 20 ms worker execution timeout.
- **Alternatives Considered:** Unrestricted regular expressions (rejected due to guaranteed DoS vulnerability).

### DEC-INC4-03: National Country Pack Scope and Default Enablement
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `COMPLIANCE_APPROVAL`
- **Context:** Eight major jurisdictions require specialized national identifier detection (India, Singapore, US, UK, Germany, Philippines, Nigeria, Japan).
- **Decision:** Implement all eight country packs. Checksum-backed identifiers (Aadhaar, NRIC/FIN, NHS, Steuer-ID, PCN, My Number) are marked `VERIFIED` and enabled by default when the country pack is selected. Identifiers lacking public checksums are marked `NOT_VERIFIED` and disabled by default until tenant review.
- **Alternatives Considered:** Enabling all patterns by default (rejected due to intolerable false-positive rates on bare numeric sequences).

### DEC-INC4-04: Supported Attachment Formats and Resource Limits
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `PERFORMANCE_APPROVAL`
- **Context:** Inspecting user uploads requires balancing comprehensive inspection against browser resource exhaustion.
- **Decision:** Support structured text-bearing formats: PDF (text stream only), DOCX, XLSX, TXT, CSV, JSON. Enforce hard limits: 10 MB maximum file size, 30-second execution timeout, 64 MB heap limit, 10x decompression bomb expansion limit. Legacy binary formats (`.doc`, `.xls`) and image media are excluded from text DLP.
- **Alternatives Considered:** Including OCR for images (rejected as too heavy for endpoint execution; deferred to future server pipeline).

### DEC-INC4-05: Treatment of Uninspectable & Encrypted Attachments
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `SECURITY_APPROVAL`
- **Context:** Password-protected archives, encrypted PDFs, and corrupted files cannot be inspected client-side.
- **Decision:** The enterprise policy default for uninspectable files is `BLOCK`. Tenants may configure a policy override to `WARN` (requiring employee confirmation that no restricted data is attached). Files never pass through silently.
- **Alternatives Considered:** Silent pass-through (rejected as creating an obvious DLP evasion bypass).

### DEC-INC4-06: Personal Name Detection Approach
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `PRIVACY_APPROVAL`
- **Context:** Bare personal name detection using regular expressions or heuristics produces extreme false-positive rates on routine text.
- **Decision:** Restrict personal name detection exclusively to **contextual cues** (e.g., "candidate name is ...") or **tenant-supplied employee directory dictionaries**. Bare regex name detection is permanently disabled and marked `NOT_VERIFIED`.
- **Alternatives Considered:** Local Named Entity Recognition (NER) ML models (rejected under the Zero-ML non-negotiable principle).

### DEC-INC4-07: In-Page Match Highlighting
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `SECURITY_APPROVAL`
- **Context:** Highlighting detected text spans directly inside the host web page DOM requires injecting overlay elements or modifying page HTML.
- **Decision:** Disallow in-page text highlighting of sensitive matched values. Provide user feedback exclusively via the encapsulated Shadow DOM Enterprise Explainability Banner, naming the policy rule and category without echoing sensitive matched text.
- **Alternatives Considered:** DOM span wrappers (rejected due to DOM injection vulnerabilities and potential sensitive data disclosure to host page scripts).

### DEC-INC4-08: User Override & Justification Workflow
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `GOVERNANCE_APPROVAL`
- **Context:** Balancing security blocking with business continuity when false alarms occur.
- **Decision:** `WARN` decisions are overridable only via a hardware-verified user gesture (`event.isTrusted === true`). Policies may require mandatory selection of a justification code (`CLIENT_ENGAGEMENT`, `TEST_DATA`, `APPROVED_EXCEPTION`). `BLOCK` decisions cannot be overridden locally.
- **Alternatives Considered:** Allowing user override on `BLOCK` (rejected as undermining mandatory regulatory protection).

### DEC-INC4-09: Confidence Thresholds and Per-Input Sensitivity Scoring
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `ARCHITECTURAL_APPROVAL`
- **Context:** Need for a deterministic scoring model that enables granular policy triggers without profiling individuals.
- **Decision:** Calculate confidence using pure integer arithmetic ($0 \dots 100$) with caps on unvalidated numbers ($C \le 65$). Calculate a per-input sensitivity score ($0 \dots 1000$) used solely for that interaction. Never store or aggregate scores across users.
- **Alternatives Considered:** Floating-point probabilistic Bayesian scoring (rejected due to non-deterministic edge cases and audit opacity).

### DEC-INC4-10: Policy Audience Targeting
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `PRODUCT_APPROVAL`
- **Context:** Enterprise desire to deliver different DLP policies to different user groups or departments.
- **Decision:** In Increment 4, policies are tenant-wide default packages. Group-specific or department-specific policy delivery is formally deferred to a future milestone requiring backend SCIM/directory integration.
- **Alternatives Considered:** Endpoint group assertions (rejected as unverified client-asserted claims).


### DEC-INC4-11: Content-Script Budget Conflict Resolution
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `PERFORMANCE_APPROVAL`
- **Context:** Reconciling the 35 KB content-script bundle budget with full multi-country pack detection coverage.
- **Decision:** Mandate Option B: Embed a compact, high-speed core detector set in the content script for instantaneous fast-path evaluation ($\le 10$ ms), and offload complex multi-country inspection to the Offscreen Document context on asynchronous hold-and-resume.
- **Alternatives Considered:** Option A (raise content script budget to 60 KB); Option C (drop country packs from synchronous path).

### DEC-INC4-12: Parser and Offscreen Budget Conflict Resolution
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `ARCHITECTURAL_APPROVAL`
- **Context:** Ensuring PDF, DOCX, and XLSX text extractors fit within the 150 KB offscreen bundle and 1,500 ms SLA.
- **Decision:** Resolve definitively after Stage S1 feasibility measurements in Mode I (`DECIDE_AFTER_MEASUREMENT`).
- **Alternatives Considered:** Pre-deciding parser selection without empirical size and timing measurements.

### DEC-INC4-13: Truncation Action Above Inspection Cap
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `GOVERNANCE_APPROVAL`
- **Context:** Enforcing safety when payload length exceeds the 1,000,000 code unit inspection cap.
- **Decision:** The engine marks the interaction as `INSPECTION_TRUNCATED`. The active policy defines the enforcement action; default enterprise stance is `WARN` with explicit notification that content exceeded inspectable limits. Silent `ALLOW` is strictly prohibited.
- **Alternatives Considered:** Silent allow (rejected as catastrophic evasion risk); mandatory hard block (rejected as disruptive to large legitimate documents).

### DEC-INC4-14: Destination-Domain Telemetry Standard
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `PRIVACY_APPROVAL`
- **Context:** Balancing enterprise visibility with employee privacy and works-council regulations.
- **Decision:** In the absence of an explicit human approval, destination-domain telemetry is permanently disabled. Telemetry transmits only registered platform IDs (`chatgpt`, `claude`, etc.) and a generic `UNAPPROVED_AI_TOOL` tag. Raw domain strings and domain hashes are completely omitted.
- **Alternatives Considered:** Transmitting SHA-256 domain hashes (rejected due to dictionary recovery vulnerability).

### DEC-INC4-15: Microsoft Copilot Surfaces Scope
- **Status:** `Provisional, awaiting approval`
- **Approval Category:** `PRODUCT_APPROVAL`
- **Context:** Copilot operates across multiple web surfaces (Copilot Consumer Web, M365 Copilot, Edge sidebar).
- **Decision:** In the absence of specific surface selection in the Invocation block, the Copilot adapter operates using the robust generic fallback adapter.
- **Alternatives Considered:** Attempting unverified selectors against proprietary enterprise M365 surfaces without human validation.
