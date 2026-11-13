# 02 — Module & Feature Inventory

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Scope | Every functional module reachable from `src/App.tsx`, `Sidebar.tsx` or a mounted server router |
| Status key | **Implemented** · **Partial** · **Stub** (UI or simulation without real backing) · **Not found** |
| Persistence key | **SQL** = SQLite table · **JSON** = file under `data/` · **MEM** = process memory (lost on restart) · **BROWSER** = React state + `localStorage` |

All rows are **[V]** unless marked.

## 1. Size of the estate

| Metric | Value | Evidence |
|---|---|---|
| React components | 566 (17 orphaned — §4) | `src/components/**/*.tsx` |
| Frontend route keys / components rendered | 375 / 37 | `src/App.tsx` switch |
| Sidebar entries | 115 | `src/components/layout/Sidebar.tsx` |
| Server routers / inline routes | 31 routers (each mounted twice) / 49 inline | `server.ts:167-333` |
| Server services | 49 top-level + 46 in sub-folders | `server/services/` |
| Static data catalogues | 49 files | `src/data/` |
| SQLite tables (inline DDL) | 30 | `server/db/sqliteManager.ts:173-716` |
| SQL migration files (not executed) | 12 | `server/db/migrations/` |

## 2. Module inventory

| # | Module | Capability | Status | Primary files | Persistence | Depends on | Issues |
|---|---|---|---|---|---|---|---|
| M01 | Sign-in & identity | Credential login, session, logout | Partial | `server/authRoutes.ts`, `AuthSessionService.ts`, `authMiddleware.ts`, `src/components/auth/LoginPage.tsx`, `src/services/auth/identityGatewayService.ts` | JSON (`auth_store.json`) | — | F-04 simulated MFA/SSO; single bootstrap admin; no registration API |
| M02 | Enterprise SSO / SCIM | SAML/OIDC federation, SCIM provisioning | Stub (SSO) / Partial (SCIM) | `IdentityFederationService.ts`, `scimRoutes.ts` | MEM | M01 | No token exchange with any IdP; provider URLs are illustrative constants |
| M03 | Tenant & user administration | Users, roles, teams, tenant admin | Partial | `userManagementRoutes.ts` (12 handlers, authz ✓), `UserAccessManagementModule`, `CustomerSuccessCommandCentre` | BROWSER + JSON | M01 | Tenants/users also seeded in browser (`INITIAL_TENANTS/USERS`) |
| M04 | Onboarding wizard | Registration survey, scope/SoA, document generation, MoU | Partial | `EnterpriseOnboardingWizard.tsx` (2,970 lines), `OnboardingWizard.tsx`, `Phase1–4*.tsx` | BROWSER + MEM | M05 | Two wizards; first login lands in survey, then Command Centre; no operating modes |
| M05 | Organisation discovery | Questions, templates, import, scope generation & approval, workshops | Partial | `onboardingRoutes.ts` (31), `discoveryRoutes.ts` (12), `OnboardingService.ts`, `BusinessDiscoveryService.ts`, `OrganizationalDiscoveryEngine.ts` | MEM | — | State lost on restart; no "I'm not sure" path; no authz |
| M06 | Framework catalogue & factory | Framework registry, ingestion, marketplace, migration | Partial | `frameworkFactoryRoutes.ts` (17), `FrameworkFactoryEngine.ts`, `src/data/framework*.ts` | MEM + static | — | Depth uneven (§3); applicability not reviewed before activation |
| M07 | ISO/IEC 27001:2022 ISMS | Clauses 4–10, Annex A (93), dashboard, workbench | Partial | `src/data/iso27001_2022_masterControls.ts`, `ISO27001*Module.tsx`, `iso27001PostgresService.ts` | static + BROWSER | M06 | Status kept in browser tenant object |
| M08 | ISO/IEC 27701 PIMS | Controller/processor controls, SoA | Partial | `src/data/iso27701MasterData.ts` (2019 edition), `iso27701*` keys | static + BROWSER | M07 | `B.8.3.2` present — expert review; 2025 edition decision pending |
| M09 | ISO/IEC 42001:2023 AIMS | Scoping, SoA, AI-SIA, reporting, red-team | Implemented (backend) | `iso42001Routes.ts` (33, authn ✓, 18 authz), `src/data/iso42001MasterData.ts` (38) | SQL/JSON (Inferred from service) | M06, M10 | Best-hardened domain; reuse as reference |
| M10 | DPDP Act 2023 | 15+ DPDP sub-modules | Partial | `src/components/dpdp/*` (31 files), `src/data/dpdp*.ts` | BROWSER | M06 | Regional; content assured in prior reports (not re-verified) [A] |
| M11 | MAS TRM / Notices | Checklists, dossier, BRC deck, regulatory intelligence | Partial | `src/components/mas/*` (36), `server/services/regulatory/MAS*.ts` | MEM + static | M06 | Heavy surface (30+ keys) for a niche framework |
| M12 | Cross-framework mapping | Crosswalk, harmonisation, compliance engine | Partial | `crossFrameworkComplianceRoutes.ts` (8), `frameworkMappingData.ts`, `MultiFrameworkHarmonizer.tsx` | JSON | M06 | Tests pass (13/13); mapping authority not documented — expert review |
| M13 | Gap assessment | Smart business gap assessment | Partial | `SmartBusinessGapAssessment.tsx`, `gap_assessment` key | BROWSER | M07 | Not linked to roadmap |
| M14 | Risk register (legacy) | Risk list, heatmap, treatment simulator | Partial | `RiskWorkspace`, `ConfigurableRiskMatrix`, `RiskEngine.ts` (client) | BROWSER | — | One of three risk stores |
| M15 | Enterprise Risk OS | Methodology, appetite, snapshots, treatment verification, decision queue | Partial | `enterpriseRiskRoutes.ts` (25, authn ✓), `EnterpriseRiskIntelligenceEngine.ts` (1,817) | **MEM** | M14 | Lost on restart; appetite `'GLOBAL'`; tests 104/104 |
| M16 | Control library & testing | Library, lineage, testing, drift, exceptions | Partial | `ControlsEvidenceWorkspace`, `ControlTestingWorkspace`, `ControlDriftWorkspace`, `ExceptionManagementWorkspace` | BROWSER + SQL (`controls`, 0 rows) | M07 | No implemented→evidenced→effective lifecycle |
| M17 | Statement of Applicability | Baselines, freeze, diff, dual-custody exclusions | Implemented (engine) | `SoAGovernanceEngine.ts`, `governanceFoundationRoutes.ts` (authn ✓), `soa_*` tables | SQL | M15, M16 | Not gated on risk treatment |
| M18 | Evidence (canonical vault) | Upload, hash, signed URL | Partial | `canonicalGrcRoutes.ts:175`, `SecureEvidenceService.ts` | Files only | M16 | F-03, F-13; no DB record, review or expiry |
| M19 | Evidence (implementation pipeline) | Upload, analyse, map controls, validate, history | Partial | `implementationRoutes.ts:200-320` | MEM | M22 | Validator identity from header; no SoD |
| M20 | Smart Evidence Hub / continuous evidence | Harvesting, freshness | Partial | `SmartEvidenceHub`, `ContinuousEvidenceWorkspace`, `evidenceFreshnessService.ts` | BROWSER | M18 | Third evidence path |
| M21 | Policy governance | Lifecycle, versioning, dual sign-off, acknowledgement | Partial | `policyGovernanceRoutes.ts` (35), `PolicyGovernanceEngine.ts`, `PolicyRepository.ts` | JSON / PG | — | No authz on routes; three entry points (§4) |
| M22 | Implementation journey | 6-stage gated journey (Discover → Assess → Implement → Evidence → Validate → Certify) | Partial | `implementationRoutes.ts` (20), `ImplementationOrchestrationService.ts` (1,676) | MEM | M05, M17 | F-05 shared bucket; F-17 auto frameworks; tests 39/39 |
| M23 | Roadmap (client) | Automatic compliance roadmap, consultant navigator, guided engine | Partial | `AutomaticComplianceRoadmap.tsx`, `ConsultantJourneyNavigator.tsx`, `GuidedImplementationEngine.tsx`, `isoImplementationWorkflow.ts` | static/BROWSER | M22 | Four roadmap implementations |
| M24 | Internal audit & findings | Programme, checklists, findings, NC log | Partial | `AuditAssuranceWorkspace` (34 keys), `NonConformityLogTracker.tsx` | BROWSER | M16 | Seeded `INITIAL_INTERNAL_AUDITS/FINDINGS` |
| M25 | CAPA & RCA | RCA records, effectiveness evaluations | Implemented (engine) | `CapaLifecycleEngine.ts`, `capa_*` tables, `tests/governance-foundation.test.ts` | SQL | M24 | Suite not in `npm test` |
| M26 | Management review | Reviews and actions | Implemented (engine) | `ManagementReviewEngine.ts`, `management_review*` tables | SQL | M24, M25 | — |
| M27 | External auditor clean room | Engagement tokens, read-only binder | Partial | `AuditorCleanRoomService.ts`, `AuditorDigitalBinderService.ts`, `AuditorCleanRoom.tsx` | MEM | M18 | Fallback HMAC secret; no expiry persistence |
| M28 | Certification readiness | Stage-gate verifier, scorecards | Partial | `stage_gate_verifier`, `ISO27001ReadinessScorecard.tsx` | BROWSER | M24 | Must never "declare" readiness (rule 12) — currently presents scores |
| M29 | Continuous compliance / CCM | Engine, drift, evaluations, certifications | Partial | `continuousComplianceRoutes.ts` (23), `ContinuousComplianceEngine.ts`, `continuousComplianceDb.ts` | JSON + MEM | M16, M18 | Tenant from client on 16 handlers |
| M30 | Live monitoring pipeline | Signal normalisation, control evaluation rules | Implemented (backend) | `liveMonitoringRoutes.ts` (authn ✓, 21 authz), `LiveMonitoringPipeline.ts`, `LiveMonitoringRepository.ts` | JSON / PG | — | Good reference implementation |
| M31 | Telemetry & webhooks | Webhook ingest, SSE stream, CCM ledger | Partial / unsafe | `server.ts:1500-2010`, `TelemetryIngestionPipeline.ts` | MEM | M30 | F-02, F-11, F-16 |
| M32 | ZTNA | Policy engine, CAE, sessions, JIT, provider adapters | Implemented | `ztnaRoutes.ts`, `server/services/ztna/*` (18 files), `ZtnaRepository.ts` | SQL | M01 | Feature-flagged; tests 69/69; uncommitted changes in progress |
| M33 | TPRM & vendors | Vendor directory, scanning, reminders | Partial | `tprmRoutes.ts` (authn ✓), `TprmScanningService.ts` | MEM + BROWSER | — | No authz checks |
| M34 | Security questionnaires | Intelligence, governed answer library | Implemented (backend) | `questionnaireIntelligenceRoutes.ts` (40, 38 authz), `QuestionnaireRepository.ts` | JSON / PG | M21 | `governedAnswerLibraryService.ts:226-266` can auto-approve on reuse — review vs rule 12 |
| M35 | Customer Trust Centre | Public portal, NDA gating | Partial | `trustCenterRoutes.ts` (public), `CustomerTrustCenterWorkspace` | MEM | M18 | Public by design; fallback NDA secret |
| M36 | Reports & analytics | Executive/CISO summaries, board decks, PDF exporters | Partial | `ReportsIntelligenceWorkspace`, `src/utils/*PdfExporter.ts`, `presentationDeckGenerator.ts` | BROWSER | most | Includes hard-coded scores (F-08) |
| M37 | Dashboards | Command Centre, executive, compliance health | Partial / misleading | `CommandCenterDashboard`, `ExecutiveCommandCentre`, `dashboardRoutes.ts`, `ComplianceHealthService.ts` | static | M36 | F-08 |
| M38 | AI copilot & assistants | Copilot chat, multi-turn chatbot, AI advisory desk | Partial | `server.ts:4614` (`/api/ai/copilot-chat`), `geminiAiChatRoutes.ts`, `src/components/ai/*` (4 chat surfaces) | MEM cache | — | F-15; four UIs |
| M39 | AI document generation | Policy generation, translation, auto-tagging, auditor generation | Partial | `policyGenerationRoutes.ts`, `server.ts` `/api/ai/*` (15 inline) | — | M21 | No draft→review state machine server-side |
| M40 | Meetings & AI scoping | Meeting scheduler, transcription, AI scope | Partial | `meetingAiScopeRoutes.ts`, `MeetingSchedulerModule` | MEM | M38 | Microphone permission in `metadata.json` |
| M41 | BrandGuard / EASM / threat intel | Logo monitoring, takedowns, dark web, attack surface | Partial | `logoMonitoringRoutes.ts` (25), `src/components/brandguard/*` | MEM | — | Outside GRC core; tenant from client on all 25 handlers |
| M42 | Incident & service management | Incident command, war room, SLA, problem mgmt, support | Partial | `RiskWorkspace` (support keys), `serviceManagementService.ts` | BROWSER | — | Mis-homed under Risk |
| M43 | Billing & entitlements | Tiers, features, Stripe webhook | Stub | `billingRoutes.ts`, `BillingEntitlementsService.ts` | JSON + MEM | — | F-14 |
| M44 | Platform operations (vendor-side) | Super-admin portfolio, revenue ops, accreditation registry | Partial | `PlatformOperationsCommandCentre`, `GlobalAccreditationRegistryModule` | BROWSER | M03 | Must remain SKANDA-staff only |
| M45 | Workflow engine | Universal tasks, approvals queue | Partial | `src/services/canonical/WorkflowService.ts` (used by server), `canonicalGrcRoutes.ts:200+` | MEM | — | Seeded, unscoped (F-11) |
| M46 | Audit trail | Durable ledger, security audit log | Implemented | `DurableAuditLedger.ts`, `authorizationService.ts:91-117` | SQL + JSONL | — | Not yet used for AI actions/overrides |
| M47 | Localisation | i18n, policy translation | Partial | `src/i18n`, `src/locales`, `/api/ai/translate-policy` | static | — | 16/16 tests pass |
| M48 | Desktop packaging | Electron build, portable/NSIS | Implemented | `electron/*`, `electron-builder.json` | — | all | Decision needed on future (doc 00) |

