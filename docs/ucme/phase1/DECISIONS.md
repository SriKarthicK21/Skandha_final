# SKANDA UCME: DECISIONS REGISTER & ADR INDEX
## Formal Architectural Decision Records (ADRs) & Executive Authorizations — Phase 1
### "Implement Once. Comply Many. Prove Continuously."

---

### 1. Decision Status Summary Table

| Decision ID | Decision Title | Status | Authorized Gate | Approved Option & Safeguard Directives | Authorizing Party |
| :---: | :--- | :---: | :---: | :--- | :---: |
| **UCME-D01** | Database Engine & Isolation Strategy | **APPROVED** | UCME-1B | **Option A**: Dual-Stack Native (PostgreSQL RLS with `FORCE` for SaaS; Parameterized predicate guards for Desktop SQLite) | Executive Sponsor / CTO |
| **UCME-D02** | Mapping Scope Model (Global vs Tenant) | **APPROVED** | UCME-1B | **Option A**: Global Master (`tenant_id = NULL`) + Tenant Overlays (`tenant_id = UUID`) with explicit partial unique indexes | Executive Sponsor / CTO |
| **UCME-D03** | Vocabulary & Lifecycle Reconciliation | **APPROVED WITH SAFEGUARDS** | UCME-1B | **Option A**: 6 distinct relationships (Equivalent, Direct Alignment, Partial Alignment, Related, Dependent, Not Equivalent); Separate Applicability Model | Executive Sponsor / CTO |
| **UCME-D04** | Phase 1 Content Scope (13 Frameworks) | **APPROVED** | UCME-1B | **Option A**: Initial 4 Frameworks seeded (ISO 27001:2022, ISO 42001:2023, DPDP 2023, MAS TRM); Structure ready for remaining 9 | Executive Sponsor / CTO |
| **UCME-D05** | Licence Classes & Paraphrase Policy | **APPROVED** | UCME-1B | **Option A**: Strict Paraphrase Policy (`IDENTIFIERS_ONLY` + `PARAPHRASE_ONLY`; zero unauthorized raw standard text stored) | Executive Sponsor / CTO |
| **UCME-D06** | Library Curation & Segregation of Duties | **APPROVED** | UCME-1B | **Option A**: 6 Roles defined; strict four-eyes enforcement in DB triggers and API (author cannot validate own submission) | Executive Sponsor / CTO |
| **UCME-D07** | Control ID Scheme & Version Semantics | **APPROVED** | UCME-1B | **Option A**: Structured Taxonomy (`SK-{CAT}-{001}`); Material changes increment version; Tenant instances pin version | Executive Sponsor / CTO |
| **UCME-D08** | Business Activity Taxonomy (20 Categories) | **APPROVED** | UCME-1B | **Option A**: 20 Primary Categories; 1 primary category per activity + secondary tags; Net-new `cm_business_activities` | Executive Sponsor / CTO |
| **UCME-D09** | Tenant Control Inheritance & Upgrade Flow | **APPROVED** | UCME-1B | **Option A**: Pin-by-Default; Divergence tracking (`divergence_flag`); Controlled review and adoption workflow | Executive Sponsor / CTO |
| **UCME-D10** | Data Volumes & p95 Performance Budgets | **APPROVED** | UCME-1B | **Option A**: 2,500 requirements, 500 unified controls, 10,000 mappings; lookup $\le 50\text{ms}$, readiness $\le 200\text{ms}$, matrix $\le 500\text{ms}$ | Executive Sponsor / CTO |
| **UCME-D11** | Governed Import State Transitions | **PROVISIONAL** | UCME-1D-1 | **Option A**: 12-state machine, non-terminal validation failure, 72h TTL | Awaiting Executive Authorization |
| **UCME-D12** | Architectural Meaning of Publication | **PROVISIONAL** | UCME-1D-1 | **Option A**: Atomic UnitOfWork commit, compensating jobs for rollback | Awaiting Executive Authorization |
| **UCME-D13** | Authoritative DB Application Gate (016) | **PROVISIONAL** | UCME-1D-1 | **Option A**: Gated pending sign-off; scratch/test DBs build fresh | Awaiting Executive Authorization |
| **UCME-D14** | Ingestion Dependency Allowlist | **PROVISIONAL** | UCME-1D-1 | **Option A**: Native JSON/CSV only; external scanner reported honestly | Awaiting Executive Authorization |
| **UCME-1E-D01 to D19** | Onboarding & Implementation Orchestration Decisions (19 Decisions) | **PROVISIONAL** | UCME-1E.0 | **Option A applied across all 19 items** (Detailed in Section 6 & `UCME_1E_DECISION_REQUEST_PACK.md`) | Awaiting Executive Authorization |

