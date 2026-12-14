# SKANDA UCME: SCHEMA FIT ASSESSMENT & MIGRATION PROPOSAL
## Entity Reuse Matrix & Dual-Stack Relational Migration Plan

**Document Reference:** `SKD-UCME-1E-SCHEMA-001`  
**Classification:** RESTRICTED — ENTERPRISE DATABASE ARCHITECTURE  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Schema Fit & Architecture Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Principal Enterprise Architect, Database Security Architect, Senior Full-Stack Engineer  
**Status:** **PROPOSED — AWAITING EXECUTIVE AUTHORIZATION**  

---

### 1. Executive Summary & Non-Negotiable Database Rules

In strict compliance with Section 5 (Rule 1) and Section 7 of the UCME-1E Directive:
1. **Reuse Before Extension, Extension Before New:** Every candidate domain concept is evaluated against existing tables, services, and UI components. New entities are introduced **only where existing structures fundamentally fail the domain model**.
2. **Authoritative Database Protection:** **Migration 016, 017, and 018 WILL NEVER BE APPLIED TO `data/skanda.sqlite`** in this sub-stage. All schema rehearsal is restricted to isolated scratch databases outside the repository.
3. **Database Baseline Checksum:** `data/skanda.sqlite` (size: 5,566,464 bytes, SHA-256: `a89de070f61703e4a890bfba4487fc3e0a70c7bf4c4788afd528d1c33bb53a16`) remains byte-for-byte untouched.

---

### 2. Comprehensive Entity Reuse Matrix

| Domain Concept | Existing Table / Schema | Existing Service & API | Reusable Components | Identified Functional Gap | Proposed Action | Requires New Entity? |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **1. Organization Profile** | `tenants`, `users` | `OnboardingService.ts`<br>`/api/v1/onboarding/session` | `EnterpriseOnboardingWizard.tsx`<br>Profile step forms | Lacks version-pinned definition model and structured data sensitivity / cloud environment tags. | Extend session profile schema with JSON-backed profile definition versioning. | **YES (`cm_onboarding_profiles`)** |
| **2. Organization Structure** | None (ad-hoc string in session) | `OnboardingService.ts` | Department selector dropdowns | No hierarchical entity for business units, locations, or subsidiaries. | Store multi-location hierarchy as normalized JSON or lightweight structure rows. | **NO (Fold into Profile)** |
| **3. Framework Adoption** | `cm_framework_versions` (Catalogue only) | `controlMappingRoutes.ts`<br>`/api/v1/control-mapping/frameworks` | Framework card grid in wizard | **No tenant adoption table exists.** Cannot store which tenant pinned which framework version. | Create dedicated tenant framework adoption table with release pinning. | **YES (`cm_tenant_framework_adoptions`)** |
| **4. Onboarding Session** | In-memory session in `OnboardingService.ts` | `/api/v1/onboarding/session` | Wizard step progression & progress bar | In-memory only; lacks durable optimistic concurrency and multi-user locking. | Persist session state with row versioning and step completion tracking. | **YES (`cm_onboarding_sessions`)** |
| **5. Scope Definition** | In-memory draft scope in `OnboardingService.ts` | `/api/v1/onboarding/scope/approve` | Scope preview modal | No versioned scope snapshots, no justification for exclusions, no Four-Eyes approval attribution. | Create immutable, versioned scope snapshot table with Four-Eyes sign-off. | **YES (`cm_onboarding_scopes`)** |
| **6. Governed Question Bank** | None | `onboardingRoutes.ts:268` (Mock JSON array) | Wizard question step cards | Questions are hardcoded mock strings; no linking to requirements, no licence class, no versions. | Relational question bank linked to `cm_requirements` and `cm_business_activities`. | **YES (`cm_question_bank`)** |
| **7. Assessment Responses** | None | `/api/v1/onboarding/responses` (In-memory) | Multi-format input widgets | No immutable response versioning; no distinction between draft and submitted snapshot. | Append-only assessment response ledger with answerer, timestamp, and question version. | **YES (`cm_assessment_responses`)** |
| **8. Assessment Finding (Gap)** | None | In-memory calculation | Gap alert badges | No persisted gap state; no tracking of self-reported vs verified vs evidence sufficiency. | Store derived gaps linked to roadmaps, maintaining strict four-fact separation. | **YES (`cm_assessment_findings`)** |
| **9. Implementation Roadmap** | None | None | None | No entity represents a versioned, consolidated multi-framework roadmap with diffs. | Create roadmap master and line-item tables with activity consolidation. | **YES (`cm_implementation_roadmaps` & `items`)** |
| **10. Implementation Task** | None in DB (`TasksModule.tsx` is React state) | `TasksModule.tsx` (localStorage) | `TasksModule.tsx`<br>`GlobalTaskActionBar.tsx` | **Zero backend task tables exist in DB.** Tasks are purely client-side state. | Create persistent task table with 9-state lifecycle, dependencies, and Four-Eyes review. | **YES (`cm_implementation_tasks`)** |
| **11. Responsibility Assignment** | None | In-memory owner string in `OnboardingService` | User assignment dropdowns | No formal RACI model or segregation of duties (assignee cannot approve). | Add explicit `owner_id`, `reviewer_id`, `approver_id` foreign keys to tasks. | **NO (Attributes on Tasks)** |
| **12. Evidence Request & Linkage** | `cm_audit_log` | `SecureEvidenceService.ts`<br>`SmartEvidenceHub.tsx` | `SmartEvidenceHub.tsx`<br>`SmartEvidenceDropzone.tsx` | Evidence hub exists, but lacks governed link table binding evidence to specific roadmap tasks. | Create evidence linkage table; reuse existing file storage and hash pipelines. | **YES (`cm_task_evidence_links`)** |
| **13. Onboarding Milestone** | `ImplementationStage` in `ImplementationOrchestrationService` | `implementationRoutes.ts`<br>`/api/v1/implementations` | Stage progress tracker | Milestones are tied to hardcoded 6-stage demo journey, not UCME roadmaps. | Harmonize roadmap milestones with existing stage tracker. | **NO (Reuse Stage Model)** |
| **14. Dashboard Metrics** | None | `/api/v1/onboarding/summary-metrics` | `ExecutiveAdvancedVisualizations.tsx` | Calculates ad-hoc in memory; lacks audit trail and numerator/denominator transparency. | Implement persisted metric calculation service adhering to Metric Register. | **NO (Query-Driven View)** |

