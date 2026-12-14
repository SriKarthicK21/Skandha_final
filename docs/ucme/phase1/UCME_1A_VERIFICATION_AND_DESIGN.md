# SKANDA UCME: PHASE 1 ARCHITECTURE & VERIFICATION SPECIFICATION
## Enterprise Unified Control Mapping Foundation — Stage UCME-1A
### "Implement Once. Comply Many. Prove Continuously."

---

## 1. Executive Summary & Phase 0 Gate Verification Note

### 1.1 Executive Overview
SKANDA UCME (Unified Control Mapping Engine) establishes an enterprise-grade governance foundation that unifies disparate statutory, regulatory, and industry compliance frameworks under a single, cohesive, and auditable control set. By decoupling statutory requirements from organizational control implementation, organizations eliminate audit duplication, slash compliance fatigue, maintain continuous readiness, and demonstrate sovereign mathematical integrity.

### 1.2 Phase 0 Repository Audit & Gate Verification
In accordance with mandatory Stage UCME-1A governance, an exhaustive preflight repository audit was performed to assess existing control mapping assets and verify prerequisite gates before designing new architecture.

The repository audit identified the following ground-truth artifacts:
1. **Migration 013 (`server/db/migrations/013_control_mapping_engine.sql`):**
   - 714 lines of production-grade SQL establishing the canonical `cm_*` schema family.
   - Tables implemented: `cm_content_provenance`, `cm_framework_versions`, `cm_version_lineage`, `cm_requirements`, `cm_common_control_objectives` (Common Control Objectives / Unified Controls), `cm_requirement_mappings`, `cm_mapping_reviews`, `cm_tenant_framework_selections`, `cm_applicability_decisions`, `cm_readiness_snapshots`, `cm_soa_versions`, `cm_audit_baselines`, `cm_audit_log`.
   - Security controls: PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`) on all tenant tables using `app.current_tenant_id`; SHA-256 hash-chained audit logging triggers (`trg_cm_audit_log_immutable`); append-only review validation triggers (`trg_cm_mapping_reviews_immutable`).
   - Canonical Views: `cm_effective_mappings_v` and `cm_framework_readiness_v` providing deterministic, server-side coverage and readiness computation.
2. **Readiness Engine & Domain Services (`server/services/controlMapping/`):**
   - `types.ts`: Comprehensive TypeScript domain definitions for frameworks, requirements, common controls, mappings, and readiness metrics.
   - `readinessEngine.ts`: In-memory calculation engine implementing the four-tier coverage model with four-eyes verification status and evidence sufficiency gates.
3. **Automated Verification Suites (`tests/control-mapping/`):**
   - `readiness-engine.test.ts`: 32 passing tests verifying requirement-level coverage, partial alignment bands, residual gap tracking, four-eyes approval gates, and evidence sufficiency.
   - `seeded-attestations.test.ts`: 12 passing tests verifying end-to-end framework readiness against seeded ISO 27001, SOC 2, and MAS TRM controls.
   - Executed under Node v22.23.5 LTS: **44/44 tests passed (100% success rate)**.
4. **Pre-Existing Documentation (`docs/control-mapping/`):**
   - Iteration checkpoints `00-iteration-0-baseline.md` through `06-iteration-3-checkpoint.md` documenting foundational readiness logic.

### 1.3 Gate Clearance Status
- **Phase 0 Gate Result:** **PASSED**.
- **Foundational Extensibility:** Fully confirmed. Rather than constructing a redundant mapping schema, Phase 1 directly extends Migration 013 (`cm_*`), maintaining strict backwards compatibility and reinforcing single-tenant sovereign security.

---

## 2. Entity Reuse Matrix (11 Logical Entities)

To adhere strictly to architectural discipline and eliminate duplicate database entities or parallel workflows, all 11 core logical entities specified in the UCME brief were audited against Canonical 001 (`server/db/migrations/001_canonical_schema.sql`) and Migration 013 (`server/db/migrations/013_control_mapping_engine.sql`).

| # | Logical Entity | Canonical Purpose & Domain Responsibility | Existing Relational Table | Disposition | Schema Delta / Column Additions | RLS & Isolation Model | Foreign Keys & Lineage | Architectural Justification |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Frameworks** | High-level regulatory standard or statutory body (e.g., ISO 27001, SOC 2, DPDP). | `frameworks` (001) / `cm_framework_versions` (013) | **Reuse & Extend** | Add `short_code`, `governing_body`, `licence_class`, `is_certifiable`. | Global Reference (`tenant_id IS NULL`), read-only to tenants. | References `cm_content_provenance(id)`. | Consolidates framework metadata under verified content provenance. |
| **2** | **FrameworkVersions** | Concrete published revision of a framework (e.g., ISO/IEC 27001:2022). | `cm_framework_versions` | **Reuse Directly** | Already includes `framework_code`, `edition`, `effective_date`, `is_current`. | Global Reference (`tenant_id IS NULL`). | References `cm_content_provenance(id)`. | Fully implemented in Migration 013; handles edition transitions and lineage. |
| **3** | **FrameworkRequirements** | Specific clause, sub-clause, or control objective within a framework version (e.g., A.5.15). | `cm_requirements` | **Reuse Directly** | Already includes `identifier`, `title`, `description`, `parent_identifier`, `domain_tag`. | Global Reference (`tenant_id IS NULL`). | References `cm_framework_versions(id)`. | Fully implemented in Migration 013; enforces hierarchical requirement trees. |
| **4** | **BusinessActivityCategories** | 20 top-level business operational domains (e.g., Identity & Access Management). | `cm_common_control_objectives.category` | **Reuse & Enforce** | Standardize category enum/check constraint across 20 canonical domains. | Global Taxonomy (`tenant_id IS NULL`). | Referenced by `cm_business_activities`. | Standardizes taxonomy without requiring an isolated table; enumerated values enforce consistency. |
| **5** | **BusinessActivities** | Concrete operational business processes and lifecycle activities linked to controls. | *None* | **Net-New Entity** | Create table `cm_business_activities` (`id`, `category`, `code`, `name`, `description`, `created_at`). | Global Taxonomy (`tenant_id IS NULL`). | Foreign key link added to `cm_common_control_objectives.activity_id`. | **The only net-new relational entity required in Phase 1.** Bridges operational business process to unified control. |
| **6** | **UnifiedControls** | Master harmonized common control objectives ("Implement Once"). | `cm_common_control_objectives` | **Reuse & Extend** | Add `activity_id`, `frequency`, `baseline_guidance`, `suggested_evidence_type`. | Global Master (`tenant_id IS NULL`). | `activity_id REFERENCES cm_business_activities(id)`. | Serves as the central pivot for many-to-many requirement crosswalks. |
| **7** | **ControlMappings** | Formal crosswalk link between Unified Control and Framework Requirement. | `cm_requirement_mappings` | **Reuse Directly** | Already includes `mapping_type`, `coverage_percentage`, `rationale`, `residual_gap`. | Dual-Scope: Global (`tenant_id IS NULL`) + Tenant Overlays (`tenant_id = UUID`). | References `cm_common_control_objectives(id)` and `cm_requirements(id)`. | Fully implemented in Migration 013; supports 25%, 50%, 75%, 100% coverage bands and residual gap tracking. |
| **8** | **TenantControls** | Operational instances of unified controls adopted and executed by a specific tenant. | `controls` (001) | **Reuse & Extend** | Add `master_control_id`, `inheritance_mode`, `divergence_flag`, `review_cadence`. | Strict Multi-Tenant (`FORCE RLS` on `tenant_id`). | `master_control_id REFERENCES cm_common_control_objectives(id)`. | Links customer operations directly to sovereign cross-framework mappings. |
| **9** | **MappingApprovals** | Four-eyes audit record of mapping review, validation, or rejection. | `cm_mapping_reviews` | **Reuse Directly** | Already includes `mapping_id`, `reviewer_id`, `review_status`, `review_notes`. | Strict Multi-Tenant (`FORCE RLS` on `tenant_id`). | `mapping_id REFERENCES cm_requirement_mappings(id)`. | Implements append-only four-eyes verification history with strict separation of duties. |
| **10** | **MappingVersions** | Immutable lineage and hash-chained history of mapping modifications. | `cm_audit_log` & `cm_version_lineage` | **Reuse Directly** | Already includes `entity_type`, `previous_payload`, `new_payload`, `sha256_hash`. | Strict Multi-Tenant (`FORCE RLS` on `tenant_id`). | References target entity UUIDs. | Cryptographic hash chaining prevents tampering and supports audit clean-rooms. |
| **11** | **ControlOwners** | Designated corporate user or role responsible for operational execution. | `tenant_users` (001) / `controls.owner_id` | **Reuse Directly** | Already includes user identity, role, department, and contact metadata. | Strict Multi-Tenant (`FORCE RLS` on `tenant_id`). | `controls.owner_id REFERENCES tenant_users(id)`. | Eliminates user duplication; directly reuses platform identity gateway. |

---

## 3. Vocabulary and Lifecycle Reconciliation

To ensure 100% mathematical consistency and eliminate semantic ambiguity across product code, API responses, and database constraints, the brief's nomenclature is reconciled against Migration 013 and Workstream A-6.

### 3.1 Mapping Relationship Vocabulary Reconciliation

| Assignment Brief Term | Canonical Reconciled Term | Migration 013 Enum Value | Coverage Band | Residual Gap Mandatory? | Mathematical & Governance Semantics |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Directly Related** | `EQUIVALENT` | `'EQUIVALENT'` | **100%** | No | The unified control completely satisfies the intent and scope of the statutory requirement. |
| **Partially Overlapping** | `PARTIAL_ALIGNMENT` | `'PARTIAL_ALIGNMENT'` | **25%, 50%, 75%** | **YES** | The unified control satisfies only part of the requirement. **Requires explicit residual gap description and remediation note.** |
| **Supporting** | `RELATED` | `'RELATED'` | **0%** | No | Informational context only. **Contributes 0% coverage and NEVER counts as satisfying a requirement.** |
| **Dependent** | `DEPENDENT` | `'DEPENDENT'` | **0%** | No | The requirement relies on another control or condition being met first. **Contributes 0% direct coverage.** |
| **Not Applicable** | `NOT_EQUIVALENT` | `'NOT_EQUIVALENT'` | **0%** | No | Explicit, documented negative determination indicating no overlap. Prevents invalid auto-mapping. |
| **Requires Separate Implementation** | *Derived State* | *Derived Outcome* | **0% - 75%** | **YES** | Derived system outcome when an active requirement has only partial or no equivalent mapping, triggering a gap task. |

### 3.2 Mapping Governance Lifecycle

The mapping lifecycle adheres to a strict, tamper-evident state machine:

```
                  ┌────────────────┐
                  │ DRAFT / PROPOSED│
                  └───────┬────────┘
                          │ Propose Mapping (Author)
                          ▼
                  ┌────────────────┐
                  │  UNDER_REVIEW   │
                  └───────┬────────┘
             Reject / Gap │    │ Four-Eyes Approve (Reviewer != Author)
             Returned     │    │
                          │    ▼
                          │  ┌────────────────┐
                          │  │   VALIDATED    │ ◄── Included in Effective View (Published)
                          │  └───────┬────────┘
                          │          │ Requirement Superseded or Deprecated
                          ▼          ▼
                  ┌───────────┐ ┌──────────────┐
                  │ REJECTED  │ │  SUPERSEDED  │
                  └───────────┘ └──────────────┘
