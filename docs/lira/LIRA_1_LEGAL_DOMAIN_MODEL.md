# SKANDA LIRA: LEGAL DOMAIN MODEL SPECIFICATION (v2)
## Stage LIRA-1A: Data Architecture, Entity Schemas & Relationship Graph
**Document Reference:** `SKD-LIRA-1A-DOMAIN-001`  
**Classification:** RESTRICTED — ENTERPRISE DATA ARCHITECTURE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Legal Technology Architect, Database Architect, Senior Backend Engineer, Data Governance Specialist  
**Status:** **Implemented and verified**

---

### 1. Domain Model Overview & Bitemporal Foundations

The LIRA domain model establishes a mathematically precise, relational representation of legal systems, instruments, obligations, and corporate governance.

```mermaid
erDiagram
    Jurisdiction ||--o{ LegalDocument : governs
    RegulatoryAuthority ||--o{ LegalDocument : publishes
    LegalSource ||--o{ LegalSourceVersion : has_versions
    LegalDocument ||--o{ LegalDocumentVersion : contains_versions
    LegalDocumentVersion ||--o{ LegalProvision : defines
    LegalProvision ||--o{ LegalRelationship : source_rel
    LegalProvision ||--o{ LegalRelationship : target_rel
    LegalProvision ||--o{ RegulatoryObligation : derives_into
    RegulatoryObligation ||--o{ ObligationControlMapping : maps_to_control
    
    LegalMatter ||--o{ LegalInterpretation : investigates
    LegalInterpretation ||--o{ LegalProvision : interprets
    LegalMatter ||--o{ ApplicabilityAssessment : initiates
    ApplicabilityQuestionnaire ||--o{ ApplicabilityAssessment : answers_evaluated_by
    RegulatoryObligation ||--o{ ApplicabilityAssessment : assessed_for_tenant
    
    LegalReview ||--o{ LegalInterpretation : validates
    LegalReview ||--o{ ApplicabilityAssessment : validates
    LegalApproval ||--o{ LegalReview : formalizes
    Qualification ||--o{ LegalApproval : qualifies_approver
```

---

### 2. The Twenty Core Entities

#### 2.1 Entity 1: `LegalSource` (Global Reference)
Represents the originating authority, gazette, or repository of law.
- `id`: `UUID` (Primary Key)
- `identifier`: `VARCHAR(64)` Unique slug (e.g. `src-meity-gazette`, `src-mas-portal`)
- `name`: `VARCHAR(255)` Official name
- `publishing_authority_id`: `UUID` (FK $\rightarrow$ `RegulatoryAuthority.id`)
- `jurisdiction_id`: `UUID` (FK $\rightarrow$ `Jurisdiction.id`)
- `category`: `VARCHAR(32)` (`GOVERNMENT_PORTAL`, `OFFICIAL_REGULATOR`, `GAZETTE`, `CIRCULAR_FEED`, `STANDARDS_BODY`, `LICENSED_PUBLISHER`)
- `official_url`: `VARCHAR(1024)` Official reference locator
- `trust_level`: `VARCHAR(32)` (`AUTHORITATIVE`, `OFFICIAL_SECONDARY`, `LICENSED_SECONDARY`, `INTERNAL_REFERENCE`, `UNVERIFIED`)
- `authority_class`: `VARCHAR(32)` (Primary Legislation, Subordinate, Circular, Guidance)
- `licence_classification`: `VARCHAR(32)` (`PUBLIC_DOMAIN`, `PERMITTED_COMMERCIAL`, `RESTRICTED_COMMERCIAL`, `STATUTORY_PROTECTED`)
- `verification_status`: `VARCHAR(32)` (`UNVERIFIED`, `SOURCE_CAPTURED`, `TEXT_VERIFIED`, `LEGALLY_REVIEWED`)
- `last_verified_at`: `TIMESTAMPTZ`
- `verified_by_user_id`: `UUID`
- `created_at`: `TIMESTAMPTZ`

#### 2.2 Entity 2: `LegalSourceVersion` (Global Reference)
An immutable capture or snapshot of a source origin at a given point in time.
- `id`: `UUID` (Primary Key)
- `source_id`: `UUID` (FK $\rightarrow$ `LegalSource.id`)
- `version_number`: `INTEGER` Sequential version
- `retrieval_timestamp`: `TIMESTAMPTZ`
- `canonical_content_hash`: `CHAR(64)` SHA-256 of normalized metadata/payload
- `raw_file_hash`: `CHAR(64)` SHA-256 of raw ingested payload
- `quarantine_status`: `VARCHAR(32)` (`QUARANTINED`, `APPROVED_ACTIVE`, `REJECTED`)
- `created_at`: `TIMESTAMPTZ`