*Formal Authorization Recorded: 2026-11-17T21:53:12+05:30 by Executive Sponsor & Principal GRC Product Architect for D01-D10. D11-D14 and 1E-D01-D19 are Provisional.*

---

### 2. Mandatory Architectural Safeguards Incorporated (Section 2 Directives)

#### 2.1 Mapping Relationship and Equivalence Rules
Do not assume two requirements are equivalent simply because they address similar subjects. Maintain six distinct relationship types:
1. **`EQUIVALENT`**: The unified control completely satisfies the intent and scope of the statutory requirement. May contribute 100% requirement coverage after four-eyes validation.
2. **`DIRECT_ALIGNMENT`**: Must be independently assessed against the requirement's complete implementation expectations. Does not automatically imply equivalence without validated coverage assessment.
3. **`PARTIAL_ALIGNMENT`**: Must explicitly identify the supported portion and document residual gaps (`residual_gap`). Contributes fractional coverage band (25%, 50%, 75%). Never automatically represents full requirement coverage.
4. **`RELATED`**: Informational relationship only. Contributes **0% automatic coverage**.
5. **`DEPENDENT`**: Dependency or prerequisite relationship. Contributes **0% direct coverage** and preserves implementation dependencies.
6. **`NOT_EQUIVALENT`**: Explicit negative determination documenting why two items do not align. Contributes **0% coverage**.

*Separation Directive:* Mapping relationship, applicability, and implementation status must remain completely separate concepts across all tables, models, and calculation engines.

#### 2.2 Independent Applicability Management
`Not Applicable` must never be represented as merely `Not Equivalent`. Applicability is managed in an independent model (`cm_applicability_decisions`):
- Supported Applicability States:
  - `APPLICABLE`
  - `NOT_APPLICABLE`
  - `PENDING_DETERMINATION`
  - `CONDITIONAL_APPLICABILITY`
- Mandatory Requirements for `NOT_APPLICABLE` determinations:
  - Substantive justification (minimum 20 characters).
  - Supporting rationale.
  - Decision owner (`proposed_by`).
  - Approval status (`approved_by`, `approved_at` with four-eyes enforcement: `approved_by <> proposed_by`).
  - Scheduled review date (`review_due_on`).
  - Full historical audit trail in `cm_audit_log`.
- `Not Applicable` determinations must not silently disappear from framework coverage calculations; they are explicitly tracked and verified before exclusion from the readiness denominator.

#### 2.3 Four-Eyes Approval Safeguards
Strict separation of duties is enforced at API authorization, service validation, and database trigger levels:
- The author/proposer of a mapping or applicability determination **cannot approve their own submission**.
- Enforced by database triggers (`ck_cm_map_validation`, `ck_cm_na_approved`, `trg_cm_reviews_append_only`).
- Immutable approval history stored in `cm_mapping_reviews`.
- Full workflow support for rejection, resubmission, and re-approval.

#### 2.4 Tenant Version Inheritance & Divergence Tracking
Global master controls must never silently overwrite existing tenant-specific implementations:
- Master version changes trigger non-breaking notifications with detailed diff analysis.
- Controlled adoption workflow: Review $\to$ Approve $\to$ Adopt.
- Pinned versioning (`pinned_version` vs `master_version`).
- Divergence tracking (`divergence_flag = true`, `divergence_details` JSON) preserves tenant customisations while maintaining upstream lineage.

---

### 3. Architectural Decision Records (ADR) Index

