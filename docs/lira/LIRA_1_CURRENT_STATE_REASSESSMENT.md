# SKANDA LIRA: CURRENT-STATE REASSESSMENT (v2)
## Stage LIRA-1A: Ground Truth Assessment, Security Findings & Entity Reuse Matrix
**Document Reference:** `SKD-LIRA-1A-REASSESS-001`  
**Classification:** RESTRICTED — ENTERPRISE LEGAL GOVERNANCE & GRC ARCHITECTURE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Legal Technology Architect, Enterprise GRC Architect, Regulatory Intelligence Architect, Senior Backend Engineer, Application Security Architect, Data Governance Specialist  
**Status:** **Implemented and verified**

---

### 1. Executive Summary & Architectural Ground Truth

Stage **LIRA-1A** is the mandatory, read-only architectural reassessment gate for the **SKANDA LIRA** (Legal Intelligence and Regulatory Assurance) program. In accordance with Section 0 and Section 2.1 of the program specification, this assessment inspects the real implementation in the repository as of **2026-11-18**, reconciling the ground truth following the successful delivery of **UCME Phase 1** (`UCME-1A` through `UCME-1D-1`) and **Skanda Intelligence** (`SI-3A` through `SI-3B-2`).

#### Governing Mandate
$$\mathbf{LIRA\ is\ not\ a\ generic\ chatbot,\ an\ uncontrolled\ document\ repository,\ an\ automated\ legal\ decision\text{-}maker,}$$
$$\mathbf{an\ unverified\ scraping\ engine,\ a\ replacement\ for\ qualified\ legal\ professionals,\ or\ a\ system\ that\ declares\ an\ organisation\ legally\ compliant.}$$
$$\mathbf{Skanda\ provides\ information\ management\ and\ workflow\ support.\ It\ does\ not\ give\ legal\ advice.}$$

#### Ground Truth Verdict
1. **Strong Common Control Foundation Delivered:** The platform now possesses a production-grade Unified Control Mapping Engine (`server/services/controlMapping/`), a 12-state governed import engine (`server/services/controlMapping/import/`), a 6-relationship mapping engine, license-aware DTO serialization, Four-Eyes segregation of duties, and a hash-chained durable audit ledger backed by 376 automated test assertions (100% pass rate).
2. **Zero Governed Legal Layer:** Despite the strong control mapping backbone, Skanda currently has **zero governed legal layer**. There is no legal source registry, no document or provision hierarchy, no bitemporal valid-time store, no legal matter workflow, no privilege classification model, no qualified legal reviewer role, and no questionnaire-driven legal applicability evaluator.
3. **Active Legal Accuracy & Security Hazards in Legacy Surfaces:** Several legacy modules masquerading as legal/regulatory intelligence contain severe defects: hardcoded legal copilot answers, fabricated cryptographic digests, unverified regulatory commencement dates, and direct LLM provider calls with tenant context that bypass the governed AI Gateway.

---

### 2. Immediate Security & Legal-Accuracy Findings (Section 2.1 Rule)

In strict accordance with the Section 2.1 Security Finding Rule:
> *If hardcoded legal answers, fabricated extraction confidence, or unverified regulatory dates are reachable by users today, or the existing legal copilot calls a model provider directly with tenant content, report it immediately as a security and legal-accuracy finding with severity, who can trigger it, the content involved, and containment options with their blast radius. Do not change or disable anything without explicit approval.*

