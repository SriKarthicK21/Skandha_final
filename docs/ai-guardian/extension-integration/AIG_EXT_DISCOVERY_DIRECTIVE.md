# SKANDA AI GUARDIAN – BROWSER EXTENSION INTEGRATION
# ARCHITECTURE DISCOVERY AND ASSESSMENT DIRECTIVE (v2)

Directive ID: SKANDA-AIG-EXT-DISCOVERY-001
Parent programme: SKANDA-AIG-FINAL-001 | Related phases: AIG-DLP-1, AIG-DLP-1.1 (status to be read from the records), AIG-DLP-2 to AIG-DLP-7 (not authorized)
Supplements: docs/ai-guardian/AIG_GUARDIAN_MASTER_EXECUTION_DIRECTIVE.md and its standing rules (authoritative database protection, git hygiene, truthfulness, credentials and safe execution, approval gates, change authorization levels, halt conditions, blocked-activity protocol, activation lock, release levels). If this directive conflicts with them, the more restrictive rule governs and the conflict is logged.
Roles: Principal Enterprise Software Architect, Browser Security Engineer, SaaS Platform Architect, DevSecOps Engineer, Cybersecurity Product Architect.
Execution mode: READ-ONLY ARCHITECTURE DISCOVERY AND DOCUMENTATION. Change authorization: LOCAL VALIDATION only. No source change, no schema change, no migration, no deployment.

## 0. AUTHORITY, BOUNDARIES AND PREFLIGHT

### 0.1 Authority and scope
1. Persist this directive verbatim as docs/ai-guardian/extension-integration/AIG_EXT_DISCOVERY_DIRECTIVE.md with its SHA-256 and creation time. Provenance: "supplied by the user in-session; identity not independently verifiable". Do not search transcripts to establish authority.
2. The only files you may write are the deliverables and logs under docs/ai-guardian/extension-integration/. Existing source, tests, configuration, migrations, the extension source and every other file are read-only. Scratch files, scripts and copies live outside the repository.
3. This phase designs. It does not implement, activate, enable, deploy or connect anything. It is not approval to start AIG-DLP-2, to ingest live telemetry, to monitor employees, to publish or install the extension for real users, or to enforce anything. The blueprint must route every live capability through the existing activation lock.
4. Technical authorization is never legal, privacy, works-council, security, executive, vendor or browser-store approval.

### 0.2 Preflight
1. Record the UTC clock, current branch, HEAD, `git status --porcelain`, and user-owned or uncommitted work (AIG-DLP-1 changes may be uncommitted: read them as they are, and never reset, clean, stash or switch branches).
2. Hash `data/skanda.sqlite` as a file (never open it). Record size and any -wal, -shm and -journal siblings. Hash again at the end.
3. Read PHASE_STATUS.md, IMPLEMENTATION_LOG.md, DECISIONS.md, the master directive, the AIG-DLP-0.1 reports (findings, prerequisites, readiness), AIG-DLP-1 and AIG-DLP-1.1 reports and verdicts, and the AGX, Navigator, UCME and LIRA ownership records. Record the actual AIG-DLP-1.1 outcome and the open findings, because the target architecture depends on a security foundation whose acceptance status you must state, not assume.
4. Locate the extension (Section 3). If its location is not supplied or discoverable, record BLOCKED_BY_DEPENDENCY for Task 2 and continue all independent work.

### 0.3 Halt conditions (stop and report)
The authoritative database hash or size changes; a write is required outside the permitted documentation path; the repository is unreadable; or a live credential, token, key or customer data is found. For the last, apply the immediate-exposure rule: a notice at the top of your next response, never print the value, record by file path and class only, and list owner actions as "not performed, requires authorization".

## 1. EVIDENCE AND CLASSIFICATION RULES

1. No assumptions about the codebase. Every finding names the file path and the symbol (function, class, route, table, manifest key) and the commit or file hash it was read at. Cite line numbers only together with the commit, because lines drift. Give each finding an evidence ID.
2. Capability status, used for every item:
   - IMPLEMENTED: found in source and read. It does not mean tested or working unless a run is evidenced.
   - PARTIALLY_IMPLEMENTED: present with stated gaps (list them).
   - MISSING: not found after a recorded search (record the search terms, patterns and directories). "Not found" without a recorded search is UNVERIFIED.
   - UNVERIFIED: exists but not examined, or cannot be determined here (state why).
   Also label provenance: PRODUCTION_CODE, DEV_FIXTURE, TEST_FIXTURE, DEMONSTRATION, MOCK, STUB. A mock or stub is never counted as an implementation.