## 3. Framework content depth

| Framework | Content found | Status | Note |
|---|---|---|---|
| ISO/IEC 27001:2022 | 93 Annex A controls (37/8/14/34) | Implemented | Verified by unique ID count |
| ISO/IEC 42001:2023 | 38 Annex A controls | Implemented | Verified (`controlCode` count = 38) |
| ISO/IEC 27701:2019 | Annex A 7.x (31 IDs) and Annex B 8.x | Partial | `B.8.3.2` not expected in 2019 edition — **expert review**; edition decision (2019 vs 2025) needed |
| SOC 2 (TSC 2017) | 11 requirement records | Stub/Partial | Attestation, not certification — present as such |
| NIST CSF 2.0 | 8 requirement records | Stub/Partial | — |
| PCI DSS v4.0.1 | 8 requirement records | Stub/Partial | — |
| DPDP Act 2023 | 6 requirement records + extensive DPDP master data | Partial | — |
| MAS TRM 2021 | Extensive | Partial | Not in the target objective table; keep as regional pack |
| GDPR, HIPAA, ISO 22301, COBIT, ISO 31000, CIS Controls | Catalogue mentions only | Stub | ISO 31000 is guidance (non-certifiable) |
| DORA, EU AI Act | 4 and 1 records | Stub | Not in target table |