The following four high-priority findings have been identified in the active codebase:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        SECURITY & LEGAL-ACCURACY FINDINGS MATRIX                       │
├───────────────┬──────────┬─────────────────────────────┬───────────────────────────────┤
│ Finding ID    │ Severity │ Category                    │ Affected Active Path          │
├───────────────┼──────────┼─────────────────────────────┼───────────────────────────────┤
│ SEC-LIRA-01   │ CRITICAL │ Direct AI Provider Egress   │ server/geminiAiChatRoutes.ts  │
│ SEC-LIRA-02   │ HIGH     │ Hardcoded Legal Answers     │ AIRegulatoryCopilotService.ts │
│ SEC-LIRA-03   │ HIGH     │ Unverified Regulatory Dates │ dpdpCanonicalMasterData.ts    │
│ SEC-LIRA-04   │ MEDIUM   │ Fabricated Extraction Data  │ DocumentExtractionService.ts  │
└───────────────┴──────────┴─────────────────────────────┴───────────────────────────────┘
```

#### 2.1 Finding SEC-LIRA-01: Direct AI Provider Egress Bypassing Governed AI Gateway
- **Severity:** **CRITICAL** (Data Confidentiality, Privilege Leakage, Unmonitored Egress)
- **Who Can Trigger It:** Any authenticated user accessing the multi-turn AI chatbot widget (`src/components/ai/GeminiMultiTurnChatbot.tsx`) or Policy Generation module (`src/components/modules/AIPolicyGeneratorModule.tsx`).
- **Content Involved:** User-submitted prompts, conversation history, and rich tenant metadata (`tenantContext` including industry, compliance frameworks, active modules) are sent via `server/geminiAiChatRoutes.ts` directly to Google's `@google/genai` API using `process.env.GEMINI_API_KEY`.
- **Architectural Violation:** Completely bypasses the enterprise `AIGateway` (`server/services/ai/gateway/AIGateway.ts`), violating Decision **SI-D01** (which requires zero-egress Mode P / FakeProvider while live model connectivity is pending authorization). It lacks content classification, DLP redaction, token quota accounting, and prompt-response audit logging.
- **Containment Options & Blast Radius:**
  - *Option A (Recommended):* Reroute `server/geminiAiChatRoutes.ts` through `server/services/ai/gateway/AIGateway.ts`. If SI-D01 live authorization is pending, the gateway will return safe, deterministic simulated responses (`FakeProvider.ts`) with clear simulation labeling.  
    *Blast Radius:* Chat widget users receive simulated responses until executive authorization of SI-D01 Mode L. Prevents unmonitored egress of tenant context.
  - *Option B:* Disable `POST /api/v1/ai/multi-turn-chat` with HTTP `503 Service Unavailable` explaining that direct AI provider egress is suspended pending AI Gateway integration.  
    *Blast Radius:* Floating chat widget and policy generator become unavailable until re-routed.
  - *Action:* **No changes made.** Awaiting executive authorization.

#### 2.2 Finding SEC-LIRA-02: Hardcoded Legal Copilot Answers & Fabricated Cryptographic Digests
- **Severity:** **HIGH** (Misleading Legal Posture, Regulatory Disinformation, Fake Provenance)
- **Who Can Trigger It:** Any authenticated user navigating to the Compliance Workspace (`/app/compliance`) and using the `MASLiveRegulatoryIntelligenceWorkspace.tsx` component.
- **Content Involved:** Hardcoded string literals in `server/services/regulatory/AIRegulatoryCopilotService.ts` (lines 48–200+) providing statutory interpretations (e.g. MAS Notice 658 vs 644, FSM-N05, FSM-N06), fabricated SHA-256 digests (`c94f0898...`, `a89c72e4...`, `6f8e7d6c5b4a3928170e9f8e7d6c5b4a3928170e9f8e7d6c5b4a3928170e9f8e`), fake future effective dates (e.g. published 07 Oct 2026, effective 07 Oct 2027), and artificial `confidenceScore: 1.0`.
- **Architectural Violation:** Violates Non-Negotiable #1 ("No fabricated legal requirements, effective dates, regulatory status, citations, or extraction confidence"). Presents unverified, hardcoded strings as live regulatory reasoning.
- **Containment Options & Blast Radius:**
  - *Option A (Recommended):* Wrap responses from `AIRegulatoryCopilotService.queryRegulatoryCorpus` with an explicit banner: `[PROTOTYPE / DEMO DATA — NOT LEGALLY VERIFIED]`, and gate the workspace behind a feature toggle `ENABLE_DEMO_MAS_COPILOT=false`.  
    *Blast Radius:* Users viewing the MAS Live Intelligence tab see clear disclaimers; no disruption to core control mapping or readiness calculation engines.
  - *Option B:* Modify `AIRegulatoryCopilotService` to immediately return the standardized LIRA refusal sentence: *"I cannot establish an answer to that from the approved legal sources available to your organisation."*  
    *Blast Radius:* Demo queries in MAS workspace return refusal rather than misleading text.
  - *Action:* **No changes made.** Awaiting executive authorization.

#### 2.3 Finding SEC-LIRA-03: Unverified Regulatory Dates & Premature In-Force Assertions
- **Severity:** **HIGH** (Statutory Inaccuracy, Premature Compliance Mandate)
- **Who Can Trigger It:** Any user viewing the DPDP Act 2023 module or MAS change management screens.
- **Content Involved:** `src/data/dpdpCanonicalMasterData.ts` asserts a uniform `notifiedDate: '2025-11-13'`, `effectiveDate: '2025-11-13'`, and `commencementStatus: 'IN_FORCE'` across 9+ distinct sections (Sections 4, 5, 6, 8, etc.). In reality, while the DPDP Act 2023 was passed by Parliament, the DPDP Rules have not been gazetted with a uniform commencement date of 2025-11-13 across all provisions.
- **Architectural Violation:** Violates Non-Negotiable #1 and #3 ("Unknown stays unknown; commencement can differ by provision; no dates are inferred or defaulted").
- **Containment Options & Blast Radius:**
  - *Option A (Recommended):* Update UI badges displaying DPDP provision status to render `commencementStatus` as `PENDING_COMMENCEMENT_NOTIFICATION` with a disclaimer: *"Date of enforcement subject to official Central Government Gazette notification."*  
    *Blast Radius:* Visual label change in DPDP compliance views; prevents customer audit misconceptions.
  - *Option B:* In `src/data/dpdpCanonicalMasterData.ts`, update records to set `commencementStatus: 'PENDING_RULES_NOTIFICATION'` and `isLegallyEnforceableCurrently: false`.  
    *Blast Radius:* Requires regression testing on DPDP scoring widgets that filter by `IN_FORCE`.
  - *Action:* **No changes made.** Awaiting executive authorization.

#### 2.4 Finding SEC-LIRA-04: Fabricated Document Extraction Values & Calibrated Confidence
- **Severity:** **MEDIUM** (Quarantined Offline; Latent Ingestion Risk)
- **Who Can Trigger It:** Currently **not reachable** by users via HTTP endpoints or UI upload flows. Invoked exclusively by offline test/validation scripts (`scripts/validatePhase39TprmProductionHardening.ts` through `validatePhase43*`).
- **Content Involved:** `server/services/DocumentExtractionService.ts` (lines 260–310) returns hardcoded company names (`CloudMetrics Global Analytics Inc`), certificate IDs (`ISMS-2026-SG-9941`), and calibrated confidence percentages (`90%`, `92%`, `94%`, `96%`) for files containing keyword matches ("soc 2", "bridge letter", "iso 27001", "dpa").
- **Architectural Violation:** Violates Non-Negotiable #1 ("No fabricated extraction confidence").
- **Containment Options & Blast Radius:**
  - *Option A (Recommended):* Maintain strict quarantine. Formally document in LIRA architecture that `DocumentExtractionService.processDocument` must never be mounted on any LIRA document ingestion route. Replace in LIRA-4 with a sandboxed parsing engine and uncalibrated confidence suppression.  
    *Blast Radius:* Zero impact on live system; protects LIRA ingestion pipeline.
  - *Action:* **No changes made.** Quarantine maintained.

---

### 3. Reassessment of the Twelve Historical Findings

| # | Finding Domain | Baseline State (LIRA-0) | Current State in Code (LIRA-1A Reassessment) | Verdict | Evidence (File & Line) |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **1** | **Legal Matter & Review Workflow** | No matter model, no matter ACLs, no legal review entity. | Zero implementation of matters, legal reviews, or participant lists. `server/governanceFoundationRoutes.ts` handles SoA dual custody only. | **STILL PRESENT** | Grep `cm_legal_matters`, `LegalMatter`: 0 matches in `server/` |
| **2** | **Privilege Classification & Handling** | Single `LEGAL_PRIVILEGED` concept mixing confidentiality and privilege. | No privilege designation (`NOT_ASSESSED`, `NOT_PRIVILEGED`, `PRIVILEGED`), no matter-participant ACLs, no existence-leak protection in lists/search. | **STILL PRESENT** | Grep `privilege_designation`: 0 matches in `server/` |
| **3** | **Governed Interpretation Approval** | No interpretation entity, no approval policy engine, no credential checking. | No legal interpretation domain, no versioned approval policies, no Four-Eyes legal reviewer qualification checks. | **STILL PRESENT** | Grep `legal_interpretations`: 0 matches in `server/` |
| **4** | **Authoritative Source Registry** | No source registry, no source-terms register, no verification layer. | Migration 016 added `cm_import_sources` for UCME import batch origins (tracks name, base URL, trust level, license). However, a comprehensive legal source registry (with publishing authority, authority class, official gazette references, verification layer) does not exist. | **PARTIALLY RESOLVED** | `server/db/migrations/016_ucme_library_and_import_governance.sql:12-32` |
| **5** | **Verified Obligation Lifecycle** | Obligation lifecycle collapsed into generic requirement status. | `cm_requirements` foundation delivered with `RequirementKind` and UCME statuses (`ACTIVE`, `PENDING_VALIDATION`). However, a dedicated legal obligation lifecycle (Draft, Under Legal Review, Approved, Published, Superseded, Retired) and questionnaire-driven applicability evaluation do not exist. | **PARTIALLY RESOLVED** | `server/services/controlMapping/frameworkRequirementRepository.ts` |
| **6** | **Effective-Date & Amendment Management** | Single effective date per document; no provision-level commencement; no bitemporal model. | No valid-time vs transaction-time columns; no provision-level commencement registry; no "as in force on date D" query capability. | **STILL PRESENT** | `src/data/dpdpCanonicalMasterData.ts:47-49` |
| **7** | **Governed Obligation-to-Control Mapping** | Mapping write path ungoverned (`POST /api/v1/cross-framework/mappings` accepts caller-supplied `VERIFIED`). | UCME-1C and UCME-1D-1 delivered `cm_requirement_mappings` with 6 distinct relationship types (`EQUIVALENT`, `DIRECT_ALIGNMENT`, `PARTIAL_ALIGNMENT`, `RELATED`, `DEPENDENT`, `NOT_EQUIVALENT`), four-eyes validation (`proposed_by !== validated_by`), optimistic concurrency, and immutable audit logs. Legacy mapping route `POST /api/v1/cross-framework/mappings` still exists in `server/crossFrameworkComplianceRoutes.ts`. | **PARTIALLY RESOLVED** | `server/services/controlMapping/controlMappingRepository.ts` |
| **8** | **Hardcoded Legal Copilot Answers** | Keyword matching over in-memory MAS notices with hardcoded answer text. | Reconfirmed active in `AIRegulatoryCopilotService.ts` (lines 48–200+) and accessible via `MASLiveRegulatoryIntelligenceWorkspace.tsx` in `/app/compliance`. | **STILL PRESENT** | `server/services/regulatory/AIRegulatoryCopilotService.ts:48-200` |
| **9** | **Fabricated Extraction Values / Confidence** | `DocumentExtractionService` returns hardcoded companies, cert numbers, and confidence. | Reconfirmed active in `server/services/DocumentExtractionService.ts` (lines 260–310). Quarantined from live HTTP endpoints, but used in offline scripts. | **STILL PRESENT** | `server/services/DocumentExtractionService.ts:260-310` |
| **10** | **Unverified Regulatory Dates or Status** | DPDP dataset asserts identical `2025-11-13` and `IN_FORCE` across provisions. | Reconfirmed active in `src/data/dpdpCanonicalMasterData.ts` (9+ provisions with uniform `2025-11-13` and `IN_FORCE`). | **STILL PRESENT** | `src/data/dpdpCanonicalMasterData.ts:46-49` |
| **11** | **Database Tenant Isolation Limits** | No database-level RLS in runtime; application-level SQLite filtering only. | PostgreSQL migrations (002, 009, 013, 014, 015, 016) declare `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`, but no live PostgreSQL instance is provisioned in the workspace; application runtime role on SQLite has no database-enforced RLS. | **STILL PRESENT** | `server/db/migrations/016_ucme_library_and_import_governance.sql:150-164` |
| **12** | **Managed-Key Infrastructure** | No KMS; master key derived from hardcoded literal; no per-document keys. | `EnterpriseSecretsManager.ts` derives master key from a hardcoded string literal; no KMS/HSM integration; no per-document envelope encryption; platform decision D9 defers KMS. | **STILL PRESENT** | `server/services/EnterpriseSecretsManager.ts:58,105,143` |

---

### 4. Entity Reuse Matrix (Section 5)

In accordance with Section 4 and Section 5, LIRA must adhere to Clean Architecture: **Reuse before building**. LIRA builds upon the UCME common control backbone, the shared AI Gateway, the Evidence Hub, and the Durable Audit Ledger.

| # | Entity Name | Scope | Existing Table / Module (with Evidence) | Architectural Fit | Affected Consumers | Migration Risk & Justification |
| :---: | :--- | :---: | :--- | :--- | :--- | :--- |
| **1** | **LegalSource** | Global | Scaffolding in `cm_import_sources` (`server/db/migrations/016_ucme_library_and_import_governance.sql:12`) | **Extend** | UCME Import Engine | **Low**. Add authority class, official URL, last verified date, verification owner, and license class. |
| **2** | **LegalSourceVersion** | Global | `cm_import_batches` (`016_ucme_...sql:54`) | **Extend** | UCME Import Engine | **Low**. Add source version identifier, retrieval timestamp, canonical content hash, raw file hash. |
| **3** | **LegalDocument** | Global | None. | **Net-New Table** (`lira_legal_documents`) | None | **None**. Dedicated table required for legal instruments (Acts, Decrees, Circulars, Regulations). |
| **4** | **LegalDocumentVersion** | Global | None. | **Net-New Table** (`lira_legal_document_versions`) | None | **None**. Bitemporal version records (valid time, transaction time, language, amendment history). |
| **5** | **Jurisdiction** | Global | Minimal client data in `src/data/frameworkMasterCatalogData.ts` | **Net-New Table** (`lira_jurisdictions`) | Framework Factory | **Low**. Hierarchical structure with parent-child relationships, supranational bodies, and time-bound validity. |
| **6** | **RegulatoryAuthority** | Global | Implicit string fields in requirement libraries | **Net-New Table** (`lira_regulatory_authorities`) | Frameworks | **Low**. Authoritative publisher records (e.g. MeitY, MAS, EDPB, FTC, ISO). |
| **7** | **LegalProvision** | Global | Partial in `cm_requirements` (`server/db/migrations/013_control_mapping_engine.sql:63`) | **Net-New Table** (`lira_legal_provisions`) | UCME Requirements | **Medium**. Provisions (sections, articles, clauses) represent granular statutory units. Linked to `cm_requirements` via `requirement_id`. |
| **8** | **LegalRelationship** | Global | None. | **Net-New Table** (`lira_legal_relationships`) | None | **None**. Typed graph edges between provisions/instruments (amends, repeals, supersedes, transposes). |
| **9** | **LegalMatter** | Tenant | None. | **Net-New Table** (`lira_legal_matters`) | None | **None**. Tenant-scoped legal issues, assessments, and disputes with participant ACLs and existence-leak protection. |
| **10** | **LegalInterpretation** | Tenant | None. | **Net-New Table** (`lira_legal_interpretations`) | None | **None**. Formal legal interpretations of provisions with versioned approval and Four-Eyes legal review. |
| **11** | **RegulatoryObligation** | Global | `cm_requirements` (`013_control_mapping_engine.sql:63`) with `requirement_kind = 'LEGAL_OBLIGATION'` | **Reuse & Extend** | UCME Mapping Engine, Readiness Engine | **Low**. Reuse `cm_requirements`; store legal metadata in `lira_obligation_extensions`. Avoids parallel library. |
| **12** | **ApplicabilityQuestionnaire**| Global/Tenant | `server/onboardingRoutes.ts`, `server/services/questionnaire/` | **Reuse & Extend** | Onboarding Engine | **Low**. Leverage existing questionnaire schema; add legal applicability question categories. |
| **13** | **ApplicabilityAssessment** | Tenant | `cm_applicability_decisions` (`013_control_mapping_engine.sql:391`) | **Extend** | UCME Readiness Engine | **Medium**. Add `CONDITIONALLY_APPLICABLE`, `REQUIRES_LEGAL_REVIEW`, contributing answers, and review expiration. |
| **14** | **LegalReview** | Tenant | `cm_mapping_reviews` (`013_control_mapping_engine.sql:362`) | **Net-New Table** (`lira_legal_reviews`) | None | **None**. Dedicated review records storing reviewer qualifications, conflict declarations, and findings. |
| **15** | **LegalApproval** | Tenant | Column fields (`approved_by`, `approved_at`) across tables | **Net-New Table** (`lira_legal_approvals`) | PolicyRegistry | **Low**. First-class immutable approval records bound to policy versions, actor identity, and qualifications. |
| **16** | **ApprovalPolicy** | Global/Tenant | `server/services/controlMapping/policies/PolicyRegistry.ts` | **Extend** | PolicyRegistry | **Low**. Declarative, versioned multi-step approval policy engine with Four-Eyes segregation and role requirements. |
| **17** | **Qualification** | Tenant | None. Roles in `server/rbac/permissions.ts` | **Net-New Table** (`lira_user_qualifications`) | RBAC Middleware | **Low**. Verified professional attributes (bar admissions, jurisdictional licenses, certified privacy credentials). |
| **18** | **LegalChangeEvent** | Global | In-memory `RegulatoryChangeDetectionService.ts` | **Net-New Table** (`lira_legal_change_events`) | Change Detection | **Low**. Persisted, verified regulatory changes driving per-tenant impact analysis. |
| **19** | **ObligationControlMapping**| Tenant/Global | `cm_requirement_mappings` (`server/services/controlMapping/controlMappingRepository.ts`) | **100% Reuse** | UCME Mapping Engine | **Zero**. Obligation is a requirement; mapping to controls reuses UCME 6-relationship vocabulary and workflow. |
| **20** | **LegalEvidence** | Tenant | `server/services/SecureEvidenceService.ts` + `data/evidence_vault/` | **Reuse & Extend** | Evidence Hub | **Low**. Reuse Evidence Hub vault, SHA-256 digests, and audit chaining; add legal matter and privilege ACL links. |

---

### 5. Prerequisite Gate for Real Legal Data (Section 2.2)

In strict accordance with Section 2.2:
> *Legal and privileged material is Restricted by default. Build and test with synthetic data only. Real legal matters, privileged content and real tenant data stay disabled until database-level tenant isolation is verified on PostgreSQL (RLS with FORCE, a non-owner runtime role), trusted actor identity propagation exists, canonical tenant UUIDs exist, tamper-evident audit exists, and managed encryption keys exist.*

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        PREREQUISITE GATE FOR REAL LEGAL DATA                           │
├────────┬─────────────────────────────────────┬───────────────────┬─────────────────────┤
│ ID     │ Platform Control Prerequisite       │ Current Status    │ Earliest Clearance  │
├────────┼─────────────────────────────────────┼───────────────────┼─────────────────────┤
│ PG-1   │ PostgreSQL RLS with FORCE & Non-Owner│ BLOCKED (No live  │ LIRA-1K / Staging   │
│        │ Runtime Role (no superuser/bypass)  │ PostgreSQL DB)    │ Cluster Provisioning│
├────────┼─────────────────────────────────────┼───────────────────┼─────────────────────┤
│ PG-2   │ Trusted Actor Identity Propagation  │ PARTIALLY MET     │ LIRA-1B             │
│        │ (Verified JWT claims, actor typing) │ (JWT token ready; │ (Add Actor Type)    │
│        │                                     │ actor type pending)│                     │
├────────┼─────────────────────────────────────┼───────────────────┼─────────────────────┤
│ PG-3   │ Canonical Tenant UUIDs across all   │ MET               │ LIRA-1B             │
│        │ LIRA tables and tokens              │ (UUID RFC 4122)   │                     │
├────────┼─────────────────────────────────────┼───────────────────┼─────────────────────┤
│ PG-4   │ Managed Encryption Keys (KMS/HSM)   │ BLOCKED           │ LIRA-1D             │
│        │ for privileged document envelope    │ (Platform D9/O-3  │ (Metadata only until│
│        │ encryption                          │ unresolved)       │ KMS resolved)       │
├────────┼─────────────────────────────────────┼───────────────────┼─────────────────────┤
│ PG-5   │ Tamper-Evident Audit Hash Chaining  │ MET               │ LIRA-1B             │
│        │ for all legal state mutations       │ (AuditLedger SHA256│                     │
│        │                                     │ verified intact)  │                     │
├────────┼─────────────────────────────────────┼───────────────────┼─────────────────────┤
│ PG-6   │ Governed Mapping Lifecycle & SoD    │ MET               │ LIRA-1G             │
│        │ (Four-Eyes mapping approval)        │ (UCME-1C verified)│                     │
└────────┴─────────────────────────────────────┴───────────────────┴─────────────────────┘
```