| ADR ID | Title | Status | Scope |
| :---: | :--- | :---: | :--- |
| **ADR-UCME01** | Extension of Migration 013 Schema over Duplicate Tables | **APPROVED (UCME-1B)** | Core schema foundation extending `cm_*` tables without creating parallel systems |
| **ADR-UCME02** | Dual-Scope Mapping Architecture (Global Platform vs Tenant Overlays) | **APPROVED (UCME-1B)** | Unifies platform-wide crosswalks with customer-specific adaptations |
| **ADR-UCME03** | Deterministic Derived Coverage Computation via Single View (`cm_effective_mappings_v`) | **APPROVED (UCME-1B)** | Forbids ad-hoc frontend calculation; enforces canonical SQL/service math |
| **ADR-UCME04** | Four-Eyes Segregation of Duties Enforcement in Code and Database Constraints | **APPROVED (UCME-1B)** | Blocks self-approval of mappings and applicability decisions at schema level |
| **ADR-UCME05** | Strict Content Provenance & Copyright Paraphrase Ingestion Guardrail | **APPROVED (UCME-1B)** | Rejects un-catalogued copyright text; stores verified identifiers and Skanda summaries |
| **ADR-UCME06** | Inactive Extension Points for AI and Complex Automation | **APPROVED (UCME-1B)** | Reserves schema enum values (`AI_ASSISTANT`, `AI_SUGGESTED`) while disabling producers in Phase 1 |
| **ADR-UCME07** | Relational Business Activity Taxonomy & Net-New Entity (`cm_business_activities`) | **APPROVED (UCME-1B)** | Implements the 20 canonical business operational categories bridging process to control |
| **ADR-UCME08** | Pinned Tenant Inheritance and Divergence Tracking Engine | **APPROVED (UCME-1B)** | Prevents silent master overwrites; preserves tenant customisations with audit lineage |

---

### 4. Detailed Decision Briefs & Approved Specifications

#### UCME-D01: Database Engine & Isolation Strategy
- **Approved Policy:** Dual-Stack Native Isolation.
  - **PostgreSQL:** Row-Level Security (`ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`) on all tenant tables using `app.current_tenant_id` session context. Non-owner runtime role (`skanda_app`) cannot bypass RLS.
  - **SQLite:** Parameterized query rewriting with predicate guards (`WHERE tenant_id = ?`) managed by `server/lib/tenantGuard.ts` and `server/lib/persistenceKeyGuard.ts`.
- **Test Mandate:** Shared isolation test suite validating both database engines.

#### UCME-D02: Mapping Scope Model (Global vs Tenant)
- **Approved Policy:** Dual-Scope Relational Model.
  - Global Master (`tenant_id IS NULL`): Read-only to tenant users; authored by platform content administrators.
  - Tenant Overlays (`tenant_id = UUID`): Tenant-specific adaptations, custom controls, and overrides.
  - Database Constraints: Explicit partial unique indexes (e.g. `WHERE tenant_id IS NULL` and `WHERE tenant_id IS NOT NULL`) preventing duplicate global or tenant mappings while avoiding nullable-unique edge cases.

#### UCME-D03: Vocabulary & Lifecycle Reconciliation
- **Approved Policy:** Reconciled 6-Relationship Model + Independent Applicability Model.
  - Relationships: `EQUIVALENT`, `DIRECT_ALIGNMENT`, `PARTIAL_ALIGNMENT`, `RELATED`, `DEPENDENT`, `NOT_EQUIVALENT`.
  - Applicability: `APPLICABLE`, `NOT_APPLICABLE`, `PENDING_DETERMINATION`, `CONDITIONAL_APPLICABILITY`.
  - Lifecycle: `DRAFT/PROPOSED` $\to$ `UNDER_REVIEW` $\to$ `VALIDATED/REJECTED` $\to$ `SUPERSEDED`.

#### UCME-D04: Phase 1 Content Scope across 13 Frameworks
- **Approved Policy:** Tiered Content Scope.
  - Initial 4 Frameworks Seeded: ISO/IEC 27001:2022, ISO/IEC 42001:2023, India DPDP Act 2023, MAS TRM Guidelines 2024.
  - Schema Structure Ready for Pipeline Ingestion: ISO/IEC 27701, SOC 2, GDPR, NIST CSF 2.0, PCI DSS v4.0.1, HIPAA, CIS Controls v8, ISO 22301, ISO 31000.

#### UCME-D05: Content Licensing & Copyright Paraphrase Policy
- **Approved Policy:** Strict Provenance & Paraphrase Only.
  - Store standard clause identifiers and neutral titles only (`IDENTIFIERS_ONLY`).
  - Summaries must be Skanda-authored paraphrases (`PARAPHRASE_ONLY`).
  - Zero raw standard text permitted without an explicit registered licence in `cm_content_provenance`.

#### UCME-D06: Role Matrix & Segregation of Duties
- **Approved Policy:** 6 Roles with Database-Enforced Four-Eyes Principle.
  - Roles: `PLATFORM_CONTENT_ADMIN`, `TENANT_ADMIN`, `GRC_MANAGER`, `CONTROL_OWNER`, `DEPARTMENT_EMPLOYEE`, `AUDITOR_READ_ONLY`.
  - Enforce `proposed_by <> approved_by` in database triggers and API middleware.