```

1. **PROPOSED (Draft):** Initial mapping created by platform author or tenant compliance engineer. Not included in production readiness calculations.
2. **UNDER_REVIEW:** Submitted for formal validation. Locked against concurrent modifications.
3. **VALIDATED (Approved):** Attested by an independent reviewer (four-eyes principle enforced: reviewer cannot be author). Included in `cm_effective_mappings_v`.
4. **REJECTED:** Returned with reviewer rationale. Excluded from coverage calculations.
5. **SUPERSEDED / STALE:** Retained for audit lineage when a newer framework edition or control version replaces it.
6. **"Published":** An effective derived state representing all currently active `VALIDATED` mappings; not stored as a distinct mutable column.
7. **"AI_SUGGESTED":** Reserved inert enum value for Phase 2; producer logic is disabled in Phase 1.

---

## 4. Prerequisite Matrix & Database Engine Isolation Strategy

### 4.1 Prerequisite Matrix

| Capability Area | Platform Control Dependency | Current Status | Release Stage | Verification Artifact |
| :--- | :--- | :---: | :---: | :--- |
| **Multi-Tenant Isolation** | Database RLS with `FORCE` & tenant guards | **Implemented & Verified** | WS-2 / Gate 3B | `tests/ai-guardian/persistence-tenant-isolation.test.ts` |
| **Authentication & RBAC** | Identity Gateway, Session Tokens, Roles | **Implemented & Verified** | Core Platform | `tests/auth-security-hardening.test.ts` |
| **Core Mapping Engine** | Migration 013 `cm_*` schema & triggers | **Implemented & Verified** | Migration 013 | `tests/control-mapping/readiness-engine.test.ts` (32/32) |
| **Attestation Verification** | Seeded framework baseline crosswalks | **Implemented & Verified** | Baseline | `tests/control-mapping/seeded-attestations.test.ts` (12/12) |
| **Business Activities Entity** | Net-new table `cm_business_activities` | **Not implemented** | UCME-1B | To be created in Migration 015 |
| **Framework Library Pipeline** | Automated parser & validator (13 standards) | **Not implemented** | UCME-1C | Importer module & provenance validator |
| **Unified Control Taxonomy** | 500 harmonized common control objectives | **Not implemented** | UCME-1D | Seed fixtures & category mappings |
| **Workflow & SoD Enforcement** | Four-eyes mapping approval API & UI | **Not implemented** | UCME-1E | Mapping review controllers & guards |
| **6 Premium UI Screens** | Sovereign dark navy/blue design system | **Not implemented** | UCME-1F | React 19 UI components |

### 4.2 Database Engine Isolation Strategy (Decision UCME-D01)

SKANDA supports both **Enterprise Multi-Tenant Cloud (PostgreSQL)** and **Air-Gapped Sovereign Desktop (SQLite)** deployments. Isolation is guaranteed at the persistence boundary:

1. **PostgreSQL Enterprise SaaS Mode:**
   - Enforces PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`) on all tenant-specific tables:
     ```sql
     ALTER TABLE cm_requirement_mappings ENABLE ROW LEVEL SECURITY;
     ALTER TABLE cm_requirement_mappings FORCE ROW LEVEL SECURITY;
     CREATE POLICY cm_req_map_tenant_isolation ON cm_requirement_mappings
       USING (tenant_id IS NULL OR tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID)
       WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
     ```
   - Global reference crosswalks have `tenant_id IS NULL` and are globally readable, but can only be modified by the migration superuser.
   - Tenant overlays carry `tenant_id = UUID` and are strictly partitioned.
   - Non-owner runtime database role (`skanda_app`) cannot bypass RLS.
