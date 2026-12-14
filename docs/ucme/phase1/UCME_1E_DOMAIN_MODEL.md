# SKANDA UCME: GUIDED ONBOARDING & ORCHESTRATION DOMAIN MODEL
## Domain-Driven Design (DDD) Specification & Entity-Relationship Model

**Document Reference:** `SKD-UCME-1E-DOM-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC DOMAIN ARCHITECTURE  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Domain Modeling & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Principal Enterprise Architect, Domain-Driven Design Specialist  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Bounded Context Architecture

UCME-1E partitions the guided compliance journey into six cohesive, loosely coupled Bounded Contexts:

```
+---------------------------------------------------------------------------------------------------+
|                                  UCME-1E BOUNDED CONTEXTS                                         |
+---------------------------------------------------------------------------------------------------+
|  1. Tenant Profiling Context      --> Enterprise demographics, jurisdictions, data sensitivity     |
|  2. Framework Adoption Context    --> Framework catalog discovery, release pinning, adoption       |
|  3. Compliance Scoping Context    --> System boundaries, cloud assets, exclusions, approvals       |
|  4. Diagnostic Assessment Context --> Governed question bank, multi-format answers, gap engine    |
|  5. Roadmap Orchestration Context --> Activity consolidation, timeline suggestions, phase mapping  |
|  6. Task Execution Context        --> 9-state task lifecycle, Segregation of Duties, evidence link |
+---------------------------------------------------------------------------------------------------+
```

---

### 2. Aggregates, Entities & Value Objects by Bounded Context

#### 2.1 Tenant Profiling Context
- **Aggregate Root:** `OrganizationProfile`
  - *Identifier:* `ProfileId` (UUID)
  - *Attributes:* `tenantId`, `legalEntityName`, `operatingJurisdictions` (ISO 3166-1 list), `industrySector`, `employeeCountRange`, `dataSensitivityTier` (`PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`), `hostingEnvironments` (`AWS`, `GCP`, `AZURE`, `ON_PREM`, `HYBRID`), `profileDefinitionVersion`.
  - *Invariants:*
    - Free-text inputs are classified `CONFIDENTIAL` and sanitized against formula injection.
    - Profile changes create a new immutable `ProfileVersion` to preserve auditability.
- **Value Objects:** `JurisdictionCode`, `CloudProviderEnum`, `DataClassificationLevel`.

#### 2.2 Framework Adoption Context
- **Aggregate Root:** `TenantFrameworkAdoption`
  - *Identifier:* `AdoptionId` (UUID)
  - *Attributes:* `tenantId`, `frameworkVersionId`, `pinnedReleaseId`, `assuranceType` (`CERTIFIABLE_STANDARD`, `ATTESTATION_REPORT`, `STATUTORY_OBLIGATION`, `REGULATORY_GUIDANCE`), `adoptionStatus` (`PROPOSED`, `ADOPTED`, `RETIRED`), `adoptedBy`, `adoptedAt`.
  - *Invariants:*
    - Only frameworks marked `PUBLISHED` / `ACTIVE` in the master catalogue can be adopted.
    - Adoption pins a specific catalogue release; catalogue updates never automatically repin a tenant.
    - Adoption requires explicit `COMPLIANCE_LEAD` or `TENANT_ADMIN` authority.

#### 2.3 Compliance Scoping Context
- **Aggregate Root:** `ComplianceScope`
  - *Identifier:* `ScopeId` (UUID)
  - *Attributes:* `tenantId`, `adoptionId`, `scopeTitle`, `inScopeEnvironments`, `inScopeDataTypes`, `declaredExclusions` (List of requirement codes with mandatory rationales), `scopeApprovalStatus` (`DRAFT`, `PENDING_REVIEW`, `APPROVED`, `REJECTED`), `proposedBy`, `approvedBy`, `approvedAt`, `scopeVersion`.
  - *Invariants:*
    - Scope exclusions require Four-Eyes review (`approvedBy !== proposedBy`).
    - Scope changes after approval generate an incremented `scopeVersion` with a change justification.
    - Scope informs applicability, but never decides statutory applicability automatically.

#### 2.4 Diagnostic Assessment Context
- **Aggregate Root:** `AssessmentSession`
  - *Identifier:* `SessionId` (UUID)
  - *Entities:* `QuestionnaireResponse`
  - *Attributes:* `tenantId`, `adoptionId`, `questionBankReleaseId`, `completionStatus` (`IN_PROGRESS`, `SUBMITTED`, `EXPIRED`), `responses` (Map of `QuestionId` to `AnswerPayload`).
  - *Invariants:*
    - Questions are sourced deterministically from `cm_question_bank`; AI generation of questions is barred.
    - An answer of `"NOT_APPLICABLE"` does not grant exemption; it automatically spawns an independent review item in `cm_applicability_decisions`.
    - Submitted assessment responses are append-only and cryptographically hashed into `cm_audit_log`.

#### 2.5 Roadmap Orchestration Context
- **Aggregate Root:** `ImplementationRoadmap`
  - *Identifier:* `RoadmapId` (UUID)
  - *Entities:* `RoadmapItem`
  - *Attributes:* `tenantId`, `scopeId`, `catalogueReleaseId`, `roadmapVersion`, `isCurrent`, `generatedAt`.
  - *Invariants:*
    - Activities are consolidated across frameworks **by Activity Identity (`activity_id`), never by name**. One activity supporting multiple controls appears as exactly one roadmap item linking all related requirements.
    - An activity never satisfies a requirement by itself; requirements require verified controls and evidence.
    - Suggested priority and due dates are derived deterministically and require human confirmation.

#### 2.6 Task Execution & Assurance Context
- **Aggregate Root:** `ImplementationTask`
  - *Identifier:* `TaskId` (UUID)
  - *Entities:* `TaskEvidenceLink`, `TaskComment`
  - *Attributes:* `tenantId`, `roadmapItemId`, `controlId`, `activityId`, `taskTitle`, `lifecycleState` (9-state enum), `assigneeId`, `reviewerId`, `approverId`, `suggestedDueDate`, `confirmedDueDate`, `blockedReason`.
  - *Invariants:*
    - **Segregation of Duties (SoD):** The assignee cannot act as reviewer or approver (`assigneeId !== reviewerId && assigneeId !== approverId`).
    - **Evidence Completeness:** Transition to `COMPLETED` requires all mandatory evidence links to be in `VERIFIED` status and signed off by the approver. Uploading a document never completes a task.
    - **Dependency Acyclicity:** Task dependencies must form a Directed Acyclic Graph (DAG); cyclic dependencies are rejected.

---

### 3. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    cm_onboarding_sessions ||--o{ cm_onboarding_profiles : "maintains"
    cm_onboarding_sessions ||--o{ cm_tenant_framework_adoptions : "selects"
    cm_tenant_framework_adoptions ||--o{ cm_onboarding_scopes : "scoped_by"
    cm_tenant_framework_adoptions ||--o{ cm_assessment_sessions : "assessed_by"
    
    cm_question_bank ||--o{ cm_assessment_responses : "answers"
    cm_assessment_sessions ||--o{ cm_assessment_responses : "contains"
    
    cm_onboarding_scopes ||--o{ cm_implementation_roadmaps : "generates"
    cm_implementation_roadmaps ||--o{ cm_implementation_roadmap_items : "contains"
    
    cm_business_activities ||--o{ cm_implementation_roadmap_items : "consolidates"
    cm_common_control_objectives ||--o{ cm_implementation_roadmap_items : "targets"
    
    cm_implementation_roadmap_items ||--o{ cm_implementation_tasks : "spawns"
    cm_implementation_tasks ||--o{ cm_task_evidence_links : "links"
    cm_audit_log ||--o{ cm_implementation_tasks : "audits"

    cm_tenant_framework_adoptions {
        uuid id PK
        string tenant_id FK
        string framework_version_id FK
        string assurance_type
        string status
        timestamp adopted_at
        string adopted_by
    }

    cm_onboarding_scopes {
        uuid id PK
        string tenant_id FK
        uuid adoption_id FK
        string scope_title
        string approval_status
        string proposed_by
        string approved_by
        integer scope_version
    }

    cm_question_bank {
        uuid id PK
        string requirement_id FK
        string activity_id FK
        string question_text
        string answer_type
        string licence_class
        integer version
    }

    cm_implementation_tasks {
        uuid id PK
        string tenant_id FK
        uuid roadmap_item_id FK
        string control_id FK
        string lifecycle_state
        string assignee_id
        string reviewer_id
        string approver_id
        timestamp due_date
        integer row_version
    }
```