**Gate Policy:**
- All development and testing in Stage LIRA-1 will execute exclusively using **synthetic data** (e.g. fictional jurisdiction `"Synthland"`, fictional `"Synthetic Data Governance Act 2026"`).
- Real tenant legal matters and privileged documents remain **disabled**.
- Privileged matter storage in LIRA-1D is restricted to **metadata and reference locators only**; binary file content storage is BLOCKED until PG-4 (KMS/HSM) clears.

---

### 6. Decision Request Pack (Section 2.3)

The following 15 decisions are submitted for formal executive authorization. In accordance with Section 0 rules, safe defaults are recorded as **Provisional, awaiting approval** in `docs/lira/DECISIONS.md`.

#### Decision LIRA-D01: Global Legal Catalogue Ownership & Verification
- **Question:** Who curates and legally reviews platform-level global legal sources and obligations?
- **Options:**
  - *Option A:* Dedicated Skanda Legal Counsel.
  - *Option B:* Licensed Legal Content Partner (e.g., LexisNexis, Thomson Reuters).
  - *Option C (Recommended Safe Default):* Nobody initially. All global legal content is labeled `"NOT LEGALLY REVIEWED — ADMINISTRATIVE DRAFT"` everywhere it appears until verified by a qualified reviewer.
- **Provisional Determination:** **Option C**. Global content carries a mandatory disclaimer.

