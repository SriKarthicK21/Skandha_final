# SKANDA UCME: DECISION REQUEST PACK
## Architectural, Governance & Operational Decisions for Sub-Stage UCME-1E

**Document Reference:** `SKD-UCME-1E-DEC-001`  
**Classification:** RESTRICTED — EXECUTIVE DECISION RECORD  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Decision Request Pack & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Product Architect, Principal Enterprise Software Architect, Senior GRC Consultant  
**Status:** **PROVISIONAL — AWAITING EXECUTIVE AUTHORIZATION**  
**Governing Directive:** UCME-1E Directive (v2) §4  

---

### 1. Executive Summary & Decision Rules

In strict compliance with Section 0 (Rule 4) and Section 4 of the UCME-1E Directive:
1. **Zero Autonomous Ratification:** No decision in this pack is ratified or approved autonomously. All determinations remain **"Provisional, awaiting approval"** until explicitly authorized by the Executive Sponsor.
2. **Safe Provisional Defaults:** Safe architectural defaults are assigned to each decision to ensure design coherence without making irreversible code or schema commitments.
3. **Nineteen Structured Decisions:** Addresses all nineteen items mandated by the directive, resolving inconsistencies in the brief and unblocking the implementation roadmap.

---

### 2. Decision Profiles (Decisions 1 through 19)

#### Decision 1: Scope of "Registration" (Profile Completion vs Tenant Provisioning)
- **Description:** Determines whether the onboarding wizard handles administrative tenant creation (provisioning) or completes the organizational profile for an existing tenant.
- **Option A (Safe Default & AI Recommendation):** **Profile Completion in an Existing Tenant**. Tenant provisioning remains a sensitive infrastructure action handled by the existing authentication/tenant gateway. The onboarding wizard completes the organization demographics, structure, and operational parameters for a pre-authenticated tenant.
- **Option B:** Full Tenant Provisioning within the Wizard (creates new tenant database rows, provisions auth domains, creates super-admin users).
- **Consequence of Deferral:** Wizard assumes Option A; does not perform tenant creation.

---

#### Decision 2: Coexistence & Evolution of Existing Onboarding Wizard
- **Description:** Strategy for evolving the existing `EnterpriseOnboardingWizard.tsx` and handling tenants currently in-flight.
- **Option A (Safe Default & AI Recommendation):** **Additive Evolution with Versioned Sessions**. Extend the existing onboarding components into the 8-stage journey. In-flight sessions retain their legacy session snapshot until explicitly upgraded by tenant admin. Zero silent backfills.
- **Option B:** Hard Replacement (retire existing onboarding endpoints; force all tenants to restart onboarding).
- **Option C:** Dual-Stack Parallel Routes (`/api/v1/onboarding/v1` vs `/api/v1/onboarding/v2`).
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 3: Questionnaire Content Model & Licensing Policy
- **Description:** Authority, authoring model, and licensing rules for diagnostic assessment questions.
- **Option A (Safe Default & AI Recommendation):** **Human-Authored, Governed Question Bank**. Questions are drafted by qualified compliance professionals, reviewed via Four-Eyes approval, and version-pinned in `cm_question_bank`. Content strictly adheres to copyright (`IDENTIFIERS_ONLY` / `PARAPHRASE_ONLY`). Synthetic question packs ("Synthland") used in development and CI. AI generation is barred.
- **Option B:** Automated AI Generation of Questions from Requirement Text.
- **Consequence of Deferral:** Zero real questions seeded; synthetic fixtures used.

---

