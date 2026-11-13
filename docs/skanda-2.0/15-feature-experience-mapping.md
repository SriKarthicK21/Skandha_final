# 15 — Existing Feature → New Experience Mapping

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Granularity | Module level (doc 02 IDs) and rendered-component level. Key-level detail (all 375 legacy keys) is in doc 03 Appendix A. |
| Change types | **keep** (unchanged, relocated only) · **regroup** (moved/merged in navigation, logic unchanged) · **enhance** (extended for 2.0) · **deprecate-with-approval** (candidate; nothing removed without dependency analysis and product-owner approval) |
| Modes | A = First-Time · B = Professional · C = Already Certified. Visibility is always intersected with server permissions. |

## 1. Module mapping

| ID | Existing feature | Current location | New location | A | B | C | Change |
|---|---|---|---|---|---|---|---|
| M01 | Sign-in & identity | `LoginPage` | Public sign-in + MFA | ✓ | ✓ | ✓ | enhance (server MFA; remove client simulation in prod) |
| M02 | SSO / SCIM | Admin › SSO/SCIM (`CustomerSuccessCommandCentre`) | Administration › SSO & provisioning | — | ✓ | ✓ | enhance (real OIDC/SAML) |
| M03 | Tenant & user admin | Administration / Customer success | Administration › Users & roles | ✓ | ✓ | ✓ | regroup |
| M04 | Onboarding wizards (2) | `onboarding_survey`, wizard keys | Onboarding (pre-navigation) | ✓ | ✓ | ✓ | enhance (merge into one flow) |
| M05 | Organisation discovery | Governance › Organisational Discovery | Organisation › Discovery | ✓ | ✓ | ✓ | enhance (persist, "I'm not sure", approvals) |
| M06 | Framework catalogue/factory | Compliance › Frameworks; factory keys | My Compliance › Frameworks; Framework library (advanced) | ✓ (catalogue) | ✓ | ✓ | regroup + enhance (applicability) |
| M07 | ISO/IEC 27001 ISMS | Compliance › ISO 27001 | My Compliance › Frameworks › ISO/IEC 27001 | ✓ | ✓ | ✓ | regroup |
| M08 | ISO/IEC 27701 PIMS | iso27701 keys | My Compliance › Frameworks › ISO/IEC 27701 | ✓ | ✓ | ✓ | regroup (content review) |
| M09 | ISO/IEC 42001 AIMS | iso42001 keys | AI Governance | ✓ | ✓ | ✓ | regroup |
| M10 | DPDP Act | dpdp keys (18) | My Compliance › Frameworks › DPDP Act | ✓ | ✓ | ✓ | regroup |
| M11 | MAS TRM | mas keys (30+) | My Compliance › Frameworks › MAS TRM (regional pack) | — | ✓ | ✓ | regroup |
| M12 | Cross-framework mapping | Compliance › Crosswalk | My Compliance › Unified control mapping | — | ✓ | ✓ | enhance (provenance, review) |
| M13 | Gap assessment | Compliance › Gap Assessment | My Compliance › Gap assessment | ✓ | ✓ | — | regroup |
| M14 | Risk register (legacy) | Risk › Register | Risks & Controls › Risks | ✓ | ✓ | ✓ | regroup (data consolidated into one store) |
| M15 | Enterprise Risk OS | Risk workspace views | Risks & Controls › Risks (methodology, appetite, decisions) | — | ✓ | ✓ | enhance (persist, per-tenant appetite) |
| M16 | Controls, testing, drift, exceptions | Controls & Evidence; Control Testing | Risks & Controls › Controls / Exceptions; drift → Monitoring | ✓ | ✓ | ✓ | regroup + enhance (status lifecycle) |
| M17 | SoA governance | Compliance › SoA | My Compliance › Statement of Applicability | ✓ | ✓ | ✓ | enhance (prerequisite gate; multi-framework) |
| M18–M20 | Evidence (vault, pipeline, smart hub) | Controls & Evidence; My Work | Evidence | ✓ | ✓ | ✓ | enhance (one entity, scan, review, expiry) |
| M21 | Policy governance & generators | Governance; Documents & AI Policy | Risks & Controls › Policies & documents | ✓ | ✓ | ✓ | regroup (generators become "Draft with Copilot") |
| M22 | Implementation journey | Dashboard › Implementation Journey | My Compliance › Roadmap | ✓ | ✓ | ✓ | enhance (activity DAG, persistence) |
| M23 | Client roadmap views (4) | Various | My Compliance › Roadmap views | ✓ | ✓ | ✓ | regroup; duplicates → deprecate-with-approval |
| M24 | Internal audit & findings | Audit & Assurance | Audits | ✓ | ✓ | ✓ | regroup + enhance (server persistence) |
| M25 | CAPA & RCA | Audit › CAPA | Audits › Findings & CAPA | ✓ | ✓ | ✓ | keep |
| M26 | Management review | Governance › Management Review | Audits › Management review | ✓ | ✓ | ✓ | regroup |
| M27 | Auditor clean room/portal | Audit › Clean Room / Inspection Portal | Audits › External auditor workspace | — | ✓ | ✓ | enhance (engagement expiry persisted) |
| M28 | Certification readiness | Documents / Reports › Readiness | Audits › Certification readiness | ✓ | ✓ | ✓ | enhance (human decision, no score claim) |
| M29 | Continuous compliance (CCM) | Compliance › Live Monitoring & Drift | Monitoring | — | ✓ | ✓ (home) | enhance |
| M30 | Live monitoring pipeline | Monitoring keys | Monitoring › Control monitoring | — | ✓ | ✓ | keep |
| M31 | Telemetry & webhooks | Reports (telemetry_stream, webhooks) | Monitoring › Integrations | — | ✓ | ✓ | enhance (security fixes) |
| M32 | ZTNA | Zero Trust group (14) | Monitoring › Zero Trust access | — | ✓ | ✓ | keep (feature flag) |
| M33 | TPRM & vendors | Assets & Third Parties | Organisation › Third parties | ✓ (simple list) | ✓ | ✓ | regroup |
| M34 | Security questionnaires | Assets › Security Questionnaire | Reports › Customer assurance | — | ✓ | ✓ | regroup |
| M35 | Trust Centre | Reports › Trust Centre | Reports › Customer assurance › Trust Centre | — | ✓ | ✓ | regroup |
| M36 | Reports & exports | Reports & Insights | Reports | ✓ | ✓ | ✓ | regroup + enhance (live data) |
| M37 | Dashboards (5) | Dashboard group | Home (+ executive view) | ✓ | ✓ | ✓ | enhance; duplicates → deprecate-with-approval |
| M38 | AI chat surfaces (4) | Floating widget, drawer, advisory desk | Global Copilot panel | ✓ | ✓ | ✓ | enhance; 3 surfaces → deprecate-with-approval |
| M39 | AI document generation | Inline AI endpoints | Contextual "Draft with Copilot" actions | ✓ | ✓ | ✓ | enhance (draft state, audit log) |
| M40 | Meetings & AI scoping | Meeting scheduler keys | Audits › Meetings & minutes | — | ✓ | ✓ | regroup |
| M41 | BrandGuard / EASM / threat intel | Skanda Intelligence | Monitoring › External threat intelligence (add-on) | — | ✓ | ✓ | keep (entitlement-gated) |
| M42 | Incident & service management | Risk workspace (mis-homed), Service Mgmt | Monitoring › Incidents; Administration › Support | — | ✓ | ✓ | regroup |
| M43 | Billing & entitlements | Admin › SaaS Hub | Administration › Subscription | ✓ | ✓ | ✓ | enhance (enforcement, signed webhook) |
| M44 | Platform operations | Super Admin, RevOps | Separate staff console | staff | staff | staff | keep (isolated) |
| M45 | Workflow engine | Admin › Workflow Engine | Administration › Workflows; Home › Approvals | ✓ | ✓ | ✓ | enhance (persist, scope) |
| M46 | Audit ledger | Admin › Enterprise Audit Ledger | Administration › Audit ledger | — | ✓ | ✓ | keep |
| M47 | Localisation | Settings | Administration › Localisation | ✓ | ✓ | ✓ | keep |
| M48 | Desktop edition | Electron build | Desktop distribution | — | — | — | decision D3 |

