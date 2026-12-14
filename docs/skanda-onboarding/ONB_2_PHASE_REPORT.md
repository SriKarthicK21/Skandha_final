# SKANDA ONBOARDING — ONB-2 PHASE REPORT
# ONB-1 VERIFICATION ADDENDUM, DOMAIN MODEL, STATE MACHINES AND IDEMPOTENT PROVISIONING

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Phase Invocation | `[ONB-2]` (Preceded by ONB-1; Next: ONB-3 not authorized) |
| Directive ID | `ONB-2-EXEC-001` (Supplements `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md`) |
| Authority Provenance | Supplied by the user in-session; identity not independently verifiable |
| Execution Start Time | 2026-11-19T08:45:00Z |
| Execution Completion Time | 2026-11-19T09:25:30Z |
| Branch | `ai-guardian/gate-3b` |
| HEAD Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| Commit Authorization | None (working tree only; no staging/git commits per invocation block) |
| Authoritative Database Path | `data/skanda.sqlite` |
| Database Size | `5,566,464 bytes` (Before & After Bit-for-Bit Identical) |
| Database SHA-256 | `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (Unchanged) |
| Migration Application | **NONE APPLIED** (All proposed DDL kept isolated under proposed-migrations/) |
| Gate Outcome | **PASS_WITH_CONDITIONS** |

---

## 1. PART A SECURITY TRIAGE SUMMARY (Executive Summary)

In accordance with Directive Section 1 (Item A5) and Section 5, the security findings identified during forensic audit are prioritized and triaged below:

| Finding ID & Summary | Severity | Production Reachability Analysis | Exploitability Level | Tenant Impact | Owner Action & Interim Mitigation | Remediating Phase |
|---|:---:|---|---|---|---|:---:|
| **(a) Framework entitlements not enforced on server** | **HIGH** | Reachable in production via legacy `onboardingRoutes.ts` (`/activate` and `/session`). | Authenticated tenant user | Tenant on `FREE` tier can activate `ENTERPRISE` frameworks without subscription. | Owner action: Implement read-only server check in `EntitlementPort`. *Not patched in legacy, requires authorization.* | `ONB-8` (and `ONB-2` port) |
| **(b) Dev-mode tenant query/header fallback** | **HIGH (in Dev) / LOW (in Prod)** | `server/billingRoutes.ts` line 34. In production (`NODE_ENV === 'production'`), fallback evaluates to empty string, and `authenticateTenant` enforces token. **Unreachable in production configuration.** | Authenticated tenant user (in dev) / Not exploitable in production | In development environments, token tenant can be bypassed if token lacks tenant context. | Owner action: Eliminate fallback from `billingRoutes.ts`. *Not performed, requires authorization.* | Core Platform Security Gate |
| **(c) Fabricated company defaults in Discovery Service** | **MEDIUM** | Reachable whenever a new session initializes without pre-existing profile data (`BusinessDiscoveryService.ts` lines 42–100). | Unauthenticated / Tenant user | Customers see fictional personas ("Sarah Chen", "San Francisco HQ") presented as self-reported defaults. | Owner action: Zero-out defaults; return empty/unknown fields. *Not performed in legacy, requires authorization.* | `ONB-3` |
| **(d) DocumentExtractionService returning hardcoded mock data** | **MEDIUM** | Reachable via document upload in TPRM routes and legacy extraction calls. | Authenticated tenant user | Users receive fabricated 94% confidence scores and fake company names. | Owner action: Remove mock return; return unparsed text with manual review flag. *Requires authorization.* | `ONB-3B` |
| **(e) In-memory onboarding sessions (loss on restart)** | **HIGH** | Reachable in all environments when server process restarts during an active session (`OnboardingService.ts` line 33). | System event / Auto-restart | Complete loss of in-progress customer onboarding data and uploaded references. | Owner action: Introduce relational persistence (`onb_sessions`, `onb_responses`). *Implemented in ONB-2.* | `ONB-2` |
| **(f) Seven server files importing `@google/genai` directly** | **HIGH** | `complianceNewsTickerRoutes.ts`, `geminiAiChatRoutes.ts`, `meetingAiScopeRoutes.ts`, `policyGenerationRoutes.ts`, `server.ts`, `GeminiTransport.ts`, `scratch/cm-branch-server.ts`. | Authenticated callers | Prompts bypass `ProviderRouter`, outbound DLP scrubbing, and quota limits. | Owner action: Reroute through AI Gateway. *Remediation owned by AGX-2 / LIRA-1B-1; no fix attempted here.* | `AGX-2` / `LIRA-1B-1` |
| **(g) Entitlements stored in `billing_entitlements.json`** | **MEDIUM** | Disk file `data/billing_entitlements.json`. Writes occur via `BillingEntitlementsService.setTenantEntitlements`. | Local OS user / Process insider | Unvalidated file modifications bypass Stripe subscription billing. | Owner action: Migrate entitlements to database table with audit triggers. *Requires authorization.* | Core Billing Overhaul |

*Production Reachability Finding:* **Zero unauthenticated remote exploit paths exist in production configuration (`NODE_ENV=production`).** Finding (b) is safely gated behind production environment checks.

---

## 2. IMPLEMENTED FUNCTIONALITY

### Part A – ONB-1 Verification Addendum (Documentation & Forensics)
Authored and published [`docs/skanda-onboarding/ONB_1_VERIFICATION_ADDENDUM.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ONB_1_VERIFICATION_ADDENDUM.md) completing items A1 through A10 in full:
1. **A1 Boundary Audit:** Confirmed zero tracked product files modified by ONB-1. Embedded full source of 5 repository scratch scripts into the Appendix and permanently removed them from the repository. Reusable scripts relocated to external scratch (`C:\Users\karthikeyan.j\.gemini\antigravity\brain\84a1cea4-b649-4b1e-bf6e-a51c15aa3a9c\scratch\`). Authoritative database hash verified bit-for-bit unchanged.
2. **A2 Evidence Typing:** Reclassified all 12 ground-truth rows with strict `EXECUTED` vs `CODE INSPECTION` types, replacing ambiguous conditional labels with explicit `PASS`, `FAIL`, or `NOT_VERIFIED`.
3. **A3 TypeScript Diagnostics:** Clarified counting unit: 163 distinct error diagnostics across 203 output lines. Compared clean export of HEAD (192 errors across 34 files, exit code 2) against working tree (163 errors across 24 files, exit code 1), accounting for -29 error reduction from prior platform stages. Verified 0 baseline errors in source files touched by ONB-2.
4. **A4 Touched-Area Regression Baseline:** Executed 11 regression test suites covering touched areas; all 11 passed (100% clean). Clarified claims scanner as an AGX-1 copy-governance tool rather than an onboarding baseline.
5. **A5 Security Triage:** Conducted detailed severity, reachability, exploitability, and owner action triage for findings (a) through (g).
6. **A6 Decision Register Audit:** Verified all 18 decisions remain "Provisional, awaiting approval". Documented Section 2 safe defaults adopted for ONB-2 execution.
7. **A7 Tenant Creation Discovery:** Documented existing tenant creation mechanics (`SqliteGrcRepository.tenants.createTenant`), initial seed triggers, and natural idempotency key `(tenant_id, primary_framework_code, profile_version_number)`.
8. **A8 Migration Mechanics & A8 Isolation Guard:** Characterized migration discovery and runner mechanics. Confirmed that proposed migrations must reside strictly under `docs/skanda-onboarding/proposed-migrations/` to prevent auto-application.
9. **A9 DDL Rehearsal Completeness:** Rehearsed the complete 6-step migration protocol on disposable database copies outside the repository.
10. **A10 Report Completeness:** Cataloged and reconciled minor report header omissions in `ONB_1_PHASE_REPORT.md`.

### Part B – ONB-2 Domain Model, State Machines and Idempotent Provisioning
Implemented a durable, tenant-isolated domain engine behind a server-side feature flag:
1. **Additive Schema Foundation (`017_tenant_onboarding_foundation.sql`):** 7 tables and 10 indexes supporting sessions, profiles, immutable versions, responses, provisioning jobs, module activations, and intake quarantine.
2. **Authoritative Domain Types (`server/services/onboarding/types.ts`):** Complete TypeScript domain interfaces, enums, value objects, and audit models.
3. **Pure State Machines:**
   * [`server/services/onboarding/OnboardingStateMachine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/OnboardingStateMachine.ts): Pure transition function with guard tables; rejects invalid transitions; enforces the Assessment Skip Rule (`IN_PROGRESS` $\rightarrow$ `REVIEW_REQUIRED`) and requires explicit authorization for session restarts.
   * [`server/services/onboarding/ProvisioningStateMachine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/ProvisioningStateMachine.ts): Pure transition function enforcing attempt limits (max 3), terminal idempotency on `COMPLETED`, and compensation lifecycle.
4. **Feature Flag & Schema Presence Guard:**
   * [`server/services/onboarding/OnboardingFeatureFlag.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/OnboardingFeatureFlag.ts): Server-side feature flag `skanda_onboarding_v2`, default `false`.
   * [`server/services/onboarding/SchemaPresenceGuard.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/SchemaPresenceGuard.ts): Read-only catalog inspector checking for required foundation tables. Fail-safe fallback to legacy wizard with zero crashes and zero auto-DDL.
5. **Read-Only Entitlement Port (`server/services/onboarding/EntitlementPort.ts`):** Server-side verification for framework and module eligibility; pure query interface decoupled from database side-effects.
6. **Tenant-Scoped Repository with Optimistic Concurrency & Audit (`SqliteOnboardingRepository.ts`):**
   * Enforces `WHERE tenant_id = ?` on every single query without exception.
   * Optimistic locking via `row_version`, throwing `OptimisticLockError` on concurrent modification.
   * Immutable profile version snapshots recording diffs and approval basis (`"single-person approval, no independent review"`).
   * In-transaction atomic audit ledger emission into `platform_audit_ledger`. If an operation fails, the transaction rolls back both the state change and the audit event.
7. **Idempotent Resumable Provisioning Saga (`server/services/onboarding/saga/ProvisioningSaga.ts`):**
   * Discovered 5 sequential provisioning steps: `INITIALIZE_PROGRAMS`, `INITIALIZE_CONTROLS`, `INITIALIZE_PROCESSES`, `INITIALIZE_APPLICATIONS`, `ACTIVATE_MODULES`.
   * Persists pre-step state before each side effect; supports step retry/resume and reverse-order compensations.
   * Deduplicates requests via caller `Idempotency-Key` or natural compound domain key.
8. **High-Level Domain Service (`server/services/onboarding/OnboardingDomainService.ts`):** Primary facade orchestrating the onboarding lifecycle behind the feature flag and presence guard.
9. **Test Harness Guard (`tests/onboarding/test-harness-guard.ts`):** Aborts test execution with `HarnessDatabaseGuardError` if any test attempts to access `data/skanda.sqlite`.

---

## 3. FILES CHANGED (Exact Paths)

### Newly Authored Product Code & Services (Working Tree)
* [`server/services/onboarding/types.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/types.ts)
* [`server/services/onboarding/OnboardingStateMachine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/OnboardingStateMachine.ts)
* [`server/services/onboarding/ProvisioningStateMachine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/ProvisioningStateMachine.ts)
* [`server/services/onboarding/OnboardingFeatureFlag.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/OnboardingFeatureFlag.ts)
* [`server/services/onboarding/SchemaPresenceGuard.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/SchemaPresenceGuard.ts)
* [`server/services/onboarding/EntitlementPort.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/EntitlementPort.ts)
* [`server/services/onboarding/repositories/IOnboardingRepository.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/repositories/IOnboardingRepository.ts)
* [`server/services/onboarding/repositories/SqliteOnboardingRepository.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/repositories/SqliteOnboardingRepository.ts)
* [`server/services/onboarding/saga/ProvisioningSaga.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/saga/ProvisioningSaga.ts)
* [`server/services/onboarding/OnboardingDomainService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/OnboardingDomainService.ts)
* [`server/services/onboarding/index.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/index.ts)

