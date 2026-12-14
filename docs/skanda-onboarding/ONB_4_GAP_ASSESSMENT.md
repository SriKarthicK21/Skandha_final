# SKANDA ADAPTIVE TENANT ONBOARDING — ONB-4 Gap Assessment & Baseline
## Architecture Gap Analysis, Symbol Audit, and Characterization Test Baseline

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Intelligent Tenant Onboarding |
| Phase | `ONB-4` (Enterprise Dynamic Questionnaire and Organizational Assessment Engine) |
| Document ID | `SKD-ONB-GAP-004` |
| Governing Directive | `docs/skanda-onboarding/ONB_4_PHASE_DIRECTIVE.md` (Directive ID: `ONB-4-EXEC-001`) |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `ai-guardian/gate-3b` |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect, UX Architect |
| Preflight Timestamp | `2026-11-19T12:05:53Z` |
| Status | **AUTHORITATIVE ARCHITECTURE GAP ASSESSMENT & TEST BASELINE** |

---

## 1. Executive Summary & Purpose

The objective of Phase `ONB-4` is to construct a single, unified, reusable, versioned, and deterministic dynamic questionnaire and assessment engine. This engine extends the modular foundations established in `ONB-2` (domain model, state machines, idempotent provisioning) and `ONB-3` (guided onboarding experience, wizard core, provider port, and condition evaluator).

This Gap Assessment inventories existing symbols, specifies missing capabilities, establishes strict boundaries for what must and must not be touched, and records the exact preflight characterization test baseline prior to any code modification.

---

## 2. Forensic Symbol Audit: What Exists

A comprehensive inspection of the repository located the following active symbols and components:

| Symbol / Component | File Location | Architectural Role & Current Implementation Status |
|---|---|---|
| `ConditionEvaluator` | `server/services/onboarding/questionnaire/ConditionEvaluator.ts` | **IMPLEMENTED (ONB-3)**: Pure declarative evaluator. Currently supports two-valued logic (`true`/`false`), operators `EQUALS`, `NOT_EQUALS`, `IN`, `NOT_IN`, `CONTAINS`, `IS_NOT_EMPTY`, compound `AND`/`OR`, and static cycle detection via DFS topological sort. |
| `QuestionDefinitionProvider` | `server/services/onboarding/questionnaire/QuestionDefinitionProvider.ts` | **IMPLEMENTED (ONB-3)**: Decoupled interface (`IQuestionDefinitionProvider`) defining `getQuestionsForStage`, `getQuestion`, `evaluateStageApplicability`, and `validateStageResponses`. |
| `PackQuestionProvider` | `server/services/onboarding/questionnaire/PackQuestionProvider.ts` | **IMPLEMENTED (ONB-3)**: In-memory adapter implementing `IQuestionDefinitionProvider` against `INTERIM_QUESTION_PACK`. Validates graph upon construction. |
| `interimQuestionPack` | `server/services/onboarding/questionnaire/interimQuestionPack.ts` | **IMPLEMENTED (ONB-3)**: Seeded question pack for Onboarding Stages 2, 3, 5, 6 with 12 structured questions. Production fail-safe default. |
| `questionnaire/types` | `server/services/onboarding/questionnaire/types.ts` | **IMPLEMENTED (ONB-3)**: Types `AnswerType`, `QuestionOption`, `SimpleCondition`, `CompoundCondition`, `QuestionDefinition`, `QuestionPack`. |
| `profileValidation` | `server/services/onboarding/profileValidation.ts` | **IMPLEMENTED (ONB-3)**: Server-side validation for tenant profile (NFC normalization, control character stripping, SSRF private/link-local/loopback blocking). |
| `PracticeSummaryEngine` | `server/services/onboarding/PracticeSummaryEngine.ts` | **IMPLEMENTED (ONB-3)**: Qualitative practice distribution engine (`yes`, `partially`, `no`, `notSure`, `notApplicable`). Strictly enforces DEC-02 (`scoringDisabled: true`). |
| `AssessmentInputSnapshot` | `server/services/onboarding/AssessmentInputSnapshot.ts` | **IMPLEMENTED (ONB-3)**: Structured snapshot generator for tenant profile, selected frameworks, and verified responses. |
| `OnboardingFeatureFlag` | `server/services/onboarding/OnboardingFeatureFlag.ts` | **IMPLEMENTED (ONB-2/3)**: Server-side flag (`skanda_onboarding_v2`, default `false`) with leak-proof uniform 404 handler. |
| `SchemaPresenceGuard` | `server/services/onboarding/SchemaPresenceGuard.ts` | **IMPLEMENTED (ONB-2/3)**: Runtime guard probing database schema for onboarding foundation tables. Emits honest 404 when tables are absent. |
| `EntitlementPort` | `server/services/onboarding/EntitlementPort.ts` | **IMPLEMENTED (ONB-2/3)**: Port and mock adapter validating tenant framework entitlements. |
| `onboardingV2Routes` | `server/routes/onboardingV2Routes.ts` | **IMPLEMENTED (ONB-3)**: Express router mounted at `/api/v2/onboarding` handling session lifecycle, profile, stage responses, and practice summary. |
| `GuidedOnboardingWizard` & Stages | `src/components/onboarding/v2/` | **IMPLEMENTED (ONB-3)**: Complete React wizard UI (Stages 1 through 8) with accessible live regions, responsive design, keyboard navigation, and autosave. |

