# SKANDA 2.0 – Phased Implementation Roadmap & Execution Gates
**Document Reference:** `docs/skanda-2.0/13-implementation-roadmap.md`  
**Execution Gate:** Gate 2 – Deliverable 13  
**Timestamp:** 2026-11-13T10:56:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Define the comprehensive, phased implementation roadmap for SKANDA 2.0. Structure the transition into prioritized, reviewable engineering phases (P0 Foundation, P1 Intelligence & Experiences, P2 Continuous Assurance & SaaS Lifecycle). For each phase, specify technical scope, dependencies, affected existing modules, database schema changes, API contracts, frontend components, security validations, acceptance criteria, regression test requirements, and release considerations.
- **Sources Inspected:**
  - `docs/skanda-2.0/01-architecture-assessment.md` through `12-security-impact.md`
  - `src/App.tsx:630-1230`, `server.ts:80-260`
  - Git repository commit history and test execution suites
- **Key Findings:**
  1. High-risk dependencies dictate that tenant security remediation and navigation consolidation must precede all UI feature additions.
  2. Modifying application code in monolithic leaps creates regression cascades; phases must be delivered in strictly isolated, reviewable PRs with automated test gates.
  3. Every phase must maintain 100% passing tests (zero broken tests) across the existing 448 test baseline.
- **Open Questions:**
  1. *Branching & Release Strategy:* How should changes be merged? (*Decision: Master branch protected; each phase developed on dedicated feature branch `feat/skanda-2.0-phase-X` and merged only after passing full automated test suites and explicit gate approval*).

---

## 1. Roadmap Hierarchy & Prioritization Overview

```mermaid
gantt
    title SKANDA 2.0 Implementation Phase Sequence
    dateFormat  YYYY-MM-DD
    section P0 Foundation
    Phase 1: Tenant Security & Navigation Registry       :p1, 2026-11-14, 4d
    Phase 2: 18-Step Onboarding & Discovery State       :p2, after p1, 5d
    Phase 3: Dynamic Roadmap & Milestone DAG Engine     :p3, after p2, 4d
    Phase 4: Guided Implementation & Policy Studio      :p4, after p3, 5d
    section P1 Intelligence
    Phase 5: AI Implementation Copilot & RAG Gateway    :p5, after p4, 5d
    Phase 6: Role-Based Experience Layers (Modes A/B/C) :p6, after p5, 4d
    Phase 7: Evidence Vault, Triangulation & Hashes     :p7, after p6, 4d
    Phase 8: Closed-Loop CAPA & Auditor Clean Room      :p8, after p7, 4d
    section P2 Continuous
    Phase 9: CCM Telemetry & Automated Drift Desk       :p9, after p8, 5d
    Phase 10: Executive Decks & Customer Trust Center   :p10, after p9, 4d
    Phase 11: SaaS Lifecycle, Metering & Entitlements   :p11, after p10, 4d
    Phase 12: End-to-End Verification & Production Cut  :p12, after p11, 3d
```

---

## 2. Phase-by-Phase Technical Specifications

---

### Phase 1 (P0): Tenant Security Remediation & Navigation Registry
- **Priority:** P0 (Highest)
- **Scope:**
  - Implement `TenantRepositoryProxy` wrapping all SQLite queries to enforce fail-closed tenant scoping.
  - Implement global frontend `apiClient` injecting Bearer JWT tokens from `localStorage` on all `fetch()` calls.
  - Deploy Canonical Route Registry (`src/routing/routeRegistry.ts`) and consolidate `src/App.tsx` navigation onto the 10 canonical destinations.
  - Establish legacy URL redirect lookup table preserving existing deep links and parameters.
- **Dependencies:** Gate 2 approval.
- **Existing Modules Affected:** `server/db/sqliteManager.ts`, `server.ts`, `src/App.tsx`, `src/components/Sidebar.tsx`, `src/services/*.ts`.
- **Database Impact:** Additive migration `013_guided_experience_foundation.sql` (adds `tenants.experience_mode`, creates `tenant_onboarding_state`).
- **API Impact:** Centralizes tenant verification middleware; zero endpoint breaking changes.
- **Frontend Impact:** Primary sidebar transitions to 10 canonical items; route resolution uses registry.
- **Security Implications:** Eliminates structural risk of un-scoped raw SQL queries; secures all frontend API requests.
- **Acceptance Criteria:**
  - AC 1.1: All 375 legacy route aliases resolve to their canonical destination without 404s.
  - AC 1.2: Repository proxy rejects any query lacking verified `tenant_id`.
  - AC 1.3: All existing 448 tests pass.
- **Regression Requirements:** Execute full `npm test` suite; verify cross-tenant HTTP isolation tests.
- **Release Considerations:** Zero downtime; backward-compatible URL rewriting.

---

### Phase 2 (P0): 18-Step Guided Onboarding & Discovery State Machine
- **Priority:** P0
- **Scope:**
  - Build the 18-step guided onboarding experience for Mode A (Startups / SMEs).
  - Implement server-side onboarding state persistence (`GET/POST /api/v1/onboarding/state`).
  - Implement contextual "I'm not sure" helper modals explaining technical terms.
  - Deploy intelligent framework recommendation engine based on business discovery inputs.
- **Dependencies:** Phase 1 complete.
- **Existing Modules Affected:** `src/components/onboarding/EnterpriseOnboardingWizard.tsx`, `server/onboardingRoutes.ts`, `server/discoveryRoutes.ts`.
- **Database Impact:** Writes to `tenant_onboarding_state`, `organisations`, `organization_scopes`.
- **API Impact:** New endpoint `GET /api/v1/onboarding/state`, updated `POST /api/v1/organizations`.
- **Frontend Impact:** Replaces disjointed registration modal with unified 18-step onboarding flow.
- **Security Implications:** Scope boundary and organization creation enforced with tenant authentication.
- **Acceptance Criteria:**
  - AC 2.1: User can exit onboarding at Step 5 and resume at Step 5 on next login without data loss.
  - AC 2.2: "I'm not sure" selections default safely to guided Mode A workflows.
  - AC 2.3: Zero fake data protocol maintained (fresh tenants initialize at 0% baseline).
- **Regression Requirements:** Automated onboarding state test suite.

---

### Phase 3 (P0): Dynamic Compliance Roadmap & Milestone DAG Engine
- **Priority:** P0
- **Scope:**
  - Build the visual Directed Acyclic Graph (DAG) milestone engine in `/compliance/roadmap`.
  - Enforce prerequisite state checks (e.g. Scope locked before SoA, Risk assessment before Control testing).
  - Implement plain-language ISO clause summaries across Clauses 4 through 10.
- **Dependencies:** Phase 2 complete.
- **Existing Modules Affected:** `src/components/modules/ISOImplementationJourneyModule.tsx`, `src/components/modules/ISO27001ClausesModule.tsx`, `server/canonicalGrcRoutes.ts`.
- **Database Impact:** Additive columns on `organization_scopes` (approval status, signature hash).
- **API Impact:** State machine validation on `/api/v1/canonical/programs/:id/roadmap`.
- **Frontend Impact:** Interactive milestone progress bar with prerequisite lock tooltips.
- **Security Implications:** Blocks non-compliant bypass of statutory ISO prerequisites.
- **Acceptance Criteria:**
  - AC 3.1: Downstream phases remain disabled until prerequisite criteria pass verification.
  - AC 3.2: Plain English tooltips accompany all standard ISO clauses.

---

### Phase 4 (P0): Guided Implementation Workspace & Policy Governance Engine
- **Priority:** P0
- **Scope:**
  - Implement canonical Guided Implementation Workspace (*What is this? Why does it matter? What do I do?*).
  - Unify disparate policy drafting modules under `src/components/governance/PolicyGovernanceEngine.tsx`.
  - Rich Monaco/Markdown editor with git-style markdown revision diffs.
  - Multi-stage approval state machine (`DRAFT` $\rightarrow$ `REVIEW` $\rightarrow$ `APPROVED` $\rightarrow$ `PUBLISHED`).
- **Dependencies:** Phase 3 complete.
- **Existing Modules Affected:** `src/components/modules/PolicyGovernanceWorkspace.tsx`, `src/components/modules/AIPolicyGeneratorModule.tsx`, `server/policyGovernanceRoutes.ts`.
- **Database Impact:** Additive columns on `governance_policies` and `policy_acknowledgments`.
- **API Impact:** Enhanced `POST /api/v1/policy-governance/documents/:id/publish`.
- **Frontend Impact:** Dedicated Policy Studio with live visual diffing and employee sign-off ledger.
- **Security Implications:** Segregation of Duties: Author cannot self-approve policy publication.
- **Acceptance Criteria:**
  - AC 4.1: Policy markdown diff displays insertions in green and deletions in red.
  - AC 4.2: Self-approval by policy author returns HTTP 403 Forbidden.

---

### Phase 5 (P1): SKANDA Implementation Copilot & Contextual Consultant
- **Priority:** P1
- **Scope:**
  - Deploy SKANDA Implementation Copilot drawer across the global application shell.
  - Connect Gemini 1.5 Pro via server-side gateway with strict prompt injection sanitization.
  - Implement tenant-isolated RAG pipeline with permission-aware chunk filtering.
  - Build actionable UI action launcher (Copilot response returns executable buttons that mount workflows).
- **Dependencies:** Phases 1–4 complete.
- **Existing Modules Affected:** `server/geminiAiChatRoutes.ts`, `src/components/Header.tsx`.
- **Database Impact:** WORM audit logging of all AI queries and responses in `audit_ledger`.
- **API Impact:** New endpoint `POST /api/v1/ai/copilot/query`.
- **Frontend Impact:** Global slide-out Copilot drawer with suggested prompt chips and action cards.
- **Security Implications:** AI never decides compliance; zero external model training.
- **Acceptance Criteria:**
  - AC 5.1: Copilot answers procedural questions with plain-language explanations and verified citations.
  - AC 5.2: Clicking an action button in Copilot mounts the exact workflow pre-filled with context.
  - AC 5.3: Cross-tenant prompt injection attempts are sanitized and logged.

---

### Phase 6 (P1): Role-Based Experience Layers (Modes A, B, and C)
- **Priority:** P1
- **Scope:**
  - Deploy dynamic UI adaptation based on `tenants.experience_mode` and user role preferences.
  - Mode A: Guided onboarding, action-oriented cockpit, plain English terms.
  - Mode B: Dense multi-metric command center, direct module access, FAIR simulator, advanced SoA.
  - Mode C: Continuous surveillance countdown, drift gauges, evidence freshness ledger.
- **Dependencies:** Phases 1–5 complete.
- **Existing Modules Affected:** `src/components/dashboard/ExecutiveCommandCentre.tsx`, `src/components/workspaces/*.tsx`.
- **Database Impact:** Read `tenants.experience_mode`.
- **Frontend Impact:** View components adapt layout, density, and terminology contextually.
- **Security Implications:** Experience mode affects visual presentation only; does not bypass RBAC permissions.
- **Acceptance Criteria:**
  - AC 6.1: Switching mode dynamically updates UI density without requiring page reload.
  - AC 6.2: Low-permission users cannot access administrative settings regardless of mode.

---

### Phase 7 (P1): Cryptographic Evidence Vault, Triangulation & Ingestion
- **Priority:** P1
- **Scope:**
  - Deploy client-side SHA-256 pre-hashing in the Smart Evidence Dropzone.
  - Implement 5-stage secure upload pipeline (magic bytes, ClamAV scan, isolated S3 paths).
  - Evidentiary triangulation: Bind single evidence artifact to multiple controls across frameworks.
  - Freshness monitoring: Automated alerts at T-30, T-15, and T-0 days prior to expiration.
- **Dependencies:** Phase 1 complete.
- **Existing Modules Affected:** `src/components/grc/SmartEvidenceHub.tsx`, `server/canonicalGrcRoutes.ts`.
- **Database Impact:** Additive columns on `evidence_records` (`validity_period_days`, `is_stale`).
- **API Impact:** New contract `POST /api/v1/canonical/evidence/upload-secure`.
- **Frontend Impact:** Interactive dropzone with live pre-hashing and 4-state lifecycle badges.
- **Security Implications:** Rejects corrupted or mismatched file hashes before persistent storage.
- **Acceptance Criteria:**
  - AC 7.1: Mismatched client/server hash returns HTTP 422 and discards file.
  - AC 7.2: Expired evidence automatically downgrades linked control operating status.

---

### Phase 8 (P1): Closed-Loop CAPA & Auditor Clean Room
- **Priority:** P1
- **Scope:**
  - Implement Closed-Loop CAPA desk with 5-Whys root cause analysis and Kanban tracking.
  - Mandate independent verification re-test before finding closure.
  - Deploy the **Auditor Clean Room**: Dedicated, time-bound read-only portal for external registrars.
  - One-click compilation of the Immutable Evidence Manifest (ZIP) with SHA-256 digital signature.
- **Dependencies:** Phases 4 and 7 complete.
- **Existing Modules Affected:** `src/components/modules/FindingsCAPAModule.tsx`, `src/components/grc/AuditorCleanRoom.tsx`, `server/canonicalGrcRoutes.ts`.
- **Database Impact:** Additive columns on `audit_findings` (`rca_5whys_json`, `independent_retest_passed`).
- **API Impact:** Enhanced `POST /api/v1/canonical/audit/binder`.
- **Frontend Impact:** Clean Room view with restricted navigation, document tree, and manifest verifier.
- **Security Implications:** Clean Room sessions strictly read-only; internal admin and billing tabs hidden.
- **Acceptance Criteria:**
  - AC 8.1: Finding cannot be closed by the assigned corrective action owner (SoD enforced).
  - AC 8.2: External auditor cannot access `/admin` or user management routes.

