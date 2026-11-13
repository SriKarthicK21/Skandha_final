# 03 — Feature-to-Workflow Mapping

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. |
| Coverage | Every link in `src/navigation/navConfig.ts` — **65 links across 10 destinations** (the grep count of 75 `moduleId:` entries = 65 links + 10 destination entry points). The 375 legacy route keys are mapped by destination in `04` §3. |
| Key | **R** reuse as-is · **E** extend (add guided framing, no behaviour change) · **N** new (needs its own design and, where it stores data, approval) |
| Modes | **A** guided · **ABC** all modes · **B/C** professional & continuous · **PO** professional only · **PLAT** platform staff only |

---

## 1. Home

| Module (label / technical) | moduleId | Stage | Guided tasks it powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| Overview / Command Centre | `command_center` | 2–9 | Daily orientation — replaced in mode A by **My Compliance Journey** | ABC (A: replaced) | E | Today it is the post-login default with 8 widgets and contradictory metrics (U-01…U-11). In A it must not be the landing screen. |
| My tasks / My Work | `my_work` | 5–9 | "These are the things waiting for you" | ABC | E | Exists; must read the unified activity state model (`09`) and show one primary action |
| Next step / Next Best Action | `next_best_action` | 5–9 | The single recommendation | ABC | E | Competing with the Command Center decision queue and nav "Next step" (F-08). One ranker required (`05` §4) |
| Summary for leaders / Executive Overview | `executive_view` | 8 | Board-ready counts by provenance | B/C | E | Must lose "Grade A+", "Level 5 CMMI", "Accreditation Intact" (U-11) unless rubric + records exist |

## 2. My Compliance

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| My standards / Frameworks Portfolio | `frameworks` | 3 | "Which standards apply, and why" | ABC | E | Needs the "why recommended" trace and explicit confirmation before activation |
| Step-by-step plan / Implementation Journey | `implementation_journey` | 5 | The roadmap itself | ABC | E | Deep link silently rendered the Command Center (F-09) |
| ISO 27001 | `iso27001` | 4–7 | Clause-by-clause progress inside a task | ABC | R | Module name must be hidden in mode A |
| Gap check / Gap Assessment | `gap_assessment` | 4 | "Where you stand" | ABC | E | Must label results **Declared by customer** |
| Which controls apply / SoA | `statement_of_applicability` | 4–7 | Justification capture per control | B/C | R | Guided view needs a plain-language summary of what an SoA is (`06`) |
| Overlap between standards / Crosswalk | `crosswalk` | 3–5 | "One control covers three standards" | B/C | R | — |
| Privacy (ISO 27701) | `iso27701_pims` | 3–7 | Privacy programme track | ABC | R | — |
| India data law (DPDP) | `dpdp` | 3–7 | DPDP track (24 sub-modules) | B/C | R | Sub-modules surface as one destination; in A collapse to 4 guided activities |
| Singapore MAS TRM | `mas_trm` | 3–7 | MAS track | B/C | R | Same collapse rule |

## 3. Organisation

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| Company & scope | `org_scope` | 2, 5 | "What is in scope" activity | ABC | E | Scope approval is a 24-stage prerequisite; the approver must be visible |
| Departments | `departments` | 2, 12 | Department owners for activities | ABC | R | — |
| Questions about your company | `organizational_discovery` | 2 | The Stage 2 flow | ABC | E | Must support "I'm not sure" + follow-up (F-04) |
| Who expects what from you | `stakeholder_obligations` | 3 | Interests and obligations | B/C | R | — |
| Systems & equipment | `assets` | 2, 5 | Asset inventory activity | ABC | R | — |
| Data you hold | `data_information` | 2, 4 | Data classification questions | ABC | R | Feeds permitted-classification data in AI Guardian later |
| Suppliers | `vendors` | 5, 7 | Vendor due-diligence activity | ABC | R | — |