---

## 3. Gap Analysis: What Is Missing

To satisfy the `ONB-4` enterprise assessment engine specification, the following architectural elements must be constructed:

| Subsystem | Missing Capability | Specification Reference |
|---|---|---|
| **Condition Engine** | Three-valued condition logic (`TRUE`, `FALSE`, `UNKNOWN`).<br>Declaration of `onUnknown` (`PENDING_DEPENDENCY` vs `SHOW`).<br>Operators: `NOT`, `EXISTS`, and type-restricted `GREATER_THAN`/`LESS_THAN` (numbers, percentages, ISO dates).<br>Branch state management: answers in de-selected branches become `INACTIVE` (with timestamp & reason) and are restored upon branch reactivation. | WP-4 (§5, §3) |
| **Question Schema & Limits** | Rich discriminated question schema supporting 19 question types (single/multi-choice, text, long text, number, percentage, date, dropdown, matrix, maturity, risk, doc ref, evidence ref, country, department, framework, asset classification, multi-step).<br>Allowlisted named validators (zero eval, zero dynamic regex).<br>Sanitized plain-text rendering.<br>Resource limits (questions per pack, options per question, nesting depth). | WP-3 (§5) |
| **Versioning & Immutability** | Cryptographic SHA-256 content hashing at publication.<br>Application-level and repository-level immutability enforcement for published versions.<br>Session pinning to original questionnaire version.<br>Explicit version carry-forward mechanism with per-question outcome (`CARRIED`, `CARRIED_NEEDS_CONFIRMATION`, `DROPPED_WITH_REASON`).<br>Segregation-of-duties approval workflow (author != reviewer != publisher). | WP-2, WP-5 (§5) |
| **Question Bank Content** | **13 Industry Packs**: Versioned data files marked `AI_AUTHORED`, `DRAFT`, `UNREVIEWED` for Technology/SaaS, Healthcare, BFSI, Retail/E-Commerce, Manufacturing, Telecommunications, Energy, Government, Education, Professional Services, Media, Logistics, Non-Profit.<br>**6 Framework Packs**: ISO/IEC 27001:2022, ISO/IEC 27701:2019, ISO/IEC 42001:2023, SOC 2, GDPR, India DPDP Act 2023.<br>Each pack equipped with an explicit Coverage Matrix and claims-scanner-compliant phrasing. | WP-6, WP-7 (§5) |
| **Adaptive Selection Engine** | Deterministic pure engine selecting applicable questions based on org profile, frameworks, and controlling responses.<br>Deterministic generation of skipped questions with human-readable reasons.<br>Transparent selection trace recording rule IDs and triggering inputs. | WP-8 (§5) |
| **Scoring Engine** | Clean decoupling of 5 distinct concepts: (1) completeness, (2) self-declared practice maturity (Levels 0–5), (3) control effectiveness (`NOT_ASSESSED`), (4) compliance status (`NOT_ASSESSED`), (5) risk indicators.<br>Fixed-point integer arithmetic (zero floating-point drift).<br>DEC-02 compliance (customer-facing maturity scores gated behind `skanda_assessment_maturity_scoring` flag, default off).<br>Rule-traceable recommendations. | WP-9 (§5) |
| **Frontend Integration** | Dynamic questionnaire renderer supporting Beginner and Professional mode wording variants (plain vs professional, identical stored answers).<br>Visual notification of inactive answers when controlling answers change.<br>Collapsed read-only view of skipped questions with reasons.<br>Contextual "Why am I being asked this?" explanations. | WP-10 (§5) |
| **Administration & Lifecycle** | Server-enforced administration endpoints (`/api/v2/questionnaires`) for creating packs, drafting versions, submitting for review, and publishing with segregation of duties.<br>Zero UI-only authorization controls. | WP-11 (§5) |
| **Persistence & Migration 018** | Rehearsed additive relational schema (`docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql`) covering questionnaire definitions, versions, sessions, responses, snapshots, and results.<br>Authoritative database `data/skanda.sqlite` remains 100% untouched. | WP-12 (§5) |

