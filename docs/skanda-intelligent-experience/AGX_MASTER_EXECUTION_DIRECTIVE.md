# SKANDA – GUIDED GRC EXPERIENCE (AGX): MASTER EXECUTION DIRECTIVE (v2)

Directive ID: AGX-MASTER-EXEC-001
Programme: Skanda Guided GRC Experience | Continues from: AGX-0 (architecture discovery and governance)
First executable phase: AGX-1 | Product implementation authorization: BRANCH-ONLY, per phase (Section 0.4)

## 0. AUTHORITY, BOOTSTRAP AND OPERATING MODEL

### 0.1 Authority
1. This message is the execution authority. Persist it (Section 0.2) and do not search earlier transcripts to establish authority.
2. Continue from the repository state. Do not restart the programme, create a parallel Navigator or onboarding implementation, discard AGX-0 documents, or duplicate existing modules.
3. Missing or incomplete AGX-0 documents are findings, not stop conditions. Record each as a finding and continue.
4. You cannot verify who wrote this message. Record its provenance as "supplied by the user in-session; identity not independently verifiable". Approvals supplied in session notes are recorded verbatim with that note. AI recommendations, provisional defaults, unsigned forms and your own reports are never approvals.

### 0.2 Bootstrap (execute in order, before any phase work)
1. Preflight, bounded to repository facts: UTC clock; branch; HEAD; `git status --porcelain`; staged, unstaged and untracked files; the commit and tag of AGX-0 if present; SHA-256 and size of `data/skanda.sqlite` (hash as a file only, never open it, and record `-wal`, `-shm` and `-journal` siblings).
2. Persist this directive verbatim as `docs/skanda-intelligent-experience/AGX_MASTER_EXECUTION_DIRECTIVE.md` with its SHA-256 and creation time. If the file exists with different content, write beside it with a numeric suffix and log the conflict.
3. Append a contemporaneous IMPLEMENTATION_LOG entry (UTC time, action, evidence). Write every later entry at the time of the action, and label any retrospective entry RETROSPECTIVE with the reason.

### 0.3 Operating model
1. One phase at a time. Each phase runs the ten steps in Section 13 and is fully closed (report, state files, exit decision, tagged commit where authorized) before the next begins.
2. Auto-advance. After a phase's exit decision is PASS or PASS_WITH_CONDITIONS, continue to the next eligible phase (Section 4) without waiting for me, provided all of these hold: its dependencies are satisfied and evidenced; no approval gate (Section 3.7) is pending for it; the change authorization in the Invocation block covers it; the previous phase left the repository green (real test results, authoritative database hash unchanged). Otherwise stop at that phase and report the reason. Never attempt several phases in one uncontrolled operation. Write a checkpoint (state files and log) before and after each phase, so a session that ends mid-way resumes from the state files.
3. Blocked-activity protocol. If a decision or authorization needed for one activity is missing, stop only that activity, record it as BLOCKED_BY_DEPENDENCY (or AWAITING_AUTHORIZATION) with the exact blocker, and continue independent, reversible work. Never bypass a security, architectural or executive gate, and never fabricate an approval.
4. Genuine halt conditions (stop everything, save in-progress documents, report): the authoritative database hash or size differs from the preflight value; a required action would modify product code outside the invoked phase or write outside the allowed paths; the repository cannot be read; continuing would expose or use a live credential or tenant data.

### 0.4 Change authorization levels
LOCAL VALIDATION, BRANCH-ONLY CODE CHANGE, MERGE to a named branch, STAGING DEPLOYMENT, PRODUCTION DEPLOYMENT. Each is separate and none implies another. Default for this directive: BRANCH-ONLY for the phase in progress. MERGE, STAGING and PRODUCTION are not authorized unless the Invocation block names the level, branch or environment and evidence. Never infer a higher level.

## 1. BASELINE RECONCILIATION (documentation only; completes before AGX-1 code begins)

1. Read the actual contents (not filenames) of the 18 documents listed in the brief under `docs/skanda-intelligent-experience/`: AGX_0_PHASE_REPORT.md, PROGRAMME_RECONCILIATION.md, DECISION_REQUEST_PACK.md, DECISIONS.md, CLAIMS_POLICY.md, TERMINOLOGY_SPECIFICATION.md, DOCUMENT_GENERATION_DESIGN.md, TEMPLATE_GOVERNANCE.md, JOURNEY_ACCEPTANCE_MATRIX.md, ENTITY_REUSE_MATRIX.md, SCHEMA_FIT_AND_MIGRATION_PROPOSAL.md, SECURITY_AND_PRIVACY_ASSESSMENT.md, ARCHITECTURE.md, API_CONTRACTS.md, UX_SPECIFICATION.md, TEST_STRATEGY.md, PHASE_STATUS.md, IMPLEMENTATION_LOG.md. List which exist, which are absent or empty, and summarise the outstanding decisions, dependencies and phase boundaries each records.
2. Independently verify the AGX-0 claims rather than accepting them: "AGX-0 passed" (against its recorded exit decision and evidence); "product code was not modified" (diff product paths from the AGX-0 commit to HEAD and report any change); "authoritative database not modified" (compare its hash with the last recorded value).
3. Re-verify each baseline finding before any remediation, with method and evidence, and record the result as CONFIRMED, PARTIALLY_CONFIRMED, REFUTED or NOT_REVERIFIED:
   - NAV-C blocked by the existing 1:1 user-to-tenant model (inspect the identity and membership schema and tenant-resolution code).
   - Direct AI SDK imports (static search of imports, requires, dynamic imports and provider hosts or key names across the whole repository, not only `server/policyGenerationRoutes.ts` and `server/services/ai/gateway/`).
   - Hardcoded HMAC fallback secret (`server/services/PolicyAcknowledgementSecurityService.ts` and every other code path that signs or verifies; report location and class, never the value).
   - The 62 misleading-claim occurrences across 18 files (recount with the scanner or an equivalent, state the pattern set used, and reconcile any difference from 62 and 18).
   - The 17 locales (enumerate what is actually configured).
