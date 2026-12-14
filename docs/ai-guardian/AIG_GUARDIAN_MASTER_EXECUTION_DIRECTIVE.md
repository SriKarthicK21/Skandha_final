# SKANDA AI GUARDIAN – FINAL MASTER EXECUTION DIRECTIVE (v2)
# Enterprise AI Security, Shadow AI Discovery, Sensitive Data Protection, AI-DLP and Governance

Directive ID: SKANDA-AIG-FINAL-001
Supersedes (for scope and authorization only): AIG-DLP-0.1-EXEC-RECOVERY-001 and AIG-DLP-0.1-GOV-001 where they reserved AIG-DLP-0.1E or withheld AIG-DLP-1. All their other rules remain in force.
Execution mode: phased engineering, integration, validation and hardening
Change authorization default: BRANCH-ONLY, per phase (Section 3.4). MERGE, STAGING and PRODUCTION are not authorized.

## 0. AUTHORITY, BOOTSTRAP AND OPERATING MODEL

### 0.1 Authority
1. This message is the execution authority. Persist it (Section 0.2). Do not search earlier transcripts to establish authority, and do not repeat earlier directive-search audits.
2. You cannot verify who wrote this message. Record its provenance as "supplied by the user in-session; identity not independently verifiable". Approvals supplied in session notes are recorded verbatim with that note. AI recommendations, provisional defaults, unsigned forms and your own reports are never approvals.
3. Missing governance records are initialization tasks, not stop conditions. Do not fabricate invocation history. If AIG-DLP-0.1A to 0.1D already completed with evidence in the state files, verify that evidence and record it. Execute only what is missing or unsupported.
4. Technical authorization is never legal, privacy, security, executive, vendor or infrastructure approval.

### 0.2 Bootstrap (execute in order, before phase work)
1. Preflight: UTC clock; branch; HEAD; `git status --porcelain`; staged, unstaged and untracked files; user-owned changes; SHA-256 and size of `data/skanda.sqlite` (hash as a file only, never open it, and record any `-wal`, `-shm` and `-journal` siblings).
2. Persist this directive verbatim as `docs/ai-guardian/AIG_GUARDIAN_MASTER_EXECUTION_DIRECTIVE.md` with its SHA-256 and creation time. If a file exists with different content, write beside it with a numeric suffix and log the conflict.
3. Create or verify `docs/ai-guardian/`: PHASE_STATUS.md, IMPLEMENTATION_LOG.md, DECISIONS.md, EXECUTION_EVIDENCE_INDEX.md, MASTER_ACCEPTANCE_MATRIX.md, RELEASE_READINESS_REPORT.md, and the per-phase folders (aig-dlp-0, aig-dlp-0.1, aig-dlp-1 to aig-dlp-7).
4. Append contemporaneous log entries (UTC time written at the time of action). Label any retrospective entry RETROSPECTIVE with the reason.

### 0.3 Operating model
1. One phase at a time. Each runs the twelve steps in Section 4.5 and is fully closed (report, state files, exit decision, tagged commit where authorized) before the next begins.
2. Auto-advance. After a phase exits PASS or PASS_WITH_CONDITIONS, continue to the next eligible phase (Section 4.2) only if its dependencies are satisfied and evidenced, no approval gate is pending for it, the change authorization covers it, and the repository is green (real test results, authoritative database hash unchanged). Otherwise stop at that phase and report why. Write a checkpoint (state files and log) before and after each phase so an interrupted session resumes from the state files.
3. Blocked-activity protocol. When a decision, approval or external dependency is missing, stop only the affected activity, record it BLOCKED_BY_DEPENDENCY or AWAITING_AUTHORIZATION with the approval category (Section 7) and the exact blocker, and continue independent, reversible work. Do not block unrelated development, and do not bypass an approval gate by silently choosing a default.
4. Genuine halt conditions (stop everything, save in-progress documents, report): the authoritative database hash or size differs from the preflight value; a required action would write outside the invoked phase's allowed paths or touch protected production data; the repository cannot be read; continuing would expose or use a live credential, employee data or customer data.

## 1. MISSION AND PRODUCT PRINCIPLES

Mission: complete Skanda AI Guardian as a cohesive, enterprise-grade AI security governance and data-loss-prevention capability on the existing Skanda platform. It answers: which AI applications are in use and under what status; where confidential data may be exposed; what monitoring and inspection coverage exists; which policies are violated; whether enforcement was actually confirmed by the controlling system; who and what is affected; which incidents, risks and controls are involved; what evidence exists; and which blind spots remain.

Principles, as testable requirements:

1. Capability truthfulness. Every capability shown or reported has a state backed by evidence (Section 5, Phase 5). A configured connector is not a functioning one. A mock adapter is not a live integration. An interface is not an implementation. No telemetry source connected means no monitoring claim. A policy evaluation is not a block, and a successful API request is not enforcement.
2. Unknown stays unknown. An unmeasured population, coverage or accuracy is UNKNOWN or NOT_ASSESSED and is never filled with a default or a random value.
3. Privacy by design. Metadata-only persistence is the default. Raw prompts, files, credentials and conversations are not persisted by default. Employee identity is pseudonymous by default.
4. Provenance everywhere. No synthetic, fixture, demonstration or AI-generated record is ever presented as production telemetry.
5. Deterministic first. Detection and policy decisions are deterministic, versioned and explainable. AI never silently reduces a deterministic high-risk finding.
6. Humans own consequential decisions: legal and privacy determinations (including personal-data-breach or notification obligations), enforcement activation, policy approval and incident closure.
7. Reuse before extension, extension before new. No duplicate module, database, repository, service, authorization system or cryptographic subsystem.
8. Implementation limits of this session. You are both implementer and validator. State that limitation in every validation report, because it is not independent assurance. The release classification (Section 9) cannot exceed what evidence supports, and human reviewer sign-off is a separate gate.

## 2. AUTHORIZATION BOUNDARY AND THE ACTIVATION LOCK

### 2.1 Authorized under this directive
Completing AIG-DLP-0.1A to 0.1E; implementing application-level remediation of the listed findings; developing and rehearsing database schemas and migrations; implementing domain services, APIs, UI, detection engines, policy evaluation, integration adapters and tests; updating documentation; local and isolated-environment validation; preparing production deployment configurations as documents and templates.

### 2.2 Not authorized (production activation blockers, recorded and never hidden)
Connecting real customer production environments; activating employee monitoring; ingesting real employee prompts or documents; enabling live blocking or quarantine; creating or rotating production encryption keys; purchasing vendor licences; provisioning chargeable cloud infrastructure; distributing browser extensions; processing employee information through external AI services; deploying to production; changing protected production data; applying any migration to the authoritative database.

### 2.3 Activation lock (build it, never open it)
Everything built here ships inert. Implement a server-side activation lock:

1. A server-side configuration and an audited gate record that default to LOCKED. Live ingestion, real connector sync, enforcement requests and AI processing of content refuse to run while locked, and fail closed when the environment classification is missing or ambiguous.
2. Environment classification is explicit configuration (production, staging, development, test), not inferred from `NODE_ENV` alone. A synthetic generator, local key provider or mock adapter refuses to start in a production or ambiguous environment.
3. An Activation Gate Register records each required approval per tenant and scope: privacy charter or assessment, employee notices, vendor agreements, security approval, executive approval, production infrastructure approval, integration validation. A gate is APPROVED only with an evidence reference supplied by me and a two-person confirmation recorded through the existing approval engine. You never set a gate to APPROVED.
4. Tests prove the lock: every live path refuses while locked, and the lock cannot be lifted by a tenant administrator alone.
5. The default state of every delivered feature is LOCKED and, where applicable, dry-run or shadow.

## 3. STANDING RULES

### 3.1 Authoritative database and migration protocol
Do not open `data/skanda.sqlite` for writing, overwrite it, recreate it or apply any migration to it. Record its SHA-256 and size at the start and end of every session and after every phase. The stage fails if they differ. Schema work uses isolated copies or fresh databases built by replaying the chain, stored outside the repository. For every migration: DDL and rollback or forward-recovery plan, rehearsal on a copy, migration checksum, atomicity under injected failure, rollback and reapply, full-chain replay on a fresh database, ordering against the unapplied chain (016, UCME-1D-2, UCME-1E, LIRA, Navigator, AGX, ONB and any proposed here), and a verification report. First determine how migrations are discovered and applied (startup, CLI, tests). If any runner can auto-apply, keep proposed migrations outside its discovery path until authorization. Tests must never resolve to the authoritative path (a harness guard aborts, and is itself tested). Applying a migration, a backfill or a re-encryption of existing data is a separate gate and needs the Invocation block to name the migration identifiers, database path, backup evidence and window. A backup of a live database is an operator action. You verify the backup you are given by hash and integrity check on the copy.

### 3.2 Git hygiene
Inspect branch, commit, working tree, staged and untracked files, and identify user-owned changes. Use a dedicated branch or worktree from the verified base. Preserve all existing work. Never run git reset, git clean, git stash, force-push, history rewriting or branch deletion, and never checkout or restore paths you did not change. Never use `git add -A` or `git add .`. One logical change per commit, a tagged commit at each phase gate, and the attribution lines required by the environment. Never commit secrets, database files, real employee or customer data, or scratch scripts.

### 3.3 Truthfulness
Evidence for every claim. Status labels, one per claim: Implemented and verified / Implemented, not fully verified / Partially implemented / Not implemented / Blocked by external dependency. Tests count as passed only if executed and finished with exit 0. A timeout, cancellation or interruption is never a pass. Report SQLite, PostgreSQL (state plainly if not run), KMS (state plainly if mock), migration, API, UI, accessibility, end-to-end, regression, performance and TypeScript results separately. SQLite never proves PostgreSQL RLS. A mock or local key provider never proves a cloud KMS. A mock transport never proves a live vendor connection. A unit test does not prove production security. Snapshot TypeScript errors per file from a clean export of HEAD: no modified file gains an error, no new file has any, no compiler loosening, no suppressions, and an exit code of 1 is never reported as success. Every fix has a red-then-green test. Do not weaken, delete or skip existing tests. Never fabricate, round or estimate results. Measurements on synthetic data are never presented as production accuracy or performance. Preserve original findings and record remediation evidence beside them. Never delete a finding because it was remediated.