#### UCME-D07: Unified Control ID Scheme & Versioning
- **Approved Policy:** Structured Taxonomy: `SK-{CATEGORY}-{SEQUENCE}` (e.g. `SK-IAM-001`, `SK-ACC-001`, `SK-INC-001`, `SK-DAT-001`, `SK-PRV-001`, `SK-AIG-001`).
- Globally unique identifiers; no reuse of retired IDs; pinned tenant versions with diff notices on upstream updates.

#### UCME-D08: Business Activity Taxonomy (20 Categories)
- **Approved Policy:** 20 Primary Categories from Module B:
  1. Identity & Access Management (`SK-IAM`)
  2. Employee Security & HR (`SK-HR`)
  3. Asset & Inventory Management (`SK-AST`)
  4. Information Security Governance (`SK-GOV`)
  5. Data Protection & Cryptography (`SK-DAT`)
  6. Privacy & Personal Data Management (`SK-PRV`)
  7. Network Security & Architecture (`SK-NET`)
  8. Endpoint & Device Security (`SK-END`)
  9. Cloud & Infrastructure Security (`SK-CLD`)
  10. Vulnerability & Patch Management (`SK-VUL`)
  11. Incident Detection & Response (`SK-INC`)
  12. Business Continuity & Disaster Recovery (`SK-BCM`)
  13. Third-Party & Vendor Risk Management (`SK-VRM`)
  14. Risk Assessment & Treatment (`SK-RSK`)
  15. Security Awareness & Training (`SK-TRN`)
  16. Physical & Environmental Security (`SK-PHY`)
  17. Change & Release Management (`SK-CHG`)
  18. Artificial Intelligence Governance (`SK-AIG`)
  19. AI Model Security & Operations (`SK-AIO`)
  20. Data Governance & Lifecycle (`SK-DGO`)
- Exactly 1 primary category per activity; secondary tags permitted in array/JSON.

#### UCME-D09: Tenant Control Inheritance & Upgrade Flow
- **Approved Policy:** Pin-by-Default Inheritance with Divergence Tracking.
  - Tracks `master_version`, `pinned_version`, and `divergence_flag`.
  - Non-breaking update notifications; user must review diff before adopting master changes.

#### UCME-D10: Data Volumes & p95 Performance Budgets
- **Approved Policy:** Production Envelope: 2,500 requirements, 500 unified controls, 10,000 mappings per tenant.
- Budgets:
  - Single entity lookup: $p95 \le 50\text{ms}$
  - Filtered list: $p95 \le 120\text{ms}$
  - Framework readiness calculation: $p95 \le 200\text{ms}$
  - Unified mapping matrix (500 $\times$ 200): $p95 \le 500\text{ms}$

---

### 5. Provisional Decisions, Awaiting Approval (Stage UCME-1D-1)

The following architectural determinations were applied as safe defaults in accordance with Section 0 and Section 3 of the UCME-1D-1 specification. They remain provisional until explicitly authorized by the Executive Sponsor.

#### UCME-D11: Governed Import State Machine Transition Edges (Provisional)
- **Status:** **Provisional, awaiting approval**
- **Applied Default:**
  - `VALIDATION_FAILED` is non-terminal: Author correction creates new immutable batch revision $N+1$ and returns job to `DRAFT`.
  - `DUPLICATE_REVIEW` and `CONFLICT_REVIEW` are strictly recorded: If candidate count is 0, the system logs "no candidates" and advances immediately.
  - Stale approval handling: If content hash diverges, catalogue base moves, or TTL lapses (default 72 hours), approval is voided and job reverts to `CONFLICT_REVIEW` or `PENDING_APPROVAL`.
  - Terminal states: `PUBLISHED` and `REJECTED` have strictly zero outgoing transitions.

#### UCME-D12: Architectural Meaning of Publication (Provisional)
- **Status:** **Provisional, awaiting approval**
- **Applied Default:**
  - Batch state `PUBLISHED` means records are committed to master catalogue via atomic transaction (`UnitOfWork`).
  - Framework requirements commit as `ACTIVE` (verification status remains `PENDING_VALIDATION`).
  - Controls and business activities commit at record status `APPROVED` (not tenant-selectable until 1D-2 catalogue governance).
  - Mappings and associations commit at `PENDING_VALIDATION` (never approved by an import; mapping approval remains strictly in the mapping Four-Eyes workflow).
  - Recovery is via a new linked compensating job (`createCompensatingJob`); published history is never mutated or hard-deleted.

