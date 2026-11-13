# 01 — Customer Experience Assessment (Gate CX-1)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Gate | CX-1 — assessment and proposal only. **No application code, schema, migration, route or configuration was changed.** |
| Method | Read-only source inspection plus a walkthrough of the running application. Every claim carries `path/file.ts:line`; absent capability is written **"Not found in repository"**. |
| Evidence | Screenshots in `docs/skanda-2.0/customer-experience/screenshots/` (see §1.2 for exactly what they show). |
| Scope limit stated up front | The walkthrough ran against the **built bundle in `dist/`** (built 2026-11-12 15:51), because `tsx server.ts` serves statically from `dist` (`[static] Serving frontend from: C:\…\GRC\dist` in the dev log) and ignores `PORT`, so a second instance could not be started alongside the running one on :3000. The current `src/` contains a newer navigation layer (`src/navigation/navConfig.ts`, `src/components/layout/Sidebar.tsx`) that is **not** in that bundle. Where the two differ, this document says so. |

---

## 1. What the first-time customer actually experiences

### 1.1 The walkthrough, step by step

| Step | What I did | What happened | Friction |
|---|---|---|---|
| 1 | Opened `/` in the running app | Landed directly on **"SKANDA Enterprise GRC • Onboarding Survey & Registration"** — a 4-milestone registration form with legal-entity, address, industry, cloud-infrastructure and data-classification fields. There is no welcome, no "which describes you?", no mode question. | **F-01, F-02** |
| 2 | Read the screen as a non-GRC user | Copy includes "SAAS MULTI-TENANT ARCHITECTURE", "Statement of Applicability", "ISMS policies", "MAS TRM 2021", "cryptographically execute your digital audit agreement", "Annex A 8.23 & 8.24", "24-Stage Workflow". | **F-03** |
| 3 | Looked for a way to say "I don't know" | No "I'm not sure" / "Not applicable" option anywhere in the registration or discovery screens (`grep` for `I'm not sure`/`NOT_SURE`/`not_sure` across `src/components/onboarding/*` and `BusinessDiscovery.tsx`: **no matches**). Fields are free text or a closed dropdown. | **F-04** |
| 4 | Counted the progress models on screen | "4-Milestone Regulatory Survey Progression" (screenshot 1), then after sign-in "Stage 9 of 11 • Continuous Compliance" (consultant bar), and the workflow engine defines **24 stages** (`src/utils/isoImplementationWorkflow.ts:33-63`), and a fourth model defines **15 journey stages** (`src/types/journeyEngineTypes.ts:13-31`). Four progress models, three visible simultaneously. | **F-05** |
| 5 | Clicked **"Login as Admin"** | Landed on the **SKANDA Command Center** — a full executive dashboard: compliance radar ticker, persona selector, 4 programme chips, 4 live-telemetry KPIs, 8-metric assurance panel, CISO posture panel with 4-item decision queue, board dossier, 8 draggable metric widgets, surveillance gatekeeper. A "Getting started / Core Modules Spotlight" modal covered it on first paint (screenshot 3 was captured while it was open). | **F-06, F-07** |
| 6 | Looked for "what should I do next?" | No single primary action. The nearest things are a 4-item "CISO PRIORITY DECISION QUEUE", a separate "Next Best Action" sidebar entry, and a "Next step" link — i.e. two competing next-action surfaces plus a queue. | **F-08** |
| 7 | Navigated by deep link to `/app/implementation_journey` | The URL changed but the **Command Center rendered again, with no message**. The route resolved to a screen the user did not ask for. | **F-09** |
| 8 | Resized to 390 px | The onboarding page stacks correctly (screenshot 2), but the header overflows horizontally: the primary right-hand controls (notifications, theme, language, accessibility, profile) are pushed off-screen, leaving a truncated "N…" button and a visible horizontal scrollbar. | **F-10** |
| 9 | Looked for help on a term | No glossary or help-content registry exists: `grep` for `glossary|helpContent|HELP_CONTENT|conceptId` across `src/components`, `src/data`, `src/services` finds only the translation-admin workspace and platform settings. Contextual help is scattered component copy. | **F-11** |
| 10 | Checked what the numbers mean | On a single screen, evidence is shown four ways: **"Evidence Fresh 0% (0 Verified Files)"**, **"EVIDENCE HEALTH 87%"**, **"Evidence Freshness 94% (Auto-harvested via WORM)"**, **"EVIDENCE VAULT INTEGRITY 95%"**. All four are on the Command Center at once. | **F-12, U-01…U-06** |

### 1.2 Screenshots captured (and what they are)

