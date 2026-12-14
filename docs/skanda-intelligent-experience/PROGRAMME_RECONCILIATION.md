# SKANDA GUIDED GRC EXPERIENCE (AGX) — Programme Reconciliation & Inconsistency Resolutions

| Field | Value |
|---|---|
| Document ID | `AGX-0-REC-001` |
| Title | Programme Charter Reconciliation, Single Ownership Map & Forensic Inconsistency Resolutions |
| Phase | `[AGX-0]` (Reconciliation and Discovery Gate) |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Status | Complete — Validated against Repository Architecture |
| Governing Document | Programme Charter (v2) |

---

## 1. Executive Summary

This document establishes the authoritative programme boundaries and architectural interfaces governing the Skanda Guided GRC Experience. As an umbrella programme spanning workstreams across UCME-1E (Guided Onboarding & Roadmap Orchestration), Skanda Navigator (Product Tours, Guided Task Workspaces, and Contextual Guidance), and Skanda Intelligence (Shared AI Gateway), AGX strictly adheres to the **Single Owner Invariant**: every platform capability has exactly one owning workstream.

This reconciliation resolves the fourteen architectural, terminological, and governance inconsistencies identified in the original charter, establishes forensic delivery baselines, and defines interface contracts that eliminate duplication of data models, services, and user interfaces.

---

## 2. Programme Architecture: Capability Ownership Matrix

In strict compliance with Section 2 of the Charter, capability ownership is distributed across workstreams. AGX directly authors and owns only those rows marked **AGX**. All other capabilities are delivered under their respective governing programmes and verified at the journey level in AGX-5:

| Capability Description | Owning Workstream | Authoritative Specification Reference | AGX Responsibility |
|---|:---:|---|---|
| **Organisation Discovery & Profiling** | **UCME-1E** | `docs/ucme/phase1/` (`UCME_1E_ONBOARDING_SPEC.md`) | Ingest self-reported profile fields into document templates; zero duplicate profiling forms. |
| **Governed Question Bank & Applicability** | **UCME-1E** | `docs/ucme/phase1/` (`UCME_1E_QUESTION_BANK.md`) | Query governed questions for document variable resolution; zero duplicate question entities. |
| **Roadmap Generation & Regeneration** | **UCME-1E** | `docs/ucme/phase1/` (`UCME_1E_ROADMAP_ENGINE.md`) | Journey-level verification in AGX-5; zero duplicate roadmap DAG algorithms. |
| **Task Lifecycle & Orchestration** | **UCME-1E** | `docs/ucme/phase1/` (`UCME_1E_TASK_ORCHESTRATOR.md`) | Policy drafting activities register as tasks in UCME-1E; zero parallel task stores. |
| **Experience Modes & Welcome Tours** | **Navigator (NAV-1/2)**| `docs/skanda-navigator/NAV_1_SPECIFICATION.md` | Terminology preference defaults from Navigator Experience Mode; zero duplicate tour engines. |
| **Contextual Guidance ("Skanda Guide")** | **Navigator (NAV-4)**| `docs/skanda-navigator/NAV_4_SPECIFICATION.md` | Terminology glossary links surface within Navigator tooltips; zero parallel help centers. |
| **Guided Task Workspace & Resume State** | **Navigator (NAV-3)**| `docs/skanda-navigator/NAV_3_SPECIFICATION.md` | Policy generator mounts inside Navigator workspace; drafts save in policy repository. |
| **Next Best Action Engine** | **Navigator (NAV-5)**| `docs/skanda-navigator/NAV_5_SPECIFICATION.md` | Incompleted policy drafts emit events to trigger Next Best Action suggestions. |
| **AI GRC Consultant Interface** | **Navigator (NAV-6)**| `docs/skanda-navigator/NAV_6_SPECIFICATION.md` | Single assistant entry point ("Skanda Copilot") via shared gateway; zero duplicate chat widgets. |
| **Customer Dashboard & Metric Reporting** | **Navigator (NAV-3)**| `docs/skanda-navigator/NAV_3_METRIC_REGISTER.md` | Metrics consume UCME-1E register; display objective counts without synthetic scores. |
| **Consultant Multi-Tenant Experience** | **Navigator (NAV-C)**| `docs/skanda-navigator/NAV_C_CONSULTANT_MODE.md` | Blocked awaiting platform multi-tenant membership model (`AGX-D04`). |
| **Dual Terminology Layer & User Preference**| **AGX-1 (This Charter)**| `docs/skanda-intelligent-experience/TERMINOLOGY_SPECIFICATION.md` | **Full AGX Ownership:** 10 governed term pairs, search indexing, preference toggle. |
| **Claims Governance & Copy Policy** | **AGX-1 (This Charter)**| `docs/skanda-intelligent-experience/CLAIMS_POLICY.md` | **Full AGX Ownership:** Automated claims scanner in CI, copy register remediation. |
| **Governed Document Templates** | **AGX-2 (This Charter)**| `docs/skanda-intelligent-experience/TEMPLATE_GOVERNANCE.md` | **Full AGX Ownership:** 3 launch templates, four-eyes review lifecycle, licensing. |
| **Deterministic Document Generation** | **AGX-2 (This Charter)**| `docs/skanda-intelligent-experience/DOCUMENT_GENERATION_DESIGN.md` | **Full AGX Ownership:** Pure function generator, draft provenance, SoD approval workflow. |
| **AI-Assisted Document Drafting (Mode P)** | **AGX-3 (This Charter)**| `docs/skanda-intelligent-experience/DOCUMENT_GENERATION_DESIGN.md` | **Full AGX Ownership:** Gateway integration, Mode P unavailable states, mock provider. |
| **Employee Policy Acknowledgement** | **AGX-4 (This Charter)**| `docs/skanda-intelligent-experience/DOCUMENT_GENERATION_DESIGN.md` | **Full AGX Ownership:** HMAC signatures, campaigns (Gated on directory source). |
| **Cross-Programme Journey Acceptance** | **AGX-5 (This Charter)**| `docs/skanda-intelligent-experience/JOURNEY_ACCEPTANCE_MATRIX.md` | **Full AGX Ownership:** 7 end-to-end customer scenarios, full regression, accessibility audit. |

