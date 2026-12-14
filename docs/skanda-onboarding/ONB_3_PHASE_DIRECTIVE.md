# SKANDA ADAPTIVE ONBOARDING – ONB-3 PHASE DIRECTIVE (v2)
# GUIDED ONBOARDING EXPERIENCE AND WIZARD CORE

Directive ID: ONB-3-EXEC-001
Supplements: docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md and ONB_2_PHASE_DIRECTIVE.md (both persisted, SHA-256 recorded). Their standing rules (database protection, migration protocol, git hygiene, truthfulness, credentials and safe execution, approval gates, change authorization, halt conditions, blocked-activity protocol) apply unchanged. If this directive conflicts with them, the more restrictive rule governs and the conflict is logged.
Phase: ONB-3 | Preceded by: ONB-1 (gate reached), ONB-2 (to be verified, Section 2) | Next: ONB-4 (not authorized)
Change authorization default: BRANCH-ONLY on the branch named in the Invocation block. MERGE, STAGING and PRODUCTION are not authorized.

## 0. AUTHORITY AND BOOTSTRAP

1. Persist this directive verbatim as docs/skanda-onboarding/ONB_3_PHASE_DIRECTIVE.md with its SHA-256 and creation time. Do not search earlier transcripts to establish authority. Provenance: "supplied by the user in-session; identity not independently verifiable".
2. Preflight: UTC clock; branch; HEAD; `git status --porcelain`; staged, unstaged and untracked files; SHA-256 and size of data/skanda.sqlite (hash as a file only, never open it, and record any -wal, -shm and -journal siblings). Append a contemporaneous IMPLEMENTATION_LOG entry, and write every later entry at the time of the action.
3. Approvals are only those recorded verbatim in the Invocation block with their source. ONB-1 and ONB-2 recommendations, provisional defaults and your own reports are not approvals. An unapproved decision stays "Provisional, awaiting approval" and reversible work proceeds on the safe default in Section 3.
4. Halt conditions are those in the master directive. Everything else is recorded as a finding and work continues on what can still be done.

## 1. MISSION AND PRODUCT PRINCIPLES

Build the working guided onboarding wizard for organisations without dedicated GRC staff, on top of the ONB-2 domain foundation. Do not restart the architecture, replace the domain engine or create a parallel implementation. The customer experiences business-language simplicity, and the architecture keeps enterprise security, governance and traceability.

Principles, as testable requirements:

1. Declared, not inferred. Everything captured is the organisation's own statement. "Not sure" is UNKNOWN and never "no". Unknown values stay unknown until provided or verified. Nothing is fabricated.
2. Suggestions are not decisions. This phase makes no AI call and no recommendation engine. Predefined, governed descriptions are shown. The customer confirms the profile.
3. Self-reported data never becomes verified fact. A preliminary self-assessment is never presented as an audit or a compliance statement.
4. Entitlements are enforced on the server. An objective the customer selects is separate from a framework the subscription permits.
5. Tenant identity comes only from the verified authentication context.
6. Nothing is exposed prematurely. The wizard is invisible to any tenant for which the server-side flag is off or the schema guard reports the tables absent.

## 2. PHASE 1 – ONB-2 DEPENDENCY VERIFICATION AND AUTHORIZATION MATRIX (documentation only, before any ONB-3 code)

### 2.1 Verify ONB-2 by running, not by reading its report
Names in the brief (OnboardingDomainService, OnboardingStateMachine, SqliteOnboardingRepository, ProvisioningSaga, OnboardingFeatureFlag, SchemaPresenceGuard, EntitlementPort, migration 017) are discovery hints. Report PASS, FAIL or NOT_VERIFIED with an evidence type (EXECUTED with command and exit code, or CODE INSPECTION with file and symbol) for:

1. ONB-2's recorded exit decision, conditions and what it states was left unwired.
2. Each named component exists, its public contract, and the actual transition tables of the three state machines (read them from code and STATE_MACHINES.md, and report any mismatch).
3. What the ProvisioningSaga implements (its real steps), which adapters exist, and what it is wired to. If it is not wired to anything (Decision 10 open), record that and apply Section 8.3.
4. The feature flag: default off, server-side, per tenant or global, and how a test overrides it.
5. SchemaPresenceGuard behaviour on a database without the new tables, and on a fresh database with migration 017 applied (both proven by running).
6. The EntitlementPort source (the entitlement file or service), whether it is read-only, and what server-side enforcement it provides.
7. What migration 017 contains, its ordering against the unapplied chain, and proof that adding or reading it cannot change data/skanda.sqlite (how migrations are discovered and applied).
8. The ONB-2 test results re-run unmodified under the safe execution rules, and the clean-export per-file TypeScript snapshot (state the counting unit) for every file ONB-3 will touch.
9. The authoritative database hash against the ONB-2 end value.

If the domain service, state machines, repositories, saga, flag or guard are absent or untested, ONB-3 implementation is BLOCKED. Write the verification report, state what is missing, and stop. If a defect affects only one ONB-3 activity, block that activity only.

### 2.2 Authorization matrix
Review all 18 decisions (DECISIONS.md) and produce AUTHORIZATION_MATRIX.md giving, for each: ONB-3 relevance; actual status and the source of any approval; whether it needs explicit human approval; whether it can be implemented without a database migration; and whether it blocks production activation. Record the approvals in the Invocation block verbatim. Do not treat a provisional decision as approved.

Output: ONB_3_DEPENDENCY_VERIFICATION.md and AUTHORIZATION_MATRIX.md. Then proceed unless a halt or block applies.

## 3. SCOPE RECONCILIATION AND SAFE DEFAULTS

The brief differs from the master directive's phase plan. Record each resolution as a Provisional decision.

1. Questionnaire stages. The master plan places the questionnaire stages (business, objectives, security) and the UCME-1E question-bank integration in ONB-4. This brief delivers those stages here. Resolution: ONB-3 builds the stages on a `QuestionDefinitionProvider` port with an interim, schema-validated, versioned content pack, labelled "Provisional, pending content review". ONB-4 keeps the UCME-1E bank adapter and the governed-content lifecycle and swaps the provider without rewriting the frontend or domain. Do not extend the legacy in-memory QuestionnaireEngine.
2. Maturity scoring (DEC-02). The brief asks for "deterministic scoring rules" for an "initial maturity profile". The recorded default is no score and no level, and the programme forbids a composite without an approved methodology. Resolution: deliver a practice summary per area, as answer distributions (yes, partially, no, not sure, not applicable) with the labels in Section 5.5. Build the scoring-rule interface disabled. A scoring methodology needs a recorded approval in the Invocation block, and even then the result is labelled "self-reported, indicative", never used for readiness, applicability or any claim.
3. Recommendations. "Not Sure – Help Me Decide", framework recommendations and "initial recommended activities" need the ONB-5A rule engine and the UCME-1E roadmap. ONB-3 records "not sure" as UNKNOWN and shows governed explanatory copy. The launch screen's "initial activities" are a deterministic setup checklist (complete your profile, assign responsibilities, review pending information). They are not compliance activities, and no recommendation is fabricated.
4. Available modules at launch. Read-only list from the EntitlementPort. No activation change (ONB-8) and no module exposure outside the subscription.
5. Professional Mode and advanced configuration. These are ONB-6. ONB-3 offers explanations on demand through the terminology layer, and the Guided path is the only path delivered. Personas C and D (Section 12) therefore receive the Guided path and a pointer to the existing professional modules. Advanced configuration is BLOCKED_BY_DEPENDENCY on ONB-6 and is reported as such.
6. Organisation contact information and business locations are not collected in ONB-3 (data minimisation, and locations belong to ONB-6). The administrator's identity comes from authentication.
7. Duplicated facts. "Operate internationally" is derived from the countries of operation and shown for confirmation. Organisation size band is derived from the employee count with documented banding. Each fact is captured once.
8. Duplicate detection (Stage 2) is within the tenant only (for example a repeated entry). Never check or reveal whether another tenant uses the same organisation name, because that is an existence side channel. Preventing duplicate tenants is a provisioning and commercial concern (Decision 10), handled server-side with a generic error.
9. "Professional illustrations": original lightweight inline vector graphics with alternative text. No third-party assets. The named products in the brief (Linear, Stripe, Vanta, ServiceNow) are qualitative inspiration only. Do not copy any product's layout, assets or branding.
10. Status vocabulary. The brief's IMPLEMENTED, TESTED, VERIFIED, BLOCKED and AWAITING APPROVAL are evidence levels. Define them precisely in the report (Section 15) and map them to the five status labels.