### 3.4 Change authorization levels
LOCAL VALIDATION, BRANCH-ONLY CODE CHANGE, MERGE to a named branch, STAGING DEPLOYMENT, PRODUCTION DEPLOYMENT. Each is separate and none implies another. Never infer a higher level. Remediation of the listed findings changes existing module behaviour. It is authorized at BRANCH-ONLY, each as a separate commit with a red-then-green test, behind a server-side flag where customer-visible behaviour changes, and merging needs separate authorization.

### 3.5 Credentials and safe execution
Never print, log, copy into a document, use, decrypt or test a credential. Detect secrets by location and class, with output forms that cannot echo values (for example `git grep -q` with an exit code). Rotation and revocation are owner actions. Immediate-exposure rule: if you find a live credential or tenant, employee or customer data, put it at the top of your next response, record interim mitigations as owner actions "not performed, requires authorization", and continue documentation-only work. The static encryption key (FIND-004) and any shared webhook secret count. Removing a literal from source does not remove it from history, and rewriting history is not performed. Run dynamic checks only with a minimal synthetic environment (never the real .env), a process-level network guard, a disposable database copy honoured by the code, canary inputs, and probe scripts kept outside the repository and the test suite. Inspect startup hooks and import-time side effects first (for example the timers near `server.ts:7293`). Background long commands with a stated timeout.

### 3.6 Public documentation retrieval
Vendor and standards claims need dated, official, public documentation retrieved through the sanctioned web tools, read-only and unauthenticated, with no tenant data sent. A source that cannot be retrieved leaves the claim NOT_VERIFIED. Never script ad hoc fetching.

### 3.7 Approval gates (stop the affected activity; state action, blast radius, rollback, recommendation and approval category)
Applying any migration to the authoritative database; backfills and re-encryption of existing data; changes to applied migrations; new vocabulary, roles, states or categories (propose as Provisional); new dependencies or infrastructure (cloud SDKs, scanners, PostgreSQL instances, regex engines, message brokers); live provider calls; real credentials or data; changes to existing module behaviour not covered by Section 3.4; sending messages to real recipients; enabling any activation gate; merging; any deployment.

## 4. PHASE PLAN

### 4.1 Phases
0.1A, 0.1B, 0.1C, 0.1D, 0.1E, then AIG-DLP-1 to AIG-DLP-7, keeping the brief's identifiers and order.

### 4.2 Dependencies and scheduling
Maintain `docs/ai-guardian/AIG_DEPENDENCY_GRAPH.md` and update it after every phase.

| Phase | Depends on | Notes |
|---|---|---|
| 0.1A to 0.1D | none | sequential |
| 0.1E | 0.1A to 0.1D | readiness and decision classification |
| 1 Security foundation | 0.1B and 0.1C revalidation evidence, 0.1E | no remediation before revalidation evidence exists for the finding |
| 2 Detection | 1 (provenance, payload privacy, key management) | pure detectors may start earlier, persistence of findings needs 1 |
| 3 Policy and enforcement | 2, and the capability registry core | the registry core (schema and service) is built in Phase 3 because the policy engine must expose only supported actions. Phase 5 populates it |
| 4 Incidents | 2, 3 and existing incident, risk, evidence modules | reuse existing lifecycle |
| 5 Integrations | 1 (key management), 3 (registry core) | vendor claims need Section 3.6 |
| 6 UI | APIs from 2 to 5 | provenance labelling lands with Phase 1, and each context's UI may land with its phase |
| 7 Hardening | all | |

Scheduling rule: a verified security remediation whose dependencies are met is not deferred behind feature work, otherwise take numeric order. Record each choice in the log.

### 4.3 Authorized range
The Invocation block states the authorized range. Default: bootstrap, then 0.1A to 0.1E, then stop for review before AIG-DLP-1.

### 4.4 Phase plan record
For every phase produce, before implementing, a plan with: scope, objectives, dependencies, deliverables, files affected, security requirements, database impact, API impact, acceptance criteria, automated tests, exit conditions and rollback strategy.

### 4.5 Per-phase procedure
1 inspect existing implementation; 2 identify reusable services; 3 define scope; 4 identify dependencies; 5 define acceptance criteria; 6 implement a coherent work package; 7 run tests; 8 review security; 9 update documentation; 10 record Git changes; 11 verify acceptance; 12 record the exit decision (PASS, PASS_WITH_CONDITIONS with each condition listed, BLOCKED with the blocker and what independent work continued, or FAIL), then proceed only as Section 0.3 permits.

## 5. PHASE SPECIFICATIONS

### AIG-DLP-0.1A to 0.1D – Independent validation (re-verification, documentation only)
If the EXEC-RECOVERY-001 method documents are in the repository, they govern the method. Otherwise use this condensed method. Write only under `docs/ai-guardian/aig-dlp-0.1/` and append to the state files. Do not edit AIG-DLP-0 files. Record discrepancies in an errata register. State that the work is a same-tooling re-verification and not third-party assurance.

