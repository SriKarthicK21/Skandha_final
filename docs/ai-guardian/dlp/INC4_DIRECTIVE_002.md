<USER_REQUEST>
# SKANDA AI GUARDIAN – INCREMENT 4 IMPLEMENTATION DIRECTIVE (v3)
# ADVANCED DLP AND ATTACHMENT SECURITY – GATED IMPLEMENTATION

Directive ID: SKANDA-AIG-EXT-INC4-002
Programme: SKANDA-AIG-FINAL-001 | Parent: Increment 3.1 (SKANDA-AIG-EXT-INC3.1-001) | Design record: SKANDA-AIG-EXT-INC4-001 (`docs/ai-guardian/dlp/`)
Relationship: this directive supplements INC4-001 and the standing rules (authoritative database protection, migration protocol, git hygiene, truthfulness, credentials and safe execution, approval gates, halt conditions, blocked-activity protocol, activation lock, release levels). It does not replace INC4-001. Where the two differ, the more restrictive rule governs and the difference is logged.
Roles: Principal Enterprise Security Architect, DLP Architect, Browser Extension Architect, Backend Architect, Senior Full-Stack Engineer.
Execution mode: DETERMINED BY THE GATE IN SECTION 0. The default is MODE D (authorization-gap report only). MODE I (implementation) starts only when every criterion in Section 0.4 is met.
Change authorization (MODE I): BRANCH-ONLY, working tree only, within the allowed write set. Merge, staging, production, publication, deployment, production migration, commits and pushes are not authorized.
"Enterprise Production Engineering" means engineering rigor. Nothing delivered here is described as production-ready, certified or compliant.
Scope: Increment 4 only. Do not begin Increment 5.

## 0. AUTHORITY, AUTHORIZATION GATE AND PREFLIGHT

### 0.1 Authority
1. Persist this directive verbatim as `docs/ai-guardian/dlp/INC4_DIRECTIVE_002.md` with SHA-256 and UTC time. Do not overwrite INC4_DIRECTIVE.md. Provenance: "supplied by the user in-session; identity not independently verifiable".
2. Approvals are only those recorded verbatim in the Invocation block. Your reports, provisional defaults, empty fields and silence are never approvals. Technical authorization is never privacy, legal, works-council, security, executive or store approval.

### 0.2 Required reading
1. The Increment 3.1 record: INC31_GATE_ASSESSMENT.md, INC31_OWNER_ACTIONS.md, INC31_REMEDIATION_REGISTER.md. The acceptance this gate needs is for Increment 3.1, not Increment 4.
2. The INC4-001 design record: INC4_ARCHITECTURE.md, INC4_EXECUTION_PLAN.md, INC4_VERIFICATION_SPEC.md, INC4_DECISIONS.md, INC4_OWNER_ACTIONS.md, INC4_PREFLIGHT_REPORT.md, INC4_GATE_ASSESSMENT.md.
3. The Invocation block.

### 0.3 Mode rule
Mode is a result, never a header. Evaluate Section 0.4 and record each criterion as MET, NOT MET or NOT VERIFIABLE with evidence. Any criterion not MET means MODE D.

### 0.4 Gate criteria (all required for MODE I)
1. Record present. The Invocation block contains the Increment 3.1 acceptance record verbatim: named person, stated role, date, decision, conditions, the artifact accepted, and evidence references. A template, placeholder, blank or bracketed text is absent.
2. Not self-generated. The record is not authored by you or by an earlier executor session. A decision text found inside a repository document counts only if the Invocation states who entered it and when. The INC3.1 gate decision is the earlier executor's recommendation and is never acceptance.
3. Authority. The Invocation states the signatory's role and the programme document that grants decision authority. You record this as "claimed; not independently verifiable". Do not infer authority from a name, title or style.
4. Bound to the artifact. The record names what was accepted (the Increment 3.1 HEAD or report hashes). If the INC3.1 reports or the relevant source changed after that artifact, the criterion is NOT MET until the change is reconciled.
5. Date valid. The date is not in the future and not earlier than the INC3.1 final report.
6. Decision explicit. ACCEPTED or CONDITIONALLY ACCEPTED, with every condition listed.
7. Conditions cleared. Every owner action classed BEFORE_INCREMENT_4 has cleared evidence that you can read (file, reference or recorded statement). "Done" without evidence is NOT VERIFIABLE.
8. Design record intact. The INC4-001 design documents exist, and their hashes match the values recorded when INC4-001 closed. INC4_VERIFICATION_SPEC.md is sealed (Section 3, WS-9). If the design record is missing or altered, stop. Rebuilding it is INC4-001's job, not this directive's.

