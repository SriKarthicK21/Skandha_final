# SKANDA ENTERPRISE AI GUARDIAN
# AIG-DLP-0.1 – EXECUTION RECOVERY AND CONTROLLED VALIDATION ORCHESTRATION (v3)

Directive ID: AIG-DLP-0.1-EXEC-RECOVERY-001
Program: Skanda AI Guardian | Parent phase: AIG-DLP-0 | Execution phase: AIG-DLP-0.1
Mode: Re-verification and documentation only
Authorized invocations: A, B, C, D (sequential) | Reserved: E (not authorized) | AIG-DLP-1: not authorized
Product implementation authorization: NOT GRANTED

## 0. AUTHORITY AND THE CIRCULAR-STOP RESOLUTION

Earlier executions halted because AIG-DLP-0.1-GOV-001 and the records for Invocations A to D were absent from the repository. Those records are outputs of this stage, so their absence cannot be a precondition of it.

1. This message is the execution authority. Authority comes from this message and its Invocation block, not from files in the repository and not from a search of earlier conversation transcripts. Do not search transcripts. Do not repeat the earlier prerequisite audit.
2. Creating the governing directive and the invocation records is authorized by this message and needs no separate approval.
3. You cannot verify who wrote this message. Record its provenance as "supplied by the user in-session; identity not independently verifiable". That is a recorded limitation, not a stop condition.
4. Repository evidence remains the source of technical truth. Authority to act comes from this message, and statements about the product come only from repository evidence.
5. Do not edit or replace the AIG-DLP-0 assessment files. They are the objects under review. Discrepancies go in the errata register (Section 8).

### 0.1 Bootstrap sequence (execute in order, before any invocation)

1. Preflight, bounded to repository facts. Record the UTC clock (`date -u`) and the repository root. Record the branch, HEAD, `git status --porcelain`, staged and unstaged files, and untracked files. Check whether `docs/ai-guardian/`, `docs/ai-guardian/aig-dlp-0/`, PHASE_STATUS.md, IMPLEMENTATION_LOG.md and DECISIONS.md exist, and record absent ones as absent. Record the SHA-256 and size of `data/skanda.sqlite` and the presence of any `-wal`, `-shm` or `-journal` sibling. Hash it as a file only. Do not open the authoritative database, even read-only, because opening can create journal files.
2. Persist this directive. Save the full text of this message, verbatim, as `docs/ai-guardian/aig-dlp-0.1/AIG_DLP_0_1_EXEC_RECOVERY_DIRECTIVE.md`. Record its SHA-256 and the creation time. If the file already exists with different content, do not overwrite it. Write the new text beside it with a numeric suffix and log the conflict.
3. Create `docs/ai-guardian/aig-dlp-0.1/AIG_DLP_0_1_GOVERNING_DIRECTIVE.md` (Document ID AIG-DLP-0.1-GOV-001) containing the rules in Section 1, the provenance note from item 3 above, a reference to the persisted directive and its hash, and the line `Directive Status: ESTABLISHED`. If this document and the persisted directive ever conflict, the persisted directive governs, and the conflict is logged as an erratum.
4. Create the invocation register in the state files: A, B, C, D = NOT_STARTED; E = RESERVED – NOT_AUTHORIZED.
5. Append a contemporaneous IMPLEMENTATION_LOG entry (UTC time, stage, action, evidence) for steps 1 to 4. From here on, write each log entry at the time of the action, not afterwards. Retrospective entries are labelled RETROSPECTIVE with the reason.

### 0.2 What does and does not stop the run

Missing documents, unrecorded invocations, an absent PostgreSQL or KMS, a failing test, a timed-out command and a low-quality prior deliverable are findings. Record each as a finding, a gap or an errata entry and continue with the work that can still be done. Never mark a blocked activity complete.

Stop only for a genuine halt condition:

1. The SHA-256 or size of `data/skanda.sqlite` differs from the preflight value at any later check.
2. A required action would write outside the edit boundary (Section 3.1) or would modify product code.
3. The repository or working tree cannot be read.
4. Evidence that continuing would exfiltrate, execute against or expose live credentials or tenant data.

