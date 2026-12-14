# SKANDA – ONB-4 PHASE DIRECTIVE (v2)
# ENTERPRISE DYNAMIC QUESTIONNAIRE AND ORGANIZATIONAL ASSESSMENT ENGINE

Directive ID: ONB-4-EXEC-001
Supplements: docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md and the persisted ONB-1, ONB-2 and ONB-3 records. Their standing rules apply unchanged: authoritative database protection, migration protocol, git hygiene, truthfulness, credentials and safe execution, approval gates, change authorization levels, halt conditions, blocked-activity protocol, contemporaneous append-only logging, release levels, and the rule that AI recommendations, provisional defaults and your own reports are never approvals. If this directive conflicts with them, the more restrictive rule governs and the conflict is logged.
Programme: Adaptive Intelligent Tenant Onboarding | Priority: P0 | Execution mode: branch-only engineering
Change authorization: BRANCH-ONLY on the branch named in the Invocation block. MERGE, STAGING and PRODUCTION are not authorized.
Scope: ONB-4 only. Do not begin ONB-5A or ONB-5B.

## 0. AUTHORITY, PREFLIGHT AND ONB-3 DEPENDENCY VERIFICATION

### 0.1 Authority
1. Persist this directive verbatim as docs/skanda-onboarding/ONB_4_PHASE_DIRECTIVE.md with its SHA-256 and creation time. Do not search earlier transcripts to establish authority. Provenance: "supplied by the user in-session; identity not independently verifiable".
2. Authorization covers ONB-4 only. It is not approval to enable the onboarding feature flag, apply migration 017 or any ONB-4 migration, activate workspace provisioning, call a live AI provider, publish a questionnaire to customers, or deploy. Technical authorization is never legal, privacy, standards-body, executive or customer approval.
3. Approvals are only those recorded verbatim in the Invocation block with their source.

### 0.2 Mandatory preflight (before modifying anything)
1. Record the UTC clock, current branch, HEAD, `git status --porcelain`, and user-owned changes (preserved, never reset, cleaned or stashed).
2. Hash `data/skanda.sqlite` as a file only (never open it). Record size and any -wal, -shm and -journal siblings. Compare to the approved value in the Invocation block (the ONB-1 report value is the reference if none is supplied).
3. Read and record the content of: ONB_MASTER_DIRECTIVE.md, ONB_2_PHASE_REPORT.md, ONB_3_PHASE_REPORT.md, ONB_3_PHASE_DIRECTIVE.md, DOMAIN_MODEL.md, STATE_MACHINES.md, DECISIONS.md, AUTHORIZATION_MATRIX.md, ONB_3_DEPENDENCY_VERIFICATION.md, API_CONTRACTS.md, PHASE_STATUS.md, IMPLEMENTATION_LOG.md, TEST_REPORT.md, and the AGX and Navigator ownership records. A missing document is a finding with an impact statement, not a stop condition.
4. Inspect the existing implementations by symbol: ConditionEvaluator, QuestionDefinitionProvider, PackQuestionProvider, interimQuestionPack, questionnaire/types, profileValidation, PracticeSummaryEngine, AssessmentInputSnapshot, onboardingV2Routes, GuidedOnboardingWizard and every Stage component, OnboardingFeatureFlag, SchemaPresenceGuard, EntitlementPort, the existing framework and country catalogs, and the existing approval engine and audit ledger.
5. ONB-3 dependency verification: determine from the records and the code whether ONB-3 reached its phase gate and under what conditions. The ONB-3 gate status is an authorization input recorded in the Invocation block (ACCEPTED, ACCEPTED_WITH_CONDITIONS, or not stated). Record every open ONB-3 condition, defect or deferred item that ONB-4 touches. If ONB-3 acceptance is not stated, continue as BRANCH-ONLY work and record "ONB-3 acceptance unconfirmed" as a dependency in every report.
6. Capture the ONB-3 regression baseline before changing anything: the existing onboarding backend and frontend suites, the frontend type check and build, and a clean-export per-file TypeScript snapshot (state the counting unit: diagnostics versus lines). Anything that did not complete is "not completed", never passed.