| File | Viewport | What it shows |
|---|---|---|
| `screenshots/01-onboarding-1280.png` | 1280 × 800 | First screen after opening the app: registration form, "4-Milestone" progression, three competing CTAs ("Login as Admin", "Super Admin Portfolio", "+ Register New Entity") plus "Auto-Fill Sample FinTech Entity" further down |
| `screenshots/02-onboarding-390.png` | 390 × 844 | Same screen at mobile width: cards stack, but the header's right-hand controls overflow off-screen and the page scrolls horizontally |
| `screenshots/03-command-center-1280.png` | 1280 × 800 | Command Center immediately after sign-in, with the "Getting started / Core Modules Spotlight" modal open and its content clipped at the right edge |

**Not captured, and why:** a fourth capture of `/app/implementation_journey` failed because the browser window was not being drawn (`Could not capture the preview page: it has not been drawn yet`). The observation in F-09 comes from the accessibility tree, which showed the Command Center content at that URL. **This gate therefore has three verified screenshots, not the planned set of five.** That is a limitation of this report, not a pass.

---

## 2. Friction log

Severity: **S1** blocks a first-time customer from progressing · **S2** causes wrong understanding or rework · **S3** cosmetic or friction only.

| ID | Sev | Friction | Evidence | Why it matters for a first-time customer |
|---|---|---|---|---|
| F-01 | S1 | The product opens on legal-entity registration; the required Stage 1 "Welcome / which describes you?" does not exist | `src/App.tsx:192-213` forces `onboarding_survey` whenever the survey is incomplete | A novice is asked for statutory details before being told what SKANDA will do for them. The brief's Stage 1 is missing entirely. |
| F-02 | S1 | No experience-mode question and no mode state | `src/navigation/navConfig.ts` has destinations with `modes` only in the generated legacy map; no `experienceMode` field or store was found (`grep experienceMode` in `src/App.tsx`, `src/context/GRCContext.tsx`, `src/navigation/*`: **no matches**) | Mode A/B/C cannot be recommended or chosen; every user gets the full enterprise console by default |
| F-03 | S2 | Copy is written for auditors, not for a 10th-standard reader | Screenshot 1; `EnterpriseOnboardingWizard.tsx` (2,970 lines) headings such as "Technical Architecture & Data Sensitivity (ISO Profile Calibration)" | The stated product principle is contradicted on the very first screen |
| F-04 | S1 | No "I'm not sure" / "Not applicable" answer path | grep result in §1.1 step 3 — **Not found in repository** | The brief requires an unsure answer to create a follow-up item; instead the user must guess or abandon |
| F-05 | S2 | Four competing progress models (4 milestones, 11 stages, 24 stages, 15 stages) | `src/utils/isoImplementationWorkflow.ts:33-63` (24, with `prerequisiteStageIds`); `src/types/journeyEngineTypes.ts:13-31` (15); Command Center consultant bar "Stage 9 of 11"; screenshot 1 "4-Milestone" | The customer cannot tell what "progress" means or how far along they are |
| F-06 | S1 | First post-login screen is an executive dashboard, not a task list | Screenshot 3 / accessibility tree: 8 widgets, 4 tabs, persona selector, ticker, 4 panels | Overwhelms the exact audience Mode A is meant to serve |
| F-07 | S2 | A first-run modal blocks the dashboard and overflows horizontally at 1280 px | Screenshot 3 (content clipped at right edge) | Adds a dismissal step before any work, and looks broken |
| F-08 | S2 | Three competing "what next" surfaces | Command Center "CISO PRIORITY DECISION QUEUE"; sidebar "Next Best Action"; navConfig "Next step" (`next_best_action`) | The brief requires **exactly one** primary action per screen |
| F-09 | S1 | Deep links silently fall back to the Command Center | `/app/implementation_journey` rendered the Command Center with no error; the fallback is `return <CommandCenterDashboard />` at `src/App.tsx:626` | A shared link from a colleague or a help article lands on the wrong screen with no explanation |
| F-10 | S2 | Mobile header overflow at 390 px | Screenshot 2: controls pushed off-screen, horizontal scrollbar | Mobile users cannot reach notifications, theme, language or profile |
| F-11 | S1 | No contextual help registry or glossary | grep: **Not found in repository** | Every acronym ("SoA", "RTP", "CAPA", "ISMS") is unexplained where it is used |
| F-12 | S1 | Four different evidence numbers on one screen | Command Center: "Evidence Fresh 0%", "EVIDENCE HEALTH 87%", "Evidence Freshness 94%", "EVIDENCE VAULT INTEGRITY 95%" | The customer cannot know which number to believe, and none is labelled with its scope |
| F-13 | S2 | "Auto-Fill Sample FinTech Entity" sits in the production registration path | Screenshot 1 (button above the form) | One click fills fabricated company data into a real tenant |
| F-14 | S2 | Status vocabulary mixes verified and declared without labels | "v3.2 Ratified (93/93)", "Accreditation Intact", "Stage 2 PASS", "98% Qualified Attestation" with no provenance | Violates the truthful-status rule (R5) at the point of decision |
| F-15 | S2 | Sidebar (in the running build) exposes 17 technical groups and NIST/Gemini/NC badges | Screenshot 3 / accessibility tree: "Zero Trust (ZTNA) NIST", "Documents & AI Policy Gemini", "Audit & Assurance 5 NC" | Module names, not tasks; badges are unexplained acronyms |
| F-16 | S3 | Sidebar and page titles disagree | Sidebar "Command Centre" vs heading "SKANDA Command Center" vs navConfig label "Overview" | Small thing that undermines orientation |
| F-17 | S3 | Header "LIVE CCM 14ms" shows a latency figure on every screen with no label | Screenshot 1/3 header | A number nobody asked for, presented as a status |
| F-18 | S2 | Settings/administration reachable before any module work, with 12 unread notifications on first login | Header badge "12" on first session | Signals "something is wrong" before the customer has done anything |
| F-19 | S3 | Two labels for the same screen in navConfig ("My tasks" vs "My Work" in the running build) | `navConfig.ts` home links vs running sidebar | Naming drift between design and build |
| F-20 | S2 | Persona switching is implemented as **identity impersonation**, not a view mode | `src/context/GRCContext.tsx:293, 708, 855, 2406, 2447` ("Role Preview & RBAC Impersonation", "Switch current user to match simulated persona") | If reused for experience modes this would change *who you are* — an R3 security violation |