#### UCME-D13: Authoritative Database Application Gate for Migration 016 (Provisional)
- **Status:** **Provisional, awaiting approval**
- **Applied Default:**
  - All 5 rehearsal checks passed with 100% data preservation and verified backup at `data/backups/skanda_pre_016.sqlite`.
  - Application of Migration 016 directly to authoritative `data/skanda.sqlite` is held pending explicit executive sign-off.
  - Scratch databases and test fixtures build fresh scratch databases, enabling 100% development progress without unapproved schema mutations.

#### UCME-D14: Ingestion Dependency Allowlist (Provisional)
- **Status:** **Provisional, awaiting approval**
- **Applied Default:**
  - Ingestion restricted to native JSON and CSV parsers. Third-party XLSX spreadsheet parsers deferred pending formal security advisory audit.
  - Default antivirus scanner reports `NOT_SCANNED` honestly to approvers and audit logs until enterprise scanning engine is provisioned.

---

### 6. Provisional Decisions, Awaiting Approval (Stage UCME-1E.0 — Onboarding & Implementation Orchestration)

The following architectural and governance determinations were applied as safe defaults in accordance with Section 0 and Section 4 of the UCME-1E Directive (v2). They remain provisional until explicitly authorized by the Executive Sponsor. Full profiles, alternatives, and trade-offs are documented in `docs/ucme/phase1/UCME_1E_DECISION_REQUEST_PACK.md`.

#### UCME-1E-D01: Scope of "Registration" (Profile Completion vs Tenant Provisioning)
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Profile Completion in an Existing Tenant**. Tenant provisioning remains a sensitive infrastructure action handled by the existing authentication/tenant gateway. The onboarding wizard completes organizational demographics, operational parameters, and scoping for a pre-authenticated tenant.

#### UCME-1E-D02: Coexistence & Evolution of Existing Onboarding Wizard
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Additive Evolution with Versioned Sessions**. Extend existing onboarding components (`EnterpriseOnboardingWizard.tsx`, `onboardingRoutes.ts`) into the 8-stage journey. In-flight sessions retain their legacy snapshot until explicitly upgraded by a tenant admin. Zero silent backfills.

#### UCME-1E-D03: Questionnaire Content Model & Licensing Policy
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Human-Authored, Governed Question Bank**. Questions are drafted by qualified compliance professionals, reviewed via Four-Eyes approval, and version-pinned in `cm_question_bank`. Content strictly adheres to copyright (`IDENTIFIERS_ONLY` / `PARAPHRASE_ONLY`). Synthetic question packs ("Synthland") used in development and CI. AI generation is strictly barred.

#### UCME-1E-D04: Framework Assurance-Type Attribute & Journey Wording
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: 4-Class Assurance Attribute**. Classify frameworks as: `CERTIFIABLE_STANDARD` (ISO 27001), `ATTESTATION_REPORT` (SOC 2), `STATUTORY_OBLIGATION` (DPDP, GDPR, HIPAA), or `REGULATORY_GUIDANCE` (MAS TRM). Journey wording dynamically adapts (e.g., "Prepare for Certification" vs "Prepare for Attestation" vs "Demonstrate Statutory Compliance").

#### UCME-1E-D05: Task Management Architecture & Backend Service Selection
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Enterprise Task Orchestration Backend with Relational Persistence**. Ground truth audit revealed `TasksModule.tsx` is client-side only (`localStorage`). Create `cm_implementation_tasks` backend entity and REST endpoints while reusing existing UI task components (`GlobalTaskActionBar.tsx`).

#### UCME-1E-D06: Reconciled Task Lifecycle State Machine & Role Segregation
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: 9-State Machine with Derived Overdue/Blocked**. Stored states: `NOT_STARTED`, `IN_PROGRESS`, `SUBMITTED_FOR_REVIEW`, `UNDER_REVIEW`, `APPROVED`, `COMPLETED`, `BLOCKED` (manual), `REJECTED`, `CANCELLED`. `OVERDUE` and `DEPENDENCY_BLOCKED` are derived conditions. Strict SoD: Assignee cannot review or approve their own task.

#### UCME-1E-D07: Onboarding Functional Roles & RBAC Registry
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: 5 Functional Roles**. `TENANT_ADMIN`, `COMPLIANCE_LEAD`, `TASK_ASSIGNEE`, `INTERNAL_REVIEWER`, `AUTHORIZED_APPROVER`. Mapped directly to `PolicyRegistry.ts`.

