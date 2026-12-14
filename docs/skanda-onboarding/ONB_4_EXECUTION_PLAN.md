# SKANDA ADAPTIVE TENANT ONBOARDING — ONB-4 Master Execution Plan
## Detailed 12-Field Work Package Specification (WP-1 through WP-15)

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Intelligent Tenant Onboarding |
| Phase | `ONB-4` (Enterprise Dynamic Questionnaire and Organizational Assessment Engine) |
| Document ID | `SKD-ONB-PLAN-004` |
| Governing Directive | `docs/skanda-onboarding/ONB_4_PHASE_DIRECTIVE.md` (Sections 1, 4, 5) |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect, Delivery Lead |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `ai-guardian/gate-3b` |
| Persona Benchmark SHA-256 | `731a959dd4df4614fdefc5fbccff9ca4527f80e3192aaa9d71163c6dd8dcd98e` |
| Status | **AUTHORITATIVE PHASE EXECUTION PLAN** |

---

## 1. Program Strategy & Execution Invariants

Phase `ONB-4` implements a unified, versioned, and deterministic assessment engine. Execution is structured into 15 Work Packages (WP-1 to WP-15). In compliance with Directive §5, each work package is defined with 12 mandatory specification fields.

---

## 2. Work Package Inventory (12 Fields per WP)

### WP-1: Architecture, Semantic Contract & Dependency Assessment
1. **Scope:** Forensic gap analysis, semantic contract specification, persona benchmark definition, and master execution planning.
2. **Objectives:** Define 5 answer states, 4 applicability states, Kleene 3-valued truth tables, branch inactivation/restoration protocols, and pre-freeze persona expectations.
3. **Dependencies:** Verifiable ONB-3 baseline; untouched authoritative database.
4. **Deliverables:** `ONB_4_GAP_ASSESSMENT.md`, `QUESTIONNAIRE_ARCHITECTURE.md`, `PERSONA_EXPECTATIONS.md`, `ONB_4_EXECUTION_PLAN.md`.
5. **Files Affected:** `docs/skanda-onboarding/*`.
6. **Security Requirements:** No credentials or environment secrets in documentation; exact SHA-256 computation of benchmark files.
7. **Database Impact:** Strictly zero database access or modifications.
8. **API Impact:** None.
9. **Acceptance Criteria:** Gap assessment catalogs all symbols; semantic contract defines truth tables; persona specification frozen with SHA-256.
10. **Automated Tests:** Verification of file checksums; clean baseline test suite run (`tests/onboarding/run-all.ts`).
11. **Exit Conditions:** All four WP-1 documents persisted and validated.
12. **Rollback Strategy:** Delete drafted markdown documents from working tree.

---

### WP-2: Domain Enhancement & State Machines
1. **Scope:** Formal domain entities and state machine definitions for questionnaire lifecycle and assessment sessions.
2. **Objectives:** Define `QuestionnaireVersion` (`DRAFT`, `UNDER_REVIEW`, `APPROVED`, `PUBLISHED`, `DEPRECATED`, `ARCHIVED`) and `AssessmentSession` (`IN_PROGRESS`, `SUBMITTED`, `ABANDONED`) state machines with monotonic optimistic concurrency (`revision`).
3. **Dependencies:** WP-1 semantic contract.
4. **Deliverables:** Updated `docs/skanda-onboarding/STATE_MACHINES.md`; domain TypeScript entities and transition functions in `server/services/onboarding/questionnaire/domain/`.
5. **Files Affected:** `docs/skanda-onboarding/STATE_MACHINES.md`, `server/services/onboarding/questionnaire/domain/*`.
6. **Security Requirements:** Transition guards prevent skipping review/approval states; segregation of duties enforced.
7. **Database Impact:** Entity mapping defined; no authoritative DB modifications.
8. **API Impact:** Domain models define request/response DTO schemas for WP-12.
9. **Acceptance Criteria:** State transitions are pure, deterministic, and reject invalid transitions with typed errors.
10. **Automated Tests:** State machine transition unit tests in `tests/onboarding/questionnaire-state-machines.test.ts`.
11. **Exit Conditions:** All state transitions proven via automated tests.
12. **Rollback Strategy:** Revert domain files.