---

## 3. Duplication inventory

The brief's R2 applies: one registry, one questionnaire engine, one roadmap engine, one policy engine, one evidence store, one risk engine, one approval workflow, one Copilot. Current state:

| ID | Concept | Instances found | Evidence | Consolidation |
|---|---|---|---|---|
| D-01 | Roadmap / journey model | **4** | 24-stage ISO workflow (`src/utils/isoImplementationWorkflow.ts:33-63`); 15-stage journey types (`src/types/journeyEngineTypes.ts:13-31`); `GuidedImplementationEngine.tsx` (810 lines); plus `ISOImplementationJourneyModule.tsx`, `ImplementationJourneyLifecycle.tsx`, `MASTRMImplementationJourney.tsx`, `AutomaticComplianceRoadmap.tsx` | Keep the dependency-aware 24-stage model as the single source of task ordering; express the 9 customer stages as **views** over it (deliverable 09) |
| D-02 | Next action | **3** | `NextBestActionEngine` (`src/services/grc/NextBestActionEngine.ts:11-100`, hard-coded scores 96/92/90/84); `NextActionRecommendation` (`isoImplementationWorkflow.ts:16-28`); Command Center decision queue; plus nav "Next step" and "Next Best Action" entries | One deterministic ranker (deliverable 05 §4) |
| D-03 | Workflow / task state | **2+** | `src/services/canonical/WorkflowService.ts:14-90` (universal workflow, seeded `tenant-acme-corp` tasks); `src/components/modules/WorkflowsModule.tsx`; approval flows embedded per module | One activity state machine (deliverable 09) |
| D-04 | Questionnaire / discovery | **5** | `server/services/QuestionnaireEngine.ts`; `QuestionnaireIntelligenceService.ts`; `onboarding/Phase1Registration.tsx` + `EnterpriseOnboardingWizard.tsx` (2,970 lines); `OrganizationalDiscoveryWorkspace.tsx`; `BusinessDiscovery.tsx`; `src/services/grc/organizationalDiscoveryService.ts` | One question schema + one renderer; keep existing stored answers |
| D-05 | Navigation truth | **2 layers, divergent** | `navConfig.ts` (10 destinations / 75 links) is imported by `Sidebar.tsx:6,29,98,114`, but the running bundle renders a different 17-group tree (F-15); `legacyRouteMap.ts:1-4` (375 keys) is generated from `App.tsx` | Ship one registry; verify in a build (deliverable 04) |
| D-06 | Persona / mode | **2 near-misses** | `CanonicalPersona` impersonation (`GRCContext.tsx:293`); "GRC Persona Perspective Selector" tablist on the Command Center | Keep both as *views*; add experience mode as presentation-only (deliverable 08/09) |
| D-07 | Copilot | **1 backend, several entry points** | `/api/ai/copilot-chat` (`server.ts:4633-4678`), `geminiAiChatRoutes.ts:85,168`, `AICopilotWidget.tsx:230`, `CopilotLauncher`, `AIPolicyGeneratorModule` | One Copilot with one grounding layer (deliverable 07) — not a second assistant |
| D-08 | Progress metric computation | **5+ calculators** | `server/services/CompliancePostureCalculator.ts`, `ComplianceEvaluationEngine.ts`, `src/services/evidenceFreshnessService.ts`, `isoImplementationWorkflow.ts:114-160`, plus per-widget maths in dashboards | One metric service that returns value + formula + included record IDs (deliverable 02 Stage 8) |