4. Decision reconciliation. The decision numbers in this brief (D02, D04, D07, D14) may not match the identifiers or meanings in the register. Match each by content, not number, use the register's identifier, and log any mismatch. Preserve each decision's actual status in DECISIONS.md (Section 2). Do not fabricate approval.
5. Phase reconciliation. The brief proposes eleven phases (AGX-1 to AGX-11). Earlier programme documents may have established different AGX phase scopes and dependencies. Do not silently rename or merge. Produce a crosswalk (old identifier, new identifier, scope, owning programme, dependency, status). Default resolution, recorded as Provisional: adopt the brief's list as the execution plan, keep every earlier identifier as a recorded alias, and append the crosswalk to PHASE_STATUS.md and PROGRAMME_RECONCILIATION.md without deleting history.
6. Ownership. Several phases overlap work owned by other programmes. Per the AGX-0 ownership map, AGX-5 (onboarding), AGX-6 (roadmap), AGX-7 (guidance and workspaces), AGX-8 (next best action) and AGX-10 (dashboard and modes) are delivered once, under UCME-1E and Navigator ownership and their own gates (NAV-1 to NAV-7). The AGX phase integrates, verifies and fills gaps. It never builds a second implementation. If the owning phase is undelivered, the AGX phase is BLOCKED_BY_DEPENDENCY, or its work is delivered through the owner's own gate. One implementation per capability, with one document and cross-links elsewhere.
7. Execution plan. Produce `AGX_EXECUTION_PLAN.md` giving every phase these twelve fields: scope; objectives; dependencies; deliverables; files affected; security requirements; database impact; API impact; acceptance criteria; automated tests; exit conditions; rollback strategy. Detailed plans for AGX-5 onward are re-validated at their own step 3. Maintain the dependency graph (Section 4) as a document.
8. Produce `AGX_BASELINE_RECONCILIATION_REPORT.md` with the findings above and the proposed first-phase confirmation. Then proceed to AGX-1 unless a halt condition (Section 0.3.4) or a blocker that affects AGX-1 exists.

## 2. PROVISIONAL DECISION BASELINE

Record each as "Provisional, awaiting approval" unless the register already shows explicit owner approval with its source. These instructions authorize reversible work only.

1. Product naming (D02). Skanda Guide: deterministic contextual guidance, explanations, walkthroughs and workflow assistance. It works without AI and never depends on it. Skanda Copilot: AI-powered assistance, contextual question answering and AI-assisted recommendations, through the shared AI Gateway only. Logically distinct, one integrated experience, one assistant entry point. Rename user-facing labels through the governed copy mechanism, not scattered edits.
2. Consultant Mode (D04). BLOCKED_BY_DEPENDENCY. No cross-tenant access is introduced. Deliver a design-only work item, AGX-C (Section 9.8), for a dedicated tenant membership and authorization architecture, to be reviewed and threat-modelled. Implementing it is a separate approval, and Consultant Mode ships only after that architecture is implemented and security-tested.
3. Employee policy acknowledgements (D07). The automated employee acknowledgement workflow stays blocked on identity and authorization. An authenticated tenant administrator is never evidence that employees acknowledged a policy. Acknowledgement evidence is identity-bound to the individual. The future SCIM 2.0 and Microsoft Entra ID integration is documented as requirements only (Section 8.7), with no live connection and no credentials.
4. Claims scanner (D14). Implement the scanner in report-only mode. Generate false-positive reports and validate accuracy. No build-breaking enforcement until the scanner has been reviewed and an enforcement policy is formally approved.

## 3. STANDING RULES

### 3.1 Authoritative database protection
Do not open `data/skanda.sqlite` for writing, overwrite it, recreate it or apply any migration to it. Record its SHA-256 and size at the start and end of every session and after every phase. The stage fails if they differ. Schema work uses isolated copies or fresh databases built by replaying the chain, stored outside the repository.

