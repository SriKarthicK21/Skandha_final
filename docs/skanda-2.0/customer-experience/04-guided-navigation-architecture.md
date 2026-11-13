# 04 — Guided Navigation Architecture

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed; nothing here is implemented. |
| Principle (R2) | **One registry.** `src/navigation/navConfig.ts` stays the single source of truth. Experience mode is a *filter and re-label over that registry*, never a second tree. |
| Principle (R8) | Hiding a destination never removes a permission, and never breaks a URL. |

---

## 1. What exists

| Piece | Evidence | State |
|---|---|---|
| Destination registry (10 destinations, 65 links) with plain label + technical name + description | `src/navigation/navConfig.ts:19-46, 63-197` | Implemented |
| `pathForModule` → `/app/<key>` and `moduleFromLocation` (also accepts legacy `?module=`) | `navConfig.ts:199-231` | Implemented |
| Breadcrumbs from the destination + page label | `navConfig.ts:249-256` | Implemented |
| `findDestinationId` with a legacy fallback | `navConfig.ts:238-247` | Implemented |
| Generated map of **375** legacy keys → destination, location, modes, change, component | `src/navigation/legacyRouteMap.ts:1-4, 12-390` | Implemented (generated from `App.tsx`) |
| Sidebar driven by the registry, with record-derived badges | `src/components/layout/Sidebar.tsx:6, 29, 98, 109-137` | Implemented in `src` |
| Deep-link sync and history | `src/App.tsx:224-246` | Implemented, **but see §5 defect N-01** |
| Experience mode | `grep experienceMode|ExperienceMode|EXPERIENCE_MODE` across `src/App.tsx`, `src/context/GRCContext.tsx`, `src/navigation/*` | **Not found in repository** |
| Mode-based filtering of navigation | — | **Not found in repository** (the `modes` field in the legacy map is data only; nothing reads it) |

**Important:** the running bundle on :3000 does **not** contain the registry-driven sidebar — it renders a 17-group legacy tree (see `01` §1.1 F-15). `src` and the running build disagree. Any acceptance of this design must be verified on a fresh build.

---

## 2. Proposed extension (additive, no new registry)

### 2.1 Mode is a property of the link, resolved at render time

Add one optional field to `NavLink` and one to `NavDestination`:

```ts
// src/navigation/navConfig.ts — additive only
export type ExperienceMode = 'A' | 'B' | 'C';

export interface NavLink {
  moduleId: string;
  label: string;
  technical?: string;
  /** Modes in which this link appears in the sidebar. Absent = all modes. */
  modes?: ExperienceMode[];       // NEW
  /** Plain-language label used when the active mode differs (mode A). */
  guidedLabel?: string;           // NEW
  /** Concept id for the help registry (deliverable 06). */
  helpConceptId?: string;         // NEW
}
```

Rules:

1. `modes` is **presentation only**. `Sidebar.tsx` filters with it; `App.tsx`, the API and the database never read it.
2. A link with no `modes` appears in all three. Only 11 of the 65 links are `professional-only` (see §4).
3. `guidedLabel` supplies mode A wording without duplicating the label (`policy_governance` → "Who has to approve what").
4. `helpConceptId` replaces per-component help strings (`06` §2).
5. `findDestinationId`, `getBreadcrumbs`, `pathForModule` are unchanged.

### 2.2 Mode-A navigation (nine entries)

The brief's mode-A primary navigation, expressed as **views over existing destinations**:

| Mode-A label | Renders from | Notes |
|---|---|---|
| Home | `home` destination, `command_center` replaced by the Journey view | The only landing screen in mode A |
| My Compliance Journey | **new view** over `compliance` destination | Primary workspace (`05`) — not a new route, a new presentation of `implementation_journey` + `my_work` |
| My Organisation | `organisation` destination, links reduced to 4 | `departments`, `vendors`, `assets` hidden but reachable |
| My Documents | `risks_controls` (policies) + `evidence` destinations merged **visually** | Two destinations, one label; no data change |
| Risks & Security | `risks_controls` destination, links reduced to 4 | `risk_map`, `policy_governance` hidden |
| Audits & Reviews | `audits` destination, links reduced to 5 | auditor-facing entries hidden |
| AI Governance | `ai_governance` destination | `feat_genai_sentinel` hidden until real (G-03) |
| Reports | `reports` destination, links reduced to 3 | board/heatmap hidden |
| Help & Support | `admin` destination, `support_centre` only | `settings` stays reachable via the profile menu |