#### Decision LIRA-D02: Legal Roles and Qualification Model
- **Question:** Which legal roles and verified qualification attributes are introduced, who verifies them, and how are tenant attestations labeled?
- **Options:**
  - *Option A (Recommended Safe Default):* Add 5 functional roles (`LEGAL_COUNSEL`, `COMPLIANCE_OFFICER`, `PRIVACY_OFFICER`, `INFOSEC_OWNER`, `AUTHORIZED_MANAGEMENT_APPROVER`). Qualifications (`bar_admission`, `jurisdictional_license`, `privacy_certification`) are verified via Four-Eyes administrative review. Tenant-supplied credentials are explicitly labeled `"ATTESTED BY TENANT — NOT VERIFIED BY SKANDA"`.
  - *Option B:* Self-asserted user profile fields with no independent verification.
- **Provisional Determination:** **Option A**. Strict distinction between verified roles and tenant attestations.

#### Decision LIRA-D03: Privilege Model and Break-Glass Architecture
- **Question:** How is legal privilege managed, does an administrative break-glass bypass exist, and can privileged document content be stored before managed keys exist?
- **Options:**
  - *Option A (Recommended Safe Default):* Strictly Zero Break-Glass. Tenant admins and platform staff have zero content access to privileged matters. Content storage is BLOCKED pending KMS; LIRA-1 stores metadata and reference locators only.
  - *Option B:* Administrative break-glass with single-party logging.
- **Provisional Determination:** **Option A**. Zero break-glass; metadata only until managed keys exist.

#### Decision LIRA-D04: Mapping of Matter Confidentiality & Privilege to Shared Classification
- **Question:** How do matter confidentiality and privilege map to Skanda's 4-level data classification (`PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`)?
- **Options:**
  - *Option A (Recommended Safe Default):* Two orthogonal axes. Confidentiality (`INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`) and Privilege (`NOT_ASSESSED`, `NOT_PRIVILEGED`, `PRIVILEGED`). Effective classification is $\max(\text{confidentiality}, \text{privilege})$. Any matter marked `PRIVILEGED` or `NOT_ASSESSED` automatically maps to **`RESTRICTED`**, enforcing complete exclusion from AI retrieval, tenant-wide search, aggregate metrics, and logging.
  - *Option B:* Single combined enum `LEGAL_PRIVILEGED`.
- **Provisional Determination:** **Option A**. Two orthogonal axes; privileged content maps to `RESTRICTED`.

#### Decision LIRA-D05: Jurisdiction Scope and Supranational Hierarchy
- **Question:** What is the initial jurisdiction scope, reference data source, and how are supranational bodies modeled?
- **Options:**
  - *Option A (Recommended Safe Default):* Seed standard ISO 3166-1 alpha-2/3 country codes for initial 10 candidates (IN, SG, GB, EU, US, PH, NG, DE, JP, CA). Model supranational bodies (EU) with time-bound membership edges (`valid_from`, `valid_to`). Transposition links required; no automatic national applicability.
  - *Option B:* Flat country list assuming all national laws apply universally.
- **Provisional Determination:** **Option A**. Hierarchical, time-bound membership model.

#### Decision LIRA-D06: Source Trust Taxonomy and Verification Authority
- **Question:** What is the trust taxonomy for legal sources and who may verify sources?
- **Options:**
  - *Option A (Recommended Safe Default):* 5-tier taxonomy: `AUTHORITATIVE`, `OFFICIAL_SECONDARY`, `LICENSED_SECONDARY`, `INTERNAL_REFERENCE`, `UNVERIFIED`. Trust levels are NEVER inferred from URLs. Only a user with a verified `LEGAL_COUNSEL` qualification for the jurisdiction can promote a source to `AUTHORITATIVE`. Only `AUTHORITATIVE` sources can ground legal obligations.
  - *Option B:* Automatic URL pattern matching (e.g. `.gov`, `.gov.sg` -> Authoritative).
- **Provisional Determination:** **Option A**. Governed verification by qualified professionals.

#### Decision LIRA-D07: Obligation Scope Split and Vocabulary Reuse
- **Question:** How is obligation scope split between global catalogue and tenant applicability, and what mapping vocabulary is used?
- **Options:**
  - *Option A (Recommended Safe Default):* Obligations are global reference content (`tenant_id = NULL`); applicability is strictly tenant-scoped (`cm_applicability_decisions`). 100% reuse of the UCME 6-relationship vocabulary (`EQUIVALENT`, `DIRECT_ALIGNMENT`, `PARTIAL_ALIGNMENT`, `RELATED`, `DEPENDENT`, `NOT_EQUIVALENT`). Zero competing vocabulary. Mappings state relationships, never legal sufficiency.
  - *Option B:* Separate LIRA mapping table with competing vocabulary (`FULL`, `PARTIAL`, `SUPPORTING`, `NONE`).
