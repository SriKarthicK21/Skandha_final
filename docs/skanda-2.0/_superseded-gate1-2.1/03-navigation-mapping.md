# SKANDA 2.0 – Navigation Architecture & Legacy Route Registry
**Document Reference:** `docs/skanda-2.0/03-navigation-mapping.md`  
**Execution Gate:** Gate 2 – Deliverable 03  
**Timestamp:** 2026-11-13T10:15:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Define the consolidated navigation taxonomy for SKANDA 2.0, rationalizing 375 sprawling route aliases in `src/App.tsx` into 10 intuitive canonical destinations. Specify primary and secondary navigation structures, component mappings, backend API dependencies, permission requirements, and an enterprise-grade route registry architecture that preserves backward compatibility for deep links without redirecting unrelated features to generic landing pages.
- **Sources Inspected:**
  - `src/App.tsx:630-1230` (375 route case statements, 38 workspace return blocks)
  - `src/components/Sidebar.tsx:1-350` (Active navigation menu and sub-item hierarchy)
  - `src/utils/navigationMapping.ts:1-220` (Route resolution and category mapping)
  - `src/components/workspaces/*.tsx` (11 workspace controller files)
  - `docs/skanda-2.0/01-architecture-assessment.md` (Gate 1 Baseline)
  - `docs/skanda-2.0/02-feature-inventory.md` (Gate 1 Feature Inventory)
- **Key Findings:**
  1. The existing application suffers from severe "menu fatigue": users face over 50 top-level and second-level menu items, with identical modules duplicated under different standard labels (e.g. ISO 27001 Workbench, MAS TRM Workbench, DPDP Checklist).
  2. 375 route aliases exist to support ad-hoc navigation without a structured URL hierarchy, resulting in inconsistent state handling and missing breadcrumbs.
  3. Advanced configuration (such as FAIR Monte Carlo simulations, PQC ledgers, and raw JSON-LD ontology explorers) is mixed directly alongside basic daily tasks, overwhelming Mode A (SMB) users.
- **Open Questions:**
  1. *URL Slug Strategy:* Should canonical URLs use path-based routing (`/risks-controls/register`) or hash-based routing (`#/risks-controls/register`)? (*Decision: Modern HTML5 pushState path routing with an internal hash-fallback compatibility layer for legacy static deployments*).
  2. *Deep-Link Query Parameters:* When preserving legacy URLs like `/soa?framework=iso27001&control=A.5.1`, how should context be passed? (*Decision: The Canonical Route Registry normalizes legacy query params into modern structured route state while preserving browser addressability*).

---

## 1. High-Level Navigation Architecture

SKANDA 2.0 transitions the platform from a fragmented, standard-by-standard toolset into a unified **10-Destination Compliance Operating System**.

```mermaid
flowchart TD
    subgraph Global Shell [SKANDA Global Application Shell]
        H[Global Header: Tenant Switcher | Search Cmd+K | Mode Badge | Notifications | Profile]
        SB[Primary Sidebar: 10 Canonical Destinations]
    end

    SB --> D1[1. Home: Personal Cockpit & Action Queue]
    SB --> D2[2. My Compliance: Frameworks, Roadmap, Journey & Milestones]
    SB --> D3[3. Organisation: Context, Scope, Units, Assets, TPRM, Policies]
    SB --> D4[4. Risks & Controls: Unified Risk Register, Controls, Testing, SoA]
    SB --> D5[5. Evidence: Vault, Smart Ingestion, Triangulation & Hashes]
    SB --> D6[6. Audits: Internal/External Audits, CAPA, Clean Room, Reviews]
    SB --> D7[7. AI Governance: AI Systems Inventory, AIA, ISO 42001 Controls]
    SB --> D8[8. Monitoring: Continuous Control Monitoring, ZTNA, Drift, Alerts]
    SB --> D9[9. Reports: Executive Decks, Questionnaires, Trust Center]
    SB --> D10[10. Administration: Users, RBAC, SCIM, WORM Ledger, Billing]
```

---

## 2. Detailed Specification of the 10 Canonical Destinations

### Destination 1: Home (`/home`)
- **Business Purpose:** Provide a role-personalized operational cockpit that immediately answers five daily questions: *Where do we stand? What is done? What needs attention? Who must act? What should we do next?*
- **Target Personas:** All Personas (Mode A: Guided Founder, Mode B: CISO/GRC Manager, Mode C: Compliance Lead, Department Head, Auditor, Employee).
- **Primary Screens:**
  1. Personal Cockpit (`/home/cockpit`) – Role-tailored metrics, compliance health, upcoming deadlines.
  2. Priority Action Queue (`/home/action-queue`) – Unified inbox for pending approvals, evidence uploads, task assignments, and review requests.
- **Secondary Navigation (Sub-Tabs):**
  - `Overview` | `My Tasks & Approvals` | `Milestones` | `Activity Feed`
- **Existing Components Mapped:**
  - `src/components/dashboard/ExecutiveCommandCentre.tsx`
  - `src/components/dashboard/CommandCenterKeyMetrics.tsx`
  - `src/components/workspaces/MyWorkWorkspace.tsx`
  - `src/components/dashboard/ComplianceHealthHero.tsx`
- **Existing API Routes:**
  - `GET /api/v1/dashboard/executive-metrics`
  - `GET /api/v1/canonical/my-work`
  - `GET /api/v1/canonical/workflows/tasks`
  - `GET /api/v1/dashboard/summary`