Mode B keeps all 10 destinations and all 65 links. Mode C keeps all destinations but sorts `monitoring` first and expands it by default.

### 2.3 Where the mode lives

| Layer | Rule |
|---|---|
| Storage | Per-user preference `experienceMode` with a per-tenant default, stored with the user record. **Schema change → approval required** (`10` §3 flags it). |
| Read | Resolved once at app boot into the existing context (`src/context/GRCContext.tsx`), not threaded through components. |
| Use | Only `Sidebar`, the mode-A journey view and label helpers read it. |
| Never used for | authorisation, tenant scope, approvals, audit records, API behaviour. |
| Switch | Available from the profile menu; one click; the current screen does not change, only the chrome. |

### 2.4 Why not reuse `activePersona`

`src/context/GRCContext.tsx:293, 708, 855, 2406, 2447` implements persona switching as **impersonation**: "Switch current user to match simulated persona", with the audit entry "User switched persona to …". Using that for experience modes would change the acting identity and therefore permissions — a direct R3 violation. It must stay a staff/QA tool and be unavailable to customers in mode A.

---

## 3. Full route mapping (every legacy key)

Source: `src/navigation/legacyRouteMap.ts` (generated from `src/App.tsx`, 375 keys). Columns are the generated fields: destination, location, declared modes, change intent, component. This table is the authoritative answer to "where does this screen live in the guided product".

**Parsed:** 375 legacy keys across 12 destinations.

| Destination | Keys | Guided-nav home (mode A) |
|---|---:|---|
| `home` | 25 | Home (Journey view replaces the Command Centre) |
| `compliance` | 88 | My Compliance Journey |
| `organisation` | 29 | My Organisation |
| `risks_controls` | 40 | Risks & Security / My Documents |
| `evidence` | 9 | My Documents |
| `audits` | 40 | Audits & Reviews |
| `ai_governance` | 9 | AI Governance |
| `monitoring` | 57 | Hidden in mode A — "ongoing checks" section of the Journey |
| `reports` | 23 | Reports |
| `admin` | 50 | Help & Support (settings via the profile menu) |
| `onboarding` | 4 | Stage 1–2 flow (no sidebar) |
| `public` | 1 | Public — no navigation |

### 3.1 `home` — 25 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `acknowledgement_hub` | Home › My work | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `acknowledgments` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `action_items` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `ai_advisor` | Global › Copilot panel (contextual) | A/B/C | enhance | `SkandaIntelligenceWorkspace` |
| `ai_copilot` | Global › Copilot panel (contextual) | A/B/C | enhance | `SkandaIntelligenceWorkspace` |
| `ai_support_copilot` | Global › Copilot panel (contextual) | A/B/C | enhance | `RiskWorkspace` |
| `capa_queue` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `ciso_next_best_action` | Home › Executive view / Next best action | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `command_center` | Home | A/B/C | enhance | `CommandCenterDashboard` |
| `dashboard` | Home | A/B/C | enhance | `CommandCenterDashboard` |
| `dashboards` | Home | A/B/C | enhance | `CommandCenterDashboard` |
| `evidence_due` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `executive_view` | Home › Executive view / Next best action | A/B/C | regroup | `CommandCenterDashboard` |
| `home` | Home | A/B/C | enhance | `CommandCenterDashboard` |
| `my_cases` | Home › My work | A/B/C | regroup | `RiskWorkspace` |
| `my_evidence` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `my_policies` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `my_tasks` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `my_work` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `my_work_queue` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `next_best_action` | Home › Executive view / Next best action | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `operational_queue` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `priority_actions` | Home › Executive view / Next best action | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `remediation_queue` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |
| `tasks` | Home › My work | A/B/C | regroup | `CanonicalMyWorkWorkspace` |