---

## 3. Resolution of Brief Inconsistencies (Section 3 Items 1 to 14)

### Inconsistency 1: Overlapping Entity Discovery Hints
* **Brief Ambiguity:** The brief suggested potential entities (`Roadmap`, `RoadmapPhase`, `RoadmapTask`, `TaskProgress`, `GuidanceDefinition`, `Recommendation`, `TourDefinition`, `TourProgress`, `GuidanceContentVersion`, `NavigatorPreferences`, `OrganizationDiscovery`, `ComplianceProfile`, `FrameworkJourney`) that overlap with UCME-1E and Navigator specifications.
* **Forensic Resolution:** Authoritative entities belong to the owning programmes:
  - Roadmap & Discovery: `cm_roadmaps`, `cm_roadmap_tasks`, `cm_organization_profiles` belong to **UCME-1E**.
  - Tours & Preferences: `nav_tours`, `nav_tour_progress`, `nav_guidance_definitions`, `nav_recommendations`, `nav_preferences` belong to **Navigator**.
  - AGX introduces strictly net-new entities required for terminology and document generation: `agx_terminology_entries`, `agx_templates`, `agx_template_versions`, `agx_generated_drafts`. Zero duplicate roadmap or tour tables will be authored.

### Inconsistency 2: Product & Assistant Naming Sprawl
* **Brief Ambiguity:** Competing names used throughout: Skanda Guide, Skanda AI, Ask Skanda, AI GRC Consultant, and Navigator.
* **Forensic Resolution:** Standardized on a unified two-tier hierarchy:
  1. **"Skanda Guide"**: The passive contextual guidance and tour infrastructure (Navigator NAV-2/NAV-4).
  2. **"Skanda Copilot"**: The active interactive AI assistant entry point routed through the shared AI Gateway (SI-3B / NAV-6).
  All other names ("Skanda AI", "Ask Skanda", "AI GRC Consultant") are deprecated and prohibited from customer copy (`AGX-D02`).

### Inconsistency 3: "Autonomous" Title vs Mandatory Human Authorization
* **Brief Ambiguity:** The working title "Autonomous GRC Experience" implies automated compliance operations without human oversight.
* **Forensic Resolution:** Autonomy applies exclusively to deterministic, non-consequential automation (reminders, drafting assistance, evidence indexing, calculation, derivation). In accordance with Section 1 product principles, all consequential acts (policy approval, risk acceptance, applicability determinations, control-effectiveness judgments, audit readiness statements, certification claims) require explicit, authenticated, human authorization. AI and automation never perform consequential compliance acts (`AGX-D03`).

### Inconsistency 4: Non-Normative Sample Nine-Phase Roadmap
* **Brief Ambiguity:** The brief presented a 9-phase roadmap putting "evaluate audit readiness" in Phase 9 and omitting the Statement of Applicability.
* **Forensic Resolution:** The 9-phase sample is catalogued as an informal conceptual grouping. Authoritative roadmap generation is executed dynamically by the UCME-1E engine based on standard-specific clause DAGs and verified framework content. "Audit readiness" is never an automated phase; readiness remains "Not Assessed" until an approved external audit methodology is applied (`AGX-D13`).