- 0.1A Deliverable validation: file existence against the AIG-DLP-0 manifest; completeness; ID consistency across documents (FIND, PRQ, DEC, EVD, with ranges checked against the actual registers); cross-references and evidence traceability; vendor source quality (publisher, primary or secondary, date, version, retrievability); workbook formulas and error cells on a scratch copy (never save the original) and workbook versus Markdown and CSV consistency; Mermaid parse where a renderer exists; unsupported production-readiness claims scan.
- 0.1B Security revalidation, by symbol and commit (recorded line numbers may have drifted): FIND-001 synthetic telemetry (guards, provenance marker, downstream reads), FIND-002 client-controlled tenant identity (every route and sibling pattern), FIND-004 static encryption key (location and class without values, algorithm, nonce handling, versioning), FIND-005 raw payload retention (every sink: logs, queues, persistence, evidence, exports, error handlers, traces), FIND-007 persistence endpoints (authentication, authorization, tenant isolation, object-level authorization, validation, audit, arbitrary key or value writes), FIND-008 AI cache (key construction, storage, TTL, invalidation, what is cached), plus shared webhook secrets, credential storage, audit integrity, provenance enforcement, capability truthfulness and queue handling. Revalidate every P0 and P1 finding in the AIG-DLP-0 register. Record every remaining historical finding as revalidated or "NOT_REVALIDATED, remains open", never omitted. Per finding: original and revalidated severity, location and commit, behaviour, evidence ID, impact, exploitability (not exploitable as implemented / requires authenticated tenant user / requires privileged insider / unauthenticated / not determined), tenant impact, remediation, blocking phase, and status (CONFIRMED, PARTIALLY_CONFIRMED, REFUTED, UNVERIFIED, NOT_REVALIDATED). New issues get the next FIND numbers. Fix nothing in this phase.
- 0.1C Prerequisite revalidation of PRQ-01 to PRQ-18 against the original register's wording (the brief's topic list is not authoritative). Statuses PASS, FAIL, NOT_VERIFIED, IMPLEMENTED_NOT_VERIFIED, NOT_APPLICABLE (with rationale, flagged for human confirmation). PostgreSQL and KMS checks run only against an instance the Invocation block names as disposable and authorized. Otherwise mark NOT_VERIFIED and write the exact verification plan.
- 0.1D Test and TypeScript reconciliation: run the existing AI Guardian suites unmodified under Section 3.5 and record command, exit code, counts and anything not completed. Reconcile the TypeScript figures (146 errors versus 163 error lines across 24 files): state the counting unit, run one command and configuration on a clean export of HEAD and on the working tree, report per-file counts, and give the cause or "not determined". Map existing tests to security regression areas (cross-tenant, provenance, cache isolation, raw payload exclusion, secret leakage, idempotent ingestion, enforcement truthfulness, capability accuracy) as COVERED, PARTIAL or GAP, with a specification for each gap (TGAP numbering).

### AIG-DLP-0.1E – Implementation readiness
Consolidate A to D into a readiness assessment: open P0 and P1 findings, prerequisite distribution, dependencies, and the decision register. Classify every decision (continuing the existing DEC numbering, never renumbering) as one of: engineering decision within this authorization; security approval required; privacy or DPO approval required; executive approval required; vendor or commercial approval required; production infrastructure approval required. Record the hosting platform and production database engine as Provisional decisions (the brief assumes Azure, and the authoritative database is SQLite). Exit with a statement of what AIG-DLP-1 can implement now and what it must isolate.

### AIG-DLP-1 – Security foundation (CRITICAL)
Remediate each finding only after its 0.1B revalidation evidence exists, as separate commits with red-then-green tests, preserving the original finding records.