### 0.3 Discrepancy rules (produce a discrepancy report and STOP; do not reset, clean, stash, switch branch or discard anything)
1. The current branch is not the branch confirmed in the Invocation block.
2. The authoritative database hash or size differs from the approved value.
3. The working tree has unexpected modifications to in-scope onboarding files (the recorded ONB-3 end state is the reference).
4. The ONB-2 or ONB-3 code that ONB-4 depends on (the question provider port, condition evaluator, wizard, schema guard) is absent or materially different from what its report describes. Report the differences and stop for a decision, since the design below assumes them.

### 0.4 Operating rules
1. Blocked-activity protocol: lack of a decision, approval or dependency stops only that activity (BLOCKED_BY_DEPENDENCY or AWAITING_AUTHORIZATION, with the approval category and exact blocker), and independent work continues. Never bypass a gate or pick a default silently.
2. Contemporaneous logging with UTC times. PHASE_STATUS.md and DECISIONS.md change only by dated appended entries.
3. Status labels. Use IMPLEMENTED (code exists), TESTED (automated tests ran and passed in the stated environment), VERIFIED, BLOCKED and AWAITING APPROVAL. VERIFIED requires: a red-then-green test recorded before and after the fix, the dependent regression suites passing, and an evidence identifier. For security properties it also requires the matching negative test. No label implies independent human validation. This session is both implementer and validator, so a named human validator's sign-off is a separate gate. Compilation alone is never evidence.

## 1. MISSION, SCOPE AND OWNERSHIP

1. Build one reusable, versioned, deterministic questionnaire and assessment engine that serves onboarding now and risk discovery, privacy assessments, vendor assessments, security maturity assessments and framework assessments later. Extend ONB-2 and ONB-3. Do not create a second onboarding architecture or a second question model.
2. Philosophy: ask only what is relevant to the customer's business, and use earlier answers to decide what to ask next. Every decision is explainable and traceable.
3. Ownership boundaries (one owner per capability, no duplicate stores):
   - ONB-4 owns questionnaire definitions, versions, selection, responses, snapshots, scoring and assessment results.
   - UCME-1E owns the onboarding profile data and roadmap. ONB-4 reads and writes it only through the existing ports.
   - Navigator owns experience modes, tours, guidance and next-best-action. ONB-4 consumes the current mode through the existing mechanism and adds no second preference store.
   - AGX owns terminology and claims governance. ONB-4 question wording and result wording pass through the AGX claims scanner rules (report-only unless AGX has changed them).
   - ONB-5A and ONB-5B own roadmap and workspace generation and are out of scope. ONB-4 only guarantees that the AssessmentInputSnapshot contract from ONB-2 can be derived from an ONB-4 snapshot (a documented, tested mapping), and builds no ONB-5 behaviour.
4. Non-goals: live AI, certification or compliance determination, control testing, evidence verification, workspace provisioning, questionnaire delegation to multiple respondents, translations beyond English, tenant-authored custom questionnaires (see Section 5, WP-11, a Provisional decision).

## 2. SAFETY BOUNDARIES (restated)

No change to the authoritative SQLite database. No migration (017 or ONB-4) applied to it. Feature flag stays off (server-side, default off). No bypass of SchemaPresenceGuard or tenant authorization. No provisioning. No live AI provider (Mode P stays, and the engine is rule-based). No fabricated assessment results, benchmarks or sample scores presented as real. No modification of unrelated modules. No removal of existing functionality. Safe execution rules apply: minimal synthetic environment (never the real .env), network guard, a disposable database built by replaying the migration chain outside the repository, canary inputs, probe scripts outside the repository, and a test-harness guard that aborts if any path resolves to the authoritative database (with its own test). Inspect startup hooks before importing the server.

## 3. SEMANTIC CONTRACT (decide once, apply everywhere)

The brief leaves these undefined. Define them in QUESTIONNAIRE_ARCHITECTURE.md before WP-3 and test them.