#### 2.3 Entity 3: `LegalDocument` (Global Reference)
The conceptual legal instrument (e.g., "Digital Personal Data Protection Act, 2023", "EU GDPR").
- `id`: `UUID` (Primary Key)
- `identifier`: `VARCHAR(64)` Unique identifier (e.g. `doc-in-dpdp-act-2023`)
- `title`: `VARCHAR(512)` Full official statutory title
- `short_title`: `VARCHAR(128)` Commonly cited name
- `document_type`: `VARCHAR(32)` (`PRIMARY_ACT`, `STATUTORY_RULE`, `REGULATORY_DIRECTIVE`, `CIRCULAR`, `GUIDELINE`, `JUDICIAL_DECISION`)
- `jurisdiction_id`: `UUID` (FK $\rightarrow$ `Jurisdiction.id`)
- `authority_id`: `UUID` (FK $\rightarrow$ `RegulatoryAuthority.id`)
- `official_citation`: `VARCHAR(255)` Formal legal citation
- `current_legal_status`: `VARCHAR(32)` (`PROPOSED`, `ENACTED`, `IN_FORCE`, `PARTIALLY_IN_FORCE`, `SUPERSEDED`, `REPEALED`)
- `created_at`: `TIMESTAMPTZ`

#### 2.4 Entity 4: `LegalDocumentVersion` (Global Reference, Bitemporal)
A specific published edition, amendment consolidation, or gazette release of a document.
- `id`: `UUID` (Primary Key)
- `document_id`: `UUID` (FK $\rightarrow$ `LegalDocument.id`)
- `version_label`: `VARCHAR(64)` (e.g. `v2023-Original`, `v2025-Consolidated`)
- `source_version_id`: `UUID` (FK $\rightarrow$ `LegalSourceVersion.id`)
- `published_date`: `DATE` Formal publication / gazette date
- `valid_from`: `TIMESTAMPTZ` Valid-time commencement
- `valid_to`: `TIMESTAMPTZ` Valid-time repeal / termination
- `recorded_at`: `TIMESTAMPTZ` Transaction-time start
- `superseded_at`: `TIMESTAMPTZ` Transaction-time termination
- `language`: `VARCHAR(10)` BCP-47 language tag (e.g. `en-US`, `en-IN`)
- `is_authoritative_language`: `BOOLEAN`
- `canonical_content_hash`: `CHAR(64)`
- `verification_layer`: `VARCHAR(32)` (`SOURCE_CAPTURED`, `TEXT_VERIFIED`, `LEGALLY_REVIEWED`)

#### 2.5 Entity 5: `Jurisdiction` (Global Reference)
The sovereign state, province, or supranational region governing legal applicability.
- `id`: `UUID` (Primary Key)
- `iso_code`: `VARCHAR(10)` ISO 3166-1 alpha-2/3 or sub-national code (e.g. `IN`, `SG`, `EU`, `US-CA`)
- `name`: `VARCHAR(255)` Official territorial name
- `jurisdiction_type`: `VARCHAR(32)` (`SUPRANATIONAL`, `FEDERAL`, `UNITARY_NATIONAL`, `STATE_PROVINCE`, `SPECIAL_ADMINISTRATIVE_REGION`)
- `parent_jurisdiction_id`: `UUID` (Self-referential FK)
- `supranational_membership_from`: `DATE`
- `supranational_membership_to`: `DATE`

#### 2.6 Entity 6: `RegulatoryAuthority` (Global Reference)
The official statutory regulator, legislative parliament, or supervisory commission.
- `id`: `UUID` (Primary Key)
- `code`: `VARCHAR(64)` Unique acronym/code (e.g. `MEITY`, `MAS`, `EDPB`, `FTC`)
- `name`: `VARCHAR(255)` Full legal name
- `jurisdiction_id`: `UUID` (FK $\rightarrow$ `Jurisdiction.id`)
- `official_portal_url`: `VARCHAR(1024)`
- `statutory_mandate`: `TEXT`