---

### 3. Schema Fit Assessment

Forensic evaluation confirms that existing UCME Phase 1 tables (`cm_framework_versions`, `cm_requirements`, `cm_business_activities`, `cm_common_control_objectives`, `cm_requirement_mappings`, `cm_applicability_decisions`, `cm_audit_log`) provide an exceptional, hardened core foundation.

However, to support customer onboarding and task orchestration without polluting the master control library, **eight net-new additive tables** are required:

1. `cm_tenant_framework_adoptions`: Resolves the missing UCME-1D-2 primitive. Tracks which frameworks a tenant has adopted, the pinned catalogue release, and the adopting officer.
2. `cm_onboarding_sessions`: Tracks tenant onboarding progress across the 8 stages with optimistic concurrency.
3. `cm_onboarding_profiles`: Stores enterprise demographics, operating jurisdictions, and data sensitivity profiles.
4. `cm_onboarding_scopes`: Stores versioned compliance boundaries with Four-Eyes approval signatures.
5. `cm_question_bank`: Stores human-authored, version-pinned diagnostic questions linked to `cm_requirements`.
6. `cm_assessment_responses`: Immutable, append-only ledger of questionnaire answers.
7. `cm_implementation_roadmaps` & `cm_implementation_roadmap_items`: Versioned roadmap plans with consolidated activities.
8. `cm_implementation_tasks` & `cm_task_evidence_links`: Persistent task engine with 9-state transition rules, SoD, and evidence bindings.

---

### 4. Dual-Stack Migration Specifications

To maintain strict migration hygiene, the new tables are partitioned into two additive migrations:

```
[Migration 015 (Applied)] ──► [Migration 016 (Rehearsed/Unapplied)] 
                                      │
                                      ▼
                        [Migration 017: Onboarding & Scoping]
                                      │
                                      ▼
                        [Migration 018: Roadmap & Task Orchestration]
```

#### 4.1 Migration 017: Onboarding, Framework Adoption & Scoping
- **File:** `server/db/migrations/017_ucme_onboarding_and_scoping.sql`
- **Tables Created:**
  - `cm_tenant_framework_adoptions`
  - `cm_onboarding_sessions`
  - `cm_onboarding_profiles`
  - `cm_onboarding_scopes`
  - `cm_question_bank`
  - `cm_assessment_responses`
- **Dependencies:** Migration 015 (and 016 for foreign keys if applied).
- **Rollback File:** `server/db/migrations/rollback/017_rollback_ucme_onboarding_and_scoping.sql`.

#### 4.2 Migration 018: Implementation Roadmaps & Task Orchestration
- **File:** `server/db/migrations/018_ucme_roadmap_and_task_orchestration.sql`
- **Tables Created:**
  - `cm_implementation_roadmaps`
  - `cm_implementation_roadmap_items`
  - `cm_implementation_tasks`
  - `cm_task_evidence_links`
  - `cm_assessment_findings`
- **Dependencies:** Migration 017.
- **Rollback File:** `server/db/migrations/rollback/018_rollback_ucme_roadmap_and_task_orchestration.sql`.

---

### 5. Authoritative Database Protection Protocol

1. **Zero Execution in UCME-1E.0:** Zero migrations will be run against `data/skanda.sqlite`.
2. **Rehearsal Procedure for UCME-1E.1:** When authorized, migrations 017 and 018 will be executed on a freshly replayed scratch copy (`scratch/migration-017-rehearsal.sqlite`).
3. **Database Checksum Verification:** Cryptographic SHA-256 validation before and after every session confirms `data/skanda.sqlite` remains pristine.
