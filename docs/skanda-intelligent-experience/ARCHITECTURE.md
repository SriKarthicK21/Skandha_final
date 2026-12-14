# SKANDA GUIDED GRC EXPERIENCE (AGX) — Programme Architecture Index

| Field | Value |
|---|---|
| Document ID | `AGX-0-ARCH-001` |
| Title | Programme Architecture Overview, Subsystem Topography & Directory Map |
| Phase | `[AGX-0]` Design Gate |
| Status | Approved Architecture Index |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 2 |

---

## 1. Programme Overview & Architectural Topology

The Skanda Guided GRC Experience (AGX) is the top-level orchestration and governance umbrella uniting three specialized subsystems:
1. **UCME-1E (Guided Onboarding & Roadmap Orchestration):** Located in `docs/ucme/phase1/`. Masters company discovery, the governed question bank, standard clause DAGs, and task lifecycles.
2. **Skanda Navigator (Guided Tasks & Contextual Experience):** Located in `docs/skanda-navigator/`. Masters experience modes, welcome tours, the "Skanda Guide" contextual popover engine, the Next Best Action queue, and the "Skanda Copilot" conversational AI interface.
3. **AGX (Terminology, Claims, Governance & Governed Generation):** Located in `docs/skanda-intelligent-experience/`. Masters the dual terminology dictionary, marketing claims enforcement in CI, policy template governance, deterministic document generation, and end-to-end journey acceptance.

```
                              +------------------------------------------------+
                              |      SKANDA GUIDED GRC EXPERIENCE (AGX)        |
                              |  (Terminology, Claims, Templates, Generation)  |
                              +------------------------------------------------+
                                        /                            \
                                       /                              \
                                      v                                v
+------------------------------------------------+   +------------------------------------------------+
|             UCME-1E WORKSTREAM                 |   |              NAVIGATOR WORKSTREAM              |
|  * Organisation Profiling                      |   |  * Experience Modes (Beginner / Professional)  |
|  * Governed Question Bank                      |   |  * Welcome Tours & Product Walkthroughs        |
|  * Clause Dependency DAGs                      |   |  * "Skanda Guide" Contextual Tooltips          |
|  * Dynamic Implementation Roadmaps             |   |  * Guided Task Workspace ("Focus Mode")        |
|  * Canonical Task Lifecycle                    |   |  * Next Best Action Recommendation Engine      |
|  (Specification: docs/ucme/phase1/)            |   |  * "Skanda Copilot" Conversational UI          |
+------------------------------------------------+   |  (Specification: docs/skanda-navigator/)       |
                                                     +------------------------------------------------+
                                       \                              /
                                        \                            /
                                         v                          v
                              +------------------------------------------------+
                              |          SKANDA CORE PLATFORM & AI GATEWAY     |
                              |  * Policy Governance Engine & Schema           |
                              |  * Shared AI Gateway (Mode P Mock Transport)   |
                              |  * Immutable Audit Ledger                      |
                              +------------------------------------------------+
```

---

## 2. Programme Document Directory Map

All AGX programme documentation is centralized within `docs/skanda-intelligent-experience/`:

| Document | Identifier | Purpose & Scope |
|---|---|---|
| [`PHASE_STATUS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/PHASE_STATUS.md) | `AGX-0-STAT-001` | Phase delivery status register across all phases (AGX-0 through AGX-5). |
| [`IMPLEMENTATION_LOG.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/IMPLEMENTATION_LOG.md) | `AGX-0-LOG-001` | Append-only execution record with UTC timestamps for all engineering sessions. |
| [`DECISIONS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/DECISIONS.md) | `AGX-0-DEC-001` | Decisions register (Decisions 1 to 18) with safe provisional defaults applied. |
| [`PROGRAMME_RECONCILIATION.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/PROGRAMME_RECONCILIATION.md) | `AGX-0-REC-001` | Single ownership matrix, resolution of 14 brief inconsistencies, interface contracts. |
| [`DECISION_REQUEST_PACK.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/DECISION_REQUEST_PACK.md) | `AGX-0-DRP-001` | Formal Decision Request Pack submitted for executive approval. |
| [`CLAIMS_POLICY.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/CLAIMS_POLICY.md) | `AGX-1-CLM-001` | Forbidden/permitted claims, CI claims scanner specification, 62-occurrence copy remediation inventory. |
| [`TERMINOLOGY_SPECIFICATION.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/TERMINOLOGY_SPECIFICATION.md) | `AGX-1-TERM-001` | Dual Terminology Layer schema, 10 core seed pairs, meaning equivalence review, 17 locales. |
| [`DOCUMENT_GENERATION_DESIGN.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/DOCUMENT_GENERATION_DESIGN.md) | `AGX-2-DOCGEN-001` | Deterministic generation engine, gap handling, SoD policy lifecycle, AI Gateway Mode P routing. |
| [`TEMPLATE_GOVERNANCE.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/TEMPLATE_GOVERNANCE.md) | `AGX-2-TMPL-001` | Four-eyes template lifecycle, IP licensing classifications, launch template specifications (Clause 5.2, A.8.2, A.5.24). |
| [`JOURNEY_ACCEPTANCE_MATRIX.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/JOURNEY_ACCEPTANCE_MATRIX.md) | `AGX-5-JRN-001` | 7 core customer scenarios, 5 adversarial security journeys, acceptance criteria, status labels. |
| [`ENTITY_REUSE_MATRIX.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/ENTITY_REUSE_MATRIX.md) | `AGX-0-ENT-001` | Cross-module entity reuse mapping, Single Store Invariant, net-new table boundaries. |
| [`SCHEMA_FIT_AND_MIGRATION_PROPOSAL.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/SCHEMA_FIT_AND_MIGRATION_PROPOSAL.md) | `AGX-0-SCH-001` | Proposed DDL for Migration 020 (SQLite & PostgreSQL), rollback DDL, rehearsal evidence. |
| [`SECURITY_AND_PRIVACY_ASSESSMENT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/SECURITY_AND_PRIVACY_ASSESSMENT.md) | `AGX-0-SEC-001` | STRIDE threat model, tenant isolation analysis, GDPR/DPDP personal data privacy. |
| [`API_CONTRACTS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/API_CONTRACTS.md) | `AGX-0-API-001` | REST endpoints, request/response schemas, error contracts for terminology and document generation. |
| [`UX_SPECIFICATION.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/UX_SPECIFICATION.md) | `AGX-0-UX-001` | UX design tokens, dual-terminology UI patterns, policy generator wizard, accessibility rules. |
| [`TEST_STRATEGY.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/TEST_STRATEGY.md) | `AGX-0-TST-001` | Testing strategy across unit, deterministic generation, integration, and CI claims scanning. |
| [`AGX_0_PHASE_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-intelligent-experience/AGX_0_PHASE_REPORT.md) | `AGX-0-RPT-001` | Formal AGX-0 completion report and gate submission. |

---

## 3. External Subsystem Links
* **UCME-1E Discovery & Roadmaps:** [docs/ucme/phase1/](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ucme/phase1/)
* **Skanda Navigator Guidance & Tours:** [docs/skanda-navigator/](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/skanda-navigator/)
* **Shared AI Gateway Specification:** [docs/intelligence/](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/)