---

### WP-3: Question Schema & Validation Engine
1. **Scope:** Strongly typed discriminated union schema covering 19 question types and allowlisted validators.
2. **Objectives:** Implement question definitions with canonical keys, plain/professional wording, resource limits, and sanitization.
3. **Dependencies:** WP-1 semantic contract, WP-2 domain entities.
4. **Deliverables:** Schema definitions and validator classes in `server/services/onboarding/questionnaire/schema/`.
5. **Files Affected:** `server/services/onboarding/questionnaire/types.ts`, `server/services/onboarding/questionnaire/QuestionValidator.ts`.
6. **Security Requirements:** Prototype-pollution rejection (`__proto__`, `constructor`); zero eval/zero regex in user definitions; plain text sanitization.
7. **Database Impact:** None.
8. **API Impact:** Schema validation used across save and publish endpoints.
9. **Acceptance Criteria:** 19 question types supported; malicious payloads and oversized definitions rejected.
10. **Automated Tests:** Unit tests in `tests/onboarding/question-schema-validation.test.ts`.
11. **Exit Conditions:** Schema validation passes negative tests for malformed inputs.
12. **Rollback Strategy:** Discard modified schema files.

---

### WP-4: Condition Engine Enhancement & Three-Valued Logic
1. **Scope:** Enhance `ConditionEvaluator.ts` backward compatibly with Kleene 3-valued logic and branch state management.
2. **Objectives:** Implement `TRUE`/`FALSE`/`UNKNOWN`, `onUnknown` (`PENDING_DEPENDENCY`, `SHOW`), operators (`NOT`, `CONTAINS`, `EXISTS`, `GREATER_THAN`, `LESS_THAN`), cycle detection, depth limits, and branch inactivation/restoration.
3. **Dependencies:** WP-1 truth tables, WP-3 schema.
4. **Deliverables:** Enhanced `server/services/onboarding/questionnaire/ConditionEvaluator.ts`.
5. **Files Affected:** `server/services/onboarding/questionnaire/ConditionEvaluator.ts`.
6. **Security Requirements:** Algorithmic complexity bounds (max depth 15, max 1,000 steps); zero dynamic code evaluation.
7. **Database Impact:** None.
8. **API Impact:** Powers dynamic applicability calculations on all assessment routes.
9. **Acceptance Criteria:** Full truth-table parity; inactive answers retained and restored; 100% backward compatibility with ONB-3 tests.
10. **Automated Tests:** `tests/onboarding/condition-evaluator-3vl.test.ts`.
11. **Exit Conditions:** Characterization tests pass before and after; truth tables 100% green.
12. **Rollback Strategy:** Revert `ConditionEvaluator.ts` to git baseline.

---

### WP-5: Versioning & Publication Engine
1. **Scope:** Content hashing, publication lifecycle, immutability guards, and cross-version answer carry-forward.
2. **Objectives:** Compute SHA-256 of canonical definitions; enforce application-level immutability on published versions; pin in-flight sessions; implement segregation of duties (author != reviewer != publisher).
3. **Dependencies:** WP-2, WP-3, WP-4.
4. **Deliverables:** `server/services/onboarding/questionnaire/VersioningEngine.ts`.
5. **Files Affected:** `server/services/onboarding/questionnaire/VersioningEngine.ts`, `server/services/onboarding/questionnaire/PublicationGuard.ts`.
6. **Security Requirements:** Write refusal on published versions across all layers; tamper-evident hashing.
7. **Database Impact:** Immutability constraints designed for proposed migration.
8. **API Impact:** Publication and carry-forward endpoints in WP-12.
9. **Acceptance Criteria:** Published versions immutable; session pinning verified; carry-forward tracks per-question outcomes.
10. **Automated Tests:** `tests/onboarding/questionnaire-versioning.test.ts`.
11. **Exit Conditions:** Immutability proven via negative write tests.
12. **Rollback Strategy:** Remove versioning engine files.

---