## 4. Risks & Controls

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| Risk list | `risk_register` | 5–7 | "List what could go wrong" activity | ABC | E | Guided mode needs a 3-field start (what, how bad, what we do) |
| Risk map | `risk_map` | 7 | Visual review for leaders | B/C | R | Decorative in A — hide by default |
| Plan the fixes | `risk_treatment` | 5–7 | Treatment plan activity | ABC | R | — |
| Accepted exceptions | `exceptions` | 7–9 | Time-boxed exception requests | B/C | E | Guided mode needs a plain "why is this exception acceptable" | 
| Security controls | `control_library` | 4–7 | Control implementation activity | ABC | E | 93 controls cannot be a first-time task list; must be filtered to the framework and grouped |
| Test your controls | `control_testing` | 7 | Control effectiveness test | B/C | R | SoD: tester ≠ implementer |
| Policies | `policies` | 5 | "Write and approve a policy" | ABC | E | Document approval must surface the approver's name |
| Policy approvals | `policy_governance` | 7 | Approval workflow view | B/C | R | — |
| Draft a policy with AI | `ai_policy_generator` | 5 | Draft only, labelled "AI-drafted" | ABC | E | Must never auto-approve (R7) |

## 5. Evidence

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| All evidence | `evidence_centre` | 6–9 | "Upload your proof" result view | ABC | E | Must show review status per item (`09` §3) |
| Upload evidence | `evidence_upload` | 6 | The upload step inside any activity | ABC | R | — |
| What evidence is needed | `evidence_requirements` | 5–6 | "What you need" panel source | ABC | E | Requirements must come from the activity, not a separate browse |
| Evidence helper | `smart_evidence` | 6–7 | Suggest mapping of an upload to controls | B/C | R | Suggestions are drafts; human confirms |

## 6. Audits

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| Internal audits | `internal_audit` | 7 | "Check yourself" activity | ABC | E | Guided mode needs a 5-step internal audit wizard |
| Problems found | `findings_capa` | 7 | Finding record from a task | ABC | R | — |
| Track the fixes | `remediation_desk` | 7–9 | CAPA tracking | ABC | R | — |
| Leadership review | `management_review` | 7 | Management review pack | ABC | E | Guided mode: agenda + minutes template only |
| Ready for certification? | `readiness_cert` | 8 | Readiness counts by provenance | ABC | E | **Rebuild the numbers** (U-07). No percentage without formula + scope |
| Auditor inspection | `auditor_portal` | 7–8 | External auditor read access | B/C | R | Must stay permission-scoped, not mode-scoped |
| Auditor workspace | `auditor_clean_room` | 7–8 | Read-only evidence room | B/C | R | — |
| Sampling helper | `audit_sampling_calculator` | 7 | Sample size guidance | PO | R | Professional-only |
| External audit | `external_audit` | 8 | Registrar stage tracking | B/C | R | — |
| Meetings & minutes | `meeting_scheduler` | 7 | Review meeting scheduling | B/C | R | — |

## 7. AI Governance

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| AI management (ISO 42001) | `iso42001` | 3–7 | AI management system track (33 handlers) | ABC | R | Registry is in-memory only (`server/iso42001Routes.ts:217`); no persistence yet |
| AI risk watch / GenAI Sentinel | `feat_genai_sentinel` | — | Should be **hidden** until real enforcement exists | none | E | Fabricated "INTERCEPTED & BLOCKED" (`FEATGenAIRiskSentinel.tsx:274-290`, G-03). Gate D2 hides it behind the demo flag |

## 8. Monitoring

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| Control monitoring | `live_monitoring` | 9 | Continuous signals as activities | B/C | E | Six screens must collapse into one prioritised list in mode C |
| Connected tools | `integrations` | 9 | Connector health | B/C | R | — |
| Incidents | `incidents` | 9 | Incident records | B/C | R | No tenant-scoped incident entity exists (G-11) |
| Zero-trust access | `ztna_overview` | — | Separate product surface | PO | R | Not part of the compliance journey; keep, do not guide |
| Brand & threat watch | `brandguard` | — | Separate product surface | PO | R | Same |
| Internet exposure | `attack_surface` | — | Separate product surface | PO | R | Same |

## 9. Reports

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| All reports | `reports_analytics` | 8–9 | Reporting hub | B/C | E | Every report must carry its scope line |
| One-page summary | `ciso_executive_summary` | 8 | Leader summary | B/C | E | Remove unsourced grades |
| Board slides | `board_deck` | 8 | Board pack | B/C | E | Same |
| Maturity score | `compliance_maturity_scorecard` | 8 | Maturity with rubric | B/C | E | Rubric must be published; "Level 5 CMMI" is currently asserted (U-11) |
| Compliance heatmap | `compliance_heatmap` | 8 | Heatmap | B/C | R | Decorative in A |
| Trust page for customers | `trust_center` | 8 | Public assurance page | B/C | R | Public by design — no tenant data |
| Customer questionnaires | `security_questionnaire` | 8 | Answering customer questionnaires | B/C | R | — |

## 10. Administration