## 4. MANDATORY RESTRICTIONS

Do not apply migration 017, or any migration, to data/skanda.sqlite. Do not open it for writing. Do not enable the production flag (flag changes happen only in test or local configuration, and never in a committed default). Do not bypass SchemaPresenceGuard. Do not modify unrelated legacy security implementations (the dev-mode tenant fallback, the seven direct SDK imports and entitlement storage are tracked findings with their own owners). Do not introduce a direct AI provider path or any AI call. Do not expose incomplete onboarding to existing tenants. Do not execute destructive schema changes. Do not claim production readiness. Do not change existing module behaviour, and if a requirement needs it, stop that activity (approval gate). Use isolated test databases built by replaying the migration chain, stored outside the repository, and a test-harness guard that aborts if a path resolves to the authoritative database.

## 5. FUNCTIONAL SPECIFICATION

Every stage has stable identifiers, completes individually, validates server-side, persists through the ONB-2 repositories, and can be left and resumed. All customer-facing copy is governed content (a versioned copy pack with review status), externalised for localisation, and passes the AGX-1 claims scanner in report-only mode with no flagged claim in the new copy. Navigation shows seven steps (Organization, Business, Objectives, Security, People, Review, Launch) mapped to Stages 2 to 8. Stage 1 precedes them.

### 5.1 Stage 1 – Welcome
Headline and supporting text per the brief (governed copy). Show the organisation name when the tenant record has one, progress, Start (or Resume when a session exists), and an estimate. The estimate is derived from the number of applicable questions and a documented per-question assumption, labelled "estimate", with no fixed marketing figure. The data-handling statement ("secure onboarding indicator") states only facts verified in this phase (for example transport encryption if verified). It never shows a badge implying certification or assurance.

### 5.2 Stage 2 – Organisation profile
Fields: legal organisation name, display name, website, industry, country of incorporation, countries of operation, organisation size (derived band), number of employees, business description, primary business activities, organisation type.

1. Industries, organisation types and activities are governed configuration with stable codes and an "Other" option with free text. Countries are ISO 3166-1 alpha-2 codes from governed configuration. None is hardcoded in a component.
2. Server-side validation: required-field rules, maximum lengths, Unicode normalization, trimming and removal of control characters, website restricted to http and https and normalised, and never fetched by the server (no SSRF surface). Employee count is a bounded integer. Duplicate entries within the submission are rejected. Tenant ownership is verified on every write.
3. Optional fields distinguish "not provided" from "prefer not to say" and UNKNOWN. The business description is stored as the user's words, sanitized, rendered only through output encoding (no raw HTML), and never auto-interpreted into other fields.

### 5.3 Stage 3 – Business understanding
Conversational, data-driven questions from the provider port (Section 6), with the brief's ten questions as proposed content and its conditional follow-ups (cloud providers, personal-information categories, AI usage mode, countries involved). Apply Section 3, item 7 (derive, show for confirmation, do not ask twice). Do not show a question whose condition is false. Answers support yes, no, not sure, not applicable, and free choice or text where the definition allows.

### 5.4 Stage 4 – Compliance objectives
Multi-select objectives (the brief's list, as governed configuration) with a governed plain-language description each (for example the ISO 27001 sentence in the brief, reviewed under the claims policy). No certification guarantee, no "compliant" or "ready" wording. Selection records an objective (interest). It never activates a framework and never implies applicability. For each selected framework-type objective the server consults the EntitlementPort and records "within your plan" or "not in your plan". A framework outside the plan is recorded as interest with neutral informational wording. It is never activated, and no hidden or fear-based copy is used. "Not Sure – Help Me Decide" is recorded as UNKNOWN. DPDP and GDPR descriptions follow the LIRA verification envelope (UNVERIFIED unless a qualified reviewer's verification is recorded) and make no legal-applicability statement.