### WP-6: Industry Question Packs (13 Packs)
1. **Scope:** Author 13 industry-specific discovery question packs as versioned structured data.
2. **Objectives:** Provide packs for Tech/SaaS, Healthcare, BFSI, Retail, Manufacturing, Telecom, Energy, Government, Education, Professional Services, Media, Logistics, Non-Profit. Mark all as `AI_AUTHORED`, `DRAFT`, `UNREVIEWED`.
3. **Dependencies:** WP-3 schema, WP-4 condition evaluator.
4. **Deliverables:** `server/services/onboarding/questionnaire/packs/industry/*`.
5. **Files Affected:** New pack files in industry pack directory; pack index registry.
6. **Security Requirements:** Zero unverified compliance claims; regulated regimes phrased as "regimes to review".
7. **Database Impact:** Stored as versioned data; fail-safe default provider retains interim pack.
8. **API Impact:** Retrieved via `/api/v2/questionnaires/packs`.
9. **Acceptance Criteria:** 13 packs load cleanly; graph validation proves zero cycles; all marked `UNREVIEWED`.
10. **Automated Tests:** Pack graph validation test in `tests/onboarding/industry-packs.test.ts`.
11. **Exit Conditions:** All 13 packs compile and validate without error.
12. **Rollback Strategy:** Delete industry pack directory.

---

### WP-7: Framework Question Packs (6 Frameworks)
1. **Scope:** Author 6 framework discovery packs (ISO 27001:2022, ISO 27701:2019, ISO 42001:2023, SOC 2, GDPR, DPDP Act 2023).
2. **Objectives:** Context-gathering questions with explicit Coverage Matrices, clause identifiers, and `CANDIDATE_MAPPING_UNVERIFIED` tags.
3. **Dependencies:** WP-3, WP-4.
4. **Deliverables:** `server/services/onboarding/questionnaire/packs/framework/*`.
5. **Files Affected:** Framework pack definitions; `QUESTION_BANK_CATALOG.md`.
6. **Security Requirements:** Zero copyright clause text infringement; zero compliance assertions.
7. **Database Impact:** None.
8. **API Impact:** Integrated into framework selection in onboarding and assessment flows.
9. **Acceptance Criteria:** 6 framework packs authored with Coverage Matrices; zero claims scanner violations.
10. **Automated Tests:** Framework pack integrity tests in `tests/onboarding/framework-packs.test.ts`.
11. **Exit Conditions:** Coverage matrices complete; claims scanner verification passes.
12. **Rollback Strategy:** Delete framework pack files.

---

### WP-8: Adaptive Question Selection Engine
1. **Scope:** Deterministic, pure service selecting applicable questions and computing transparent skip reasons.
2. **Objectives:** Map profile inputs and controlling responses to applicable questions; record human-readable skip reasons; emit selection trace with rule IDs.
3. **Dependencies:** WP-4, WP-6, WP-7.
4. **Deliverables:** `server/services/onboarding/questionnaire/AdaptiveSelectionEngine.ts`.
5. **Files Affected:** `server/services/onboarding/questionnaire/AdaptiveSelectionEngine.ts`.
6. **Security Requirements:** Pure deterministic logic; zero AI hallucination; zero unverified tenant claims.
7. **Database Impact:** None.
8. **API Impact:** Powers dynamic question retrieval and wizard rendering.
9. **Acceptance Criteria:** Byte-identical outputs for identical inputs; explainable selection traces.
10. **Automated Tests:** `tests/onboarding/adaptive-selection.test.ts`.
11. **Exit Conditions:** Determinism proven across repeated runs.
12. **Rollback Strategy:** Revert selection engine.

---

### WP-9: Deterministic Fixed-Point Scoring & Practice Maturity Engine
1. **Scope:** Configurable scoring engine cleanly separating the 5 evaluation concepts.
2. **Objectives:** Implement fixed-point arithmetic for completeness %, self-declared maturity (Levels 0–5), evidence availability count, and risk indicators. Enforce `NOT_ASSESSED` for control effectiveness and compliance status. Enforce DEC-02 server-side gate.
3. **Dependencies:** WP-1 semantic contract, WP-8 selection engine.
4. **Deliverables:** `server/services/onboarding/questionnaire/ScoringEngine.ts`, `docs/skanda-onboarding/ASSESSMENT_SCORING_MODEL.md`.
5. **Files Affected:** `server/services/onboarding/questionnaire/ScoringEngine.ts`, documentation.
6. **Security Requirements:** Decimal/integer fixed-point arithmetic (zero float drift); gate customer maturity scores behind flag.
7. **Database Impact:** Results model designed for persistence.
8. **API Impact:** Result endpoints return 5 separated fields; maturity gated if flag disabled.
9. **Acceptance Criteria:** Recomputation reproduces exact byte-identical scores; unknown/inactive answers never scored as Level 0.
10. **Automated Tests:** `tests/onboarding/scoring-engine.test.ts`.
11. **Exit Conditions:** Fixed-point rounding and concept separation verified.
12. **Rollback Strategy:** Revert scoring engine files.