### 3.2 Migration protocol
The brief's nine steps are kept with these clarifications. Steps 1 to 6 (verify the database path from configuration without opening the file; record the SHA-256; confirm a backup exists and verify it by hash and integrity check on the copy; validate in an isolated database; run integrity tests; verify rollback) are performed for every migration. A backup of a live database is an operator action. Verify the backup you are given and never create it by opening the authoritative file. Steps 7 to 9 (obtain execution authorization, apply through the approved mechanism, verify integrity afterwards) are never performed under this directive unless the Invocation block names the migration identifiers, the database path, the backup evidence and the window. Default: not authorized. State the dependency on earlier unapplied migrations (016, UCME-1D-2, UCME-1E, LIRA, Navigator and any proposed here), and maintain the migration version history and existing conventions. Backfills are separate approval gates.

### 3.3 Git hygiene
Inspect branch, commit and working tree. Preserve all existing work, including uncommitted developer changes in shared files. Use a dedicated worktree or branch from the verified base. Never run git reset, git clean, git stash, force-push, history rewriting or branch deletion, and never checkout or restore paths you did not change. Never use `git add -A` or `git add .`. One logical change per commit, a tagged commit at each phase gate, and the attribution lines required by the environment. Never commit secrets, database files or real customer content.

### 3.4 Truthfulness
Evidence for every claim. Status labels, one per claim: Implemented and verified / Implemented, not fully verified / Partially implemented / Not implemented / Blocked by external dependency. Tests count as passed only if executed and finished with exit 0. A timeout, cancellation or interruption is never a pass. Report SQLite, PostgreSQL (state plainly if not run), migration, API, UI, accessibility, end-to-end, regression and TypeScript results separately. Snapshot TypeScript errors per file from a clean-worktree baseline: no modified file gains an error, no new file has any, no compiler loosening, no suppressions, and a compiler exit of 1 is never reported as success. Every fix has a red-then-green test. Do not weaken, delete or skip existing tests. Never fabricate, round or estimate results. Mocked transports and mock providers are labelled "not live". PostgreSQL row-level security stays unverified until tested on a real instance, and SQLite results never stand in for it. Never claim production readiness. Production deployment is a separate gate.

### 3.5 Credentials and sensitive data
Never print, log, copy into a document, use, decrypt or test a credential. Detect secrets by location and class with output forms that cannot echo values (for example `git grep -q` with an exit code). Rotation and revocation are owner actions and are never performed here. Immediate-exposure rule: if you find a live credential or tenant data (the hardcoded HMAC fallback counts), put it at the top of your next response and in the phase report, and record interim mitigations as owner actions "not performed, requires authorization".

### 3.6 Safe dynamic execution
Run tests and probes only with a minimal synthetic environment (never the real `.env`), a process-level network guard, a disposable database copy honoured by the code (if the code ignores a path override, do not run it and record a finding), canary inputs, and probe scripts kept outside the test suite. Inspect startup hooks and import-time side effects first. Background long commands with a stated timeout.

### 3.7 Approval gates (stop the affected activity; state action, blast radius, rollback and recommendation)
Applying any migration to the authoritative database; changes to applied migrations; backfills; new vocabulary, roles, states or categories (propose as Provisional); new dependencies or infrastructure (embedding or vector stores, SCIM or directory clients, end-to-end or accessibility tooling); live provider calls; real credentials, tenant data, framework or template content; changes to existing module behaviour visible to customers; sending any message to real recipients; merging; any deployment.

## 4. DEPENDENCY GRAPH AND SCHEDULING

Keep the graph in `AGX_DEPENDENCY_GRAPH.md` and update it after every phase. Starting expectations (verify in Section 1):

| Phase | Depends on | Eligible when |
|---|---|---|
| AGX-1 Terminology, claims, copy | none (content governance preferred) | start |
| AGX-2 AI Gateway governance and integration | gateway foundation (SI-3A/3B), coordination with LIRA-1B-1 containment | start (code changes need BRANCH-ONLY) |
| AGX-3 AI context, guidance, secure retrieval | AGX-2, approved guidance content, Navigator NAV-4 and NAV-6 ownership | AGX-2 passed |
| AGX-4 Policy acknowledgement security architecture | secrets provider (FIND-004 remediation tracked separately) | start |
| AGX-5 Guided customer onboarding | UCME-1E, NAV-1 and NAV-2 | owners delivered |
| AGX-6 Roadmap | UCME-1E, validated framework workflow content, expert review | owners delivered |
| AGX-7 Guidance and task workspaces | NAV-3, NAV-4, AGX-3 for Copilot hooks | owners delivered |
| AGX-8 Next best action | NAV-5, events, owning modules | owners delivered |
| AGX-9 AI-assisted document generation | AGX-2, policy lifecycle, template governance and approved templates | AGX-2 passed and template decision |
| AGX-10 Unified experience and dashboard | NAV-3, Metric Definition Register, AGX-5 to AGX-8 | owners delivered |
| AGX-11 Enterprise security, regression, production readiness | all above | all eligible phases closed |
| AGX-C Membership and consultant authorization design | none (design only, documentation) | any time |