3. Schema knowledge has two levels, always separated: SCHEMA AS DEFINED (the migration chain, entity types and repositories in code, including unapplied migrations, read from source and, where useful, from a disposable database built outside the repo by replaying the chain) and SCHEMA AS DEPLOYED (the authoritative database, which you do not open, so it is UNKNOWN unless an owner supplies it). Never describe the deployed schema from the migration files alone.
4. Distinguish current-state facts (what the code does today) from design proposals (what it should do). Mark every proposal PROPOSED, with a rationale and the evidence that motivates it. Nothing proposed is to be described as existing.
5. Estimates (capacity, latency, cost) are models, not measurements. State parameters, formulas and sources, and the inputs that are still unknown. No performance claim without a measurement, and no measurement is made in this phase unless it is a read-only local measurement you describe.
6. Claims audit: before finalizing, re-verify a sample of at least 20 percent of findings (all security-relevant and every MISSING finding) against the source, record the result, and correct errors. List unverified items explicitly.
7. Wording: reports use the AGX claims rules (no "compliant", "certified", "secure" or "protected" as unqualified claims) and a premium corporate, Big-4 consulting style.

## 2. TASK 1 – EXISTING SKANDA ARCHITECTURE DISCOVERY

Inspect the whole repository in a structured way (enumerate by directory and by symbol, not by guessing filenames). For each area, report the technology, the files, the status label and the gaps. Do not reuse the AIG-DLP reports as evidence of the current state without checking the code.
1. Frontend: framework, routing, state management, design system and component library, navigation structure, how modules register routes, theming, accessibility conventions, build and type-check commands.
2. Backend: framework, entry point and startup hooks (timers, pipelines, import-time side effects), route registration, service layering, module boundaries, API versioning and conventions, error handling, configuration and environment classification.
3. Database: technologies in use, migration mechanism (how migrations are discovered and applied, and the auto-apply hazard), existing schemas by module, repositories, transaction and unit-of-work patterns, optimistic locking conventions, tenant columns and indexing conventions, the unapplied migration chain and numbering.
4. Authentication and authorization: mechanisms, token types, signing, expiry, refresh, SSO, service-to-service authentication, RBAC and any ABAC, permission model, middleware, the approval engine, development fallbacks reachable in non-development classification.
5. Multi-tenancy: how tenant identity is derived, the TenantScope type and runtime enforcement, tenant-scoped repositories, tenant provisioning, any shared singletons, caches or queues that could bleed across tenants, and RLS status for each engine (SQLite proves none).
6. Organization and user management: organizations, units, users, groups, devices (if any), directory or SCIM, invitation and lifecycle.
7. Existing AI Guardian backend: routes, services, repositories, telemetry ingestion pipeline, detection or DLP capabilities, policy structures, the AI Gateway and Mode P, KeyProvider and sanitizer, persistence service and cache, the activation lock and its entry-point registry, ZTNA and webhook paths, and the status of AIG-DLP-1 and AIG-DLP-1.1 findings that affect the integration.
8. Risk management (LIRA and others), incident management, evidence management (UCME and others), audit logging (ledger, integrity verification, event schema), compliance reporting, and notification services: for each, the owning module, the extension points (ports, events, service interfaces) and the data it holds.
9. Queues, schedulers and background workers: technology (in-process timers versus a real broker), delivery guarantees, retries, dead-letter handling, tenant context propagation, backpressure.
10. API security middleware: authentication, authorization, validation, rate limiting, request size limits, CORS, CSP, replay protection, idempotency conventions, error sanitization, logging boundary.
11. Observability: logging, metrics, tracing, health checks, alerting, any external monitoring SDK (record runtime configuration as UNVERIFIED).
12. Hosting, deployment and environments, as far as the repository shows. Do not state the production platform unless the repository or an owner states it.

