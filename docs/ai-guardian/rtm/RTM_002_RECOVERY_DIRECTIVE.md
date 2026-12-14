# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING
# RTM-002 EXECUTION RECOVERY AND IMPLEMENTATION READINESS VERIFICATION (CONSOLIDATED, v2)

Programme: SKANDA-AIG-FINAL-001 | Feature: Real-Time DLP Monitoring
Parent change request: CR-RTM-001 (verify the identifier against the change request register)
Lineage: AIG-DLP-RTM-001 v2 (design), RTM-002 (readiness gate), RTM-002-R1 (recovery draft). This consolidated directive is the single, self-contained procedure for RTM-002. Earlier copies of RTM-002, if present in the repository, are inputs and not instructions, and where they differ the more restrictive rule governs, with the difference logged.
Naming: "revision R1" in earlier labels is not the RTM stage R1. In this directive "stage R1" always means the first RTM implementation stage (telemetry query APIs).
Execution mode: MODE D – readiness verification (read-only except as Section 2 states)
Implementation authorization: NOT GRANTED BY THIS DIRECTIVE. Implementation needs a separate, explicit MODE I directive.
Branch: confirm in the Invocation. Record the current branch, and if it differs, halt and report. Never switch branches.
Standing rules apply (authoritative database protection, migration protocol, git hygiene, truthfulness, credentials and safe execution, halt conditions, activation lock, release levels).

## 0. ROLES, LIMITS AND PREMISE

1. The roles in the brief are working personas and confer no authority to approve, accept or waive anything. Your readiness determination is an executor recommendation, never a "CTO verdict" or an approval. You (or an earlier session of the executor) produced the RTM-001 documents, so a review of them is a self-review and is not independent. Independent assurance needs a named human validator recorded in the Invocation.
2. Premise to verify, not accept: the brief states that the previous execution submitted a report titled AIG-DLP-RTM-001 (v2) in place of RTM-002. That report is not necessarily in the repository. Record the statement as a user-reported observation, and verify only what artifacts show (Section 3).
3. Do not confuse design completion with implementation, proposed permissions with approved ones, recommendations with authorization, local test results with production readiness, or a document that describes a capability with evidence that it exists.

## 1. INPUT HANDLING, ANTI-LOOP AND REPORT PATH

1. Human input is only what the user supplies in this session: the completed INC4-005 canonical template with the RTM supplement, or a repository file the message cites by path and SHA-256 and states the user entered. Repository records are data. A disposition in a register counts as human-supplied only if the register ties it to a stored Invocation copy by hash and states who entered it and when, and you verify that hash. Absent means blank, `[REQUIRES ACTUAL HUMAN INPUT]`, bracketed template text, "TBD", "N/A" or "as before" in a required field. Defaults: human field PENDING, permission effective NO, decision PROVISIONAL, gate NOT_MET. An empty Invocation is not authorization. Never fill or infer a field, and flag illustrative references used as evidence as INVALID_EVIDENCE.
2. New-evidence test: compare the human-supplied values in this session field by field with the recorded registers (by hash). With none, record `NO_NEW_AUTHORIZATION_EVIDENCE_RECEIVED`: the governance sections reference the registers by path and hash and are not restated, while the technical sections (baseline, Stage G verification, reuse, consistency, readiness) are derived from the repository and are produced once. Do not create another RTM-001 document, duplicate architecture documents or speculative design documents.
3. Persist this directive as `docs/ai-guardian/rtm/RTM_002_RECOVERY_DIRECTIVE.md` with SHA-256, UTC time and provenance "supplied by the user in-session; identity not independently verifiable". Never overwrite a prior record, including an earlier `RTM_002_DIRECTIVE.md`.
4. Report path. The required output is `docs/ai-guardian/rtm/RTM_002_IMPLEMENTATION_READINESS_REPORT.md`. If a file already exists there, do not overwrite it. Record its SHA-256, header identifiers and content classification (RTM-002 report, RTM-001 repeat, or other), write this run's report as `RTM_002_IMPLEMENTATION_READINESS_REPORT_REV2.md`, and append a dated supersession entry to the governance log (append-only, nothing deleted). If no file exists, write the report at the required path.