- **Provisional Determination:** **Option A**. Global/tenant split; 100% UCME vocabulary reuse.

#### Decision LIRA-D08: Default Approval Policies & Four-Eyes Segregation
- **Question:** What are the default approval policies for source verification, interpretations, obligations, and applicability?
- **Options:**
  - *Option A (Recommended Safe Default):* Enforce Four-Eyes independence across all legal workflows. The approver must differ from the author (`approverId !== authorId`), cannot exist in the author set, must possess a verified qualification for the relevant jurisdiction, and must submit a conflict-of-interest declaration. In-flight items pin their policy version.
  - *Option B:* Single-approver workflows with self-approval fallback.
- **Provisional Determination:** **Option A**. Strict Four-Eyes with verified qualification gating.

#### Decision LIRA-D09: Retention and Legal Hold Defaults
- **Question:** How are retention schedules and legal holds managed for legal matters and documents?
- **Options:**
  - *Option A (Recommended Safe Default):* Configurable retention policies per jurisdiction and matter category. An active `LEGAL_HOLD` completely suspends all scheduled deletion and purging. Deletion removes document text while immutable audit trails preserve metadata, timestamps, and SHA-256 hashes.
  - *Option B:* Hardcoded 7-year retention period across all records.
- **Provisional Determination:** **Option A**. Configurable retention with immutable legal hold.