---

### Phase 9 (P2): Continuous Control Monitoring (CCM) & Automated Drift Desk
- **Priority:** P2
- **Scope:**
  - Implement 24/7 background sensor polling with tab-visibility-aware adaptive backoff.
  - Real-time configuration drift detection with automated Slack/Teams webhooks.
  - Drift Desk UI: Side-by-side JSON configuration diffs with **"Authorize Remediation"** button.
  - Two-man rule: Security admin credential confirmation required before executing remediation CLI commands.
- **Dependencies:** Phase 1 and Phase 7 complete.
- **Existing Modules Affected:** `src/components/monitoring/LiveMonitoringWorkspace.tsx`, `src/components/compliance/ControlDriftWorkspace.tsx`, `server/complianceMonitoringRoutes.ts`.
- **Database Impact:** Additive columns on `control_drift_events`.
- **API Impact:** `POST /api/v1/compliance/monitoring/drift/:driftId/remediate`.
- **Frontend Impact:** Live drift stream with interactive configuration diffs.
- **Security Implications:** Destructive remediation actions strictly require administrative re-authentication.
- **Acceptance Criteria:**
  - AC 9.1: Drift detected within 60 seconds of simulated cloud configuration change.
  - AC 9.2: Authorized remediation restores control to `EFFECTIVE` status.

---

### Phase 10 (P2): Advanced Reporting, Board Decks & Customer Trust Center
- **Priority:** P2
- **Scope:**
  - Build pixel-perfect CISO 1-Page Summary and Board Risk Committee slide deck generator.
  - Server-side PDF export with publication-quality pagination and corporate headers.
  - Deploy public/NDA-gated **Customer Trust Center** showing real-time compliance posture.
  - Automated security questionnaire import, parsing, and auto-answering from the Org Fact Bank.
- **Dependencies:** Phases 1–8 complete.
- **Existing Modules Affected:** `src/components/reports/CISOExecutiveOnePager.tsx`, `src/components/trust/CustomerTrustCenterWorkspace.tsx`, `server/trustCenterRoutes.ts`.
- **Database Impact:** Reads from existing metrics and fact banks.
- **API Impact:** `POST /api/v1/trust/nda-request`, `GET /api/v1/questionnaires/org-facts`.
- **Frontend Impact:** Board presentation deck mode with keyboard navigation; Trust Center portal.
- **Security Implications:** Documents in Trust Center gated by NDA with email verification.
- **Acceptance Criteria:**
  - AC 10.1: Board deck renders in full screen and exports to PDF without clipping borders.
  - AC 10.2: Questionnaire engine matches questions against verified facts with confidence scores.

---

### Phase 11 (P2): Commercial SaaS Lifecycle, Entitlements & Metering
- **Priority:** P2
- **Scope:**
  - Deploy multi-tier subscription plans (Starter, Growth, Enterprise).
  - Enforce commercial entitlements across frameworks, user seats, and AI copilot query volume.
  - Usage metering ledger tracking monthly consumption.
  - Graceful tenant suspension and data export workflows.
- **Dependencies:** Phase 1 complete.
- **Existing Modules Affected:** `src/components/modules/EnterpriseSaaSHub.tsx`, `server/billingRoutes.ts`.
- **Database Impact:** Additive table `entitlement_usage_ledger`.
- **API Impact:** `GET /api/v1/billing/entitlements`, `POST /api/v1/billing/webhook`.
- **Frontend Impact:** Subscription management desk with active usage progress bars.
- **Security Implications:** Commercial entitlements never grant additional security permissions or bypass RBAC.
- **Acceptance Criteria:**
  - AC 11.1: Exceeding monthly AI copilot budget displays friendly upgrade prompt without crashing.
  - AC 11.2: Webhook signature verification rejects forged Stripe events.

---

### Phase 12 (P2): Final Whole-System End-to-End Verification & Production Cut
- **Priority:** P2
- **Scope:**
  - Execute end-to-end automated test suites across all 6 customer operational scenarios.
  - Performance and load benchmarking (< 300ms API latency at 95th percentile).
  - Accessibility audit (WCAG 2.1 AA validation across all 10 canonical destinations).
  - Final security penetration scan and vulnerability register sign-off.
- **Dependencies:** All previous phases complete.
- **Acceptance Criteria:** 100% test pass rate; zero high/critical open vulnerabilities.
