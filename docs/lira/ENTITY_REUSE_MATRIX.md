# LIRA — Entity Reuse Matrix

| Field | Value |
|---|---|
| Purpose | Decide, for every entity LIRA needs, whether to **Reuse**, **Extend**, **Create** or **Defer**, with the existing asset, the target table, the tenant scope and the blocking prerequisite |
| Decision status | Proposed. The two structural choices (regulation-as-framework, obligation-as-requirement) need your confirmation — `DECISION_REQUEST_PACK.md` D-3 |
| Version / date | 1.0 · 2026-11-17 |
| Naming | New LIRA-specific tables use the `lira_` prefix and live in the same database/schema as the shared library (`cm_*`). No entity is created that duplicates an existing one. |

## 1. Summary

| Decision | Count | Entities |
|---|---|---|
| **Reuse as-is** | 4 | Framework versions (E-05), governed mapping (E-11), review-assignment projection (E-16), evidence links (E-24) |
| **Reuse + extend** | 2 | Regulations (E-04), legal obligations (E-08) |
| **Extend existing entity** | 3 | Applicability decisions (E-09), risk register (E-13), entitlements/usage (E-29) |
| **Create** | 19 | Authorities, sources, terms, commencement, changes, rule sets, assessments, matters, reviews, credentials, opinions, documents, versions, findings, impact assessments, notification intents, conversations, retrieval logs, AI interactions |
| **Merge into an existing record** | 1 | Legal approvals (E-22) — decision columns on the review record, not a second approval table |
| **Defer / blocked** | 3 | Digital signature (E-30), external legal-content provider (E-31), external counsel identity (E-32) |

## 2. Matrix

### 2.1 Regulatory library (global, read-only to tenants)

| # | Entity | Decision | Target | Tenant scope | Existing asset / rationale | Prerequisite |
|---|---|---|---|---|---|---|
| E-01 | `RegulatoryAuthorities` | **Create** | `lira_regulatory_authorities` | Global | No generic authority entity exists. `RegulatoryAuthority` in `src/types/masRegulatoryIntelligenceTypes.ts` is a MAS-only string union. | — |
| E-02 | `RegulatorySources` | **Create** | `lira_regulatory_sources` | Global | No source registry exists; `RegulatorySourceAdapter` interface defines the retrieval shape but no stored source record. | Source-terms policy (D-8) |
| E-03 | `SourceTermsRegister` | **Create** | `lira_source_terms` | Global | Not found. Plan: `SOURCE_TERMS_REGISTER_PLAN.md`. | D-8 |
| E-04 | `Regulations` | **Reuse + Extend** | `cm_frameworks` (+ `lira_regulation_profile`) | Global | A regulation is a framework of kind `REGULATION`; `cm_framework_versions` already models versions with an ACTIVE freeze trigger. Legal fields (authority, binding-effect class, publication/notification dates, language, authoritative flag) go in a 1:1 profile table. | Migration 013 applied |
| E-05 | `RegulationVersions` | **Reuse** | `cm_framework_versions` | Global | Already has `edition`, status, freeze-on-ACTIVE trigger, lineage. | Migration 013 applied |
| E-06 | `ProvisionCommencement` | **Create** | `lira_provision_commencement` | Global | Nothing models notification reference/date, commencement date, transitional period, status per provision. `DpdpRequirement.effectiveDate` is a single field per requirement in a static file. | — |
| E-07 | `RegulatoryChanges` | **Create** (reuse algorithm) | `lira_regulatory_changes` | Global (change) + tenant (impact) | `RegulatoryChangeDetectionService.compareVersions` provides a usable diff shape; its seeded data and hashes are not reusable (LIRA-CS-08). | — |
| E-08 | `LegalObligations` | **Reuse + Extend** | `cm_requirements` kind `LEGAL_OBLIGATION` (+ `lira_obligation_profile`) | Global | `RequirementKind` already includes `LEGAL_OBLIGATION`. Extension carries citation, binding effect, structured applicability conditions, evidence requirements, obligation origin, legal review state. | Migration 013 applied |
| E-09 | `ObligationApplicability` | **Extend** | `cm_applicability_decisions` (+ version/reasoning child) | Tenant | Existing table has justification, proposer, approver, review date and `UNIQUE(tenant, requirement)`. Missing: tri-state, `CONDITIONALLY_APPLICABLE`, `REQUIRES_LEGAL_REVIEW`, versioning on re-evaluation, missing-input list, legal reference version. | PG-3, PG-1 |
| E-10 | `ApplicabilityRuleSets` | **Create** | `lira_applicability_rule_sets` + `lira_applicability_rules` | Global (rules) / tenant (results) | No declarative rule set exists. `MASApplicabilityEngine` is imperative, MAS-only, has a hardcoded reference date and no tri-state. | Legal review of rules (D-1) |
| E-11 | `ObligationControlMappings` | **Reuse** | `cm_requirement_mappings` + `cm_mapping_reviews` | Tenant (+ global library) | Exactly the governed engine's entity. **No new write path.** | **PG-6 / A-6** |