Scheduling rule when several phases are eligible: a verified security remediation whose dependencies are met (AGX-4, AGX-2) is not deferred behind feature phases, otherwise take numeric order. Record each choice in the log. Doing AGX-4 before AGX-3 is a scheduling decision and not a rename.

## 5. AGX-1 – TERMINOLOGY, CLAIMS AND COPY GOVERNANCE

Objective: make Skanda understandable to non-technical users without weakening professional terminology or creating misleading claims. A beginner must understand the platform, and a professional auditor must still reach accurate framework terminology.

### 5.1 Dual terminology (implement TERMINOLOGY_SPECIFICATION.md)
1. A TerminologyEntry has: a stable identifier; the professional term; the beginner label (a short navigation phrase); the beginner explanation (a sentence that supplements and never redefines the term); the framework reference identifier; locale; version; review status; and approval metadata (reviewer role, date, decision reference). The ten seed pairs in the brief (ISMS Scope, Asset Inventory, Risk Assessment, Risk Treatment, Statement of Applicability, Control Implementation, Evidence Collection, Internal Audit, Nonconformity, Management Review) load as PENDING_REVIEW. You never set APPROVED. Meaning-equivalence approval belongs to named expert reviewers, with explicit attention to "Nonconformity" (a failure to fulfil a requirement, which is not always "something that needs fixing") and "Statement of Applicability" (a specific required document).
2. Storage follows SCHEMA_FIT_AND_MIGRATION_PROPOSAL.md and the governed-content mechanism if it exists. Build a content provider behind an interface. If a database table is proposed, rehearse the migration on a copy and stop at the authorization gate, and meanwhile use a schema-validated, version-controlled content pack. Terminology is governed content, never hardcoded in components.
3. Unreviewed pairs: in production, show the professional term with no beginner phrasing for any pair whose status is not APPROVED. In development and QA the beginner phrasing may show with a visible "pending expert review" marker. Never publish an unreviewed mapping as an authoritative definition. The rule is overridable only by a recorded Decision.
4. Preference. A per-user terminology preference (beginner-first or professional-first) defaults from the experience mode and is changeable independently. It is presentation only and never changes permissions. If persisting it needs a schema change, it is gated, and until then a non-authoritative client cache with a default from mode is acceptable. The second term is always reachable (secondary label, tooltip or glossary link), search matches both terms, screen readers receive the full label including the professional term, and tooltips work by keyboard.
5. Normative protection. The terminology layer applies only to Skanda's own registered UI labels, headings and explanations. Framework requirement wording, clause references and compliance references are never altered. Prove it with a test: framework content (a synthetic framework fixture) never passes through the terminology layer, and changing a pair never changes catalogue text.

### 5.2 Claims governance (implement CLAIMS_POLICY.md)
1. Inventory all occurrences (reconcile with the baseline 62 occurrences in 18 files). Classify each as Permitted, Requires qualification, Misleading, Unsupported, Duplicate or Contextually acceptable. Record file, line, matched text, rule, class, proposed replacement, reviewer status and the change commit.
2. Replacement wording must be supportable by implemented capability. Map each replacement sentence to the capability and evidence. If a capability is not implemented (for example "monitor" without implemented monitoring), use accurate wording or remove the claim. The brief's example replacements ("helps organisations manage and monitor their compliance activities", "Track your implementation progress and identify outstanding audit preparation activities") are proposals and are checked the same way. Do not claim that certification has been achieved unless supported by actual certification evidence, and do not claim autonomous certification.
3. Copy edits change strings only, with no behavioural change, in separate commits, with string snapshot tests. Edits go to the source locale. Every translation of a changed or flagged key is marked stale and falls back to the corrected source text, so a misleading translated claim is never displayed. Retranslation is a human task and machine translation is never published unreviewed. Merging or deploying customer-facing copy needs the copy owner's review and separate authorization.

### 5.3 Automated claims scanner (D14: report-only)
1. Repository-wide scanning with versioned, configurable rules. Each rule has an identifier, pattern, severity, rationale, policy reference, and positive and negative examples. Third-party and generated directories (for example dependencies, build output, lockfiles) are excluded by a documented allowlist with reasons.
2. Context-aware exclusions: negation ("does not guarantee"), quoted policy text, designated test fixtures, and documentation of the forbidden claims themselves. Exclusion records name the exact file and rule with a rationale, a reviewer and an expiry. Never use a broad wildcard (no all-rule or directory-wide suppression beyond the documented allowlist).
3. Scan the source locale. Flagged keys propagate to all locales by key. State plainly that pattern coverage for other languages is English-only unless patterns are provided.
4. Outputs: machine-readable results (versioned JSON, SARIF optional), a human-readable report, and summary counts by rule, class and file.
5. Validate accuracy against a labelled corpus (true positives and true negatives, including the classified baseline occurrences). Report precision, recall and each false positive and false negative with its cause. Add regression tests to the existing runner, including exclusion handling and negation.
6. CI integration in report-only mode: the job publishes its artifact and never fails the build. Test that the report-only exit status is 0 and that an `--enforce` mode exists, is tested, and is not wired into CI. Enforcement requires a formally approved policy.
7. The same rules may later validate AI output (AGX-3), through a shared rule set and not a second copy.

