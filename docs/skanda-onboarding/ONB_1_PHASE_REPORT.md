# SKANDA ADAPTIVE TENANT ONBOARDING — Phase Report: ONB-1
## Existing Architecture Assessment & Governance Gate

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Phase Invocation | `[ONB-1]` Existing Architecture Assessment Gate |
| Document Reference | `SKD-ONB-PHASE-REPORT-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (SHA-256: `C8F6451A7C7EE8E0C6ECADA274BDFC5648307909CC0B90B2868EDC394E78B05A`) |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `ai-guardian/gate-3b` |
| Author | Principal Enterprise SaaS Architect, Chief Product Officer, Senior GRC Domain Architect |
| Date | 2026-11-19 |
| Gate Recommendation | **PASS_WITH_CONDITIONS (Documentation & Assessment Complete; Awaiting Executive Authorization to proceed to ONB-2)** |

---

## 1. IMPLEMENTED (Actual Completed Functionality)

In strict accordance with the ONB Master Directive, ONB-1 was executed as a **strict documentation, forensic code inspection, and architecture discovery phase**. Zero product code changes were committed, zero schema migrations were applied to the authoritative database, and zero live vendor or credential connections were established.

Specific delivered architecture capabilities and analyses:
1. **Forensic Ground Truth Audit (Master Directive §4.1 Items 1–12):** Live code execution and inspection of all 12 discovery items reported honestly with verified status labels and file citations.
2. **Resolution of 18 Brief Inconsistencies (§3):** Fully documented resolutions for mode unification, assistant naming (Skanda Guide vs Skanda Copilot), maturity scoring prohibition, traceability strength metrics, Mode P decoupling, separate gating of document intake (ONB-3B), three decoupled state machines, and single-person approval rules.
3. **Entity Reuse Matrix:** Exhaustive mapping across 18 enterprise entities, enforcing the Single-Owner Principle and preventing any duplication of platform or UCME-1E tables.
4. **Additive DDL & Migration Proposal:** Complete SQL DDL for PostgreSQL and SQLite defining 7 additive tables and 10 indexes. Rehearsed 100% cleanly on an isolated disposable test database outside the repository with verified rollback.
5. **Domain Architecture & Bounded Contexts:** Formal DDD specification defining three Bounded Contexts (`TenantOnboardingContext`, `WorkspaceProvisioningContext`, `TenantEntitlementContext`), aggregate roots, value objects, domain invariants, and asynchronous event bus contracts.
6. **Three Decoupled State Machines:** Complete transition tables, transition guards, error modes, and audit logging guarantees for `OnboardingSession`, `ProvisioningJob`, and `TenantLifecycle`.
7. **REST API Contracts:** Full inventory of 15 endpoints, DTO contracts, optimistic concurrency rules (`row_version`), standard error envelopes, and `Idempotency-Key` provisioning contracts.
8. **Threat Model & Privacy Assessment:** STRIDE threat modeling against OWASP Top 10:2021, OWASP API Top 10:2023, and OWASP LLM Top 10:2025. GDPR/DPDP lawful basis and 30-day draft retention purges specified.
9. **Document Intake Pipeline Design (ONB-3B):** Seven-stage zero-trust pipeline designed and formally isolated into separately gated sub-phase ONB-3B.
10. **Discovery Engine Architecture:** Two-layer decoupled design specifying deterministic expert rules (`ONB-5A`) and AI Gateway integration (`ONB-5B`) with Mode P offline guarantees.
11. **UX & Accessibility Specification:** 10-stage guided journey layout, responsive breakpoint tokens, WCAG 2.2 AA accessibility standards, and 5 scripted persona walkthrough specifications.
12. **Role & Permission Matrix:** RBAC permission mapping, single-administrator approval rules, and HMAC-SHA-256 invitation token governance.
13. **Decision Request Pack:** Exhaustive analysis of Decisions 1 to 18 covering options, multi-vector implications, AI recommendations, and consequences of approval vs. rejection.

---

## 2. FILES CHANGED (Exact Paths)

All files authored under Phase ONB-1 are documentation deliverables located strictly within `docs/skanda-onboarding/`, plus session maintenance scripts in `scratch/`:

### Documentation Deliverables Authored
* [`docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md) (Verbatim Master Directive, SHA-256: `C8F6451A...`)
* [`docs/skanda-onboarding/IMPLEMENTATION_LOG.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/IMPLEMENTATION_LOG.md) (Contemporaneously updated append-only engineering session log)
* [`docs/skanda-onboarding/PHASE_STATUS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/PHASE_STATUS.md) (Master phase register crosswalk to brief and AGX-5)
* [`docs/skanda-onboarding/ARCHITECTURE_DECISIONS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ARCHITECTURE_DECISIONS.md) (ADR-ONB-001 through ADR-ONB-010)
* [`docs/skanda-onboarding/DECISIONS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/DECISIONS.md) (Tracking register for Decisions 1 to 18 with provisional defaults)
* [`docs/skanda-onboarding/DECISION_REQUEST_PACK.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/DECISION_REQUEST_PACK.md) (Formal Executive Decision Pack for Decisions 1 to 18)
* [`docs/skanda-onboarding/ONBOARDING_ASSESSMENT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ONBOARDING_ASSESSMENT.md) (Current state assessment, ground truth audit, and 10 architectural findings)
* [`docs/skanda-onboarding/ENTITY_REUSE_MATRIX.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ENTITY_REUSE_MATRIX.md) (18-entity reuse mapping preventing platform/UCME duplication)
* [`docs/skanda-onboarding/SCHEMA_FIT_AND_MIGRATION_PROPOSAL.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/SCHEMA_FIT_AND_MIGRATION_PROPOSAL.md) (Additive DDL, rollback DDL, and rehearsal evidence)
* [`docs/skanda-onboarding/DOMAIN_MODEL.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/DOMAIN_MODEL.md) (DDD Bounded Contexts, aggregates, value objects, and domain events)
* [`docs/skanda-onboarding/STATE_MACHINES.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/STATE_MACHINES.md) (Transition tables, guards, and audit guarantees for 3 state machines)
* [`docs/skanda-onboarding/API_CONTRACTS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/API_CONTRACTS.md) (15-endpoint inventory, DTOs, optimistic locking, and idempotency contracts)
* [`docs/skanda-onboarding/SECURITY_AND_PRIVACY_ASSESSMENT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/SECURITY_AND_PRIVACY_ASSESSMENT.md) (STRIDE threat model, OWASP mapping, GDPR/DPDP privacy-by-design)
* [`docs/skanda-onboarding/DOCUMENT_INTAKE_DESIGN.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/DOCUMENT_INTAKE_DESIGN.md) (7-stage zero-trust quarantine and intake pipeline for ONB-3B)
* [`docs/skanda-onboarding/DISCOVERY_RULES_AND_AI_INTEGRATION.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/DISCOVERY_RULES_AND_AI_INTEGRATION.md) (Rule-based discovery vs AI Gateway integration and Mode P handling)
* [`docs/skanda-onboarding/UX_SPECIFICATION.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/UX_SPECIFICATION.md) (10-stage journey layout, responsive tokens, WCAG 2.2 AA, persona specs)
* [`docs/skanda-onboarding/ROLE_AND_PERMISSION_MATRIX.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ROLE_AND_PERMISSION_MATRIX.md) (RBAC permissions, single-admin approval rules, invitation tokens)
* [`docs/skanda-onboarding/TEST_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/TEST_REPORT.md) (Test harness baseline, diagnostic snapshot, and synthetic fixtures)
* [`docs/skanda-onboarding/ONB_1_PHASE_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-onboarding/ONB_1_PHASE_REPORT.md) (This Master Phase Report)