### 5.5 Stage 5 – Security practices (preliminary self-assessment)
Questions per the brief (documented policies, awareness training, asset inventory, risk assessments, vulnerability assessments, incident response, supplier review, internal audits), each answered yes, partially, no, not sure or not applicable. Output: a practice summary showing each area's declared status and the counts by answer, labelled "Preliminary self-assessment based on your answers. This is not an audit and does not show whether you meet any standard." Not sure and not applicable are excluded from any count of gaps and are shown as such. No score, no level, no percentage labelled maturity, readiness or compliance (Section 3, item 2). The structured result is kept in the data contract in Section 8.4.

### 5.6 Stage 6 – Organisational responsibilities
1. Responsible people are captured as planned assignments: name or label, job title (Founder, Business Owner, IT Manager, Information Security Manager, Compliance Manager, HR Manager, Risk Manager, Internal Auditor, External Consultant, Multiple Department Owners, Not Yet Assigned), department, and the intended Skanda role chosen from the existing role registry. Job titles are descriptive and are not Skanda roles, and no role is invented. "Not Yet Assigned" is valid.
2. Planned assignments carry no authority. Effective authority comes only from the role registry and the existing approval engine. Delegated administration and approval responsibilities are recorded as intent. An administrator cannot grant a role above their own, and tests prove it.
3. Invitations. The wizard may call the existing user-management invitation service when the administrator explicitly requests an invitation. That service generates an in-app token for manual delivery, and ONB-3 sends no email or message to real recipients (approval gate). Invitations are single-use, expiring, rate-limited, bound to the tenant and a maximum role, with enumeration-safe responses. If the existing service cannot be reused without changing its behaviour, record the plan as intent only and stop that activity.
4. Stakeholder emails and names are third-party personal data: collect the minimum, validate and normalise, bound the count, define retention (Decision 13, safe default is no destructive job), and keep them out of logs.
5. A single authorized administrator completes onboarding. The Stage 6 minimum is zero or one assignment.

### 5.7 Stage 7 – Review and confirmation
A consolidated, versioned profile showing: organisation information, business activities, operating countries, objectives (with the entitlement note), practice summary, responsibilities and outstanding information. Every item carries a visible provenance label: CUSTOMER_DECLARED, CUSTOMER_CONFIRMED, SYSTEM_DERIVED (size band, derived international operation) or UNKNOWN. No rule-based or AI suggestion is shown in ONB-3. Edit, Save Draft, Confirm and Return Later work against the state machine. Confirming creates an immutable profile version snapshot recording user ID, tenant ID, timestamp, version, a diff against the previous version, and the approval basis. A single-person confirmation records "single-person approval, no independent review" (DEC-06). When the tenant's approval policy requires independent approval, the server rejects a confirmation by the same user who last edited, and tests cover both cases. Editing after confirmation creates a new version that requires re-confirmation before provisioning, and provisioning always uses the pinned confirmed version.

### 5.8 Stage 8 – Workspace launch
Use the existing ProvisioningSaga and add no provisioning logic. Show provisioning progress, then, only after the job is COMPLETED and verified, "Your Skanda workspace is ready" with: profile completion, selected objectives, the setup checklist (Section 3, item 3), pending information, assigned responsibilities and the read-only list of modules the subscription includes. The customer never receives access to a module outside entitlement, and the server enforces it on every request. A failed or in-progress job shows an honest state with a retry that is idempotent and resumable. Never show "ready" for an incomplete or unverified provisioning.

## 6. QUESTIONNAIRE PROVIDER AND CONDITION ENGINE

1. A `QuestionDefinitionProvider` port returns versioned question definitions (identifier, stage, text key, answer type, options, required rule, condition, help key). The interim `PackQuestionProvider` reads a schema-validated, version-controlled content pack. The same port is later implemented by the UCME-1E bank adapter (ONB-4).
2. Conditions use a restricted declarative grammar with no `eval` and no arbitrary code. Evaluation is a pure, deterministic function. CI-run validation proves the condition graph has no cycles, no unreachable question and no unknown references, and that every referenced option exists.
3. The server is authoritative. It evaluates applicability on every write and on stage completion, rejects answers for non-applicable questions, and requires answers for applicable required ones. The client evaluates only for responsiveness.
4. When a parent answer changes and makes follow-ups inapplicable, their answers are retained but inactive (excluded from the profile and from counts, and restored if the parent returns), never silently deleted.
5. Responses are versioned and carry source, time and actor. Question text is localised by key. The brief's wording is proposed content, and real content comes from approved packs. Tests use fictional SYNTHETIC question packs.
6. Reusable frontend components render any definition (single choice, multiple choice, text, country picker, tri-state answers). No questionnaire is hardcoded into one component.