#### Decision 4: Framework Assurance-Type Attribute & Journey Wording
- **Description:** Distinguishing certifiable standards from attestation reports, statutory laws, and guidelines in UI terminology.
- **Option A (Safe Default & AI Recommendation):** **4-Class Assurance Attribute**. Classify frameworks as: `CERTIFIABLE_STANDARD` (ISO 27001), `ATTESTATION_REPORT` (SOC 2), `STATUTORY_OBLIGATION` (DPDP, GDPR, HIPAA), or `REGULATORY_GUIDANCE` (MAS TRM). Journey wording dynamically adapts (e.g. "Prepare for Certification" for ISO vs "Prepare for Attestation" for SOC 2 vs "Demonstrate Statutory Compliance" for laws).
- **Option B:** Single uniform terminology across all frameworks (e.g. "Certification Readiness").
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 5: Task Management Architecture & Backend Service Selection
- **Description:** Resolving the conflict between building a task orchestration service and reusing existing task management.
- **Option A (Safe Default & AI Recommendation):** **Enterprise Task Orchestration Backend with Relational Persistence**. Ground truth audit revealed `TasksModule.tsx` is client-side only (localStorage). Create `cm_implementation_tasks` backend entity and REST endpoints while reusing existing UI task components (`GlobalTaskActionBar.tsx`).
- **Option B:** Maintain client-side only tasks in `localStorage`.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 6: Reconciled Task Lifecycle State Machine & Role Segregation
- **Description:** Unified state machine reconciling stored states (`NOT_STARTED` to `COMPLETED`) from derived conditions.
- **Option A (Safe Default & AI Recommendation):** **9-State Machine with Derived Overdue/Blocked**. Stored states: `NOT_STARTED`, `IN_PROGRESS`, `SUBMITTED_FOR_REVIEW`, `UNDER_REVIEW`, `APPROVED`, `COMPLETED`, `BLOCKED` (manual), `REJECTED`, `CANCELLED`. `OVERDUE` and `DEPENDENCY_BLOCKED` are derived conditions. Strict SoD: Assignee cannot review or approve.
- **Option B:** Stored `OVERDUE` state (requires continuous cron background updates).
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 7: Onboarding Functional Roles & RBAC Registry
- **Description:** Formal role definitions for onboarding and roadmap execution.
- **Option A (Safe Default & AI Recommendation):** **5 Functional Roles**. `TENANT_ADMIN`, `COMPLIANCE_LEAD`, `TASK_ASSIGNEE`, `INTERNAL_REVIEWER`, `AUTHORIZED_APPROVER`. Mapped to PolicyRegistry.
- **Option B:** Generic `ADMIN` and `USER` permissions.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 8: Compliance Scope Approval Authority & Four-Eyes Rule
- **Description:** Approver eligibility and segregation rules for compliance scope boundaries.
- **Option A (Safe Default & AI Recommendation):** **Four-Eyes Approval by Authorized Management Approver**. The compliance lead who defines the boundary cannot approve it (`approverId !== proposedBy`). Approver must hold `AUTHORIZED_APPROVER` role. Scope version is locked upon approval.
- **Option B:** Single-user self-approval by Compliance Lead.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 9: Priority & Due Date Derivation Rules
- **Description:** Algorithmic derivation rules for suggested priority and timelines.
- **Option A (Safe Default & AI Recommendation):** **Deterministic Risk-Based Derivation**.
  - *Priority:* Derived as `HIGH` if requirement has residual gap or targets high-risk activity; `MEDIUM` for operational controls; `LOW` for annual policy reviews.
  - *Suggested Due Date:* Derived from control frequency (`CONTINUOUS` -> T+14d, `MONTHLY` -> T+30d, `QUARTERLY` -> T+60d, `ANNUAL` -> T+90d). Always labeled "Suggested" and requires owner confirmation.