| Module | moduleId | Stage | Powers | Mode | R/E/N | Gap |
|---|---|---|---|---|---|---|
| Settings | `settings` | — | Experience-mode default lives here | ABC | E | New home for the organisation mode default |
| Users & access | `user_access_management` | 2, 12 | Assign responsibilities | ABC | E | Responsibilities (functional) must be modelled separately from RBAC roles (`08`) |
| Approval rules | `workflows` | 7 | Approver configuration | B/C | E | One approval engine (`09` §5) |
| Activity log | `audit_trail` | — | Audit review | PLAT | R | — |
| Subscription | `saas_hub` | — | Plan and limits | ABC | R | — |
| Help & support | `support_centre` | 1–9 | Help entry point | ABC | E | Wire to the new help registry (`06`) |
| All organisations | `super_admin_portfolio` | — | SKANDA staff | PLAT | R | Must never appear for a customer tenant |

---

## 11. Engines mapped to the journey (not navigation entries)

| Engine | Path | Stage | Used for | R/E/N |
|---|---|---|---|---|
| 24-stage ISO workflow | `src/utils/isoImplementationWorkflow.ts:33-63` | 5–9 | Task ordering, prerequisites, default owners | **R** (canonical ordering model) |
| 15-stage journey types | `src/types/journeyEngineTypes.ts:13-31` | 1–5 | Programme grouping labels | **E** → demote to presentation labels |
| Guided implementation engine | `src/components/journey/GuidedImplementationEngine.tsx` | 5–6 | The activity workspace | **E** |
| Universal workflow service | `src/services/canonical/WorkflowService.ts:1-10` | 7–9 | State machine + audit trail | **E** (remove seeds at `:14-90`) |
| Next-best-action engine | `src/services/grc/NextBestActionEngine.ts:11-100` | 5–9 | Recommendation | **E** → replace hard-coded scores with the deterministic ranker |
| Business discovery service | `server/services/BusinessDiscoveryService.ts` | 2 | Answer storage | **R** |
| Organisational discovery engine | `server/services/OrganizationalDiscoveryEngine.ts` | 2 | Answer processing | **R** |
| Questionnaire engine + intelligence | `server/services/QuestionnaireEngine.ts`, `QuestionnaireIntelligenceService.ts` | 2, 4 | Question rendering and analysis | **R** (one renderer for all) |
| Implementation orchestration | `server/services/ImplementationOrchestrationService.ts` | 5 | Plan generation | **R** |
| Compliance evaluation / posture | `server/services/ComplianceEvaluationEngine.ts`, `CompliancePostureCalculator.ts` | 4, 8 | Gap and readiness computation | **E** (add provenance breakdown) |
| CAPA lifecycle | `server/services/CapaLifecycleEngine.ts` | 7 | Corrective actions | **R** |
| Management review | `server/services/ManagementReviewEngine.ts` | 7 | Review records | **R** |
| Policy governance | `server/services/PolicyGovernanceEngine.ts` | 5, 7 | Policy versioning and approval | **R** |
| Secure evidence | `server/services/SecureEvidenceService.ts` | 6–7 | Evidence custody, hashing | **R** |
| Evidence freshness | `src/services/evidenceFreshnessService.ts` | 9 | Expiry queue | **E** (single source for the four conflicting numbers) |
| Copilot | `server.ts:4633-4678`, `geminiAiChatRoutes.ts`, `src/components/ai/AICopilotWidget.tsx:230` | 1–9 | Explain, draft, guide | **E** (`07`) |
| Help registry | — | 1–9 | Contextual help | **N** (`06`) — not found in repository |
| Activity state/provenance model | — | 5–9 | Status truth | **N** (`09`) — partially present, not unified |
| Experience-mode preference | — | 1–9 | Mode storage | **N** — `grep experienceMode`: not found |

---

## 12. Gaps that block the journey

| Gap | Why it blocks | Owner stage |
|---|---|---|
| No "I'm not sure" answer path | A novice cannot answer Stage 2 honestly | 2 |
| No single activity state model | Statuses cannot be trusted or compared | 5–9 |
| No help registry / glossary | Every acronym is unexplained | 1–9 |
| No experience-mode store | Mode A cannot be delivered without changing identity (F-20) | 1 |
| Readiness numbers not traceable | Stage 8 cannot be shown honestly | 8 |
| Deep-link fallback is silent | Guided links break | 5 |
| Running build behind `src/` | Nothing above can be verified until a build ships | all |
