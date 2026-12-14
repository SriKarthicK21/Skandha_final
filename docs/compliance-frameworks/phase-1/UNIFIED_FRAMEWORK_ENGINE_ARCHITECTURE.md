# SKANDA ENTERPRISE GRC — UNIFIED FRAMEWORK ENGINE ARCHITECTURE (PHASE 1 DELTA)

**Document ID:** `SKD-CF-P1-002`  
**Baseline Pointer:** Extends [`docs/compliance-frameworks/phase-0.4/UNIFIED_FRAMEWORK_ENGINE_DESIGN.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/compliance-frameworks/phase-0.4/UNIFIED_FRAMEWORK_ENGINE_DESIGN.md) by architectural delta without duplicating prior content.  
**Architecture Style:** Modular Monolith (12 Bounded Contexts, Transactional Outbox, Anti-Corruption Adapters). Microservices explicitly rejected (`ADR-016`) because all contexts share transactional SQLite/relational boundaries and unified RBAC/audit guarantees.

---

## 1. Twelve Bounded Contexts & Ownership Boundaries

| # | Bounded Context | Sprint | Owned Aggregates & Tables | Core Invariants | Published Events | Dependencies / Consumed Contexts |
| :-: | :--- | :---: | :--- | :--- | :--- | :--- |
| 1 | **Framework Catalog** | **S1 (`IMPLEMENTED`)** | `FrameworkCatalogEntry` (`ufe_frameworks`) | Metadata-only unless governed import clears gate; derived `publicStatus`; alias resolution | `FrameworkCatalogSynced` | `RegulatorySourceGovernance`, `ReleaseGovernance` |
| 2 | **Framework Version Management** | S6 *(S1 foundation schema)* | `FrameworkVersion` (`ufe_framework_versions`) | Published version metadata append-only; parent lineage preserved; no overwrites | `FrameworkVersionPublished`, `FrameworkVersionSuperseded` | `FrameworkCatalog` |
| 3 | **Requirement Management** | **S1 (`IMPLEMENTED`)** | `RequirementNode` + `RequirementHistory` (`ufe_requirements`, `ufe_requirement_history`) | Generic N-level parent-child DAG; zero framework-specific code in shared layer; content enters ONLY via governed import | `FrameworkRequirementsImported`, `RequirementSuperseded` | `FrameworkVersionManagement`, `RegulatorySourceGovernance` |
| 4 | **Regulatory Source Governance** | **S1 (`IMPLEMENTED`)** | `RegulatorySourceProvenance` (`ufe_regulatory_sources`) | Licence & `permittedUses` checked prior to import/display/AI; non-placeholder SHA-256 hashes immutable once validated | `SourceProvenanceValidated`, `SourceImportRejected` | `AuthoritativeFrameworkRegistry` |
| 5 | **Framework Release Governance** | **S1 (`IMPLEMENTED`)** | `ReleaseGateApproval` (`ufe_release_gate_approvals`) | 6 segregated role slots; `RELEASE_AUTHORITY != operational actor`; AI identities blocked (`HTTP 403` + DB trigger) | `ReleaseApprovalRecorded`, `FrameworkReleased` | `FrameworkCatalog`, `RequirementManagement` |
| 6 | **Control Management** | S2 | `CanonicalControl` (global UCF), `OrganizationalControl` (tenant) | Immutable control versions; author != approver; separate lifecycle (`DRAFT..RETIRED`) vs effectiveness (`OPERATING/INEFFECTIVE`) | `OrgControlApproved`, `OrgControlRetired` | Extends UCME (`server/services/controlMapping/`) via interface |
| 7 | **Cross-Framework Mapping** | S3 | `RequirementControlMapping`, `TenantMappingOverlay` | Explicit relationship type + review state; AI capped at `AI_RECOMMENDED`; mapping never implies compliance equivalence | `MappingProposed`, `MappingValidated` | UCME (`cm_requirement_mappings`), `ControlManagement` |
| 8 | **Applicability** | S4 | `TenantFrameworkActivation`, `ApplicabilityDecision` (`ufe_tenant_framework_activations`) | Not-applicable requires justification, owner, review date, `approver != requester`; recommendations labelled `RECOMMENDED` | `TenantFrameworkActivated`, `ApplicabilityDecided` | `RequirementManagement`, `FrameworkCatalog` |
| 9 | **Compliance Assessment** | S5 | `AssessmentCampaign`, `AssessmentResponse`, `Finding`, `CAPA` | Version-bound immutable snapshot; separate implementation/effectiveness/conclusion (`Self-Assessed`); `submitter != approver` | `AssessmentSubmitted`, `AssessmentApproved` | `Applicability`, `EvidenceAssociation` |
| 10 | **Evidence Association** | S5 | `EvidenceLink` (`ufe_tenant_requirement_annotations` + S5 links) | Routed strictly through `SecureEvidencePipelineService` + `RegulatedDataScreener`; expired/rejected evidence cannot satisfy | `EvidenceLinked`, `EvidenceQuarantined` | `SecureEvidencePipelineService`, `RegulatedDataScreener` |
| 11 | **Implementation Tracking** | S5/S7 | `ImplementationTask`, `RemediationPlan` | Tenant-scoped composite FK; no false automated pass assertions | `RemediationClosed` | Wraps `implementationRoutes.ts` |
| 12 | **Compliance Reporting (CQRS)** | S7 | `ReadinessReadModel`, `CleanRoomExport` | Read-only CQRS projections fed by outbox; explicit reviewer-estimate coverage bands; zero hardcoded metrics | — | Subscribes to `ufe_domain_outbox` (`9`–`11`) |

**Strict Data Ownership Rule:** Contexts NEVER execute `INSERT`/`UPDATE`/`DELETE` on another bounded context's tables; cross-context coordination flows exclusively via explicit service interfaces (within the UoW where atomic) or idempotent consumers reading `ufe_domain_outbox`.

---

## 2. Existing Module Reuse & Anti-Corruption Map (`No Parallel Engines`)

| Existing / Uncommitted Module | Reuse Pattern | Phase 1 Integration Stance |
| :--- | :--- | :--- |
| [`AuthoritativeFrameworkRegistry.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/services/regulatory/AuthoritativeFrameworkRegistry.ts) | **Extended in place** | Preserved Phase 0.1–0.4 APIs; extended with publisher/dates/aliases & 12 metadata entries |
| [`FrameworkFactoryEngine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/services/regulatory/FrameworkFactoryEngine.ts) | **Extended cleanly** | Continues serving legacy static/runtime views while `UnifiedFrameworkFoundationService` owns relational `ufe_*` persistence |
| `server/services/controlMapping/*` *(uncommitted WT `HEAD=false`)* | **Interface Dependency (`ACL`)** | Zero copy of uncommitted files; Sprint 2/3 adapter contracts consume `RelationshipType`, `MappingValidationStatus`, `CoverageBand` (`PROPOSED` interface) pending owner merge |
| ISO `27001` / `27701` / `42001` modules (`iso42001Routes.ts`, `apiV1Routes.ts`) | **Anti-Corruption Adapter (`ACL`)** | ISO workflows remain fully operational without tenant data migration during Sprints 1–8 (`COEXISTENCE_AND_MIGRATION_STRATEGY.md`) |
| `SecureEvidencePipelineService.ts` + `RegulatedDataScreener.ts` | **Mandatory Pipeline Gateway** | All Sprint 5 evidence associations pass exclusively through pipeline + `RegulatedDataScreener` (`CF-DEC-08` gated) |
| `TruthfulProviderReadiness.ts` | **Shared Provider Abstraction** | Copilot/AI gap adapters consume provider state without live calls (`CF-DEC-13` gated) |