## 2. EXECUTION BOUNDARIES

Permitted: read-only repository inspection; hashing the authoritative database as a file (never open it, not even read-only, because opening can create or modify sidecar files; the database location is determined from configuration and code, and migration status from migration files and recorded evidence); governance evidence validation; document consistency review; the readiness report; an append-only governance-log entry and erratum; and existing test and migration rehearsal execution only under the scratch protocol below. This is the single relaxation of the earlier RTM-002 boundary, and it applies only to existing tests.

Scratch protocol for executing existing tests (otherwise the tests are NOT_EXECUTED):
1. Run only in a scratch copy outside the repository. Copy the code, and copy dependencies only if they are already present in the working tree (no package installation, no network). Exclude the authoritative database, secrets, environment files and credentials.
2. Point the database path at a disposable file through the configuration the code actually reads, and confirm in the code that the override is honored before running. If you cannot confirm it, do not run.
3. Block network access, run only the suites relevant to Stage G (telemetry ingestion, privacy guard, event deduplication, tenant resolution, device attribution, policy synchronization, migration rehearsal on a fresh disposable database with `PRAGMA foreign_keys=ON`), record exact commands, exit codes and counts, and never fix, skip or alter a test. A pre-existing failure is recorded as such.
4. Afterwards verify that `git status` and the database hash in the repository are identical to the baseline. A change is a halt condition.
5. A scratch run proves behaviour of the code at that HEAD in that environment only, labelled TEST_VERIFIED with that scope, and never staging or production evidence.

Not permitted: application source or test changes, new tests in the repository, package installation, migrations or schema changes on any repository database, API or dashboard implementation, activation-lock changes, capability unlocking, network access, deployment, publication, commits, pushes, or new design documents. If the RTM-002 directive cannot be located, report that fact and reconstruct no missing approval or scope.

Write set: the report (or its REV2), the persisted directive copy, append-only governance-log entries and errata. Run a path guard (kept outside the repository) after each phase. Halt on a write outside the write set, a modification of a sealed document, a database change during the run, an unreadable repository, or exposure of a live credential or customer data (notice at the top of the next response, values never printed).

## 3. PHASE A – EXECUTION DISCREPANCY INVESTIGATION (ARTIFACT-BASED)

You cannot establish what a previous agent session received, read or processed. Establish only what artifacts show: the presence and content of `AIG_DLP_RTM_001_DIRECTIVE.md`, `RTM_002_DIRECTIVE.md` or `RTM_002_RECOVERY_DIRECTIVE.md` (if persisted, with hash), `RTM_002_IMPLEMENTATION_READINESS_REPORT*.md`, entries in INC4_IMPLEMENTATION_LOG.md and the governance log, the changed-file register, the change request register, RTM_DECISIONS_AND_PERMISSIONS.md, and scratch execution records. For each question record CONFIRMED_BY_ARTIFACT, CONTRADICTED_BY_ARTIFACT or NOT_ESTABLISHED, with the evidence: (1) is there a persisted RTM-002 directive, (2) does any report carry RTM-002 identifiers, (3) does a log entry show an RTM-002 start, (4) is there an interruption or partial output, (5) does the report at the required path have RTM-001 identifiers or match an RTM-001 document by hash, (6) are there duplicate or conflicting readiness reports. Do not conclude interruption, misreading or reuse unless an artifact shows it. Keep the analysis concise.

## 4. PHASE B – REPOSITORY BASELINE AND INTEGRITY

1. Record: repository root, branch, HEAD, `git status --porcelain` with staged and unstaged separately, the authoritative database path, size and SHA-256, the RTM and sealed INC4 document hashes against their recorded values (RTM_VERIFICATION_SPEC.md is sealed by hash), and verify the previous preservation snapshot is readable and internally consistent. Create a new preservation snapshot outside the repository.
2. Historical values to compare, never trusted: branch `ai-guardian/gate-3b`; HEAD `eaa2b34d3d93b146103a89ae620033d7f239e9f8`; database `data/skanda.sqlite`, SHA-256 `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`. Recompute everything. Check that the historical HEAD is an ancestor of the current HEAD (`git merge-base --is-ancestor`) and list the files changed since, flagging paths that Stage G verification depends on (telemetry, policy, device, ingestion, privacy guard).
3. Never switch branches, reset, clean, stash, force checkout, rebase, rewrite history, commit or push. Never delete, overwrite or restore existing user changes.
4. Unexpected changes. The working tree may hold legitimate uncommitted work from other programmes. A difference from the last recorded baseline is reported as drift. Stop and document (halt) only for: a modified sealed document, any change during this run, a modification inside `docs/ai-guardian/**` that no register accounts for, or a change to the database during this run. A database difference that predates this run is reported as drift.