At a halt, report the condition, finish and save any in-progress documents, and set the outcome HALTED.

## 1. GOVERNING RULES (the content of GOV-001)

1. AIG-DLP-0.1 is the re-verification stage following AIG-DLP-0. Invocations A to D are authorized by this directive, run sequentially, and each produces its own evidence-backed deliverable.
2. Reuse AIG-DLP-0 evidence where it is still valid. Re-verify against current source, tests and database evidence, and record the commit it was verified at.
3. No product code changes. No database migrations or mutations. No live vendor connections, customer telemetry or employee data. No monitoring or enforcement activation, key rotation, or deployment.
4. An unverified control is never PASS. An unverified finding stays open.
5. AIG-DLP-0.1E stays reserved and AIG-DLP-1 stays unauthorized.
6. All existing Git changes are preserved, with no destructive Git commands (Section 3.2).
7. Original identifiers are preserved, and new ones never reuse old numbers (Section 3.7).
8. "Independent" has a limited meaning here. This stage re-verifies the AIG-DLP-0 work in a fresh session against evidence. It is not assurance from a separate party. Every deliverable says so, and the completion report states that a named human reviewer's sign-off is a separate gate that this stage cannot perform.
9. No document produced here claims production readiness, compliance or security clearance.

## 2. STANDING RULES

### 2.1 Truthfulness
Every conclusion cites evidence (file and symbol, command and exit code, or document location). Use the five product labels where a product status is stated: Implemented and verified / Implemented, not fully verified / Partially implemented / Not implemented / Blocked by external dependency. Prerequisite results use the status set in Section 6 and are mapped to those labels in the document. Tests count as passed only if executed and finished with exit 0. A timeout, cancellation or interruption is "not completed" and never a pass. Report SQLite, PostgreSQL (state plainly if not run), TypeScript and test results separately. Never round, estimate or fabricate counts. Parse them from runner output.

### 2.2 Credentials and sensitive data
Never print, log, copy into a document, use, decrypt or test a credential. Detect secrets by location and class (for example "hardcoded 32-byte key literal at file:symbol"), with output forms that cannot echo values (names, lengths or presence only). Do not put key material, tokens, connection strings or tenant data in any deliverable. Rotation and revocation are owner actions and are never performed here.

Immediate-exposure rule: if you find a live credential or tenant data in the repository, logs, evidence or fixtures, say so at the top of your first response after the finding and again in the completion report. Record interim mitigations as owner actions with "not performed, requires authorization", and continue documentation-only work.

### 2.3 Safe dynamic execution
Static analysis is the default. Dynamic checks (tests, probes) run only under all of these controls:

1. Inspect first. Read the entry points, startup hooks, timers, global setup and teardown, and any code that runs on import. `server.ts` and the telemetry pipeline start timers, so never import them with real configuration.
2. Use a minimal synthetic environment. Never load the real `.env`. Set only the variables the code needs, with synthetic values, and record their names.
3. Apply a process-level network guard and assert zero outbound connections.
4. Use a disposable copy of the database in a scratch directory outside the repository, with the path set by environment variable or argument after checking that the code honours it. If the code ignores it and would write to `data/skanda.sqlite`, do not run it, and record the finding.
5. Use canary inputs (clearly synthetic strings) so leakage can be searched for.
6. Keep throwaway probe scripts outside the repository and outside the test suite, and embed their full text in the evidence index. They are evidence, not new tests.
7. Run long commands in the background with a stated timeout and capture output to scratch files.
8. Re-check the authoritative database hash after every dynamic step.

No exploitation of any deployed or live service. "Exploitability" is judged by code analysis plus, where safe, a local synthetic reproduction showing a control is absent.

### 2.4 Web retrieval
Re-checking vendor sources may use public, unauthenticated documentation pages through the sanctioned web tools, read-only and dated. Do not authenticate to any vendor portal, send any tenant or customer data, or script ad hoc fetching. If a source cannot be retrieved, mark it NOT_VERIFIED. That does not mean it is invalid.