## 3. TASK 2 – BROWSER EXTENSION DISCOVERY

### 3.1 Locate and handle safely
Search the repository and the locations named in the Invocation block. Record the path, the commit or archive hash, the authorship and provenance you can establish, the build system and the dependency manifest. Treat the extension as third-party, untrusted code until reviewed.
1. Static analysis first. Never load it into a browser profile, install it, or run it against real accounts or real data.
2. Do not run package installs, build scripts or tests inside the repository. If a build is needed to inspect output, do it in a copy outside the repository, offline or behind a network guard, with install scripts disabled, using only the committed lockfile. Record exactly what you ran. Dynamic analysis in a sandboxed browser with synthetic data is gated by the Invocation block (AWAITING_AUTHORIZATION if not granted).
3. Scan for credentials and secrets (API keys, tokens, signing keys, hardcoded endpoints, tenant identifiers, test accounts) by pattern and entropy, recording file path and class only, never the value.
4. Dependencies: list direct and transitive packages, versions, licenses, known-vulnerability status (if public retrieval is allowed, else NOT_VERIFIED), install scripts, minified or obfuscated code, remote code loading (eval, dynamic import from a URL, remotely hosted scripts), and any analytics, telemetry or third-party endpoints.

### 3.2 Technical assessment (each item with evidence and status)
1. Browser compatibility: manifest version, background model (service worker or scripts), browser-specific keys, APIs used, and what each of Chrome, Edge, Firefox and Safari would need. Base it on the manifest and code, and verify current browser-vendor and store policies from official sources if retrieval is allowed (otherwise NOT_VERIFIED). Note which enforcement mechanisms depend on manifest version and on managed (policy-installed) deployment.
2. Permissions: every permission, host permission, optional permission and externally connectable entry; compare against what the code actually needs; flag over-broad host access, clipboard, tabs, web request, scripting, downloads, cookies, history and storage use. Content security policy of extension pages.
3. Content scripts: match patterns, injection timing, world (isolated versus main), what page data they read, how they communicate with the background (messaging, postMessage, custom events), and exposure to hostile pages (DOM-based injection, message spoofing).
4. Background worker: lifecycle and persistence assumptions, alarms, state storage, retry behaviour, behaviour when the worker is terminated.
5. Popup, options and settings: functions, privileged operations, what a user can change, what a tenant administrator can lock, and how settings are stored.
6. AI platform detection: how platforms are identified (URL patterns, DOM selectors, network endpoints), the list of supported platforms, resilience to site changes, how the platform list is updated, false-positive and false-negative risks, and the coverage matrix by platform and by surface (web app, API, embedded widgets, desktop and mobile apps are out of reach of a browser extension).
7. Prompt inspection: how prompts are captured (DOM, input events, network interception), what is read before submission, and what happens to the text (memory only, storage, transmission).
8. File upload inspection: interception points, file types, size limits, parsing location (in browser or server), memory use, handling of drag and drop, paste, and cloud picker flows.
9. DLP detection logic: detectors, patterns, validators (for example checksum validation), confidence scoring, ML or rules, locale handling, test corpora, and how rules are packaged and updated. Record how it relates to the server-side detection plan in AIG-DLP-2 (Section 4).
10. Policy enforcement: actions available (allow, warn, redact, block, require justification), user notification, override and justification flows, behaviour when offline or when the policy is stale, bypass routes (other browsers, incognito, disabled extension, unsupported surfaces) and what the extension does or cannot do about them.
11. Authentication: how the extension identifies a user, device and tenant today, token or key storage location, lifetime, refresh, revocation, and whether any credential is embedded.
12. Backend integration: every endpoint, request and response shape, headers, error handling, retries, batching, ordering and idempotency, and whether those endpoints exist in Skanda today (match them against the repository's actual routes).
13. Event generation and transmission: event schema, fields, whether content, URLs, file names, user identifiers or device identifiers are included, buffering, offline queue, loss behaviour, and rate and size limits.
14. Error handling and resilience, logging inside the extension (what it logs to the console or storage), and any debug modes.
15. Update mechanism: distribution channel assumed (store, enterprise policy with an update URL, manual), versioning, signing, rollback, minimum-version enforcement, and update of detection rules and policy independent of the binary.
16. Tests, build, lint and type-check status of the extension, reported from files and, if run per 3.1, from the real output with exit codes. Anything not run is not reported as passing.

## 4. TASK 3 – ARCHITECTURE COMPATIBILITY AND OWNERSHIP

1. Compare the extension with each existing Skanda service and produce the integration matrix (Section 9) in which every existing component and every proposed component appears.
2. Ownership map (one owner per capability, integration through ports, no duplicates). Propose it from the code and the programme records, and flag conflicts: AI Guardian owns detection policy, DLP findings and enforcement decisions; the platform owns authentication, tenancy, audit ledger and approvals; UCME owns controls and evidence; LIRA owns risk; the incident module owns incidents; Navigator owns experience and navigation; AGX owns terminology and claims. Record where the actual code differs.
3. Detection source of truth. The extension carries DLP logic and the programme plans a server-side detection engine (AIG-DLP-2). Two diverging rule sets would be a duplicate and a governance failure. Analyse the options and recommend one with trade-offs: (a) detection on-device only with metadata results, (b) server-side only (content leaves the browser), (c) a shared, versioned, signed detector and policy package executed on-device with server-side parity tests and no raw content upload by default. State privacy, latency, accuracy, maintainability, offline and evasion consequences of each.
4. Gap analysis categories (each with evidence, status, severity and recommended phase): reusable components; missing backend services; missing APIs; authentication gaps; tenant isolation requirements; database integration; policy synchronization; event ingestion; security and privacy gaps; performance and scalability. Use a separate record format for gaps (GAP-nnn). Gaps that are AIG-DLP-1 or AIG-DLP-1.1 findings keep their original finding IDs, and new findings use a distinct namespace.
5. Dependency check against the security foundation: for every part of the design that depends on a capability from AIG-DLP-1 (TenantScope, KeyProvider, sanitizer allowlist, provenance classes, persistence service, activation lock, webhook-style credentials), state its verified status per AIG-DLP-1.1 (or UNVERIFIED if that phase has not reported), and the consequence for sequencing.

## 5. TASK 4 – TARGET INTEGRATION ARCHITECTURE

Design to Clean Architecture, DDD, modular service boundaries, API-first, event-driven processing, Zero Trust, multi-tenant isolation, RBAC with ABAC where justified, and secure-by-design. Fit it to the repository's actual conventions (frameworks, layering, ports, repositories), and reuse before adding. Define bounded contexts and context maps (for example Endpoint and Device Enrolment, Policy Distribution, Browser Telemetry Ingestion, Detection and Findings, Enforcement Decisions, Incident Linking, Evidence and Reporting), each with its aggregates, ports, events and owner.

### 5.1 Privacy and trust principles (design constraints, not options)
1. Data minimization by default: raw prompts, file contents and page content do not leave the browser, and are not persisted, by default. Telemetry is metadata (detector identifiers, categories, counts, confidence band, action taken, platform, policy version, coarse timestamps). Any content retention (for example evidence snapshots for incident review) is a separate, explicit, tenant-opt-in, time-limited, encrypted and access-audited capability, designed but gated, and is a decision, not a default.
2. Employee-level attribution is the most sensitive capability. Design pseudonymous or aggregate views by default, with identification as a separate gated capability (EMPLOYEE_MONITORING under the activation lock) that requires the prerequisite register items (privacy assessment, notices, consultation where required, executive approval). Do not treat this as satisfied by the assessment. URLs can contain sensitive data, so define URL minimization (origin or platform only, query strings dropped).
3. The extension is an untrusted client. Server-side checks never trust client-supplied tenant, user, device, version, policy-version or detection results as authoritative.
4. Every live capability (telemetry ingestion, monitoring of employees, external integrations, detection on customer data, enforcement and blocking, quarantine, key provisioning) is registered with the activation lock and refuses while LOCKED. Fixture and synthetic provenance rules from AIG-DLP-1 apply to extension telemetry used in development.
5. State the coverage limits plainly in the architecture: browser-only, extension-installed, supported-platform coverage. Users can disable, bypass or use other channels unless managed deployment prevents it, and the design does not claim to prevent all leakage.

### 5.2 Lifecycle design
For each stage define: actors and trust boundary; credentials and proof used; data exchanged; server-side validation; tenant derivation; failure and offline behaviour (fail open versus fail closed, per capability, as a decision); idempotency; audit event; the activation-lock capability and approval gate that governs it; and the reuse versus new component. Stages:
1. Extension enrollment (tenant-issued enrollment credential or managed-deployment provisioning, single-use or time-limited, tenant bound in the credential and never taken from the client).
2. Device registration (device identity, what can and cannot be attested from a browser, device credential issuance and storage, revocation).
3. User authentication (reuse the platform's mechanism, for example OAuth 2.0 authorization code with PKCE or the existing SSO, token storage limits in extension storage, short-lived tokens, refresh and revocation).
4. Tenant association (derivation from verified credentials, one device and tenant relation, transfer and offboarding).
5. Policy synchronization (versioned, signed, tenant-scoped, ETag or version-based pull with a push or poll hint, rollback protection, staleness limits, behaviour on failure, minimum-version gating, canary rollout).
6. Browser inspection (platform detection, prompt and upload inspection, on-device only per 5.1).
7. DLP evaluation (per the chosen source of truth, shared detector package, versioning, parity tests).
8. Enforcement (action set, user messaging, justification and override flow, who can override, audit, bypass handling, what is enforced in managed versus unmanaged browsers).
9. Telemetry ingestion (authenticated, per-device credential, batching, idempotency keys, replay protection, size and rate limits, schema versioning, ordering, loss tolerance, backpressure, dead-letter handling, tenant-scoped queues).
10. Incident management (rules that create or link incidents, deduplication, severity mapping, reuse of the existing incident module).
11. Risk management (how findings feed the risk register without inventing risk ratings, reuse of LIRA ports).
12. Evidence management (metadata evidence only by default, link to UCME evidence structures, integrity and retention).
13. Compliance reporting (what can be reported honestly: control operation indicators with explicit scope and limits, never compliance or assurance claims, AGX claims rules applied).

### 5.3 Cross-cutting design
Tenant isolation at every layer (credential, API, queue, store, cache, report) with the verified TenantScope pattern. RBAC roles and ABAC attributes for administration, policy authoring, override approval, incident handling and data access, mapped onto the existing role system. Admin and break-glass controls, a global kill switch, and remote disable of the extension. Observability (metrics, traces and logs under the allowlist boundary, health and version distribution, policy-sync success rates, event loss). Data residency and retention as configuration with no destructive default. Backward compatibility and a strangler approach: a new bounded context, no change to existing module behaviour, feature flags default off.

## 6. TASK 5 – DATABASE AND API DESIGN (PROPOSALS ONLY)

1. Entity Reuse Matrix first: for every concept (device, enrollment credential, policy, policy version, detector package, telemetry event, finding, enforcement decision, override, incident link, evidence link, audit event, extension release), state REUSE, EXTEND, DERIVE or NEW, with the existing entity and file path, and why. Propose a new entity only when reuse cannot cover the need. Schema Fit Assessment for each proposed table.
2. For each proposed entity: tenant ownership (NOT NULL, foreign key), keys, constraints, indexes starting with the tenant key, provenance class, retention fields (no destructive default), audit metadata, immutability needs (policy versions and published detector packages are immutable), optimistic concurrency, and idempotency keys. Relationship diagram (as text or Mermaid). No migration is written or applied. Number proposals with placeholders and state ordering against the unapplied chain and any number or object-name collision.
3. State engine dependence: SQLite rehearsal versus PostgreSQL RLS requirements as separate, with the requirements documented and the verification NOT_VERIFIED.
4. API specification, adapted to the repository's existing conventions and versioning. For each endpoint: purpose, method and path, caller (extension, admin UI, internal), authentication, authorization (role, attribute, tenant derivation), request and response schemas, idempotency and concurrency, error model (generic errors, no enumeration), rate limit and size limit, audit event, activation-lock capability, and test notes. Cover enrollment, device registration, token exchange, policy and detector package retrieval (conditional GET), telemetry batch ingestion, override request and approval, health and version check, administration of policies and devices, remote disable, and reporting. Define versioning and deprecation, and schema compatibility between old extensions and new servers.
5. Event schemas: versioned, typed, with provenance, no content fields by default, and a field-level data classification. Define processing guarantees (at-least-once delivery with idempotent consumers), ordering expectations, deduplication keys, poison message handling and replay.
6. Policy versioning: immutable versions, semantic change classification, signing and verification in the extension, tenant overrides on a global baseline, rollback protection, and audit of every change with approval where the capability is gated.
7. Audit trail requirements: events, fields (actor, tenant, device, capability, previous and new state, correlation ID), integrity (use the existing ledger and its verification), and the rule that audit events carry identifiers and no content.

## 7. TASK 6 – SKANDA UI INTEGRATION

Inspect the actual design system, routing, navigation registry and component library first, then propose (do not build): AI Guardian navigation structure under the existing shell; an executive dashboard (what it shows, data source, scope and limits, with real versus fixture provenance always labelled); extension deployment management (enrolment, release rings, version distribution, device health, remote disable); policy management (authoring, versioning, review, publication, staged rollout); security event monitoring (aggregate by default, identification gated); incident management integration (links into the existing module, not a second incident UI); settings and administration. For each screen: purpose, audience and roles, data, states (loading, empty, error, locked by activation lock, unavailable when schema absent), accessibility, and reuse of existing components and the Navigator and AGX vocabulary. Wireframes as described layouts or text diagrams, not mockups presented as built. Employee-identifying views are shown only as gated, with their prerequisites.

## 8. TASK 7 – PRODUCTION READINESS AND SECURITY ASSESSMENT

Evaluate each area with evidence, status, severity (using the programme's P0 to P3 definitions), recommended mitigation and the phase it belongs to. Build a STRIDE threat model for the extension, its channel and the backend, covering at least: hostile web pages attacking content scripts and extension messaging; forged telemetry from non-extension clients with a stolen token; token or credential theft from extension storage; tampering with, disabling or downgrading the extension; malicious or compromised extension update and dependency supply chain; tampered or replayed policy and detector packages; user and administrator bypass, override abuse and justification fraud; telemetry flooding and denial of service; privacy leakage through URLs, file names and error messages; cross-tenant leakage through shared queues, caches and credentials; and insider misuse of employee-level data.
Areas: authentication security; extension tampering; API abuse protection; data privacy and lawful basis dependencies (list the approval categories without asserting any legal conclusion, and name the regimes the owners must assess); content retention; failure handling; policy synchronization failure modes (stale policy, partial rollout, server outage, clock skew); event processing reliability (loss, duplication, ordering, backpressure); browser compatibility and store policy dependencies; enterprise deployment (managed installation, rings, version control, support, uninstall); monitoring and observability; performance and scalability as a capacity model with explicit parameters and unknown inputs; accessibility and user experience of block and warn prompts; supportability and false-positive handling.

## 9. TASK 8 – DELIVERABLES (docs/ai-guardian/extension-integration/)

1. AI_GUARDIAN_EXISTING_ARCHITECTURE.md
2. BROWSER_EXTENSION_TECHNICAL_ASSESSMENT.md
3. SKANDA_INTEGRATION_GAP_ANALYSIS.md
4. AI_GUARDIAN_TARGET_ARCHITECTURE.md
5. AI_GUARDIAN_DATABASE_DESIGN.md
6. AI_GUARDIAN_API_SPECIFICATION.md
7. AI_GUARDIAN_SECURITY_ASSESSMENT.md
8. AI_GUARDIAN_IMPLEMENTATION_ROADMAP.md
9. AI_GUARDIAN_INTEGRATION_DECISIONS.md
10. AI_GUARDIAN_INTEGRATION_MATRIX.md: every existing component (with file path and status label), proposed component, dependency, implementation priority (P0 to P3, defined), owning module, authorization category and acceptance criteria. No component appears without a source reference or a PROPOSED label.
Also EXTENSION_EVIDENCE_REGISTER.md (evidence IDs, claims audit result, unverified list), an open-questions register, and an append-only log. Where the programme's state files exist, append dated entries to PHASE_STATUS.md, IMPLEMENTATION_LOG.md and DECISIONS.md only if the Invocation authorizes writes there, otherwise record the intended entries in the log and leave those files untouched.

Roadmap requirements: increments that can be built and released independently without destabilizing production; each increment with scope, dependencies, entry criteria, acceptance criteria and tests, rollback, feature flag, the activation capability and approval categories involved (privacy, legal, security, executive, vendor, infrastructure), and its mapping to the existing AIG phases (state where a phase would need to be reordered, and why). Order from verified dependencies: foundation findings still open first; then enrollment and policy distribution in a locked state; then synthetic telemetry end to end; then detection parity; then managed pilot rings with consenting tenants; then enforcement last. No calendar dates unless an owner supplies capacity. Include the decision register: each decision with options, trade-offs, recommendation, status Provisional (never Approved by you), approver category and the date by which it blocks an increment.

## 10. ACCEPTANCE CRITERIA FOR THIS ASSESSMENT

1. Every Task 1 area has findings with file paths, symbols and status labels, and MISSING findings carry a recorded search.
2. The extension is located and assessed from source (or Task 2 is explicitly BLOCKED_BY_DEPENDENCY with the exact need), and no part of it was executed against real data.
3. The detection source of truth, the content boundary and the coverage limits are decided as recommendations with trade-offs.
4. The lifecycle is designed end to end, with each stage's trust boundary, credential, failure behaviour, audit event and activation gate.
5. The entity and API proposals reuse existing structures first and are tenant-isolated, idempotent and versioned, with SCHEMA AS DEFINED and AS DEPLOYED separated.
6. The threat model and readiness assessment cover the listed areas.
7. The integration matrix is complete and traceable.
8. The claims audit is done and its result recorded.
9. The authoritative database hash and size are unchanged, and no file outside the documentation path was written (verified by a final `git status` comparison against the start).
10. Open questions, owner actions and approval categories are listed, nothing is described as implemented that was not read, and nothing was activated.
If a criterion fails, classify the phase PARTIALLY_COMPLETE or BLOCKED and name each failed item.

## 11. FINAL REPORT (then STOP)

Executive summary; what exists, by status label; extension assessment headline findings; top gaps and risks ranked; the recommended target architecture in one page; the detection and content-boundary recommendation; decisions needed from me with approver categories; the roadmap increments in order with the first increment that is safe to start and why; items UNVERIFIED and why; claims audit result; git working-tree comparison and database integrity result; and owner actions "not performed, requires authorization". STOP at the end of the assessment. Do not write code, modify schemas, start AIG-DLP-2 or begin implementation.

## 12. NON-NEGOTIABLES

1. Read-only on the repository and the extension apart from the documentation path. No schema change, migration, deployment or activation.
2. Third-party code is untrusted: static analysis first, no execution against real accounts or data, no installs in the repository, no secrets printed.
3. No duplicate services, detection engines or incident, risk, evidence or audit stores: reuse through ports.
4. Privacy by default: no raw content leaves the browser or is persisted by default, employee-level attribution is a separate gated capability, and assessment output is never legal, privacy or compliance approval.
5. The extension is an untrusted client: tenant, user, device and detection results are never trusted from the client.
6. No capability claim without evidence, no "missing" without a recorded search, no schema claim about the deployed database, no coverage claim beyond the stated limits.
7. Every live capability stays behind the activation lock, and I make every decision.

## INVOCATION

Branch confirmation: [current branch | other, with reason]
Extension location (path, repository or archive, with hash if known): [text | not known]
Authorization for sandboxed dynamic analysis of the extension with synthetic data: [none | named environment]
Public web retrieval for browser-vendor, store policy, standards and vulnerability data: [allowed | not allowed]
Writes to programme state files (PHASE_STATUS, IMPLEMENTATION_LOG, DECISIONS): [allowed | log only]
AIG-DLP-1.1 gate status as I know it: [outcome | not known]
Intended browsers and deployment model (managed installation or user-installed; store or self-hosted updates): [text | undecided]
Monitoring scope intent (AI sites only | broader; attribution to individuals or aggregate): [text | undecided]
Jurisdictions and employee populations in scope: [text | undecided]
Hosting platform and production database engine: [text | undecided]
Named human reviewer for the architecture: [optional]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