### 3.2 `compliance` — 88 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `compliance` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `compliance_gap_visualization` | My Compliance › Gap assessment | A/B/C | regroup | `ComplianceWorkspace` |
| `compliance_heatmap` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `compliance_matrix` | My Compliance › Unified control mapping | B/C | regroup | `ComplianceWorkspace` |
| `compliance_profile` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `compliance_program_cockpit` | My Compliance › Programmes overview | B/C | regroup | `ComplianceProgramCockpit` |
| `compliance_programs` | My Compliance › Programmes overview | B/C | regroup | `ComplianceProgramCockpit` |
| `continuous_compliance` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `cross_framework_crosswalk` | My Compliance › Unified control mapping | B/C | regroup | `ComplianceWorkspace` |
| `cross_regulatory_crosswalk` | My Compliance › Unified control mapping | B/C | regroup | `ComplianceWorkspace` |
| `crosswalk` | My Compliance › Unified control mapping | B/C | regroup | `ComplianceWorkspace` |
| `crosswalk_explorer` | My Compliance › Unified control mapping | B/C | regroup | `MappingExplorer` |
| `discovery_workplan` | My Compliance › Roadmap | A/B/C | enhance | `CustomerSuccessCommandCentre` |
| `dpdp` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_academy` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_act` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_breach_playbook` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_checklist` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_children` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_compliance` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_consent_grievance` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_cross_border` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_data_flow` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_dpia` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_erasure` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_processors` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_retention` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `dpdp_training_gap` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `framework_command_center` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `framework_compare` | My Compliance › Unified control mapping | B/C | regroup | `ComplianceWorkspace` |
| `framework_factory` | My Compliance › Framework library (advanced) | B/C | regroup | `ComplianceWorkspace` |
| `framework_graph` | My Compliance › Unified control mapping | B/C | regroup | `ComplianceWorkspace` |
| `framework_ingestion` | My Compliance › Framework library (advanced) | B/C | regroup | `ComplianceWorkspace` |
| `framework_marketplace` | My Compliance › Framework library (advanced) | B/C | regroup | `ComplianceWorkspace` |
| `framework_migration` | My Compliance › Framework library (advanced) | B/C | regroup | `ComplianceWorkspace` |
| `framework_registry` | My Compliance › Framework library (advanced) | B/C | regroup | `ComplianceWorkspace` |
| `frameworks` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `gap_assessment` | My Compliance › Gap assessment | A/B/C | regroup | `ComplianceWorkspace` |
| `global_regulatory_news` | My Compliance › Framework library (advanced) | B/C | regroup | `ComplianceWorkspace` |
| `guided_implementation` | My Compliance › Roadmap › Guided activity workspace | A/B/C | enhance | `GuidedImplementationEngine` |
| `guided_journey` | My Compliance › Roadmap › Guided activity workspace | A/B/C | enhance | `GuidedImplementationEngine` |
| `harmonization_matrix` | My Compliance › Unified control mapping | B/C | regroup | `MappingExplorer` |
| `heatmap` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `implementation` | My Compliance › Frameworks (advanced views) | B/C | regroup | `ImplementationModule` |
| `implementation_journey` | My Compliance › Roadmap | A/B/C | enhance | `ComplianceWorkspace` |
| `implementation_plan` | My Compliance › Roadmap | A/B/C | enhance | `ComplianceWorkspace` |
| `implementation_plans` | My Compliance › Roadmap | A/B/C | enhance | `CustomerSuccessCommandCentre` |
| `iso_mas_improvements` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `iso27001` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `iso27001_clauses` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `iso27001_controls` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `iso27001_dashboard` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `iso27001_workbench` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `iso27701_pims` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `iso27701_soa` | My Compliance › Statement of Applicability | A/B/C | enhance | `ComplianceWorkspace` |
| `iso27701_soa_workbench` | My Compliance › Statement of Applicability | A/B/C | enhance | `ComplianceWorkspace` |
| `mapping_explorer` | My Compliance › Frameworks (advanced views) | B/C | regroup | `MappingExplorer` |
| `mas_applicability` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_assessment_workbench` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_brc_reporting_deck` | My Compliance › Frameworks | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `mas_checklist` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_classic_dashboard` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_compliance_checklist` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_compliance_flow` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_compliance_workflow` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_critical_systems` | My Compliance › Frameworks | A/B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `mas_dashboard` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_discovery_scoping` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_flow_dashboard` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_immutable_manifest` | My Compliance › Frameworks | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `mas_implementation_journey` | My Compliance › Roadmap | A/B/C | enhance | `ComplianceWorkspace` |
| `mas_incident_notification` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_notice644_simulator` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_notice655_hygiene` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_overview` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_policy_generator` | My Compliance › Frameworks | A/B/C | regroup | `GovernanceWorkspace` |
| `mas_reporting` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_supervisory_dossier` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_trm` | My Compliance › Frameworks | A/B/C | regroup | `ComplianceWorkspace` |
| `mas_trm_journey` | My Compliance › Roadmap | A/B/C | enhance | `ComplianceWorkspace` |
| `pqc_crypto_migration` | My Compliance › Framework library (advanced) | B/C | regroup | `ComplianceWorkspace` |
| `program_cockpit` | My Compliance › Programmes overview | B/C | regroup | `ComplianceProgramCockpit` |
| `programs` | My Compliance › Programmes overview | B/C | regroup | `ComplianceProgramCockpit` |
| `regulatory_sources` | My Compliance › Framework library (advanced) | B/C | regroup | `ComplianceWorkspace` |
| `requirements` | My Compliance › Frameworks (advanced views) | B/C | regroup | `RequirementsModule` |
| `soa` | My Compliance › Statement of Applicability | A/B/C | enhance | `ComplianceWorkspace` |
| `soa_matrix` | My Compliance › Statement of Applicability | A/B/C | enhance | `ComplianceWorkspace` |
| `statement_of_applicability` | My Compliance › Statement of Applicability | A/B/C | enhance | `ComplianceWorkspace` |

### 3.3 `organisation` — 29 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `assets` | Organisation › Assets & data | A/B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `assets_third_parties` | Organisation › Assets & data | A/B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `business_discovery` | Organisation › Discovery | A/B/C | enhance | `GovernanceWorkspace` |
| `business_discovery_wizard` | Organisation › Discovery | A/B/C | enhance | `EnterpriseOnboardingWizard` |
| `cis_downtime_ledger` | Organisation › Assets & data | A/B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `clause4_2_obligations` | Organisation › Scope, context & departments | A/B/C | regroup | `GovernanceWorkspace` |
| `contract_governance` | Organisation › Third parties (TPRM) | B/C | regroup | `RiskWorkspace` |
| `contracts` | Organisation › Third parties (TPRM) | B/C | regroup | `RiskWorkspace` |
| `data_info` | Organisation › Assets & data | A/B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `data_information` | Organisation › Assets & data | A/B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `data_privacy` | Organisation › Assets & data | A/B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `department_surveys` | Organisation › Discovery | A/B/C | enhance | `ComplianceWorkspace` |
| `departments` | Organisation › Scope, context & departments | A/B/C | regroup | `GovernanceWorkspace` |
| `discovery` | Organisation › Discovery | A/B/C | enhance | `GovernanceWorkspace` |
| `discovery_questionnaire` | Organisation › Discovery | A/B/C | enhance | `ComplianceWorkspace` |
| `discovery_workshop` | Organisation › Discovery | A/B/C | enhance | `CustomerSuccessCommandCentre` |
| `entity_graph` | Organisation › Scope, context & departments | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `entity_lineage_graph` | Organisation › Scope, context & departments | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `governance` | Organisation › Scope, context & departments | A/B/C | regroup | `GovernanceWorkspace` |
| `interview_workspace` | Organisation › Discovery | A/B/C | enhance | `CustomerSuccessCommandCentre` |
| `org_scope` | Organisation › Scope, context & departments | A/B/C | regroup | `GovernanceWorkspace` |
| `organizational_discovery` | Organisation › Discovery | A/B/C | enhance | `CustomerSuccessCommandCentre` |
| `process_blueprint` | Organisation › Discovery | A/B/C | enhance | `CustomerSuccessCommandCentre` |
| `processes` | Organisation › Scope, context & departments | A/B/C | regroup | `GovernanceWorkspace` |
| `scope` | Organisation › Scope, context & departments | A/B/C | regroup | `GovernanceWorkspace` |
| `stakeholder_obligations` | Organisation › Scope, context & departments | A/B/C | regroup | `GovernanceWorkspace` |
| `third_party_assets` | Organisation › Assets & data | A/B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `vendor_risk` | Organisation › Third parties (TPRM) | B/C | regroup | `ThirdPartyAssetsWorkspace` |
| `vendors` | Organisation › Third parties (TPRM) | B/C | regroup | `ThirdPartyAssetsWorkspace` |

### 3.4 `risks_controls` — 40 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `ai_policy_generator` | Risks & Controls › Policies & documents (AI drafting) | A/B/C | regroup | `AIPolicyGeneratorModule` |
| `automated_policy_generator` | Risks & Controls › Policies & documents | A/B/C | regroup | `GovernanceWorkspace` |
| `board_risk_appetite` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `brc_ras_dashboard` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `configurable_risk_matrix` | Risks & Controls › Risks › Methodology | B/C | regroup | `ConfigurableRiskMatrix` |
| `control_drift` | Risks & Controls › Controls | A/B/C | regroup | `ControlDriftWorkspace` |
| `control_library` | Risks & Controls › Controls | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `control_lineage_graph` | Risks & Controls › Controls | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `control_testing` | Risks & Controls › Controls | A/B/C | regroup | `ControlTestingWorkspace` |
| `control_tests` | Risks & Controls › Controls › Effectiveness testing | B/C | regroup | `ControlTestingWorkspace` |
| `control_traceability` | Risks & Controls › Controls | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `controls` | Risks & Controls › Controls | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `controls_drift` | Risks & Controls › Controls | A/B/C | regroup | `ControlDriftWorkspace` |
| `controls_evidence` | Risks & Controls › Controls | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `document_governance` | Risks & Controls › Policies & documents | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `document_register` | Risks & Controls › Policies & documents | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `document_repository` | Risks & Controls › Policies & documents | A/B/C | regroup | `GovernanceWorkspace` |
| `documentation_studio` | Risks & Controls › Policies & documents | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `exception_management` | Risks & Controls › Exceptions | B/C | regroup | `ExceptionManagementWorkspace` |
| `exceptions` | Risks & Controls › Controls | A/B/C | regroup | `ExceptionManagementWorkspace` |
| `gemini_policy` | Risks & Controls › Policies & documents (AI drafting) | A/B/C | regroup | `AIPolicyGeneratorModule` |
| `lineage_graph` | Risks & Controls › Controls | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `operating_effectiveness` | Risks & Controls › Controls › Effectiveness testing | B/C | regroup | `ControlTestingWorkspace` |
| `policies` | Risks & Controls › Policies & documents | A/B/C | regroup | `GovernanceWorkspace` |
| `policy_generator` | Risks & Controls › Policies & documents | A/B/C | regroup | `GovernanceWorkspace` |
| `policy_governance` | Risks & Controls › Policies & documents | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `review_calendar` | Risks & Controls › Policies & documents | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `risk` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `risk_appetite_dashboard` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `risk_assessment` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `risk_heatmap` | Risks & Controls › Risks | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `risk_map` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `risk_matrix_5x5` | Risks & Controls › Risks › Methodology | B/C | regroup | `ConfigurableRiskMatrix` |
| `risk_register` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `risk_simulator` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `risk_treatment` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `risk_treatment_simulator` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `risk_waivers` | Risks & Controls › Risks | A/B/C | regroup | `RiskWorkspace` |
| `security_exceptions` | Risks & Controls › Exceptions | B/C | regroup | `ExceptionManagementWorkspace` |
| `testing_workspace` | Risks & Controls › Controls › Effectiveness testing | B/C | regroup | `ControlTestingWorkspace` |

### 3.5 `evidence` — 9 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `continuous_evidence` | Evidence | A/B/C | regroup | `ContinuousEvidenceWorkspace` |
| `evidence` | Evidence | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `evidence_centre` | Evidence | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `evidence_checklist` | Evidence | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `evidence_requirements` | Evidence | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `evidence_upload` | Evidence | A/B/C | regroup | `ControlsEvidenceWorkspace` |
| `immutable_evidence_manifest` | Evidence | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `smart_evidence` | Evidence | A/B/C | regroup | `SmartEvidenceHub` |
| `smart_evidence_hub` | Evidence | A/B/C | regroup | `SmartEvidenceHub` |

### 3.6 `audits` — 40 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `audit` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `audit_assurance` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `audit_center` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `audit_centre` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `audit_readiness` | Audits › Certification readiness | B/C | enhance | `AuditAssuranceWorkspace` |
| `audit_reporting` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `audit_sampling_calculator` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `audit_trail` | Audits | A/B/C | regroup | `PlatformSettingsWorkspace` |
| `auditor_3lod` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `auditor_3lod_portal` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `auditor_clean_room` | Audits | A/B/C | regroup | `AuditorCleanRoom` |
| `auditor_governance_pack` | Audits | A/B/C | regroup | `CustomerSuccessCommandCentre` |
| `auditor_inspection` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `auditor_portal` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `capa` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `continuous_remediation` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `department_audit_checklists` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `departmental_audit_checklists` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `dept_checklists` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `external_audit` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `findings` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `findings_capa` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `internal_audit` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `interview_scheduler` | Audits › Meetings & minutes | B/C | regroup | `MeetingSchedulerModule` |
| `iso19011_sampling` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `management_review` | Audits › Management review | A/B/C | regroup | `GovernanceWorkspace` |
| `meeting_scheduler` | Audits › Meetings & minutes | B/C | regroup | `MeetingSchedulerModule` |
| `meetings` | Audits › Meetings & minutes | B/C | regroup | `MeetingSchedulerModule` |
| `non_conformity` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `non_conformity_log` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `rca_tracker` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `readiness_cert` | Audits › Certification readiness | B/C | enhance | `AuditAssuranceWorkspace` |
| `remediation` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `remediation_capa` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `remediation_desk` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `reporting` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `sampling` | Audits | A/B/C | regroup | `AuditAssuranceWorkspace` |
| `scheduler` | Audits › Meetings & minutes | B/C | regroup | `MeetingSchedulerModule` |
| `stage_gate_verifier` | Audits › Certification readiness | B/C | enhance | `AuditAssuranceWorkspace` |
| `stage_gates` | Audits › Certification readiness | B/C | enhance | `AuditAssuranceWorkspace` |

### 3.7 `ai_governance` — 9 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `ai_insights` | AI Governance › AI insights | B/C | regroup | `SkandaIntelligenceWorkspace` |
| `feat_genai_sentinel` | AI Governance | A/B/C | regroup | `ComplianceWorkspace` |
| `iso42001` | AI Governance | A/B/C | regroup | `ComplianceWorkspace` |
| `iso42001_dashboard` | AI Governance | A/B/C | regroup | `ComplianceWorkspace` |
| `iso42001_reporting` | AI Governance | A/B/C | regroup | `ComplianceWorkspace` |
| `iso42001_scoping` | AI Governance | A/B/C | regroup | `ComplianceWorkspace` |
| `iso42001_soa` | AI Governance | A/B/C | regroup | `ComplianceWorkspace` |
| `iso42001_soa_generator` | AI Governance | A/B/C | regroup | `ComplianceWorkspace` |
| `iso42001_workbench` | AI Governance | A/B/C | regroup | `ComplianceWorkspace` |

### 3.8 `monitoring` — 57 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `administration_integrations` | Monitoring | B/C | regroup | `IntegrationsWorkspace` |
| `attack_surface` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `bcp_dr_simulator` | Monitoring › Incidents & resilience | B/C | regroup | `SkandaIntelligenceWorkspace` |
| `brand_abuse` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `brand_protection` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `brandguard` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `brandguard_dashboard` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `branding` | Monitoring › External threat intelligence (add-on) | B/C | keep | `CustomerSuccessCommandCentre` |
| `continuous_monitoring` | Monitoring | B/C | regroup | `LiveMonitoringWorkspace` |
| `credential_leaks` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `cyber_crisis_war_room` | Monitoring › Incidents & resilience | B/C | regroup | `SkandaIntelligenceWorkspace` |
| `cyber_war_room` | Monitoring › Incidents & resilience | B/C | regroup | `SkandaIntelligenceWorkspace` |
| `dark_web` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `dark_web_monitoring` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `data_sources` | Monitoring | B/C | regroup | `PlatformSettingsWorkspace` |
| `deviations` | Monitoring | B/C | regroup | `ExceptionManagementWorkspace` |
| `drift` | Monitoring | B/C | regroup | `ControlDriftWorkspace` |
| `easm` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `easm_takeover` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `evidence_harvesting` | Monitoring | B/C | regroup | `ContinuousEvidenceWorkspace` |
| `incident_command` | Monitoring › Incidents & resilience | B/C | regroup | `RiskWorkspace` |
| `incidents` | Monitoring › Incidents & resilience | B/C | regroup | `RiskWorkspace` |
| `integrations` | Monitoring | B/C | regroup | `IntegrationsWorkspace` |
| `intelligence_telemetry` | Monitoring | B/C | regroup | `TelemetryExplorerWorkspace` |
| `live_integrations` | Monitoring | B/C | regroup | `IntegrationsWorkspace` |
| `live_monitoring` | Monitoring | B/C | regroup | `LiveMonitoringWorkspace` |
| `live_scanner` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `logo_monitoring` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `monitoring_drift` | Monitoring | B/C | regroup | `LiveMonitoringWorkspace` |
| `security_scanner` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `skanda_intelligence` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `takedown_sla` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `takedowns` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `telemetry` | Monitoring | B/C | regroup | `TelemetryExplorerWorkspace` |
| `telemetry_explorer` | Monitoring | B/C | regroup | `TelemetryExplorerWorkspace` |
| `telemetry_stream` | Monitoring | B/C | regroup | `ReportsIntelligenceWorkspace` |
| `threat_intel` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `threat_intelligence` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `threat_risk` | Monitoring › External threat intelligence (add-on) | B/C | keep | `ZtnaCommandCenter` |
| `webhooks` | Monitoring | B/C | regroup | `ReportsIntelligenceWorkspace` |
| `zero_hour_ioc` | Monitoring › External threat intelligence (add-on) | B/C | keep | `SkandaIntelligenceWorkspace` |
| `zero_trust` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_access_intel` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_applications` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_audit` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_compliance` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_connectors` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_device_trust` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_identity_trust` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_integrations` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_network_intel` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_overview` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_policy_engine` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_sessions` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_third_party` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |
| `ztna_threat_risk` | Monitoring › Zero Trust access (feature-flagged) | B/C | keep | `ZtnaCommandCenter` |