- **Option B:** Fixed uniform priority and due date across all tasks.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 10: Evidence Custody, Expiry & Secure Handling Dependency
- **Description:** Rules governing evidence reuse, validity windows, and security scanning.
- **Option A (Safe Default & AI Recommendation):** **Governed Reuse Reference with Mandatory Expiry**. Reusing evidence across controls creates an explicit link in `cm_task_evidence_links` requiring reviewer sign-off. Evidence expires after 365 days (or based on period). Secure file handling enforces magic-byte detection and 25MB limits. Malware scanning gated as external dependency.
- **Option B:** Unrestricted global evidence sharing (upload once, automatically marks all controls satisfied).
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 11: Dashboard Metric Governance & Forbidden Claims
- **Description:** Rules governing metric transparency and preventing false compliance claims.
- **Option A (Safe Default & AI Recommendation):** **Four-Fact Display with Explicit Prohibition on Compliance Percentages**. Strictly enforce the Metric Definition Register (`UCME_1E_METRIC_DEFINITION_REGISTER.md`). Display completed tasks as counts and operational percentages, never as "compliance percentage".
- **Option B:** Allow single composite "Compliance Readiness Score" (e.g. 84%).
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 12: Roadmap Regeneration & In-Flight Task Protection
- **Description:** Policy for handling roadmaps when scope changes or master catalogues are updated.
- **Option A (Safe Default & AI Recommendation):** **Append-Only Versioning with Task Immutability**. Regenerating a roadmap creates `RoadmapVersion N+1`. In-flight or completed tasks are **never deleted or overwritten**. Net-new activities spawn new tasks; de-scoped activities transition to `CANCELLED`.
- **Option B:** Hard reset (overwrite existing roadmap and delete uncompleted tasks).
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 13: Data Minimization & Retention for Onboarding Data
- **Description:** Lawful basis, retention schedules, and protection for customer inputs.
- **Option A (Safe Default & AI Recommendation):** **Enterprise GDPR/DPDP Purpose Limitation**. Collect only profile data required for scoping. Free-text inputs classified `CONFIDENTIAL`. Retain active onboarding data for duration of enterprise contract plus 7 years for regulatory audit defense.
- **Option B:** Indefinite retention without data classification.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 14: Deployment Rollout & Server-Side Feature Flag
- **Description:** Mechanism for enabling the guided onboarding experience in production environments.
- **Option A (Safe Default & AI Recommendation):** **Server-Side Feature Flag (`ENABLE_UCME_GUIDED_ONBOARDING`)**. When disabled, users see standard dashboard; when enabled, tenant administrators are guided through the 8-stage journey.
- **Option B:** Hard cutover with no fallback flag.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 15: Internationalization (i18n) Scope & Target Locales
- **Description:** Scope of localization readiness for customer onboarding screens.
- **Option A (Safe Default & AI Recommendation):** **i18n Readiness (Zero Hardcoded Strings)**. Externalize all strings to JSON bundles. Initial baseline: `en-US`. Layouts verified against German (`de-DE`) and Japanese (`ja-JP`) text expansion via pseudo-locale tests. Translations delivered in future phase.
- **Option B:** Machine-translate all screens into 10 languages immediately.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 16: Migration Sequencing & Missing Primitives Authorization
- **Description:** Resolving the unapplied Migration 016 and missing UCME-1D-2 framework adoption primitive.
- **Option A (Safe Default & AI Recommendation):** **Consolidated Migration 017 (Onboarding) & 018 (Roadmap)**. Incorporate `cm_tenant_framework_adoptions` directly into Migration 017. Maintain Migration 016 unapplied to `data/skanda.sqlite` pending formal sign-off.
- **Option B:** Force sequential execution of UCME-1D-2 before any UCME-1E work can begin.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 17: Alignment with Inherited Platform & LIRA Decisions
- **Description:** Reconciling dependencies on platform decisions (D9 KMS, D11-D14 LIRA).
- **Option A (Safe Default & AI Recommendation):** **Harmonized Zero-Trust Posture**. Inherit LIRA's synthetic-only testing protocol ("Synthland") and metadata-only evidence custody until enterprise KMS (PG-4) and PostgreSQL RLS (PG-1) are cleared.
- **Option B:** Divergent implementation path.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 18: Explanatory Content & Glossary Governance
- **Description:** Governance and editorial review of contextual explanations and business terms.
- **Option A (Safe Default & AI Recommendation):** **Governed Regulatory Glossary**. Tooltip definitions and "Why this matters" texts are authored by GRC specialists and version-pinned in `src/data/regulatoryGlossaryData.ts`.
- **Option B:** Ad-hoc developer-written copy.
- **Consequence of Deferral:** Safe default Option A applied.

---

#### Decision 19: Framework Target List Reconciliation
- **Description:** Reconciling the framework target list across UCME-1A, 1D, and 1E.
- **Option A (Safe Default & AI Recommendation):** **Catalog-Driven Phased Target List**.
  - *Wave 1 (Active in Catalog):* ISO/IEC 27001:2022, SOC 2:2017 (rev 2022), ISO/IEC 42001:2023, NIST CSF 2.0.
  - *Wave 2 (Content-Dependent / Import Engine Required):* ISO/IEC 27701:2019, GDPR, HIPAA Security Rule, MAS TRM Guidelines (2021/2024), PCI DSS v4.0.
- **Option B:** Hardcode all 12 frameworks regardless of catalogue availability.
- **Consequence of Deferral:** Safe default Option A applied.