## 7. STATE MACHINE MAPPING

Use the ONB-2 state machine exactly as built. Do not change it, and any needed change is a gated change to ONB-2. Produce a design note in the verification report mapping UI actions to transitions: session creation, stage completion (including the ASSESSMENT_PENDING skip rule), return to an earlier stage, Save Draft, Confirm (REVIEW_REQUIRED to APPROVAL_PENDING and APPROVED as the transition table allows), provision, and restart with authorization. Tests prove that out-of-order stage completion, confirming with required stages incomplete, provisioning before confirmation, and tampering with version or state are rejected.

## 8. API, PERSISTENCE AND PROVISIONING

### 8.1 API
The paths in the brief are logical targets. Inspect the existing routing, middleware, naming and error conventions and the legacy /api/onboarding routes (avoid collisions and catch-all conflicts), then adapt, adding no duplicate routes. Targets: create session; get current session; get session; patch profile; put responses; complete stage; review summary; confirm; provision. Add read endpoints the frontend needs, namely question definitions and applicability for a stage (server-evaluated), and governed configuration catalogues (industries, countries, organisation types, objective descriptions, the entitlement note). Publish an endpoint inventory (method, path, policy, state transition, audit event).

Every route: authenticates, derives tenant and actor from the verified context (never from the client), enforces server-side RBAC and ABAC through the existing PolicyRegistry (the permission is taken from the ROLE_AND_PERMISSION_MATRIX), verifies ownership, validates DTOs with an allowlist (state, version, approver, entitlement, provenance, completed stages and tenant fields supplied by the client are rejected), uses optimistic concurrency (If-Match or version) with a clear conflict response, requires an Idempotency-Key on session creation, confirm and provision, validates the state transition, applies rate limiting to writes and provisioning, writes an audit event in the same transaction as the change, and returns structured errors (validation, not-found for cross-tenant, forbidden, conflict, state violation, precondition failed, feature unavailable). Output is encoded and no free text is reflected as HTML. CSRF protection applies if the existing session mechanism uses cookies (state which mechanism is in use). A tenant with the flag off, or a database without the tables, gets a not-available response indistinguishable from a missing route and no information about the feature.

### 8.2 Persistence
Use the ONB-2 repositories and add none. Persist the session, profile, responses, completed stages, current stage, profile versions, review and approval history and timestamps, with tenant-scoped queries, optimistic locking, transactional writes and idempotent writes, and recovery after an application restart (prove it by restarting the service against the same file-backed test database). Migration 017 is applied only to isolated test databases built by replaying the chain. Document the deployment dependency (the migration must be authorized and applied before the wizard can work) and never apply it.

### 8.3 Provisioning integration
The provision endpoint calls the existing saga with the pinned confirmed version and the Idempotency-Key. If ONB-2 left the saga unwired (Decision 10 open), the endpoint returns a safe "provisioning is not available yet" response and the wizard shows the launch step as BLOCKED_BY_DEPENDENCY. All saga behaviour is then tested with the ONB-2 test adapters. Never wire the saga to existing tenant provisioning without approval. Tests prove that duplicate and concurrent requests with the same key produce one job, that a different key for the same confirmed version returns the existing job and not a second one, and that retry after failure resumes.

### 8.4 Data contract for future AI (no AI in this phase)
Define a versioned, structured `AssessmentInputSnapshot` (declared facts with provenance, practice summary, objectives, derived fields, with no free text beyond what a later decision allows) so ONB-5A and ONB-5B can read the confirmed profile without changes to the domain or the frontend. It is a contract and a test only. It makes no call and returns no recommendation, no confidence value and no mock AI output.

