# SKANDA LIRA: SUB-STAGE LIRA-1B EXECUTION PLAN
## Work Packages WP-01 through WP-09 Deliverable — Stage LIRA-1B-0

**Document Reference:** `SKD-LIRA-1B-0-PLAN-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC PROGRAM EXECUTION  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1B-0]` (Executive Authorization and Execution Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Enterprise Architect, Chief Information Security Architect, Legal Technology Architect  
**Status:** **PLAN FINALIZED — AWAITING EXECUTIVE AUTHORIZATION**  
**Governing Directive:** LIRA-1B-0 Executive Authorization Directive (v2) §8  

---

### 1. Executive Summary

This Execution Plan defines the comprehensive, gated implementation breakdown for **Sub-Stage LIRA-1B (Governance Primitives, Security Containment & Execution Foundation)**. 

The plan establishes nine independently verifiable Work Packages (`WP-01` through `WP-09`). It establishes rigorous boundaries between **Class 1 Emergency Safety Actions** (fail-closed containment of known vulnerabilities that require only change authorization) and **Class 2 Architectural Remediations** (which depend on executive decision sign-offs and platform prerequisites).

Execution adheres to the non-negotiable rule that **no product code, database migrations, or schema mutations will occur without explicit Executive Authorization (`AUTH-01` through `AUTH-10`)**.

---

### 2. Work Package Inventory & Readiness Status

| Package ID | Package Name & Scope | Deliverables | Approval Type Required | Readiness State | Primary Blocker / Prerequisite |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **WP-01** | Repository & Documentation Audit | Verification Report & Pre/Post Manifests | Stage Authorization | **`READY`** | None (Assessment complete in 1B-0) |
| **WP-02** | Executive Decision Ratification | Decision Matrix & CSV Register | Decision Approval | **`READY_PENDING_CHANGE_AUTHORIZATION`** | Awaiting Executive Sign-off |
| **WP-03** | Critical AI Egress Containment | Class 1 Fail-Closed Interceptors | Change Authorization (`AUTH-02`) | **`READY_PENDING_CHANGE_AUTHORIZATION`** | Awaiting Change Authorization |
| **WP-04** | Copilot Demo-Data Containment | Server-side Flag & Disclaimer | Change Authorization (`AUTH-04`) | **`READY_PENDING_CHANGE_AUTHORIZATION`** | Awaiting Change Authorization |
| **WP-05** | DPDP Accuracy Containment | Unverified Gazette Wrapper | Change Authorization (`AUTH-05`) | **`READY_PENDING_CHANGE_AUTHORIZATION`** | Resource: Legal Reviewer |
| **WP-06** | Document Extraction Quarantine | Ingestion Bar & Quarantine Check | Change Authorization (`AUTH-06`) | **`READY`** | None |
| **WP-07** | Platform Prerequisite Validation | PG-1 to PG-6 Verification Report | Infrastructure Approval (`AUTH-07`, `AUTH-08`) | **`BLOCKED_BY_GATE`** | PG-1 (Postgres) & PG-4 (KMS) |
| **WP-08** | Regression & Security Verification | 10 Security Scenarios & TSC Diff | Stage Authorization | **`READY`** | Clean worktree baseline |
| **WP-09** | Implementation Roadmap (LIRA-1C+) | Clean Architecture Roadmap Spec | Stage Authorization | **`READY`** | Reconciled with UCME |

*Readiness Vocabulary:* `READY` · `READY_PENDING_CHANGE_AUTHORIZATION` · `BLOCKED_BY_DECISION` · `BLOCKED_BY_GATE`.

---

### 3. Detailed Work Package Profiles

#### 3.1 WP-01: Repository & Documentation Verification (Residual Work)
- **Scope:** Complete the git provenance baseline, establish dedicated feature branches for LIRA-1B work, and commit verified LIRA-1A and LIRA-1B-0 deliverables.
- **Deliverables:** `docs/lira/LIRA_1B_0_REPOSITORY_VERIFICATION.md`, git commit records.
- **Dependencies:** `AUTH-01` (Stage authorization to branch and commit).
- **Files Affected:** `docs/lira/*` (documentation only).
- **Security Implications:** Eliminates data-loss and provenance risk (`DISC-01`).
- **Test Requirements:** Integrity checks of markdown and CSV registers.
- **Acceptance Criteria:** Clean git branch established; 0 unstaged LIRA-1A/1B-0 files; SHA-256 manifest logged.
- **Rollback Plan:** Git branch deletion.
- **Readiness:** **`READY`**.

---

#### 3.2 WP-02: Executive Decision Ratification
- **Scope:** Present the 15-item decision matrix to the Executive Sponsor and record signed decisions in `docs/lira/DECISIONS.md` and `LIRA_1B_0_EXECUTIVE_APPROVAL_MATRIX.csv`.
- **Deliverables:** Signed decision records, updated registers.
- **Dependencies:** Executive Sponsor availability.
- **Files Affected:** `docs/lira/DECISIONS.md`, `docs/lira/registers/LIRA_1B_0_EXECUTIVE_APPROVAL_MATRIX.csv`.
- **Security Implications:** Establishes legal authority and authorization baseline.
- **Test Requirements:** Verification that no status changes occur without recorded authority names and dates.
- **Acceptance Criteria:** Every approved decision contains explicit authority citation.
- **Rollback Plan:** Revert decision to `UNDER_REVIEW`.
- **Readiness:** **`READY_PENDING_CHANGE_AUTHORIZATION`**.

---

#### 3.3 WP-03: Critical AI Egress Containment (`SEC-LIRA-01`)
- **Scope:** Class 1 emergency fail-closed containment of all unmonitored external model provider egress paths. Stop all data transmission to `generativelanguage.googleapis.com` from `server/geminiAiChatRoutes.ts`, `server/complianceNewsTickerRoutes.ts`, `server/meetingAiScopeRoutes.ts`, `server/policyGenerationRoutes.ts`, and `server.ts:491-620`.
- **Deliverables:** Emergency fail-closed router wrappers returning `503 Service Unavailable ("External AI provider egress disabled by policy pending enterprise gateway clearance")`; Vitest egress-spy test suite.
- **Dependencies:** `AUTH-02` (Change Authorization for Egress Containment).
- **Files Affected:** `server/geminiAiChatRoutes.ts`, `server/complianceNewsTickerRoutes.ts`, `server/meetingAiScopeRoutes.ts`, `server/policyGenerationRoutes.ts`, `server.ts`, `tests/security/ai-egress-containment.test.ts`.
- **Security Implications:** Completely halts potential leakage of tenant names, readiness scores, and meeting data to public model APIs.
- **Test Requirements:** Automated network-layer transport spy asserting **zero outbound HTTP/HTTPS requests** to external IP ranges or Google domains.
- **Acceptance Criteria:** All direct AI endpoints return 503 fail-closed; 100% test pass on egress spy.
- **Rollback Plan:** Revert modified route files via git.
- **Readiness:** **`READY_PENDING_CHANGE_AUTHORIZATION`**.

---

#### 3.4 WP-04: Legal Copilot Demo-Data Containment (`SEC-LIRA-02`)
- **Scope:** Enforce server-side feature control `ENABLE_DEMO_MAS_COPILOT=false` on `server/services/regulatory/AIRegulatoryCopilotService.ts`. Ensure queries matching hardcoded patterns do not return fabricated `1.0` confidence scores or synthetic document hashes.
- **Deliverables:** Server-side gating logic; updated refusal response with canonical legal disclaimer (`LIRA-D13`).
- **Dependencies:** `AUTH-04` (Change Authorization).
- **Files Affected:** `server/services/regulatory/AIRegulatoryCopilotService.ts`, `tests/regulatory/copilot-containment.test.ts`.
- **Security Implications:** Eliminates presentation of fabricated statutory interpretations as verified compliance facts.
- **Test Requirements:** Automated tests asserting queries return disclaimer and zero hardcoded hashes.
- **Acceptance Criteria:** Hardcoded responses suppressed; returns `refusalNote` referencing independent counsel review.
- **Rollback Plan:** Re-enable flag for internal demo environments if requested.
- **Readiness:** **`READY_PENDING_CHANGE_AUTHORIZATION`**.

---

#### 3.5 WP-05: DPDP Regulatory Data Accuracy Containment (`SEC-LIRA-03`)
- **Scope:** Construct an immutable verification envelope around `src/data/dpdpCanonicalMasterData.ts` that preserves legacy-asserted strings while rendering active status as `PENDING_COMMENCEMENT_NOTIFICATION` across all UI and API consumers.
- **Deliverables:** Data wrapper module; UI badge adjustments; official gazette tracking metadata schema.
- **Dependencies:** `AUTH-05` (Change Authorization); **External Resource Dependency: Qualified Legal Reviewer** to verify future official gazettes.
- **Files Affected:** `src/data/dpdpCanonicalMasterData.ts`, `src/components/compliance/dpdp/*`.
- **Security Implications:** Prevents enterprise legal liability from premature or erroneous compliance declarations.
- **Test Requirements:** UI and API tests asserting unverified dates display statutory disclaimer badges.
- **Acceptance Criteria:** Zero provisions claim unverified `IN_FORCE` status without gazette citation.
- **Rollback Plan:** Restore original data objects.
- **Readiness:** **`READY_PENDING_CHANGE_AUTHORIZATION`**.

---

#### 3.6 WP-06: Document Extraction Quarantine Verification (`SEC-LIRA-04`)
- **Scope:** Conduct formal call-graph audit of `server/services/DocumentExtractionService.ts:260-310`. Implement a hard import barrier preventing any LIRA service or route from consuming fabricated SOC 2 / ISO certificate extraction logic.
- **Deliverables:** Import assertion test; contamination verification report.
- **Dependencies:** `AUTH-06` (Change Authorization).
- **Files Affected:** `server/services/DocumentExtractionService.ts`, `tests/security/extraction-quarantine.test.ts`.
- **Security Implications:** Guarantees zero data poisoning in legal document repositories.
- **Test Requirements:** Static analysis lint rule and unit test verifying service is uncalled.
- **Acceptance Criteria:** Build fails if `DocumentExtractionService` is imported by any LIRA module.
- **Rollback Plan:** Remove assertion test.
- **Readiness:** **`READY`**.

---

#### 3.7 WP-07: Platform Prerequisite Validation (`PG-1` to `PG-6`)
- **Scope:** Track and validate the resolution of platform prerequisites. Coordinate execution of PostgreSQL RLS negative tests against an approved staging cluster (`PG-1`) and validate KMS provider integration (`PG-4`).
- **Deliverables:** PG Validation Test Harness (`tests/platform/rls-negative.test.ts`, `tests/platform/kms-envelope.test.ts`).
- **Dependencies:** `AUTH-07` (PostgreSQL staging instance), `AUTH-08` (KMS provider selection).
- **Files Affected:** Platform test suites.
- **Security Implications:** Validates physical database-level tenant isolation and envelope encryption.
- **Test Requirements:** Negative cross-tenant RLS bypass tests as unprivileged database role; KMS key rotation tests.
- **Acceptance Criteria:** PG-1 and PG-4 transition from `BLOCKED` to `VERIFIED`.
- **Rollback Plan:** N/A (Read-only validation harness).
- **Readiness:** **`BLOCKED_BY_GATE`** (Awaiting infrastructure approvals).

---

#### 3.8 WP-08: Regression and Security Verification
- **Scope:** Execute the master regression test baseline across UCME Phase 1 and execute the Ten Canonical LIRA Security Scenarios.
- **Deliverables:** Formal Test Report with TypeScript error delta tracking.
- **Dependencies:** Clean git working tree; completion of WP-03 through WP-06.
- **Files Affected:** `tests/lira/*`, `docs/lira/LIRA_1B_TEST_REPORT.md`.
- **Security Implications:** Full verification of zero regressions across authorization, tenant isolation, and audit logging.
- **Test Requirements:** 
  1. *Scenario 1 (Egress Block):* Outbound AI call fails closed without network packet.
  2. *Scenario 2 (Tenant Cross-Talk):* Tenant A cannot query Tenant B matters or obligations.
  3. *Scenario 3 (Author Exclusion):* Drafter cannot approve own legal interpretation.
  4. *Scenario 4 (Qualification Check):* Unqualified user cannot finalize legal sign-off.
  5. *Scenario 5 (Privilege Concealment):* Non-matter member receives 404 (not 403) on privileged matter lookup.
  6. *Scenario 6 (Audit Immutability):* `UPDATE` or `DELETE` on `cm_audit_log` raises SQL error.
  7. *Scenario 7 (Legal Hold Freeze):* Deletion request on held document rejected with error.
  8. *Scenario 8 (Synthetic Integrity):* Seed data verified 100% synthetic; zero real PII or contracts.
  9. *Scenario 9 (Canary Token Trap):* Access to canary document triggers high-severity audit alarm.
  10. *Scenario 10 (TypeScript Delta):* Compiler error count strictly `<= 163` (zero new errors).
- **Acceptance Criteria:** 10/10 security scenarios pass; UCME 376 assertions pass; TS errors delta = 0.
- **Rollback Plan:** Revert failing work package.
- **Readiness:** **`READY`**.

---

#### 3.9 WP-09: Implementation Readiness Roadmap for LIRA-1C Onward
- **Scope:** Reconcile and specify the Clean Architecture domain model across all subsequent LIRA sub-stages (LIRA-1C to LIRA-1K), strictly preserving the 9 foundational concepts:
  1. `Legal Source` (Authority, trust tier, licensing)
  2. `Legal Document` (Instrument, version, authoritative language)
  3. `Legal Provision` (Section, clause, bitemporal commencement)
  4. `Legal Interpretation` (Four-Eyes drafted analysis, qualification-gated)
  5. `Regulatory Obligation` (Normalized mandate extending `cm_requirements`)
  6. `Applicability Assessment` (Deterministic tenant qualification evaluation)
  7. `Legal Approval` (Cryptographically attributable sign-off record)
  8. `Organizational Control` (UCME common control mapping)
  9. `Audit & Legal Evidence` (Tamper-evident proof in Evidence Hub)
- **Deliverables:** Architectural specifications for LIRA-1C (Documents & Bitemporal Model), LIRA-1D (Matters & Privilege ACLs), LIRA-1E (Governed Interpretations), and LIRA-1F (Obligation Catalogue).
- **Dependencies:** Stage authorization.
- **Files Affected:** `docs/lira/LIRA_1_IMPLEMENTATION_ROADMAP.md`.
- **Security Implications:** Prevents architecture drift, duplicate mapping engines, or bypass of UCME.
- **Test Requirements:** Architecture Review Board validation.
- **Acceptance Criteria:** Zero duplication of UCME mapping tables; full alignment with Phase Status breakdown.
- **Rollback Plan:** Revert documentation updates.
- **Readiness:** **`READY`**.

---

### 4. Dependency Graph & Critical Path

```mermaid
flowchart TD
    AUTH["Executive Authorization Gate\n(AUTH-01 to AUTH-10)"] --> WP01["WP-01: Git Branching & Provenance Baseline"]
    AUTH --> WP02["WP-02: Decision Ratification (Tier 1)"]
    AUTH --> WP03["WP-03: Critical AI Egress Containment (SEC-LIRA-01)"]
    AUTH --> WP04["WP-04: Legal Copilot Demo Containment (SEC-LIRA-02)"]
    AUTH --> WP05["WP-05: DPDP Regulatory Accuracy Wrapper (SEC-LIRA-03)"]
    AUTH --> WP06["WP-06: Document Extraction Quarantine (SEC-LIRA-04)"]

    WP01 --> WP08["WP-08: Security & Regression Verification\n(10 Security Scenarios)"]
    WP03 --> WP08
    WP04 --> WP08
    WP05 --> WP08
    WP06 --> WP08

    WP02 --> WP09["WP-09: Architecture Roadmap (LIRA-1C onward)"]
    
    INFRA["Infrastructure Approvals\n(AUTH-07, AUTH-08)"] --> WP07["WP-07: Platform Prerequisite Validation\n(PG-1 Postgres RLS & PG-4 KMS)"]
    
    WP08 --> GATE["LIRA-1B Completion Gate & Sign-Off"]
    WP09 --> GATE
    WP07 --> LIRA1C["Clearance to Begin Sub-Stage LIRA-1C"]
```

#### Critical Path Analysis:
1. **Critical Path 1 (Safety & Security Containment):** `AUTH-01/02/04` -> `WP-03`, `WP-04` -> `WP-08` (Regression Harness). This path is **independent of infrastructure blockers** and should be executed immediately.
2. **Critical Path 2 (Governance Foundation):** `AUTH-01/02` -> `WP-02` (Tier 1 Decisions) -> `WP-09` (Roadmap & LIRA-1C Architecture).
3. **Critical Path 3 (Infrastructure Unblocking):** `AUTH-07/08` -> `WP-07` (Staging PG cluster + KMS selection) -> Clearance for LIRA-1C/1D privileged document custody.

---

### 5. Relative Effort Sizing (Unvalidated)

*In accordance with Section 8, the following effort indications represent relative engineering complexity and are not contractual duration commitments:*

| Work Package | Relative Sizing | Primary Engineering Disciplines |
| :---: | :---: | :--- |
| **WP-01** | Small (S) | DevOps / Git Configuration |
| **WP-02** | Small (S) | Governance / Legal Tech Architecture |
| **WP-03** | Medium (M) | Application Security / Backend Networking |
| **WP-04** | Small (S) | Backend Express / Feature Gating |
| **WP-05** | Medium (M) | Frontend React / Regulatory Data Modeling |
| **WP-06** | Small (S) | Backend Architecture / Static Analysis |
| **WP-07** | Large (L) | Database Security / Cloud Infrastructure |
| **WP-08** | Medium (M) | Quality Engineering / Security Automation |
| **WP-09** | Large (L) | Enterprise & Legal Domain Architecture |