### Inconsistency 5: Commingling Certifications, Attestations, and Regulations
* **Brief Ambiguity:** Mixing certifiable management systems (ISO 27001, ISO 42001) with attestation reports (SOC 2), statutory laws (GDPR, India DPDP Act), and regulatory guidelines (MAS TRM).
* **Forensic Resolution:** Frameworks are partitioned into distinct legal categories. "Certification" language is restricted strictly to ISO 27001 and ISO 42001. SOC 2 is designated an "Attestation Report". Regulations and guidelines are designated "Statutory Compliance" and "Regulatory Standards". DPDP Act is maintained under the LIRA verification envelope as `UNVERIFIED` until formal legal counsel verification is recorded (`AGX-D10`).

### Inconsistency 6: Free-Text Interpretation During Gateway Mode P
* **Brief Ambiguity:** "Allow natural-language responses" implies automated LLM extraction during onboarding, while the platform is restricted to Mode P (mock transport seam; Decision SI-D01 pending).
* **Forensic Resolution:** While Decision SI-D01 remains unapproved, free-text onboarding responses are stored verbatim as self-reported customer statements. Zero automated field inference is performed. AI suggestions are disabled with an explicit "AI assistance is currently offline" notice (`AGX-D12`).

### Inconsistency 7: Synthetic Readiness and Maturity Scores
* **Brief Ambiguity:** Suggestions to compute "Readiness %" and "Maturity Scores" from onboarding declarations.
* **Forensic Resolution:** Truth Model non-negotiables prohibit composite readiness scores or maturity inferences from unverified self-reported context. UCME-1E maintains four distinct factual layers: self-reported context, verified implementation, evidence sufficiency, and operating effectiveness. Readiness is marked "Not Assessed" (`AGX-D13`).

### Inconsistency 8: PostgreSQL Row-Level Security Assumption
* **Brief Ambiguity:** Brief suggests relying on PostgreSQL RLS, while local runtime is SQLite (`data/skanda.sqlite`).
* **Forensic Resolution:** Ground truth probe confirmed PostgreSQL port 5432 is unreachable locally (`ETIMEDOUT`). The platform claims application-level tenant isolation only (`TenantDbGuard`, `apiAuthPolicy.ts`). PostgreSQL RLS remains unverified until tested on a physical instance (`PRQ-13`).

### Inconsistency 9: Personal Data in Employee Acknowledgements
* **Brief Ambiguity:** "Track employee acknowledgement" without an external identity directory.
* **Forensic Resolution:** Employee acknowledgement requires capturing personal identities and cryptographic signatures. Because Skanda currently maintains only a single-tenant local user table and lacks external directory sync (SCIM/Entra ID), Phase AGX-4 is formally designated `BLOCKED_BY_DEPENDENCY` on directory integration and legal basis approval (`AGX-D07`).

### Inconsistency 10: "Explore Skanda" Demo Data Pollution
* **Brief Ambiguity:** Demo accounts risk leaking fake compliance data into production calculations.
* **Forensic Resolution:** Demo mode is strictly quarantined into a dedicated synthetic tenant (`tenant-demo`) displaying a persistent visual banner. Demo fixtures are excluded from all production aggregates and expire automatically after 14 days (`AGX-D08`).

### Inconsistency 11: Treatment of Imported Compliance Programmes
* **Brief Ambiguity:** "I already have a compliance programme" suggests marking imported controls as compliant.
* **Forensic Resolution:** All imported data is ingested with status `IMPORTED_UNVERIFIED`. It is never displayed as `IMPLEMENTED` or `VERIFIED` until authenticated audit evidence is uploaded and reviewed (`AGX-D09`).

### Inconsistency 12: Locale List and Sovereign Market Scope
* **Brief Ambiguity:** Mixing language tags ("Filipino") with national jurisdictions (Singapore, Nigeria).
* **Forensic Resolution:** Standardized on the 17 BCP 47 locale codes defined in `src/i18n/config.ts`. Country context and language selection are independent preferences. Supported status requires an 85% translation completeness threshold (`AGX-D11`).

### Inconsistency 13: Phase 0 Scope & Execution Gate
* **Brief Ambiguity:** Brief suggests beginning implementation during Phase 0.
* **Forensic Resolution:** AGX-0 is strictly documentation-only. Execution halts at the Gate AGX-0 boundary, awaiting explicit written executive approval before any product code or migrations occur.

### Inconsistency 14: Purchase, Provisioning & Entitlements
* **Brief Ambiguity:** Tenant purchasing and provisioning mentioned without specification.
* **Forensic Resolution:** Existing billing and provisioning endpoints (`server/billingRoutes.ts`, `userManagementRoutes.ts`) remain untouched. Server-side feature flags gate guided experience capabilities (`AGX-D15`).

---

## 4. Upstream Dependency Status & Interface Contracts