## 3. BOUNDARIES

### 3.1 Edit boundary
Write only:
- under `docs/ai-guardian/aig-dlp-0.1/`, and
- appended entries in `docs/ai-guardian/PHASE_STATUS.md`, `IMPLEMENTATION_LOG.md` and `DECISIONS.md` (create any that is absent and record that it was created).

Do not change any other tracked file, including AIG-DLP-0 files, product source, tests, configuration, migrations and the workbook. Scratch work goes outside the repository.

### 3.2 Git
Preserve staged, unstaged and untracked work and developer changes in shared files. Never run `git reset`, `git clean`, `git checkout` or `git restore` on paths you did not create, `git stash`, force-push, history rewriting, or branch deletion. Never use `git add -A` or `git add .`. Change authorization is set in the Invocation block. The default is LOCAL VALIDATION: write documents to the working tree, with no staging and no commits. If a docs-only commit is authorized, stage only exact paths created by this stage, in one commit with the attribution lines required by the environment.

### 3.3 Authoritative database
Record the SHA-256 and size of `data/skanda.sqlite` at the start, after each invocation, and at the end. The stage fails if they differ. Never apply a migration to it. Inspect schema from a copy in scratch.

### 3.4 State-file semantics
IMPLEMENTATION_LOG.md is append-only. PHASE_STATUS.md and DECISIONS.md record each change as a dated appended entry, and earlier entries are never deleted or rewritten. Do not mark an invocation complete before its deliverable exists and its acceptance criteria are met.

### 3.5 Invocation sequencing
Run A, then B, then C, then D. After each, verify its deliverable, update the state files and re-check the database hash, then continue. If a session ends mid-way, the next session resumes from the state files and the latest log entry.

### 3.6 Decisions
This stage approves nothing. Open decisions DEC-01 to DEC-14 keep their status. New decisions are numbered from the next unused number and recorded as "Provisional, awaiting approval". AI recommendations, provisional defaults and your own reports are never approvals.

### 3.7 Identifiers
Historical IDs are FIND-001 to FIND-015, PRQ-01 to PRQ-18, DEC-01 to DEC-14 and EVD-001 to EVD-030, as stated in the brief. Check these ranges against the actual registers. If the registers differ, use the registers and log the difference as an erratum. Never renumber. New findings get the next unused FIND number, new evidence the next unused EVD number, new test gaps TGAP-001 onward, and new errata ERR-001 onward. A re-rated or re-verified finding keeps its ID, with a revision note.

## 4. INVOCATION A – DELIVERABLE VALIDATION (AIG-DLP-0.1A)

Objective: verify that the AIG-DLP-0 deliverables exist, agree with each other and are supported by evidence.

Inspect: completion report; current-state assessment; prerequisite verification; entity reuse matrix; architecture; capability registry; monitoring coverage; integration feasibility; vendor source register; blind spots; sensitive-data detection feasibility; privacy assessment; threat model; commercial assessment; decision request pack; implementation roadmap; test and evidence register; the Excel workbook; Mermaid diagrams; CSV registers.