### 2.2 Tenant legal assets

| # | Entity | Decision | Target | Tenant scope | Existing asset / rationale | Prerequisite |
|---|---|---|---|---|---|---|
| E-12 | `LegalAssessments` | **Create** | `lira_legal_assessments` | Tenant | No assessment-run entity exists. Must record reasoning, facts used, rule-set version, regulation version, date, reviewer, approval state, next review. | PG-1 |
| E-13 | `LegalRisks` | **Extend** | `risks` (+ `lira_legal_risk_profile`) | Tenant | The canonical `risks` table exists (0 rows locally) and the ERM matrix/appetite concept is reusable. Legal categories and obligation references are additive attributes; **no second risk register**. | Persistence of `risks`; PG-1 |
| E-14 | `LegalMatters` | **Create** | `lira_legal_matters` + `lira_matter_members` | Tenant | Not found. The matter is the unit of confidentiality; membership gates access; break-glass is audited. | PG-1, PG-2 |
| E-15 | `LegalReviews` | **Create** | `lira_legal_reviews` | Tenant | Not found. One workflow record with explicit transition table; replaces per-module approval fields for legal records only (existing modules keep theirs). | PG-2 |
| E-16 | `LegalReviewAssignments` | **Reuse (derive)** | View over `lira_legal_reviews` + membership | Tenant | A separate assignment table would duplicate state; assignments are columns/rows on the review record. | — |
| E-17 | `ReviewerCredentials` | **Create** | `lira_reviewer_credentials` | Tenant (person-scoped) | No credential model exists; roles are authorisation only. | D-6 |
| E-18 | `LegalOpinions` | **Create** | `lira_legal_opinions` | Tenant, matter-scoped | Not found. Versioned, immutable after publication. | PG-4 |
| E-19 | `LegalDocuments` | **Create** (reuse custody primitives) | `lira_legal_documents` | Tenant, matter-scoped | No legal document entity. Reuse `SecureEvidenceService` hashing/signing primitives behind an interface; **do not** reuse extraction results. | PG-4 |
| E-20 | `LegalDocumentVersions` | **Create** | `lira_legal_document_versions` | Tenant | Immutable versions with content fingerprint and per-document key reference. | PG-4 |
| E-21 | `LegalDocumentFindings` | **Create** | `lira_legal_document_findings` | Tenant | Findings carry page, clause, character offsets, extracted text, concern, legal reference + version, severity, review status. | LIRA-4 |
| E-22 | `LegalApprovals` | **Reuse (merge)** | `lira_legal_reviews` decision columns + `approvals` (platform) | Tenant | A separate `LegalApprovals` table would fork the approval model. The platform lacks a generic `approvals` table; LIRA records its decision inside the review record and publishes to the platform audit ledger. Recommend creating the platform `approvals` table once, used by LIRA and later by other modules (platform workstream, not LIRA-owned). | Platform decision |
| E-23 | `RegulatoryImpactAssessments` | **Create** (reuse traversal) | `lira_regulatory_impact_assessments` | Tenant | `RegulatoryImpactAssessmentService` has the right 9-stage traversal shape but stores in memory, fabricates process/test/finding/CAPA identifiers when absent, and applies a fixed 30-day SLA. Reuse the traversal *concept*; store real records only. | LIRA-5 |
| E-24 | `LegalEvidenceMappings` | **Reuse** | `evidence_links` (+ obligation reference) | Tenant | Evidence linkage already exists in the canonical schema; add an obligation-typed link rather than a new evidence system. | PG-1 |
| E-25 | `RegulatoryNotifications` | **Create (intent only)** | `lira_notification_intents` + platform outbox | Tenant | No notification service exists. LIRA stores minimal, non-privileged intents; delivery depends on the platform provider decision (O-6). | **Blocked by external dependency** |
| E-26 | `CopilotConversations` | **Create** | `lira_copilot_conversations` (+ messages, encrypted) | Tenant, private by default | Not found. Classification, retention and access policy required. | PG-4, PG-1 |
| E-27 | `CopilotRetrievalLogs` | **Create** | `lira_copilot_retrieval_logs` | Tenant | Not found. Records retrieved source IDs/versions, scores, filters applied, validation outcomes. | LIRA-3 |
| E-28 | `AIInteractions` (platform) | **Create** | `ai_interactions` | Tenant | Recommended platform entity (doc 09 of SKANDA 2.0 already proposes it). LIRA needs it and must not invent a private variant. | Platform workstream; LIRA-3 consumes |
| E-29 | `EntitlementUsage` | **Extend** | `entitlements` + `usage_events` | Tenant | `BillingEntitlementsService` holds features in JSON/Map and is never enforced. Quota counters must be atomic and server-side; this is new persistence around an existing concept. | Platform decision |
| E-30 | Digital signature | **Defer** | — | — | No qualified signing service. Approvals are attributable approval records, not signatures. | **D-7** |
| E-31 | External legal-content provider | **Defer** | — | — | No provider engaged; licensing terms unknown. | **D-8** |
| E-32 | External counsel identity | **Defer** | — | — | Requires identity federation or guest accounts with time-boxed matter scope; existing clean-room service is auditor-specific. | **D-1**, PG-2 |