## 2. Rendered components (from `App.tsx`)

| Component | Legacy keys | Primary new home | Change |
|---|---|---|---|
| `ComplianceWorkspace` | 81 | My Compliance (+ AI Governance for 42001 keys, Organisation for discovery keys) | regroup |
| `CustomerSuccessCommandCentre` | 37 | Administration (+ Organisation › Discovery, Policies) | regroup (mis-homed keys moved) |
| `AuditAssuranceWorkspace` | 34 | Audits | regroup |
| `RiskWorkspace` | 30 | Risks & Controls (support/incident keys → Monitoring/Administration) | regroup |
| `SkandaIntelligenceWorkspace` | 25 | Monitoring › External threat intel; Copilot | regroup |
| `ReportsIntelligenceWorkspace` | 19 | Reports | regroup |
| `ZtnaCommandCenter` | 17 | Monitoring › Zero Trust | keep |
| `GovernanceWorkspace` | 15 | Organisation; Policies; Management review | regroup |
| `CanonicalMyWorkWorkspace` | 13 | Home › My work | regroup |
| `ControlsEvidenceWorkspace` | 13 | Risks & Controls › Controls; Evidence | regroup |
| `ThirdPartyAssetsWorkspace` | 10 | Organisation › Assets & data / Third parties | regroup |
| `PlatformSettingsWorkspace` | 10 | Administration | regroup |
| `CommandCenterDashboard` | 5 | Home | enhance |
| Remaining 24 components | 1–4 each | Per doc 03 Appendix A | regroup/keep |

## 3. Deprecate-with-approval candidates (no action until approved)

| Candidate | Reason | Dependency check required |
|---|---|---|
| 17 orphaned components (doc 02 §4) | No importer | Confirm no dynamic import/string reference |
| Duplicate dashboards (`ExecutiveStakeholderView`, `ComplianceOverview`, `ComplianceHealthHero`) | Replaced by Home | Exports/reports using them |
| `OnboardingWizard.tsx` | Superseded by unified onboarding | Routes `onboarding*` |
| `AICopilotWidget`, `AICopilotDrawer`, `GeminiMultiTurnChatbot` | One Copilot panel | Endpoints used |
| `AutomaticComplianceRoadmap`, `ConsultantJourneyNavigator` | Roadmap engine | Tests (`implementation-orchestration-engine`) |
| `/api/persistence/*` | Entity APIs | Legacy import sign-off |
| Unversioned `/api/*` aliases | `/api/v1` | Traffic telemetry |
| `ComplianceHealthService` hard-coded data | Computed metrics | Dashboard routes |

**Nothing is orphaned:** every one of the 48 modules and 375 route keys has a destination above or in doc 03.