#### Decision LIRA-D10: Authoritative-Language and Translation Policy
- **Question:** How are multi-language legal texts and translations handled?
- **Options:**
  - *Option A (Recommended Safe Default):* Every legal document version explicitly records its language and whether it is the `OFFICIAL_AUTHORITATIVE_LANGUAGE`. Machine translations are watermarked as `UNOFFICIAL MACHINE TRANSLATION` and can never ground an authoritative obligation.
  - *Option B:* Treat all translations as authoritative text.
- **Provisional Determination:** **Option A**. Authoritative language pinning with translation labeling.

#### Decision LIRA-D11: Real Legal Content Seeding Policy
- **Question:** Is any real legal content seeded into LIRA-1?
- **Options:**
  - *Option A (Recommended Safe Default):* **Zero real legal content is seeded in LIRA-1.** LIRA-1 builds and tests the governance architecture using synthetic fixtures. Real legal content enters in subsequent phases exclusively through the governed import engine with an identified, qualified reviewer.
  - *Option B:* Seed draft Indian DPDP Act provisions directly into migrations.
- **Provisional Determination:** **Option A**. Zero real legal content; synthetic fixtures only.

#### Decision LIRA-D12: Containment and Migration Plan for Existing Legal Copilot
- **Question:** What is the containment and migration plan for `AIRegulatoryCopilotService.ts` and hardcoded answers?
- **Options:**
  - *Option A (Recommended Safe Default):* Gate `AIRegulatoryCopilotService` behind a clear demo disclaimer banner in the UI and disable direct model egress in `geminiAiChatRoutes.ts`. In Stage LIRA-1I, retire the keyword engine and migrate legal query resolution to the governed AI Gateway using the LIRA Legal Retrieval contract.
  - *Option B:* Keep current copilot un-gated until LIRA-3.
- **Provisional Determination:** **Option A**. Gating with demo disclaimers and gateway migration plan.

#### Decision LIRA-D13: Standardized Refusal Sentence & Disclaimer Wording
- **Question:** What is the exact refusal sentence and user-facing legal disclaimer?
- **Options:**
  - *Option A (Recommended Safe Default):*
    - *Refusal Sentence:* `"I cannot establish an answer to that from the approved legal sources available to your organisation."`
    - *Disclaimer Wording:* `"Skanda Legal Intelligence and Regulatory Assurance (LIRA) provides regulatory information management and workflow assistance only. Skanda is not a law firm, does not provide legal advice, and does not determine legal compliance. All interpretations, applicability determinations, and control mappings require independent review and approval by qualified legal professionals."` (Marked *Pending Legal Approval*).
  - *Option B:* Unstandardized refusal responses generated by LLM.
- **Provisional Determination:** **Option A**. Exact literal refusal and counsel-bound disclaimer.

#### Decision LIRA-D14: Notification and Escalation Mechanism
- **Question:** How are legal review notifications and escalation timers delivered?
- **Options:**
  - *Option A (Recommended Safe Default):* Reuse Skanda's existing `OutboxBrokerService` to record durable notification intent records. Delivery providers (email, webhook, Slack) plug into the outbox when platform decision O-6 is resolved.
  - *Option B:* Build a separate notification subsystem specifically for LIRA.
- **Provisional Determination:** **Option A**. Reuse outbox broker; zero duplicate infrastructure.

#### Decision LIRA-D15: Obligation Storage Architecture
- **Question:** Are LIRA obligations stored as a requirement kind in the shared UCME requirement library or in a separate table?
- **Options:**
  - *Option A (Recommended Safe Default):* Store normalized obligations in `cm_requirements` with `requirement_kind = 'LEGAL_OBLIGATION'`. Legal-specific metadata (provisions, statutory penalties, legal review dates) is stored in a clean extension table `lira_obligation_extensions` keyed to `cm_requirements.id`.
  - *Option B:* Create a completely separate, duplicate `lira_obligations` table and duplicate mapping engines.
- **Provisional Determination:** **Option A**. Unified requirement library with LIRA extension table. Eliminates architectural fragmentation.

---

### 7. Sub-Stage Delivery Boundary Confirmation

In strict compliance with Section 0 and the Invocation block:
- **Current Sub-Stage:** `[LIRA-1A]` (Current-state reassessment, documentation only).
- **Execution Boundary:** No product code, database migrations, or schema changes have been made.
- **Next Sub-Stage:** `[LIRA-1B]` (Governance primitives, source registry, jurisdiction registry).
- **Status:** Execution halted. Awaiting executive review and authorization of the Decision Request Pack.