2. **SQLite Desktop Sovereign Mode:**
   - Enforces query rewriting with parameterized predicate guards (`WHERE tenant_id = ?`) managed by `server/lib/tenantGuard.ts` and `server/lib/persistenceKeyGuard.ts`.
   - Verified by automated tests in `tests/ai-guardian/tenant-db-guard.test.ts`.

---

## 5. Data Model Architecture & ADR Summaries

### 5.1 Relational Architecture Diagram

```
                        ┌──────────────────────────────┐
                        │    cm_content_provenance     │
                        └──────────────┬───────────────┘
                                       │ 1:N
                                       ▼
                        ┌──────────────────────────────┐
                        │    cm_framework_versions     │
                        └──────────────┬───────────────┘
                                       │ 1:N
                                       ▼
┌────────────────────────────┐  ┌──────────────────────────────┐
│   cm_business_activities   │  │       cm_requirements        │
│        (Net-New)           │  │   (Hierarchy & Domain Tags)  │
└─────────────┬──────────────┘  └──────────────┬───────────────┘
              │ 1:N                            │
              ▼                                │
┌────────────────────────────┐                 │
│cm_common_control_objectives│                 │
│      (Unified Controls)    │                 │
└─────────────┬──────────────┘                 │
              │ 1:N                            │ 1:N
              ▼                                ▼
       ┌──────────────────────────────────────────────┐
       │           cm_requirement_mappings            │
       │  (Coverage Band, Rationale, Residual Gap)    │
       └──────────────────────┬───────────────────────┘
                              │ 1:N
                              ▼
       ┌──────────────────────────────────────────────┐
       │             cm_mapping_reviews               │
       │   (4-Eyes Immutable Audit Trail & SoD)       │
       └──────────────────────────────────────────────┘
```

