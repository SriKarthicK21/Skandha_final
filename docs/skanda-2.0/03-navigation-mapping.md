# 03 — Current vs Proposed Navigation Mapping

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Source of truth | `src/App.tsx` switch (375 keys → 37 components), `src/components/layout/Sidebar.tsx` (115 entries), `src/utils/navigationMapping.ts` |
| Completeness rule | Every one of the 375 legacy keys is mapped in Appendix A (generated from the code; 0 unmapped). Nothing is orphaned or deleted. |

## 1. Current state [V]

- Navigation is **state-based** (`activeModule`), not URL-based: no deep links, no browser history, no shareable URLs, no route-level code splitting beyond 23 `lazy()` imports.
- 375 keys resolve to 37 components. Concentration: `ComplianceWorkspace` 81 keys, `CustomerSuccessCommandCentre` 37, `AuditAssuranceWorkspace` 34, `RiskWorkspace` 30, `SkandaIntelligenceWorkspace` 25.
- **Mis-homed keys** (rendered by an unrelated workspace): `customer_support`, `service_catalog`, `contracts`, `incidents`, `ai_support_copilot` → `RiskWorkspace`; `policy_governance`, `organizational_discovery`, `documentation_studio`, `billing`, `sso_scim`, `api_keys` → `CustomerSuccessCommandCentre`.
- Sidebar exposes 13 top-level groups and 115 entries, with duplicates (`policies` ×3, `board_risk_appetite` ×3, `incidents` ×2, `readiness_cert` ×2, `compliance_heatmap` ×2, `executive_view` ×2).
- Access gating on render: `isModuleAllowed` (framework selection) and `canUserAccessModule` (role) in `App.tsx:589-626` — **frontend only**; server enforcement is separate and incomplete (doc 10).

## 2. Proposed information architecture

```mermaid
flowchart TB
  ROOT["SKANDA shell — URL route registry (/app/…)"]
  ROOT --> H["Home<br/>/app/home"]
  ROOT --> MC["My Compliance<br/>/app/compliance"]
  ROOT --> ORG["Organisation<br/>/app/organisation"]
  ROOT --> RC["Risks & Controls<br/>/app/risks-controls"]
  ROOT --> EV["Evidence<br/>/app/evidence"]
  ROOT --> AU["Audits<br/>/app/audits"]
  ROOT --> AIG["AI Governance<br/>/app/ai-governance"]
  ROOT --> MON["Monitoring<br/>/app/monitoring"]
  ROOT --> REP["Reports<br/>/app/reports"]
  ROOT --> ADM["Administration<br/>/app/admin"]
  H --> H1["Next best action · My work · Approvals · Executive view"]
  MC --> MC1["Frameworks · Roadmap · Activity workspace · SoA · Gap assessment · Unified control mapping · Framework library (B/C)"]
  ORG --> O1["Discovery · Scope & context · Departments & processes · Assets & data · Third parties"]
  RC --> R1["Risks (assessment, register, treatment, methodology) · Controls (implementation, effectiveness) · Exceptions · Policies & documents"]
  EV --> E1["Requests · Uploads · Review queue · Expiry · Approval history"]
  AU --> A1["Internal audit · Findings & CAPA · Management review · Certification readiness · External auditor workspace · Meetings"]
  AIG --> G1["AI system inventory · ISO/IEC 42001 · AI impact assessments · AI controls"]
  MON --> M1["Control monitoring · Drift · Integrations · Incidents & resilience · Zero Trust (flag) · External threat intel (add-on)"]
  REP --> P1["Executive & board · Framework reports · Customer assurance (Trust Centre, questionnaires)"]
  ADM --> D1["Users & roles · Departments access · SSO/SCIM · Subscription · Workflows · Audit ledger · Support · Platform ops (staff only)"]
  ROOT -.-> CP["Copilot panel (global, contextual — not a destination)"]
```

### Design rules

| Rule | Rationale |
|---|---|
| R1. Each capability has exactly one home; other places link to it contextually. | Removes duplicate entries. |
| R2. Legacy keys become **redirect aliases** in a route registry (`legacyKey → /app/... ?tab=`), never deleted. | Backward compatibility (operating rule 6). |
| R3. Visibility = role permission (server-checked) ∩ mode (A/B/C) ∩ entitlement ∩ framework applicability. Mode only hides; it never grants. | Security precedence; one engine. |
| R4. Mode A shows at most 6 primary items: Home, My Compliance, Organisation, Risks & Controls, Evidence, Audits. Others appear when relevant (e.g. AI Governance once ISO 42001 is selected). | Cognitive load for first-time users. |
| R5. Advanced tools (sampling calculator, framework factory, crosswalk explorer, Monitoring internals) remain reachable in Mode A via contextual links and search, not primary nav. | Nothing orphaned; experts never blocked. |
| R6. Platform operations (`super_admin_*`, `tenant_*`, `revops`) are visible only to SKANDA platform roles and are served from a separate admin surface. | Tenant isolation. |