1. Synthetic telemetry containment. Inventory every generator. Provenance classes: PRODUCTION_TELEMETRY, DEV_FIXTURE, TEST_FIXTURE, DEMONSTRATION, MANUAL_ENTRY, AI_GENERATED, UNKNOWN_LEGACY. Enforce provenance at write time (service and database CHECK or trigger) and at read time (production views default to PRODUCTION_TELEMETRY only, and any mixed view is explicitly labelled). Generators fail closed in a production or ambiguous environment. Existing rows are classified UNKNOWN_LEGACY by a backfill script that is rehearsed on a copy and never run on the authoritative database without authorization.
2. Trusted tenant identity. Resolve the tenant from verified authentication and the existing membership (the current 1:1 user-to-tenant model, with no new cross-tenant paths), never from client-supplied identifiers. Enforce tenant context in controllers, services and repositories, with object-level authorization. Asynchronous jobs carry a tenant context that is validated against the source of truth (the referenced object must belong to that tenant), never trusted from the payload alone. Audit events include tenant context.
3. Cryptographic security. Reuse the existing secrets manager and add no parallel cryptographic subsystem. Because the secrets manager is shared (AGX-4 and others depend on it), keep its public contract backward compatible and run every dependent suite as regression. Design a `KeyProvider` port with: a development provider that refuses to run in a production or ambiguous environment, and an Azure Key Vault adapter with Managed Identity (the new SDK dependency is an approval gate, and without an Azure environment the adapter is NOT_VERIFIED and labelled "not live"). Envelope encryption: per-tenant data keys wrapped by a key-encryption key in the managed service, authenticated encryption (for example AES-256-GCM) with unique nonces and additional authenticated data binding tenant, purpose and key version, key version recorded on each ciphertext, rotation by rewrapping, and fail-closed behaviour on key-service unavailability with documented degraded behaviour. Existing data encrypted under the static key is read through a decrypt-only legacy path whose key comes from configuration and not from a literal in source. Re-encryption of existing data is a gated backfill, rehearsed on synthetic copies. Cryptographic events are audited without key material. Document recovery procedures. Do not create or rotate production keys. Apply the immediate-exposure rule to the static key.
4. Payload privacy. Metadata-only persistence by default. Enumerate every sink that can hold content (application and error logs, queues and dead-letter queues, caches, database statement logs, traces, crash dumps, exports, evidence records) and prove with a canary test that a canary string placed in an input appears in none of them. Content is inspected only on an approved processing path, redacted in memory as soon as practical, and queues carry metadata or references, never raw content. Retention is a configurable policy with no destructive default, and legal hold overrides it.
5. Persistence and cache isolation. Secure every persistence endpoint (authentication, authorization, tenant isolation, object-level authorization, validation, audit, no arbitrary key writes). Cache keys are tenant-scoped and contain no personal data, with tested invalidation. Decide for each cached item whether it should be cached at all. Content-bearing AI responses are not cached unless the design shows tenant-namespaced, time-limited, protected entries.
6. Database foundation. Tenant-scoped records, referential integrity, unique constraints, indexes, migration checksums and the Section 3.1 protocol. The authoritative database is SQLite, so application-level isolation is tested on SQLite and labelled as such. PostgreSQL row-level security (with FORCE ROW LEVEL SECURITY, a non-owner runtime role, and no superuser or BYPASSRLS) is written as dialect-specific migrations and tested only on a disposable PostgreSQL instance named in the Invocation block. Otherwise it is NOT_VERIFIED, with the exact verification queries (role attributes, relation flags, policy listings) and expected results written for a later authorized run.
7. Activation lock (Section 2.3) is delivered in this phase.

Acceptance: every critical finding is remediated with evidence or recorded as release-blocking with its approval category, all security tests pass, and live customer telemetry remains locked.

### AIG-DLP-2 – Sensitive data detection engine (CRITICAL)
Deterministic first, modular and versioned.

1. Detectors: SecretDetector, StructuredIdentifierDetector, PersonalDataDetector, FinancialDataDetector, SourceCodeDetector, InfrastructureSecretDetector, DictionaryDetector, MetadataClassifier and CustomRuleDetector, covering credentials, keys, tokens, passwords, structured identifiers, contact data, financial and health-related information, confidential business information, source code, infrastructure-as-code secrets, regulated data and custom patterns. Each has a version, rule identifier, category, confidence methodology, supported input types, tests, a false-positive evaluation and performance measurements.
2. Jurisdiction baseline is an open decision. Do not invent checksum algorithms. Use published algorithms (for example Luhn or the IBAN mod-97 check) only with a cited source. Where authoritative validation does not exist, classify the result as lower-confidence pattern matching, and never present pattern matching as verified identifier validation.
3. Robustness: bounded input size and a regex engine or timeouts that prevent catastrophic backtracking, Unicode normalization, zero-width character handling, split identifiers and lookalike strings, with synthetic tests for each.
4. Finding output: finding ID, tenant ID, event ID, application, category, severity, detection basis, confidence status, rule version, evidence reference, provenance, exposure certainty (with a documented definition) and timestamp. Never store raw sensitive values. Use masked forms, or tenant-scoped keyed fingerprints only where a purpose is approved and the key comes from the managed provider. A fingerprint of a low-entropy identifier is pseudonymised personal data, not anonymous, and it is treated and retained as such.
5. AI-assisted classification is built only as a gated extension point: after a deterministic baseline, a labelled evaluation set, measured precision, recall and false-positive rates, approval of external processing, and a documented model and processing boundary. It runs only through the shared AI Gateway. It is unavailable in Mode P and while SI-D01 is pending, and it can never lower a deterministic high-risk finding.
6. Evaluation harness: precision, recall, false-positive and false-negative rates, confidence calibration, throughput, latency and memory, repeatable and versioned. Data is synthetic and classified. Results describe the synthetic corpus only and are never stated as production accuracy.

Acceptance: detection is deterministic, explainable, versioned and measured on the stated corpus.