### Verification Scratch Scripts (Cleanly Executed)
* `scratch/check_db_hash.cjs` (Safe .NET/Node binary stream file hasher)
* `scratch/rehearse_ddl.cjs` (Disposable SQLite database DDL rehearsal script)
* `scratch/parse_tsc_log.cjs` (Compiler diagnostic parser)
* `scratch/audit_ai_imports.cjs` (Direct AI SDK import scanner)

---

## 3. DATABASE (Migrations Proposed & Authoritative Checksum)

### Proposed Additive DDL
* Proposed tables: `onb_sessions`, `onb_org_profiles`, `onb_responses`, `onb_scope_statements`, `onb_provisioning_jobs`, `tenant_module_activations`, `onb_intake_documents`.
* Rehearsal target: `%LOCALAPPDATA%\Temp\skanda_onb_rehearsal_*.sqlite` (outside repository).
* Rehearsal result: **100% SUCCESS**. Forward creation, synthetic record persistence, and clean rollback to 0 tables verified.

### Authoritative Database Protection Proof
* Database File: `data/skanda.sqlite`
* Pre-Phase Byte Count: `5,566,464 bytes`
* Pre-Phase SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`
* Post-Phase Byte Count: `5,566,464 bytes`
* Post-Phase SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`
* Sibling Status: `-wal` present, `-shm` present, `-journal` absent.
* **Verification Proof:** The authoritative database was never opened for writing, never altered, and remains bit-for-bit identical to the session baseline.

---

## 4. API CHANGES

* **In ONB-1:** Zero production endpoints modified (documentation only).
* **Specified for ONB-2 & ONB-3:** Standardized `/api/v1/onboarding/...` route architecture documented in `API_CONTRACTS.md` with strict JWT tenant context derivation, optimistic locking (`expectedVersion`), and client `Idempotency-Key` headers.

---

## 5. TEST RESULTS & DIAGNOSTIC BASELINE

* **Tenant Isolation Gate (`tests/tenant-isolation/api-auth-policy.test.ts`):** Exit Code `0`. 15 assertions passed, 0 failed.
* **AGX-1 Claims Scanner (`tests/ci/claims-scanner.test.ts`):** Exit Code `0`. 100% precision, 100% recall.
* **Additive DDL Rehearsal (`scratch/rehearse_ddl.cjs`):** Exit Code `0`. Forward and rollback execution successful.
* **TypeScript Compiler Diagnostics (`tsc --noEmit`):**
  * Real Exit Code: `1`
  * Measured Error Count: `163` errors across `24` files.
  * Subsystem Delta: 0 errors in `docs/skanda-onboarding/`. (Errors concentrated in legacy `PolicyDocxGenerator.ts` [64] and `MySqlGrcRepository.ts` [43]).