## 9. FRONTEND, UX AND ACCESSIBILITY

1. First inspect the existing design system, tokens, Premium components, onboarding components, terminology components (the dual-term components) and localisation. Reuse them, and create a new component only when none fits, with the reuse check recorded. No new theme, no duplicate components, no hardcoded dimensions that break responsiveness.
2. Visual direction: premium, clean, minimal, strong hierarchy, consistent spacing, subtle motion that respects reduced-motion, light and dark parity, desktop, tablet and mobile. No overlapping icons, clipped text, horizontal overflow, crowded layouts, unnecessary gradients or technical terms without explanation.
3. Interaction: Save and Continue, Previous, Continue Later, inline validation, dynamic questions, contextual explanations (through the terminology layer, with the standard term available on demand), loading, error recovery and completion indicators. Technical GRC terms appear only when the user asks for an explanation (or in Professional Mode, which arrives in ONB-6). Terminology pairs without recorded expert approval follow the AGX-1 rule (professional term in production, marked beginner phrasing only in development and QA), and the wizard's copy follows its own review status. The flag stays off in production, so unreviewed copy cannot reach customers.
4. Autosave and recovery: debounced autosave to the server with the current version, visible saving, saved and failed states, conflict handling when another tab or user changed the data, recovery after refresh and session expiry (re-authenticate, then restore from the server), and no sensitive answers in browser storage (localStorage is at most a non-authoritative, non-sensitive cache).
5. States: loading, empty, error, forbidden, unavailable (flag off, schema absent, saga unwired), conflict, saving, partially localised.
6. Localisation: externalise every string, use the existing architecture and valid BCP 47 tags, include a pseudo-locale test for long text, and report translation completeness per locale with its denominator. Do not assume any locale is complete.
7. Accessibility, WCAG 2.2 AA: keyboard-complete flow, focus moved to the new step heading on navigation, `aria-current` on the current step, labelled controls with appropriate `autocomplete` tokens, error identification and association, no redundant re-entry (SC 3.3.7), adequate target size, focus not obscured, live-region announcements for autosave and validation, text scaling, contrast and reduced motion. Use existing automated accessibility tooling where it exists and manual review otherwise (new tooling is an approval gate).
8. Layout verification: measured bounding-box assertions at defined widths (320, 768, 1024 and 1440 pixels) for no overlap, clipping or horizontal overflow, using existing browser-test tooling. If none exists, request approval and report layout as NOT_VERIFIED meanwhile. Usability is evaluated by heuristic review and scripted walk-throughs only, and each report states that user testing has not occurred.

## 10. SECURITY AND PRIVACY

Reuse RequestContext, PolicyRegistry, AuditLedger, UnitOfWork, DtoSerializer and the existing patterns. No weakening of any existing control to make the flow work. No sensitive data in logs or telemetry (description text, stakeholder names and emails never logged). Audit events for: session creation, stage completion, profile and response changes (identifiers and field names only), objective selection, entitlement outcomes, responsibility changes, invitation requests, confirmation, provisioning transitions and denials. Include a role and permission matrix update, tenant-spoofing and IDOR tests on every endpoint, a static tenant-predicate check, and output-encoding tests with XSS payloads in every free-text field. PostgreSQL row-level security remains unverified, and application-level isolation is tested on SQLite and labelled as such.

## 11. TESTING (red then green, negative tests as numerous as positive, synthetic data only)