- **Database Dependencies:** `workflow_tasks`, `tenant_controls`, `enterprise_risks`, `audit_findings`, `evidence_requests`.
- **Permission Requirements:** `dashboard:read`, `tasks:read`, `tasks:write`.
- **Proposed UX Improvements:**
  - Dynamic mode adaptation: Mode A sees simplified cards ("3 steps left to complete Scope") with plain language; Mode B sees multi-metric assurance feeds with quick-action drawers.
  - Prominent **Next Best Action** card powered by the SKANDA Implementation Copilot with a 1-click execution button.

---

### Destination 2: My Compliance (`/compliance`)
- **Business Purpose:** Serve as the unified roadmap engine guiding the organization from initial framework activation through gap assessment, remediation, and certification milestones.
- **Target Personas:** Mode A (Founder/Operations), Mode B (GRC Manager/CISO), Mode C (Surveillance Lead).
- **Primary Screens:**
  1. Active Frameworks Portfolio (`/compliance/frameworks`) – Selected frameworks, cross-framework overlap, activation wizard.
  2. Guided Implementation Roadmap (`/compliance/roadmap`) – Visual DAG-enforced milestone journey (e.g. 24 stages for ISO 27001, 14 domains for MAS TRM).
  3. Gap Assessment Workbench (`/compliance/gaps`) – Clause-by-clause evaluation and readiness scoring.
- **Secondary Navigation (Sub-Tabs):**
  - `Active Frameworks` | `Guided Roadmap` | `Gap Assessment` | `Normative Clauses` | `Milestones`
- **Existing Components Mapped:**
  - `src/components/compliance/FrameworkFactoryWorkspace.tsx`
  - `src/components/modules/ISOImplementationJourneyModule.tsx`
  - `src/components/modules/ISO27001ClausesModule.tsx`
  - `src/components/modules/GapAssessmentModule.tsx`
  - `src/components/onboarding/SmartFrameworkCrosswalkSelector.tsx`
- **Existing API Routes:**
  - `GET /api/v1/frameworks`
  - `GET /api/v1/canonical/programs`
  - `GET /api/v1/canonical/controls/definitions`
  - `POST /api/v1/cross-framework/qualify`
- **Database Dependencies:** `compliance_frameworks`, `tenant_frameworks`, `framework_requirements`, `workflow_tasks`.
- **Permission Requirements:** `compliance:read`, `compliance:write`, `frameworks:manage`.
- **Proposed UX Improvements:**
  - Plain English summaries above every formal ISO clause (e.g., Clause 4.1 "Understanding the Organization" explained as "Defining What Your Company Does & Context").
  - Automated stage-gate locking: Downstream implementation stages unlock only when prerequisite milestone criteria are verified.

---

### Destination 3: Organisation (`/organisation`)
- **Business Purpose:** Centralize all contextual intelligence that establishes organizational boundaries: legal profiles, scope statements, business units, assets, vendors, and governance policies.
- **Target Personas:** Mode A (Founder), Mode B (CISO/DPO), IT Admin, Procurement Lead.
- **Primary Screens:**
  1. Profile & Boundary Scope (`/organisation/scope`) – ISMS/AIMS scope definition, legal entities, external context.
  2. Departments & Processes (`/organisation/structure`) – Organizational chart, business process mapping, role RACI assignments.
  3. Asset Inventory & CMDB (`/organisation/assets`) – Hardware, cloud infrastructure, SaaS applications, critical data assets.
  4. Vendor Risk & TPRM (`/organisation/vendors`) – Tiered third-party directory, vendor assessments, 4th-party concentration risk.
  5. Policy Governance & Studio (`/organisation/policies`) – Policy register, version control, AI drafting copilot, employee acknowledgments.
- **Secondary Navigation (Sub-Tabs):**
  - `Context & Scope` | `Units & Processes` | `Assets & CMDB` | `Vendors (TPRM)` | `Policies & Documents` | `Stakeholders (Clause 4.2)`
- **Existing Components Mapped:**
  - `src/components/governance/Clause42StakeholderObligations.tsx`
  - `src/components/modules/BusinessDiscovery.tsx`
  - `src/components/modules/AssetsModule.tsx`
  - `src/components/modules/VendorsModule.tsx`
  - `src/components/modules/PolicyGovernanceWorkspace.tsx`
  - `src/components/modules/AIPolicyGeneratorModule.tsx`
  - `src/components/mas/MASCriticalSystemsRegister.tsx`
- **Existing API Routes:**
  - `GET /api/v1/organizations`
  - `GET /api/v1/discovery/departments`
  - `GET /api/v1/api/v1/assets`
  - `GET /api/v1/tprm/vendors`
  - `GET /api/v1/policy-governance/documents`
  - `POST /api/v1/ai/generate-policy`
- **Database Dependencies:** `organisations`, `organization_scopes`, `departments`, `processes`, `assets`, `vendors`, `governance_policies`, `stakeholder_obligations`.
- **Permission Requirements:** `org:read`, `org:write`, `assets:manage`, `vendors:manage`, `policies:manage`.
- **Proposed UX Improvements:**
  - Unified asset and vendor ingestion: Single CSV/API upload populates CMDB, TPRM, and feeds directly into Risk and Control mapping without duplicate data entry.
  - Policy Studio integration: Integrated rich markdown editor with historical diff viewer, approval workflow sign-off, and one-click AI section drafting.

---