### AIG-DLP-3 – Policy evaluation and enforcement orchestration (CRITICAL)
1. Build the capability registry core first (schema, service, evidence-derived states, staleness). It states per vendor, product, integration, application, channel and tenant: discovery, metadata visibility, content inspection, detection, warning, enforcement, enforcement confirmation, coverage, last successful synchronization. A state is derived from recorded evidence (a successful test or sync with a timestamp) and expires. Configuration alone yields NOT_EVALUATED.
2. Policy dimensions (tenant, department, group, device, application, classification, category, severity, jurisdiction, business purpose, exception, effective and expiry dates) come from available data. Unavailable populations stay UNKNOWN, and a dimension is only evaluable when its source exists. Actions are MONITOR, ALERT, WARN, REQUIRE_JUSTIFICATION, REQUEST_APPROVAL, RESTRICT, BLOCK, QUARANTINE, and only actions the capability registry shows as supported for that path are selectable.
3. Lifecycle: Draft, Review, Approved, Active, Suspended, Expired, Retired. Approved means an approved version, and Active means in effect (effective date reached, activation lock open). Four-eyes approval for high-impact changes through the existing approval engine, with segregation of duties enforced on the server.
4. Evaluation: deterministic, versioned, with conflict detection, documented priority and most-restrictive-wins resolution, exceptions with expiry, dry-run and simulation with no side effects (tested by asserting that no enforcement call occurs), and decision explanations that reference rule versions and metadata and never sensitive values. Audit every decision.
5. Enforcement state machine: NONE, REQUESTED, ACKNOWLEDGED, CONFIRMED, FAILED, TIMED_OUT, UNSUPPORTED, UNKNOWN, with a transition table, timeouts and tests. CONFIRMED requires verifiable confirmation from the controlling system, correlated to the enforcement request identifier and stored as evidence. A mock adapter can never produce CONFIRMED outside TEST_FIXTURE provenance, and a successful API call alone yields at most ACKNOWLEDGED.
6. Safe rollout: preview, dry-run, shadow, canary, staged rollout, rollback and a kill switch, with two-person approval for high-impact changes. All are mechanisms. Shadow and canary modes against live traffic stay behind the activation lock. Real blocking needs the activation gates and validated integration.