---

## 6. SECURITY VALIDATION

1. **Authentication Gate:** Verified fail-closed behavior. Unauthenticated calls to `/session` or protected routes return HTTP 401.
2. **Tenant Isolation:** Enforced via cryptographic HMAC-SHA-256 JWT claims. Client-supplied query/header tenant parameters are strictly rejected.
3. **AI Egress Evidence:** Identified 7 files with legacy direct `@google/genai` imports. Under ONB-1 specifications, all onboarding AI features route strictly through `ProviderRouter.routeAndExecute` under Mode P (`FakeProvider`), asserting 0 bytes of external network egress.

---

## 7. STATUS TABLE (Five Formal Labels)

| Subsystem / Deliverable | Status Label | Verification Evidence |
|---|---|---|
| **Architecture Assessment (ONB-1)** | `COMPLETED` | Authored `ONBOARDING_ASSESSMENT.md`, ground truth audit items 1–12 fully answered. |
| **Entity Reuse & Schema Fit** | `COMPLETED` | Authored `ENTITY_REUSE_MATRIX.md` and `SCHEMA_FIT_AND_MIGRATION_PROPOSAL.md`. Rehearsal passed on disposable database. |
| **Domain Model & State Machines** | `COMPLETED` | Authored `DOMAIN_MODEL.md` and `STATE_MACHINES.md`. Three decoupled machines specified. |
| **API Contracts & Security Design** | `COMPLETED` | Authored `API_CONTRACTS.md`, `SECURITY_AND_PRIVACY_ASSESSMENT.md`, `DOCUMENT_INTAKE_DESIGN.md`. |
| **UX & Role Governance** | `COMPLETED` | Authored `UX_SPECIFICATION.md` and `ROLE_AND_PERMISSION_MATRIX.md`. |
| **Decisions & Strategy Pack** | `COMPLETED` | Authored `DECISIONS.md` and `DECISION_REQUEST_PACK.md` covering all 18 decisions. |
| **Domain & Data Model Implementation (ONB-2)** | `NOT_STARTED` | Awaiting executive gate authorization and DDL rollout approval. |
| **Document Intake Infrastructure (ONB-3B)** | `NOT_STARTED` | Separately gated on Decision 4 infrastructure approval. |
| **AI Gateway Live Suggestions (ONB-5B)** | `BLOCKED_BY_DEPENDENCY` | Formally blocked on SI-D01 executive approval. Mode P fallback active. |
| **Consultant Multi-Tenant Flow (ONB-7)** | `BLOCKED_BY_DEPENDENCY` | Formally blocked on platform multi-tenant membership architecture (AGX-C / NAV-C). |

---

## 8. KNOWN LIMITATIONS

1. **In-Memory Session Volatility:** Current production runtime still runs `OnboardingService` with an in-memory `Map`. Persistent tables will land in ONB-2.
2. **SI-D01 Dependency:** Live LLM suggestions cannot run until SI-D01 is authorized; Mode P offline rules will govern initial releases.
3. **Multi-Tenant Consultant Model:** External consultants cannot seamlessly switch between client tenants due to the platform's 1:1 `StoredUser.tenantId` schema.
4. **Document Intake Dependencies:** Real ClamAV and Tesseract OCR engines require local container deployment or external hosting approvals (Decision 4).
5. **No Live Email Transmission:** Real email invitations are disabled; tokens are displayed in-app until delivery infrastructure is authorized.

---

## 9. ROLLBACK

Because Phase ONB-1 created documentation files only and modified zero product code, rollback is completely trivial:
* Command: `rm -rf docs/skanda-onboarding/`
* Authoritative Database: Requires zero rollback; `data/skanda.sqlite` is completely untouched.

---

## 10. DECISIONS & AUTHORIZATIONS AWAITING USER APPROVAL

Executive approval is formally requested on the following core items:
1. **Ratification of Phase ONB-1 Gate:** Acceptance of this Phase Report (`ONB_1_PHASE_REPORT.md`) and the 16 supporting architecture specifications.
2. **Approval of Decisions 1 to 18:** Acceptance of the recommended provisional defaults detailed in `DECISION_REQUEST_PACK.md` (notably Single-Owner model, qualitative practice indicators in lieu of numerical maturity scores, and Mode P offline guarantees).
3. **Authorization to Proceed to ONB-2:** Permission to begin Phase `ONB-2` (Domain implementation, relational persistence repositories, state machine implementation, and rehearsed migration application).

---

## 11. NEXT ELIGIBLE PHASE

* **Phase Identifier:** `[ONB-2]` (Onboarding Domain and Data Model, State Machines, Idempotent Provisioning).
* **Why Eligible:** All ONB-1 prerequisites, ground truth audits, entity reuse mappings, schema fit proposals, and state machine specifications are 100% complete.
* **Stop Rule:** Execution halts immediately at this gate boundary. Work on ONB-2 will commence only upon your explicit authorization.