## 3. Structural rules that apply to every row

1. **Global vs tenant is a hard boundary.** Global rows (`tenant_id IS NULL`) are written only by a platform content role and read by everyone; tenant rows are written only by tenant-scoped service code. No query mixes them without an explicit union that labels the source class.
2. **No duplicate mapping, risk, evidence, audit, workflow or AI store.** Where an entity exists, LIRA extends it.
3. **Every tenant row** carries `tenant_id NOT NULL`, `created_at`, `created_by`, `updated_at`, `updated_by`, `row_version` (optimistic concurrency) and, where the record is a decision, the version identifiers it depends on.
4. **Decisions are append-only.** Applicability determinations, reviews, approvals, opinions and published versions are never updated in place; a change creates a new version and supersedes the prior one.
5. **Fingerprints, not signatures.** Content fingerprints (SHA-256) record identity of content; they must never be described as signatures or proof of authenticity.
6. **Soft delete only where legally justified**, with retention class and legal-hold check; otherwise no delete path for published legal records.
7. **RLS on every LIRA table** when PG-1 clears; until then LIRA runs in `SYNTHETIC_ONLY` mode.

## 4. What this matrix rules out (and why)

| Rejected option | Reason |
|---|---|
| `LegalObligations` + `ObligationControlMappings` tables | Duplicates the requirement library and the governed mapping engine; requires an ADR and your approval (D-3) |
| A separate legal risk register | Forks ERM; the brief forbids a disconnected register |
| A separate legal evidence vault | Duplicates custody, hashing and retention; reuse the vault with classification |
| A LIRA-only AI interaction log | Duplicates platform provenance; use the platform `ai_interactions` |
| Storing legal document text in `evidence` rows | Evidence rows describe proof, not matter documents; custody primitives are reused, semantics are not |
| Modelling guidance as `LEGAL_OBLIGATION` | Violates the truth model: guidance produces *regulatory expectations* |
| A single `status` column on obligations | Conflates content verification, applicability, implementation, evidence and review cadence (see architecture §5) |