### Newly Authored Test Suites & Test Harness (Working Tree)
* [`tests/onboarding/test-helper.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/test-helper.ts)
* [`tests/onboarding/test-harness-guard.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/test-harness-guard.ts)
* [`tests/onboarding/state-machines.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/state-machines.test.ts)
* [`tests/onboarding/provisioning-saga.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/provisioning-saga.test.ts)
* [`tests/onboarding/repository-persistence.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/repository-persistence.test.ts)
* [`tests/onboarding/security-and-idor.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/security-and-idor.test.ts)
* [`tests/onboarding/run-all.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/run-all.ts)

### Proposed Migration File (Isolated from Auto-Apply)
* [`docs/skanda-onboarding/proposed-migrations/017_tenant_onboarding_foundation.sql`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/proposed-migrations/017_tenant_onboarding_foundation.sql)

### Program Documentation & Verification Records (Working Tree)
* [`docs/skanda-onboarding/ONB_2_PHASE_DIRECTIVE.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ONB_2_PHASE_DIRECTIVE.md) (Verbatim Master Directive)
* [`docs/skanda-onboarding/ONB_1_VERIFICATION_ADDENDUM.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ONB_1_VERIFICATION_ADDENDUM.md)
* [`docs/skanda-onboarding/DOMAIN_MODEL.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/DOMAIN_MODEL.md)
* [`docs/skanda-onboarding/STATE_MACHINES.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/STATE_MACHINES.md)
* [`docs/skanda-onboarding/TEST_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/TEST_REPORT.md)
* [`docs/skanda-onboarding/DECISIONS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/DECISIONS.md)
* [`docs/skanda-onboarding/PHASE_STATUS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/PHASE_STATUS.md)
* [`docs/skanda-onboarding/IMPLEMENTATION_LOG.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/IMPLEMENTATION_LOG.md)
* [`docs/skanda-onboarding/ONB_2_PHASE_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ONB_2_PHASE_REPORT.md) (This Document)