### 3.9 `reports` — 23 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `analytics` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `board_deck` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `board_risk_committee_deck` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `brc_deck` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `ciso_executive_summary` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `ciso_one_pager` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `ciso_summary` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `compliance_maturity_scorecard` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `customer_assurance` | Reports › Customer assurance | B/C | regroup | `SecurityQuestionnaireWorkspace` |
| `customer_trust_center` | Reports › Customer assurance | B/C | regroup | `CustomerTrustCenterWorkspace` |
| `maturity_scorecard` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `questionnaire_intelligence` | Reports › Customer assurance | B/C | regroup | `SecurityQuestionnaireWorkspace` |
| `reports_analytics` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `reports_insights` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `reports_intelligence` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `security_portal` | Reports › Customer assurance | B/C | regroup | `CustomerTrustCenterWorkspace` |
| `security_questionnaire` | Reports › Customer assurance | B/C | regroup | `SecurityQuestionnaireWorkspace` |
| `security_questionnaires` | Reports › Customer assurance | B/C | regroup | `SecurityQuestionnaireWorkspace` |
| `standards_academy` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `standards_hub` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `standards_training` | Reports | A/B/C | regroup | `ReportsIntelligenceWorkspace` |
| `trust` | Reports › Customer assurance | B/C | regroup | `CustomerTrustCenterWorkspace` |
| `trust_center` | Reports › Customer assurance | B/C | regroup | `CustomerTrustCenterWorkspace` |