#### 2.7 Entity 7: `LegalProvision` (Global Reference, Bitemporal)
The granular statutory article, section, subsection, clause, schedule, or paragraph.
- `id`: `UUID` (Primary Key)
- `document_version_id`: `UUID` (FK $\rightarrow$ `LegalDocumentVersion.id`)
- `provision_code`: `VARCHAR(64)` (e.g. `SEC-04`, `ART-28-PARA-3`, `SCHED-01`)
- `provision_type`: `VARCHAR(32)` (`ARTICLE`, `SECTION`, `SUBSECTION`, `CLAUSE`, `SCHEDULE`, `ANNEX`, `PARAGRAPH`)
- `parent_provision_id`: `UUID` (Self-referential FK for nested clauses)
- `original_heading`: `VARCHAR(512)`
- `citation`: `VARCHAR(255)`
- `text_locator`: `VARCHAR(255)` Permanent anchor in source publication
- `paraphrased_summary`: `TEXT`
- `permitted_official_text`: `TEXT` (Controlled by license allowlist; `NULL` for commercial)
- `content_hash`: `CHAR(64)` SHA-256 of provision text
- `valid_from`: `TIMESTAMPTZ` Provision-level commencement
- `valid_to`: `TIMESTAMPTZ` Provision-level repeal
- `recorded_at`: `TIMESTAMPTZ`
- `superseded_at`: `TIMESTAMPTZ`
- `effective_status`: `VARCHAR(32)` (`PROPOSED`, `ENACTED`, `IN_FORCE`, `SUPERSEDED`, `REPEALED`)
- `verification_layer`: `VARCHAR(32)`

#### 2.8 Entity 8: `LegalRelationship` (Global Reference Graph)
Directed, typed relationships connecting provisions and legal instruments.
- `id`: `UUID` (Primary Key)
- `source_provision_id`: `UUID` (FK $\rightarrow$ `LegalProvision.id`)
- `target_provision_id`: `UUID` (FK $\rightarrow$ `LegalProvision.id`)
- `relationship_type`: `VARCHAR(32)` (`AMENDS`, `REPEALS`, `SUPERSEDES`, `IMPLEMENTS`, `INTERPRETS`, `TRANSPOSES`, `CROSS_REFERENCES`, `CORRECTS`)
- `effective_date`: `DATE`
- `verified_by_user_id`: `UUID`
- `verification_status`: `VARCHAR(32)`

#### 2.9 Entity 9: `LegalMatter` (Tenant-Scoped)
A corporate legal inquiry, regulatory dispute, privacy assessment, or interpretation request.
- `id`: `UUID` (Primary Key)
- `tenant_id`: `UUID` (NOT NULL, FK $\rightarrow$ `tenants.id`)
- `reference_code`: `VARCHAR(64)` (e.g. `MAT-2026-0042`)
- `matter_type`: `VARCHAR(32)` (`APPLICABILITY_ASSESSMENT`, `INTERPRETATION_REQUEST`, `CHANGE_ASSESSMENT`, `COMPLIANCE_DISPUTE`, `REGULATORY_INQUIRY`, `CONTRACTUAL_LEGAL_ISSUE`, `PRIVACY_ASSESSMENT`)
- `title`: `VARCHAR(255)`
- `description`: `TEXT`
- `jurisdiction_id`: `UUID` (FK $\rightarrow$ `Jurisdiction.id`)
- `confidentiality_classification`: `VARCHAR(32)` (`INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`)
- `privilege_designation`: `VARCHAR(32)` (`NOT_ASSESSED`, `NOT_PRIVILEGED`, `PRIVILEGED`)
- `privilege_basis`: `TEXT`
- `privilege_asserted_by_user_id`: `UUID`
- `privilege_asserted_at`: `TIMESTAMPTZ`
- `lead_counsel_user_id`: `UUID`
- `status`: `VARCHAR(32)` (`OPEN`, `UNDER_REVIEW`, `DETERMINATION_FILED`, `CLOSED`, `ARCHIVED`)
- `legal_hold_active`: `BOOLEAN` Default `false`
- `created_at`: `TIMESTAMPTZ`