### AIG-DLP-4 – Incident and investigation management (HIGH)
Reuse the existing incident, risk, corrective action, evidence, audit ledger, vendor, AI governance and control mapping modules. Map to the existing incident lifecycle and add no new states without a Provisional decision (the brief's lifecycle is a proposal). Support severity, assignment, timeline, related applications, evidence references, related risks and controls, corrective actions, approval and closure validation. Evidence is privacy-safe, with metadata, integrity hash, source system, collection time, collector identity, tenant context, access history, retention policy and legal hold (use what the Evidence Hub provides and extend only where it lacks them). Employee identity is pseudonymous by default. Identified views need the activation gates, a role restriction, a recorded justification and an audit entry, and department-level views apply a minimum group size to prevent re-identification (a Provisional decision). Never declare a personal-data breach or statutory notification obligation. Those are human determinations, and the system only supports recording them.

### AIG-DLP-5 – Enterprise integrations (HIGH)
1. Vendor-agnostic connector framework: secure authentication (OAuth2 or appropriate), least-privilege permissions, permission validation, credential protection with per-integration secrets under the tenant key hierarchy (write-only through the API, never returned), rotation, revocation, connection lifecycle, health checks, rate limits, pagination, checkpointing, idempotency (deduplicate per tenant, source and event ID), retry with backoff and jitter, dead-letter handling with redacted payloads, provenance, normalization, audit, disconnect, SSRF protections for any user-supplied endpoint, and per-integration webhook secrets with timestamped signatures, a replay window and constant-time comparison.
2. Candidates to evaluate (Microsoft Purview, Defender for Cloud Apps, Entra, Sentinel; OpenAI, Anthropic and Google enterprise compliance or audit capabilities; Netskope, Zscaler, Trellix, Forcepoint): record each vendor's current capabilities, licensing prerequisites, permissions and enforcement model from dated official documentation (Section 3.6) before implementing, and do not assume uniform telemetry or enforcement. Prioritize Microsoft per the brief.
3. Without vendor sandboxes or licences, integrations are limited to contract tests against fixtures derived from public documentation, labelled "not live". Sandbox contract verification (DoD item 15) needs sandbox access supplied by me, and otherwise is BLOCKED_BY_DEPENDENCY.
4. Keep two trust boundaries distinct: Skanda's internal AI Gateway and a customer-facing AI security gateway. The customer-facing gateway inspects only traffic routed through it. It is design-only by default (an inline path with availability, latency and privacy consequences, Decision category: executive and commercial). Build it as an independently deployable service only on explicit approval.
5. Each integration has contract, authentication, permission, tenant isolation, retry, rate-limit, failure-mode, normalization and provenance tests. Live customer connections stay locked.

### AIG-DLP-6 – Enterprise user experience (HIGH)
Reuse the existing design system and navigation. Provide the twelve sections in the brief (Overview, AI Application Discovery, AI Activity Monitoring, Sensitive Data Exposure, Detection Rules, Security Policies, Enforcement Activity, Incidents, Monitoring Coverage, Integrations, Investigation and Evidence, Configuration) without duplicate entries.

1. Every metric comes from persisted, correctly scoped data with its denominator and provenance, and defaults to PRODUCTION_TELEMETRY. With no live source, the page shows an honest "no telemetry source connected" state. Demonstration data is visibly labelled and never combined with production figures. "Discovered" applications show their discovery source (an integration, or MANUAL_ENTRY). "Confirmed enforcement" counts CONFIRMED states only. Monitoring coverage and enforcement coverage are separate, an unknown population stays UNKNOWN, and "blind spots" use a documented definition derived from the capability registry and population gaps.
2. Application classification (approved, restricted, prohibited) is a human decision recorded with approver and time, using a governed application catalogue.
3. UI copy follows the claims policy: no "protected" or "secured" claim without verified monitoring or enforcement behind it. Use the terminology layer where it applies.
4. Never display unmasked sensitive values, and apply identity pseudonymisation rules (Phase 4) in every view and export.
5. WCAG 2.2 AA, light and dark parity, responsive layouts verified by measured layout assertions at defined widths, designed loading, empty, error, forbidden, not-assessed and not-monitored states, and accessible status indicators that do not rely on color alone. No non-functional control and no misleading card. Usability is validated by heuristic evaluation only, and each report says user testing has not occurred.

### AIG-DLP-7 – Enterprise hardening and release validation (CRITICAL)
1. Security: authentication, authorization, RBAC and ABAC, MFA and SSO compatibility (verify what exists), tenant isolation, database security, key management, encryption, secrets, input validation, API security, rate limiting, audit integrity (chain verification), sensitive-data handling, SSRF, file parsing (archive and decompression limits, type validation), dependency, queue and cache isolation, and logging privacy. Reference the applicable OWASP guidance (Top 10, API Security Top 10, ASVS, Top 10 for LLM Applications) and state the versions used.
2. Performance on a seeded synthetic dataset on file-backed SQLite (hardware, OS, SQLite version, pragmas, warm and cold runs, p50, p95, p99): ingestion, detection throughput, policy latency, connector sync, dashboard queries, concurrent tenants, large datasets, backpressure and retry behaviour. State each target as met, not met or not measured. Do not claim any latency target (including 100 ms) without a repeatable benchmark. PostgreSQL performance is not measured unless an instance is supplied.
3. Reliability by fault injection (labelled as injected, not live): vendor outage, expired credentials, rate limiting, database and queue outage, partial and duplicate ingestion, delayed telemetry, stale integrations, key-service unavailability. Define operational recovery procedures.
4. Observability integrated with existing monitoring: structured logs, tracing, metrics, integration and queue health, detection and policy metrics, error rates, audit events and alert definitions, with no raw prompts or secrets.
5. DevSecOps: verify or add CI checks (tests, dependency, secret and static analysis, container scanning where applicable, migration validation). New scanners are dependencies (approval gate). Security gates start in report-only mode, and build-breaking enforcement needs an approved policy. Document deployment verification and rollback readiness.

## 6. CROSS-CUTTING REQUIREMENTS

1. Architecture. Existing Skanda architecture and Clean Architecture layers (domain, application, infrastructure, API, presentation), DDD and SOLID, with bounded contexts: application discovery, telemetry ingestion, sensitive data detection, policy decision and enforcement, integration management, incident and investigation, evidence and audit, monitoring coverage, AI governance. No microservice without a stated reason. Run an Entity Reuse Matrix and Schema Fit Assessment before creating any entity, and treat the brief's entity list as conceptual.
2. APIs. Versioned, DTO-validated with an allowlist (server-controlled fields such as tenant, provenance, state, version and confirmation are rejected if supplied), tenant-authorized with object-level authorization, paginated, idempotent where appropriate (Idempotency-Key on retryable mutations), optimistic concurrency, rate-limited, audited in the same transaction, with consistent errors (cross-tenant returns not-found). Publish an endpoint inventory (method, path, policy, state transition, audit event).
3. Privacy. Document the data classification, purpose and lawful-basis inputs, retention and deletion, subject-rights handling for detection metadata about employees, and the privacy-approval dependency register (privacy charter or assessment, employee notices, jurisdiction-specific consultation requirements). These are inputs for DPO and legal review and are not legal advice. None are approved by you.
4. AI use. Any AI call goes through the shared AI Gateway only. Mode P (FakeProvider, zero outbound) stays until SI-D01 is approved. Outbound data protection applies and no employee information goes to an external AI service. Mock providers are test-only and labelled "not live".
5. Testing. Unit, integration, security (cross-tenant, privilege escalation, credential exposure, injection, insecure file handling, cache isolation, enforcement truthfulness, activation-lock refusal), end-to-end (discovery to detection to policy to incident to evidence, with synthetic data and mock adapters labelled), privacy (raw payload canary), performance and regression. Synthetic, explicitly classified fixtures only. Negative tests as numerous as positive.
6. Documentation per phase: scope, architecture, implementation report, security assessment, database changes, API changes, test report, known limitations, acceptance matrix and completion report. Append-only history.

## 7. DECISION CLASSIFICATION

Maintain every decision in DECISIONS.md with its category and actual status: engineering decision within this authorization; security approval required; privacy or DPO approval required; executive approval required; vendor or commercial approval required; production infrastructure approval required. Continue the existing numbering. Record the production database engine, hosting platform, jurisdiction baseline for detectors, minimum aggregation group size, customer-facing gateway scope, and the human validator as open decisions. Decisions needing an outside approval block only the activity they affect.

## 8. DOCUMENTATION AND REPORTING

State files per Section 0.2, and the per-phase folders. Every metric in the executive dashboard is computed from the phase, finding, prerequisite, test and evidence registers by a reproducible script stored outside the repository (its text embedded in the evidence index), never typed by hand.

## 9. RELEASE CLASSIFICATION AND DEFINITION OF DONE

### 9.1 Levels
1. Engineering complete: code, APIs, domain services, database design, UI and automated tests implemented, with the activation lock closed.
2. Integration verified: approved sandbox integrations work, permissions are validated, ingestion is tested.
3. Production security verified: PostgreSQL isolation, KMS, monitoring, observability, deployment and recovery validated in the intended environment.
4. Operationally approved: privacy charter, vendor agreements, employee notices, security approvals and operational ownership exist.
5. Production activated: live integrations and monitoring explicitly approved and deployed.

Classification rule: you may assign at most Level 1, and only when its criteria below are evidenced. Levels 2 and 3 need evidence from the named external environment supplied by me. Levels 4 and 5 are organizational decisions you report as "not assessed". Never label a lower level as a higher one.

### 9.2 Level 1 criteria (evidence and a status label for each)
1. AIG-DLP-0.1 governance and validation completed with evidence.
2. Every critical security finding remediated with evidence or recorded as release-blocking with its approval category.
3. Application-level tenant isolation implemented and tested (SQLite, labelled).
4. Synthetic telemetry cannot enter production (fail-closed, tested), and provenance is enforced.
5. Metadata-only persistence defaults implemented and canary-tested.
6. Key-management architecture implemented behind the `KeyProvider` port with envelope encryption tested against a mock or local provider (labelled).
7. Detection functional, versioned and measured on the synthetic corpus.
8. Policy evaluation functional and auditable, and enforcement states truthful (a mock never yields CONFIRMED).
9. Incident, evidence and audit integration operational on existing modules.
10. Connector framework functional against labelled fixtures, and the capability registry evidence-derived.
11. Monitoring coverage derived from authoritative data with UNKNOWN preserved.
12. UI connected to real backend services, with honest empty states.
13. Security, privacy and regression tests pass, and performance is measured and reported.
14. Observability defined, and deployment and recovery procedures documented.
15. Activation lock closed and tested.
16. All phase deliverables and acceptance evidence exist.

### 9.3 Items that are Level 2 and 3 criteria and are reported BLOCKED_BY_DEPENDENCY until evidence exists
Key management verified in the intended deployment environment; PostgreSQL RLS validated on a real instance; sandbox integration contract tests; connector permissions validated against real tenants; production observability and recovery validation. A missing external approval is a production activation blocker and is never presented as a completed capability.

## 10. FINAL MANAGEMENT DELIVERABLE

Create `docs/ai-guardian/AI_GUARDIAN_FINAL_MANAGEMENT_REPORT.md` with: product overview; architecture; completed capabilities (by status label); security improvements; detection capabilities and measured results; AI application discovery; policy and enforcement; integrations (live versus labelled mock); incident and evidence integration; dashboard and user experience; database and tenant isolation (SQLite versus PostgreSQL disclosed); testing results; performance results; outstanding limitations; outstanding approvals by category; deployment architecture; operational readiness; release classification with its evidence; known risks; and recommended enhancements. Include the executive dashboard (total phases, completed, blocked, open P0 and P1 findings, prerequisite status, test pass and fail, integration verification, security readiness, production activation readiness), computed per Section 8. Reports use a premium corporate, Big-4 consulting style.

## 11. NON-NEGOTIABLES

1. No raw sensitive content persisted by default. No real employee or customer data in tests. No secrets committed or logged.
2. No claim of detection accuracy, monitoring, blocking, integration or production readiness without evidence of that exact thing.
3. Nothing is activated. The activation lock stays closed, and no gate is set to APPROVED by you.
4. Tenant identity is never taken from the client. Authorization is enforced server-side.
5. AI only through the shared gateway, in Mode P until SI-D01 is approved, and never reducing a deterministic finding.
6. Never apply a migration, backfill or re-encryption to the authoritative database, create or rotate production keys, overwrite developer work, merge, deploy or message real recipients without separate authorization.
7. Do not produce documents in place of required working software, and do not claim a feature is implemented when only its interface exists.

## INVOCATION

Authorized range: [default: bootstrap and AIG-DLP-0.1A to 0.1E, then stop for review | or a list such as 0.1A through AIG-DLP-1]
Branch for implementation work: [name]
Change authorization (default BRANCH-ONLY): [optional: level, branch, environment]
Commit authorization: [none, working tree only | BRANCH-ONLY commits on the branch above | docs-only commits]
Status of AIG-DLP-0.1A to 0.1D if already executed: [not executed | executed, with the evidence location]
Disposable PostgreSQL instance authorized for catalogue checks: [none | name by reference, never the credential]
Key-management environment available for verification: [none | name by reference]
Vendor sandbox access available for contract verification: [none | vendors by reference]
Public web retrieval for vendor and standards documentation: [allowed | not allowed]
Production database engine and hosting platform (supplied by me): [text]
Jurisdiction baseline for structured identifiers: [text]
Named human independent validator for sign-off: [optional]
Migration application authorization: [none | migration identifiers, database path, backup evidence, window]
Activation gate evidence supplied by me (each gate: reference and approvers): [none | list]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