### 5.4 Localization
Preserve the existing localization architecture. Enumerate the configured locales (compare with the 17 in the terminology design), verify valid BCP 47 tags and that each locale resource exists, and report translation completeness for terminology and flagged-copy keys per locale with its denominator. Define the fallback behaviour and verify it, add a pseudo-locale test for long text, and run the existing localization regression tests unchanged. A locale is "supported" only above the threshold set by Decision. Do not assume any locale is fully translated.

### 5.5 AGX-1 exit criteria
1. Every terminology mapping passes structural validation (schema, unique identifiers, reference integrity, locale coverage, version) and has an explicit review status. Meaning-equivalence approvals remain with named reviewers, and unreviewed pairs follow Section 5.1.3. This is a condition of the exit decision and not a failure.
2. Beginner-first and professional-first resolution, search over both terms, accessibility and the normative-protection test pass.
3. Every claim occurrence is classified, misleading and unsupported claims have supportable replacement wording on the branch, and every replacement is mapped to capability evidence.
4. The scanner runs successfully in report-only mode, with the accuracy report and false-positive handling tested.
5. Localization regression tests pass, completeness is reported with denominators, and stale-translation fallback is verified.
6. Documentation is updated and the authoritative database hash is unchanged.

## 6. AGX-2 – AI GATEWAY GOVERNANCE AND INTEGRATION

Objective: every AI capability uses the shared AI Gateway, and no unsupported direct provider integration remains reachable.

1. Inventory every direct provider integration (Section 1.3), recording route or service, SDK or host, key source, data sent, model configuration, rate limiting, token accounting, error handling, tenant context and audit behaviour. Include `server/policyGenerationRoutes.ts` and any legacy route found. Check the gateway as built and reuse its routing, model policy, metering, quotas, cost tracking, correlation, retry, timeout and output validation, and add only the gaps.
2. Coordinate with LIRA-1B-1. Containment (fail-closed treatment of a legacy path) is owned by LIRA. AGX-2 owns migrating the route onto the gateway. Do not duplicate either, and record each route's disposition and its status in the other programme.
3. Mode P. While SI-D01 is pending, the gateway uses the FakeProvider with zero outbound calls and only the Gemini adapter may import the provider SDK, enforced by an import ratchet test. A content-generating route in Mode P returns an explicit "AI assistance is not currently available" response and never shows FakeProvider output as real content. This is a customer-visible behaviour change in an existing module, so it is an approval gate: implement it behind a server-side flag and record it as a Decision.
4. Before migrating, write characterization tests that capture each legacy route's contract (authentication, request and response schema, status codes, error shapes, metering), run them against the legacy code and against the gateway-backed route using a mock provider labelled "not live". No live provider call is made. Parity is claimed only for what the mock can show.
5. Preserve business behaviour, model configuration, token accounting (as gateway records), provider error handling (mapped errors), rate limiting, tenant context from the verified request context, and audit metadata. Store no prompt or response content by default, and keep metadata only.
6. Secure errors that never echo provider or credential details. Provider keys never reach frontend bundles: add a static check of client-exposed environment prefixes and bundle content.
7. Do not delete the legacy integration until the replacement passes the characterization and regression tests. Keep it unreachable (flag off) during validation, and do the removal in a separate reversible commit.
8. Quotas, cost tracking and metering use existing gateway tables if they exist. A schema change is rehearsed on a copy and gated.
Exit: no direct provider import or key use outside the adapter (ratchet green), all migrated routes pass characterization with mock provider, Mode P behaviour verified with a network-guard assertion of zero outbound calls, and documentation updated. State plainly that live-provider behaviour is BLOCKED_BY_DEPENDENCY on SI-D01.

## 7. AGX-3 – AI CONTEXT, GUIDANCE AND SECURE RETRIEVAL

Objective: Skanda Copilot is context-aware, permission-aware and safe. It extends the gateway and is delivered once, under Navigator ownership (NAV-4 and NAV-6) if those phases exist.

1. Context assembly is a deterministic, tested service. Inputs come from authorized services only: tenant, user and permissions, selected frameworks, workflow, module, phase, approved guidance, authorized evidence metadata, task status. Never include evidence content. Minimise the data, and record a context manifest (the identifiers used) in the audit metadata without raw prompts.
2. Retrieval covers approved, versioned, governed guidance only. Start with deterministic lexical and identifier retrieval. Embeddings or a vector store need the gateway, SI-D01 and a new-dependency approval. Retrieval is tenant-scoped and permission-filtered, and the permission check runs on each candidate's source before it reaches the prompt.
3. Responses are typed. Every segment is one of AI_RECOMMENDATION, SYSTEM_VALIDATED_FACT, CUSTOMER_APPROVED_DECISION or VERIFIED_IMPLEMENTATION_EVIDENCE. Facts, decisions and evidence come from service queries with identifiers, never from model text, and the validator rejects a model segment that claims one of those classes. The interface renders the classes distinctly.
4. Citations must be identifiers of retrieved approved content. The model cannot invent one. With no approved source the answer says so and does not answer from model memory.
5. Defences: retrieved and uploaded text is data and never instruction, no uploaded document text enters prompts in this phase (metadata only), schema-validated output, a claims rule set applied to output (shared with Section 5.3), and tests with adversarial synthetic documents.
6. In Mode P, Skanda Copilot shows the unavailable state. Skanda Guide continues to work from deterministic approved content. All provider-dependent tests use a mock provider labelled "not live".
7. AI never approves a policy, accepts a risk, certifies a control effective, performs a write or declares readiness.
Exit: cross-tenant retrieval, unauthorized-document, prompt-injection and typed-response tests pass, with the network guard asserting zero outbound calls.