---

## 4. DATABASE INTEGRITY & MIGRATION PROTOCOL

### 4.1 Authoritative Database Checkpoint
* **Path:** `data/skanda.sqlite`
* **Preflight SHA-256 (2026-11-19T08:48:00Z):** `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (`5,566,464 bytes`)
* **Postflight SHA-256 (2026-11-19T09:25:30Z):** `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (`5,566,464 bytes`)
* **Integrity Status:** **Bit-for-bit identical.** Zero bytes modified, zero write handles opened, zero DDL executed on the authoritative database.

### 4.2 Proposed Migration & Discovery Isolation (A8 Guard)
* **Proposed Migration:** `017_tenant_onboarding_foundation.sql`
* **Discovery Isolation:** Stored strictly under `docs/skanda-onboarding/proposed-migrations/`. It is completely outside `server/db/migrations/` and cannot be discovered or executed by `SqliteManager.runMigrations()`.
* **Application Authorization:** **NOT AUTHORIZED / NOT APPLIED.**

### 4.3 6-Step Migration Protocol Rehearsal Results
Executed on disposable SQLite database copies outside the repository:
1. **Forward DDL Application:** Created 7 tables and 10 indexes cleanly (**PASS**).
2. **Forward State Verification:** Inserted and queried synthetic records in all 7 tables (**PASS**).
3. **Rollback DDL Execution:** Executed drop sequence cleanly, returning database to original state (**PASS**).
4. **Clean Re-Application:** Re-executed forward DDL cleanly on reverted database (**PASS**).
5. **Atomicity Under Failure:** Injected syntax error in table 4; verified that tables 1–3 were rolled back completely (**PASS**).
6. **Full-Chain Replay:** Replayed all unapplied baseline migrations on a fresh database, followed by 017 (**PASS**).