## 4. Duplicates, orphans and disconnected workflows

| Theme | Duplicates (evidence) | Recommendation |
|---|---|---|
| Onboarding | `EnterpriseOnboardingWizard.tsx`, `OnboardingWizard.tsx`, `Phase1–4*.tsx` | Single onboarding flow backed by M05 |
| Roadmap / journey | `ImplementationOrchestrationService` (server), `AutomaticComplianceRoadmap.tsx`, `ConsultantJourneyNavigator.tsx`, `GuidedImplementationEngine.tsx`, `isoImplementationWorkflow.ts` | Server engine becomes the roadmap generator; client views render it |
| Risk | Browser `risks`, SQLite `risks` (0 rows), `EnterpriseRiskIntelligenceEngine` Maps | One `risks` entity, server-side |
| Evidence | Browser `evidence`, SQLite `evidence` (0 rows), vault files, implementation pipeline Map, `continuous_compliance_db.json` | One `evidence` entity + object storage |
| Copilot | `AICopilotWidget`, `AICopilotDrawer`, `CopilotPanel`, `GeminiMultiTurnChatbot` | One contextual Copilot panel |
| Policy generation | `AIPolicyGeneratorModule`, `automated_policy_generator`, `mas_policy_generator`, `PolicyGovernanceWorkspace` | Drafting inside policy governance |
| Dashboards | `CommandCenterDashboard`, `ExecutiveCommandCentre`, `ExecutiveStakeholderView`, `ComplianceOverview`, `ComplianceHealthHero` (orphaned) | One Home + one executive view |
| Sidebar duplicates | `policies` ×3, `board_risk_appetite` ×3, `executive_view` ×2, `incidents` ×2, `readiness_cert` ×2, `compliance_heatmap` ×2 | Single home per capability (doc 03) |