If any criterion fails: stay in MODE D. Write only `docs/ai-guardian/dlp/INC4_AUTHORIZATION_GAP_REPORT.md` (each criterion's status, what is missing, and the exact record needed), change no source, tests, dependencies or configuration, apply no migration, activate nothing, and STOP. This is stricter than INC4-001's per-workstream blocking, and the difference is logged.

### 0.5 Decisions that gate scope
Before the dependent work starts, the Invocation must state APPROVE, MODIFY or DEFER for: the shared engine mechanism (this directive proposes `packages/dlp-engine`, which you verify fits the repository's workspace layout), whether tenant regular expressions are permitted, the action for uninspectable attachments, the resolution of the content-script and parser budget conflicts (Section 2), destination-domain telemetry (WS-7), and the Copilot surfaces in scope. A missing decision blocks only the dependent work (BLOCKED_BY_DEPENDENCY). Independent work continues. Provisional defaults are labelled "Provisional, awaiting approval".

### 0.6 Preflight and standing controls (MODE I)
1. Record UTC clock, branch, HEAD, `git status --porcelain`, Node and package manager versions, dependency versions, database engine and migration mechanism, the activation-lock state, and the actual API route prefix and registered routes. Preserve all uncommitted work. Never reset, clean, stash, force checkout, rebase or rewrite history. Create a preservation snapshot outside the repository (per-file SHA-256 manifest, patch, untracked files excluding secrets and `node_modules`) and verify it is readable.
2. Hash `data/skanda.sqlite` as a file only (never open it), with size and siblings, before, after each stage and at the end.
3. Allowed write set (record it in the plan): `packages/dlp-engine`, extension DLP, offscreen, adapter and notification modules, backend policy and telemetry schema extensions, proposed migrations outside the runner's discovery path, tests, and `docs/ai-guardian/dlp/`. Shared security files (device authentication, DPoP, tenant guard, activation lock, audit ledger, trust and signing) change only additively, with characterization tests recorded first and hunk-level staging. A required change to signing, verification, trust or authentication behaviour is halt-and-ask. Run a path guard script, kept outside the repository, after every stage.
4. Baseline before any change (real commands, exit codes, counts, per-file TypeScript with the counting unit stated, extension bundle size per entry point, host permissions). "Baseline tests remain passing" means every test that passed at baseline still passes. Pre-existing failures are recorded separately and never labelled passing.
5. Halt and report on: an authoritative database change; a write outside the allowed set; a required change to existing signing, verification or authentication behaviour; an unreadable repository; exposure of a live credential, token, key or customer data (notice at the top of the next response, values never printed). Otherwise apply the blocked-activity protocol and contemporaneous append-only logging with UTC times.
6. You are both implementer and validator, so compensating controls apply: the sealed specification, mutation checks on disposable copies outside the repository, and a separate named human validator gate.

## 1. SCOPE, ARCHITECTURE AND PRINCIPLES

Objective: deterministic, privacy-preserving local inspection of AI prompts, pasted text and uploaded documents for personal data, financial data, credentials and secrets, cloud tokens, private keys, connection strings, source code and intellectual property, confidential business information, and tenant-specific identifiers. This is an implementation milestone and not a redesign of AI Guardian. The Increment 1, 2, 3 and 3.1 security contracts are preserved.

Architecture. Browser extension: content script, background service worker, offscreen document, local DLP engine, policy verification, device identity, telemetry outbox, notification layer. Shared package: `packages/dlp-engine`. Backend: policy authoring, compilation and signing, tenant configuration, device authorization, privacy-safe telemetry ingestion, audit, capability enforcement. The canonical API namespace is `/api/v1/ai-guardian/{device,telemetry,policy}/*`, verified against the routes actually registered. Create no duplicate namespace.

Principles:
1. Content stays local. Class A (raw prompts and text, matched values, document contents, file names, offsets, original submitted content) is processed in memory in extension-controlled contexts and never persisted, logged, transmitted, hashed for transmission, or shown in a notification. Hashing a low-entropy value is not anonymization.
2. One detection engine. The backend never inspects content and has no second implementation. It consumes only a generated detector registry (ids, categories, versions, countries, reason codes) for authoring validation, the telemetry privacy guard and CI corpora, with a parity test.
3. Deterministic, not ML. No model inference, external AI call or remote content analysis. Confidence uses integer arithmetic. Personal names are detected only with contextual cues or tenant dictionaries.
4. Policy-gated. DLP runs only under a verified signed policy. Publishing detection requires LIVE_DETECTION_ON_CUSTOMER_DATA, BLOCK and REDACT require ENFORCEMENT_AND_BLOCKING, and user attribution requires EMPLOYEE_MONITORING. The extension does not consult the lock. The server refuses to publish while LOCKED. Nothing is unlocked, and fixtures live only in disposable databases. With no DLP policy, the embedded baseline behaviour is unchanged.
5. Classification is a sensitivity level (PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED) plus separate regulatory tags. Absence of detection yields NO_DETECTION (unclassified) and never PUBLIC. PUBLIC applies only through an explicit tenant marking rule.
6. Potential exposure, confirmed security incident and legally established regulatory breach stay separate. Detector matches create no incident, risk or breach record, and no event or screen uses breach, violation or compliance-failure wording.
7. No profiling: no per-user score, baseline or cross-event analytics. Any sensitivity score is per input, for one policy decision.
8. Coverage limits, stated in every report: this is an accidental-disclosure control for supported surfaces in an extension-enabled browser. A determined insider can evade it, a user can disable an unmanaged extension, and accuracy is measured only on synthetic corpora.
9. Content authority. Detectors, country packs, dictionaries and wording ship UNREVIEWED until a human reviewer's approval is documented. You never mark content reviewed. Checksum validity is not legal or regulatory approval. Unverified detectors are disabled by default.
10. Test data is synthetic: published test values or structurally constructed values that cannot be a real person's record. Credential-like canaries are built at run time from templates and never committed as literals.

## 2. BUDGET AND LIMIT REGISTER

Every number below states its counting unit and measurement method in the plan, and distinguishes an acceptance threshold (measured and reported, judged at the 95th percentile on a declared reference environment, with sample size and maximum also reported) from an enforcement cap (a limit the implementation actually enforces). A target that is not met is reported as PERFORMANCE_BUDGET_NOT_MET with a decision request. It is never closed by relaxing the number, using unrepresentative files, or splitting code to hide size.

1. Fast path: text up to 4,096 UTF-16 code units, synchronous decision in the content script, compute time at most 10 ms (excluding event dispatch).
2. Asynchronous path: 4,096 to 65,536 code units, compute at most 100 ms in the inspecting context. Messaging round trip and scheduling are reported separately.
3. Above 65,536 code units (undefined in the source brief): Provisional enforcement cap of 1,000,000 code units. Beyond it, inspect up to the cap, mark INSPECTION_TRUNCATED, and apply the policy's truncation action. No latency budget is claimed, and measured times are reported.
4. Attachments, enforcement caps: file 10 MB; extracted text 5 MB; total uncompressed stream 25 MB; decompression ratio 10:1; execution 30 s. A 10 MB file under a 25 MB uncompressed cap means the ratio limit binds only on small files. State which limit binds per format, and measure false rejection on generated legitimate OOXML and PDF files with high but benign compression. Validate every limit against the Chromium runtime actually used.
5. Attachments, acceptance threshold: at most 1,500 ms for supported 10 MB documents under the documented environment, reported per format. This is separate from the 30 s cap. The binary transfer cost counts toward it.
6. Bundle size: content script at most 35 KB; offscreen parser bundle at most 150 KB. State minified and gzip sizes per entry point. Parsers load on demand only in the offscreen context.
7. Browser responsiveness: no unexplained long task above 50 ms attributable to extension main-thread work. Attribute with performance marks around every extension entry point, because the Long Tasks API in an isolated world cannot attribute page-wide tasks.
8. Memory: claim no hard memory limit unless a demonstrated mechanism enforces it. Describe the controls actually enforced (size caps, streaming or slicing, worker termination on the time cap) and what was measured.

Budget conflicts to resolve with evidence before committing the design (stage S1):
- Content script. Measure the full engine (all detector groups and country packs) in the content-script bundle. If it exceeds the budget, do not silently split it. Present the options: (A) raise the content-script budget, with justification; (B) a compact core in the content script plus the full engine in the offscreen document, where a core miss on text within the fast path triggers asynchronous full inspection (so submissions are held and resumed), with the coverage difference documented; (C) fewer detectors on the synchronous path, with the coverage gap documented. The decision is the owner's. A design where a short input skips full inspection is not acceptable.
- Parsers. Measure PDF, DOCX and XLSX text extraction candidates before choosing. If no combination fits 150 KB or 1,500 ms, report the measured sizes and times and the owner decision options (raise the budget, reduce the format set, or accept the time). Do not drop a format or claim the budget met by moving code outside the measured bundle.

## 3. WORKSTREAMS

### WS-1 – Shared DLP engine (`packages/dlp-engine`)
1. Pure, isomorphic TypeScript with no DOM or Node dependency. Provide: detector registry and versioning; deterministic rule execution with bounded complexity; classification (level plus tags); integer confidence (0 to 100, bands LOW, MEDIUM, HIGH) with documented base, boosts (structure, checksum, context terms), reductions (negative context such as example or sample, placeholders, repeated digits, known public test values), caps (an unvalidated numeric match never reaches HIGH alone) and deterministic overlap resolution; a per-input sensitivity score used only by the policy evaluator; contextual evaluation; explainable results (detector id and version, category, level and tags, count, confidence, fixed-enumeration reason codes, rule id, input surface). A LOW-confidence or keyword-only match never produces BLOCK unless the policy allows it explicitly for that detector and the server validator requires that allowance.
2. A branded, non-serializable LocalDetection (with span) stays inside the inspecting context. A single egress function converts it to DetectionMetadata (safe enumerated fields only), and a compile-time type plus a runtime check prevent a LocalDetection from reaching storage, messaging beyond the inspecting contexts, logs or the outbox.
3. Decisions: ALLOW, WARN, BLOCK, REDACT, UNAVAILABLE. An inspection failure, timeout or truncation never becomes ALLOW silently.
4. Safe pattern execution. A configured timeout does not make a synchronous JavaScript regex interruptible, and no design may rely on one. Two classes:
   - Built-in patterns: audited for catastrophic backtracking, with adversarial tests and measured bounds, and run only on inputs within the enforcement caps.
   - Tenant patterns: declarative matchers first (literal and token dictionaries with a linear-time multi-pattern matcher, bounded structural patterns, keyword proximity). Regular expressions only if the decision approves, in a restricted grammar (no nested or unbounded quantifiers, backreferences or lookarounds, bounded repetition, length limits), validated through an AST at authoring and again in the extension, compiled to a linear-time automaton with a state cap (preferred), and executed only in a terminable worker, where a timeout terminates the worker, the rule reports UNAVAILABLE and a diagnostic is emitted. The synchronous content-script path never runs tenant regular expressions or any unbounded pattern. Tenant asset size, count and complexity limits apply, and assets are versioned, hashed and immutable once published. Tenant dictionaries are readable by device holders, so tenants must not place secrets in them.

### WS-2 – Detector and country pack implementation
1. Groups: personal identification; financial (cards with Luhn and network ranges, IBAN with checksum and country length, bank-account identifiers with context, payroll and financial indicators with context); credentials and secrets; cloud access tokens; private keys; connection strings; source code and intellectual property (markers, internal host and package names, tenant-configured identifiers); confidential business information (markings, rule-driven context, tenant dictionaries); tenant-specific identifiers.
2. Each detector module includes: unique id, version, classification, detection logic, validation method, confidence calculation, context requirements, false-positive handling, positive and negative test cases, provenance (source and retrieval date), and review status.
3. Country packs per COUNTRY_PACK_SPECIFICATION.md: India, Singapore, United States, United Kingdom, Germany, Philippines, Nigeria, Japan. Each identifier records its authoritative source and whether a public checksum exists (implemented) or only structure (lower confidence, context required). Status is VERIFIED against a source, or NOT_VERIFIED and disabled by default. Packs are configurable data validated against schema, never hardcoded in the engine. Arbitrary numeric strings are not flagged.
4. Every detector and pack is UNREVIEWED. Do not mark any reviewed or approved.

### WS-3 – Normalization and evasion defence
1. Pipeline: character-encoding validation (lone surrogates and malformed sequences handled without throwing), Unicode NFKC, zero-width and control character handling, confusable folding for digits and common letters, whitespace and separator collapsing, case folding, bounded decoding of base64 and URL encodings within documented limits.
2. Normalization is for detection only and never rewrites user content. The offset map from normalized to original text is exact, and tests cover length-changing mappings (NFKC expansion, many-to-one confusables). Redaction and any local highlighting target the original through the map. The original is retained only within the local inspection boundary for the handler's lifetime.
3. Neither original nor normalized content is transmitted, persisted or logged. Document supported and unsupported evasion classes and never claim completeness.

### WS-4 – Policy schema v2
1. Extend, do not replace, the Increment 3 signed policy contract. Reuse the existing signing, trust manifest, tenant binding, monotonic sequence, anti-rollback, atomic activation, revocation and safe fallback. Any change to verification or trust logic is halt-and-ask.
2. Before changing the schema: document compatibility, run the existing signed packages against the new code, test invalid and unsupported schema versions, downgrade attempts, rollback, and the full Increment 3 policy lifecycle. An older extension that cannot parse v2 refuses it, keeps its last valid policy and reports VERSION_INCOMPATIBLE.
3. Fields: DLP enablement per platform and surface, registry-id detector selection with versions, confidence thresholds, classification rules and tags, tenant assets, decision rules with priority and explicit tie-breaking, per-surface defaults, attachment settings, truncation action, resource-limit selections within platform bounds. Password-protected, encrypted and otherwise uninspectable files require an explicit tenant action in the policy. A policy enabling attachment inspection without it fails compilation (no implicit default).
4. Policy cannot expand capabilities. Unknown detector or platform ids are rejected at compile and ignored with a diagnostic in the extension. A rule for a surface the extension cannot control reports NOT_ENFORCEABLE_ON_PATH. Tenant settings cannot weaken platform minimums. Server-side compile and publication honour the capability locks.

### WS-5 – Enforcement and submission control
1. Two paths per Section 2. Fast path: synchronous inspection inside the event handler and immediate cancel where supported. Asynchronous path: cancel the interaction first, inspect in the offscreen document, then release or keep blocked. Show a user-visible pending state only after a short delay (Provisional 300 ms), with a cancel affordance, and apply the policy's UNAVAILABLE behaviour if the attachment time cap is reached.
2. Decisions: ALLOW continues the operation. WARN shows a clear warning, and proceeding requires a trusted user gesture (`isTrusted` true) on the isolated UI through a validated message, recorded as metadata only. BLOCK prevents submission, explains the policy reason without matched content, and is not user-overridable in this increment. REDACT applies validated redaction, re-reads the field, re-inspects, and reports APPLIED only if the re-inspection no longer detects the content and the platform's state reflects it, otherwise it falls back to the policy's declared fallback. UNAVAILABLE follows the active tenant policy. Page-synthesized events never change a decision.
3. Resumption. Each adapter declares and proves in its fixtures whether it supports verified resumption (re-triggering the submit control), and otherwise falls back to asking the user to submit again. Never report a submission as released unless resumption is verified. Duplicate-submission protection: one resume per held submission, a lock until the DOM state indicates the submission occurred or a timeout expires, and tests for double resume, rapid repeated submit and resume racing a user retry. Telemetry records decision and verified outcome (INTERACTION_CANCELLED, APPLIED, NOT_ENFORCEABLE_ON_PATH, NO_ACTION_REQUIRED) separately, with the path that ran.
4. Adapters: ChatGPT, Claude, Gemini, the Copilot surfaces named in the Invocation (unnamed surfaces use the generic fallback only), and a generic fallback. Each has DOM characterization tests, submission interception, cancellation, resumption, duplicate-submission and DOM drift tests (a selector-health check that degrades the adapter and reports an enumerated state), and a safe fallback. File selection may start an upload in the platform's own handler before the extension can inspect it, so each adapter declares whether capture-phase handling precedes the platform's and whether the selection can be cleared or deferred, otherwise the surface is DETECT_AFTER_SELECTION or NOT_ENFORCEABLE_ON_PATH.
5. Support vocabulary: FIXTURE_VERIFIED (fixture pages in a real Chromium), UNTESTED, LIVE_VERIFIED (only with human evidence from the real platform). Never write "supported" from fixtures. Live platform behaviour is NOT_VERIFIED here, and accessing real platforms is not authorized.

### WS-6 – Attachment security (isolated offscreen document)
1. Formats: PDF, DOCX, XLSX, CSV, JSON, TXT, Markdown (text layers only for PDF, DOCX and XLSX). Enforcement caps per Section 2. Verify against the current Chromium documentation which offscreen reason is truthful and what the document's lifecycle limits are, and add only the permission the isolation requires, with a justified golden manifest and permission matrix update and no new host permissions.
2. Never load a parser in a content script or on a monitored page. Parse inside a terminable worker with limits for size, time, memory, page or sheet count, and decompression ratio. A parser crash, hang or timeout is contained by terminating the worker, the page stays responsive, and the result is UNAVAILABLE or NOT_INSPECTED with the policy applied.
3. Transport. Prove how binary file data moves from the content script to the offscreen context in the Chromium actually used (extension messaging serialization does not necessarily preserve ArrayBuffer or Blob). Use a bounded mechanism such as chunked transfer, never persistent storage (no IndexedDB, `chrome.storage` or cache), wipe buffers after use, and include the copy cost in latency and memory measurements.
4. Type by content signature, not file name or declared MIME. Report disagreement as MIME spoofing. Reject malformed structures. Handle decompression bombs, nested archives, XML entity expansion (external entities disabled), PDF scripts and embedded files (never executed), formula and macro content (text only), oversize dimensions and truncated files. Extracted text is processed and discarded and never persisted, logged or transmitted.
5. Unsupported or uninspectable files (images and scanned PDFs, legacy binary Office, archives, encrypted, corrupt, oversize) return NOT_INSPECTED with a reason code, and the policy's explicit action applies. They never pass silently, and OCR is out of scope.
6. Parser selection: re-evaluate any parser removed in Increment 1 and any alternative against need, size, maintenance, advisories (retrieval if allowed, else NOT_VERIFIED), install scripts and licence. Pin versions and lockfile. Add or remove dependencies only with the Invocation authority.
7. File names and contents are class A. Telemetry carries only a type category and size band.

### WS-7 – Privacy and telemetry
1. One egress boundary. Every outgoing payload passes the egress function and a strict positive schema allowlist (enumerated values only, unknown fields rejected, size limits). Review the existing privacy guard, and do not rely on substring or name-based filtering alone. Preserve the Increment 3.1 rule that logs never contain unknown property names.
2. Event fields: detector id and version, category, level and tags, confidence band, counts, reason codes, rule id, surface, attachment type category and size band, completeness and truncation flags, decision, verified outcome, resumption path, and whether the user proceeded after a warning. No spans, values, value hashes, file names, titles or URLs.
3. Destination-domain telemetry. Write DLP_DOMAIN_TELEMETRY_ASSESSMENT.md covering dictionary recovery, enumeration of low-entropy domains, cross-tenant correlation, retention, and necessity. SHA-256 of a domain is not anonymization. The default, absent an approved decision, is no destination-domain field, using only registered platform ids and an enumerated UNAPPROVED_AI_TOOL category. If tenant-keyed HMAC pseudonymization (the item earlier deferred to Increment 4) is proposed, state that the key reaches device holders through policy, that a key holder can still test candidate domains, and that employee browsing destinations may require EMPLOYEE_MONITORING and privacy approval. Do not implement domain telemetry beyond the default without a recorded decision.
4. Canary verification with run-time synthetic canaries for every category through prompt, paste, attachment and failure paths, proving zero occurrences in: IndexedDB, `chrome.storage` local and session, page storage, extension console and log output, runtime messages beyond the inspecting contexts, notification DOM text, outbox, telemetry payloads, network requests, backend logs, backend tables and write-ahead files, and audit events. No real employee or customer data.
5. Telemetry is device-reported (software-bound identity), an observation and not evidence of what a user did, of compliance, or of breach.

### WS-8 – User experience
Reuse the Increment 1 notification architecture (isolated closed shadow root, text-only rendering, fixed message catalogue, validated messages). Provide warning, block reason, redaction confirmation, attachment inspection progress and safe-failure messages. Explain decisions by category, rule label, confidence band, counts and plain-language reason codes, never matched text. Page highlighting of matches is off by default (a recorded decision). Wording follows the AGX claims rules, with no "protected", "secure" or "compliant" claims. Keyboard operable, no focus theft, reduced motion, sufficient contrast, and no intervention when no decision requires it.

### WS-9 – Security testing and verification
1. Sealed specification. INC4_VERIFICATION_SPEC.md was written by the same executor, so it is sealed by hash. Verify the recorded hash at S0. After that, amendments may only add or tighten, each logged with reason and timestamp. Removing, weakening or reinterpreting a condition needs recorded human approval.
2. Environments are labelled UNIT, INTEGRATION, BROWSER_FIXTURE (real Chromium, built extension, fixture pages), LOCAL_E2E, STAGING, HUMAN_MANUAL. Only the first four can be produced here. Record how the extension is loaded in the throwaway profile and whether offscreen documents are available in it. Use a network guard, synthetic data and a disposable migrated database.
3. Suites: detection accuracy, false positives, false negatives, Unicode evasion, ReDoS (every built-in and tenant matcher), malformed input, attachment parser security (generated hostile corpus built by the harness, never downloaded samples), decompression bombs, MIME spoofing, submission interception, cancellation, resumption and duplicate submission, policy downgrade, signature bypass, tenant isolation, privacy egress, canary leakage, resource exhaustion, and regression of every Increment 1 to 3.1 suite.
4. Accuracy: labelled synthetic corpora per detector and country pack (positive, negative and hard-negative cases), reporting per-detector precision, recall, false-positive rate, confusion matrix, corpus size and construction. State that results describe the synthetic corpus and not production accuracy.
5. Mutation checks on a disposable copy outside the repository: remove each key control (egress function, unknown-field rejection, confidence caps, synchronous cancel, trusted-gesture check, redaction re-inspection, duplicate-submission lock, parser isolation and limits, worker termination, unsupported-file handling, safe-pattern validator, registry parity check, publication lock check, path guard) and confirm the matching tests fail. A control whose tests pass without it is reported as untested.
6. Minimums: baseline tests intact, all new tests pass, mutations detected, no skipped security-critical test, per-file TypeScript with no new errors (counting unit stated, a compiler exit of 1 never reported as success), production extension build succeeds. Report actual commands, exit codes and counts. Never fabricate results, and never weaken, remove or skip an existing test.

### WS-10 – Performance
Measure against Section 2: latency by input size and detector set (median and 95th percentile, 99th only where the sample supports it, rule stated), fast versus asynchronous path, long-task attribution, attachment time and memory per format and size, policy activation with large tenant assets, bundle size per entry point (minified and gzip), and extension memory where measurable. Compare with the Increment 1 and 3 baselines. Report method, environment, sample size and limitations. Synthetic benchmarks are never production capacity validation.

### WS-11 – Database and backend change control
1. Inspect the existing schema first and justify any migration as necessary, with tenant isolation, rollback and forward-recovery, ordering and collision checks across the unapplied chain, and dependencies documented. Migrations are additive proposals outside the runner's discovery path with placeholder numbers (prove non-discovery), rehearsed only on fresh disposable databases with `PRAGMA foreign_keys=ON`, with a schema-presence guard so new endpoints and fields fail closed when tables are absent. Reuse existing telemetry tables if the schema fits.
2. Apply nothing to a non-disposable database, execute no production migration, and leave the authoritative database byte-identical. Verify existing device, telemetry and policy flows. PostgreSQL RLS stays NOT_VERIFIED, and SQLite never stands in for it. Unlock no capability.

### WS-12 – Documentation and governance
Update, with SHA-256 hashes and evidence labels: INC4_IMPLEMENTATION_LOG.md, INC4_CHANGED_FILE_REGISTER.md, INC4_DECISIONS.md, INC4_OWNER_ACTIONS.md (timing classes BEFORE_INCREMENT_5, BEFORE_MERGE, BEFORE_DEPLOYMENT, BEFORE_ACTIVATION), INC4_GATE_ASSESSMENT.md, INC4_SECURITY_TEST_REPORT.md, INC4_PERFORMANCE_REPORT.md, INC4_DETECTION_ACCURACY_REPORT.md, and DLP_DOMAIN_TELEMETRY_ASSESSMENT.md. Record implemented components, changed files, tests and outcomes, findings (ID, severity, evidence, root cause, remediation, regression test, residual risk, status), accepted risks (set only by the human), unresolved defects, owner actions and approval dependencies. Provisional decisions are never presented as approved. Documents describe only what exists, using the evidence levels IMPLEMENTED, UNIT_TESTED, INTEGRATION_TESTED, FIXTURE_TESTED, LOCAL_E2E_TESTED, MANUALLY_VERIFIED, STAGING_VERIFIED, PRODUCTION_VERIFIED, DEFERRED, BLOCKED, in a premium corporate, Big-4 consulting style.

## 4. EXECUTION STAGES (MODE I)

S0 Gate, hashes and baseline (Section 0). S1 Design-record verification and budget feasibility measurements (content-script size, parser size and time, transport mechanism, offscreen reason), with any budget-conflict decision requests raised here. S2 Engine, registry and egress function. S3 Detectors, country packs and normalization. S4 Policy schema v2 and backend authoring. S5 Enforcement, adapters, redaction and notifications. S6 Attachments. S7 Privacy, telemetry and canaries. S8 Verification, accuracy, performance and mutation. S9 Documentation, changed-file register and gate assessment. Run the path guard and database hash after each stage. Do not skip a stage, stop dependent work on a critical defect, and document blockers instead of simulating readiness.

## 5. ACCEPTANCE GATES AND OUTCOMES

Requirement labels: IMPLEMENTED AND VERIFIED (with an evidence reference for every claim); IMPLEMENTED BUT NOT VERIFIED; PARTIALLY IMPLEMENTED; NOT IMPLEMENTED; BLOCKED BY OWNER ACTION. Source existence, compilation or a green build is never evidence, and no aggregate pass percentage may conceal failed or unexecuted critical tests.
- INC4-Gate-A – AUTHORIZATION AND INTEGRITY: Section 0.4 met, path guard clean, authoritative database byte-identical, baseline behaviour unchanged with no DLP policy.
- INC4-Gate-B – PRIVACY: class A never leaves the inspecting context, a single egress function, canaries clean, enumerations only, no profiling.
- INC4-Gate-C – DETECTION: catalog with provenance and statuses, accuracy on synthetic corpora with limits, unverified rules disabled, no ML, evasion limits documented.
- INC4-Gate-D – POLICY: schema v2 signed and verified through existing infrastructure, existing packages still valid, downgrade and rollback tested, capabilities cannot expand, locks intact.
- INC4-Gate-E – ENFORCEMENT: decision and verified outcome accurate per adapter and surface, resumption proven or reported as fallback, no duplicate submission, overrides only from trusted gestures, redaction verified by re-inspection.
- INC4-Gate-F – ATTACHMENTS: isolated parsing, limits enforced and validated, hostile corpus contained, uninspectable files never pass silently, nothing persisted or transmitted, manifest change justified.
- INC4-Gate-G – RESILIENCE AND PERFORMANCE: ReDoS and resource tests pass, budgets measured and reported (unmet budgets recorded with decisions), bundle sizes per Section 2.
- INC4-Gate-H – ENGINEERING: regression intact, TypeScript clean, build succeeds, mutation checks complete, no test weakened.
- INC4-Gate-I – PREREQUISITES: every Section 0.4 and owner-action item has recorded evidence or "open" with a timing class.
Outcomes: PASS; PASS_WITH_CONDITIONS (all code-level gates met, no OPEN P0 or P1, every remaining condition a listed owner action, environment verification or decision); PARTIALLY_COMPLETE (name each unmet item); BLOCKED. A failed security-critical gate prevents acceptance. Do not lower a gate. The outcome is your recommendation and never self-approval, and acceptance is the human's decision. Prepare the acceptance package for independent review, and recommend an independent assurance pass over Increment 4 before any later increment.

## 6. FINAL REPORTS (then STOP)

Produce: (1) executive report; (2) technical implementation report; (3) security verification report (INC4_SECURITY_TEST_REPORT.md plus the accuracy report); (4) performance report; (5) changed-file register with the change ledger; (6) owner-actions register ("not performed, requires authorization"); (7) final gate assessment. Include the gate evidence, the single-source architecture, the capability matrix per adapter with support vocabulary, supported attachment formats and enforced limits, test results with commands, exit codes and counts, baseline versus after, mutation results, per-file TypeScript with the counting unit, database integrity and path guard results, unresolved decisions, residual risks (evasion, device-reported telemetry, software-bound identity, platform DOM drift, parser supply chain, tenant dictionary exposure, TLS inspection, clock manipulation), and confirmation that nothing was deployed, published, unlocked, committed or pushed. STOP. Do not begin Increment 5. Await explicit human acceptance of Increment 4.

## 7. NON-NEGOTIABLES

1. No implementation without a verified, artifact-bound, human Increment 3.1 acceptance. An executor report, template or placeholder is not acceptance.
2. Class A content never leaves the inspecting context. One engine, no server-side content detection, no ML or external AI.
3. Advanced DLP runs only under a verified signed policy and server-side locks. Nothing is unlocked. Existing signing, verification and trust logic is unchanged without halt-and-ask.
4. Inspection failure, truncation or an uninspectable file never silently becomes ALLOW. A decision is never reported as an outcome that was not verified. A timeout setting on a synchronous regex is never treated as a control.
5. Absence of detection is not PUBLIC, classification is not incident or breach, and there is no per-user score or profile.
6. Budgets are measured and reported honestly, and an unmet budget is never hidden. No hard memory claim without demonstrated enforcement. No platform is "supported" without live evidence.
7. Content authority stays with the owner: UNREVIEWED content, unverified rules disabled, synthetic test data only.
8. No migration applied, capability unlocked, key provisioned, authoritative database touched, deployment, publication, commit, push, trust-chain change or Increment 5 work without separate authorization.

## INVOCATION

Branch confirmation: [current branch | other, with reason]
Increment 3.1 human acceptance record (fill every field; leave blank to run MODE D):
  Named person and stated role: [ ]
  Programme document granting decision authority: [ ]
  Date (YYYY-MM-DD): [ ]
  Decision (ACCEPTED | CONDITIONALLY ACCEPTED): [ ]
  Artifact accepted (Increment 3.1 HEAD or report hashes): [ ]
  Conditions: [ ]
  BEFORE_INCREMENT_4 owner actions cleared, with evidence references: [ ]
Commit authorization: [none, working tree only (default) | BRANCH-ONLY commits on the branch]
Decisions supplied by me (APPROVE | MODIFY with text | DEFER; blank stays Provisional):
  Shared engine mechanism (`packages/dlp-engine` workspace package | generated copy with hash check): [ ]
  Content-script budget conflict resolution (A raise budget | B compact core plus offscreen | C reduced synchronous set): [ ]
  Parser and offscreen budget conflict resolution (decide after S1 measurements | pre-decide): [ ]
  Tenant regular expressions (declarative matchers only | restricted regex subset): [ ]
  Action for uninspectable and encrypted attachments (WARN | BLOCK, per tenant policy): [ ]
  Truncation action above the inspection cap: [ ]
  Destination-domain telemetry (none, platform ids only | specify): [ ]
  Copilot surfaces in scope (named surfaces | generic fallback only): [ ]
  Country packs enabled by default: [ ]
  Confidence thresholds and sensitivity formula: [ ]
  Page highlighting of matches: [ ]
Dynamic tests in a throwaway Chromium profile against a local backend (synthetic data, network guard): [yes | no]
Public web retrieval for identifier specifications, Chrome documentation and parser advisories: [allowed | not allowed]
Authority to add or remove extension dependencies and update the lockfile: [yes | no]
Migration application authorization: [none | identifiers, database path, backup evidence, window]
Disposable PostgreSQL instance for RLS verification: [none | name by reference]
Named human content reviewer for detectors and country packs: [optional]
Named human validator for sign-off: [optional]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-20T12:44:11+05:30.

The user's current state is as follows:
Active Document: user is viewing tab agent-tab-1 (http://localhost:3000/signin, "Skanda — Enterprise GRC & Zero-Trust Identity Gateway") (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>