1. Answer states: UNANSWERED, ANSWERED, NOT_SURE (a valid, recorded answer), DECLINED (the respondent chose not to answer, where the question allows it), and INACTIVE (answered earlier, now outside the active branch).
2. Question applicability states: APPLICABLE, NOT_APPLICABLE (a controlling answer excludes it, with a recorded reason), PENDING_DEPENDENCY (the controlling answer is not yet given, so it is neither shown nor skipped), and OUTSTANDING (applicable and unanswered).
3. Three-valued condition logic: TRUE, FALSE, UNKNOWN. A reference to an UNANSWERED or NOT_SURE answer yields UNKNOWN. Operators and the AND, OR and NOT truth tables are specified and tested. Each condition declares `onUnknown` (default PENDING_DEPENDENCY, alternative SHOW), so a "not sure" answer can lead to a follow-up question without being treated as "no".
4. Branch changes never delete. When a controlling answer changes, dependent answers become INACTIVE with the reason and timestamp, are excluded from scoring and completeness, and are restored (not re-asked) if the branch becomes active again. Answers to non-applicable questions are rejected by the server.
5. UNANSWERED, NOT_SURE and NOT_APPLICABLE are never scored as Level 0. Level 0 means the respondent affirmatively declared that the practice is not established.
6. Answer provenance reuses the programme labels: CUSTOMER_DECLARED, CUSTOMER_CONFIRMED, SYSTEM_DERIVED, UNKNOWN. Add REUSED_FROM_PRIOR_ANSWER with a source reference. Derived and reused answers need respondent confirmation before they count as confirmed.
7. Ask once, reuse everywhere. Each question has a stable canonical `questionKey` across versions and packs. A framework or industry pack that includes the same canonical key reuses the existing active answer (same tenant, same scope, not stale by the question's `reviewAfter` metadata, same semantic version of the question), shows it for confirmation and records the reuse. Reuse never crosses tenants or scopes.

## 4. GAP ASSESSMENT AND ENTITY REUSE

1. Before implementing, write ONB_4_GAP_ASSESSMENT.md: what exists (by symbol), what is missing, what must be enhanced, and what must not be touched. Include the characterization tests that pin current ConditionEvaluator, provider, wizard and practice summary behaviour so enhancements are backward compatible.
2. Entity Reuse Matrix and Schema Fit Assessment for the brief's 14 entities. For each: reuse existing, extend, derive, or create new, with the justification. Rules: QuestionDependency is derived from condition references and validated (not stored redundantly); QuestionnairePublication is the immutable publication record (it may be a lifecycle event of the version, not a separate table, if the audit ledger covers it); AssessmentSnapshot, AssessmentResult and AssessmentRecommendation are separate and immutable once written; AssessmentSession carries a `scope` (organization unit, business unit or country) rather than introducing a Program entity (a Provisional decision for Persona D and E). Create a new table only when reuse cannot cover the need.
3. Persona Expectations Specification (PERSONA_EXPECTATIONS.md): before WP-6 begins, write the expected behaviour for Personas A to E from the rules in this directive (which question categories must and must not appear, relative question counts, wording level, reuse behaviour, scope handling), and hash it. Persona tests assert against this specification, never against a snapshot of the implementation's own output.

## 5. WORK PACKAGES

WP-1 Architecture and dependency assessment. Sections 0 and 4. Execution plan (ONB_4_EXECUTION_PLAN.md) with twelve fields per work package: scope, objectives, dependencies, deliverables, files affected, security requirements, database impact, API impact, acceptance criteria, automated tests, exit conditions, rollback strategy. Dependency graph. Commit rules: one logical change per commit, exact-path staging only, only as the Invocation authorizes.

WP-2 Domain enhancement. Implement the domain model per the Reuse Matrix. State machines added to STATE_MACHINES.md as separate machines (they do not merge with OnboardingSession, ProvisioningJob or the tenant lifecycle):
- QuestionnaireVersion: DRAFT, UNDER_REVIEW, APPROVED, PUBLISHED, DEPRECATED, ARCHIVED, with a named transition table, guards and actor rules (no skipped states; REJECTED returns to DRAFT with a recorded reason).
- AssessmentSession: IN_PROGRESS, SUBMITTED (locked), ABANDONED. Reopening a submitted session creates a new revision, preserving the earlier snapshot.
Optimistic concurrency (revision) and the Idempotency-Key convention apply to every mutating operation.

WP-3 Question schema and validation. A strongly typed discriminated schema for every type: single and multiple selection, yes/no, yes/no/not sure, text, long text, number, percentage, date, dropdown, multi-select dropdown, conditional, matrix, maturity, risk, document reference, evidence reference, country, department, framework, asset classification, multi-step. Every question carries: stable id and canonical key, text, plain-language and professional wording (see WP-10), description, help text, required flag, answer validation, audience, condition, scoring configuration, version, localization metadata (BCP 47 locale, translation status), and framework and category mappings.
- No executable content anywhere in a definition. No regular expressions supplied by definitions (use named, allowlisted validators). Text is plain text or a restricted, sanitized markup allowlist, always rendered as text on the client.
- Explicit resource limits (questions per version, options per question, text length, nesting, matrix size, definition size), recorded as Provisional defaults and enforced at validation.
- Reference types: Document Reference and Evidence Reference point to existing same-tenant document intake records by identifier, are ownership-checked, carry no content, and record declared availability only (evidence is not verified by ONB-4). Country uses a versioned reference catalog (record the source and version). Department comes from the tenant's own profile. Framework comes from the existing framework registry, not a new list.
- Reject malformed or malicious definitions at write time and at publish time (prototype-pollution keys, oversize, unknown fields, type confusion).

WP-4 Condition engine. Enhance the existing ConditionEvaluator backward compatibly (characterization tests first, then red-then-green for each new capability). Operators: AND, OR, NOT, EQUALS, NOT_EQUALS, IN, NOT_IN, CONTAINS, GREATER_THAN, LESS_THAN, EXISTS. Specify type rules (GREATER_THAN and LESS_THAN only for number, percentage and date; CONTAINS on collections, with no substring or regex matching; comparison is case-sensitive unless the option is typed). A type mismatch is a publish-time error. Conditions reference only questions in the same version that come earlier in evaluation order, so a topological order always exists. Static validation at write and publish: dangling references, cycles (report the cycle path), forward references, depth and node limits, and operand type checks. Runtime guards: a maximum depth, node count and step budget, deterministic evaluation (no clock, randomness or locale dependence), and a typed error rather than an exception. Required scenarios: the cloud infrastructure branch and the personal data processing branch from the brief, including retained, INACTIVE and restored answers. Property-based or exhaustive truth-table tests for the three-valued logic.

WP-5 Versioning and publication. Published versions are immutable: content-hash at publication, application-level write refusal on every path (service, repository, admin API), and a proposed database trigger (WP-12). Changes create a new version with a documented change classification (compatible or breaking). In-flight sessions stay pinned to their original version. A move to a newer version is an explicit action that carries answers forward by canonical key, with a per-question mapping and a recorded outcome (CARRIED, CARRIED_NEEDS_CONFIRMATION, DROPPED_WITH_REASON), and never silently. Historical responses, snapshots and results are never rewritten by a bank update. Publication requires: schema and graph validation passing, a content review record (reviewer, role, date, evidence reference, supplied by me), a technical approval through the existing approval engine with segregation of duties (an author cannot approve their own version). If only one human exists, label it "single-person approval, no independent review" per DEC-06. The publication record and each lifecycle change are audited and immutable. You never set a content review or approval to APPROVED and never publish a version for customers.

WP-6 Industry packs. Provide the 13 industry packs as data (versioned, configurable files or records loaded through the provider port), never as frontend constants. Each pack: pack id, version, industry, business discovery questions, canonical keys (shared where a question exists elsewhere), applicability, source and reference notes, content review status, publication status. The packs are executor-authored content. Mark every seeded pack AI_AUTHORED and DRAFT with review status UNREVIEWED. Packs for regulated sectors (Healthcare, Banking and Financial Services, Government) discover the applicable regimes by asking about jurisdictions and activities. They never assert that a named regulation applies, and results are phrased as "regimes to review". Seeds never carry fixture approvals. The interim question pack remains the active production provider until an approved, published version exists and the Invocation authorizes the switch. Provide the provider switch as a server-side configuration with the interim pack as the fail-safe default.

WP-7 Framework packs. ISO/IEC 27001:2022, ISO/IEC 27701:2019, ISO/IEC 42001:2023, SOC 2, GDPR, India DPDP Act 2023, with extensible structure. Each pack: framework id, edition and version, question category, mappings, applicability criteria, required information, organizational context, source and reference metadata, review status, publication status.
- Standards are copyrighted and edition-dependent. Do not reproduce clause or control text. Write original context-gathering questions. Reference clauses by identifier only where verifiable against an authoritative source supplied by me or retrieved (if retrieval is allowed), and otherwise label the mapping CANDIDATE_MAPPING_UNVERIFIED. Record the edition each pack targets and whether a newer edition, amendment or superseding standard exists (verify; for example the status of ISO/IEC 27701 editions and any amendment to ISO/IEC 27001:2022). The targeted edition is a Provisional decision. For the DPDP Act and its rules, and for GDPR, record the instrument version and verification date, and mark anything unverified NOT_VERIFIED. SOC 2 is an attestation framework (Trust Services Criteria), not a certification, and the pack says so.
- Each pack ships a Coverage Matrix: requirement areas the questions touch, areas they do not, and the stated purpose ("organizational context discovery for onboarding", never "assessment of compliance"). Do not describe any pack as complete. A pack is never labelled an ISO, SOC 2, GDPR or DPDP assessment. All pack and result wording passes the claims rules: no "compliant", "certified", "ready for audit" or equivalent.

WP-8 Adaptive selection engine. A pure, deterministic service. Inputs: organization profile, industry, employee count, countries, activities, selected frameworks, cloud usage, personal data processing, AI usage, existing practices, prior responses (including reuse candidates). Outputs: applicable question sets, conditional questions, NOT_APPLICABLE questions with reasons, PENDING_DEPENDENCY questions, outstanding questions, follow-ups, assessment readiness (a statement of what is still missing, not a pass or fail), and a selection trace (rule id and inputs for each decision). The reason text for every skipped question is recorded, using the brief's wording where it applies ("Not applicable based on the organization's confirmed response."). Selection rules are versioned data with their own validation, not code branches, and the rules version is recorded in the snapshot. Same inputs and same versions give byte-identical output (tested). No AI.

WP-9 Scoring engine. Configurable, versioned scoring models referenced by a questionnaire version and immutable once published, so there is no single methodology.
- Keep five concepts separate in the model, the code, the API and the screen: assessment completeness; self-declared practice maturity; control effectiveness; compliance status; risk exposure. ONB-4 computes completeness (answered applicable over total applicable, with outstanding counts), a self-declared practice maturity indication (Levels 0 to 5 as defined in the brief, from affirmative declared answers only), declared evidence availability, and risk indicators (prompts for attention that are not risk ratings). Control effectiveness and compliance status are NOT_ASSESSED in ONB-4 and return that value, never a number. Never combine concepts into one overall figure and never derive compliance or certification readiness from completion.
- DEC-02 conflict. DEC-02 (no maturity score in onboarding) stands unless the Invocation records a decision that supersedes it. Until then the engine is built and tested, but onboarding continues to expose only the practice summary, and customer-facing maturity levels are gated behind a server-side flag (default off) and recorded as AWAITING APPROVAL. Maturity scoring for non-onboarding assessment sessions is available to the engine with the same flag.
- Determinism: fixed-point or integer arithmetic with specified rounding (no floating-point drift), explicit weights, explicit exclusion of INACTIVE, NOT_APPLICABLE, UNANSWERED and NOT_SURE answers, and a minimum-coverage threshold below which the result is INSUFFICIENT_DATA rather than a number. Every result states what was counted, what was excluded, the coverage, and a plain explanation. Results carry the model version, engine version and snapshot hash. Recomputation from the same snapshot reproduces the same result byte for byte (tested). A new engine or model version produces a new result record and never overwrites an old one.
- Recommendations are deterministic rules with a review status, each linking to the rule id and the answers that triggered it, worded as "suggested consideration, not advice". Maintain traceability Requirement, Question, Answer, Condition, Result, Recommendation. Nothing is invented. Illustrative results in documents are labelled illustrative and are never presented as measured.

WP-10 Frontend integration. Extend GuidedOnboardingWizard through reusable questionnaire components. Do not redesign ONB-3.
- Capabilities: dynamic rendering, conditional questions, contextual "why am I being asked" explanations, save and continue, progress, section navigation, validation, review answers, change previous answers (with a visible notice of any answers that become inactive), and a collapsed, read-only list of skipped questions with reasons.
- The server is authoritative for which questions are applicable. The client may mirror evaluation for responsiveness, but the server revalidates every save and a client cannot save an answer to a non-applicable question.
- Beginner and Professional use the same domain and the same stored answers. The wording variants live in the question definition (plain and professional), each with a semantic equivalence review status. Switching modes never changes a stored answer. Professional adds framework references, mappings, applicability logic, metadata and scoring detail (mappings marked unverified are shown as such). The mode comes from the existing Navigator mechanism.
- Quality: keyboard operable and screen-reader labelled (state the accessibility standard and version targeted and what was tested), all text rendered as text (XSS tests), no raw answer content in logs, analytics or error messages. Free-text fields warn against entering personal data. Provide the existing loading, error, empty and unavailable states, including "questionnaire engine unavailable" when the schema guard reports the tables absent. Frontend type check and production build must pass, and a rendered check at stated viewports is evidence only if you ran it, otherwise NOT_VERIFIED.

WP-11 Questionnaire administration. Authorized administrators create packs, sections, questions, options, conditions, scoring and framework metadata, create versions, submit for review, approve, publish, deprecate and archive. Authorization uses the existing role system and AUTHORIZATION_MATRIX (proposed mapping: author, reviewer, publisher, platform administrator, each distinct and none granted to ordinary tenant users). Platform-owned packs are administered only by platform-level roles. Tenant-authored custom questionnaires are out of scope pending a decision (Provisional). Published versions are not editable (the UI offers "create new version"). Every administrative change is audited with identifiers and no content. The administrative surface is server-enforced and flag-gated, and no UI-only control exists.

WP-12 API and persistence. Extend the existing API conventions and mount only behind the server-side flag and SchemaPresenceGuard. Adapt route names to existing conventions (for example /api/v2/questionnaires and /api/v2/assessments). Capabilities: retrieve packs and versions, start an assessment, retrieve applicable questions, save responses (idempotent, revision-checked), evaluate conditions, retrieve progress, generate snapshots, retrieve summaries and results, manage versions, publish approved versions. Every endpoint enforces authentication, tenant authorization from the verified context (never a client-supplied tenant), RBAC, strict request validation with allowlisted DTOs (mass assignment rejected), version validation, assessment ownership, rate limits, resource limits and audit logging with no content.
- Persistence uses the existing repository pattern with tenant-scoped queries, transactional response writes, an append-only response history (a change adds a revision, never overwrites), immutable published versions, snapshots and results, appropriate indexes (tenant key first), and idempotent operations.
- Migrations: additive proposals only, outside the runner's discovery path, in docs/skanda-onboarding/proposed-migrations/ with placeholder numbers. First prove that the runner cannot discover them and that nothing can apply them to data/skanda.sqlite. State the ordering against the unapplied chain (016, 017, UCME-1D-2, UCME-1E, LIRA, Navigator, AGX, AIG and these). Run the migration protocol on fresh databases outside the repository: DDL and rollback, checksum, atomicity under injected failure, rollback and reapply, full-chain replay (with 017), ordering check. Include the proposed immutability trigger for published versions and snapshots, and PostgreSQL RLS requirements as NOT_VERIFIED (SQLite never stands in for them).
- The authoritative database does not contain these tables. The code must report "unavailable" through SchemaPresenceGuard and never create tables at startup. "Responses are persisted" is therefore VERIFIED on an isolated, migrated database only, and is reported as not live in the authoritative environment.

WP-13 Security hardening. Cross-tenant access, IDOR, broken access control, mass assignment, SQL injection (parameterized queries only, tested with injection payloads in every free field), XSS, malicious definitions, condition evaluation abuse (depth, size, step budget, algorithmic complexity), unauthorized publication, historical response tampering, unauthorized modification after submission, resource exhaustion (large payloads, many options, many sessions, rapid saves), replay and duplicate submissions. Audit events carry identifiers only. Run the canary test: a synthetic canary in free text must appear in none of logs, audit events, error responses, caches or exports other than the response store itself. State plainly what encryption at rest and in transit the platform provides for response data (assessment answers are confidential tenant data).

WP-14 Testing. Unit, integration, security, tenant isolation, regression, failure-mode and persona tests (Section 6), with real commands, exit codes and counts, baseline versus after. Negative tests as numerous as positive. Mocks are labelled mock.

WP-15 Phase gate assessment against Section 8, the final report (Section 9), and a stop.

## 6. TEST REQUIREMENTS

1. Unit: question and answer validation per type, versioning and lifecycle transitions, condition evaluation (truth tables, type rules, depth and budget limits), branching with INACTIVE and restored answers, dependency and cycle detection, publication guards, selection determinism, scoring determinism and fixed-point rounding, completeness, INSUFFICIENT_DATA behaviour, answer reuse.
2. Integration: assessment creation, applicable question retrieval, response persistence and revisions, save and resume, concurrent edits (optimistic lock conflict), idempotent replays, snapshot generation and reproduction, version pinning and carry-forward, administration lifecycle with segregation of duties, ONB-4 snapshot to AssessmentInputSnapshot mapping.
3. Security and tenant isolation: tenant A against tenant B objects and versions, client-supplied tenant fields, IDOR, role escalation (tenant user attempting administration or publication), mass assignment of server-controlled fields, tampering with published versions and historical responses through every path, malicious condition and definition payloads, SQL injection, XSS, resource exhaustion, schema-absent behaviour.
4. Regression: every ONB-3 suite and the baseline from preflight, plus the existing UCME, Navigator and AGX suites that share the provider port or the wizard. Show characterization tests green before and after the ConditionEvaluator changes.
5. Personas (against PERSONA_EXPECTATIONS.md, synthetic data only, fixture approvals only inside test databases and labelled):
   - A: startup founder, 20 employees, ISO 27001. Simple wording, no enterprise-scale questions, no 27701 or 42001 questions.
   - B: healthcare organization, ISO 27001 and ISO 27701. Healthcare discovery and privacy processing questions, shared questions asked once and reused.
   - C: AI company, ISO 42001. AI governance questions and no irrelevant sector questions.
   - D: enterprise with multiple business units and countries. Scoped sessions per unit, country-conditioned questions, no cross-scope answer leakage.
   - E: GRC professional, multiple framework assessments. Professional mode, mappings visible and labelled by verification status, concurrent sessions with reuse and no cross-contamination.

## 7. DOCUMENTATION (docs/skanda-onboarding/)

ONB_4_PHASE_DIRECTIVE.md, ONB_4_GAP_ASSESSMENT.md, ONB_4_EXECUTION_PLAN.md, PERSONA_EXPECTATIONS.md, QUESTIONNAIRE_ARCHITECTURE.md (including the semantic contract), QUESTION_BANK_CATALOG.md (packs, statuses, coverage matrices, content review status), QUESTIONNAIRE_VERSIONING.md, ASSESSMENT_SCORING_MODEL.md, API_CONTRACTS.md, SECURITY_REVIEW.md, TEST_REPORT.md, ONB_4_PHASE_REPORT.md, ONB_4_DEPENDENCY_VERIFICATION.md. Update IMPLEMENTATION_LOG.md, PHASE_STATUS.md, DECISIONS.md and AUTHORIZATION_MATRIX.md by appended, dated entries. New decisions continue the numbering as "Provisional, awaiting approval" with their category: scoring and the DEC-02 supersession; targeted standard editions; platform-owned versus tenant-owned questionnaires; scope model (field versus Program entity); resource limits; role mapping; the provider switch; accessibility standard. Maintain traceability Requirement, Question, Answer, Condition, Result, Recommendation. Reports use a premium corporate, Big-4 consulting style.

## 8. ACCEPTANCE GATE

ONB-4 is COMPLETE (Level 1) only if every item is evidenced:
1. The engine is reusable (a non-onboarding assessment type runs through it in an integration test).
2. Questions render dynamically with conditional branching, INACTIVE retention and restoration.
3. Industry and framework packs load and select correctly as DRAFT, UNREVIEWED seeds, with coverage matrices. No pack is described as complete or approved.
4. Versioning works, published versions are immutable on every path, and in-flight sessions stay pinned.
5. Responses persist, with history and idempotency, on an isolated migrated database.
6. Snapshots and results are reproducible byte for byte.
7. Scoring is deterministic and configurable, the five concepts are separate, and control effectiveness and compliance status return NOT_ASSESSED.
8. Beginner and Professional modes use the same stored answers.
9. Administration works with segregation of duties and audit.
10. Tenant isolation and every security test pass.
11. The frontend type check and build pass, and the ONB-3 regression baseline is intact, with TypeScript reported per file and no new errors.
12. The authoritative database hash and size are unchanged at the start, after every work package and at the end, and no migration, flag change or provisioning occurred.
13. All dependencies, approvals and unresolved decisions are documented, and all evidence has identifiers.
If an item fails, classify the phase BLOCKED or PARTIALLY_COMPLETE and name each failed item. Do not lower a threshold. COMPLETE implies no readiness for customer release: customer exposure additionally needs content review, the DEC-02 decision, migration authorization and the flag decision.

## 9. FINAL REPORT (then STOP)

Architecture assessment; existing functionality reused; new domain components; data model and Entity Reuse Matrix outcome; industry pack catalog; framework pack catalog with coverage matrices and targeted editions; condition evaluation architecture and semantic contract; scoring methodology; API inventory; frontend components; security controls; test results by category with commands, exit codes and counts (baseline versus after); regression results; migration specification and rehearsal results (nothing applied); database integrity (hash before and after); outstanding dependencies and approvals by category; deviations; owner actions "not performed, requires authorization"; independent verification requirements; production readiness assessment (stating what is not ready); next-phase recommendation from verified dependencies. Label each item IMPLEMENTED, TESTED, VERIFIED, BLOCKED or AWAITING APPROVAL. STOP at the ONB-4 phase gate. Do not begin ONB-5A or ONB-5B without formal authorization.

## 10. NON-NEGOTIABLES

1. Same engine for every assessment type. Deterministic rules, no live AI, no executable content in definitions.
2. Nothing is silently deleted or overwritten: skipped questions, inactive answers, historical responses, published versions and snapshots persist.
3. Completeness, maturity, control effectiveness, compliance status and risk exposure are never merged or inferred from one another. Unknown is never zero.
4. No claim of compliance, certification, audit readiness or framework coverage beyond what the coverage matrix and review evidence support.
5. You never set a content review, approval or publication, and never mark a pack reviewed.
6. Tenant identity is never taken from the client, and authorization is enforced at the service layer as well as the route.
7. Never mutate the authoritative database, apply a migration, enable the flag, provision, merge or deploy without separate authorization.

## INVOCATION

Branch confirmation: [branch name | other, with reason]
ONB-3 gate status: [ACCEPTED | ACCEPTED_WITH_CONDITIONS (list) | not stated]
Authoritative database SHA-256 and size: [value | use the ONB-1 report value]
Commit authorization: [none, working tree only | BRANCH-ONLY commits on the branch]
Decisions supplied by me (each: APPROVE | MODIFY with text | DEFER; blank stays Provisional):
  DEC-02 (maturity levels in customer-facing output): [ ]
  Platform-owned versus tenant-authored questionnaires: [ ]
  Scope model (field versus Program entity): [ ]
  Targeted editions per framework: [ ]
  Questionnaire role mapping: [ ]
  Resource limits: [ ]
Named content reviewer for question packs, and licensed or authoritative standard sources I will supply: [text | none]
Public web retrieval for standards and legal references: [allowed | not allowed]
Migration application authorization: [none | identifiers, database path, backup evidence, window]
Named human validator for sign-off: [optional]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