## 5. PHASE C – STAGE G VERIFICATION (INCREMENT 4 TELEMETRY SCHEMA V2)

Stage R1 depends on Increment 4 schema v2 for DLP-specific fields. Verify the code, not only the documentation. Treat two baselines separately: INC3 telemetry (schema v1, verified in Increment 3.1) and INC4 schema v2 (DLP events). Record the INC4 gate status from INC4_FINAL_ENGINEERING_RELEASE_GATE.md by hash (the INC4 implementation is not authorized until that gate is satisfied, so expect the v2 status to be DESIGN_ONLY or NOT_FOUND unless the code and evidence show otherwise).

| Capability | Source file | Implementation evidence | Test evidence | Status |
|---|---|---|---|---|
| Event model and schema version (v1 and v2) | actual path | exact implementation | test reference | status |
| Privacy allowlist and unknown-field rejection | actual path | exact implementation | test reference | status |
| Tenant resolution and attribution | actual path | exact implementation | test reference | status |
| Device attribution | actual path | exact implementation | test reference | status |
| Deduplication (tenant, device, event id) and commit-before-acknowledge | actual path | exact implementation | test reference | status |
| Persistence | actual path | exact implementation | test reference | status |
| API contract and routes | actual path | exact implementation | test reference | status |
| Policy synchronization | actual path | exact implementation | test reference | status |
| Migration | actual migration | placement, ordering | rehearsal evidence | status |

Status values: IMPLEMENTED_AND_VERIFIED (code present at the audited HEAD plus end-to-end integration evidence, meaning an integration test through the real route with a migrated disposable database, executed in the scratch protocol or recorded against the same HEAD and hash, with unit tests alone not sufficient), IMPLEMENTED_NOT_VERIFIED, PARTIALLY_IMPLEMENTED, DESIGN_ONLY, NOT_FOUND, BLOCKED. Each claim also carries provenance tags: CODE_VERIFIED, TEST_VERIFIED, DOCUMENT_VERIFIED, HUMAN_APPROVAL_VERIFIED, NOT_VERIFIED. A design document is never implementation evidence, and a document that describes a capability never earns a verified tag by itself. If schema v2 is not IMPLEMENTED_AND_VERIFIED, record that stage R1 is blocked for the DLP-specific fields. Record which stages depend on v2 and which depend only on INC3 baselines (for example device health on the existing heartbeat), without reordering anything.

## 6. PHASE D – GOVERNANCE AUTHORIZATION VALIDATION