## 8. AGX-4 – POLICY ACKNOWLEDGEMENT SECURITY ARCHITECTURE

Objective: remove the hardcoded HMAC fallback and establish a sound signing architecture, without activating employee acknowledgement workflows.

### 8.1 Re-verify and characterise
Locate the fallback and every path using it, by symbol. Determine which configuration variable names the code reads and whether each is present (by name only). Characterise the current sign and verify behaviour and record format with synthetic fixtures. Do not open the authoritative database. The legacy-record population (how many were signed under the fallback or an environment secret) is UNKNOWN until an authorized owner procedure counts them, and the report says so.

### 8.2 Design
1. Master secret from the existing secrets provider or environment (reuse it, do not add a parallel mechanism, and track dependency on FIND-004), with a minimum-quality check that rejects missing, empty, short or placeholder values.
2. Per-tenant keys by HKDF-SHA-256 (RFC 5869) with a documented salt policy and an info string that length-prefixes a fixed domain label, the purpose, the canonical tenant UUID and the key version, giving domain separation between purposes.
3. HMAC-SHA-256 over an unambiguous canonical serialization (versioned, length-prefixed, specified in the design), and constant-time comparison (`crypto.timingSafeEqual`) with a length check.
4. Key versioning. Each new record stores its key version. Rotation activates a new version for signing, and older versions verify only until retired.
5. Fail closed. If key material is missing or invalid, signing and verification refuse with a secure, audited error and no fallback. Failure is feature-level (the acknowledgement endpoints return an explicit unavailable error and a health indicator shows it). It is not a process crash that would take the whole platform down. Record this as a Provisional decision.

### 8.3 Compatibility and legacy records
The hardcoded value is public in source and history, so signatures made under it prove nothing about authenticity. Do not invalidate, delete or silently re-sign legacy records. Classify verification outcomes as VERIFIED_CURRENT_KEY, VERIFIED_LEGACY_KEY (low assurance), UNVERIFIED_LEGACY_KEY_NOT_CONFIGURED and FAILED, and show the assurance level. Legacy verification is verify-only, with legacy keys supplied through configuration and not as a literal in source, and no new signature is ever made under a legacy key. Re-attestation is a design item for an authorized owner procedure. History rewriting to remove the literal is not performed, and the decision is the owner's.

### 8.4 Tests (red then green)
No fallback when the secret is missing; invalid-quality secret rejected; tenant A's key differs from tenant B's; purpose separation (a signature for one purpose fails for another); canonicalization ambiguity cases; tamper detection; key-version dispatch and rotation; legacy classifications; timing-safe comparison used (static and behavioural); secrets and signatures never logged (log capture); the literal absent from source (`git grep -q`, exit code only); historical valid records still verify under configured legacy keys.

### 8.5 Database impact
If a key-version column or table is required, write the migration and rollback, rehearse on a copy and a fresh chain, and stop at the authorization gate. Interim code reads a missing version as the legacy classification.

### 8.6 Rotation and exposure
Document the rotation procedure as owner actions and perform none. Apply the immediate-exposure rule: ensure every environment has a master secret set, assess whether any environment ran on the fallback, treat signatures made under it as forgeable, and rotate according to owner decision.

### 8.7 Future identity integration (documentation only)
Write requirements for SCIM 2.0 (RFC 7643 and RFC 7644) and Microsoft Entra ID provisioning: tenant mapping, user lifecycle and deprovisioning, group assignment, identity-bound acknowledgement, auditability, privacy basis, retention, and failure modes. No live connection, no credentials, no client library added. Vendor-capability statements cite dated documentation or are marked unverified. Do not activate automated employee acknowledgement.

Exit: the fallback is removed with the tests above passing, compatibility is verified with fixtures, the migration is rehearsed and gated, the design and rotation documents exist, and the authoritative database hash is unchanged.

## 9. REMAINING PHASES (each under its owner; detailed plan in AGX_EXECUTION_PLAN.md)