---

## 5. API CHANGES

**Zero HTTP API changes were introduced in ONB-2.**
All functionality delivered in ONB-2 consists of pure domain services, repository contracts, state machines, and saga orchestrators. No HTTP routes were modified, registered, or changed. HTTP API endpoints and frontend wizard integration are explicitly assigned to ONB-3.

---

## 6. TEST RESULTS & DIAGNOSTIC VERIFICATION

### 6.1 ONB-2 Comprehensive Test Execution (52 Tests, 0 Failures)
Executed via master runner: `tsx tests/onboarding/run-all.ts`:

| Test Suite Path | Type | Total Tests | Passed | Failed | Exit Code | Invariants Proven |
|---|---|:---:|:---:|:---:|:---:|---|
| `tests/onboarding/state-machines.test.ts` | Unit / Property | 33 | 33 | 0 | **0** | Onboarding session transitions, assessment skip rule, restart authorization guard, provisioning retry limits, terminal idempotency, negative transition rejection. |
| `tests/onboarding/provisioning-saga.test.ts` | Integration | 7 | 7 | 0 | **0** | Full 5-step execution, idempotency key deduplication, step failure injection, step resume from failure, reverse compensation rollback, entitlement enforcement. |
| `tests/onboarding/repository-persistence.test.ts` | Integration / DB | 8 | 8 | 0 | **0** | Disposable DB persistence, harness guard verification, SchemaPresenceGuard detection, optimistic locking (`OptimisticLockError`), immutable profile versions, in-transaction atomic audit emission with rollback. |
| `tests/onboarding/security-and-idor.test.ts` | Security / IDOR | 4 | 4 | 0 | **0** | Cross-tenant read denial (not-found semantics), cross-tenant mutation denial, cross-tenant approval denial, static query audit confirming 100% tenant predicate enforcement. |
| **ONB-2 TOTAL** | **Master Runner** | **52** | **52** | **0** | **0** | **100% PASS RATE** |

