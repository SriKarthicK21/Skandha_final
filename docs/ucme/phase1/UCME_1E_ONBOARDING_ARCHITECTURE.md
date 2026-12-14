# SKANDA UCME: GUIDED COMPLIANCE ONBOARDING & IMPLEMENTATION ORCHESTRATION ARCHITECTURE
## Sub-Stage UCME-1E.0 Architectural Blueprint

**Document Reference:** `SKD-UCME-1E-ARCH-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC PRODUCT ARCHITECTURE  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Architecture & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Product Architect, Principal Enterprise Software Architect, Senior GRC Consultant, UX Architect  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Executive Summary & Product Mission

The mission of **UCME-1E (Guided Compliance Onboarding & Implementation Orchestration)** is to transform the foundational control catalogues and governed mapping engine (established in UCME-1A through 1D-1) into an intuitive, customer-facing implementation experience. 

Enterprise compliance onboarding frequently fails because GRC tools present raw relational databases, esoteric control matrices, or algorithmic scores that confuse operational teams. UCME-1E bridges this gap: it translates regulatory mandates into a guided, sequential journey where an organization can understand exactly where they are, what they must complete next, why it matters, and who is accountable—all in plain business language without exposing internal database or engine mechanics.

---

### 2. Core Product Principles (Testable Architectural Requirements)

1. **Context & Guidance Principle:** Every customer-facing screen and dialogue must deterministically answer five questions:
   - *Where am I in the journey?*
   - *What specific action or deliverable am I completing?*
   - *Why does this matter to my business and risk posture?*
   - *What specific evidence or threshold is required?*
   - *What happens downstream once this is completed?*
2. **Business Language Mandate:** Internal technical and database terminology (`control mapping engine`, `CCO`, `join tables`, `crosswalk`, `SQL`, `foreign keys`, `regex`) is strictly barred from all customer-facing views. All entities are presented using plain business language (`Compliance Activity`, `Operating Control`, `Assessment Question`, `Implementation Task`).
3. **The Four-Facts Separation Rule:** Self-reported status, verified implementation status, evidence sufficiency, and operating effectiveness are **four completely orthogonal facts**. They must never be conflated, combined, or reduced into a single "compliance score":
   $$\mathbf{Self\text{-}Reported\ Status} \neq \mathbf{Verified\ Implementation} \neq \mathbf{Evidence\ Sufficiency} \neq \mathbf{Operating\ Effectiveness}$$
4. **Implementation Progress $\neq$ Compliance:** Progress in completing tasks is an operational tracking metric only. The product strictly forbids claiming that completing an implementation roadmap constitutes legal compliance, statutory immunity, or accredited certification.
5. **Zero Autonomous Decisions:** The engine never decides applicability, scope, framework adoption, catalogue updates, or task completion on the customer's behalf. Every binding action requires an explicit, authenticated, attributable human decision.

---

### 3. Journey Map & Delivery Boundaries

The end-to-end customer compliance lifecycle is mapped across nine operational stages grouped into canonical phases:

```
+-----------------------------------------------------------------------------------------------------------------------+
|                                    SKANDA COMPLIANCE ORCHESTRATION JOURNEY                                            |
+-----------------------------------------------------------------------------------------------------------------------+
| [Phase 1: UNDERSTAND]                                                                                                 |
|   1. Profile & Structure: Enterprise profile, operating entities, business units, tech stack, data sensitivity.      |
| [Phase 2: SELECT & SCOPE]                                                                                             |
|   2. Framework Selection: Multi-framework discovery, assurance-type differentiation, version-pinned adoption.         |
|   3. Boundary & Scope: System boundaries, environments, data flows, exclusions with Four-Eyes review.                 |
| [Phase 3: ASSESS]                                                                                                     |
|   4. Guided Assessment: Governed question bank, multi-format responses, deterministic gap classification.             |
| [Phase 4: PLAN & ORCHESTRATE]                                                                                         |
|   5. Roadmap Generation: Activity consolidation across frameworks, residual gap tracking, suggested timelines.       |
| [Phase 5: ASSIGN & EXECUTE]                                                                                           |
|   6. Task Assignment & Workflow: Responsibility assignment, Four-Eyes review, cycle-free dependency enforcement.       |
|   7. Evidence Collection: Governed linkage, SmartEvidenceHub integration, metadata custody.                           |
| [Phase 6: MONITOR & ASSURE]                                                                                           |
|   8. Governance Dashboard: Four-fact metrics, audit readiness status, milestone tracking.                             |
| [Phase 7: AUDIT PREPARATION — DEFERRED]                                                                               |
|   9. Formal Audit Desk: Auditor workspaces, exportable audit packages, certification dossiers (OUT OF SCOPE).          |
+-----------------------------------------------------------------------------------------------------------------------+
```

#### Delivery Boundary for Stage UCME-1E:
- **Included in UCME-1E:** Stages 1 through 8 are fully designed and orchestrated.
- **Excluded & Deferred (Out of Scope):** Stage 9 (Formal Audit Desk, Auditor Workspaces, Certification Issuance, and Automated Audit Package Generation). The UI will explicitly display these as *"Audit Desk & Certification Workspace will be available in Phase 2"*—never as broken links or unhandled errors.

---

### 4. Clean Architecture & Subsystem Integration

UCME-1E is architected under strict Clean Architecture (DDD) principles:

```mermaid
flowchart TD
    subgraph UI ["Presentation Layer (WCAG 2.2 AA / Responsive)"]
        Wizard["EnterpriseOnboardingWizard\n(Step Indicator & Progress)"]
        RoadmapUI["ImplementationRoadmapView\n(Consolidated Activities)"]
        TaskDesk["TaskOrchestrationDesk\n(Four-Eyes Review)"]
        Dash["GovernanceDashboard\n(Four-Fact Metrics)"]
    end

    subgraph API ["REST API Layer (/api/v1/onboarding/* & /api/v1/ucme/orchestration/*)"]
        ProfileRouter["Profile & Structure API"]
        AdoptionRouter["Framework Adoption API"]
        ScopeRouter["Scope Definition & Approval API"]
        AssessmentRouter["Questionnaire & Response API"]
        RoadmapRouter["Roadmap Generation API"]
        TaskRouter["Task Orchestration API"]
    end

    subgraph Domain ["Domain Services Layer (Pure Business Logic)"]
        ProfileEngine["ProfileDefinitionEngine"]
        AdoptionService["FrameworkAdoptionService (UCME-1D)"]
        ScopingEngine["ScopeEvaluationEngine"]
        QuestionnaireEngine["GovernedQuestionnaireEngine"]
        GapClassifier["DeterministicGapClassifier"]
        RoadmapConsolidator["ActivityRoadmapConsolidator"]
        TaskLifecycle["TaskLifecycleService"]
    end

    subgraph CoreEngine ["UCME Foundation Engines (Phase 1 Reuse)"]
        MappingRepo["controlMappingRepository (1C)"]
        AuditLedger["DurableAuditLedger (SHA-256)"]
        ImportEngine["GovernedImportEngine (1D-1)"]
        EvidenceHub["SmartEvidenceHub"]
    end

    subgraph Storage ["Persistence Layer (Dual-Stack)"]
        SQLite["SQLite (App Isolation)"]
        Postgres["PostgreSQL RLS (Planned)"]
    end

    UI --> API
    API --> Domain
    Domain --> CoreEngine
    CoreEngine --> Storage
```

---

### 5. Architectural Anti-Patterns & Prohibitions

1. **No Duplicate Mapping Engines:** UCME-1E consumes the existing `controlMappingRepository` and `cm_requirement_mappings`. It creates zero parallel mapping tables.
2. **No Client-Asserted Tenant Context:** All tenant identifiers are resolved cryptographically from the signed session token by `TenantGuard`.
3. **No AI Generation of Statutory Questions:** All diagnostic questions are selected from a human-reviewed, version-pinned question bank. AI is strictly barred from inventing questions.
4. **No Compliance Percentage Displays:** No screen, API endpoint, or export will present a single "compliance score" or "percent certified".