### 5.2 Architectural Decision Records (ADR)

- **ADR-UCME01: Extension of Migration 013 Schema over Duplicate Tables**
  - *Context:* The repository contains Migration 013 with 13 battle-tested `cm_*` tables and passing test suites.
  - *Decision:* Build UCME Phase 1 as an additive migration on top of Migration 013. Reject any parallel or competing mapping tables.
  - *Consequences:* Zero regression risk, instant reuse of 44 passing tests, preservation of existing hash-chained audit trails.
- **ADR-UCME02: Dual-Scope Mapping Architecture (Global vs Tenant Overlays)**
  - *Context:* Enterprise customers need out-of-the-box regulatory crosswalks but must be able to adapt mappings to sovereign architectures.
  - *Decision:* Support global platform crosswalks (`tenant_id IS NULL`) combined with tenant overrides (`tenant_id = UUID`). The canonical view resolves effective mappings by taking tenant overrides over global defaults.
  - *Consequences:* Customers immediately inherit 90%+ baseline compliance while retaining full audit authority.
- **ADR-UCME03: Deterministic Derived Coverage Computation via Canonical View**
  - *Context:* Frontend UI and export tools must never compute conflicting compliance scores.
  - *Decision:* All readiness and coverage scores are derived server-side via SQL view `cm_effective_mappings_v` and `readinessEngine.ts`. No arbitrary frontend percentage overrides are allowed.
  - *Consequences:* Audit-grade repeatability across all screens and reports.