- Unit: questionnaire validation, condition evaluation (including graph validation), profile validation and normalisation, stage completion, state transitions through the domain service, practice-summary generation (including exclusion of not sure and not applicable), review and confirmation, entitlement notes, error handling.
- Integration (file-backed SQLite built by replaying the chain with migration 017): session creation, profile and response persistence, save and resume, restart recovery, optimistic concurrency conflict, review workflow, provisioning integration, flag on and off, schema guard with and without the tables.
- Security: Tenant A cannot read or write Tenant B sessions (not-found semantics, no existence leak); unauthorized users cannot modify profiles; the same user cannot confirm their own work where independent approval is required, and single-person confirmation is labelled where it is permitted; a user cannot select an objective into activation or bypass entitlement (including client-supplied entitlement fields); no state-transition bypass (out-of-order completion, confirm with missing stages, provision before confirmation, tampered version); expired authentication is rejected and expired onboarding sessions behave per the recorded policy; duplicate and concurrent provisioning create one job; flag-disabled tenants receive not-available responses; mass assignment of server-controlled fields rejected; SQL injection through every text field; oversized and malformed payloads; rate limiting; no content in log capture (canary test); audit events written in the same transaction (a rolled-back change leaves none).
- UI: component tests for each stage and the questionnaire components, accessibility checks, keyboard-only completion of a whole journey, pseudo-locale rendering, state coverage, light and dark, layout assertions where tooling exists.
- Personas, as scripted walk-throughs through the API and the UI with synthetic data. A: founder, 20 employees, ISO 27001. B: IT manager, 150 employees, ISO 27001 and SOC 2 (with entitled and not-entitled variants). C: GRC manager, 1,000 employees, existing programme. D: enterprise administrator, 5,000 employees, several countries and objectives. A and B complete the Guided path end to end. C and D complete it with correct persistence of scale and multiple objectives, and their need for advanced configuration is reported BLOCKED_BY_DEPENDENCY on ONB-6. State plainly that scripted walk-throughs do not prove a good experience for real users.
- Regression: the ONB-2 suites, plus the existing onboarding, billing and entitlement, authentication, tenant isolation, questionnaire, AI gateway and audit suites, unmodified and passing. The legacy onboarding flow is unchanged. Run the existing frontend build and the claims scanner on the new copy (report-only) and report both.
- TypeScript: per-file comparison against the clean-export snapshot. No modified file gains an error, no new file has any, no suppressions, no loosening, and a compiler exit of 1 is never reported as success. Run the frontend type check and build and report them separately.
- No network egress (network guard asserted), no AI call, no real email.

## 12. WORK PACKAGES (the brief's twelve phases; each closes with tests, documentation and a log entry before the next)

WP-1 dependency verification and authorization matrix (Section 2). WP-2 frontend shell, navigation, state and autosave plumbing, flag and guard handling. WP-3 organisation profile. WP-4 business discovery questionnaire and the provider port. WP-5 objectives. WP-6 practice summary. WP-7 responsibilities. WP-8 review and confirmation. WP-9 launch and provisioning integration. WP-10 API integration and persistence verification. WP-11 security testing. WP-12 regression and persona testing.

If a work package is blocked by an approval or dependency, implement the independent parts, record the blocker, and continue. One logical change per commit, and stage exact paths only. Commits happen only if the Invocation block authorizes them, otherwise write to the working tree and do not stage. Tag the gate if commits are authorized. Never commit scratch scripts, database files or secrets.

## 13. DOCUMENTATION

Maintain, under docs/skanda-onboarding/ only: ONB_3_PHASE_REPORT.md, ONB_3_DEPENDENCY_VERIFICATION.md, AUTHORIZATION_MATRIX.md, IMPLEMENTATION_LOG.md (append-only), PHASE_STATUS.md and DECISIONS.md (dated appended entries), TEST_REPORT.md, API_CONTRACTS.md (endpoint inventory), UX_SPECIFICATION.md and ROLE_AND_PERMISSION_MATRIX.md updates, and the copy pack with its review status. Do not modify unrelated project documentation. Update the master onboarding status accurately.

## 14. ACCEPTANCE CRITERIA (each needs evidence and a status label; a criterion that depends on an unavailable prerequisite is BLOCKED_BY_DEPENDENCY with the blocker named, never marked complete)

