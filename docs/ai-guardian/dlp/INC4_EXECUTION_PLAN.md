# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 EXECUTION PLAN
## Comprehensive Workstream Execution Plan (WS-1 through WS-12)

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 2, 3, 4)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`
- **Change Authorization Default:** `BRANCH-ONLY` on `ai-guardian/gate-3b`

---

## Workstream Breakdown (WS-1 to WS-12)

### WS-1: Authorization Gate, Baseline, Reuse, and Design Record
1. **Workstream ID:** `WS-1`
2. **Workstream Name:** Authorization Gate, Baseline, Reuse, and Design Record
3. **Objective & Scope:** Audit Section 0.2 human acceptance, preserve baseline state, enforce external path guards, audit authoritative SQLite integrity, and author comprehensive architecture specifications.
4. **Mode D Status / Mode I Transition Criteria:** **ACTIVE & COMPLETED (Mode D)**. Mode I transition requires a recorded human acceptance sign-off of Increment 3.1 with cleared `BEFORE_INCREMENT_4` actions.
5. **Technical Specifications & Standards:** Preflight verification protocol, Git hygiene standards, SHA-256 byte-level file integrity hashing, preservation snapshotting.
6. **Inputs & Dependencies:** Invocation block, `data/skanda.sqlite`, Increment 3.1 assurance records, `git status`.
7. **Deliverables & Outputs:** `INC4_DIRECTIVE.md`, `INC4_PREFLIGHT_REPORT.md`, `INC4_ARCHITECTURE.md`, `INC4_EXECUTION_PLAN.md`, `scratch/inc4_path_guard.cjs`, `scratch/inc4_preservation_snapshot/`.
8. **Risk Analysis & Threat Vectors:** Accidental source drift or premature implementation before human authorization; silent database mutation.
9. **Mitigation Controls:** Automated path guard halts execution on any file modification outside `docs/ai-guardian/dlp/` or `scratch/`. Read-only binary checks on database.
10. **Verification & Test Strategy:** `node scratch/inc4_path_guard.cjs` run before and after every phase; baseline 101/101 test suite verification.
11. **Required Approvals & Timing Classes:** Human acceptance sign-off (`BEFORE_MODE_I`).
12. **Owner Actions Required:** Executive Sponsor / Platform Owner must sign off on Increment 3.1 Gate Assessment (`ACT-INC4-01`).

---

### WS-2: DLP Domain Model, Classification, and Confidence
1. **Workstream ID:** `WS-2`
2. **Workstream Name:** DLP Domain Model, Classification, and Confidence
3. **Objective & Scope:** Establish domain model types, 5-concept vocabulary (Classification, Policy Decision, Potential Exposure, Confirmed Incident, Regulatory Breach), transparent integer confidence scoring, and per-input sensitivity score.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Implementation deferred to Mode I.
5. **Technical Specifications & Standards:** RFC-compliant type definitions, ISO 27001 / ISO 42001 classification taxonomy (PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED).
6. **Inputs & Dependencies:** `docs/ai-guardian/dlp/DLP_DOMAIN_MODEL.md`.
7. **Deliverables & Outputs:** Domain model specification, TypeScript interfaces (`Finding`, `ClassificationResult`, `ConfidenceScore`, `SensitivityMetrics`).
8. **Risk Analysis & Threat Vectors:** Ambiguity between classification and regulatory breach causing false corporate alarms; opaque scoring leading to untestable edge cases.
9. **Mitigation Controls:** Clear conceptual separation (5-concept vocabulary); 100% deterministic integer arithmetic for confidence; zero per-user scoring or profiling.
10. **Verification & Test Strategy:** Unit tests verifying confidence formula bounds ($0 \le \text{confidence} \le 100$), negative context deductions, and sensitivity caps.
11. **Required Approvals & Timing Classes:** Chief Information Security Officer (CISO) sign-off on classification taxonomy (`BEFORE_ACTIVATION`).
12. **Owner Actions Required:** Approve classification levels and sensitivity formula thresholds (`ACT-INC4-02`).

---

### WS-3: Detector Packs & Country Packs
1. **Workstream ID:** `WS-3`
2. **Workstream Name:** Core Detector Packs & National Identifier Specifications
3. **Objective & Scope:** Design deterministic detectors for PII, Financial Data, Credentials/Secrets, IP/Source Code, and Business Confidentiality. Specify national identifier packs for India, Singapore, United States, United Kingdom, Germany, Philippines, Nigeria, and Japan.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. All detectors marked `UNREVIEWED` and unverified rules `NOT_VERIFIED` (disabled by default).
5. **Technical Specifications & Standards:** Algorithmic check-digits: Luhn (ISO/IEC 7812), IBAN (ISO 13616 Mod-97-10), Aadhaar (Verhoeff), Singapore NRIC/FIN (Mod-11 with checksum weighting), German Tax ID (DIN 5007 / Mod-11), etc.
6. **Inputs & Dependencies:** Public authoritative specification documents; `DETECTOR_CATALOG.md`; `COUNTRY_PACK_SPECIFICATION.md`.
7. **Deliverables & Outputs:** Detector catalog, regex patterns with bounded repetition, checksum validator functions, context term dictionaries, negative context dictionaries.
8. **Risk Analysis & Threat Vectors:** High false-positive rates from arbitrary numeric strings; ReDoS via unanchored or nested quantifiers.
9. **Mitigation Controls:** Checksum enforcement before match promotion; strict context proximity window ($\le 50$ characters); static regex AST validation.
10. **Verification & Test Strategy:** Synthetic labelled corpora (positive, negative, hard negative); precision/recall measurement; zero real PII in test suites.
11. **Required Approvals & Timing Classes:** Content Reviewer sign-off on country packs (`BEFORE_ACTIVATION`).
12. **Owner Actions Required:** Appoint human content reviewer to audit and activate country-specific rules (`ACT-INC4-03`).

---

### WS-4: Normalization, Evasion Handling, and Resource Limits
1. **Workstream ID:** `WS-4`
2. **Workstream Name:** Normalization, Evasion Handling, and Resource Limits
3. **Objective & Scope:** Design the pre-detection text normalization pipeline with exact offset mapping back to raw text for redaction, plus resource limitation guards.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Implementation deferred to Mode I.
5. **Technical Specifications & Standards:** Unicode NFKC normalization, homoglyph confusable folding, zero-width stripping, bounded base64/URL decoding (depth 1, size $\le 4$ KB).
6. **Inputs & Dependencies:** `NORMALIZATION_AND_EVASION.md`.
7. **Deliverables & Outputs:** Normalization specification, bidirectional offset mapping data structure, resource limits table (text size $\le 1$ MB, timeout $\le 50$ ms).
8. **Risk Analysis & Threat Vectors:** Evasion via homoglyphs or zero-width spaces; denial of service via deep recursive decoding; offset corruption breaking DOM write-back.
9. **Mitigation Controls:** Multi-stage normalizer with coordinate delta tracking; hard recursion depth limit ($d=1$); failsafe truncation flag `INSPECTION_TRUNCATED`.
10. **Verification & Test Strategy:** Adversarial evasion corpus testing (Unicode tricks, Leetspeak, spacing attacks); offset round-trip property tests.
11. **Required Approvals & Timing Classes:** AppSec Lead approval of evasion limits (`BEFORE_DEPLOYMENT`).
12. **Owner Actions Required:** Review and accept residual evasion risk boundaries (`ACT-INC4-04`).

---

### WS-5: Contextual Policy Evaluation and Policy Schema Extension
1. **Workstream ID:** `WS-5`
2. **Workstream Name:** Contextual Policy Evaluation and Policy Schema Extension (Schema v2)
3. **Objective & Scope:** Extend signed policy package schema from v1 to v2: contextual rules, detector enablement, custom dictionaries, attachment controls, and capability lock validation.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Implementation deferred to Mode I.
5. **Technical Specifications & Standards:** JSON Schema Draft 2020-12, JWS ES256 detached signatures, anti-rollback sequence enforcement.
6. **Inputs & Dependencies:** `POLICY_SCHEMA_V2_SPECIFICATION.md`, existing `server/services/aiGuardian/policy/` compiler.
7. **Deliverables & Outputs:** Policy Schema v2 JSON schema, compiler extension design, capability gating rules (`LIVE_DETECTION_ON_CUSTOMER_DATA`, etc.).
8. **Risk Analysis & Threat Vectors:** Policy schema downgrade attacks; unauthorized unlock of blocking capabilities without license.
9. **Mitigation Controls:** Monotonic sequence check; server refuses to compile or sign policies requiring locked capabilities; extension rejects unknown versions with `VERSION_INCOMPATIBLE`.
10. **Verification & Test Strategy:** Schema compiler unit tests, signature tampering tests, lock enforcement tests, backward compatibility tests.
11. **Required Approvals & Timing Classes:** Enterprise Security Architect sign-off on Schema v2 (`BEFORE_MERGE`).
12. **Owner Actions Required:** Provision policy signing keys in HSM/KMS (`ACT-INC4-05`).

---

### WS-6: Interception, Enforcement Timing, and Overrides
1. **Workstream ID:** `WS-6`
2. **Workstream Name:** Interception, Enforcement Timing, and Overrides
3. **Objective & Scope:** Design two-path interception model: synchronous fast path for small text ($\le 4$ KB) and asynchronous path for large text/attachments with verified resumption. Design secure user override gestures.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Implementation deferred to Mode I.
5. **Technical Specifications & Standards:** DOM Level 3 Events (`beforeinput`, `keydown`, `submit`), W3C Pointer Events (trusted gesture validation via `event.isTrusted`).
6. **Inputs & Dependencies:** `ENFORCEMENT_TIMING_AND_RESUMPTION.md`, adapter specifications.
7. **Deliverables & Outputs:** Interception timing specification, adapter capability matrix (ChatGPT, Claude, Gemini, Copilot), override workflow design.
8. **Risk Analysis & Threat Vectors:** Event race conditions allowing sensitive data egress before inspection finishes; spoofed synthetic click events bypassing policy blocks.
9. **Mitigation Controls:** Synchronous `preventDefault()` call on async path; strict `event.isTrusted === true` check on all override interactions.
10. **Verification & Test Strategy:** Fixture-based timing tests; verified resumption verification; synthetic event forgery rejection tests.
11. **Required Approvals & Timing Classes:** Product Security & UX Lead sign-off on override workflow (`BEFORE_ACTIVATION`).
12. **Owner Actions Required:** Specify corporate policy on employee WARN overrides vs mandatory BLOCK (`ACT-INC4-06`).

---

### WS-7: Redaction and Content Write-Back
1. **Workstream ID:** `WS-7`
2. **Workstream Name:** Redaction and Content Write-Back
3. **Objective & Scope:** Design client-side content redaction with typed placeholders (`[REDACTED_CREDENTIAL]`) and mandatory re-inspection verification protocol.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Implementation deferred to Mode I.
5. **Technical Specifications & Standards:** DOM Input / ContentEditable manipulation standards, input event dispatching (`input`, `change`).
6. **Inputs & Dependencies:** `REDACTION_SPECIFICATION.md`, offset mapper from WS-4.
7. **Deliverables & Outputs:** Redaction engine design, placeholder replacement algorithm, DOM write-back synchronization, re-inspection verification protocol.
8. **Risk Analysis & Threat Vectors:** Incomplete redaction due to offset shift; DOM write-back desynchronization with React/Vue virtual DOMs; disclosure of redacted content.
9. **Mitigation Controls:** Mandatory re-scan of updated DOM value; fail-closed hard BLOCK if any detection remains post-redaction; zero original content retained.
10. **Verification & Test Strategy:** Single and multi-match redaction tests, overlapping span tests, virtual DOM reconciliation tests on real platform DOM fixtures.
11. **Required Approvals & Timing Classes:** Application Security Lead approval (`BEFORE_MERGE`).
12. **Owner Actions Required:** Approve standard placeholder token taxonomy (`ACT-INC4-07`).

---

### WS-8: Attachment and Document Inspection
1. **Workstream ID:** `WS-8`
2. **Workstream Name:** Attachment and Document Inspection in Isolated Context
3. **Objective & Scope:** Design isolated attachment inspection using Chrome Offscreen Documents. Support PDF, DOCX, XLSX, CSV, JSON under strict CPU, memory, decompression bomb, and timeout limits.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Implementation deferred to Mode I.
5. **Technical Specifications & Standards:** Chrome Offscreen API, streaming text extraction, ZIP container boundary validation.
6. **Inputs & Dependencies:** `ATTACHMENT_INSPECTION_DESIGN.md`.
7. **Deliverables & Outputs:** Offscreen worker architecture, parser specifications, resource containment guard (10 MB size, 30s timeout, 64 MB memory, 10x bomb ratio).
8. **Risk Analysis & Threat Vectors:** Decompression bombs crashing extension; malicious PDF JavaScript execution; memory exhaustion freezing browser.
9. **Mitigation Controls:** Isolated offscreen process; non-executing text extractors; streaming decompression ratio monitoring; automatic process termination on violation.
10. **Verification & Test Strategy:** Synthetic hostile file corpus (zip bombs, nested archives, corrupted headers, oversize files); parser crash recovery tests.
11. **Required Approvals & Timing Classes:** Chromium Browser Security Specialist sign-off (`BEFORE_MERGE`).
12. **Owner Actions Required:** Authorize extension manifest permission addition (`offscreen`) (`ACT-INC4-08`).

---

### WS-9: Telemetry and Backend Integration
1. **Workstream ID:** `WS-9`
2. **Workstream Name:** Telemetry and Backend Integration
3. **Objective & Scope:** Extend telemetry schema for DLP findings while strictly maintaining the Class A boundary. Define canonical egress filter and server-side privacy guard verification.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Implementation deferred to Mode I.
5. **Technical Specifications & Standards:** Telemetry Schema v2, DPoP RFC 9449, JWS integrity binding.
6. **Inputs & Dependencies:** `DLP_TELEMETRY_SPECIFICATION.md`, `DLP_PRIVACY_MODEL.md`.
7. **Deliverables & Outputs:** Telemetry schema specification, `egressFilter()` design, server-side `PrivacyGuard` validation rules, audit ledger schema.
8. **Risk Analysis & Threat Vectors:** Accidental leakage of prompt content, file names, or matched values into telemetry logs or backend databases.
9. **Mitigation Controls:** Single egress choke point; Class A property denylist; string pattern scanning on all outgoing payloads; destination URL domain-level hashing.
10. **Verification & Test Strategy:** Privacy Red Team canaries across prompt, paste, and attachment paths; automated network egress payload inspection.
11. **Required Approvals & Timing Classes:** Corporate Privacy Officer / Data Protection Officer (DPO) approval (`BEFORE_ACTIVATION`).
12. **Owner Actions Required:** Confirm telemetry retention and audit logging compliance with local privacy regulations (`ACT-INC4-09`).

---

### WS-10: User Experience and Explainability
1. **Workstream ID:** `WS-10`
2. **Workstream Name:** User Experience and Explainability
3. **Objective & Scope:** Design non-obtrusive, accessible user feedback components (banners, dialogs, spinners). Ensure explainability without disclosing sensitive matched content.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Implementation deferred to Mode I.
5. **Technical Specifications & Standards:** WCAG 2.1 AA accessibility standards, Shadow DOM style encapsulation.
6. **Inputs & Dependencies:** Enterprise design system, `INC4_ARCHITECTURE.md`.
7. **Deliverables & Outputs:** Banner UI specifications, localized notification templates, keyboard-accessible override modal design.
8. **Risk Analysis & Threat Vectors:** User confusion or productivity loss due to unexplained blocks; sensitive data leakage via UI notifications; CSS injection from host page.
9. **Mitigation Controls:** Closed Shadow DOM styling; generic explanation tags (e.g., "Policy Rule: Financial Data Protection"); zero echoing of matched text in UI.
10. **Verification & Test Strategy:** Visual accessibility tests, screen reader compatibility checks, CSS encapsulation boundary tests.
11. **Required Approvals & Timing Classes:** UX / Brand Identity Lead sign-off (`BEFORE_DEPLOYMENT`).
12. **Owner Actions Required:** Review and approve end-user policy violation notification text (`ACT-INC4-10`).

---

### WS-11: Verification & Testing
1. **Workstream ID:** `WS-11`
2. **Workstream Name:** Verification, Synthetic Corpora, and Mutation Testing
3. **Objective & Scope:** Author specification-first test matrix. Design synthetic test corpora, adversarial evasion vectors, resource limit tests, mutation suites, and regression checks.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Test specification authored and SHA-256 hashed. Test execution deferred to Mode I.
5. **Technical Specifications & Standards:** Spec-first test methodology, Mutation Testing standard (minimum 10 mutations), 100% synthetic test data policy.
6. **Inputs & Dependencies:** `INC4_VERIFICATION_SPEC.md`.
7. **Deliverables & Outputs:** Comprehensive test specification, synthetic corpus generation recipes, mutation test plan.
8. **Risk Analysis & Threat Vectors:** Real PII contamination in test fixtures; false confidence from tautological tests.
9. **Mitigation Controls:** Synthetic-only data generation algorithms; explicit mutation testing disabling key controls to prove test sensitivity.
10. **Verification & Test Strategy:** Complete coverage across all 8 country packs, 5 platform adapters, and 10 security mutations.
11. **Required Approvals & Timing Classes:** Technical Assurance Lead sign-off (`BEFORE_MERGE`).
12. **Owner Actions Required:** Review test coverage and sign-off on test independence (`ACT-INC4-11`).

---

### WS-12: Performance and Resource Assurance
1. **Workstream ID:** `WS-12`
2. **Workstream Name:** Performance and Resource Assurance
3. **Objective & Scope:** Define performance budgets, latency targets, and memory limits. Establish benchmark methodology for fast path, async path, and offscreen parsing.
4. **Mode D Status / Mode I Transition Criteria:** **DESIGNED**. Performance budgets established. Benchmarking deferred to Mode I.
5. **Technical Specifications & Standards:** W3C Long Tasks API ($< 50$ ms), extension memory budgets ($\le 64$ MB offscreen).
6. **Inputs & Dependencies:** `INC4_PERFORMANCE_REPORT.md`.
7. **Deliverables & Outputs:** Latency budget specification: Synchronous fast path $\le 10$ ms; Async text inspection $\le 100$ ms; Attachment parse $\le 1,500$ ms.
8. **Risk Analysis & Threat Vectors:** Page freezes degrading user experience; memory leaks leading to extension crash or browser sluggishness.
9. **Mitigation Controls:** Automatic fast-path timeout bail-out; offscreen document teardown when idle; streaming parser processing.
10. **Verification & Test Strategy:** Synthetic load benchmarks measuring median, p95, and p99 latency across varying text sizes ($100$ B to $1$ MB).
11. **Required Approvals & Timing Classes:** Performance Engineering Lead sign-off (`BEFORE_DEPLOYMENT`).
12. **Owner Actions Required:** Validate performance acceptability on target corporate hardware baselines (`ACT-INC4-12`).