## 3. Sidebar group → new destination

| Current sidebar group (`Sidebar.tsx`) | Entries (examples) | New destination |
|---|---|---|
| Dashboard | Command Centre, Executive Overview, Board Risk Appetite, Next Best Action, Implementation Journey | Home; Board appetite → Risks & Controls › Risks; Journey → My Compliance › Roadmap |
| My Work | Assigned Tasks, Remediation Queue, Evidence Upload Queue, Document Sign-offs | Home › My work |
| Governance | Organisation & Scope, Departments, Organisational Discovery, Policy Governance, Policies, Management Review, Stakeholder Obligations | Organisation (scope/departments/discovery/obligations); Risks & Controls › Policies; Audits › Management review |
| Compliance | Programmes, Frameworks Portfolio, ISO 27001, MAS TRM, Gap Assessment, SoA, Live Monitoring, Crosswalk, Heatmap, Maturity | My Compliance; Live Monitoring → Monitoring; Maturity → Reports |
| Zero Trust (ZTNA) | 14 entries | Monitoring › Zero Trust access (feature-flagged, B/C) |
| Risk | Summary, Register & Assessment, Matrix, Configurable Matrix, Treatment Simulator, Exceptions | Risks & Controls › Risks / Exceptions |
| Controls & Evidence | Control Library, Control Testing, Evidence Centre, Intake, Smart Evidence Hub, Evidence Checklist | Risks & Controls › Controls; Evidence |
| Audit & Assurance | Internal Audit, Clean Room, Inspection Portal, Stage Gate Verifier, Sampling, Findings, CAPA, Remediation, External Audit | Audits |
| Documents & AI Policy | AI Policy Generator, Policy Library, Policy Governance, Certification Readiness | Risks & Controls › Policies & documents; Audits › Certification readiness |
| Assets & Third Parties | Assets, Vendors/TPRM, Data Classification, Security Questionnaire, Critical Systems | Organisation › Assets & data / Third parties; Questionnaires → Reports › Customer assurance |
| Reports & Insights | Reports, Heatmap, Maturity, CISO summary, Board deck, Trust Centre | Reports |
| Skanda Intelligence | AI Advisory Desk, BrandGuard, EASM, Incident Command, Crisis War Room | Copilot panel; Monitoring › External threat intel / Incidents |
| Service Management | Support, Incidents, SLA, Problem Management | Administration › Support & service; Incidents → Monitoring |
| Administration | Users, Settings, Audit Ledger, Super Admin, SaaS Hub, Integrations, Workflows | Administration; Integrations → Monitoring › Integrations (admin link retained) |

## 4. Destination summary (from Appendix A)

| New destination | Legacy keys mapped |
|---|---|
| My Compliance | 88 |
| Monitoring | 57 |
| Administration | 50 |
| Risks & Controls | 40 |
| Audits | 40 |
| Organisation | 29 |
| Reports | 23 |
| Home | 22 |
| AI Governance | 9 |
| Evidence | 9 |
| Onboarding (pre-navigation) | 4 |
| Global Copilot panel | 3 |
| Public sign-in | 1 |
| **Total** | **375** |

## 5. Acceptance criteria for the navigation change (Phase 7)

1. A registry test resolves all 375 legacy keys to a non-404 route with the expected component and tab.
2. Every sidebar entry today has a reachable location (click-path test or search) in each mode where the user's role permits it.
3. No primary-nav item renders for a user whose server permissions deny the underlying API (verified by API 403, not just hidden UI).
4. Deep links survive refresh and sign-in redirects.

## Appendix A — Legacy route key register (generated from `src/App.tsx`)

Mode: A = First-Time, B = Professional, C = Already Certified. Change: keep / regroup / enhance (no key is deleted; duplicate keys become aliases).