#### UCME-1E-D08: Compliance Scope Approval Authority & Four-Eyes Rule
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Four-Eyes Approval by Authorized Management Approver**. The compliance lead who defines the boundary cannot approve it (`approverId !== proposedBy`). Approver must hold `AUTHORIZED_APPROVER` role. Scope version is locked upon approval.

#### UCME-1E-D09: Priority & Due Date Derivation Rules
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Deterministic Risk-Based Derivation**. Priority derived as `HIGH` if requirement has residual gap or targets high-risk activity; `MEDIUM` for operational controls; `LOW` for annual policy reviews. Suggested due dates derived from control frequency (`CONTINUOUS` -> T+14d, `MONTHLY` -> T+30d, `QUARTERLY` -> T+60d, `ANNUAL` -> T+90d), labeled "Suggested" and requiring owner confirmation.

#### UCME-1E-D10: Evidence Custody, Expiry & Secure Handling Dependency
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Governed Reuse Reference with Mandatory Expiry**. Reusing evidence across controls creates an explicit link in `cm_task_evidence_links` requiring reviewer sign-off. Evidence expires after 365 days (or based on period). Secure file handling enforces magic-byte detection and 25MB limits. Malware scanning gated as external dependency.

#### UCME-1E-D11: Dashboard Metric Governance & Forbidden Claims
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Four-Fact Display with Explicit Prohibition on Compliance Percentages**. Strictly enforce the Metric Definition Register (`UCME_1E_METRIC_DEFINITION_REGISTER.md`). Display completed tasks as counts and operational percentages, never as a statutory "compliance percentage".

#### UCME-1E-D12: Roadmap Regeneration & In-Flight Task Protection
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Append-Only Versioning with Task Immutability**. Regenerating a roadmap creates `RoadmapVersion N+1`. In-flight or completed tasks are **never deleted or overwritten**. Net-new activities spawn new tasks; de-scoped activities transition to `CANCELLED`.

#### UCME-1E-D13: Data Minimization & Retention for Onboarding Data
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Enterprise GDPR/DPDP Purpose Limitation**. Collect only profile data required for scoping. Free-text inputs classified `CONFIDENTIAL`. Retain active onboarding data for duration of enterprise contract plus 7 years for regulatory audit defense.

#### UCME-1E-D14: Deployment Rollout & Server-Side Feature Flag
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Server-Side Feature Flag (`ENABLE_UCME_GUIDED_ONBOARDING`)**. When disabled, users see standard dashboard; when enabled, tenant administrators are guided through the 8-stage journey.

#### UCME-1E-D15: Internationalization (i18n) Scope & Target Locales
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: i18n Readiness (Zero Hardcoded Strings)**. Externalize all strings to JSON bundles. Initial baseline: `en-US`. Layouts verified against German (`de-DE`) and Japanese (`ja-JP`) text expansion via pseudo-locale tests. Translations delivered in future phase.

#### UCME-1E-D16: Migration Sequencing & Missing Primitives Authorization
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Consolidated Migration 017 (Onboarding) & 018 (Roadmap)**. Incorporate `cm_tenant_framework_adoptions` directly into Migration 017. Maintain Migration 016 unapplied to `data/skanda.sqlite` pending formal sign-off.

#### UCME-1E-D17: Alignment with Inherited Platform & LIRA Decisions
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Harmonized Zero-Trust Posture**. Inherit LIRA's synthetic-only testing protocol ("Synthland") and metadata-only evidence custody until enterprise KMS (PG-4) and PostgreSQL RLS (PG-1) are cleared.

#### UCME-1E-D18: Explanatory Content & Glossary Governance
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Governed Regulatory Glossary**. Tooltip definitions and "Why this matters" texts are authored by GRC specialists and version-pinned in `src/data/regulatoryGlossaryData.ts`. Zero un-reviewed AI generated copy.

#### UCME-1E-D19: Framework Target List Reconciliation
- **Status:** **Provisional, awaiting approval**
- **Applied Default:** **Option A: Catalog-Driven Phased Target List**.
  - *Wave 1 (Active in Catalog):* ISO/IEC 27001:2022, SOC 2:2017 (rev 2022), ISO/IEC 42001:2023, NIST CSF 2.0.
  - *Wave 2 (Content-Dependent / Import Engine Required):* ISO/IEC 27701:2019, GDPR, HIPAA Security Rule, MAS TRM Guidelines (2021/2024), PCI DSS v4.0.