---

### WP-10: Frontend Dynamic Questionnaire Integration
1. **Scope:** Extend `GuidedOnboardingWizard.tsx` and author modular questionnaire components for dynamic rendering.
2. **Objectives:** Support dynamic question rendering, Beginner vs Professional wording modes, inactive answer alerts, collapsed skipped questions list, and "Why am I being asked this?" tooltips.
3. **Dependencies:** WP-3 schema, WP-4 conditions, WP-8 selection engine.
4. **Deliverables:** React components in `src/components/onboarding/v2/questionnaire/`.
5. **Files Affected:** `src/components/onboarding/v2/GuidedOnboardingWizard.tsx`, new questionnaire components.
6. **Security Requirements:** XSS protection (all text rendered as text nodes); zero raw answers in client logs; WCAG 2.2 AA accessibility.
7. **Database Impact:** None.
8. **API Impact:** Consumes `/api/v2/questionnaires` and `/api/v2/assessments`.
9. **Acceptance Criteria:** Switching modes preserves identical stored answers; inactive answers visibly flagged; keyboard navigable.
10. **Automated Tests:** React component testing and Vite build verification.
11. **Exit Conditions:** Production build compiles cleanly (`vite build` exit code 0).
12. **Rollback Strategy:** Revert UI component changes.

---

### WP-11: Questionnaire Administration & Lifecycle Governance
1. **Scope:** Server-enforced administration endpoints for authoring, reviewing, and publishing question packs.
2. **Objectives:** Implement RBAC checks (author, reviewer, publisher, platform admin) and segregation of duties.
3. **Dependencies:** WP-2 state machines, WP-5 versioning engine.
4. **Deliverables:** Admin service and routes in `server/services/onboarding/questionnaire/admin/`.
5. **Files Affected:** `server/routes/questionnaireAdminRoutes.ts`, admin service.
6. **Security Requirements:** Author cannot approve or publish their own version; ordinary tenant users rejected with HTTP 403.
7. **Database Impact:** None on authoritative DB.
8. **API Impact:** Admin routes mounted under `/api/v2/questionnaires/admin`.
9. **Acceptance Criteria:** Segregation of duties strictly enforced; single-admin fallback marked per DEC-06.
10. **Automated Tests:** `tests/onboarding/questionnaire-admin-rbac.test.ts`.
11. **Exit Conditions:** Unauthorized transitions rejected with HTTP 403.
12. **Rollback Strategy:** Remove admin routes.

---

### WP-12: REST API Persistence & Additive Migration 018 Rehearsal
1. **Scope:** REST API endpoints under `/api/v2/questionnaires` and `/api/v2/assessments`; additive DDL script in `docs/skanda-onboarding/proposed-migrations/`.
2. **Objectives:** Implement tenant-isolated persistence repository; rehearse full 6-step migration lifecycle on disposable SQLite DB outside repository.
3. **Dependencies:** WP-2 through WP-11.
4. **Deliverables:** `server/routes/assessmentV2Routes.ts`, `server/services/onboarding/questionnaire/persistence/*`, migration `018_enterprise_questionnaire_engine.sql`.
5. **Files Affected:** Routes, persistence services, proposed migration scripts.
6. **Security Requirements:** Multi-tenant isolation enforced from verified JWT context; SQL injection parameterization; mass-assignment filtering.
7. **Database Impact:** Authoritative DB `data/skanda.sqlite` strictly UNTOUCHED. Disposable DB used for rehearsal.
8. **API Impact:** Fully mounted and guarded by `OnboardingFeatureFlag` and `SchemaPresenceGuard`.
9. **Acceptance Criteria:** 6-step migration protocol rehearsal passes; SchemaPresenceGuard emits honest 404 on unmigrated DB.
10. **Automated Tests:** `tests/onboarding/assessment-persistence-rehearsal.test.ts`.
11. **Exit Conditions:** Rehearsal log proves clean apply, atomicity under failure, and rollback.
12. **Rollback Strategy:** Remove route and migration files.