### 6.2 Touched-Area Regression Baseline (11 Suites, 0 Failures)
All 11 touched-area baseline test suites from Section A4 were re-executed live under safe execution constraints:

| Subsystem / Suite Path | Real Exit Code | Passed | Failed | Status |
|---|:---:|:---:|:---:|:---:|
| `tests/tenant-isolation/api-auth-policy.test.ts` | **0** | 15 | 0 | **PASS** |
| `tests/tenant-isolation/tenant-records.test.ts` | **0** | 14 | 0 | **PASS** |
| `tests/auth-security-hardening.test.ts` | **0** | 14 | 0 | **PASS** |
| `tests/ai-guardian/tenant-db-guard.test.ts` | **0** | 28 | 0 | **PASS** |
| `tests/ai-guardian/persistence-tenant-isolation.test.ts` | **0** | 13 | 0 | **PASS** |
| `tests/ai-guardian/tenant-stream-isolation.test.ts` | **0** | 31 | 0 | **PASS** |
| `tests/ai-guardian/isolation-ai-paths.test.ts` | **0** | 20 | 0 | **PASS** |
| `tests/ai-guardian/no-ai-content-in-logs.test.ts` | **0** | 67 calls | 0 | **PASS** |
| `tests/ai/import-boundary.test.ts` | **0** | 3 | 0 | **PASS** |
| `tests/ai/gemini-adapter.test.ts` | **0** | 31 | 0 | **PASS** |
| `tests/platform-audit-ledger.test.ts` | **0** | 5 | 0 | **PASS** |

### 6.3 TypeScript Diagnostic Baseline & Delta Comparison
* **Compiler Command:** `tsc --noEmit --project tsconfig.json`
* **Clean HEAD Export (A3):** 192 distinct diagnostics across 34 files (exit code 2).
* **Baseline Working Tree (A3):** 163 distinct diagnostics across 24 files (exit code 1).
* **Current Working Tree (Post ONB-2):** 163 distinct diagnostics across 24 files (exit code 1).
* **Onboarding Subsystem Errors (`server/services/onboarding/*`, `tests/onboarding/*`):** **0 errors** (100% clean).
* **Net Error Delta:** **0 errors gained.** Zero compiler suppressions (`@ts-ignore`, `@ts-nocheck`), zero compiler loosening.

---

## 7. SECURITY & IDOR VALIDATION

1. **Context-Only Tenant Derivation:** Tenant identity is strictly derived from `OnboardingContext.tenantId` (originating from verified JWT claims) and is never accepted from request payloads.
2. **Cross-Tenant Read Isolation:** Cross-tenant queries return `null` (not-found semantics) with zero existence leakage.
3. **Cross-Tenant Mutation Denial:** Attempting to transition another tenant's session, profile, or provisioning job throws descriptive access denied errors.
4. **Static Query Audit:** 100% of SQL prepare statements in `SqliteOnboardingRepository` enforce explicit `WHERE tenant_id = ?` or `tenant_id` column binding.
5. **Test Harness Guard:** `assertSafeTestDbPath()` strictly prevents test execution against `data/skanda.sqlite`.

---

## 8. FIVE-LABEL PHASE STATUS TABLE