---

## 4. What Must Be Enhanced

1. **`ConditionEvaluator.ts`**: Backward-compatible enhancement to support 3-valued logic, `onUnknown`, enhanced operators, branch retention, and static resource/depth limits while maintaining full fidelity with ONB-3 callers.
2. **`questionnaire/types.ts`**: Extend types to cover the complete discriminated question union, state machines, scoring models, and selection traces.
3. **`onboardingV2Routes.ts` & New Assessment Routes**: Integrate questionnaire lifecycle endpoints under `/api/v2/questionnaires` and `/api/v2/assessments` behind `OnboardingFeatureFlag` and `SchemaPresenceGuard`.
4. **`GuidedOnboardingWizard.tsx`**: Enhance Stage 3 and Stage 5 components to consume dynamic question definitions and display inactive answer alerts.

---

## 5. What Must NOT Be Touched (Strict Non-Negotiables)

1. **Authoritative Database (`data/skanda.sqlite`)**: Read-only hash checks only. Zero DDL, zero migrations, zero writes.
2. **Production Feature Flags**: `skanda_onboarding_v2` and `skanda_assessment_maturity_scoring` remain disabled (`false`) by default.
3. **Existing ONB-2 / ONB-3 Domain Logic**: `OnboardingStateMachine`, `ProvisioningSaga`, `profileValidation`, `PracticeSummaryEngine`, and the 9 passing test suites must remain 100% operational with zero regressions.
4. **External Subsystems**: UCME-1E, LIRA-1, AI Guardian, and Navigator structures remain isolated. No cross-contamination.
5. **No Live AI**: Mode P (deterministic rule-based simulation) remains in force. No calls to external LLM providers.

---

## 6. Preflight Characterization Test Baseline

Prior to authoring ONB-4 code, the complete repository verification baseline was captured:

### 6.1 Onboarding Subsystem Master Test Suite (`tests/onboarding/run-all.ts`)
* **Execution Timestamp:** `2026-11-19T12:08:58Z`
* **Command:** `npx tsx tests/onboarding/run-all.ts`
* **Result:** Exit Code `0` | **9 / 9 Suites Passed** | **103 / 103 Tests Passed** | **0 Failures**
  1. `state-machines.test.ts`: 33 tests passed (Onboarding & Provisioning state machines).
  2. `provisioning-saga.test.ts`: 7 tests passed (Idempotence, retry, compensation).
  3. `repository-persistence.test.ts`: 8 tests passed (SQLite transactions, rowVersion).
  4. `security-and-idor.test.ts`: 8 tests passed (Multi-tenant isolation, cross-tenant 404).
  5. `questionnaire-provider.test.ts`: 10 tests passed (Condition evaluator, graph cycles).
  6. `profile-and-summary.test.ts`: 6 tests passed (SSRF guard, NFC normalization, practice summary).
  7. `api-v2-routes.test.ts`: 9 tests passed (REST endpoints, feature flag guard).
  8. `persona-walkthroughs.test.ts`: 4 tests passed (Personas A–D guided journeys).
  9. `security-and-regression.test.ts`: 18 tests passed (Comprehensive regression suite).

### 6.2 TypeScript Compilation Baseline (`npx tsc --noEmit`)
* **Execution Timestamp:** `2026-11-19T12:11:09Z`
* **Command:** `npm run lint` (`tsc --noEmit`)
* **Workspace Errors:** 163 diagnostic errors across 24 legacy files (predominantly in `server/services/PolicyDocxGenerator.ts` [64 errors] and `server/repositories/MySqlGrcRepository.ts` [43 errors]).
* **Onboarding Subsystem Errors:** **EXACTLY 0 ERRORS** across `server/services/onboarding/`, `src/components/onboarding/v2/`, and `tests/onboarding/`.
* **Counting Unit:** Compiler diagnostic messages.

### 6.3 Production Frontend Build Baseline (`npx vite build`)
* **Execution Timestamp:** `2026-11-19T12:12:12Z`
* **Command:** `node --max-old-space-size=8192 ./node_modules/vite/bin/vite.js build`
* **Result:** Exit Code `0` | **4,398 modules transformed** | Build time: 35.32s | Output in `dist/`.

### 6.4 Authoritative Database Checksum Verification
* **Path:** `data/skanda.sqlite`
* **Size:** `5,566,464 bytes`
* **SHA-256:** `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`
* **Siblings:** `-wal` (true), `-shm` (true), `-journal` (false).
* **Status:** Bit-for-bit identical with approved reference value.