**One duplication is safe to leave alone:** ZTNA and live-monitoring have their own engines and tables by prior approved design (`docs/ai-guardian/02-integration-dependency-map.md` §2). They are not customer-journey engines and must not be merged.

---

## 4. Unverified, fabricated or contradictory status (R5)

Every item below is a number or status shown to a customer that cannot be traced to stored records, or that contradicts another number on the same screen.

| ID | What is shown | Where | Why it fails R5 |
|---|---|---|---|
| U-01 | **"OVERALL GRC ASSURANCE 96.4%"** with "+5.4% QoQ" and "High Confidence" | Command Center | `server.ts:4640` defaults the Copilot's `readinessScore` to `96.4` — the same figure. No methodology returns a stored-record derivation that a customer can inspect; the "methodology info" is a button, not a query |
| U-02 | **"Evidence Fresh 0% (0 Verified Files)"** | CISO posture panel | Contradicts U-03 and U-04 on the same page |
| U-03 | **"EVIDENCE HEALTH 87%"** | 8-metric assurance panel | Different denominator, no scope label |
| U-04 | **"Evidence Freshness 94% (Auto-harvested via WORM)"** | Live telemetry strip | Third value for the same concept |
| U-05 | **"EVIDENCE VAULT INTEGRITY 95%" … "SHA-256 Valid" … "100% Cryptographic Seal"** | Executive tiles | Three claims, one tile; "100% Cryptographic Seal" is an absolute with no scope |
| U-06 | **"Control Health 95.2% Tested Effective"** vs **"CONTROLS EFFECTIVE 95 / 88 of 93 Verified"** vs **"72 monitored / 68 passing (94%)"** | Three panels | Three control numbers, three denominators |
| U-07 | **"Audit Readiness 92% Stage 1 & 2 Ready"**, **"AUDIT READINESS 98%"**, **"AUDIT READINESS READY"**, **"Stage 2 PASS"** | Command Center | Readiness presented as achieved; also an implicit certification claim ("Accreditation Intact", "v3.2 Ratified (93/93)") |
| U-08 | **"Real-time posture derived from 6 active connectors"**, **"6/6 100% telemetry online"** | Live telemetry strip | Connector count is asserted, not linked to connector records |
| U-09 | **"Real-Time Control Drift Alert: CTRL-IAM-01 … 3 privileged accounts flagged … in Entra ID"** | Live telemetry strip | Presents a specific customer-environment finding; no integration evidence in the walkthrough tenant |
| U-10 | **"CISO PRIORITY DECISION QUEUE"** items citing RSK-014, SCP-001, CTRL-088, GATE-02 with SLA hours | Command Center | The engine that produces these (`NextBestActionEngine.ts:15-100`) hard-codes `priorityScore` and references fixed artefacts (`EV-2026-002`, `BSI`) |
| U-11 | **"Grade A+", "Level 5 CMMI", "Accreditation Intact"** | Executive tiles | Grades with no published rubric and no record linkage |
| U-12 | **"All Engines Operational"** | Footer (`src/App.tsx` layout footer) | Status claim with no health probe behind it |
| U-13 | Seeded ISO 42001 AI system telemetry for one demo tenant | `server/iso42001Routes.ts:166, 217-222` | Demo seeds reachable through real API responses |
| U-14 | **"INTERCEPTED & BLOCKED"** for a client-side keyword match | `src/components/mas/realtime/FEATGenAIRiskSentinel.tsx:274-290` | Fabricated enforcement; already tracked as `docs/ai-guardian/01` G-03 |

**Already documented, not re-litigated here:** the tenant-isolation and AI-claim findings in `docs/skanda-2.0/12` (F-01…F-24) and `docs/ai-guardian/01` (G-01…G-19). This document adds only what a *customer* sees.

---

## 5. What genuinely works, and should be reused

Not everything is a problem. These are the assets the transformation should build on, not replace:

| Asset | Evidence | Why it is the right foundation |
|---|---|---|
| One navigation registry with plain-language labels and technical names | `src/navigation/navConfig.ts:1-11, 27-46, 199-281` | Already expresses the brief's intent: `label` for customers, `technical` for search, `description` for tooltips, `pathForModule` for shareable URLs |
| A generated legacy route map covering 375 keys | `src/navigation/legacyRouteMap.ts:1-4` | Every legacy screen already has a destination, a mode tag and a keep/regroup/enhance decision — the raw material for deliverable 04 |
| Standard page states | `src/components/ui/premium/PageLayout.tsx:12-19, 31-70, 72-107` | `loading` / `empty` / `error` / `no-permission` already exist as a shared contract |
| An honest public landing page | `src/components/landing/LandingPage.tsx:1-6` ("No invented numbers, logos or testimonials") with three audiences | Directly reusable for Stage 1 |
| A 6-step product tour tied to navigation | `src/components/guidance/ProductTour.tsx:27-77` | The mechanism for progressive help already exists |
| Dependency-aware workflow stages with owners and module targets | `src/utils/isoImplementationWorkflow.ts:33-63` | Real prerequisites and default owners per stage — the backbone for guided ordering |
| Sidebar badges computed from records, not invented | `src/components/layout/Sidebar.tsx:120-137` ("Counts come from records already loaded in the app — never invented") | The correct pattern to generalise to every metric |
| A universal workflow service with audit trails | `src/services/canonical/WorkflowService.ts:1-10, 91-298` | One state machine already covers 9 entity types (though its seeds must go) |
| Real engines for risk, evidence, policy, CAPA, management review | `server/services/CapaLifecycleEngine.ts`, `ManagementReviewEngine.ts`, `PolicyGovernanceEngine.ts`, `SecureEvidenceService.ts`, `ComplianceEvaluationEngine.ts` | The guided layer should *call* these, not reimplement them |

---

## 6. Commands run (read-only)

```
ls docs/skanda-2.0 docs/design docs/ai-guardian
wc -l src/navigation/*.ts src/components/guidance/*.tsx src/components/landing/*.tsx
grep -n "experienceMode|ExperienceMode|persona|Perspective" src/App.tsx src/context/GRCContext.tsx src/navigation/*.ts
grep -n "activeModule|onboarding|canUserAccessModule" src/App.tsx
ls src/components/onboarding; wc -l src/components/onboarding/*.tsx
find src server -iname "*workflow*" -o -iname "*roadmap*" -o -iname "*journey*" -o -iname "*questionnaire*" -o -iname "*discovery*"
ls server/services
grep -n "NAV_DESTINATIONS|navConfig|getBreadcrumbs" src/components/layout/Sidebar.tsx src/components/layout/Header.tsx
grep -n "export |interface |loading|empty|error" src/components/ui/premium/PageLayout.tsx
grep -n "target|title|moduleId|steps" src/components/guidance/ProductTour.tsx
grep -c '": {' src/navigation/legacyRouteMap.ts            # 375
grep -c "moduleId: '" src/navigation/navConfig.ts          # 75
grep -rn "I'm not sure|NOT_SURE|NotSure|not_sure" src/components/onboarding/*.tsx src/components/modules/BusinessDiscovery.tsx   # no matches
grep -rln "glossary|Glossary|helpContent|HELP_CONTENT|conceptId" src/components src/data src/services
grep -rn "96.4|readinessScore = 9" server.ts server/dashboardRoutes.ts
curl -s http://localhost:3000/ | grep -o 'src="[^"]*"'     # /assets/index-C_Q5kHMo.js  (built bundle)
ls -l dist/                                                 # index.html 2026-11-12 15:51
PORT=3100 npx tsx server.ts                                 # EADDRINUSE 3000; log: "[static] Serving frontend from: …dist"
```

**Browser steps:** opened `http://localhost:3000/`; captured 1280 and 390 screenshots; clicked "Login as Admin"; captured the Command Center; navigated to `/app/implementation_journey`; inspected the accessibility tree at each step.

**Tests run:** none. No code changed, so no suite is affected by this gate.

---

## 7. Headline

A first-time customer today meets a statutory registration form, four different notions of progress, an executive dashboard, and four contradictory evidence percentages — before being asked a single question about their business. The scaffolding to fix this already exists (a plain-language navigation registry, a shared page-state contract, dependency-aware stages with owners, record-derived badges), but the guided layer that would connect them is missing, and the running build does not yet contain the navigation work that is already in `src/`.

The proposals in deliverables 02–11 are therefore mostly **reuse and wiring**, plus three genuinely new pieces: one help registry, one activity state model with provenance, and one deterministic next-action ranker.
