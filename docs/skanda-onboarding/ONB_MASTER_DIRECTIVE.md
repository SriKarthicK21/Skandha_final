# SKANDA – ADAPTIVE TENANT ONBOARDING AND ORGANISATIONAL DISCOVERY ENGINE (v2)

## 0. HOW THIS ASSIGNMENT OPERATES

1. Execute only the phase named in the Invocation block, through its gate. Deliver its phase report and stop for my approval, unless the Invocation block authorizes a range (Section 13). Phases are ONB-1 to ONB-11, with ONB-3B and ONB-5A/5B.
2. State lives in docs/skanda-onboarding/: IMPLEMENTATION_LOG.md (append-only, UTC time written at the time of action), PHASE_STATUS.md, ARCHITECTURE_DECISIONS.md, DECISIONS.md, TEST_REPORT.md. PHASE_STATUS.md and DECISIONS.md change by dated appended entries and earlier entries are never deleted. Read them and the latest phase report at the start of every session, and resume from them if a session ends mid-phase.
3. Persist this directive verbatim as docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md with its SHA-256 at the start of the first session, and do not search earlier transcripts to establish authority. You cannot verify who wrote it. Record its provenance as "supplied by the user in-session; identity not independently verifiable". Missing referenced documents are findings, not stop conditions.
4. ONB-1 is documentation only. No product code and no migrations until its assessment, Entity Reuse Matrix, Schema Fit Assessment and Decision Request Pack are complete and I have reviewed them.
5. Routine, reversible, in-scope work proceeds without interruption. Batch decisions into one Decision Request Pack per phase. A decision that does not block safe progress gets a safe default stated here, is recorded "Provisional, awaiting approval", and work continues. Nothing is recorded Approved without my explicit approval and its source. Inherited provisional decisions (UCME-1D-2 and UCME-1E decisions, AGX and Navigator decisions, SI-D01, D11–D14) keep their status, and every dependency on them is recorded.
6. Blocked-activity protocol: if a decision or authorization is missing for one activity, stop only that activity, record it BLOCKED_BY_DEPENDENCY or AWAITING_AUTHORIZATION with the exact blocker, and continue independent, reversible work. Never bypass a security, architectural or executive gate and never fabricate an approval.
7. Change authorization levels are separate and none implies another: LOCAL VALIDATION, BRANCH-ONLY CODE CHANGE, MERGE to a named branch, STAGING DEPLOYMENT, PRODUCTION DEPLOYMENT. Default for an invoked implementation phase is BRANCH-ONLY. Never infer a higher level.
8. Genuine halt conditions (stop everything, save in-progress documents, report): the authoritative database hash or size differs from the session-start value; a required action would modify product code outside the invoked phase; the repository cannot be read; continuing would expose or use a live credential or tenant data.

## 1. ROLE, MISSION AND PRODUCT PRINCIPLES

You are SKANDA's Principal Enterprise SaaS Architect, Chief Product Officer, Senior GRC Domain Architect, AI Solution Architect, UX Architect and Principal Full-Stack Engineer.

Mission: turn tenant onboarding into an adaptive, business-language journey that captures what an organisation declares about itself, provisions its workspace reliably and securely, and hands off to compliance onboarding, so a customer without GRC staff can start without learning GRC vocabulary. Complexity lives in Skanda's configuration, rules and workflows, not in the customer's questions. This is production engineering, not a prototype, and it integrates with the existing application.

Principles, stated as testable requirements:

1. Declared, not inferred. Everything captured is the organisation's own statement, labelled self-reported. "Not sure" is stored as UNKNOWN and never as "no". No behavioural inference about people.
2. Suggestions, not decisions. Skanda suggests. A named, authorized human confirms every configuration that has consequences: scope boundaries, frameworks, applicability, regulatory obligations, module activation, approvals. Neither AI nor rules approve, accept risk, determine legal applicability, certify effectiveness or declare readiness.
3. Self-reported data never becomes verified fact. Uploaded documents are never evidence. Declared certifications are never displayed as achieved without evidence.
4. Entitlements are enforced on the server. Activation of a module (navigation) is separate from entitlement (permission).
5. Tenant identity comes only from verified authentication context.
6. Unknown stays unknown. Nothing is fabricated, demonstrated with sample customer data or answered with a static AI response.

## 2. PROGRAMME POSITION: ONE OWNER PER CAPABILITY

This brief is the detailed specification for tenant onboarding. It is not a fifth onboarding system. Read the AGX-0 ownership map, UCME-1E, AGX and Navigator documents in the repository and treat this table as the starting expectation, to be verified in ONB-1:

| Capability | Owner |
|---|---|
| Organisation profile, onboarding session state, idempotent provisioning, workspace and module activation, entitlement checks at selection and activation, document intake pipeline | This programme |
| Governed question bank, compliance profile, framework selection, applicability separate from selection, roadmap generation | UCME-1E (AGX-5 and AGX-6 integrate) |
| Experience-mode preference (Guided, Professional, Consultant), tours, guidance content, dashboard | Navigator (NAV-1 to NAV-3) |
| Terminology layer, claims policy and scanner | AGX-1 |
| AI Gateway, Mode P, context assembly, secure retrieval, typed responses | AGX-2, AGX-3 (and Navigator NAV-6) |
| Consultant authorization, tenant membership | AGX-C and NAV-C (BLOCKED_BY_DEPENDENCY) |
| Approval workflow, audit ledger, task service | existing modules, extended only if the reuse test fails |

If the owning documents are absent, record that and treat the prompts I supply in session notes as the source. A conflict between this brief and an owning programme goes into the reconciliation record and I decide. Never duplicate an owner's service, table, API or component.