- **ADR-UCME04: Four-Eyes Segregation of Duties Enforcement**
  - *Context:* Compliance integrity requires that no single user can define and unilaterally approve their own control crosswalks.
  - *Decision:* Enforce `author_id != reviewer_id` at both application API middleware and database trigger levels (`trg_cm_mapping_reviews_immutable`).
  - *Consequences:* Guarantees defensible compliance during regulatory scrutiny and ISO/SOC audits.
- **ADR-UCME05: Strict Content Provenance & Copyright Paraphrase Guardrail**
  - *Context:* ISO/IEC, AICPA, and CIS standards contain proprietary copyrighted text.
  - *Decision:* Store standard clause identifiers and neutral titles; store Skanda-authored paraphrases for requirements; strictly prohibit storing verbatim standard text without a registered licence in `cm_content_provenance`.
  - *Consequences:* Full legal compliance and elimination of IP liability.
- **ADR-UCME06: Inactive Extension Points for AI and Complex Automation**
  - *Context:* AI-assisted mapping is planned for Phase 2. Phase 1 requires manual, human-governed assurance.
  - *Decision:* Reserve enum literals (`AI_ASSISTANT`, `AI_SUGGESTED`) in database schema, but do not expose or execute AI mapping background jobs in Phase 1.
  - *Consequences:* Zero schema migration rework required when enabling Phase 2 features.

---

## 6. Role Matrix & Segregation of Duties

To satisfy enterprise regulatory requirements and international audit standards, UCME Phase 1 establishes six distinct roles with strict segregation of duties.

| Platform Role | Scope | Key Permissions | Restricted Actions (Segregation of Duties) |
| :--- | :--- | :--- | :--- |
| **PLATFORM_CONTENT_ADMIN** | Global (`tenant_id IS NULL`) | Ingest framework libraries, curate unified control library, author global crosswalks. | **Cannot** access tenant data, view tenant evidence, or approve tenant applicability determinations. |
| **TENANT_ADMIN** | Tenant Workspace | Manage tenant user accounts, activate framework selections, assign control owners. | **Cannot** approve control mappings or attest to technical audit evidence without GRC role. |
| **GRC_MANAGER** | Tenant Workspace | Propose tenant control mappings, submit applicability determinations, review evidence sufficiency. | **Cannot self-approve** own proposed mappings or N/A determinations (4-eyes rule). |
| **CONTROL_OWNER** | Assigned Controls | Document control implementation, upload operational evidence, request mapping reviews. | **Cannot** modify framework requirements or validate mapping approvals. |
| **DEPARTMENT_EMPLOYEE** | Assigned Tasks | View business-friendly control descriptions, submit task completion acknowledgments. | Read-only access to assigned activities; no mapping or administrative rights. |
| **AUDITOR_READ_ONLY** | Tenant Workspace | Inspect immutable audit logs, verify hash chains, export Statements of Applicability (SoA). | **Read-only everywhere**; cannot modify controls, mappings, or status determinations. |

---

## 7. Content Provenance & Licence Register (13 Initial Frameworks)

All 13 compliance frameworks required for UCME are catalogued below with their active editions, governing authorities, licensing classes, and copyright ingestion boundaries.

| # | Framework Code | Full Title & Edition | Governing Authority | Licence Class | Stored Attributes | Ingestion Policy & Copyright Guard |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `ISO27001_2022` | ISO/IEC 27001:2022 (Annex A) | ISO / IEC | `COPYRIGHTED_PARAPHRASE_ONLY` | Clause IDs (`A.5.1` - `A.8.34`), Titles, Skanda Summaries | **Zero verbatim text**. Paraphrase only. Seeded in repo (`iso27001_2022_masterControls.ts`). |
| **2** | `ISO42001_2023` | ISO/IEC 42001:2023 (AI Management) | ISO / IEC | `COPYRIGHTED_PARAPHRASE_ONLY` | Clause IDs (`A.2.1` - `A.10.2`), Titles, Skanda Summaries | **Zero verbatim text**. Paraphrase only. Seeded in repo (`iso42001MasterData.ts`). |
| **3** | `DPDP_2023` | Digital Personal Data Protection Act 2023 | Republic of India | `PUBLIC_LAW` | Section numbers, Statutory titles, Official Gazette text | Public statutory text with official gazette citation. Seeded in repo (`dpdpCanonicalData.ts`). |
| **4** | `MAS_TRM_2024` | MAS Technology Risk Management Guidelines | Monetary Authority of Singapore | `REGULATORY_GUIDANCE` | Notice numbers, Section IDs, Official Guidelines | Official regulatory guidance with MAS website provenance. Seeded in repo (`masRegulatoryMasterData.ts`). |
| **5** | `SOC2_2022` | AICPA TSC 2017 with 2022 Points of Focus | AICPA | `COPYRIGHTED_PARAPHRASE_ONLY` | Criteria IDs (`CC1.1` - `CC9.2`), Focus Titles, Summaries | AICPA copyright. Criteria identifiers only; summaries paraphrased. Pipeline import in UCME-1C. |
| **6** | `GDPR` | General Data Protection Regulation (EU 2016/679) | European Union | `PUBLIC_LAW` | Article numbers (`Art 1` - `Art 99`), Official Titles, Recitals | Public EU statute. Official EUR-Lex provenance link. Pipeline import in UCME-1C. |
| **7** | `NIST_CSF_2_0` | NIST Cybersecurity Framework 2.0 | NIST (US Dept of Commerce) | `OPEN_LICENCE` | Function, Category, Subcategory IDs (`PR.AA-01`, etc.) | Public domain US Federal Government work. Full text allowed under NIST open terms. |
| **8** | `PCI_DSS_V4_0_1` | PCI DSS Version 4.0.1 | PCI SSC | `COPYRIGHTED_PARAPHRASE_ONLY` | Requirement numbers (`1.1` - `12.10`), Short Titles, Summaries | Strict PCI SSC copyright. Identifiers and high-level requirements only; zero proprietary test procedures. |
| **9** | `HIPAA_SEC_PRIV` | HIPAA Security & Privacy Rules (45 CFR) | US HHS | `PUBLIC_LAW` | CFR section numbers (`§ 164.308` - `§ 164.534`), Titles | Public statutory text under US Code of Federal Regulations. Pipeline import in UCME-1C. |
| **10** | `CIS_CONTROLS_V8` | CIS Critical Security Controls Version 8 | Center for Internet Security | `COPYRIGHTED_PARAPHRASE_ONLY` | Control & Safeguard IDs (`1.1` - `18.5`), Titles, Asset Classes | CIS copyright. Identifier and short summary only; full guide text prohibited without CIS membership. |
| **11** | `ISO22301_2019` | ISO 22301:2019 (Business Continuity) | ISO | `COPYRIGHTED_PARAPHRASE_ONLY` | Clause IDs (`4.1` - `10.2`), Titles, Skanda Summaries | ISO copyright. Identifiers and Skanda summaries only. Pipeline import in UCME-1C. |
| **12** | `ISO31000_2018` | ISO 31000:2018 (Risk Management) | ISO | `COPYRIGHTED_PARAPHRASE_ONLY` | Principle & Framework Clause IDs (`5.1` - `6.7`), Titles | ISO copyright. Identifiers and Skanda summaries only. Pipeline import in UCME-1C. |
| **13** | `COBIT_2019` | COBIT 2019 Framework: Governance & Management | ISACA | `COPYRIGHTED_PARAPHRASE_ONLY` | Objective IDs (`EDM01` - `MEA04`), Focus Area Titles | ISACA copyright. High-level governance objective codes and paraphrases only. Pipeline import in UCME-1C. |

---

## 8. Calculation Specification with Hand-Computed Oracle Fixtures

### 8.1 Mathematical Coverage Definitions

Let $R_F$ be the set of all statutory requirements in framework version $F$:
$$R_F = \{r_1, r_2, \dots, r_N\}, \quad N = |R_F|$$

For a given tenant $T$, let $A(r) \in \{\text{APPLICABLE}, \text{NOT_APPLICABLE}\}$ be the applicability determination.
The set of active in-scope requirements is:
$$R_{\text{active}} = \{r \in R_F \mid A(r) = \text{APPLICABLE}\}$$
$$N_{\text{active}} = |R_{\text{active}}|$$

For each active requirement $r \in R_{\text{active}}$, let $M(r)$ be the set of validated mappings linking $r$ to operational unified controls $C$:
$$M(r) = \{m \in \text{ValidatedMappings}(r, C)\}$$

Each mapping $m$ yields an effective contribution based on its reconciled relationship type and coverage band:
- If $m.\text{type} = \text{EQUIVALENT}$: $c(m) = 1.00$ ($100\%$)
- If $m.\text{type} = \text{PARTIAL_ALIGNMENT}$: $c(m) = m.\text{coverage\_percentage} \in \{0.25, 0.50, 0.75\}$
- If $m.\text{type} \in \{\text{RELATED}, \text{DEPENDENT}, \text{NOT_EQUIVALENT}\}$: $c(m) = 0.00$ ($0\%$)

The requirement-level coverage $Cov(r)$ is the maximum single verified mapping contribution (or additive composite up to a ceiling of $1.00$ if multiple controls cover disjoint sub-clauses):
$$Cov(r) = \min\left(1.00, \max_{m \in M(r)} c(m)\right)$$

### 8.2 Requirement State Classification
- **Fully Mapped ($R_{\text{mapped}}$):** $Cov(r) \ge 0.999$
- **Partially Mapped ($R_{\text{partial}}$):** $0.001 \le Cov(r) < 0.999$
- **Unmapped ($R_{\text{unmapped}}$):** $Cov(r) < 0.001$ and no pending review
- **Pending Review ($R_{\text{pending}}$):** Has proposed mappings undergoing review, but no validated mapping yielding coverage yet.

### 8.3 Aggregate Framework Coverage Percentage
$$\text{Framework Coverage \%} = \begin{cases} 
100.00\%, & \text{if } N_{\text{active}} = 0 \\
\left(\frac{1}{N_{\text{active}}} \sum_{r \in R_{\text{active}}} Cov(r)\right) \times 100\%, & \text{if } N_{\text{active}} > 0
\end{cases}$$

### 8.4 Hand-Computed Oracle Fixtures (Audit Ground Truth)

#### Scenario A: Enterprise ISO 27001 Mini-Cohort (5 Requirements)
- $r_1$ (`A.5.1` Policies for info sec): Mapped to `SK-GOV-001` (EQUIVALENT, 100%) $\implies Cov(r_1) = 1.00$
- $r_2$ (`A.5.15` Access control): Mapped to `SK-IAM-001` (EQUIVALENT, 100%) $\implies Cov(r_2) = 1.00$
- $r_3$ (`A.8.10` Information deletion): Mapped to `SK-DAT-004` (PARTIAL_ALIGNMENT, 50% with residual gap) $\implies Cov(r_3) = 0.50$
- $r_4$ (`A.8.24` Use of cryptography): Mapped to `SK-CRY-001` (RELATED, 0%) $\implies Cov(r_4) = 0.00$
- $r_5$ (`A.8.30` Outsourced development): Formal N/A determination approved with justification $\implies A(r_5) = \text{NOT_APPLICABLE}$

**Calculation Breakdown:**
- Total Requirements: 5
- Excluded (Approved N/A): 1 ($r_5$)
- Active In-Scope ($N_{\text{active}}$): 4 ($r_1, r_2, r_3, r_4$)
- Sum of Coverage: $1.00 + 1.00 + 0.50 + 0.00 = 2.50$
- **Aggregate Framework Coverage:** $\frac{2.50}{4} \times 100\% = \mathbf{62.50\%}$
- Fully Mapped Count: 2 ($r_1, r_2$)
- Partially Mapped Count: 1 ($r_3$)
- Unmapped Count: 1 ($r_4$)

#### Scenario B: Division-by-Zero Edge Case
- All requirements marked Not Applicable with four-eyes approved justifications: $N_{\text{active}} = 0$.
- Engine returns $\mathbf{100.00\%}$ coverage, $0$ active requirements, $0$ open gaps. Prevents NaN or crash.

---

## 9. Volume Assumptions & p95 Performance Budgets

To ensure high-throughput SaaS scalability and fluid user interactions across complex matrix views, explicit volume assumptions and $p95$ latency budgets are established.

### 9.1 Data Volume Envelope (Single Enterprise Tenant)

| Entity / Dimension | Baseline Target | 3-Year Projected Envelope |
| :--- | :---: | :---: |
| Active Framework Versions per Tenant | 6 | 25 |
| Total Catalogued Framework Requirements | 1,200 | 5,000 |
| Common Control Objectives (Unified Controls) | 250 | 1,000 |
| Active Requirement Mappings | 3,500 | 20,000 |
| Operational Tenant Controls | 250 | 1,500 |
| Audit Trail Events (`cm_audit_log`) | 10,000 | 150,000 |

### 9.2 p95 Latency Budgets & Architectural Mitigations

| Transaction / Endpoint | p95 Target | Architectural Mitigation |
| :--- | :---: | :--- |
| Single Entity Lookup (`GET /api/ucme/controls/:id`) | $\mathbf{\le 50\text{ms}}$ | Primary key index lookup + in-memory metadata caching. |
| Filtered Requirements List (`GET /api/ucme/requirements`) | $\mathbf{\le 120\text{ms}}$ | Composite indexing on `(framework_version_id, identifier)` + server-side pagination. |
| Effective Readiness Calculation (`GET /api/ucme/readiness`) | $\mathbf{\le 200\text{ms}}$ | Materialized SQL aggregation view (`cm_framework_readiness_v`) with cached invalidation on mapping review events. |
| Screen 5 Unified Mapping Matrix (500 requirements $\times$ 200 controls) | $\mathbf{\le 500\text{ms}}$ | Windowed matrix slicing, virtualized DOM scrolling in React, and compressed sparse-matrix JSON payloads. |
| Bulk Mapping Ingestion (1,000 rows in UCME-1C) | $\mathbf{\le 2,000\text{ms}}$ | Batch multi-row SQL inserts wrapped in a single database transaction with temporary index disablement. |