### Destination 4: Risks & Controls (`/risks-controls`)
- **Business Purpose:** Form the analytical core of compliance management: identifying risks, defining treatment plans, managing the control library, executing tests, and producing the Statement of Applicability (SoA).
- **Target Personas:** Mode B (CISO/Risk Officer), Mode A (Founder with Copilot), Auditor.
- **Primary Screens:**
  1. Risk Register & Heatmap (`/risks-controls/risks`) – Unified qualitative 5x5 matrix and quantitative FAIR risk register.
  2. Master Control Library (`/risks-controls/controls`) – Harmonized controls mapped across ISO 27001, SOC 2, MAS TRM, NIST CSF, and DPDP.
  3. Control Testing & Effectiveness (`/risks-controls/testing`) – Operating effectiveness test plans, scheduled walkthroughs, sample evidence.
  4. Statement of Applicability (`/risks-controls/soa`) – Definitive SoA declarations with automated risk-treatment justifications and version history.
  5. Exceptions & Waivers (`/risks-controls/exceptions`) – Risk acceptance desk, time-bound policy deviations, expiration alerts.
- **Secondary Navigation (Sub-Tabs):**
  - `Risk Register` | `Control Library` | `Control Testing` | `Statement of Applicability (SoA)` | `Harmonization Crosswalk` | `Exceptions & Waivers`
- **Existing Components Mapped:**
  - `src/components/risk/EnterpriseRiskCommandCenter.tsx`
  - `src/components/risk/EnterpriseRiskRegisterView.tsx`
  - `src/components/grc/ConfigurableRiskMatrix.tsx`
  - `src/components/modules/ControlLibraryModule.tsx`
  - `src/components/grc/ControlTestingWorkspace.tsx`
  - `src/components/modules/StatementOfApplicabilityModule.tsx`
  - `src/components/grc/ExceptionManagementWorkspace.tsx`
  - `src/components/grc/MappingExplorer.tsx`
- **Existing API Routes:**
  - `GET /api/v1/risk/register`, `POST /api/v1/risk/create`
  - `GET /api/v1/canonical/controls/definitions`
  - `GET /api/v1/canonical/controls/tests`, `POST /api/v1/canonical/controls/tests`
  - `GET /api/v1/canonical/controls/implementations/:code`
  - `GET /api/v1/canonical/exceptions`
  - `GET /api/v1/cross-framework/mappings`
- **Database Dependencies:** `enterprise_risks`, `risk_treatment_plans`, `master_controls`, `tenant_controls`, `control_implementations`, `control_test_plans`, `soa_declarations`, `security_exceptions`.
- **Permission Requirements:** `risks:read`, `risks:write`, `controls:read`, `controls:write`, `soa:manage`.
- **Proposed UX Improvements:**
  - Merge the 4 existing disparate heatmap components into a single responsive SVG/Canvas matrix with drill-down filters.
  - Contextual SoA link: Clicking a control in SoA immediately reveals linked risks, implemented policies, and verified test records in a slide-out 360-degree drawer.

---

### Destination 5: Evidence (`/evidence`)
- **Business Purpose:** Provide an immutable, cryptographically sealed evidence repository supporting automated collection, hash verification, reviewer sign-offs, and freshness monitoring.
- **Target Personas:** All Personas (Employees submitting proof, GRC Managers verifying, External Auditors inspecting).
- **Primary Screens:**
  1. Evidence Repository (`/evidence/repository`) – Filterable list of all submitted files, screenshots, configs, and automated API payloads.
  2. Ingestion & Dropzone (`/evidence/upload`) – Drag-and-drop file upload with client-side SHA-256 pre-hashing and automated control tag recommendation.
  3. Integrity & Freshness Desk (`/evidence/integrity`) – Cryptographic hash chain validation, expiring evidence alerts, and stale artifact re-validation.
- **Secondary Navigation (Sub-Tabs):**
  - `All Evidence` | `Upload & Ingest` | `Pending Reviews` | `Expiring & Stale` | `Integrity Verification`
- **Existing Components Mapped:**
  - `src/components/grc/SmartEvidenceHub.tsx`
  - `src/components/modules/EvidenceCentreModule.tsx`
  - `src/components/modules/EvidenceUploadModule.tsx`
  - `src/components/evidence/EvidentiaryTriangulationEngine.tsx`
- **Existing API Routes:**
  - `GET /api/v1/api/v1/evidence`, `POST /api/v1/api/v1/evidence`
  - `POST /api/v1/canonical/evidence/upload-secure`
  - `PUT /api/v1/api/v1/evidence/:id/verify`
  - `GET /api/v1/canonical/evidence/assertions`
- **Database Dependencies:** `evidence_records`, `evidence_files`, `evidence_hashes`, `evidence_control_mappings`, `evidence_reviews`.
- **Permission Requirements:** `evidence:read`, `evidence:upload`, `evidence:verify`, `evidence:delete`.
- **Proposed UX Improvements:**
  - Inline browser pre-hashing (SHA-256) displaying an immediate green cryptographic check before network transfer.
  - Clear 4-state lifecycle badges: `Submitted` $\rightarrow$ `Under Review` $\rightarrow$ `Accepted` $\rightarrow$ `Operating Effectively`.

---

### Destination 6: Audits (`/audits`)
- **Business Purpose:** Manage the full audit lifecycle: annual internal audit programmes, external certification audits, sampling engines, findings logging, root cause analysis (RCA), CAPA desks, and management reviews.
- **Target Personas:** Internal Auditors, External Auditors, CISO, GRC Managers.
- **Primary Screens:**
  1. Audit Programme & Engagements (`/audits/programmes`) – Annual audit calendar, engagement scope, auditor assignments.
  2. Auditor Clean Room (`/audits/clean-room`) – Restricted, read-only inspection portal with pre-verified evidence binders and digital manifests for external registrars.
  3. Findings & Closed-Loop CAPA (`/audits/capa`) – Non-conformity register, 5-Whys root cause analysis, corrective action workflows, and re-test verification.
  4. Management Review Binders (`/audits/management-review`) – Clause 9.3 executive review generator pulling live audit stats, incident summaries, and resource allocations.
- **Secondary Navigation (Sub-Tabs):**
  - `Audit Programmes` | `Auditor Clean Room` | `Findings & Non-Conformities` | `CAPA Desk` | `ISO 19011 Sampling` | `Management Reviews`
- **Existing Components Mapped:**
  - `src/components/modules/InternalAuditModule.tsx`
  - `src/components/audit/AuditorInspectionPortal.tsx`
  - `src/components/grc/AuditorCleanRoom.tsx`
  - `src/components/modules/FindingsCAPAModule.tsx`
  - `src/components/modules/NonConformityLogTracker.tsx`
  - `src/components/modules/ISO19011SamplingCalculator.tsx`
  - `src/components/governance/Clause93ManagementReviewBinder.tsx`
- **Existing API Routes:**
  - `GET /api/v1/canonical/programs`, `POST /api/v1/canonical/programs`
  - `GET /api/v1/canonical/audit/integrity`, `POST /api/v1/canonical/audit/binder`
  - `GET /api/v1/api/v1/findings`, `POST /api/v1/api/v1/findings`
  - `GET /api/v1/governance-foundation/management-reviews`
- **Database Dependencies:** `audit_programs`, `audit_engagements`, `audit_checklists`, `audit_findings`, `corrective_actions`, `root_cause_analyses`, `immutable_audit_manifests`.
- **Permission Requirements:** `audits:read`, `audits:write`, `audits:lead_auditor`, `capa:manage`.
- **Proposed UX Improvements:**
  - Dedicated "Auditor Persona Mode": When an external auditor logs in, navigation is automatically constrained to the Clean Room and authorized sampling checklists, hiding internal administrative controls.
  - Automated Stage 1 / Stage 2 readiness calculator with blocking alerts for open Major Non-Conformities.

---

### Destination 7: AI Governance (`/ai-governance`)
- **Business Purpose:** Provide a dedicated operational suite for the ISO/IEC 42001:2023 Artificial Intelligence Management System (AIMS), covering AI system inventory, algorithmic impact assessments, fairness principles, and AI supplier diligence.
- **Target Personas:** Chief AI Ethics Officer, AI Engineers, CISO, Data Protection Officer (DPO).
- **Primary Screens:**
  1. AIMS Overview & Scoping (`/ai-governance/scoping`) – Organizational context for AI, AI policy statements, risk boundaries.
  2. AI System Inventory (`/ai-governance/systems`) – Catalog of internal and third-party AI/ML models, training datasets, deployment environments, and EU AI Act risk tiering.
  3. Algorithmic Impact Assessment (AIA) (`/ai-governance/impact-assessment`) – Guided wizard evaluating bias, fairness, transparency, explainability, and societal impact.
  4. ISO 42001 Annex A Controls & SoA (`/ai-governance/soa`) – 38 Annex A AI controls, implementation baselines, and justification statements.
  5. AI Supplier & Third-Party Due Diligence (`/ai-governance/suppliers`) – Governance evaluations of foundation model providers (e.g. OpenAI, Anthropic, Google Gemini).
- **Secondary Navigation (Sub-Tabs):**
  - `AIMS Scoping` | `AI Systems Inventory` | `Impact Assessments (AIA)` | `ISO 42001 Controls` | `AI SoA` | `AI Suppliers`
- **Existing Components Mapped:**
  - `src/components/iso42001/ISO42001EnterpriseHub.tsx`
  - `src/components/iso42001/AISIAAssessmentWizard.tsx`
  - `src/components/iso42001/ISO42001SoAGenerator.tsx`
  - `src/components/iso42001/ThirdPartyAISupplierDueDiligence.tsx`
  - `src/components/mas/FEATGenAIRiskSentinel.tsx`
- **Existing API Routes:**
  - `GET /api/v1/iso42001/scoping`, `POST /api/v1/iso42001/scoping`
  - `GET /api/v1/iso42001/systems`, `POST /api/v1/iso42001/systems`
  - `POST /api/v1/iso42001/impact-assessment`
  - `GET /api/v1/iso42001/soa`, `POST /api/v1/iso42001/soa/generate`
  - `GET /api/v1/iso42001/suppliers`, `POST /api/v1/iso42001/suppliers`
- **Database Dependencies:** `ai_systems`, `ai_system_risk_assessments`, `ai_impact_assessments`, `ai_transparency_records`, `ai_supplier_evaluations`, `soa_declarations`.
- **Permission Requirements:** `ai_governance:read`, `ai_governance:write`, `ai_governance:assess`.
- **Proposed UX Improvements:**
  - Harmonize MAS FEAT principles directly into ISO 42001 assessments, avoiding duplicate reviews for financial institutions using AI.
  - Interactive Model Risk Tier Badge: Automatically tags systems as *Minimal Risk*, *Specific Transparency Risk*, *High Risk*, or *Unacceptable Risk*.

---

### Destination 8: Monitoring (`/monitoring`)
- **Business Purpose:** Centralize all automated 24/7 technical surveillance: Continuous Control Monitoring (CCM), configuration drift detection, telemetry streams, and Zero Trust Network Access (ZTNA) policy governance.
- **Target Personas:** SecOps, IT Admins, CISO, Network Security Engineers.
- **Primary Screens:**
  1. Continuous Control Monitoring (CCM) (`/monitoring/ccm`) – Automated test results from cloud providers, identity stores, and CI/CD pipelines.
  2. Drift Detection & Remediation (`/monitoring/drift`) – Real-time detection of configuration slippage with 1-click remediation workflows.
  3. ZTNA Access & Policy Intelligence (`/monitoring/ztna`) – Multi-provider zero-trust status, continuous access evaluations, session health, and emergency disconnects.
  4. External Attack Surface & BrandGuard (`/monitoring/threat-intel`) – EASM asset discovery, visual logo brand abuse monitoring, and dark web credential alerts.
- **Secondary Navigation (Sub-Tabs):**
  - `CCM Dashboard` | `Configuration Drift` | `ZTNA Governance` | `Attack Surface & Telemetry` | `Alerts & Incidents`
- **Existing Components Mapped:**
  - `src/components/monitoring/LiveMonitoringWorkspace.tsx`
  - `src/components/compliance/ControlDriftWorkspace.tsx`
  - `src/components/ztna/ZtnaCommandCenter.tsx`
  - `src/components/modules/BrandGuardModule.tsx`
  - `src/components/workspaces/SkandaIntelligenceWorkspace.tsx`
- **Existing API Routes:**
  - `GET /api/v1/compliance/continuous/engine/status`, `POST /api/v1/compliance/continuous/engine/poll-now`
  - `GET /api/v1/compliance/monitoring/drift`, `POST /api/v1/compliance/monitoring/drift/:driftId/remediate`
  - `GET /api/v1/ztna/overview`, `POST /api/v1/ztna/evaluate`, `POST /api/v1/ztna/sessions/emergency-disconnect`
  - `GET /api/v1/logo-monitoring/overview`
- **Database Dependencies:** `telemetry_streams`, `control_drift_events`, `ztna_providers`, `ztna_sessions`, `ztna_policies`, `brand_assets`.
- **Permission Requirements:** `monitoring:read`, `monitoring:remediate`, `ztna:admin`, `telemetry:view`.
- **Proposed UX Improvements:**
  - Adaptive polling with tab-visibility awareness to eliminate unnecessary background network requests.
  - Strict human-in-the-loop confirmation modal before executing any automated ZTNA session termination or drift remediation script.

---

### Destination 9: Reports (`/reports`)
- **Business Purpose:** Provide executive intelligence, board-ready presentation decks, customer security questionnaires, and an external Trust Center.
- **Target Personas:** CISO, Board of Directors, Sales Operations, Enterprise Buyers.
- **Primary Screens:**
  1. Executive & Board Decks (`/reports/executive`) – CISO 1-page summary, Board Risk Committee (BRC) slide decks, compliance maturity scorecards.
  2. Security Questionnaire Intelligence (`/reports/questionnaires`) – AI-assisted import, automatic parsing, and auto-answering of vendor security questionnaires using the verified Org Fact Bank.
  3. Customer Trust Center (`/reports/trust-center`) – Public/NDA-gated compliance portal displaying real-time security posture, downloadable SOC 2/ISO certificates, and sub-processor lists.
- **Secondary Navigation (Sub-Tabs):**
  - `Executive Summaries` | `Board Risk Decks` | `Maturity Scorecards` | `Security Questionnaires` | `Customer Trust Center`
- **Existing Components Mapped:**
  - `src/components/reports/CISOExecutiveOnePager.tsx`
  - `src/components/reports/MASBoardRiskCommitteeDeck.tsx`
  - `src/components/reports/ComplianceMaturityScorecard.tsx`
  - `src/components/modules/SecurityQuestionnaireWorkspace.tsx`
  - `src/components/trust/CustomerTrustCenterWorkspace.tsx`
- **Existing API Routes:**
  - `GET /api/v1/dashboard/executive-metrics`
  - `GET /api/v1/questionnaires`, `POST /api/v1/questionnaires/import`
  - `GET /api/v1/questionnaires/org-facts`
  - `GET /api/v1/trust/posture-metrics`, `POST /api/v1/trust/nda-request`
- **Database Dependencies:** `tenant_frameworks`, `enterprise_risks`, `questionnaires`, `questionnaire_questions`, `org_facts`, `trust_center_metrics`.
- **Permission Requirements:** `reports:read`, `reports:export`, `questionnaires:manage`, `trust_center:admin`.
- **Proposed UX Improvements:**
  - One-click native PDF generation with clean corporate pagination for Board Decks and Executive Summaries.
  - Automated question-answer matching from verified control descriptions, with confidence percentages and human reviewer confirmation.

---

### Destination 10: Administration (`/admin`)
- **Business Purpose:** Control platform tenancy, user access (RBAC/ABAC), enterprise SSO/SCIM integration, WORM cryptographic audit logs, regional localization, and subscription billing.
- **Target Personas:** Organization Administrators, IT Security Admins, Billing Managers, Super Admins.
- **Primary Screens:**
  1. Users, Teams & RBAC (`/admin/users`) – User invitations, department groupings, role assignment (11 system roles), and granular permission overrides.
  2. Identity & Access (SSO / SCIM) (`/admin/identity`) – SAML 2.0 / OIDC IdP configuration, SCIM 2.0 provisioning tokens, and session timeout policies.
  3. Immutable WORM Audit Trail (`/admin/audit-trail`) – Searchable, cryptographically signed ledger of all administrative and data-modification actions.
  4. Localization & Regional Settings (`/admin/localization`) – Language selection (English, Japanese, German, French, Spanish, Arabic), date/time formats, regional compliance notices.
  5. Subscription & Entitlements (`/admin/subscription`) – Plan tiers, active framework licenses, user seat allocations, storage limits, and Stripe invoice billing.
- **Secondary Navigation (Sub-Tabs):**
  - `Users & Access (RBAC)` | `SSO & SCIM` | `WORM Audit Trail` | `Regional & Languages` | `Plans & Billing` | `Platform Ops (Super Admin)`
- **Existing Components Mapped:**
  - `src/components/modules/SettingsUsersModule.tsx`
  - `src/components/modules/AuditTrailModule.tsx`
  - `src/components/modules/TranslationAdminWorkspace.tsx`
  - `src/components/modules/EnterpriseSaaSHub.tsx`
  - `src/components/modules/SuperAdminPortfolio.tsx`
  - `src/components/admin/PlatformOperationsCommandCentre.tsx`
- **Existing API Routes:**
  - `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id/role`
  - `POST /scim/v2/Users`, `GET /scim/v2/Users`
  - `GET /api/v1/api/v1/audit-trail`, `GET /api/v1/canonical/audit/integrity`
  - `GET /api/v1/billing/entitlements`, `POST /api/v1/billing/webhook`
  - `GET /api/v1/api/v1/tenants`
- **Database Dependencies:** `users`, `roles`, `permissions`, `role_permissions`, `audit_ledger`, `scim_tokens`, `subscription_plans`, `tenant_subscriptions`.
- **Permission Requirements:** `admin:users`, `admin:security`, `admin:audit`, `admin:billing`, `admin:super`.
- **Proposed UX Improvements:**
  - Role editing simulation: Allows administrators to "View as Role" (e.g. Employee, Auditor) to verify permission scoping prior to granting access.
  - Virtualized list rendering for the WORM audit trail to handle tens of thousands of log records smoothly without browser DOM throttling.

---

## 3. Legacy Routing & Canonical Route Registry Architecture

### 3.1 Route Normalization Design
To eliminate the 375 case statements in `src/App.tsx` while guaranteeing that no bookmark, deep link, or integration URL is broken, SKANDA 2.0 implements a **Canonical Route Registry**.

```mermaid
flowchart LR
    URL[Inbound URL / Navigation Event] --> Matcher{Canonical Route?}
    Matcher -- Yes --> Mount[Mount Canonical Destination & Subview]
    Matcher -- No --> Lookup[Query Legacy Route Registry Table]
    Lookup -- Found --> Norm[Normalize Path & Extract Query Params]
    Norm --> Replace[Silent pushState URL Update]
    Replace --> Mount
    Lookup -- Not Found --> 404[Display Contextual 404 with Smart Search]
```

### 3.2 Canonical Route Registry Implementation Contract
A centralized TypeScript module (`src/routing/routeRegistry.ts`) defines the exact mapping:

```typescript
export interface CanonicalRouteTarget {
  destination: 'home' | 'compliance' | 'organisation' | 'risks-controls' | 'evidence' | 'audits' | 'ai-governance' | 'monitoring' | 'reports' | 'admin';
  subview?: string;
  defaultParams?: Record<string, string>;
  deprecated?: boolean;
}

export const LEGACY_ROUTE_MAP: Record<string, CanonicalRouteTarget> = {
  // --- Home Aliases ---
  'command_center': { destination: 'home', subview: 'cockpit' },
  'dashboard': { destination: 'home', subview: 'cockpit' },
  'dashboards': { destination: 'home', subview: 'cockpit' },
  'executive_view': { destination: 'home', subview: 'cockpit' },
  'my_work': { destination: 'home', subview: 'action-queue' },
  'my_tasks': { destination: 'home', subview: 'action-queue' },
  'tasks': { destination: 'home', subview: 'action-queue' },
  'priority_actions': { destination: 'home', subview: 'action-queue' },
  'action_items': { destination: 'home', subview: 'action-queue' },

  // --- My Compliance Aliases ---
  'compliance': { destination: 'compliance', subview: 'frameworks' },
  'frameworks': { destination: 'compliance', subview: 'frameworks' },
  'framework_factory': { destination: 'compliance', subview: 'frameworks' },
  'framework_registry': { destination: 'compliance', subview: 'frameworks' },
  'iso27001': { destination: 'compliance', subview: 'roadmap', defaultParams: { framework: 'iso27001' } },
  'iso27001_dashboard': { destination: 'compliance', subview: 'roadmap', defaultParams: { framework: 'iso27001' } },
  'iso27001_clauses': { destination: 'compliance', subview: 'clauses', defaultParams: { framework: 'iso27001' } },
  'implementation_journey': { destination: 'compliance', subview: 'roadmap' },
  'gap_assessment': { destination: 'compliance', subview: 'gaps' },
  'dpdp_act': { destination: 'compliance', subview: 'frameworks', defaultParams: { framework: 'dpdp' } },
  'dpdp_compliance': { destination: 'compliance', subview: 'frameworks', defaultParams: { framework: 'dpdp' } },
  'mas_trm': { destination: 'compliance', subview: 'frameworks', defaultParams: { framework: 'mas_trm' } },

  // --- Organisation Aliases ---
  'org_scope': { destination: 'organisation', subview: 'scope' },
  'scope': { destination: 'organisation', subview: 'scope' },
  'departments': { destination: 'organisation', subview: 'structure' },
  'processes': { destination: 'organisation', subview: 'structure' },
  'stakeholder_obligations': { destination: 'organisation', subview: 'stakeholders' },
  'clause4_2_obligations': { destination: 'organisation', subview: 'stakeholders' },
  'assets': { destination: 'organisation', subview: 'assets' },
  'mas_critical_systems': { destination: 'organisation', subview: 'assets', defaultParams: { filter: 'critical' } },
  'vendors': { destination: 'organisation', subview: 'vendors' },
  'vendor_risk': { destination: 'organisation', subview: 'vendors' },
  'policies': { destination: 'organisation', subview: 'policies' },
  'document_repository': { destination: 'organisation', subview: 'policies' },
  'policy_generator': { destination: 'organisation', subview: 'policies', defaultParams: { action: 'draft' } },
  'mas_policy_generator': { destination: 'organisation', subview: 'policies', defaultParams: { action: 'draft', standard: 'mas' } },
  'automated_policy_generator': { destination: 'organisation', subview: 'policies', defaultParams: { action: 'draft' } },
  'onboarding_wizard': { destination: 'organisation', subview: 'scope', defaultParams: { wizard: 'true' } },
  'enterprise_onboarding': { destination: 'organisation', subview: 'scope', defaultParams: { wizard: 'true' } },
  'meeting_scheduler': { destination: 'organisation', subview: 'structure', defaultParams: { tab: 'meetings' } },

  // --- Risks & Controls Aliases ---
  'risk': { destination: 'risks-controls', subview: 'risks' },
  'risk_assessment': { destination: 'risks-controls', subview: 'risks' },
  'risk_register': { destination: 'risks-controls', subview: 'risks' },
  'risk_map': { destination: 'risks-controls', subview: 'risks', defaultParams: { view: 'matrix' } },
  'configurable_risk_matrix': { destination: 'risks-controls', subview: 'risks', defaultParams: { view: 'matrix' } },
  'risk_matrix_5x5': { destination: 'risks-controls', subview: 'risks', defaultParams: { view: 'matrix' } },
  'risk_treatment': { destination: 'risks-controls', subview: 'risks', defaultParams: { tab: 'treatment' } },
  'risk_treatment_simulator': { destination: 'risks-controls', subview: 'risks', defaultParams: { tab: 'simulator' } },
  'risk_waivers': { destination: 'risks-controls', subview: 'exceptions' },
  'exceptions': { destination: 'risks-controls', subview: 'exceptions' },
  'security_exceptions': { destination: 'risks-controls', subview: 'exceptions' },
  'controls': { destination: 'risks-controls', subview: 'controls' },
  'control_library': { destination: 'risks-controls', subview: 'controls' },
  'controls_evidence': { destination: 'risks-controls', subview: 'controls' },
  'control_testing': { destination: 'risks-controls', subview: 'testing' },
  'control_tests': { destination: 'risks-controls', subview: 'testing' },
  'statement_of_applicability': { destination: 'risks-controls', subview: 'soa' },
  'soa': { destination: 'risks-controls', subview: 'soa' },
  'soa_matrix': { destination: 'risks-controls', subview: 'soa' },
  'crosswalk': { destination: 'risks-controls', subview: 'crosswalk' },
  'mapping_explorer': { destination: 'risks-controls', subview: 'crosswalk' },
  'harmonization_matrix': { destination: 'risks-controls', subview: 'crosswalk' },

  // --- Evidence Aliases ---
  'evidence': { destination: 'evidence', subview: 'repository' },
  'evidence_centre': { destination: 'evidence', subview: 'repository' },
  'smart_evidence': { destination: 'evidence', subview: 'repository' },
  'smart_evidence_hub': { destination: 'evidence', subview: 'repository' },
  'evidence_upload': { destination: 'evidence', subview: 'upload' },
  'evidence_due': { destination: 'evidence', subview: 'pending' },
  'my_evidence': { destination: 'evidence', subview: 'pending' },
  'evidence_checklist': { destination: 'evidence', subview: 'repository' },

  // --- Audits Aliases ---
  'audit': { destination: 'audits', subview: 'programmes' },
  'audit_assurance': { destination: 'audits', subview: 'programmes' },
  'internal_audit': { destination: 'audits', subview: 'programmes', defaultParams: { type: 'internal' } },
  'external_audit': { destination: 'audits', subview: 'programmes', defaultParams: { type: 'external' } },
  'auditor_portal': { destination: 'audits', subview: 'clean-room' },
  'auditor_inspection': { destination: 'audits', subview: 'clean-room' },
  'auditor_clean_room': { destination: 'audits', subview: 'clean-room' },
  'findings': { destination: 'audits', subview: 'findings' },
  'findings_capa': { destination: 'audits', subview: 'findings' },
  'non_conformity': { destination: 'audits', subview: 'findings' },
  'remediation': { destination: 'audits', subview: 'capa' },
  'remediation_desk': { destination: 'audits', subview: 'capa' },
  'stage_gates': { destination: 'audits', subview: 'clean-room', defaultParams: { tab: 'stage-gates' } },
  'sampling': { destination: 'audits', subview: 'sampling' },
  'audit_sampling_calculator': { destination: 'audits', subview: 'sampling' },
  'management_review': { destination: 'audits', subview: 'management-review' },

  // --- AI Governance Aliases ---
  'iso42001': { destination: 'ai-governance', subview: 'scoping' },
  'iso42001_dashboard': { destination: 'ai-governance', subview: 'scoping' },
  'iso42001_workbench': { destination: 'ai-governance', subview: 'soa' },
  'iso42001_scoping': { destination: 'ai-governance', subview: 'scoping' },
  'iso42001_soa': { destination: 'ai-governance', subview: 'soa' },
  'iso42001_soa_generator': { destination: 'ai-governance', subview: 'soa' },
  'feat_genai_sentinel': { destination: 'ai-governance', subview: 'systems', defaultParams: { filter: 'feat' } },

  // --- Monitoring Aliases ---
  'live_monitoring': { destination: 'monitoring', subview: 'ccm' },
  'continuous_monitoring': { destination: 'monitoring', subview: 'ccm' },
  'continuous_compliance': { destination: 'monitoring', subview: 'ccm' },
  'control_drift': { destination: 'monitoring', subview: 'drift' },
  'drift': { destination: 'monitoring', subview: 'drift' },
  'ztna': { destination: 'monitoring', subview: 'ztna' },
  'ztna_overview': { destination: 'monitoring', subview: 'ztna' },
  'ztna_policy_engine': { destination: 'monitoring', subview: 'ztna', defaultParams: { tab: 'policies' } },
  'ztna_sessions': { destination: 'monitoring', subview: 'ztna', defaultParams: { tab: 'sessions' } },
  'attack_surface': { destination: 'monitoring', subview: 'threat-intel', defaultParams: { tab: 'easm' } },
  'brandguard': { destination: 'monitoring', subview: 'threat-intel', defaultParams: { tab: 'brandguard' } },
  'logo_monitoring': { destination: 'monitoring', subview: 'threat-intel', defaultParams: { tab: 'brandguard' } },
  'telemetry': { destination: 'monitoring', subview: 'threat-intel', defaultParams: { tab: 'telemetry' } },

  // --- Reports Aliases ---
  'reports_insights': { destination: 'reports', subview: 'executive' },
  'reports_intelligence': { destination: 'reports', subview: 'executive' },
  'ciso_summary': { destination: 'reports', subview: 'executive', defaultParams: { view: 'ciso-one-pager' } },
  'ciso_executive_summary': { destination: 'reports', subview: 'executive', defaultParams: { view: 'ciso-one-pager' } },
  'board_deck': { destination: 'reports', subview: 'executive', defaultParams: { view: 'board-deck' } },
  'security_questionnaire': { destination: 'reports', subview: 'questionnaires' },
  'security_questionnaires': { destination: 'reports', subview: 'questionnaires' },
  'trust_center': { destination: 'reports', subview: 'trust-center' },
  'trust': { destination: 'reports', subview: 'trust-center' },
  'customer_trust_center': { destination: 'reports', subview: 'trust-center' },

  // --- Administration Aliases ---
  'settings': { destination: 'admin', subview: 'users' },
  'settings_users': { destination: 'admin', subview: 'users' },
  'user_management': { destination: 'admin', subview: 'users' },
  'sso_scim': { destination: 'admin', subview: 'identity' },
  'audit_trail': { destination: 'admin', subview: 'audit-trail' },
  'localization': { destination: 'admin', subview: 'localization' },
  'subscription': { destination: 'admin', subview: 'subscription' },
  'saas_hub': { destination: 'admin', subview: 'subscription' },
  'billing': { destination: 'admin', subview: 'subscription' },
  'super_admin': { destination: 'admin', subview: 'super-admin' },
  'platform_operations': { destination: 'admin', subview: 'super-admin', defaultParams: { tab: 'ops' } },
  'cs_command_centre': { destination: 'admin', subview: 'super-admin', defaultParams: { tab: 'customer-success' } }
};
```