| Upstream Program / Stage | Current Status | Gate Result | AGX Interface Impact & Contract |
|---|:---:|:---:|---|
| **UCME-1D-1 (Import Engine)** | Implemented and verified | PASSED | Control library import verified; feeds requirement mappings into AGX templates. |
| **UCME-1D-2 (Catalogue Governance)**| Not implemented | Pending | Gating dependency for UCME-1E; template authoring proceeds with core launch set. |
| **UCME-1E.0 (Onboarding Gate)** | Partially implemented | GATE FAILED | Specification complete; waiting for UCME-1D-2 remediation. AGX-0 reconciles boundaries. |
| **Navigator NAV-0 (Discovery)** | Implemented and verified | PASSED | Provides clean architecture blueprint, tour schemas, and role matrices reused by AGX. |
| **Navigator NAV-1..7 (Presentation)**| Not implemented | Pending | AGX-1 terminology layer and AGX-2 document workspace will mount into NAV-1/NAV-3. |
| **Navigator NAV-C (Consultant)** | Not implemented | Pending | **BLOCKED_BY_DEPENDENCY** on platform multi-tenant membership architecture. |
| **Intelligence SI-3B-2 (Mode P)** | Implemented, not fully verified | PASSED (Mode P) | Gateway core active in Mode P; AGX-3 document assistance uses mock provider until SI-D01. |
| **Decision SI-D01** | Awaiting Approval | Pending | Live LLM calls blocked. AGX-3 will return "AI assistance unavailable" until approved. |


---

## 5. Master Execution Directive (v2) Phase Reconciliation Crosswalk

* **Governing Directive:** `AGX-MASTER-EXEC-001` (Section 1.5)
* **Date Appended:** 2026-11-19T06:33:00Z
* **Policy:** Preserves historical AGX-0 aliases while adopting the Directive's 11-phase sequence (AGX-1 through AGX-11 plus AGX-C).

| Master Directive ID | Earlier AGX-0 Alias | Phase Scope Summary | Owning Programme | Upstream Dependencies | Current Status |
|---|---|---|:---:|---|:---:|
| **AGX-0** | `AGX-0` | Programme Reconciliation, Discovery & Architecture Design | **AGX** | None | **Implemented & Verified (PASS)** |
| **AGX-1** | `AGX-1` | Terminology, Claims and Copy Governance | **AGX** | Baseline Reconciliation | **Eligible (ACTIVE)** |
| **AGX-2** | Sub-component of `AGX-3` | AI Gateway Governance & Direct Provider Route Migration | **AGX / SI** | Gateway Foundation (SI-3A/3B), LIRA-1B-1 | **Eligible (Ready)** |
| **AGX-3** | Sub-component of `AGX-3` | AI Context, Approved Guidance & Secure Retrieval | **NAV-4/6 / AGX**| AGX-2 Passed, NAV-4/6 Gates | *Blocked on AGX-2* |
| **AGX-4** | Earlier `AGX-4` | Policy Acknowledgement Security Architecture (HMAC/HKDF) | **AGX / Platform**| Secrets Provider (FIND-004) | **Eligible (Security Priority)** |
| **AGX-5** | Upstream Journey A | Guided Customer Onboarding Integration & Plain Language | **UCME-1E / NAV-1/2** | UCME-1E & NAV-1/2 Gates | *Blocked on Owners* |
| **AGX-6** | Upstream Journey B/C | Intelligent Implementation Roadmap Workflow Integration | **UCME-1E / NAV-3** | UCME-1E & Framework Content | *Blocked on Owners* |
| **AGX-7** | Upstream Guidance | Guidance and Guided Task Workspaces Integration | **NAV-3 / NAV-4** | NAV-3, NAV-4, AGX-3 | *Blocked on Owners* |
| **AGX-8** | Upstream NBA | Next Best Action Rule Reconciliation & State Lifecycle | **NAV-5** | NAV-5 Engine & Event Stream | *Blocked on Owners* |
| **AGX-9** | Earlier `AGX-2` + `AGX-3`| Governed Deterministic & AI-Assisted Document Generation | **AGX** | AGX-2, Policy Engine, Templates | *Blocked on AGX-2* |
| **AGX-10** | Upstream Journey G | Unified Experience, Objective Metrics & Dashboard | **NAV-3 / Metrics**| NAV-3, Metric Register, AGX-5..8 | *Blocked on Owners* |
| **AGX-11** | Earlier `AGX-5` | Enterprise Security, Full Regression, Rollout Readiness | **AGX** | All preceding phases closed | *Blocked on all above* |
| **AGX-C** | Architecture Design | Multi-Tenant Membership & Consultant Switching Model | **AGX (Design)**| None (Design documentation) | **Eligible (Design-Only)** |