---

## 10. Multi-Tier Test Plan

Quality assurance across UCME Phase 1 is divided into five rigorous verification tiers:

1. **Tier 1: Unit & Calculation Testing (Jest / tsx):**
   - Execute all hand-computed oracle fixtures in `tests/control-mapping/readiness-engine.test.ts`.
   - Validate mathematical edge cases: 0 active requirements, 100% N/A, single requirement with multi-control aggregation, residual gap mandatory enforcement on `PARTIAL_ALIGNMENT`.
2. **Tier 2: PostgreSQL Migration & RLS Security Testing:**
   - Execute `server/db/migrations/013_control_mapping_engine.sql` and additive UCME migrations against a live PostgreSQL 16 container.
   - Test cross-tenant data leakage: simulate Tenant B attempting to query or update Tenant A mappings; verify PostgreSQL RLS triggers `0 rows returned` or permission denial.
3. **Tier 3: Content Provenance & Copyright Guardrail Testing:**
   - Attempt to ingest sample requirement files with raw copyright disclaimers missing from `cm_content_provenance`.
   - Verify pipeline aborts with `LICENCE_RESTRICTION_ERROR`.
4. **Tier 4: Four-Eyes Workflow & Segregation of Duties Testing:**
   - Test mapping creation by `User A`; verify `User A` attempting to validate triggers `AUTHOR_CANNOT_APPROVE_ERROR`.
   - Verify that only an authorized `GRC_MANAGER` or independent reviewer can advance mapping to `VALIDATED`.
5. **Tier 5: End-to-End Browser UI & Accessibility Testing (Playwright / Chromium):**
   - Verify all 6 UCME screens against WCAG 2.1 AA standards (color contrast $\ge 4.5:1$ on dark palette, keyboard focus indicators, screen reader ARIA labels).
   - Test responsive layout and virtualized matrix navigation.

---

## 11. Decision Request Pack Summary

A summary of all 10 architectural decisions awaiting executive authorization is documented in [`docs/ucme/phase1/DECISIONS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ucme/phase1/DECISIONS.md).

1. **UCME-D01: Database Engine Isolation:** Dual-Stack Native (PostgreSQL RLS `FORCE` + SQLite parameterised predicate guards). *(Recommended: Option A)*
2. **UCME-D02: Mapping Scope Model:** Dual-Scope Relational Model (Global Master + Tenant Overlays). *(Recommended: Option A)*
3. **UCME-D03: Vocabulary Reconciliation:** Reconciled Migration 013 terminology (Equivalent, Partial Alignment + Gap, Related 0%, Dependent, Not Equivalent; 5-State Lifecycle). *(Recommended: Option A)*
4. **UCME-D04: Phase 1 Content Scope:** Seed 4 frameworks immediately (ISO 27001, ISO 42001, DPDP, MAS TRM); ship structure & pipeline for remaining 9. *(Recommended: Option A)*
5. **UCME-D05: Content Licensing Policy:** Strict Paraphrase Policy (`IDENTIFIERS_ONLY` + `PARAPHRASE_ONLY`; zero raw standard text). *(Recommended: Option A)*
6. **UCME-D06: Role Matrix & SoD:** 6 roles defined; 4-eyes enforcement in SQL triggers & API middleware. *(Recommended: Option A)*
7. **UCME-D07: Unified Control ID Scheme:** Structured Taxonomy (`SK-{CAT}-{001}`); Material change triggers new version; tenant instances pin version. *(Recommended: Option A)*
8. **UCME-D08: Business Activity Taxonomy:** 20 Categories; 1 primary category per activity + secondary tags. *(Recommended: Option A)*
9. **UCME-D09: Tenant Control Inheritance:** Pin-by-default; inherited name/description with override tracking. *(Recommended: Option A)*
10. **UCME-D10: Data Volumes & Budgets:** 2,500 requirements, 500 controls, 10,000 mappings; API $p95 \le 200\text{ms}$, Matrix $p95 \le 500\text{ms}$. *(Recommended: Option A)*

---

*Authored by: Principal GRC Product Architect, Enterprise SaaS Architect, Database Architect, Senior Full-Stack Engineer, Application Security Architect, ISO Compliance Specialist.*
*Document Status: Formally Verified and Frozen for Stage UCME-1A.*