### 3.10 `admin` — 50 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `account_portal` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `accreditation_registry` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `GlobalAccreditationRegistryModule` |
| `action_queue` | Administration | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `api_keys` | Administration | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `approval_queue` | Administration | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `approvals_queue` | Administration | A/B/C (role-gated) | regroup | `PlatformSettingsWorkspace` |
| `billing` | Administration › Subscription & billing | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `billing_invoices` | Administration › Subscription & billing | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `cs_command_centre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `customer_account` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `customer_admin` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `customer_success` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `customer_success_command_centre` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `customer_support` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `data_residency` | Administration | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `escalations` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `global_accreditation` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `GlobalAccreditationRegistryModule` |
| `knowledge_base` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `localization` | Administration | A/B/C (role-gated) | regroup | `PlatformSettingsWorkspace` |
| `platform_governance` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `PlatformOperationsCommandCentre` |
| `platform_operations` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `PlatformOperationsCommandCentre` |
| `problem_management` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `revenue_operations` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `PlatformOperationsCommandCentre` |
| `revops` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `PlatformOperationsCommandCentre` |
| `saas_hub` | Administration › Subscription & billing | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `saas_subscription` | Administration › Subscription & billing | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `service_catalog` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `service_health` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `service_management` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `settings` | Administration | A/B/C (role-gated) | regroup | `PlatformSettingsWorkspace` |
| `settings_users` | Administration | A/B/C (role-gated) | regroup | `UserAccessManagementModule` |
| `sla_monitor` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `sso_scim` | Administration | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `subscription` | Administration › Subscription & billing | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `super_admin` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `PlatformSettingsWorkspace` |
| `super_admin_portfolio` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `PlatformSettingsWorkspace` |
| `super_admin_tenants` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `support` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `support_centre` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `team_queue` | Administration › Support & service | A/B/C | regroup | `RiskWorkspace` |
| `teams_management` | Administration | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `tenant_admin` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `tenant_administration` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `tenant_offboarding` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `tenant_portfolio` | Administration › Platform operations (SKANDA staff only) | Platform role only | keep | `CustomerSuccessCommandCentre` |
| `translation_admin` | Administration | A/B/C (role-gated) | regroup | `PlatformSettingsWorkspace` |
| `user_access_management` | Administration | A/B/C (role-gated) | regroup | `UserAccessManagementModule` |
| `user_management` | Administration | A/B/C (role-gated) | regroup | `CustomerSuccessCommandCentre` |
| `workflow_engine` | Administration | A/B/C (role-gated) | regroup | `PlatformSettingsWorkspace` |
| `workflows` | Administration | A/B/C (role-gated) | regroup | `PlatformSettingsWorkspace` |

### 3.11 `onboarding` — 4 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `enterprise_onboarding` | Onboarding (pre-navigation) | A/B/C | enhance | `EnterpriseOnboardingWizard` |
| `onboarding` | Onboarding (pre-navigation) | A/B/C | enhance | `EnterpriseOnboardingWizard` |
| `onboarding_survey` | Onboarding (pre-navigation) | A/B/C | enhance | `GuidedImplementationEngine` |
| `onboarding_wizard` | Onboarding (pre-navigation) | A/B/C | enhance | `EnterpriseOnboardingWizard` |

### 3.12 `public` — 1 keys

| Legacy key | Location | Modes (as generated) | Change | Component |
|---|---|---|---|---|
| `login` | Public › Sign-in | A/B/C | keep | `LoginPage` |

---

## 4. Professional-only links (11 of 65)

These stay in the registry, stay reachable by URL for anyone with permission, and are simply not shown in mode A:

`risk_map`, `control_testing`, `policy_governance`, `auditor_portal`, `auditor_clean_room`, `audit_sampling_calculator`, `executive_view`, `board_deck`, `compliance_heatmap`, `ztna_overview`, `super_admin_portfolio`.

`super_admin_portfolio` additionally requires a platform role — this is an authorisation fact, not a mode preference, and must be enforced server-side as it is today.

## 5. Defects found in the current navigation (must be fixed before any guided work ships)

| ID | Defect | Evidence | Required change |
|---|---|---|---|
| N-01 | **Silent fallback.** Navigating to `/app/implementation_journey` rendered the Command Center with no message | `src/App.tsx:626` `return <CommandCenterDashboard />`; observed in the running app | Replace with a `StateView` "empty/not-available" state that names the screen and offers a way back |
| N-02 | **Two navigation trees in the wild.** Running build shows 17 legacy groups; `src` has 10 destinations | Screenshot 3 vs `Sidebar.tsx:6` | Ship a build from `src`; add a test asserting the rendered sidebar matches `NAV_DESTINATIONS` |
| N-03 | **Label drift.** "Command Centre" vs "Command Center" vs "Overview"; "My Work" vs "My tasks" | Running sidebar vs `navConfig.ts:70-74` | Render labels only from the registry (`getModuleLabel`) |
| N-04 | **No mode filter** despite `modes` existing in the generated map | `grep` — nothing reads `LEGACY_ROUTE_MAP[key].modes` | Implement §2.1 |
| N-05 | **Onboarding is a hard gate with no escape** | `src/App.tsx:195-204` forces `onboarding_survey` | Allow "explore first" for modes B/C; keep the gate for A |

## 6. Deep links, URLs and back/forward (R8)

| Requirement | Design |
|---|---|
| Every screen keeps a shareable URL | `pathForModule(moduleId)` → `/app/<key>` (`navConfig.ts:199-201`), unchanged |
| Legacy `?module=<key>` keeps working | `moduleFromLocation` (`:212-219`), unchanged |
| Unknown or unauthorised module | Renders a named `StateView` (empty/error/no-permission) — never a different screen (fixes N-01) |
| Browser back/forward | Existing `popstate` handling (`App.tsx:224-246`) is preserved; mode switching must **not** push history |
| Mode switch | No navigation, no `pushState`, no reload — a pure re-render |
| Hidden module opened by URL | Works for authorised users; the sidebar simply has no entry |
| Deep link into a stage | `/app/implementation_journey?activity=<id>` — additive query parameter, ignored by handlers that do not know it |

## 7. Permission tests for this design (implemented in `11`)

1. For each of the 65 links and 375 legacy keys: **rendered visibility in mode A/B/C changes**, while `canUserAccessModule` and the server permission set are byte-identical across modes.
2. Switching mode on 20 sampled screens produces **no** POST/PUT/PATCH request (verified by intercepting fetch).
3. A user without `ai_governance.read` cannot reach `iso42001` by URL in any mode.
4. A hidden module (`risk_map`) is still reachable by URL for a user who holds `ciso.risk.read`.
5. Breadcrumbs and document title are identical for the same URL in all three modes.