---

## 4. Deprecated Routes & Planned Sunset Strategy

The following legacy routes represent obsolete prototype concepts that are safely subsumed by canonical destinations:

| Obsolete Route Key | Historical Function | Canonical Replacement in SKANDA 2.0 | Sunset Phase |
|:---|:---|:---|:---|
| `compliance_heatmap` | Standalone SVG compliance grid | Integrated into `/compliance/roadmap` & `/reports/executive` | Phase 2 |
| `heatmap` | Ambiguous generic heatmap alias | Explicitly resolved to `/risks-controls/risks?view=matrix` | Phase 2 |
| `mas_flow_dashboard` | MAS-specific duplicate dashboard | Integrated into `/compliance/frameworks?framework=mas_trm` | Phase 3 |
| `dpdp_academy` | Static placeholder training cards | Integrated into `/compliance/frameworks?framework=dpdp` | Phase 3 |
| `pqc_crypto_migration` | Standalone quantum crypto card | Contextually accessible in `/risks-controls/controls?filter=pqc` | Phase 4 |
| `threat_risk` | Ambiguous ZTNA/Risk alias | Split: ZTNA events to `/monitoring/ztna`, Risk to `/risks-controls/risks` | Phase 2 |
| `auditor_3lod` | Isolated Three Lines of Defence page | Integrated into `/audits/programmes?tab=governance` | Phase 3 |

---

## 5. Architectural Quality Attributes & Compliance

- **Zero Link Rot:** Every legacy route key continues to mount its exact functional component under the appropriate canonical destination.
- **Deep-Link State Preservation:** Query parameters (e.g. `?code=A.5.1&tenant=org_01`) are preserved and fed directly into the canonical component props.
- **Accessibility & ARIA Navigation:** The 10 canonical sidebar items implement standard WAI-ARIA `aria-current="page"`, `role="navigation"`, and keyboard arrow navigation (`Tab`, `ArrowDown`, `ArrowUp`, `Enter`).
- **Clean Architecture Boundary:** Navigation is purely a presentation layer concern; the canonical route registry does not execute business logic or bypass server-side authorization checks.