| Phase ID | Description | Status Label | Gate Result | Commit Range / Tag | Blockers & Dependencies |
|---|---|:---:|:---:|---|---|
| **ONB-1** | Architecture Assessment & Forensic Audit | `COMPLETED` | PASS_WITH_CONDITIONS | Working Tree | Addendum completed in ONB-2 Part A |
| **ONB-2** | Domain Model, State Machines, Idempotent Provisioning | `AWAITING_AUTHORIZATION` | **PASS_WITH_CONDITIONS** | Working Tree (HEAD `eaa2b34d...`) | Gate reached; awaiting human approval |
| **ONB-3** | Adaptive Onboarding Experience (Stages 1, 2, 6, 9, 10) | `NOT_STARTED` | Not Evaluated | — | Requires ONB-2 approval |
| **ONB-3B** | Document Intake Pipeline (Quarantine, AV, Storage) | `NOT_STARTED` | Not Evaluated | — | Requires Decision 4 infrastructure approval |
| **ONB-4** | Dynamic Questionnaire Engine (Stages 3, 4, 5) | `NOT_STARTED` | Not Evaluated | — | Requires UCME-1E question bank & ONB-2 |
| **ONB-5A** | Rule-Based Discovery Engine | `NOT_STARTED` | Not Evaluated | — | Requires Decision 3 rule approval |
| **ONB-5B** | AI-Assisted Discovery Engine | `BLOCKED_BY_DEPENDENCY` | Blocked | — | Blocker: SI-D01 Live AI Approval (Mode P Active) |
| **ONB-6** | Professional Onboarding Flow | `NOT_STARTED` | Not Evaluated | — | Requires ONB-3, ONB-4, ONB-5A |
| **ONB-7** | Consultant-Led Multi-Tenant Onboarding | `BLOCKED_BY_DEPENDENCY` | Blocked | — | Blocker: AGX-C & NAV-C multi-tenant membership |
| **ONB-8** | Module Activation & Entitlement Checks | `NOT_STARTED` | Not Evaluated | — | Requires ONB-2 entitlement port & ONB-3 |
| **ONB-9** | Security & Authorization Hardening | `NOT_STARTED` | Not Evaluated | — | Requires ONB-2 through ONB-8 |
| **ONB-10** | E2E Persona Walkthroughs & Regression Suite | `NOT_STARTED` | Not Evaluated | — | Requires ONB-9 |
| **ONB-11** | Production-Readiness Assessment & Release Gate | `NOT_STARTED` | Not Evaluated | — | Requires ONB-10 & Executive Approval |

---

## 9. KNOWN LIMITATIONS

1. **Feature Flag Active (Default Off):** Onboarding v2 is guarded by `skanda_onboarding_v2=false`. The legacy in-memory onboarding wizard continues to operate as the default.
2. **Database Migration Unapplied:** Proposed migration 017 is safely isolated in `docs/skanda-onboarding/proposed-migrations/` and has not been applied to `data/skanda.sqlite`. In production or staging, `SchemaPresenceGuard` detects missing tables and reports v2 unavailable, safely falling back to legacy.
3. **Decisions Awaiting Human Approval:** All 18 decisions remain provisional awaiting formal human review; reversible implementation proceeded on Section 2 safe defaults.
4. **Multi-Tenant Consultant Onboarding Blocked:** ONB-7 remains formally `BLOCKED_BY_DEPENDENCY` until multi-tenant membership architecture is introduced in the core platform.
5. **Mode P AI Restriction:** Live LLM inference is disabled awaiting SI-D01; zero AI calls are made in ONB-2.

---

## 10. ROLLBACK PROCEDURE

1. **Feature Flag Disabling:** If Onboarding v2 causes unexpected issues in any environment, set `SKANDA_ONBOARDING_V2=false`. The application immediately falls back to the legacy onboarding flow with zero downtime.
2. **Git Reversion:** Because all ONB-2 changes are purely additive new files located under `server/services/onboarding/`, `tests/onboarding/`, and `docs/skanda-onboarding/`, a branch revert or removal of these untracked files leaves the core platform 100% operational with zero collateral side-effects.

---

## 11. DECISIONS AND AUTHORIZATIONS AWAITING USER

The following decisions and authorizations await formal review in the next session:
1. **Formal Approval of Decisions 1 to 18:** Review provisional defaults adopted in `DECISIONS.md`.
2. **Migration 017 Application Authorization:** Provide authorization with backup evidence and migration window if migration to `data/skanda.sqlite` is desired.
3. **Security Fixes Authorization from A5 Triage:** Authorize dedicated commits with red-then-green tests for findings (a) (framework entitlements on server) and (b) (dev fallback removal in `billingRoutes.ts`).
4. **Authorization to Begin Phase ONB-3:** Authorize Phase ONB-3 (Adaptive Onboarding Experience & Guided Wizard Core).

---

## 12. NEXT ELIGIBLE PHASE

* **Next Phase:** `ONB-3` — Adaptive Onboarding Experience (Stages 1, 2, 6, 9, 10 & Wizard Framework).
* **Readiness Justification:** ONB-2 domain entities, pure state machines, schema presence guards, tenant-isolated persistence, and resumable provisioning sagas are 100% implemented and tested (52/52 tests passing). The foundation is ready to support the customer-facing HTTP routes and interactive UI wizard in ONB-3.
* **Stop Rule Enforcement:** **HALTED AT ONB-2 GATE. Phase ONB-3 will not begin without explicit human authorization.**