| # | Legacy route key (`activeModule`) | Current component | New location | Mode | Change |
|---|---|---|---|---|---|
| 1 | `account_portal` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 2 | `accreditation_registry` | `GlobalAccreditationRegistryModule` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 3 | `acknowledgement_hub` | `CustomerSuccessCommandCentre` | Home › My work | A/B/C | regroup |
| 4 | `acknowledgments` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 5 | `action_items` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 6 | `action_queue` | `CustomerSuccessCommandCentre` | Administration | A/B/C (role-gated) | regroup |
| 7 | `administration_integrations` | `IntegrationsWorkspace` | Monitoring | B/C | regroup |
| 8 | `ai_advisor` | `SkandaIntelligenceWorkspace` | Global › Copilot panel (contextual) | A/B/C | enhance |
| 9 | `ai_copilot` | `SkandaIntelligenceWorkspace` | Global › Copilot panel (contextual) | A/B/C | enhance |
| 10 | `ai_insights` | `SkandaIntelligenceWorkspace` | AI Governance › AI insights | B/C | regroup |
| 11 | `ai_policy_generator` | `AIPolicyGeneratorModule` | Risks & Controls › Policies & documents (AI drafting) | A/B/C | regroup |
| 12 | `ai_support_copilot` | `RiskWorkspace` | Global › Copilot panel (contextual) | A/B/C | enhance |
| 13 | `analytics` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 14 | `api_keys` | `CustomerSuccessCommandCentre` | Administration | A/B/C (role-gated) | regroup |
| 15 | `approval_queue` | `CustomerSuccessCommandCentre` | Administration | A/B/C (role-gated) | regroup |
| 16 | `approvals_queue` | `PlatformSettingsWorkspace` | Administration | A/B/C (role-gated) | regroup |
| 17 | `assets` | `ThirdPartyAssetsWorkspace` | Organisation › Assets & data | A/B/C | regroup |
| 18 | `assets_third_parties` | `ThirdPartyAssetsWorkspace` | Organisation › Assets & data | A/B/C | regroup |
| 19 | `attack_surface` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 20 | `audit` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 21 | `audit_assurance` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 22 | `audit_center` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 23 | `audit_centre` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 24 | `audit_readiness` | `AuditAssuranceWorkspace` | Audits › Certification readiness | B/C | enhance |
| 25 | `audit_reporting` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 26 | `audit_sampling_calculator` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 27 | `audit_trail` | `PlatformSettingsWorkspace` | Audits | A/B/C | regroup |
| 28 | `auditor_3lod` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 29 | `auditor_3lod_portal` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 30 | `auditor_clean_room` | `AuditorCleanRoom` | Audits | A/B/C | regroup |
| 31 | `auditor_governance_pack` | `CustomerSuccessCommandCentre` | Audits | A/B/C | regroup |
| 32 | `auditor_inspection` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 33 | `auditor_portal` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 34 | `automated_policy_generator` | `GovernanceWorkspace` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 35 | `bcp_dr_simulator` | `SkandaIntelligenceWorkspace` | Monitoring › Incidents & resilience | B/C | regroup |
| 36 | `billing` | `CustomerSuccessCommandCentre` | Administration › Subscription & billing | A/B/C (role-gated) | regroup |
| 37 | `billing_invoices` | `CustomerSuccessCommandCentre` | Administration › Subscription & billing | A/B/C (role-gated) | regroup |
| 38 | `board_deck` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 39 | `board_risk_appetite` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 40 | `board_risk_committee_deck` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 41 | `brand_abuse` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 42 | `brand_protection` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 43 | `brandguard` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 44 | `brandguard_dashboard` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 45 | `branding` | `CustomerSuccessCommandCentre` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 46 | `brc_deck` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 47 | `brc_ras_dashboard` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 48 | `business_discovery` | `GovernanceWorkspace` | Organisation › Discovery | A/B/C | enhance |
| 49 | `business_discovery_wizard` | `EnterpriseOnboardingWizard` | Organisation › Discovery | A/B/C | enhance |
| 50 | `capa` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 51 | `capa_queue` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 52 | `cis_downtime_ledger` | `ThirdPartyAssetsWorkspace` | Organisation › Assets & data | A/B/C | regroup |
| 53 | `ciso_executive_summary` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 54 | `ciso_next_best_action` | `CustomerSuccessCommandCentre` | Home › Executive view / Next best action | A/B/C | regroup |
| 55 | `ciso_one_pager` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 56 | `ciso_summary` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 57 | `clause4_2_obligations` | `GovernanceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 58 | `command_center` | `CommandCenterDashboard` | Home | A/B/C | enhance |
| 59 | `compliance` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 60 | `compliance_gap_visualization` | `ComplianceWorkspace` | My Compliance › Gap assessment | A/B/C | regroup |
| 61 | `compliance_heatmap` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 62 | `compliance_matrix` | `ComplianceWorkspace` | My Compliance › Unified control mapping | B/C | regroup |
| 63 | `compliance_maturity_scorecard` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 64 | `compliance_profile` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 65 | `compliance_program_cockpit` | `ComplianceProgramCockpit` | My Compliance › Programmes overview | B/C | regroup |
| 66 | `compliance_programs` | `ComplianceProgramCockpit` | My Compliance › Programmes overview | B/C | regroup |
| 67 | `configurable_risk_matrix` | `ConfigurableRiskMatrix` | Risks & Controls › Risks › Methodology | B/C | regroup |
| 68 | `continuous_compliance` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 69 | `continuous_evidence` | `ContinuousEvidenceWorkspace` | Evidence | A/B/C | regroup |
| 70 | `continuous_monitoring` | `LiveMonitoringWorkspace` | Monitoring | B/C | regroup |
| 71 | `continuous_remediation` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 72 | `contract_governance` | `RiskWorkspace` | Organisation › Third parties (TPRM) | B/C | regroup |
| 73 | `contracts` | `RiskWorkspace` | Organisation › Third parties (TPRM) | B/C | regroup |
| 74 | `control_drift` | `ControlDriftWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 75 | `control_library` | `ControlsEvidenceWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 76 | `control_lineage_graph` | `ControlsEvidenceWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 77 | `control_testing` | `ControlTestingWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 78 | `control_tests` | `ControlTestingWorkspace` | Risks & Controls › Controls › Effectiveness testing | B/C | regroup |
| 79 | `control_traceability` | `ControlsEvidenceWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 80 | `controls` | `ControlsEvidenceWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 81 | `controls_drift` | `ControlDriftWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 82 | `controls_evidence` | `ControlsEvidenceWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 83 | `credential_leaks` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 84 | `cross_framework_crosswalk` | `ComplianceWorkspace` | My Compliance › Unified control mapping | B/C | regroup |
| 85 | `cross_regulatory_crosswalk` | `ComplianceWorkspace` | My Compliance › Unified control mapping | B/C | regroup |
| 86 | `crosswalk` | `ComplianceWorkspace` | My Compliance › Unified control mapping | B/C | regroup |
| 87 | `crosswalk_explorer` | `MappingExplorer` | My Compliance › Unified control mapping | B/C | regroup |
| 88 | `cs_command_centre` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 89 | `customer_account` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 90 | `customer_admin` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 91 | `customer_assurance` | `SecurityQuestionnaireWorkspace` | Reports › Customer assurance | B/C | regroup |
| 92 | `customer_success` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 93 | `customer_success_command_centre` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 94 | `customer_support` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 95 | `customer_trust_center` | `CustomerTrustCenterWorkspace` | Reports › Customer assurance | B/C | regroup |
| 96 | `cyber_crisis_war_room` | `SkandaIntelligenceWorkspace` | Monitoring › Incidents & resilience | B/C | regroup |
| 97 | `cyber_war_room` | `SkandaIntelligenceWorkspace` | Monitoring › Incidents & resilience | B/C | regroup |
| 98 | `dark_web` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 99 | `dark_web_monitoring` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 100 | `dashboard` | `CommandCenterDashboard` | Home | A/B/C | enhance |
| 101 | `dashboards` | `CommandCenterDashboard` | Home | A/B/C | enhance |
| 102 | `data_info` | `ThirdPartyAssetsWorkspace` | Organisation › Assets & data | A/B/C | regroup |
| 103 | `data_information` | `ThirdPartyAssetsWorkspace` | Organisation › Assets & data | A/B/C | regroup |
| 104 | `data_privacy` | `ThirdPartyAssetsWorkspace` | Organisation › Assets & data | A/B/C | regroup |
| 105 | `data_residency` | `CustomerSuccessCommandCentre` | Administration | A/B/C (role-gated) | regroup |
| 106 | `data_sources` | `PlatformSettingsWorkspace` | Monitoring | B/C | regroup |
| 107 | `department_audit_checklists` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 108 | `department_surveys` | `ComplianceWorkspace` | Organisation › Discovery | A/B/C | enhance |
| 109 | `departmental_audit_checklists` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 110 | `departments` | `GovernanceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 111 | `dept_checklists` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 112 | `deviations` | `ExceptionManagementWorkspace` | Monitoring | B/C | regroup |
| 113 | `discovery` | `GovernanceWorkspace` | Organisation › Discovery | A/B/C | enhance |
| 114 | `discovery_questionnaire` | `ComplianceWorkspace` | Organisation › Discovery | A/B/C | enhance |
| 115 | `discovery_workplan` | `CustomerSuccessCommandCentre` | My Compliance › Roadmap | A/B/C | enhance |
| 116 | `discovery_workshop` | `CustomerSuccessCommandCentre` | Organisation › Discovery | A/B/C | enhance |
| 117 | `document_governance` | `CustomerSuccessCommandCentre` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 118 | `document_register` | `CustomerSuccessCommandCentre` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 119 | `document_repository` | `GovernanceWorkspace` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 120 | `documentation_studio` | `CustomerSuccessCommandCentre` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 121 | `dpdp` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 122 | `dpdp_academy` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 123 | `dpdp_act` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 124 | `dpdp_breach_playbook` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 125 | `dpdp_checklist` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 126 | `dpdp_children` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 127 | `dpdp_compliance` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 128 | `dpdp_consent_grievance` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 129 | `dpdp_cross_border` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 130 | `dpdp_data_flow` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 131 | `dpdp_dpia` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 132 | `dpdp_erasure` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 133 | `dpdp_processors` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 134 | `dpdp_retention` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 135 | `dpdp_training_gap` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 136 | `drift` | `ControlDriftWorkspace` | Monitoring | B/C | regroup |
| 137 | `easm` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 138 | `easm_takeover` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 139 | `enterprise_onboarding` | `EnterpriseOnboardingWizard` | Onboarding (pre-navigation) | A/B/C | enhance |
| 140 | `entity_graph` | `ControlsEvidenceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 141 | `entity_lineage_graph` | `ControlsEvidenceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 142 | `escalations` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 143 | `evidence` | `ControlsEvidenceWorkspace` | Evidence | A/B/C | regroup |
| 144 | `evidence_centre` | `ControlsEvidenceWorkspace` | Evidence | A/B/C | regroup |
| 145 | `evidence_checklist` | `ControlsEvidenceWorkspace` | Evidence | A/B/C | regroup |
| 146 | `evidence_due` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 147 | `evidence_harvesting` | `ContinuousEvidenceWorkspace` | Monitoring | B/C | regroup |
| 148 | `evidence_requirements` | `ControlsEvidenceWorkspace` | Evidence | A/B/C | regroup |
| 149 | `evidence_upload` | `ControlsEvidenceWorkspace` | Evidence | A/B/C | regroup |
| 150 | `exception_management` | `ExceptionManagementWorkspace` | Risks & Controls › Exceptions | B/C | regroup |
| 151 | `exceptions` | `ExceptionManagementWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 152 | `executive_view` | `CommandCenterDashboard` | Home › Executive view / Next best action | A/B/C | regroup |
| 153 | `external_audit` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 154 | `feat_genai_sentinel` | `ComplianceWorkspace` | AI Governance | A/B/C | regroup |
| 155 | `findings` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 156 | `findings_capa` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 157 | `framework_command_center` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 158 | `framework_compare` | `ComplianceWorkspace` | My Compliance › Unified control mapping | B/C | regroup |
| 159 | `framework_factory` | `ComplianceWorkspace` | My Compliance › Framework library (advanced) | B/C | regroup |
| 160 | `framework_graph` | `ComplianceWorkspace` | My Compliance › Unified control mapping | B/C | regroup |
| 161 | `framework_ingestion` | `ComplianceWorkspace` | My Compliance › Framework library (advanced) | B/C | regroup |
| 162 | `framework_marketplace` | `ComplianceWorkspace` | My Compliance › Framework library (advanced) | B/C | regroup |
| 163 | `framework_migration` | `ComplianceWorkspace` | My Compliance › Framework library (advanced) | B/C | regroup |
| 164 | `framework_registry` | `ComplianceWorkspace` | My Compliance › Framework library (advanced) | B/C | regroup |
| 165 | `frameworks` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 166 | `gap_assessment` | `ComplianceWorkspace` | My Compliance › Gap assessment | A/B/C | regroup |
| 167 | `gemini_policy` | `AIPolicyGeneratorModule` | Risks & Controls › Policies & documents (AI drafting) | A/B/C | regroup |
| 168 | `global_accreditation` | `GlobalAccreditationRegistryModule` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 169 | `global_regulatory_news` | `ComplianceWorkspace` | My Compliance › Framework library (advanced) | B/C | regroup |
| 170 | `governance` | `GovernanceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 171 | `guided_implementation` | `GuidedImplementationEngine` | My Compliance › Roadmap › Guided activity workspace | A/B/C | enhance |
| 172 | `guided_journey` | `GuidedImplementationEngine` | My Compliance › Roadmap › Guided activity workspace | A/B/C | enhance |
| 173 | `harmonization_matrix` | `MappingExplorer` | My Compliance › Unified control mapping | B/C | regroup |
| 174 | `heatmap` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 175 | `home` | `CommandCenterDashboard` | Home | A/B/C | enhance |
| 176 | `immutable_evidence_manifest` | `AuditAssuranceWorkspace` | Evidence | A/B/C | regroup |
| 177 | `implementation` | `ImplementationModule` | My Compliance › Frameworks (advanced views) | B/C | regroup |
| 178 | `implementation_journey` | `ComplianceWorkspace` | My Compliance › Roadmap | A/B/C | enhance |
| 179 | `implementation_plan` | `ComplianceWorkspace` | My Compliance › Roadmap | A/B/C | enhance |
| 180 | `implementation_plans` | `CustomerSuccessCommandCentre` | My Compliance › Roadmap | A/B/C | enhance |
| 181 | `incident_command` | `RiskWorkspace` | Monitoring › Incidents & resilience | B/C | regroup |
| 182 | `incidents` | `RiskWorkspace` | Monitoring › Incidents & resilience | B/C | regroup |
| 183 | `integrations` | `IntegrationsWorkspace` | Monitoring | B/C | regroup |
| 184 | `intelligence_telemetry` | `TelemetryExplorerWorkspace` | Monitoring | B/C | regroup |
| 185 | `internal_audit` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 186 | `interview_scheduler` | `MeetingSchedulerModule` | Audits › Meetings & minutes | B/C | regroup |
| 187 | `interview_workspace` | `CustomerSuccessCommandCentre` | Organisation › Discovery | A/B/C | enhance |
| 188 | `iso19011_sampling` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 189 | `iso27001` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 190 | `iso27001_clauses` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 191 | `iso27001_controls` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 192 | `iso27001_dashboard` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 193 | `iso27001_workbench` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 194 | `iso27701_pims` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 195 | `iso27701_soa` | `ComplianceWorkspace` | My Compliance › Statement of Applicability | A/B/C | enhance |
| 196 | `iso27701_soa_workbench` | `ComplianceWorkspace` | My Compliance › Statement of Applicability | A/B/C | enhance |
| 197 | `iso42001` | `ComplianceWorkspace` | AI Governance | A/B/C | regroup |
| 198 | `iso42001_dashboard` | `ComplianceWorkspace` | AI Governance | A/B/C | regroup |
| 199 | `iso42001_reporting` | `ComplianceWorkspace` | AI Governance | A/B/C | regroup |
| 200 | `iso42001_scoping` | `ComplianceWorkspace` | AI Governance | A/B/C | regroup |
| 201 | `iso42001_soa` | `ComplianceWorkspace` | AI Governance | A/B/C | regroup |
| 202 | `iso42001_soa_generator` | `ComplianceWorkspace` | AI Governance | A/B/C | regroup |
| 203 | `iso42001_workbench` | `ComplianceWorkspace` | AI Governance | A/B/C | regroup |
| 204 | `iso_mas_improvements` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 205 | `knowledge_base` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 206 | `lineage_graph` | `ControlsEvidenceWorkspace` | Risks & Controls › Controls | A/B/C | regroup |
| 207 | `live_integrations` | `IntegrationsWorkspace` | Monitoring | B/C | regroup |
| 208 | `live_monitoring` | `LiveMonitoringWorkspace` | Monitoring | B/C | regroup |
| 209 | `live_scanner` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 210 | `localization` | `PlatformSettingsWorkspace` | Administration | A/B/C (role-gated) | regroup |
| 211 | `login` | `LoginPage` | Public › Sign-in | A/B/C | keep |
| 212 | `logo_monitoring` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 213 | `management_review` | `GovernanceWorkspace` | Audits › Management review | A/B/C | regroup |
| 214 | `mapping_explorer` | `MappingExplorer` | My Compliance › Frameworks (advanced views) | B/C | regroup |
| 215 | `mas_applicability` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 216 | `mas_assessment_workbench` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 217 | `mas_brc_reporting_deck` | `ReportsIntelligenceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 218 | `mas_checklist` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 219 | `mas_classic_dashboard` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 220 | `mas_compliance_checklist` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 221 | `mas_compliance_flow` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 222 | `mas_compliance_workflow` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 223 | `mas_critical_systems` | `ThirdPartyAssetsWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 224 | `mas_dashboard` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 225 | `mas_discovery_scoping` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 226 | `mas_flow_dashboard` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 227 | `mas_immutable_manifest` | `AuditAssuranceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 228 | `mas_implementation_journey` | `ComplianceWorkspace` | My Compliance › Roadmap | A/B/C | enhance |
| 229 | `mas_incident_notification` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 230 | `mas_notice644_simulator` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 231 | `mas_notice655_hygiene` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 232 | `mas_overview` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 233 | `mas_policy_generator` | `GovernanceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 234 | `mas_reporting` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 235 | `mas_supervisory_dossier` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 236 | `mas_trm` | `ComplianceWorkspace` | My Compliance › Frameworks | A/B/C | regroup |
| 237 | `mas_trm_journey` | `ComplianceWorkspace` | My Compliance › Roadmap | A/B/C | enhance |
| 238 | `maturity_scorecard` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 239 | `meeting_scheduler` | `MeetingSchedulerModule` | Audits › Meetings & minutes | B/C | regroup |
| 240 | `meetings` | `MeetingSchedulerModule` | Audits › Meetings & minutes | B/C | regroup |
| 241 | `monitoring_drift` | `LiveMonitoringWorkspace` | Monitoring | B/C | regroup |
| 242 | `my_cases` | `RiskWorkspace` | Home › My work | A/B/C | regroup |
| 243 | `my_evidence` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 244 | `my_policies` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 245 | `my_tasks` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 246 | `my_work` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 247 | `my_work_queue` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 248 | `next_best_action` | `CustomerSuccessCommandCentre` | Home › Executive view / Next best action | A/B/C | regroup |
| 249 | `non_conformity` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 250 | `non_conformity_log` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 251 | `onboarding` | `EnterpriseOnboardingWizard` | Onboarding (pre-navigation) | A/B/C | enhance |
| 252 | `onboarding_survey` | `GuidedImplementationEngine` | Onboarding (pre-navigation) | A/B/C | enhance |
| 253 | `onboarding_wizard` | `EnterpriseOnboardingWizard` | Onboarding (pre-navigation) | A/B/C | enhance |
| 254 | `operating_effectiveness` | `ControlTestingWorkspace` | Risks & Controls › Controls › Effectiveness testing | B/C | regroup |
| 255 | `operational_queue` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 256 | `org_scope` | `GovernanceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 257 | `organizational_discovery` | `CustomerSuccessCommandCentre` | Organisation › Discovery | A/B/C | enhance |
| 258 | `platform_governance` | `PlatformOperationsCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 259 | `platform_operations` | `PlatformOperationsCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 260 | `policies` | `GovernanceWorkspace` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 261 | `policy_generator` | `GovernanceWorkspace` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 262 | `policy_governance` | `CustomerSuccessCommandCentre` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 263 | `pqc_crypto_migration` | `ComplianceWorkspace` | My Compliance › Framework library (advanced) | B/C | regroup |
| 264 | `priority_actions` | `CanonicalMyWorkWorkspace` | Home › Executive view / Next best action | A/B/C | regroup |
| 265 | `problem_management` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 266 | `process_blueprint` | `CustomerSuccessCommandCentre` | Organisation › Discovery | A/B/C | enhance |
| 267 | `processes` | `GovernanceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 268 | `program_cockpit` | `ComplianceProgramCockpit` | My Compliance › Programmes overview | B/C | regroup |
| 269 | `programs` | `ComplianceProgramCockpit` | My Compliance › Programmes overview | B/C | regroup |
| 270 | `questionnaire_intelligence` | `SecurityQuestionnaireWorkspace` | Reports › Customer assurance | B/C | regroup |
| 271 | `rca_tracker` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 272 | `readiness_cert` | `AuditAssuranceWorkspace` | Audits › Certification readiness | B/C | enhance |
| 273 | `regulatory_sources` | `ComplianceWorkspace` | My Compliance › Framework library (advanced) | B/C | regroup |
| 274 | `remediation` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 275 | `remediation_capa` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 276 | `remediation_desk` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 277 | `remediation_queue` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 278 | `reporting` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 279 | `reports_analytics` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 280 | `reports_insights` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 281 | `reports_intelligence` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 282 | `requirements` | `RequirementsModule` | My Compliance › Frameworks (advanced views) | B/C | regroup |
| 283 | `revenue_operations` | `PlatformOperationsCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 284 | `review_calendar` | `CustomerSuccessCommandCentre` | Risks & Controls › Policies & documents | A/B/C | regroup |
| 285 | `revops` | `PlatformOperationsCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 286 | `risk` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 287 | `risk_appetite_dashboard` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 288 | `risk_assessment` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 289 | `risk_heatmap` | `ReportsIntelligenceWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 290 | `risk_map` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 291 | `risk_matrix_5x5` | `ConfigurableRiskMatrix` | Risks & Controls › Risks › Methodology | B/C | regroup |
| 292 | `risk_register` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 293 | `risk_simulator` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 294 | `risk_treatment` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 295 | `risk_treatment_simulator` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 296 | `risk_waivers` | `RiskWorkspace` | Risks & Controls › Risks | A/B/C | regroup |
| 297 | `saas_hub` | `CustomerSuccessCommandCentre` | Administration › Subscription & billing | A/B/C (role-gated) | regroup |
| 298 | `saas_subscription` | `CustomerSuccessCommandCentre` | Administration › Subscription & billing | A/B/C (role-gated) | regroup |
| 299 | `sampling` | `AuditAssuranceWorkspace` | Audits | A/B/C | regroup |
| 300 | `scheduler` | `MeetingSchedulerModule` | Audits › Meetings & minutes | B/C | regroup |
| 301 | `scope` | `GovernanceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 302 | `security_exceptions` | `ExceptionManagementWorkspace` | Risks & Controls › Exceptions | B/C | regroup |
| 303 | `security_portal` | `CustomerTrustCenterWorkspace` | Reports › Customer assurance | B/C | regroup |
| 304 | `security_questionnaire` | `SecurityQuestionnaireWorkspace` | Reports › Customer assurance | B/C | regroup |
| 305 | `security_questionnaires` | `SecurityQuestionnaireWorkspace` | Reports › Customer assurance | B/C | regroup |
| 306 | `security_scanner` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 307 | `service_catalog` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 308 | `service_health` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 309 | `service_management` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 310 | `settings` | `PlatformSettingsWorkspace` | Administration | A/B/C (role-gated) | regroup |
| 311 | `settings_users` | `UserAccessManagementModule` | Administration | A/B/C (role-gated) | regroup |
| 312 | `skanda_intelligence` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 313 | `sla_monitor` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 314 | `smart_evidence` | `SmartEvidenceHub` | Evidence | A/B/C | regroup |
| 315 | `smart_evidence_hub` | `SmartEvidenceHub` | Evidence | A/B/C | regroup |
| 316 | `soa` | `ComplianceWorkspace` | My Compliance › Statement of Applicability | A/B/C | enhance |
| 317 | `soa_matrix` | `ComplianceWorkspace` | My Compliance › Statement of Applicability | A/B/C | enhance |
| 318 | `sso_scim` | `CustomerSuccessCommandCentre` | Administration | A/B/C (role-gated) | regroup |
| 319 | `stage_gate_verifier` | `AuditAssuranceWorkspace` | Audits › Certification readiness | B/C | enhance |
| 320 | `stage_gates` | `AuditAssuranceWorkspace` | Audits › Certification readiness | B/C | enhance |
| 321 | `stakeholder_obligations` | `GovernanceWorkspace` | Organisation › Scope, context & departments | A/B/C | regroup |
| 322 | `standards_academy` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 323 | `standards_hub` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 324 | `standards_training` | `ReportsIntelligenceWorkspace` | Reports | A/B/C | regroup |
| 325 | `statement_of_applicability` | `ComplianceWorkspace` | My Compliance › Statement of Applicability | A/B/C | enhance |
| 326 | `subscription` | `CustomerSuccessCommandCentre` | Administration › Subscription & billing | A/B/C (role-gated) | regroup |
| 327 | `super_admin` | `PlatformSettingsWorkspace` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 328 | `super_admin_portfolio` | `PlatformSettingsWorkspace` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 329 | `super_admin_tenants` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 330 | `support` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 331 | `support_centre` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 332 | `takedown_sla` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 333 | `takedowns` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 334 | `tasks` | `CanonicalMyWorkWorkspace` | Home › My work | A/B/C | regroup |
| 335 | `team_queue` | `RiskWorkspace` | Administration › Support & service | A/B/C | regroup |
| 336 | `teams_management` | `CustomerSuccessCommandCentre` | Administration | A/B/C (role-gated) | regroup |
| 337 | `telemetry` | `TelemetryExplorerWorkspace` | Monitoring | B/C | regroup |
| 338 | `telemetry_explorer` | `TelemetryExplorerWorkspace` | Monitoring | B/C | regroup |
| 339 | `telemetry_stream` | `ReportsIntelligenceWorkspace` | Monitoring | B/C | regroup |
| 340 | `tenant_admin` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 341 | `tenant_administration` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 342 | `tenant_offboarding` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 343 | `tenant_portfolio` | `CustomerSuccessCommandCentre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep |
| 344 | `testing_workspace` | `ControlTestingWorkspace` | Risks & Controls › Controls › Effectiveness testing | B/C | regroup |
| 345 | `third_party_assets` | `ThirdPartyAssetsWorkspace` | Organisation › Assets & data | A/B/C | regroup |
| 346 | `threat_intel` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 347 | `threat_intelligence` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 348 | `threat_risk` | `ZtnaCommandCenter` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 349 | `translation_admin` | `PlatformSettingsWorkspace` | Administration | A/B/C (role-gated) | regroup |
| 350 | `trust` | `CustomerTrustCenterWorkspace` | Reports › Customer assurance | B/C | regroup |
| 351 | `trust_center` | `CustomerTrustCenterWorkspace` | Reports › Customer assurance | B/C | regroup |
| 352 | `user_access_management` | `UserAccessManagementModule` | Administration | A/B/C (role-gated) | regroup |
| 353 | `user_management` | `CustomerSuccessCommandCentre` | Administration | A/B/C (role-gated) | regroup |
| 354 | `vendor_risk` | `ThirdPartyAssetsWorkspace` | Organisation › Third parties (TPRM) | B/C | regroup |
| 355 | `vendors` | `ThirdPartyAssetsWorkspace` | Organisation › Third parties (TPRM) | B/C | regroup |
| 356 | `webhooks` | `ReportsIntelligenceWorkspace` | Monitoring | B/C | regroup |
| 357 | `workflow_engine` | `PlatformSettingsWorkspace` | Administration | A/B/C (role-gated) | regroup |
| 358 | `workflows` | `PlatformSettingsWorkspace` | Administration | A/B/C (role-gated) | regroup |
| 359 | `zero_hour_ioc` | `SkandaIntelligenceWorkspace` | Monitoring › External threat intelligence (add-on) | B/C | keep |
| 360 | `zero_trust` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 361 | `ztna` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 362 | `ztna_access_intel` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 363 | `ztna_applications` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 364 | `ztna_audit` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 365 | `ztna_compliance` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 366 | `ztna_connectors` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 367 | `ztna_device_trust` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 368 | `ztna_identity_trust` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 369 | `ztna_integrations` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 370 | `ztna_network_intel` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 371 | `ztna_overview` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 372 | `ztna_policy_engine` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 373 | `ztna_sessions` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 374 | `ztna_third_party` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
| 375 | `ztna_threat_risk` | `ZtnaCommandCenter` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep |
