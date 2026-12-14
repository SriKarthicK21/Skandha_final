# SKANDA ONBOARDING – ONB-2 PHASE DIRECTIVE (v1)
# ONB-1 VERIFICATION ADDENDUM, THEN DOMAIN MODEL, STATE MACHINES AND IDEMPOTENT PROVISIONING

Directive ID: ONB-2-EXEC-001
Supplements: docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md (persisted, SHA-256 recorded). The master directive's standing rules (database protection, git hygiene, truthfulness, credentials and safe execution, approval gates, change authorization, halt conditions, blocked-activity protocol) apply unchanged. If this directive and the master conflict, the more restrictive rule governs and the conflict is logged.
Phase: ONB-2 | Preceded by: ONB-1 (gate reached, awaiting approval) | Next: ONB-3 (not authorized)

## 0. AUTHORITY AND BOOTSTRAP

1. Persist this directive verbatim as docs/skanda-onboarding/ONB_2_PHASE_DIRECTIVE.md with its SHA-256 and creation time. Do not search earlier transcripts to establish authority. Provenance: "supplied by the user in-session; identity not independently verifiable".
2. Preflight: UTC clock; branch; HEAD; `git status --porcelain`; staged, unstaged and untracked files; SHA-256 and size of data/skanda.sqlite (hash only, never open it, and record any -wal, -shm and -journal siblings). Append a contemporaneous IMPLEMENTATION_LOG entry. Write every later entry at the time of the action.
3. Approvals are only those recorded in the Invocation block, verbatim, with source and the note "identity not independently verifiable". The ONB-1 recommendations, provisional defaults and your own reports are not approvals. A decision with no recorded approval stays "Provisional, awaiting approval", and reversible work proceeds on its stated safe default (Section 2).
4. Halt conditions are those in the master directive (Section 0.8). Everything else is recorded as a finding and work continues on what can still be done.

## 1. PART A – ONB-1 VERIFICATION ADDENDUM (documentation only, before any ONB-2 code)

Produce docs/skanda-onboarding/ONB_1_VERIFICATION_ADDENDUM.md as an append-only addendum. Do not rewrite ONB_1_PHASE_REPORT.md. Each item records evidence, a result and any correction to the earlier report.

A1. Boundary audit. Compare the current `git status --porcelain` and file listing with the ONB-1 preflight. List every file ONB-1 created or changed. Confirm that tracked product files are unmodified (diff against HEAD for paths outside docs/skanda-onboarding/). Locate the scratch scripts (check_db.cjs, check_db_hash.cjs, audit_ai_imports.cjs, parse_tsc_log.cjs, rehearse_ddl.cjs and any others). If any lies inside the repository, embed its full text in the evidence appendix, then remove that exact path (never a glob, never git clean) and log it. Scripts you need again live outside the repository. If a tracked product file was modified by ONB-1, that is a halt condition: stop and report. Verify that the database hash equals the ONB-1 end value.

A2. Evidence typing. For each of the 12 ground-truth rows, add the evidence type: EXECUTED (what was run, command, exit code) or CODE INSPECTION (file and symbol). Replace PASS_WITH_CONDITIONS with PASS, FAIL or NOT_VERIFIED, plus a separate conditions list. Downgrade any "verified operational", "verified fail-closed", "active" or similar statement that rests only on code reading to "implemented per code inspection, not executed", or execute the check under the safe-execution rules and record it.

A3. TypeScript. State the counting unit of the 163 figure (distinct `error TS` diagnostics versus output lines) and give both numbers. Run the same compiler command and configuration on (i) a clean export of HEAD (`git archive` into scratch, using the repository's installed compiler, with no installs) and (ii) the current working tree. Report the TypeScript version, tsconfig, exit code, per-file counts, and the correspondence to the earlier 146-error and 163-line figures, or "not determined". Save the per-file snapshot as machine-readable JSON in scratch and as a table in the addendum. Remove the "0 in onboarding docs" statement and replace it with per-file counts for the source files ONB-2 will touch.

A4. Touched-area regression baseline. Before changing anything, run the existing, unmodified suites for onboarding, billing and entitlements, authentication and tenant context, the questionnaire engine, tenant isolation, the AI gateway, and audit, under the safe execution rules (synthetic environment, network guard, disposable database copy honoured by the code). Record exact commands, exit codes and counts, skipped tests, and anything that timed out or was not completed (never reported as passed). State that the claims-scanner result is an AGX-1 result and not an onboarding baseline.

A5. Security triage. For each finding below record severity, reachability (feature flags, route registration, NODE_ENV and configuration needed to reach it, with evidence), exploitability (not exploitable as implemented / requires authenticated tenant user / requires privileged insider / unauthenticated / not determined), tenant impact, an owner action and the phase that remediates it. Findings: (a) framework entitlements not enforced on the server; (b) the dev-mode query or header tenant fallback in server/billingRoutes.ts, and whether any other route accepts client-supplied tenant identity; (c) fabricated company defaults in BusinessDiscoveryService.ts, and where they can be shown as real data; (d) DocumentExtractionService returning hardcoded mock data, and where it can be shown as real extraction; (e) in-memory onboarding sessions (data loss on restart); (f) the seven server files importing @google/genai directly, named individually and mapped to their remediation owner (AGX-2 or LIRA-1B-1), with no fix attempted here; (g) entitlements stored in data/billing_entitlements.json (who can write it, whether the writes are validated and audited). Treat (b) as high until proven unreachable in production configuration. Put any item reachable in a production configuration at the top of your first response after the triage, and record interim mitigations as owner actions "not performed, requires authorization".

A6. Decision register. Verify that all 18 decisions are recorded with their actual status. Map each to the phase that depends on it. List the decisions that block ONB-2 work and the safe default adopted for each (Section 2). Record the approvals from the Invocation block verbatim.

A7. Tenant creation discovery. Identify how a tenant is created today: the code path, who or what triggers it, what it writes, and what could serve as a natural idempotency key. If it cannot be determined from the repository, record NOT_VERIFIED and treat Decision 10 as a blocker for the provisioning activity only.

A8. Migration mechanics. Determine how migrations are discovered and applied (at startup, by an explicit CLI, in tests), where migration files live, how numbering and the unapplied chain (016, UCME-1D-2, UCME-1E, LIRA, Navigator, AGX and any ONB-1 proposal) are ordered, and how tests choose their database path. Before creating any migration file, prove that adding one cannot change data/skanda.sqlite. If a runner can auto-apply on startup or test, keep proposed migrations outside its discovery path (for example docs/skanda-onboarding/proposed-migrations/) until authorization.

A9. DDL rehearsal completeness. Check the ONB-1 rehearsal against the migration protocol: DDL and rollback, rehearsal on a copy, atomicity under injected failure, rollback and reapply, full-chain replay on a fresh database, ordering against the unapplied chain. Record what was done and what was not.

A10. Report completeness. Check ONB_1_PHASE_REPORT.md against the master directive's phase report format (implemented, files changed, database, API changes, tests, security validation, five-label status table, known limitations, rollback, decisions awaiting, next phase, UTC times, commit and tag status). List omissions.

Part A gate: A1 to A10 each have a recorded result. A boundary violation or a changed database hash stops the phase. A finding that blocks only one ONB-2 activity blocks only that activity. Then proceed to Part B without waiting for me unless a halt condition exists.

## 2. SAFE DEFAULTS FOR DECISIONS NOT YET APPROVED (reversible work only)

Record each as "Provisional, awaiting approval". The Invocation block overrides any default with an approval.

1. Ownership (Decision 1): single owner per capability. ONB-2 builds only what the Entity Reuse Matrix assigns to this programme (onboarding session and stage state, organisation profile and profile versions, provisioning job, module-activation configuration schema if the matrix assigns it) and consumes UCME-1E, the approval engine, the audit ledger and the entitlement source through adapters.
2. Maturity (Decision 2): no numeric or level score is stored or computed. Practices and support are stored as self-reported answers.
3. Mode P (Decision 5): no AI behaviour is built in ONB-2.
4. Single-person approval (Decision 6): the approval record carries a basis field. A single-person approval is labelled "single-person approval, no independent review". It never relaxes segregation of duties elsewhere.
5. State machines (Decision 9): three separate machines (OnboardingSession, ProvisioningJob, tenant lifecycle). The tenant lifecycle is owned by the existing tenant and subscription systems and is only read here.
6. Provisioning key (Decision 10): use an Idempotency-Key supplied by the caller plus a natural uniqueness constraint once A7 identifies one. If A7 cannot, provisioning is built against an injected key interface and wired to nothing until Decision 10 is approved.
7. Retention (Decision 13): retention and deletion hooks are modelled as fields and interfaces with no destructive jobs. The period is a configuration value with no default deletion.
8. Rollout (Decision 14): onboarding v2 sits behind a server-side feature flag, default off. The legacy in-memory flow is untouched. There is no data to backfill from the in-memory flow. What a completed legacy onboarding persists is characterised in Part A, and any migration of it is a separate gate.
9. Taxonomy (Decision 8): industries and countries are stored as stable codes (ISO 3166-1 alpha-2 for countries) with the list supplied as governed configuration, not hardcoded in components.
10. Tools (Decision 16): no new dependency. If one is needed, stop that activity and ask.

## 3. PART B – ONB-2 SCOPE

Objective: a durable, tenant-isolated onboarding domain with explicit state machines and an idempotent, resumable provisioning saga, built as new services behind a feature flag. The existing onboarding and provisioning behaviour is unchanged.

### 3.1 In scope
1. Domain and persistence for the entities the reuse matrix assigns here. Each has tenant-scoped repositories, referential integrity, indexes, optimistic concurrency (a version column) and audited transitions. Published and approved profile versions are immutable snapshots. A profile version records the change diff and the approval basis.
2. Response storage only if the matrix says this programme owns it. Otherwise provide an adapter to the UCME-1E question bank and its responses. Support UNKNOWN and "not applicable", provenance (source, time, actor) and staleness. Never duplicate the governed question bank.
3. The three state machines as pure transition functions with guard tables, rejecting invalid transitions. OnboardingSession: NOT_STARTED, IN_PROGRESS, ASSESSMENT_PENDING, REVIEW_REQUIRED, APPROVAL_PENDING, APPROVED, with the ASSESSMENT_PENDING skip rule. Restart needs authorization, preserves history and creates a new session version, never deleting. ProvisioningJob: PENDING, PROVISIONING, COMPLETED, FAILED, COMPENSATING. Each transition writes an audit event in the same transaction.
4. A provisioning saga. Discover the real steps from the existing provisioning code (A7) and model each as an idempotent, resumable step with persisted state before its side effect and a defined compensation. Subscription and billing are read-only inputs. The saga is invoked only by the v2 path. It never calls existing provisioning in a way that changes its behaviour. If wiring needs a change to existing module behaviour, stop that activity (approval gate).
5. A read-only entitlement port with server-side enforcement logic for framework and module entitlements, used by the new code. Wiring that enforcement into existing modules is a change to existing behaviour and a separate approval.
6. A schema-presence guard. If the new tables do not exist (they will not, on the authoritative database, until a migration is authorized), v2 reports itself unavailable and the legacy flow continues. No startup crash and no auto-created tables.
7. Audit through the existing audit ledger. OnboardingAuditEvent is an event type and not a new table, unless the reuse matrix proves otherwise with the reuse test.

### 3.2 Out of scope
HTTP routes and UI (ONB-3), the questionnaire stages (ONB-4), document intake (ONB-3B), discovery and AI (ONB-5A/5B), the module-activation experience and entitlement wiring into existing modules (ONB-8), consultant access (ONB-7, blocked), any change to existing module behaviour, any fix of the seven direct SDK imports, and any application of a migration to the authoritative database.

### 3.3 Migrations
1. Follow the master directive's migration protocol for every migration: DDL and rollback, rehearsal on a copy, atomicity under injected failure, rollback and reapply, full-chain replay on a fresh database, and the ordering against the unapplied chain. Produce a verification report.
2. Apply the A8 guard. Keep proposed migration files where no runner can auto-apply them.
3. Applying anything to the authoritative database is not authorized unless the Invocation block names the migration identifiers, database path, backup evidence and window.
4. Tests never open data/skanda.sqlite. Add a test-harness guard that aborts if a resolved database path equals the authoritative path, and test that the guard works. Record the database hash after every rehearsal.

### 3.4 Security requirements
Tenant identity comes only from the verified request context and never from the client. Repositories take the tenant from that context, and tenant predicates are checked by a static test. Service-level IDOR and cross-tenant tests cover every repository and service method (another tenant's session, profile version, provisioning job and audit trail: not-found semantics, no existence leak). Free text is untrusted. Secrets only through the existing provider. No content in logs or telemetry. Concurrency: a stale version is rejected, never silently overwritten.

### 3.5 Tests (red then green, negative tests as numerous as positive)
- Unit and property tests: every state-machine transition and every invalid transition; profile version immutability; approval basis labelling; idempotency key semantics.
- Provisioning: failure injection at every step boundary, then retry and resume, proving no duplicate tenant, subscription, membership or configuration and no half-configured result; compensation correctness; two concurrent requests with the same key produce one outcome; a different key produces a distinct job; a request after COMPLETED returns the original result.
- Integration on a fresh replayed file-backed SQLite database: repositories, optimistic concurrency, audit-in-same-transaction (a rolled-back change leaves no audit event), the schema-presence guard, and the feature flag off and on.
- Security: cross-tenant and IDOR at service level, tenant-predicate static check, tenant taken from context only.
- Regression: the A4 suites unchanged and passing. Mocked components are labelled "not live". No live provider call and no network egress (network guard asserted).
- TypeScript: per-file comparison against the A3 snapshot. No modified file gains an error, no new file has any, no suppressions, no compiler loosening. A compiler exit of 1 is never reported as success.

### 3.6 Change authorization and commits
Default BRANCH-ONLY for ONB-2 on the branch named in the Invocation block. One logical change per commit, a tagged commit at the gate, and the attribution lines required by the environment. Stage exact paths only. If the Invocation block does not authorize commits, write to the working tree and do not stage. Never commit scratch scripts, database files or secrets. Part A documents are committed separately from product code.

## 4. PART B GATE AND EXIT DECISION

Exit criteria: all in-scope entities, state machines and the provisioning saga are implemented with the tests above passing; migrations rehearsed to the full protocol and not applied; the authoritative database hash unchanged at every check; the feature flag defaults off and the legacy flow is unchanged and its suites pass; TypeScript per-file results reported; documentation updated (DOMAIN_MODEL, STATE_MACHINES, SCHEMA_FIT_AND_MIGRATION_PROPOSAL, DATABASE and API notes, TEST_REPORT, IMPLEMENTATION_LOG, PHASE_STATUS, DECISIONS). Exit decision: PASS, PASS_WITH_CONDITIONS (list each), BLOCKED (state the blocker and what independent work continued) or FAIL.

## 5. PHASE REPORT (then STOP)

IMPLEMENTED (actual completed functionality); FILES CHANGED (exact paths); DATABASE (migrations proposed, rehearsal results by protocol step, authoritative-database hash before and after, and the statement that nothing was applied); API CHANGES (none expected, state plainly); TEST RESULTS (exact commands, real exit codes and counts by category, baseline versus after, TypeScript per-file delta); SECURITY VALIDATION; STATUS TABLE (five labels); KNOWN LIMITATIONS; ROLLBACK (flag off, branch revert); DECISIONS AND AUTHORIZATIONS AWAITING ME; NEXT ELIGIBLE PHASE and why. Include UTC times, commit range and tag, and the Part A triage summary at the top. Then STOP. Do not begin ONB-3.

## INVOCATION

Branch for ONB-2 work: [name]
Commit authorization: [none, working tree only | BRANCH-ONLY commits on the branch above | docs-only commit for ONB-1 and Part A artifacts]
Decision approvals supplied by me (each: APPROVE | MODIFY with text | DEFER; blank means it stays Provisional):
  DEC-01 single-owner model across ONB, UCME-1E and Navigator: [ ]
  DEC-02 no maturity score, practices stored as self-reported: [ ]
  DEC-05 Mode P with explicit unavailable state: [ ]
  DEC-06 single-person approval label: [ ]
  DEC-08 taxonomy and country list as codes: [ ]
  DEC-09 three state machines: [ ]
  DEC-10 provisioning idempotency key source: [ ]
  DEC-12 consultant-led onboarding BLOCKED_BY_DEPENDENCY: [ ]
  DEC-13 retention and lawful basis: [ ]
  DEC-14 rollout flag, default off: [ ]
  Others (list): [ ]
How tenants are created today and what triggers it (supplied by me): [text]
Authorized security fixes from the A5 triage (each is a separate commit with a red-then-green test and a change to existing module behaviour): [none | list finding letters, for example (b)]
Migration application authorization: [none | migration identifiers, database path, backup evidence, window]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