Method:
1. File existence. Compare the files on disk to the manifest in the AIG-DLP-0 completion report. List missing, extra and empty files.
2. Completeness. Check each deliverable against its stated purpose, and list missing sections.
3. ID consistency. Extract every FIND, PRQ, DEC and EVD identifier across all documents with a read-only script. Check for duplicates, gaps, dangling references and contradictory definitions.
4. Cross-references and evidence traceability. Sample or fully check that each significant claim points at evidence that exists and supports it, and state which.
5. Vendor sources. For each, record publisher, primary or secondary, date, version and retrievability (Section 2.4). Mark stale or unsupported claims.
6. Workbook. Work on a scratch copy, never the original, and never save the original. Count formulas and error cells (#REF!, #DIV/0!, #NAME?, #VALUE!). Recalculate the copy if a headless tool is available and compare the results to the cached values. Cross-check workbook registers against the Markdown and CSV registers by count and identifier.
7. Mermaid. Parse each diagram if a renderer is available, otherwise mark NOT_VERIFIED.
8. Unsupported claims. Scan for production-readiness, compliance, certification, "real-time", "blocks", "prevents", "100%", "zero risk" and capability claims not backed by implementation evidence.

Deliverable: `AIG_DLP_0_1A_DELIVERABLE_VALIDATION.md` with the results, evidence references and unresolved inconsistencies, each as an ERR entry (ID, document, location, issue, severity, proposed correction, owner). Do not recreate AIG-DLP-0.

Acceptance: every listed deliverable has a recorded result, and every inconsistency is in the errata register. Only then mark A complete.

## 5. INVOCATION B – SECURITY REVALIDATION (AIG-DLP-0.1B)

Objective: re-verify the critical security findings against current source.

Locate code by symbol and record the commit. The line numbers `server.ts:7293` and `server.ts:4678` come from AIG-DLP-0 and may have drifted.

Scope. Revalidate every finding rated P0 or P1 in the AIG-DLP-0 register and also the named FIND-001, 002, 004, 005, 007 and 008. For the remaining historical findings (including FIND-003, 006 and 009 to 015), either revalidate them or record "NOT_REVALIDATED, remains open as originally recorded", with the reason. No finding may be silently omitted.

Checks:
- FIND-001, synthetic telemetry. Inspect `server.ts`, `TelemetryIngestionPipeline.ts`, timers, startup execution, persistence paths and downstream reads. Determine whether synthetic events can reach persistence or dashboards, whether they carry a provenance marker, whether reads honour it, and what environment guards exist.
- FIND-002, tenant identity. Inspect `server/telemetryMonitoringRoutes.ts`, authentication middleware, tenant context, membership and repository access. Trace where tenant identity comes from on every route. Check whether any client-supplied tenant ID (body, query, header, path) can override trusted identity. Check sibling routes that share the pattern.
- FIND-004, static encryption key. Inspect `EnterpriseSecretsManager.ts`, key derivation, algorithm, IV or nonce handling, versioning and rotation, configuration and logging. Report key location and class without values.
- FIND-005, raw payload retention. Inspect `LiveMonitoringPipeline.ts`, logging, queue payloads, persistence, evidence, exports and error handlers. Determine every sink that can hold raw content. Use a canary string only under Section 2.3.
- FIND-007, `/api/persistence/*`. For each route, record authentication, authorization, tenant isolation, object-level authorization, input validation, audit logging, and whether it permits arbitrary key or value writes.
- FIND-008, AI cache. Inspect cache key construction (tenant, user, model, prompt), storage (in-process or shared), TTL, invalidation, and what is cached.
- Additional: shared or per-tenant webhook secrets, comparison method and replay protection; credential storage; sensitive-data logging; provenance enforcement; capability truthfulness (registry claims versus implementation); queue durability, tenant tagging and poison-message handling; audit integrity (chain, verification).

Remediation for FIND-004. Provide a requirements-level remediation design: key hierarchy (a master key in a managed key service or HSM and per-tenant data keys), workload identity with no stored secret, key versioning and rotation, access policy, audit of key use, break-glass, backup and recovery, re-encryption of existing data as a future gated stage, and fail-closed behaviour. Present Azure Key Vault with managed identity as the candidate mapping. The hosting platform is an assumption in the brief, so record it as a Provisional decision (next DEC number). Any statement about Key Vault capabilities cites a dated vendor documentation source, or is marked unverified.

For every finding record: Finding ID; original severity and revalidated severity (with the reason for any change); source location (symbol and file) and commit; actual behaviour; evidence ID; security impact; exploitability (one of: not exploitable as implemented / requires authenticated tenant user / requires privileged insider / unauthenticated / not determined); tenant impact; remediation; blocking phase; verification status.

Verification statuses: CONFIRMED, PARTIALLY_CONFIRMED, REFUTED (evidence cited), UNVERIFIED (examined, evidence insufficient; remains open), NOT_REVALIDATED (remains open).

New issues found get the next FIND numbers with the same fields. Fix nothing.

Deliverable: `AIG_DLP_0_1B_SECURITY_REVALIDATION.md` and a machine-readable `AIG_DLP_0_1B_FINDINGS_REGISTER.csv`.

Acceptance: every P0 and P1 finding has an evidence-backed verification status. Only then mark B complete.

## 6. INVOCATION C – PREREQUISITE REVALIDATION (AIG-DLP-0.1C)

Objective: re-establish the status of all 18 original prerequisites, PRQ-01 to PRQ-18.

The topic list below comes from the brief and is not authoritative. The original PRQ register is. Map each PRQ to its original statement and acceptance test, and log any mismatch in wording, count or order as an erratum. Do not redefine a prerequisite.

Topics: synthetic telemetry isolation; trusted tenant identity; authentication; authorization; tenant-scoped data access; provenance-aware reads; SHA-256 implementation; capability registry; NOT_EVALUATED states; idempotent ingestion; PostgreSQL RLS; FORCE RLS; runtime database role; superuser and BYPASSRLS restrictions; canonical tenant UUIDs; managed encryption keys; tamper-evident audit; envelope encryption.

Statuses: PASS, FAIL, NOT_VERIFIED, IMPLEMENTED_NOT_VERIFIED, NOT_APPLICABLE. Map them to the five product labels in the document. PASS needs executed verification of the actual control in an environment of the relevant type. NOT_APPLICABLE needs a written rationale and is flagged for human confirmation.

Never accepted as PASS:
- SQLite results for PostgreSQL RLS, FORCE RLS or role restrictions.
- A simulated or local key provider for a managed KMS.
- A mock transport for a live vendor connection.
- A unit test of a different component, or a document's own claim.

PostgreSQL and KMS. Run checks only against an instance the Invocation block names as disposable and authorized. If none is named, mark the relevant PRQs NOT_VERIFIED and write the exact verification plan (queries such as `rolsuper`, `rolbypassrls`, `relrowsecurity`, `relforcerowsecurity` and policy listings, with expected results) for a later authorized session. Do not install or start new infrastructure.

For each PRQ record: ID; original statement; acceptance test; verification method; evidence ID; result; risk; remediation; blocking phase.

Deliverable: `AIG_DLP_0_1C_PREREQUISITE_REVALIDATION.md` and `AIG_DLP_0_1C_PREREQUISITES_REGISTER.csv`.

Acceptance: all 18 have a determinate status. NOT_VERIFIED with a recorded reason and verification plan counts as determinate. Only then mark C complete.

## 7. INVOCATION D – TEST AND TYPESCRIPT RECONCILIATION (AIG-DLP-0.1D)

Objective: a reproducible technical baseline, and the reason for the TypeScript discrepancy.

A. AI Guardian tests.
1. Identify the test commands from `package.json` and test configuration. Before running, inspect setup, teardown, database path handling, `.env` loading, network use and timers (Section 2.3).
2. Run the existing AI Guardian suites unmodified, under the safe environment, in the background with a stated timeout.
3. Record per suite: exact command, exit code, suites, tests or assertions, passed, failed, skipped, duration and environment variables required (names only). Parse counts from runner output. Re-run each failed suite once and record both results.
4. Do not modify tests.

B. TypeScript reconciliation. The recorded figures are 146 errors (earlier baseline) and 163 error lines across 24 legacy files (AIG-DLP-0), with AI Guardian, UCME and LIRA paths reportedly at zero.
1. Find the exact command and configuration each earlier figure used. If unrecorded, say so.
2. Produce two measurements with one compiler command and one configuration: (i) a clean export of the recorded HEAD (`git archive` into scratch, using the repository's installed compiler, with no installs), and (ii) the current working tree including developer changes.
3. For each measurement, report the TypeScript version, tsconfig, exit code, number of `error TS` diagnostics, number of output lines, distinct files, per-file counts, and counts for AI Guardian, UCME and LIRA paths.
4. Test candidate explanations and conclude from evidence only: counting unit (diagnostics versus output lines, multi-line messages); tsconfig differences (include globs, strictness, `skipLibCheck`, project references); compiler version; uncommitted developer changes; files added since; partial or timed-out runs; stale baseline. If the cause is not determined, state "not determined" and what additional evidence would settle it.
5. Do not suppress errors or relax configuration. A non-zero compiler exit is never reported as success.

C. Security regression coverage. Map existing tests (file and test name) to: cross-tenant access; synthetic telemetry provenance; cache isolation; raw payload exclusion; secret leakage; idempotent ingestion; enforcement truthfulness; capability state accuracy. Record each as COVERED, PARTIAL (state what is missing) or GAP. For each gap, write a test specification (TGAP ID, behaviour, fixture, expected result, linked FIND or PRQ). Do not implement tests.

Deliverable: `AIG_DLP_0_1D_TEST_AND_TYPESCRIPT_RECONCILIATION.md` with reproducible commands.

Acceptance: test and compiler outcomes are recorded with real exit codes and reproducible commands, the TypeScript cause is determined or explicitly "not determined", and no cancelled or timed-out run is shown as passed. Only then mark D complete.

## 8. EVIDENCE INDEX, ERRATA AND REGISTERS

- `AIG_DLP_0_1_EVIDENCE_INDEX.md`: evidence ID, invocation, finding or prerequisite reference, source file or test, verification command, observed result, UTC date, status, related document, and baseline commit. Every significant conclusion traces to a row here.
- `AIG_DLP_0_1_ERRATA_REGISTER.md`: ERR entries for discrepancies in AIG-DLP-0 documents and registers, with a proposed correction. Do not edit the audited files.
- Registers in CSV as named in Sections 5 and 6.

## 9. COMPLETION REPORT

After A to D, create `AIG_DLP_0_1_COMPLETION_REPORT.md` with: 1 executive summary; 2 governing directive status (including provenance and hash); 3 to 6 results of A, B, C and D; 7 P0 and P1 findings; 8 prerequisite status distribution; 9 test results; 10 TypeScript reconciliation; 11 outstanding architectural decisions; 12 PostgreSQL readiness; 13 KMS readiness; 14 outstanding blockers; 15 Git status and database hash before and after; 16 recommended next action. State plainly that product security posture is not cleared, that the stage is a same-tooling re-verification and not third-party assurance, and that a named human reviewer's sign-off is still required.

Outcome rules (the outcome describes this stage's work, not the product's security):
- A–D COMPLETE – READY FOR INDEPENDENT REVIEW: all four deliverables exist; every P0 and P1 finding and all 18 prerequisites have determinate evidence-backed statuses; test and compiler results are recorded with real exit codes and the TypeScript cause is determined; the database hash is unchanged; no product file was modified.
- CONDITIONAL COMPLETION – DOCUMENTED GAPS REMAIN: one or more acceptance criteria are unmet for a documented reason (for example an UNVERIFIED P1 or "not determined" TypeScript cause). List each gap.
- HALTED – REQUIRED EVIDENCE UNAVAILABLE: a halt condition from Section 0.2 occurred. State which one and what was saved.
- FAILED – VALIDATION REQUIREMENTS NOT MET: the database hash changed, a product or protected file was modified, or a truthfulness breach occurred.

## 10. ABSOLUTE STOP

After A to D and the completion report, stop for review. Do not execute AIG-DLP-0.1E. Do not begin AIG-DLP-1. Do not write product code, run migrations, modify databases, rotate keys, connect to live vendors, enable monitoring, ingest employee or customer data, activate enforcement, or deploy.

## INVOCATION

Scope: [default: A through D, sequential, with a checkpoint after each | or a single invocation letter]
Change authorization: [default: LOCAL VALIDATION – documents written to the working tree, no staging or commits | optional: BRANCH-ONLY docs-only commit on branch NAME, exact paths only]
Disposable PostgreSQL instance authorized for read-only catalogue checks: [none | name and connection method by reference, never the credential]
Key-management sandbox authorized: [none | name]
Public web retrieval for vendor sources: [allowed | not allowed]
Named human reviewer for the post-stage sign-off: [optional]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