#### 2.10 Entity 10: `LegalInterpretation` (Tenant-Scoped)
Formal legal counsel interpretation of a provision for the tenant organisation.
- `id`: `UUID` (Primary Key)
- `tenant_id`: `UUID` (NOT NULL)
- `matter_id`: `UUID` (FK $\rightarrow$ `LegalMatter.id`)
- `provision_id`: `UUID` (FK $\rightarrow$ `LegalProvision.id`)
- `version_number`: `INTEGER`
- `title`: `VARCHAR(255)`
- `interpretation_text`: `TEXT`
- `assumptions`: `TEXT`
- `scope_limitations`: `TEXT`
- `unresolved_questions`: `TEXT`
- `author_user_id`: `UUID`
- `reviewer_user_id`: `UUID`
- `approver_user_id`: `UUID`
- `workflow_status`: `VARCHAR(32)` (`DRAFT`, `SUBMITTED`, `UNDER_LEGAL_REVIEW`, `RETURNED`, `APPROVED`, `REJECTED`, `PUBLISHED`, `SUPERSEDED`, `WITHDRAWN`)
- `is_ai_assisted`: `BOOLEAN` Default `false`
- `content_hash`: `CHAR(64)`
- `created_at`: `TIMESTAMPTZ`

#### 2.11 Entity 11: `RegulatoryObligation` (Global Reference / UCME Extension)
Normalised statutory compliance obligation derived from one or more provisions.
- `id`: `UUID` (Primary Key, matches `cm_requirements.id`)
- `obligation_identifier`: `VARCHAR(64)` (e.g. `OBL-DPDP-SEC-04-CONSENT`)
- `jurisdiction_id`: `UUID`
- `primary_source_id`: `UUID`
- `normalised_statement`: `TEXT` Independently authored requirement statement
- `category`: `VARCHAR(64)`
- `suggested_responsible_role`: `VARCHAR(64)`
- `lifecycle_status`: `VARCHAR(32)` (`DRAFT`, `UNDER_LEGAL_REVIEW`, `APPROVED`, `PUBLISHED`, `SUPERSEDED`, `RETIRED`)
- `review_frequency_days`: `INTEGER`
- `next_review_due_date`: `DATE`

#### 2.12 Entity 12: `ApplicabilityQuestionnaire` (Global Reference)
Structured, declarative questionnaires to determine organisational applicability.
- `id`: `UUID` (Primary Key)
- `question_code`: `VARCHAR(64)` (e.g. `Q-IND-HEALTHCARE`, `Q-REV-THRESHOLD-SG`)
- `version_number`: `INTEGER`
- `question_text`: `TEXT`
- `response_type`: `VARCHAR(32)` (`BOOLEAN`, `NUMERIC`, `ENUM_SINGLE`, `ENUM_MULTI`, `JURISDICTION_LIST`)
- `statutory_rationale`: `TEXT`
- `source_provision_id`: `UUID` (FK $\rightarrow$ `LegalProvision.id`)

#### 2.13 Entity 13: `ApplicabilityAssessment` (Tenant-Scoped)
Evaluation of tenant organizational profile against obligation criteria.
- `id`: `UUID` (Primary Key, matches `cm_applicability_decisions.id`)
- `tenant_id`: `UUID` (NOT NULL)
- `obligation_id`: `UUID` (FK $\rightarrow$ `RegulatoryObligation.id`)
- `matter_id`: `UUID` (FK $\rightarrow$ `LegalMatter.id`)
- `evaluator_recommendation`: `VARCHAR(32)` (`APPLICABLE`, `NOT_APPLICABLE`, `POTENTIALLY_APPLICABLE`, `REQUIRES_LEGAL_REVIEW`)
- `formal_decision`: `VARCHAR(32)`
- `justification_text`: `TEXT` (Mandatory $\ge 20$ characters)
- `contributing_answers_json`: `JSONB` Exact trace of questionnaire answers
- `proposed_by_user_id`: `UUID`
- `approved_by_user_id`: `UUID`
- `review_due_date`: `DATE`

#### 2.14 Entity 14: `LegalReview` (Tenant-Scoped)
Formal legal review record by a qualified practitioner.
- `id`: `UUID` (Primary Key)
- `tenant_id`: `UUID` (NOT NULL)
- `target_entity_type`: `VARCHAR(32)` (`INTERPRETATION`, `APPLICABILITY`, `MAPPING`, `CHANGE_IMPACT`)
- `target_entity_id`: `UUID`
- `reviewer_user_id`: `UUID`
- `qualification_id`: `UUID` (FK $\rightarrow$ `Qualification.id`)
- `conflict_of_interest_declared`: `BOOLEAN`
- `findings_summary`: `TEXT`
- `review_determination`: `VARCHAR(32)` (`CONCUR`, `CONCUR_WITH_RESERVATIONS`, `DISSENT`, `RETURN_FOR_CLARIFICATION`)
- `created_at`: `TIMESTAMPTZ`