**Orphaned components (no importer):** `audit/AuditorWorkbenchWorkspace`, `auth/SkandaIntelligenceCore`, `brand/SkandaLogo`, `common/PermissionGate`, `dashboard/ComplianceHealthHero`, `dashboard/CompositeHealthIndexCard`, `dashboard/GlobalComplianceHealthCards`, `executive/AssuranceIntelligenceHub`, `iso/ISOTimelineProgressTracker`, `language/DynamicContentTranslator`, `layout/ThemeSwitcher`, `mas/RequirementEvidenceRecommendationTab`, `mas/realtime/FormIT01CryptographicDispatcher`, `mas/realtime/IAMPrivilegeCreepGhostSweeper`, `mas/realtime/SBOMOpenSourceSentinel`, `mas/trm/MASTRMContinuousAssuranceWorkspace`, `mas/trm/MASTRMStructuredControlWorkspace`. Disposition: retain, list in doc 15 as "deprecate-with-approval" candidates; `PermissionGate` to be **revived** as the frontend affordance layer (server remains authoritative).

**Missing workflow dependencies [V]:** SoA reachable before scope and risk treatment; evidence upload not linked to a control requirement or reviewer; audit findings not linked to CAPA records in SQL (CAPA engine keyed separately); management review not fed by audit results; certification readiness computed from scores, not from completion of prerequisite activities.

## 5. Terminology exposed without explanation (sample)

| UI label (file) | Problem | Plain-language Mode A label |
|---|---|---|
| "Statement of Applicability" (`Sidebar.tsx:332`) | ISO jargon | "Which security controls apply to you (SoA)" |
| "Clause 4.2 Stakeholder Obligations" (`Clause42StakeholderObligations.tsx`) | Clause number as title | "Who expects what from you" |
| "ISO 19011 Sampling Engine" (`Sidebar.tsx:442`) | Auditor tooling | Hidden in Mode A |
| "Policy Engine (NIST 800-207)" (`Sidebar.tsx:362`) | Standard reference | "Access rules" (Mode B/C only) |
| "Stage 1 vs 2 Gate Verifier" (`Sidebar.tsx:441`) | Certification jargon | "Are we ready for the auditor?" |
| "Closed-Loop CAPA & RCA" (`Sidebar.tsx:446`) | Acronyms | "Fix problems and stop them recurring" |
| "Critical Systems (RTO ≤ 4h)" (`Sidebar.tsx:479`) | Acronym | "Systems that must be back within 4 hours" |