1. A non-technical user can start onboarding (flag on, tables present, test environment).
2. The organisation profile is created with server-side validation and normalisation.
3. Business questions and conditional questions work, with server-authoritative applicability.
4. Objectives can be selected, entitlement is separate from selection, and nothing is activated.
5. The practice summary works, is labelled a preliminary self-assessment, and contains no score or level.
6. Responsibilities can be configured as intent, and no authority or role is granted by the wizard.
7. Review shows provenance labels, and confirmation creates an immutable version with the approval basis.
8. Save, resume and restart recovery work, with conflict handling.
9. All data is persisted through the ONB-2 repositories, and tenant isolation is verified at the application layer (PostgreSQL status disclosed).
10. The ONB-2 state machine is respected and every bypass is rejected.
11. Provisioning uses the existing saga and is idempotent and resumable (launch BLOCKED_BY_DEPENDENCY if the saga is unwired).
12. The customer sees only modules within the subscription, enforced on the server.
13. Feature-flag-off tenants and databases without the tables cannot reach the wizard.
14. No AI call, no fabricated recommendation and no fake confidence value exists anywhere.
15. Layouts have no overlap, clipping or horizontal overflow at the tested widths (or NOT_VERIFIED where tooling is absent), and accessibility is reported honestly.
16. Automated tests pass, TypeScript is reported per file, and the existing functionality and legacy onboarding are intact.
17. The authoritative database is unchanged (checksum proof), and migration 017 was not applied to it.
18. Documentation reflects the actual implementation.

## 15. PHASE REPORT (then STOP)

IMPLEMENTED; FILES CHANGED (exact paths); FRONTEND COMPONENTS (new and reused); BACKEND SERVICES; API INVENTORY; DATABASE (migration 017 dependency, rehearsal results, authoritative-database hash before and after, and the statement that nothing was applied); SECURITY CONTROLS AND TESTS; TEST RESULTS (exact commands, real exit codes and counts by category, baseline versus after, frontend build, TypeScript per-file delta, scanner result); REGRESSION RESULTS; PERSONA RESULTS (with the stated limits); STATUS TABLE; KNOWN LIMITATIONS; OUTSTANDING DEPENDENCIES; PRODUCTION DEPLOYMENT REQUIREMENTS (migration authorization, flag rollout, copy review, entitlement source, saga wiring, Decision 10); ROLLBACK (flag off, branch revert); DECISIONS AND AUTHORIZATIONS AWAITING ME; NEXT PHASE RECOMMENDATION from verified dependencies. Include UTC times, commit range and tag if authorized. Then STOP. Do not begin ONB-4.

Evidence levels used in the report: IMPLEMENTED means the code exists on the branch. TESTED means the named automated tests were executed and finished with exit 0. VERIFIED means confirmed by an additional independent method (for example a measured layout assertion, a running-service request against a disposable environment, or a clean-export compiler run). BLOCKED means BLOCKED_BY_DEPENDENCY with the blocker named. AWAITING APPROVAL means stopped at a named gate. Map each to the five status labels (Implemented and verified / Implemented, not fully verified / Partially implemented / Not implemented / Blocked by external dependency). Never mark an untested feature as complete.

## 16. NON-NEGOTIABLES

1. No AI call, no direct provider path, and no fabricated recommendation, score, confidence value or sample data.
2. Declared data stays declared. No compliance, readiness, certification or maturity claim is generated, and unknown stays unknown.
3. Tenant identity is never taken from the client. Authorization and entitlements are enforced on the server.
4. The wizard exists only behind the server-side flag and the schema guard, and the flag is never enabled in a committed default.
5. Never apply a migration to the authoritative database, overwrite developer work, merge, deploy or send messages to real recipients without separate authorization.
6. Reuse the ONB-2 foundation. No parallel domain, repository, saga, state machine, questionnaire system or design system.

## INVOCATION

Branch for ONB-3 work: [name]
Commit authorization: [none, working tree only | BRANCH-ONLY commits on the branch above]
Decision approvals supplied by me (each: APPROVE | MODIFY with text | DEFER; blank stays Provisional):
  Scope reconciliation items 1 to 10 in Section 3: [ ]
  DEC-02 practice summary and no maturity score (or an approved scoring methodology, with text): [ ]
  DEC-06 single-person approval label: [ ]
  DEC-09 three state machines: [ ]
  DEC-10 provisioning idempotency key source and whether to wire the saga: [ ]
  DEC-13 retention for onboarding data and stakeholder details: [ ]
  DEC-14 rollout flag, default off: [ ]
  Others (list): [ ]
Onboarding session expiry policy (inactivity period, or none): [text]
Test and browser tooling available (end-to-end, accessibility, layout): [list | none]
Migration application authorization: [none | migration identifiers, database path, backup evidence, window]
Copy owner and reviewers named: [optional]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