1. AGX-5 Guided customer onboarding (UCME-1E and NAV-1/2). Business-language questions from the governed question bank. Answers map deterministically to structured self-reported facts. "Not sure" is stored as UNKNOWN, and no AI interprets free text into profile fields. Declared certifications and existing practices are labelled "reported by the organisation" and never set a control's implementation status or display as achieved without evidence. Support save and resume, conditional questions, validation, localization, progress tracking, profile reuse with provenance and staleness, and a human-assistance channel (Decision on channel and consent). Documentation upload uses existing file handling with no AI parsing.
2. AGX-6 Intelligent roadmap (UCME-1E and NAV-3). The ISO/IEC 27001:2022 journey (the fourteen groupings in the brief) is a governed, versioned workflow definition pending expert validation against the licensed text, never hardcoded in components and never presented as the standard's required order. Each activity has: identifier, framework mapping, purpose, explanation, prerequisites, required inputs, completion criteria, responsible role (from the existing role registry, not invented), approval requirements, related module, evidence expectations and dependencies. Different customers get different roadmaps. Multi-framework shared activities rely only on approved cross-framework mappings (Journey E), keep framework-specific traceability, and never merge requirements silently. Completed activities are preserved on update. Roadmap completion is never equated with certification. Tests use SYNTHETIC frameworks.
3. AGX-7 Guidance and guided task workspaces (NAV-3, NAV-4). One central approved content set and no per-component explanations. Start, save draft, resume, request assistance, submit for review, track approval, view history and continue.
4. AGX-8 Next best action (NAV-5). First check the existing cockpit for fabricated or hardcoded output. Deterministic mandatory rules, AI explains only. The brief's priority order differs from Navigator's (overdue corrective actions and blocking dependencies are ordered differently, and "missing evidence" is new), so record one ranking rule version as a Provisional decision with stable tie-breakers. The brief adds an "Accept" action. Define it as the user committing to start the action. It is distinct from risk acceptance, and any new state is Provisional. COMPLETED is derived from source state. Deduplicate, support postpone, dismiss and reopen, audit the lifecycle, and keep any dismissed mandatory gap visible in its module.
5. AGX-9 AI-assisted document generation (AGX-2 prerequisite). Deterministic assembly from governed templates and answers first, with the exact marker `[TO BE CONFIRMED]` for missing information. Never invent organisation facts. Identify assumptions, list framework references as "supports" and never "satisfies", mark every draft "Draft – not approved", reuse the existing policy lifecycle with author and approver separation, keep version history, and make AI passages AI-DRAFT requiring human acceptance (gateway only, Mode P unavailable state). Template governance uses four-eyes approval, jurisdiction and legal-review status, and licence classification (IDENTIFIERS_ONLY or PARAPHRASE_ONLY for derived text). Real templates exist only from approved packs, and tests use SYNTHETIC templates.
6. AGX-10 Unified experience and dashboard (NAV-3 and the Metric Definition Register). Guided and Professional experiences. Consultant stays blocked. Dashboard content: journey, current phase, completed and outstanding activities, critical blockers, next action, evidence coverage, control implementation status and pending approvals. Separate, explained calculations with denominators: task completion, evidence coverage, control implementation, control effectiveness (NOT_ASSESSED unless a recorded test or review exists), risk treatment (new, needs a register definition), and audit readiness ("not assessed" until an approved criterion exists). No composite score and no figure labelled readiness or compliance without an approved methodology. New tenants see real zeros.
7. AGX-11 Enterprise security, regression and production readiness. Run every journey (Section 10), the security, performance and quality suites (Section 11) and a production-readiness assessment, and then report what is verified, what is not and what is blocked. Production deployment and any readiness sign-off are decisions for me.
8. AGX-C Tenant membership and consultant authorization architecture (design only, added to satisfy D04, recorded in the crosswalk). Cover a many-to-many user-to-tenant membership model with per-tenant roles, server-derived active-tenant context, scoped, time-bound, revocable client grants issued by the client tenant's administrator, auditing at grant, use and revocation, prohibition on consultants approving acts reserved to the client, cross-tenant test plan, and a migration path from the 1:1 model. Threat-model it and have it reviewed. Implementation is a separate approval.

## 10. CUSTOMER JOURNEYS (verified in AGX-11, with synthetic data)

Run each journey end to end and report it with the phases it needs. A journey whose prerequisite phase is undelivered is BLOCKED_BY_DEPENDENCY with the blocker named, and is never simulated.

- A, first-time startup (20 employees, no GRC team): organisation creation through existing provisioning (changing no billing), conversational onboarding, ISO 27001 selection, personalised roadmap, first activity understood, a guided task completed, saved and resumed.
- B, non-technical HR manager: sees what to do, required information, participating departments, needed documents and approver, taken from each activity's responsible role and approval fields.
- C, IT administrator: identifies assets, understands risks, completes workflows.
- D, experienced professional: advanced functionality with no unnecessary walkthroughs and unchanged permissions.
- E, multi-framework customer (ISO 27001 and ISO 27701): shared activities identified only through approved mappings, framework-specific traceability preserved.
- F, AI assistance: a beginner asks "What is a risk assessment?" Skanda Guide answers from approved glossary content and deep-links into the workflow. The Copilot answer is BLOCKED_BY_DEPENDENCY on SI-D01 and shows the unavailable state.
- G, adversarial tenant isolation: a user from one tenant attempts to reach another tenant's roadmap, documents or AI context. Access is denied without revealing existence (not-found semantics), each attempt is audited, and no other tenant's data appears in AI context or retrieval.