---

### WP-13: Comprehensive Security Hardening & Canary Leakage Defense
1. **Scope:** STRIDE security audit, IDOR verification, SQLi, XSS, prototype pollution, and canary token leakage testing.
2. **Objectives:** Prove zero cross-tenant leakage, zero SQLi vulnerabilities, zero prototype pollution, and zero canary token leakage into logs/caches.
3. **Dependencies:** WP-12 routes and persistence.
4. **Deliverables:** `docs/skanda-onboarding/SECURITY_REVIEW.md`; security test suite.
5. **Files Affected:** `docs/skanda-onboarding/SECURITY_REVIEW.md`, `tests/onboarding/security-hardening-v4.test.ts`.
6. **Security Requirements:** All free-text inputs sanitized; parameterized queries only; zero answer data in logs.
7. **Database Impact:** Disposable test DB only.
8. **API Impact:** None.
9. **Acceptance Criteria:** Canary tokens completely absent from logs, error messages, and audit ledger; cross-tenant requests return 404.
10. **Automated Tests:** `tests/onboarding/security-hardening-v4.test.ts`.
11. **Exit Conditions:** 100% security assertions green.
12. **Rollback Strategy:** Discard security test additions.

---

### WP-14: Comprehensive Verification, Regression & Persona Tests (Personas A–E)
1. **Scope:** Full validation suite covering unit, integration, regression, and Personas A through E against `PERSONA_EXPECTATIONS.md`.
2. **Objectives:** Execute all existing ONB-3 suites; execute new ONB-4 suites; execute Personas A–E end-to-end; verify TypeScript clean baseline; verify Vite production build.
3. **Dependencies:** WP-1 through WP-13.
4. **Deliverables:** `tests/onboarding/persona-expectations.test.ts`, master test runner update.
5. **Files Affected:** Test suites in `tests/onboarding/`.
6. **Security Requirements:** Synthetic test data only; zero production credentials.
7. **Database Impact:** Disposable SQLite databases only.
8. **API Impact:** None.
9. **Acceptance Criteria:** 100% tests pass; Personas A–E satisfy frozen benchmark; zero new TypeScript diagnostics in onboarding files.
10. **Automated Tests:** `npx tsx tests/onboarding/run-all.ts`.
11. **Exit Conditions:** All test suites green; Vite build passes with exit code 0.
12. **Rollback Strategy:** N/A (read-only verification).

---

### WP-15: Final Documentation, Verification & Gate 4 Handoff
1. **Scope:** Author all mandated phase reports, update governance registers, verify authoritative database hash, and halt at Gate 4.
2. **Objectives:** Deliver `ONB_4_PHASE_REPORT.md`, `ONB_4_DEPENDENCY_VERIFICATION.md`, update `IMPLEMENTATION_LOG.md`, `PHASE_STATUS.md`, `DECISIONS.md`, and `AUTHORIZATION_MATRIX.md`.
3. **Dependencies:** WP-1 through WP-14 completed.
4. **Deliverables:** Final documentation package; postflight database hash evidence.
5. **Files Affected:** `docs/skanda-onboarding/*`.
6. **Security Requirements:** Accurate status labeling (`IMPLEMENTED`, `TESTED`, `VERIFIED`, `BLOCKED`, `AWAITING APPROVAL`); zero fabrication.
7. **Database Impact:** Pre- and post-flight SHA-256 comparison proving zero modification.
8. **API Impact:** None.
9. **Acceptance Criteria:** All Gate 4 criteria satisfied; dependencies and conditions documented; explicit stop at gate.
10. **Automated Tests:** Postflight database hash verification script.
11. **Exit Conditions:** Phase report published and execution halted.
12. **Rollback Strategy:** None required.
