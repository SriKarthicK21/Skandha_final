# SKANDA ENTERPRISE GRC — FRAMEWORK DOMAIN MODEL & VOCABULARY CROSSWALKS

**Document ID:** `SKD-CF-P1-004`  
**Design Invariant:** Preserve all canonical platform states and identifiers intact without renaming (`Section 1.3`); separate lifecycle, mapping relationship, mapping review, implementation, operating effectiveness, and self-assessed conclusion dimensions.

---

## 1. Core Domain Model Summary (`Two-Level Control Architecture`)

- **Global Authoritative Layer (Platform-Curated, Tenant Read-Only):**
  - `Framework` -> `FrameworkVersion` -> `RegulatorySourceProvenance` -> `RequirementNode` (N-level generic tree: `DOMAIN | SECTION | FAMILY | REQUIREMENT | SAFEGUARD | CRITERION | ENHANCEMENT`) -> `CanonicalControl` (UCF).
- **Tenant Operational Layer (`tenant_id` Composite-Key Isolated):**
  - `TenantFrameworkActivation` -> `ApplicabilityDecision` -> `OrganizationalControl` -> `AssessmentCampaign` / `AssessmentResponse` -> `EvidenceAssociation` -> `Finding` / `CAPA` -> `ComplianceReadModel`.

---

## 2. Canonical Vocabulary Crosswalks (`Section 1.3`)

### 2.1 Framework Release Lifecycle Crosswalk

| Canonical Registry State (`AuthoritativeFrameworkRegistry`) | Brief / External Label | Public Derived Status (`allowPreview=false`) | Sprint 1 `ufe_frameworks` Enforcement |
| :--- | :--- | :---: | :--- |
| `DISCOVERED` | Planned | `PLANNED` | Listed metadata-only |
| `IN_DEVELOPMENT` | In Development | `IN_DEVELOPMENT` | Activation blocked for new tenants |
| `CONTENT_INGESTION_PENDING` | `CONTENT_PENDING` | `IN_DEVELOPMENT` | Import permitted only if `licenceStatus` allows |
| `CONTENT_VALIDATION_PENDING` | `CONTENT_VALIDATION` | `IN_DEVELOPMENT` | Synthetic / imported awaiting SME validation |
| `IMPLEMENTATION_COMPLETE` | Implementation Complete | `IN_DEVELOPMENT` | Pre-QA |
| `QA_VERIFIED` | QA Verified | `IN_DEVELOPMENT` | Pre-security |
| `SECURITY_VERIFIED` | Security Verified | `IN_DEVELOPMENT` | Pre-release |
| `RELEASE_APPROVED` | Release Approved | `IN_DEVELOPMENT` *(or `AVAILABLE` upon prod approval)* | Requires 6 distinct human role sign-offs |
| `PRODUCTION_AVAILABLE` | Available / GA | `AVAILABLE` | Activatable when licence is cleared |
| `BLOCKED` | Licence Blocked / Hold | `BLOCKED` | Hard-refuses import, display & AI |
| `DEPRECATED` | Retired / Superseded | `BLOCKED` | Historical assessments preserved read-only |

### 2.2 Cross-Framework Mapping Two-Field Crosswalk (Sprint 3 Model)

| Phase 1 Relationship Type (`qualifier?: 'CONDITIONAL'`) | Brief Label | Existing UCME (`server/services/controlMapping/types.ts`) | Policy Generation (`PolicyAiGeneratorService`) | Coverage Claim Policy |
| :--- | :--- | :--- | :--- | :--- |
| `EQUIVALENT` | Direct | `EQUIVALENT` | `DIRECT` | Only reviewer-attested band (never automatic equivalence) |
| `SUBSET` | Supporting / Subset | `DIRECT_ALIGNMENT` / `DEPENDENT` | `SUPPORTING` | Reviewer estimate only |
| `SUPERSET` | Superset | `DIRECT_ALIGNMENT` | `SUPPORTING` | Reviewer estimate only |
| `PARTIAL_OVERLAP` | Partial | `PARTIAL_ALIGNMENT` | `SUPPORTING` / `RELATED` | Mandatory residual gap recorded |
| `RELATED` | Related | `RELATED` | `RELATED` | `0%` coverage contribution |
| `NO_RELATIONSHIP` | No-equivalent | `NOT_EQUIVALENT` | `UNVERIFIED` | `0%` coverage; explicitly disproven |
| *(Qualifier)* `CONDITIONAL` | Conditional | `CONDITIONAL_APPLICABILITY` | Conditional constraint | Applies only when condition predicate holds |

| Phase 1 Mapping Review State | UCME `MappingValidationStatus` | PPG Traceability | Approval Constraint |
| :--- | :--- | :--- | :--- |
| `AI_RECOMMENDED` | `PROPOSED` | `SUGGESTED` | Zero coverage credit; AI cannot advance |
| `HUMAN_REVIEW` | `UNDER_REVIEW` | Draft Review | Reviewer != AI / Author |
| `APPROVED` | `VALIDATED` | `HUMAN_VALIDATED` | `approverId !== proposerId` |
| `PUBLISHED` | `VALIDATED` *(active global/tenant)* | `HUMAN_VALIDATED` | Triggers `STALE` on framework version bump |
| `REJECTED` | `REJECTED` | `UNVERIFIED` | Preserved with rationale for auditability |

### 2.3 Orthogonal Assessment Dimensions (Sprint 5 Model — Never Blended)

- **Control Lifecycle (`OrganizationalControl`):** `DRAFT` | `UNDER_REVIEW` | `APPROVED` | `IMPLEMENTED` | `RETIRED`
- **Operating Effectiveness:** `NOT_ASSESSED` | `OPERATING` (`EFFECTIVE`) | `NEEDS_IMPROVEMENT` | `INEFFECTIVE`
- **Remediation Flag (independent):** `NONE` | `REMEDIATION_REQUIRED`
- **Assessment Conclusion (Self-Assessment Label Mandatory):** `COMPLIANT` | `PARTIALLY_COMPLIANT` | `NON_COMPLIANT` | `NOT_APPLICABLE` | `NOT_ASSESSED` | `UNDER_REVIEW` — always labelled *"Organization Self-Assessed Conclusion — Not Skanda Certification or Regulatory Determination"*.