#### 2.15 Entity 15: `LegalApproval` (Tenant-Scoped)
Immutable cryptographic sign-off bound to a versioned approval policy.
- `id`: `UUID` (Primary Key)
- `tenant_id`: `UUID` (NOT NULL)
- `target_entity_type`: `VARCHAR(32)`
- `target_entity_id`: `UUID`
- `approval_policy_id`: `UUID` (FK $\rightarrow$ `ApprovalPolicy.id`)
- `policy_version`: `INTEGER`
- `approver_user_id`: `UUID`
- `approver_qualification_id`: `UUID`
- `content_hash_at_approval`: `CHAR(64)` SHA-256 of target entity at time of sign-off
- `approved_at`: `TIMESTAMPTZ`
- `expires_at`: `TIMESTAMPTZ` (TTL default 72h before publication)

#### 2.16 Entity 16: `ApprovalPolicy` (Global / Tenant Configurable)
Declarative, versioned governance policy defining required review steps.
- `id`: `UUID` (Primary Key)
- `tenant_id`: `UUID` (`NULL` for global default policies)
- `policy_code`: `VARCHAR(64)`
- `workflow_type`: `VARCHAR(32)` (`SOURCE_VERIFICATION`, `LEGAL_INTERPRETATION`, `APPLICABILITY_DECISION`, `CONTROL_MAPPING`, `REGULATORY_CHANGE`)
- `version_number`: `INTEGER`
- `required_role`: `VARCHAR(64)`
- `required_qualification_code`: `VARCHAR(64)`
- `required_approver_count`: `INTEGER` Default `2`
- `four_eyes_author_exclusion`: `BOOLEAN` Default `true`
- `escalation_timeout_hours`: `INTEGER` Default `48`

#### 2.17 Entity 17: `Qualification` (Tenant-Scoped Attribute)
Verified professional credential held by an individual user.
- `id`: `UUID` (Primary Key)
- `user_id`: `UUID` (FK $\rightarrow$ `users.id`)
- `tenant_id`: `UUID` (NOT NULL)
- `jurisdiction_id`: `UUID` (FK $\rightarrow$ `Jurisdiction.id`)
- `qualification_type`: `VARCHAR(32)` (`BAR_ADMISSION`, `LEGAL_PRACTICE_CERTIFICATE`, `LICENSED_COMPLIANCE_OFFICER`, `CERTIFIED_PRIVACY_PROFESSIONAL`)
- `credential_reference`: `VARCHAR(128)` Registration/bar number
- `verification_method`: `VARCHAR(32)` (`TENANT_ATTESTATION`, `INDEPENDENT_VERIFICATION`, `DOCUMENT_PROOF`)
- `verified_by_user_id`: `UUID`
- `valid_from`: `DATE`
- `valid_to`: `DATE`
- `revoked_at`: `TIMESTAMPTZ`

#### 2.18 Entity 18: `LegalChangeEvent` (Global / Tenant Impact)
A verified regulatory amendment, gazette notification, or supervisory notice.
- `id`: `UUID` (Primary Key)
- `source_id`: `UUID` (FK $\rightarrow$ `LegalSource.id`)
- `document_id`: `UUID` (FK $\rightarrow$ `LegalDocument.id`)
- `event_type`: `VARCHAR(32)` (`AMENDMENT_NOTIFIED`, `COMMENCEMENT_ORDER`, `REPEAL_ORDER`, `SUPERVISORY_CIRCULAR`, `DRAFT_CONSULTATION`)
- `published_date`: `DATE`
- `effective_date`: `DATE`
- `change_summary`: `TEXT`
- `affected_provision_ids`: `UUID[]`
- `verified_by_user_id`: `UUID`
- `verification_status`: `VARCHAR(32)`

#### 2.19 Entity 19: `ObligationControlMapping` (100% UCME Reuse)
Directly reuses `cm_requirement_mappings` (`server/services/controlMapping/controlMappingRepository.ts`) connecting `RegulatoryObligation` (as a `Requirement`) to `UnifiedControl`.

#### 2.20 Entity 20: `LegalEvidence` (100% Evidence Hub Reuse)
Directly reuses `SecureEvidenceService.ts` and `data/evidence_vault/` with SHA-256 integrity digests, signed URLs, and matter confidentiality ACL inheritance.