Also negative journeys: a user without access to a module sees no recommendation, tour step, guidance or AI answer revealing it; imported "existing programme" status never displays as implemented; a demo workspace never mixes with production data.

## 11. CROSS-CUTTING QUALITY

1. Security: tenant isolation, RBAC and ABAC, API authorization, IDOR, cross-tenant AI retrieval, prompt injection, secrets management, cryptographic validation, file access, audit-trail integrity, caching isolation, session handling. Tenant identity is derived from verified authentication context and never from the client. Reference the applicable OWASP guidance (Top 10, API Security Top 10, Top 10 for LLM Applications, and ASVS) and state the version used. PostgreSQL RLS remains unverified.
2. Performance: dashboard load, roadmap generation, gateway latency, recommendation retrieval, query efficiency, concurrent tenants. Budgets are proposals first, then measured on a seeded synthetic dataset on file-backed SQLite (hardware, OS, SQLite version, pragmas, warm and cold runs, p50, p95, p99). State each as met, not met or not measured, and claim no production-scale result.
3. Quality: unit, integration, end-to-end (existing tooling, otherwise an approval request), localization, accessibility, regression. WCAG 2.2 AA: keyboard-complete flows, focus management, dialog semantics, reduced motion, contrast, text scaling, with automated tooling where it exists and manual review otherwise. Measured layout assertions (bounding boxes) at defined widths for no overlap, clipping or horizontal overflow. Usability is validated by heuristic evaluation only and each report says user testing has not occurred.
4. Reuse the existing design system and tokens, with light and dark parity and designed loading, empty, error, forbidden, not-yet-available and partially-localised states. Synthetic data only, visibly labelled.

## 12. DOCUMENTATION AND STATE

Maintain PHASE_STATUS.md, IMPLEMENTATION_LOG.md (append-only), DECISIONS.md and PROGRAMME_RECONCILIATION.md after every phase. PHASE_STATUS.md and DECISIONS.md record changes as dated appended entries and never delete earlier ones. Record actual implementation, files created and modified, database changes, API changes, security validation, test results, known limitations, dependencies and outstanding decisions. Each phase updates its own documents (ARCHITECTURE, API_CONTRACTS, UX_SPECIFICATION and TEST_STRATEGY stay programme-level indexes linking to the authoritative documents in the UCME-1E and Navigator trees). Never mark incomplete work as completed. Reports use a premium corporate, Big-4 consulting style.

## 13. PER-PHASE PROCEDURE AND EXIT DECISION

Ten steps for every phase: 1 inspect relevant code and architecture; 2 identify reusable capabilities; 3 document the implementation plan; 4 implement the approved changes; 5 run tests; 6 perform security validation; 7 verify backward compatibility; 8 update documentation; 9 evaluate the acceptance criteria; 10 record the exit decision.

Exit decision values: PASS; PASS_WITH_CONDITIONS (list each condition); BLOCKED (state the blocker and what independent work continued); FAIL.

Phase report: IMPLEMENTED; FILES CHANGED (exact paths); DATABASE (migrations proposed and rehearsal results, authoritative-database checksum before and after); API CHANGES; TEST RESULTS (exact commands, real exit codes and counts by category, baseline and TypeScript per-file delta); SECURITY VALIDATION; STATUS TABLE (the five labels); KNOWN LIMITATIONS; DECISIONS AND AUTHORIZATIONS AWAITING ME; ROLLBACK; NEXT ELIGIBLE PHASE and why.

## 14. NON-NEGOTIABLES

1. Never sacrifice compliance accuracy for simplified UX, security for automation, or human accountability for AI convenience. AI never approves, accepts risk, certifies, declares readiness or declares an organisation certified.
2. One implementation per capability. No competing assistant, workflow engine, roadmap, task, document, flag or audit system.
3. No fabricated compliance results, guidance, templates, citations, framework text, approvals or sample progress. Unknown stays unknown.
4. No live AI provider call and no direct provider path. AI goes through the shared gateway, and Mode P stays until SI-D01 is approved.
5. Tenant identity is never taken from the client. Eligibility, entitlements and flags are enforced on the server. Experience mode and terminology preference never change permissions.
6. Never apply a migration to the authoritative database, overwrite developer work, merge, deploy or message real recipients without separate authorization.
7. Never fall back to a known secret. Fail closed.

## INVOCATION

Authorized range: [default: baseline reconciliation, then AGX-1 and each next eligible phase under the auto-advance rules, stopping at any gate | or a specific list]
Change authorization (default: BRANCH-ONLY for the phase in progress): [optional: level, branch name, environment]
Migration application authorization: [none | migration identifiers, database path, backup evidence, window]
Maximum phases this session: [optional]
Public web retrieval for vendor and standards references: [allowed | not allowed]
Disposable PostgreSQL instance authorized for catalogue checks: [none | name by reference, never the credential]
Copy owner and terminology reviewers named: [optional]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