1. Identifier reconciliation. Verify against the actual registers that CR-RTM-001 exists (if the feature is recorded under another change request ID, report it and create nothing), and that RTM-D-01 to RTM-D-12, RTM-P-01 to RTM-P-09 and ACT-RTM-01 to ACT-RTM-09 exist, are unique and unrenumbered. The register's meanings govern. The RTM-001 v2 meanings are: RTM-P-01 backend source, -02 frontend source, -03 real-time delivery mechanism, -04 dependencies and lockfiles, -05 additive migration proposals and disposable rehearsal, -06 integration with incident, risk, control and evidence modules, -07 external notification channels, -08 identity-attributed views in disposable fixtures only (never an unlock), -09 dynamic tests. Report any mismatch with an earlier brief once.
2. For every change request, decision, permission, owner action and approval record: ID; recorded status; approver as supplied; corporate role as supplied; approval date; governance reference; approved scope; conditions; evidence location (repository path); validation result VERIFIED (tied to a stored Invocation copy by hash and the INC4-003 tests pass), VERIFIED_BY_ATTESTATION (an external governance document the human attests exists, labelled "claimed; not independently verifiable"), NOT_VERIFIED or PENDING. Identity and authority are never independently verifiable by you, so say so. A technical agent cannot approve its own work, an empty Invocation is not authorization, a proposed change request is not authorization, and a recommendation in a report is not authorization.
3. Gate A – change request: CR-RTM-001 needs an explicit human disposition (APPROVE, APPROVE_WITH_CONDITIONS, REJECT, DEFER, RETURN_FOR_REVIEW). Record the placement decision RTM-D-01 and any design amendment still needed.
4. Gate B – permissions by stage (the register's meanings; PENDING or absent is NO):

| Stage | Permission rows |
|---|---|
| R0 contract and baseline validation | none (read-only) |
| R1 privacy-safe telemetry query APIs | RTM-P-01, -05, -09 |
| R2 KPI aggregation engine | RTM-P-01, -05, -09 |
| R3 live event delivery | RTM-P-01, -03, -04, -09 |
| R4 enterprise monitoring dashboard | RTM-P-02, -09 |
| R5 alert correlation and lifecycle | RTM-P-01, -05, -06, -09 (RTM-P-07 only for external escalation) |
| R6 device health and coverage monitoring | RTM-P-01, -02, -09 |
| R7 privacy, identity and audit governance | RTM-P-01, -02, -08, -09 |
| R8 GRC integration and end-to-end acceptance | RTM-P-06, -09 |

Do not broaden a permission's scope. Also verify that the INC4 matrix rows RTM relies on are unchanged.
5. Gate C – employee monitoring: keep every restricted capability locked (LIVE_TELEMETRY_INGESTION, EMPLOYEE_MONITORING, ENFORCEMENT_AND_BLOCKING, EXTERNAL_INTEGRATIONS and the rest). You never unlock anything. Record the status of the separate approvals (privacy and legal approval, data protection officer approval, impact assessment completion, workforce transparency notice, works-council or equivalent approval with the applicability determination being the owner's, retention and identity-disclosure governance, authorized access policy): cited and readable, never judged adequate. Pseudonymous references remain personal data for the owner to assess. If the records are not VERIFIED, every employee-attributable feature (including pseudonymous references and reveal) stays blocked, and only aggregate and device-level features can be planned.
6. Parent programme approval records: record the INC4 gate status (G-01 to G-14) by hash.

## 7. PHASE E – DOCUMENT CONSISTENCY

1. Inventory the nine files: the persisted directive copy plus eight design documents (RTM_REUSE_AND_GAP_ASSESSMENT.md, RTM_ARCHITECTURE.md, RTM_PRIVACY_AND_MONITORING_MODEL.md, RTM_DATA_AND_API_SPECIFICATION.md, RTM_ALERTING_AND_HEALTH_DESIGN.md, RTM_VERIFICATION_SPEC.md, RTM_IMPLEMENTATION_PLAN.md, RTM_DECISIONS_AND_PERMISSIONS.md). The earlier eight-versus-nine discrepancy is a counting difference (eight design deliverables plus the directive record). Record it as an erratum. Corrections are append-only (a dated erratum in the governance log and in this report). Do not edit RTM_VERIFICATION_SPEC.md (sealed), and edit another document only by appending a dated erratum at its end without altering existing content, recording the new hash.
2. Check consistency of: telemetry schema definitions and versions; API routes (only `/api/v1/ai-guardian/`); event identifiers; severity classification; retention periods; identity attribution; tenant boundaries; alert lifecycle; GRC integration; R0 to R8 dependencies. Also check for duplicate telemetry models or entities, missing authorization dependencies, unclear module ownership, missing auditability, and vocabulary that breaches the rules ("violation", "breach", "compliance failure", "protected devices", productivity language). Record only actual inconsistencies, each with its location and the minimum corrective action, and do not rewrite documents that are correct.

## 8. PHASE F – IMPLEMENTATION READINESS ASSESSMENT (NO STAGE IS STARTED)

For R0 to R8 record: technical prerequisites; authorization prerequisites (Gate A to C and the rows above); gating decisions (from the register's annotations); existing reusable components (device registry, ingestion pipeline, privacy guard, deduplication, signed policy synchronization, activation lock, heartbeat, tenant resolution, RBAC and ABAC, audit logging and ledger, GRC incident integration, dashboard navigation and design system, each classified EXISTING_AND_REUSABLE, EXISTING_BUT_REQUIRES_EXTENSION, PARTIALLY_IMPLEMENTED, DESIGN_ONLY or MISSING with files, interfaces and tests); missing components; database impact (additive proposals only); API impact (canonical namespace only); frontend impact (verified against the actual frontend architecture, routing, state management and design system); security and privacy requirements; verification criteria; blocking dependencies. RTM_IMPLEMENTATION_PLAN.md's stage definitions govern where this brief's names differ. Report the differences once. Sequencing finding to evaluate: access control, read auditing and reveal controls (stage R7) must exist before or together with the first attributable view (R4, R5). If they come later, record a justified recommendation (bring them forward, or restrict R4 to R6 to aggregate and device-level views), and do not reorder the plan. Do not create replacement implementations of existing capabilities.

## 9. PHASE G – DASHBOARD PRODUCT READINESS

Assess against the actual frontend architecture whether the design supports: executive overview (enrolled devices, reporting devices, devices not reporting, inspected interactions per RTM-D-03 and labelled device-reported, detections, blocked attempts, redacted submissions, warnings, open alerts, devices on the current policy version); monitoring analytics (aggregate detection trends, severity, classification and platform distributions, enforcement outcomes; department-level aggregation only with a verified organization-structure source and a minimum cohort size below which values are suppressed, off by default); device health (enrollment, last heartbeat, extension version, policy synchronization, last successful submission, reporting status, "not reporting since <time>"); alerts (severity, lifecycle, detection source, related policy, event time, correlation identifier meaning grouping by rule, window and device, acknowledgement, assigned reviewer, human escalation); privacy (pseudonymous reference by default, audited reveal, purpose limitation, auditable access, retention enforcement).
Wording corrections: "policy synchronization status" means devices on the current policy version and is never "policy compliance status"; "policy-matched event trends" replaces "policy violation trends"; a non-reporting, offline, suspended or disabled device is never shown as protected, and a missing heartbeat never means absence of activity. No hardcoded or fabricated metrics, no productivity monitoring, no keystroke logging, no unrelated browsing surveillance, and no per-individual trends, rankings or scores.
Metric semantics: crosswalk the terms to the established vocabulary (AI interaction = an inspected interaction; DLP detection = a detector match within an event and a different unit from events; blocked attempt = BLOCK with verified outcome INTERACTION_CANCELLED and never an exposure; redacted submission = REDACT with verified outcome APPLIED; warning = WARN; potential exposure = derived by rule when sensitive content was allowed to reach a platform; security alert = an alert entity; suspected exposure = a human triage state; confirmed incident = created only by a human action in the existing incident module). Blocked, redacted and warned are facets of a decision and outcome, not independent event types. Require one classification function mapping (decision, verified outcome, inspection status) to exactly one KPI class, with the unit stated for every KPI, invariants for the tests (events equal the sum of the classes), aggregation keys, the deduplication rule, ingestion-time windows with the device clock untrusted, late-event handling, the tenant boundary from trusted authentication only, and an independent oracle computed from a known synthetic seed.

## 10. PHASE H – SECURITY AND PRIVACY VERIFICATION

Verify in the design and, where code exists, in the code that each is stated and testable: no raw prompt, document content, matched value, file name or excerpt egress; positive telemetry allowlisting; server-controlled tenant attribution; no client-controlled employee attribution; server-side authorization on every dashboard API; strict tenant isolation; bounded pagination and resource limits; rate limiting; audit logging of sensitive actions and reads; secure and auditable identity reveal; retention enforcement; no direct database access from the frontend; no secrets or signing keys in source; no capability unlock. Identify any architectural gap that could compromise one of them. Status values: VERIFIED (design states it and the verification specification tests it, with provenance tags), PARTIALLY_VERIFIED, NOT_VERIFIED, BLOCKED, NOT_APPLICABLE.

## 11. REQUIRED OUTPUT

One report (path rule in Section 1.4), in premium corporate, Big-4 consulting style with the AGX claims rules, with these sections: (1) executive summary; (2) RTM-001 versus RTM-002 execution discrepancy (artifact-based, Section 3); (3) repository integrity; (4) database integrity; (5) authorization evidence matrix; (6) Stage G verification; (7) existing-component reuse assessment; (8) nine-document consistency review with the erratum; (9) R0 to R8 readiness matrix; (10) dashboard product readiness; (11) security and privacy readiness; (12) technical blockers; (13) governance blockers; (14) outstanding owner actions (timing classes BEFORE_MODE_I, BEFORE_MERGE, BEFORE_DEPLOYMENT, BEFORE_ACTIVATION, with the role named only where a governance document establishes it, else "role not established in the records"); (15) final readiness determination (executor recommendation). Every important technical claim cites the source file and test evidence and carries its provenance tags. Include a risk register (ID, description, severity, evidence, owner, mitigation, status) and a blocker matrix (blocker, gate, required human decision or technical dependency, owner, evidence needed). No vague statements such as "looks good" or "ready". Hash the report and every touched file, and verify the sealed documents are unchanged.

## 12. OUTCOME LOGIC

Select exactly one headline outcome and list every applicable condition. When more than one applies, the headline is the most restrictive in the order C, D, B, A. Also provide a per-stage readiness table (READY, BLOCKED_BY_GOVERNANCE, BLOCKED_BY_TECHNICAL_DEPENDENCY).
- OUTCOME A – READY FOR A SEPARATE IMPLEMENTATION AUTHORIZATION: Gates A and B for the first stage are VERIFIED, Stage G is IMPLEMENTED_AND_VERIFIED for the stages that depend on it, the gating decisions for the first stage are resolved, the migration permission is verified where needed, and either Gate C is VERIFIED or every employee-attributable feature is excluded from the approved scope. This does not itself authorize implementation.
- OUTCOME B – CONDITIONALLY READY: only post-entry items remain (classed BEFORE_MERGE, BEFORE_DEPLOYMENT or BEFORE_ACTIVATION that do not gate the first stage). A failure of Gate A, B, D, or of Gate C for attributable features cannot be a "non-critical" condition. No implementation is permitted.
- OUTCOME C – BLOCKED BY GOVERNANCE: required approvals or permissions are missing.
- OUTCOME D – BLOCKED BY TECHNICAL DEPENDENCY: Stage G or another mandatory dependency is incomplete or unverified, or the INC4 gate that governs it is unmet.
Stop at the authorization gate. Do not begin any stage.

## 13. NON-NEGOTIABLES

1. Never invent, infer, complete or self-approve any approval, signatory, date, governance reference, test result, implementation evidence or RTM-002 execution result. Never reconstruct a missing directive, approval or scope.
2. Never unlock a capability, open the authoritative database, modify a repository file outside the write set, or switch branches. Run tests only under the scratch protocol.
3. Raw employee content never reaches Skanda, and tenant and identity come only from trusted authentication and association.
4. Reuse over duplication. Do not create another RTM-001 report or duplicate architecture documents, and do not overwrite an existing report.
5. A detection is never labelled a violation, incident or breach, and a non-reporting device is never shown as protected.
6. Report only what artifacts and evidence support, with the self-review limitation stated.

## INVOCATION

Branch confirmation: [branch name]
Human input for this run (one of): [none, run the new-evidence test | the completed INC4-005 canonical template with the RTM supplement supplied in this message | a filled repository file cited by path, SHA-256 and the name of the person who entered it]
Original RTM-002 directive text or persisted copy location (if available): [path | not available]
Authority to run existing tests in a scratch copy under Section 2 (yes | no, then tests are NOT_EXECUTED): [ ]
Change request disposition for CR-RTM-001 (APPROVE | APPROVE_WITH_CONDITIONS | DEFER | REJECT | RETURN_FOR_REVIEW, with approver, date, approval reference; blank stays PROPOSED): [ ]
Employee monitoring approval records by category, each with owner, date and reference: [ ]
Named human validator for assurance review: [optional]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