## 3. INCONSISTENCIES IN THE BRIEF (resolve in ONB-1 and record each resolution)

1. Overlap with UCME-1E, AGX-5 and Navigator (Section 2). Mode A, B and C are the same concept as Navigator's Guided, Professional and Consultant experiences. Use one mode preference and one name, and the onboarding path follows it.
2. A fifth assistant name ("Skanda Business & Compliance Advisor"). The naming decision is Skanda Guide (deterministic, no AI dependency) and Skanda Copilot (AI, through the gateway). Onboarding uses those and no new assistant.
3. Maturity Levels 0 to 5 are an internal composite score. The programme forbids a maturity score without an approved methodology. The eight Step 5 options also mix two dimensions (what practices exist, and who supports them). Resolution in Section 5.5.
4. "Confidence indicators" on AI output. Model self-reported confidence is not calibrated and must not be shown as a figure. Use traceability strength instead (Section 5.7).
5. AI-generated "potential regulatory obligations" and "preliminary organisational boundaries" approach legal and scoping judgment. They are suggestions for qualified review, and the DPDP content follows the LIRA verification envelope.
6. "Do not use static AI responses" and "do not create mock APIs" versus Mode P (FakeProvider) while SI-D01 is pending. AI-dependent steps show an explicit unavailable state and rule-based substitutes. Test doubles are test-only and labelled "not live".
7. The definition of done requires AI recommendations, which cannot be live under Mode P. That criterion is BLOCKED_BY_DEPENDENCY on SI-D01, and the rule-based path is reported separately.
8. Document ingestion (OCR, malware scanning, classification, AI analysis) is a large capability bundled into one onboarding step, with new infrastructure and dependency implications, and AI analysis of uploaded text conflicts with the AGX-3 rule that no uploaded document text enters prompts at first. It becomes ONB-3B, separately gated.
9. The lifecycle list mixes onboarding states (NOT_STARTED to APPROVED), provisioning states (PROVISIONING, FAILED) and tenant states (ACTIVE, SUSPENDED). They need separate state machines (Section 5.9).
10. "A small organisation must operate with one authorized administrator" versus approvals that normally need segregation of duties. Onboarding confirmation is the customer's own declaration and may be a single person's, recorded as "single-person approval, no independent review". It never relaxes segregation of duties for compliance approvals elsewhere (Decision 6).
11. "Do not expose irrelevant modules" versus "do not hide features included in the subscription". Resolution in Section 5.10.
12. The ISO 27001 module list includes "Certification Readiness". A readiness module implies a readiness claim. Use "Certification preparation", with no readiness score until an approved criterion exists.
13. Duplicated questions and fields: Organisation Size and Number of Employees; "operate across multiple countries" and Countries of Operation; "process customer information" and "store personal information". Each fact is captured once and derived elsewhere.
14. Consultant-led scope includes workshops, interviews, risk and gap assessments. Those belong to other modules. Consultant-led onboarding here means an explicitly authorized delegate completing a client's onboarding with the client's approval, and it is blocked by the 1:1 user-to-tenant model (Section 5.12).
15. "Secure onboarding indicator", "estimated completion time" and competitor positioning are claims. They are governed copy under the claims policy, tied to verified facts, and competitor products are inspiration only (Section 9).
16. "All five personas must complete their journeys without friction" cannot be proven without user testing (Section 11).
17. "Invite team members" sends messages to real recipients, which is an approval gate and a security surface.
18. Existing in-flight onboarding sessions and configurations must keep working. Migrating their data is a backfill and a separate gate.

## 4. GATES

### 4.1 Ground truth (ONB-1; answer by running, not by reading reports)
Names in the brief are discovery hints, not assumptions. Report PASS, FAIL or NOT_VERIFIED with evidence for each:

1. The existing onboarding workflow, components, APIs and persistence, including what happens to a half-finished session today.
2. Tenant registration and provisioning: how a tenant is created, whether it is idempotent, what a failure leaves behind, and the 1:1 user-to-tenant model.
3. Subscription and entitlement management: the source of entitlements, whether framework and module entitlements are enforced on the server, and the billing integration points (read-only).
4. Authentication, authorization and tenant isolation, derived from verified context.
5. Existing questionnaire engine, validation services, UCME-1E question bank and framework configuration.
6. Existing file upload handling: type validation, size limits, storage, encryption, any malware scanning, OCR or extraction (including the legacy DocumentExtractionService, which must be checked for direct provider calls), and existing quarantine.
7. The shared AI Gateway, Mode P and SI-D01 status, AGX-2 and AGX-3 status, and whether existing assistants bypass the gateway.
8. Approval workflow, audit ledger, role registry, notification and invitation mechanisms.
9. The design system, localization and the terminology layer.
10. Duplicate implementations, incomplete functionality, security weaknesses, missing validation, persistence problems and UX friction in the current onboarding, each as a finding with evidence.
11. Test infrastructure, and the clean-worktree test baseline and per-file TypeScript error snapshot with real exit codes. Earlier stages quoted different baselines, so report what you measure.
12. Migration state of the authoritative database and its checksum against the last recorded value.

Retain components that work. Do not rewrite working functionality.

### 4.2 Authoritative database protection
Do not open data/skanda.sqlite for writing, overwrite it, recreate it or apply any migration to it. Record its SHA-256 and size at the start and end of every session and after every phase. The stage fails if they differ. Hash it as a file and never open it, even read-only. Schema work uses isolated copies or fresh databases built by replaying the migration chain, stored outside the repository.

### 4.3 Security prerequisite
Synthetic data only. Database-level tenant isolation (PostgreSQL RLS with FORCE, a non-superuser runtime role without BYPASSRLS, non-owner) stays unverified until tested on a real PostgreSQL instance, and SQLite results never stand in for it. SQLite isolation is application-enforced and its tests stay active. Real tenant data and production deployment are separate approval gates.

### 4.4 Git hygiene
Inspect branch, commit and working tree. Preserve existing work, including uncommitted developer changes in shared files. Use a dedicated worktree or branch from the verified base. Never run git reset, git clean, git stash, force-push, history rewriting or branch deletion, and never checkout or restore paths you did not change. Never use `git add -A` or `git add .`. One logical change per commit, a tagged commit at each phase gate, and the attribution lines required by the environment. Never commit secrets, database files, uploaded documents or real customer content.

### 4.5 Truthfulness
Evidence for every claim. Status labels, one per claim: Implemented and verified / Implemented, not fully verified / Partially implemented / Not implemented / Blocked by external dependency. Tests count as passed only if executed and finished with exit 0. A timeout, cancellation or interruption is never a pass. Report SQLite, PostgreSQL (state plainly if not run), migration, API, UI, accessibility, end-to-end, regression and TypeScript results separately. Snapshot TypeScript errors per file: no modified file gains an error, no new file has any, no compiler loosening and no suppressions. A full-compiler exit code of 1 is never reported as success. Every fix has a red-then-green test. Do not weaken, delete or skip existing tests. Never fabricate, round or estimate results. Do not leave critical TODOs. Never claim production readiness.

### 4.6 Credentials and safe execution
Never print, log, use, decrypt or commit a credential. Detect secrets by location and class with output forms that cannot echo values. Rotation and revocation are owner actions. If you find a live credential or tenant data, put it at the top of your next response and record interim mitigations as owner actions "not performed, requires authorization". Run dynamic checks only with a minimal synthetic environment (never the real .env), a process-level network guard, a disposable database copy honoured by the code (if the code ignores a path override, do not run it and record a finding), canary inputs, and probe scripts kept outside the test suite. Inspect startup hooks and import-time side effects first. Background long commands with a stated timeout. Uploaded test files are synthetic. Never use real malware samples. Use a harmless, standard test string accepted by scanners where one is needed.

### 4.7 Approval gates (stop the affected activity; state action, blast radius, rollback and recommendation)
Applying any migration to the authoritative database; changes to applied migrations; backfills (including migrating in-flight onboarding data); new vocabulary, roles, states or categories (propose as Provisional); new dependencies or infrastructure (OCR engine, malware scanner, object storage changes, email delivery, end-to-end or accessibility tooling); live provider calls; real credentials, tenant data or framework content; changes to existing module behaviour visible to customers; sending any invitation or message to real recipients; changes to billing or entitlement systems; merging; any deployment.

## 5. FUNCTIONAL SPECIFICATION

### 5.1 Onboarding paths
Three paths follow the experience-mode preference shared with Navigator. Guided is the default, with a tenant default set by the tenant administrator and a per-user choice changeable later. The mode changes density, wording and defaults only. It never changes permissions and never hides a mandatory step. A user can switch paths mid-onboarding and answers carry over. Mode changes are audited.

### 5.2 Stages (the brief's ten steps, with rules)
Each stage has stable identifiers, is skippable only where conditional logic says it does not apply, completes individually, and shows progress by applicable stages. Copy is governed content (AGX-1 claims policy and terminology layer) and is localised.

1. Welcome. States what happens, an estimated time derived from the number of applicable questions and a documented per-question assumption, labelled "estimate", an explanation that progress is saved, and a data-handling statement limited to verified facts (for example "encrypted in transit" only if verified). No "secure" badge that implies certification.
2. Organisation profile. Legal name, display name, website, industry (configurable, extensible taxonomy with stable codes and a free-text Other), country of incorporation and countries of operation (ISO 3166-1 alpha-2), employee count (size band derived with documented banding), business description (length-limited, sanitized, stored as the user's words and never auto-interpreted into fields without confirmation), primary activities, organisation type and contact information. Contact details are personal data (Section 8).
3. Understand your business. Business-language questions from the governed question bank (Section 5.3). Facts are captured once and derived elsewhere (Section 3, item 13).
4. Goals. The twelve options in the brief, multi-select. "We are not sure" triggers rule-based suggestions (Section 5.4). A selected goal is an objective and never an activation.
5. Current practices and support. Split into two questions (Section 5.5).
6. Responsibility. Role and department assignment using the existing role registry, with no new roles invented. One authorized administrator is enough. Team invitations follow Section 5.12 and the approval gate on sending.
7. Existing documentation. Section 5.6 (ONB-3B).
8. Discovery. Section 5.7.
9. Review and confirmation. A consolidated, versioned profile with edit, approve, reject, save as draft and return later. Capture approver identity, timestamp, profile version and a diff of changes. Approving version N pins it. Later edits create N+1 and need re-approval before they affect the workspace.
10. Launch. Section 5.9.

### 5.3 Dynamic questionnaire engine
Reuse the existing questionnaire engine and the UCME-1E governed question bank. Extend them only if the reuse test fails.

1. Question definitions are governed, versioned content (draft, review, four-eyes approval, immutable published versions), localised, and written in business language. Technical terms get plain explanations with the standard term alongside (terminology layer).
2. Conditions are declarative rules in a safe, restricted grammar with no `eval` and no arbitrary code, and are deterministic. CI validates that the condition graph has no cycles, no unreachable question and no reference to an unknown question.
3. Responses are versioned, carry source and time, and support UNKNOWN and "not applicable". Existing answers are reused with provenance and a staleness rule. Do not ask again unless stale or contradicted (WCAG 2.2 SC 3.3.7, Redundant Entry).
4. Answers map to structured self-reported facts through a reviewed mapping table (meaning equivalence reviewed by a qualified expert). The mapping never produces a control status, an applicability decision or a compliance statement. A question like "Does your organisation have documented rules explaining how employees should protect company information?" yields a fact such as `documented_security_rules = yes/partial/no/unknown`, never "ISMS established".
5. Tests use fictional SYNTHETIC questionnaires. Real question content comes only from approved packs.

### 5.4 Goals and framework suggestions
Suggestions come from governed, versioned rules over declared inputs (industry, countries, activities, goals), each recording the rule and version used and presented as "Rule-based suggestion, based on what you told us". Rule content (including regulatory pointers) is reviewed by a qualified expert, and legal-applicability statements are never made. They are "potentially relevant, to be confirmed by a qualified adviser". DPDP content follows the LIRA verification envelope (UNVERIFIED unless a qualified reviewer's verification is recorded). Only frameworks with validated content are offered. Selection and entitlement are checked on the server at selection and again at activation. A framework outside the subscription is recorded as interest and shown as an informational upgrade, never activated. A framework within the subscription still needs explicit customer confirmation.

### 5.5 Practices, support and maturity
Ask two separate questions. Practices: no formal programme, basic practices, documented policies, implemented controls, completed certification (state when and by whom, unverified), currently preparing. Support: internal GRC team, external consultants, neither. Store the answers as self-reported. Do not compute a Level 0 to 5 maturity unless an approved methodology exists (Decision 2). If approved, the level is labelled "self-reported, indicative", shown only on request, used only to tailor guidance depth, and never used to set applicability, implementation status, readiness or any claim. A declared certification is shown as "reported by your organisation" and is never displayed as achieved or verified, even when a certificate file is uploaded.

### 5.6 Document intake (ONB-3B, separately gated)
Documents are onboarding reference material. They are not evidence and are not approved. The customer may promote one to Evidence Management through that module's own process.

1. Pipeline stages with explicit states: RECEIVED, QUARANTINED, SCANNING, CLEAN, REJECTED, EXTRACTING, CLASSIFIED, AVAILABLE, FAILED. Nothing is readable, previewable or processed before CLEAN, and a scan failure or timeout is REJECTED or FAILED and never CLEAN.
2. Validation: content-type detection by file signature (not extension or declared type), an allowlist of types, size and page limits, archive and nested-content limits, filename sanitization, no execution, no path from user input, storage outside the web root, encryption at rest as the platform provides (state what exists), and streaming limits.
3. Malware scanning, OCR and AI analysis are new infrastructure or dependencies unless they already exist (check 4.1 item 6). Each is an approval gate, and until approved the pipeline stops at the last approved stage and says so. Malware scanning is a precondition of availability. OCR and extraction run in an isolated, resource-limited worker.
4. Classification is deterministic first (type, metadata, filename heuristics) and labelled "suggested". AI-assisted analysis goes through the gateway only, with data minimisation, in Mode P is unavailable, and is not enabled in this programme's first phases. Document text is data and never instruction (prompt-injection defence). Every extracted finding keeps source traceability (document ID, page, span) and is AI Suggested and Awaiting Review.
5. Duplicate detection is by content hash within the tenant only. Never deduplicate or store content-addressed across tenants, because that creates an existence side channel.
6. Uploaded files, extracted text and metadata are tenant confidential and personal data may be present (Section 8). Retention and deletion are defined by Decision 13. Files are never logged and never placed in telemetry.

### 5.7 Organisational discovery (rule-based first, AI second)
The brief's ten recommendation outputs (security profile, compliance objectives, potential obligations, preliminary boundaries, relevant frameworks, potential risk categories, initial asset categories, required documentation, potential control requirements, departmental responsibilities) are produced in two layers.

- ONB-5A, rule-based. Governed deterministic rules over the declared profile produce suggestions with rule identifiers and versions. These are labelled "Rule-based suggestion". They work in Mode P.
- ONB-5B, AI-assisted, through the shared AI Gateway only. While SI-D01 is pending it returns an explicit "AI assistance is not currently available" state and never shows FakeProvider output as a suggestion. Everything produced is labelled "AI Suggested". Build and test the retrieval, context minimisation and validators against a mock provider labelled "not live". Live behaviour is BLOCKED_BY_DEPENDENCY on SI-D01.

Output lifecycle for every suggestion: SUGGESTED, AWAITING_REVIEW, APPROVED, REJECTED, REQUIRES_MODIFICATION. Only a human with authority moves it to APPROVED, with identity, time and the profile version recorded. A rejected suggestion is not re-proposed without a changed input. Each suggestion shows its traceability: the rule or the input facts and documents behind it, as a "based on N of your answers" style statement. Never show a model confidence figure. If a validated confidence method is approved later, it is a separate decision. Preliminary boundaries and potential obligations are shown as suggestions for qualified review, and are never applied to scope or applicability automatically. Critical configuration is decided by deterministic rules plus human confirmation. AI never decides. Nothing is represented as verified compliance.

### 5.8 Review and approval
Reuse the existing approval workflow. Approval records capture approver identity, time, profile version, a diff of changes and the approval basis (including "single-person approval, no independent review" where applicable). Approved profile versions are immutable and the workspace configuration derives from the pinned approved version. Edits create a new version. Rejection returns the stage with the reason.

### 5.9 State machines, provisioning and workspace launch
Use three separate, explicit state machines, each with a transition table, guards, audit events and tests:

1. OnboardingSession: NOT_STARTED, IN_PROGRESS, ASSESSMENT_PENDING, REVIEW_REQUIRED, APPROVAL_PENDING, APPROVED (a guard on each transition, including that ASSESSMENT_PENDING is skipped when no assessment applies). Restart needs authorization, preserves history and creates a new session version. Never delete.
2. ProvisioningJob: PENDING, PROVISIONING, COMPLETED, FAILED, COMPENSATING. Resumable steps, persisted before each side effect, with compensation.
3. Tenant lifecycle: the existing tenant states, including ACTIVE and SUSPENDED, which are owned by the tenant and subscription systems and are not onboarding states.

Provisioning is idempotent. It requires an idempotency key and a natural uniqueness constraint (for example the purchase or order reference, to be discovered), runs as a resumable saga through the existing outbox or job infrastructure, and has failure-injection tests proving no duplicate tenant, subscription, membership or workspace configuration and no half-configured workspace after any failure and retry. Subscription and billing systems are read-only inputs. Workspace launch reads entitlements and the pinned approved profile version, activates modules (Section 5.10), and requests compliance profile and roadmap creation from UCME-1E through its service. It creates no sample data and no framework instance outside entitlement and confirmation. The message "Your Skanda Workspace Is Ready" is shown only after provisioning COMPLETED and verified.

### 5.10 Module activation and progressive discovery
1. Entitlement is a permission, enforced on the server on every request. Activation is a navigation and presentation setting stored per tenant. They are separate fields. Activating a module never grants access and an entitled but inactive module is never inaccessible.
2. Navigation shows activated modules first. Entitled but not yet activated modules stay reachable in a "More modules" area and are not hidden. Modules outside the subscription appear only as informational discovery with an upgrade path, and the server denies use. Never expose a paid feature without server-side entitlement validation.
3. The activation map per objective and framework is governed content built from the platform's existing modules. The ISO 27001 starting set in the brief (overview, organisational profile, risk assessment, asset management, policies and procedures, control management, evidence management, internal audit, management review, certification preparation) is a proposal, and "Certification readiness" is renamed "Certification preparation" (Section 3, item 12). Module dependencies are declared and enforced.
4. Upgrade recommendations are deterministic, governed and honest (the claims policy applies). No fear-based copy and no hidden dismissal.
5. Changes to activation by an administrator are audited and reversible.

### 5.11 Professional path
Reuse the existing advanced configuration components and flows. The path covers detailed scope and boundaries, business units, locations and legal entities, framework selection, regulatory obligations, risk methodology, control applicability, Statement of Applicability, treatment methodology, asset classification, departmental ownership, audit configuration and approval workflows, but only through the owning modules and services (UCME-1E, the risk, asset, control and audit modules). It is not a second configuration system. Where an owning capability does not exist, the step links to the module and does not duplicate it.

### 5.12 Consultant-led onboarding (ONB-7)
BLOCKED_BY_DEPENDENCY. The baseline finding is that the 1:1 user-to-tenant model cannot support one consultant acting across several client tenants safely, and no cross-tenant access is introduced. Dependencies: AGX-C (the membership and authorization architecture design), its implementation and security testing, and Navigator NAV-C. Until then Consultant is only a presentation preference. When unblocked, consultant-led onboarding means a consultant, authorized by the client tenant's administrator through a scoped, time-bound, revocable grant, completing onboarding steps on the client's behalf. The client approves the result and acts reserved to the client stay reserved. Workshops, interviews, gap assessments and risk workshops are out of scope for this programme and belong to other modules.

Invitations (teammate onboarding, in this tenant) use single-use, expiring, rate-limited tokens bound to the tenant and a maximum role, with no privilege escalation, and enumeration-safe responses. Sending real messages is an approval gate. Until approved, invitations are created and shown for manual delivery.

### 5.13 Assistant in onboarding
No new assistant. Use Skanda Guide for deterministic explanations and question help (works without AI) and Skanda Copilot for AI help through the gateway (unavailable state in Mode P). Requirements for the Copilot path, implemented once under AGX-3:

1. Multi-turn, tenant-scoped, permission-aware context assembled by a deterministic service from authorized data only (never uploaded file content in the first phases), with minimisation and PII protection through the gateway's outbound pipeline.
2. Conversation persistence is tenant confidential data with a retention period and deletion path (Decision 13). Store only what the user needs to see, not raw system prompts, and no raw prompts in telemetry.
3. Extraction of answers from a conversation produces AI Suggested values the user confirms, and never writes a profile field directly.
4. Responses are typed (AI recommendation, system-validated fact, customer-approved decision, verified implementation evidence), citations must be identifiers of retrieved approved content, and "no approved source" is stated when none exists.
5. Prompt-injection defences (retrieved and user-supplied text is data), schema-validated output, the claims rule set applied to output, model usage tracking, token and rate controls and subscription-aware AI entitlement from the gateway.
6. The assistant never approves, accepts risk, determines legal applicability, certifies effectiveness or declares readiness.

## 6. DATA MODEL AND MIGRATIONS

1. Reuse before extension, extension before new. Produce the Entity Reuse Matrix in ONB-1 for the brief's eighteen suggested entities (Tenant, OrganizationProfile, BusinessActivity, BusinessLocation, OrganizationalUnit, OnboardingSession, OnboardingStage, QuestionnaireDefinition, QuestionnaireResponse, ComplianceObjective, FrameworkSubscription, MaturityAssessment, DocumentReference, AIRecommendation, ApprovalRecord, TenantConfiguration, ModuleEntitlement, OnboardingAuditEvent). For each: the existing equivalent, what is missing, the proposed extension, whether a new entity is genuinely required (with the reuse test), and the single owner. Expected overlaps: tenant, subscription and entitlement systems, the UCME-1E compliance profile and question bank, the approval engine and the audit ledger (OnboardingAuditEvent is an audit-ledger event type, not a new table), and scope entities in existing modules. MaturityAssessment becomes self-reported answers, not a score, unless Decision 2 approves a methodology.
2. Run the Schema Fit Assessment first. Classify entities as governed global content (question definitions, mapping tables, suggestion rules, activation maps, copy) or tenant data (profile, sessions, responses, suggestions, documents, configuration). Tenant records carry a tenant key with application-enforced isolation and static checks that tenant-table queries have tenant predicates. Include referential integrity, indexes, optimistic concurrency, immutable published and approved versions, auditable transitions and soft deletion only where justified.
3. Migration protocol (additive, rehearsed): DDL and rollback, rehearsal on a copy, a verified backup (an operator action, and you verify the backup you are given by hash and integrity check on the copy), atomicity under injected failure, rollback and reapply, and the full chain on a fresh database, then a verification report. State the dependency on earlier unapplied migrations. Applying anything to the authoritative database is never done under this directive unless the Invocation block names the migration identifiers, database path, backup evidence and window. Backfills, including migrating in-flight old onboarding data, are separate approval gates.
4. Compatibility. Existing onboarding configurations and in-flight sessions keep working. Onboarding v2 is behind a server-side feature flag with the existing flow as the fallback, and turning the flag off never loses data.

## 7. API

Follow existing API conventions, check existing routes, match naming and duplicate no prefixes. Every route authenticates the caller, derives tenant and actor from trusted context (never from the client), enforces RBAC and ABAC through the PolicyRegistry, validates DTOs with an allowlist (server-controlled fields such as state, version, approver, entitlement and status are rejected if supplied), uses optimistic concurrency (If-Match or a version) so two editors cannot silently overwrite each other, requires an Idempotency-Key on retryable mutations (including provisioning), applies pagination and rate limits, writes audit events in the same transaction as the change, and returns consistent errors (validation, not-found for cross-tenant, forbidden, conflict, state violation, precondition failed). Publish an endpoint inventory (method, path, policy, state transition, audit event).

## 8. SECURITY AND PRIVACY

1. Reuse RequestContext, PolicyRegistry, AuditLedger, UnitOfWork, DtoSerializer and existing repository patterns. Enforce tenant isolation, RBAC and ABAC, session protection, server-side authorization, input validation, output encoding (all free text is untrusted and sanitized), CSRF where applicable, rate limiting, secrets only through the existing secret provider, and least-privilege service identities. State plainly what encryption at rest and in transit the platform actually provides.
2. Protect against SQL injection, XSS, IDOR, broken access control, tenant impersonation, unauthorized configuration change, malicious uploads (Section 5.6) and prompt injection. Reference the applicable OWASP guidance (Top 10, API Security Top 10, ASVS, Top 10 for LLM Applications) and state the version used.
3. Privacy by design. Classify onboarding data: contact information and uploaded documents may contain personal data, and conversation text is confidential. Minimise collection, state the purpose and lawful basis, provide retention and deletion (tenant offboarding and export), keep telemetry free of answer content, and do not send personal or confidential content to a model without the gateway's outbound protection.
4. Audit onboarding events: stage completion, answer changes, mode changes, suggestion decisions, approvals, document intake transitions, provisioning transitions, module activation, entitlement denials and invitation actions, with actor, tenant, timestamp, action, resource and correlation ID, and without logging content unnecessarily.
5. Include a role and permission matrix, tenant-spoofing and IDOR tests on every endpoint, and a static tenant-predicate check. PostgreSQL RLS stays explicitly unverified.

## 9. UX AND ACCESSIBILITY

Reuse the existing design system, tokens and components, with no new theme and no duplicate components. Premium, clean, responsive (desktop, tablet, mobile), light and dark parity, minimal cognitive load, one idea per screen, subtle motion that respects reduced-motion, contextual help, and clear validation. Named products in the brief (Linear, Stripe, Vanta, ServiceNow, Notion) are qualitative inspiration only. Do not copy any product's layout, assets or branding, and do not make comparative claims in copy.

Required: designed loading, empty, error, forbidden, unavailable (AI and unapproved infrastructure), partial-save, conflict (concurrent edit) and partially-localised states. No overlap, clipping or horizontal overflow, verified by measured layout assertions (bounding boxes) at defined widths. WCAG 2.2 AA: keyboard-complete flow, focus management, labelled controls with correct autocomplete attributes, error identification and association, redundant-entry avoidance (SC 3.3.7), accessible authentication (SC 3.3.8), screen-reader announcements for progress and autosave, text scaling and contrast. Use automated accessibility tooling where it exists and manual review otherwise (new tooling needs approval).

Draft recovery: autosave to the server with a debounce, restore after refresh or session expiry (re-authenticate, then restore), handle multi-tab and multi-user edits through versioning, and never keep sensitive answers in client storage (localStorage is at most a non-authoritative, non-sensitive cache). Use the localisation architecture and the terminology layer, valid BCP 47 locales only, a pseudo-locale test, and completeness tracked with denominators. Do not assume any locale is fully translated.

## 10. PERFORMANCE AND OBSERVABILITY

Derive budgets from existing SLOs where they exist, otherwise propose them in ONB-1 labelled as proposals, then measure on a seeded synthetic dataset on file-backed SQLite (hardware, OS, SQLite version, pragmas, warm and cold runs, p50, p95, p99): stage load and save latency, questionnaire evaluation, rule-based suggestion generation, provisioning duration, concurrent onboarding across tenants. State each target as met, not met or not measured, and claim no production-scale performance. Integrate with existing monitoring: provisioning failures, intake pipeline failures, authorization failures and gateway errors, with structured logs and correlation IDs. Funnel analytics (stage completion, drop-off) are tenant-scoped aggregates with a documented lawful basis and retention, and contain no answer, document or conversation content.

## 11. TESTING AND VALIDATION

Synthetic, labelled data only. Negative tests as numerous as positive.

- Functional: guided, professional and consultant paths (consultant BLOCKED_BY_DEPENDENCY, never faked), conditional questionnaires, rule-based suggestions, AI paths with a mock provider labelled "not live" and Mode P unavailable states, document intake transitions, approval and versioning, module activation, entitlement restrictions, save and resume, refresh and session-expiry recovery, concurrent edit conflicts, idempotent provisioning with failure injection.
- Security: cross-tenant access, unauthorized API requests, role escalation, upload attacks (type spoofing, oversize, archive bombs, path traversal, scanner failure), invalid session access, unauthorized approval, entitlement bypass (including client-supplied entitlement fields), invitation abuse, cache isolation, AI context leakage, prompt injection through profile text and documents, and audit chain verification.
- Network guard: assert zero outbound calls in Mode P.
- UX: the five personas run as scripted persona walk-throughs: (1) startup founder with no GRC knowledge, (2) IT manager responsible for ISO 27001, (3) experienced GRC manager, (4) external ISO consultant managing several clients (BLOCKED_BY_DEPENDENCY), (5) enterprise CISO. Scripted walk-throughs and heuristic evaluation show whether a persona's journey completes and where friction exists. They do not prove that real users experience no friction, and every report states that user testing has not occurred.
- Regression: existing tenant registration, authentication, subscription management, existing onboarding configurations (including in-flight sessions), framework management, dashboard and AI services, unchanged and passing.

## 12. DECISION REQUEST PACK (ONB-1 output; options and a recommendation for each)

1. Ownership boundary with UCME-1E, AGX-5, Navigator (Section 2), including whether this programme and AGX-5 are one execution stream.
2. Self-reported maturity: whether to compute a level, the methodology, and display rules (default: do not compute).
3. Authorship, review roles and legal review of suggestion rules and question content, and the licence policy for derived text.
4. Document intake infrastructure: OCR engine, malware scanner, storage and quarantine, limits and retention (new dependencies).
5. AI use on profile text and documents while SI-D01 is pending (default: unavailable state), and minimisation rules for later.
6. Single-administrator approval policy and delegation, and the label for single-person approval.
7. Invitations: delivery channel, sending real messages, token and role rules.
8. Industry taxonomy and country and region lists.
9. State model, transition guards and restart authorization.
10. Provisioning integration points with subscription and billing, and the idempotency key source.
11. Module activation map per objective and framework, and discovery and upgrade rules.
12. Consultant-led scope and the membership architecture path (AGX-C).
13. Data retention and lawful basis for onboarding data, documents, conversations and analytics.
14. Onboarding v2 rollout, flags, in-flight session policy and backfill of old onboarding data.
15. Locales and support levels.
16. Test tooling (end-to-end, accessibility) and any new dependency.
17. Wording of the estimate and data-handling statements (claims review) and the copy owner.
18. Impact of inherited provisional decisions.

## 13. PHASE PLAN (one per invocation unless a range is authorized; each ends at a gate with a tagged commit)

Phase identifiers ONB-1 to ONB-11 keep the brief's order and numbers. ONB-3B and ONB-5A/5B are added splits. Record the crosswalk to the brief's PHASE 1–11 and to AGX-5 in PHASE_STATUS.md.

- ONB-1 Existing architecture assessment. Documentation only: assessment (current state, reusable components, duplicates, inconsistencies, incomplete functionality, security weaknesses, missing validation, persistence problems, UX friction, retained components), Entity Reuse Matrix, Schema Fit Assessment, domain model, state-machine design, security and privacy assessment, performance budgets (proposed), resolutions of Section 3, Decision Request Pack. Stop for my approval.
- ONB-2 Onboarding domain and data model, state machines, idempotent provisioning (migrations rehearsed only).
- ONB-3 Adaptive onboarding experience (stages 1, 2, 6, 9, 10 and the path framework).
- ONB-3B Document intake pipeline (separately gated on infrastructure).
- ONB-4 Dynamic questionnaire engine integration on the UCME-1E bank, and the questionnaire stages (3, 4, 5).
- ONB-5A Rule-based discovery and framework suggestions. ONB-5B AI-assisted discovery through the gateway (BLOCKED_BY_DEPENDENCY for live behaviour on SI-D01).
- ONB-6 Professional onboarding.
- ONB-7 Consultant-led onboarding (BLOCKED_BY_DEPENDENCY).
- ONB-8 Progressive feature discovery, module activation and entitlement enforcement.
- ONB-9 Security and authorization hardening.
- ONB-10 Integration and regression testing.
- ONB-11 Production-readiness assessment. A report of what is verified, what is not and what is blocked. Deployment and any readiness sign-off are my decisions.

Dependencies: ONB-2 needs ONB-1 approval. ONB-4 needs UCME-1E's question bank and ONB-2. ONB-3's questionnaire stages land with ONB-4. ONB-3B needs Decision 4. ONB-5A needs approved rule content (SYNTHETIC rules for tests, real rules only from approved packs). ONB-5B needs AGX-2 and AGX-3 and SI-D01. ONB-7 needs AGX-C, its implementation and NAV-C. ONB-8 needs the entitlement source and the activation map. AGX-1 (terminology and claims) should land before customer-facing copy ships.

Range authorization: the Invocation block may authorize a range. Advance to the next phase only if its dependencies are evidenced, no approval gate is pending for it, the previous phase left the repository green with the database hash unchanged, and a checkpoint (state files and log) has been written. Otherwise stop and report.

## 14. DOCUMENTATION AND DELIVERABLES

Under docs/skanda-onboarding/: ONBOARDING_ASSESSMENT.md, ENTITY_REUSE_MATRIX.md, SCHEMA_FIT_AND_MIGRATION_PROPOSAL.md, DOMAIN_MODEL.md, STATE_MACHINES.md, API_CONTRACTS.md, SECURITY_AND_PRIVACY_ASSESSMENT.md, DOCUMENT_INTAKE_DESIGN.md, DISCOVERY_RULES_AND_AI_INTEGRATION.md, UX_SPECIFICATION.md, ROLE_AND_PERMISSION_MATRIX.md, DECISION_REQUEST_PACK.md, plus IMPLEMENTATION_LOG.md, PHASE_STATUS.md, ARCHITECTURE_DECISIONS.md and TEST_REPORT.md. Update after every phase. Record files created and modified, decisions, migrations, API changes, security validation, test results, limitations, dependencies and outstanding decisions. Never mark incomplete work as completed. Reports use a premium corporate, Big-4 consulting style.

## 15. ACCEPTANCE CRITERIA (each needs evidence and a status label; a criterion that depends on an unavailable prerequisite is reported BLOCKED_BY_DEPENDENCY with the blocker named, never marked complete)

1. A startup without a GRC team can complete guided onboarding independently through the scripted persona journey (user testing not performed).
2. Every question is in business language with the standard term alongside, and no ISO terminology is required to answer.
3. Guided is the default, and professional users keep advanced configuration through the owning modules.
4. Consultant-led onboarding enforces explicit client authorization (BLOCKED_BY_DEPENDENCY until the membership architecture exists).
5. Rule-based suggestions work, and AI suggestions are labelled, traceable and need human validation (live behaviour BLOCKED_BY_DEPENDENCY on SI-D01, Mode P unavailable state verified).
6. Users can save, resume and recover from refresh and session expiry, and concurrent edits are handled.
7. Provisioning is idempotent under failure injection, with no duplicate tenant, subscription or configuration.
8. Framework and module entitlements are enforced on the server, and module activation never changes permissions.
9. All onboarding data is persisted with tenant isolation verified at the application layer (PostgreSQL status disclosed) and with retention and deletion defined.
10. Document intake never exposes a file before a clean scan, and uploaded documents are never treated as evidence (BLOCKED_BY_DEPENDENCY where infrastructure is unapproved).
11. Self-reported declarations, including certifications and maturity, are never shown as verified or achieved, and no compliance, readiness or certification claim is generated (tested by output scans).
12. Audit trails capture the required events.
13. Existing functionality and in-flight onboarding sessions are intact.
14. Layouts have no overlap, clipping or horizontal overflow at the tested widths, and accessibility results are reported honestly.
15. Automated tests pass, migrations are validated on copies, TypeScript is reported accurately, and the authoritative database is unchanged (checksum proof).
16. Documentation reflects the actual implementation.

## 16. PHASE REPORT (every phase, then STOP unless a range is authorized)

IMPLEMENTED (actual completed functionality); FILES CHANGED (exact paths); DATABASE (migrations proposed and rehearsal results, authoritative-database checksum before and after); API CHANGES; TEST RESULTS (exact commands, real exit codes and counts by category, baseline and TypeScript per-file delta); SECURITY VALIDATION (authorization and tenant isolation checks, AI egress evidence); STATUS TABLE (five labels); KNOWN LIMITATIONS; ROLLBACK; DECISIONS AND AUTHORIZATIONS AWAITING ME; NEXT ELIGIBLE PHASE and why. For ONB-1 add the final-deliverable items from the brief that can be reported honestly at that stage (architecture assessment, gaps, outstanding dependencies). Deployment and migration requirements and the production-readiness assessment belong to ONB-11 and are never stated earlier.

## 17. NON-NEGOTIABLES

1. One owner per capability. No competing assistant, questionnaire, workflow, approval, audit, entitlement or notification system.
2. No fabricated compliance results, answers, citations, framework text, sample customers or approvals. Unknown stays unknown. No static AI responses presented as AI.
3. AI and rules suggest and humans decide. Nothing declares compliance, certification, readiness, legal applicability or control effectiveness.
4. No live AI provider call and no direct provider path. AI goes through the shared gateway, and Mode P stays until SI-D01 is approved.
5. Tenant identity is never taken from the client. Entitlements and authorization are enforced on the server. Experience mode and module activation never change permissions.
6. No consultant access across tenants without an explicit, scoped, time-bound, audited, revocable client grant on a verified membership architecture.
7. Never apply a migration to the authoritative database, overwrite developer work, merge, deploy or message real recipients without separate authorization.

## INVOCATION

Current phase: [ONB-1]
Authorized range: [default: ONB-1 only, then stop | or a list such as ONB-1 through ONB-2]
Scope limiter: execute only the authorized phases through their gates, then deliver the phase report and stop. ONB-1 makes documentation changes only, and the authoritative database is never opened for writing.
Change authorization (default: none for ONB-1, BRANCH-ONLY for later phases): [optional: level, branch name]
Migration application authorization: [none | migration identifiers, database path, backup evidence, window]
Approved infrastructure for document intake (OCR, malware scanner, storage): [none | names]
Public web retrieval for vendor and standards references: [allowed | not allowed]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional: AGX-0 outcome and decision status, UCME-1E delivery status, SI-D01 status, existing onboarding description, subscription and billing system, tenant provisioning trigger, locales in scope, copy owner, whether end-to-end or accessibility tooling may be added, decisions already made]
