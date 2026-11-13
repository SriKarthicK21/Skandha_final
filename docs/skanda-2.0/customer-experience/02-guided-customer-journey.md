# 02 — Guided Customer Journey (nine stages)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. |
| Design rule | Every stage is a **view over existing engines**. New UI is allowed; new engines are not. Where a stage needs a capability that does not exist, it is marked **NEW (ADR required)** and carried into `10-implementation-roadmap.md`. |
| Reading level | All customer-facing copy targets a 10th-standard reader: short sentences, active voice, one idea per line, every acronym expanded on first use. |
| Modes | A = Guided, B = Professional, C = Continuous. A stage is shown in every mode unless a row says otherwise; the *presentation* differs, never the permission or the data. |

---

## 1. How the nine stages map onto what already exists

| Stage | Exists today? | Reuse | Gap to close |
|---|---|---|---|
| 1 Welcome | **No.** The app forces legal-entity registration as the first screen (`src/App.tsx:192-213`) | `LandingPage.tsx:1-6` (honest copy, three audiences) | A welcome step that asks "which describes you?" and recommends a mode |
| 2 Understand your business | **Partial**, five overlapping questionnaire surfaces (D-04 in `01`) | `EnterpriseOnboardingWizard.tsx`, `BusinessDiscovery.tsx`, `OrganizationalDiscoveryWorkspace.tsx`, `server/services/WorkflowService`… plus `BusinessDiscoveryService.ts` | One question schema, "I'm not sure" answers, multi-contributor save/resume |
| 3 Compliance objectives | **Partial.** Framework selection exists but recommendation logic was not found as a single service | `navConfig` `frameworks`, `SmartFrameworkCrosswalkSelector.tsx`, `server/frameworkFactoryRoutes.ts` | "Why recommended" traced to specific answers; explicit confirmation before activation |
| 4 Where you stand | **Partial.** Gap assessment + control library exist | `gap_assessment` module, `statement_of_applicability`, `ComplianceEvaluationEngine.ts` | Every result labelled **Declared by customer** |
| 5 Personalised roadmap | **Yes, fragmented.** 24-stage workflow with prerequisites and owners | `src/utils/isoImplementationWorkflow.ts:33-63`; `GuidedImplementationEngine.tsx` | One roadmap view; activity cards with the seven required fields |
| 6 Guided implementation | **Partial.** `GuidedImplementationEngine.tsx` (810 lines) exists but is one of four journey surfaces | The engine + the underlying modules it opens | Task workspace that hides module names; existing modules run behind it |
| 7 Verify implementation | **Yes.** Evidence review, control testing, internal audit, CAPA, management review all exist | `SecureEvidenceService.ts`, `CapaLifecycleEngine.ts`, `ManagementReviewEngine.ts`, `control_testing` | Separation-of-duties enforcement surfaced in the UI, not only server-side |
| 8 Certification readiness | **No trustworthy version.** Eight contradictory figures (U-01…U-11) | `readiness_cert`, `CompliancePostureCalculator.ts` | Counts by provenance + a public methodology page |
| 9 Continuous compliance | **Yes** (B/C modules) but shown as all screens at once | `monitoring` destination, `ContinuousComplianceEngine.ts`, `evidenceFreshnessService.ts` | One prioritised activity list instead of six monitoring screens |

---

## 2. Stage specification

### Stage 1 — Welcome

| Field | Detail |
|---|---|
| Screen | Full-width, centred, one question. No sidebar, no header metrics. |
| Inputs | One choice: *"This is my first ISO implementation" · "We are already certified" · "We are maintaining an existing programme" · "I'm just exploring"*. Optional: organisation name. |
| Outputs | A recommended mode (A/B/C), stored as a **per-user preference with an organisation default**; a starting stage. |
| Engines reused | Session/auth (`server/authRoutes.ts`), tenant context (`server/lib/requestIdentity.ts:17`), navigation registry (`navConfig.ts`) |
| Exit criteria | Mode recommended and accepted (or "decide later"), and the welcome is marked seen for this user. |
| Mode | All three (B/C users see the same four choices, worded for them). |
| Plain-language copy | **Heading:** "Welcome to SKANDA." **Body:** "We will help you work out what your organisation needs to do about information security, privacy and AI — then guide you through it, one step at a time." **Question:** "Which of these sounds most like you?" **Options:** "This is our first time. We have no compliance team." / "We are certified and keeping it up to date." / "We have a programme and want to improve it." / "I am only looking for now." **After choice:** "We will start with plain-language mode. You can switch at any time under **Your settings** — your access and data do not change." |
| What must NOT happen | No framework is selected, no tenant record is created beyond the session, no metric is shown. |

### Stage 2 — Understand your business

| Field | Detail |
|---|---|
| Screen | One question per card, vertical flow, progress "Question 4 of 18", "Save and come back" always visible. |
| Inputs | Organisation profile, industry, products/services, departments, headcount, locations, infrastructure, cloud services, business applications, customer data, employee data, personal data, AI usage, vendors, existing practices. |
| Answer types | Yes / No / Partly / Not applicable / **I'm not sure**. Conditional branching on the previous answer. |
| Outputs | Stored answers with author and timestamp; `I'm not sure` creates a **follow-up item** (never a silent "No"); a completeness indicator per section, computed from answered questions only. |
| Engines reused | The existing discovery/questionnaire storage and `server/services/BusinessDiscoveryService.ts`, `OrganizationalDiscoveryEngine.ts`; tenant from token (`requestIdentity.ts:17`) |
| Exit criteria | Every required section either answered or explicitly deferred ("I don't know yet" counts as answered-with-follow-up). |
| Mode | All. In B, sections collapse into a single form with jump-to-section. |
| Plain-language copy | **Card:** "Do people outside your company log in to your systems?" **Help one-liner:** "For example, customers, suppliers, or contractors." **Why we ask:** "This decides whether we need to look at access controls for outsiders." **Unsure option:** "I'm not sure — ask someone for me" → creates a follow-up assigned to the organisation administrator. |
| Gap | Today no `I'm not sure` path exists anywhere (grep: no matches). This is the single highest-value change in the whole journey. |

### Stage 3 — Compliance objectives

| Field | Detail |
|---|---|
| Screen | Eight plain-language goals as multi-select cards, then a shortlist of standards with one line each. |
| Inputs | Goal selection (protect company information, security governance, protect personal information, responsible AI, meet customer requirements, prepare for certification, regulatory obligations, continuity). |
| Outputs | Recommended frameworks, **each with "why this was recommended" listing the exact answers** that triggered it; the customer confirms or declines each; nothing is activated without confirmation. |
| Engines reused | `frameworks`, `crosswalk`, `iso27701_pims`, `dpdp`, `mas_trm`, `iso42001` destinations; framework master data already in the repository (`src/data/iso42001MasterData.ts` for AI; ISO 27001 sets used by the existing modules) |
| Exit criteria | At least one framework confirmed, or an explicit "not yet" with a note. |
| Mode | All. B/C see the same cards plus a "show mapping detail" link. |
| Plain-language copy | **Recommendation:** "We suggest **ISO/IEC 27001** because you said you handle customer data and your customers ask for security evidence. It is the most common way to prove you protect information." **Confirmation:** "Add ISO/IEC 27001 to our plan?" → **Add to plan** / **Not now**. |
| Rule | Recommendation is deterministic and explainable (`05` §4 shows the ranking used for activities; the same trace pattern applies here). AI may summarise the reason; it may not choose the framework (R7). |

### Stage 4 — Where you stand

| Field | Detail |
|---|---|
| Screen | 8–12 practical questions ("Do you use individual accounts?", "Is multi-factor login switched on for email and admin tools?", "Do you review who has access, and how often?", "Do you test restoring a backup?"), then a result summary. |
| Inputs | Answers in the same five-value vocabulary as Stage 2. |
| Outputs | Preliminary control mappings from verified master data; every result labelled **Declared by customer**; identified gaps in plain language with a "what this means" line. |
| Engines reused | `gap_assessment`, `control_library`, `statement_of_applicability`, `ComplianceEvaluationEngine.ts`, `CompliancePostureCalculator.ts` |
| Exit criteria | All baseline questions answered; gap summary acknowledged. |
| Mode | All. |
| Plain-language copy | **Result:** "You told us multi-factor login is **not** switched on for admin tools. This is one of the first things an auditor checks. We have added it to your plan as **High priority**." |
| Rule | Never renders the word "Compliant" from an answer. Provenance label is mandatory (`09` §3). |

### Stage 5 — Personalised roadmap

| Field | Detail |
|---|---|
| Screen | Ordered activity list grouped by the 9 stages; today's recommendation pinned at the top; every card identical in structure. |
| Inputs | Profile, confirmed frameworks, baseline gaps, existing controls, departments, priorities. |
| Outputs | Activities with: **Task · Why it matters · Steps · Evidence required · Suggested owner · Approver · Dependencies · [Start this activity]**. |
| Engines reused | `src/utils/isoImplementationWorkflow.ts:33-63` (24 stages, `prerequisiteStageIds`, `defaultOwner`, `targetModuleId`); `GuidedImplementationEngine.tsx`; `frameworks`/`implementation_journey` modules |
| Exit criteria | At least one activity started; dependencies visible and explained. |
| Mode | All. B can also open the underlying module directly from the card. |
| Worked example | **Task:** "Establish an Information Security Policy." **Why:** "ISO 27001 requires a documented policy approved by leadership. It is the foundation for every other control." **Steps:** 1) Review the suggested policy 2) Change anything that does not fit your company 3) Assign an owner 4) Submit for approval 5) Publish. **Evidence:** the approved policy and its approval record. **Suggested owner:** Information Security Owner. **Approver:** Organisation Administrator. **Dependencies:** Company & scope (done). |
| Rule | Exploration is never blocked — a locked activity can be opened and read; only formal completion respects dependencies (`09` §2). |

### Stage 6 — Guided implementation

| Field | Detail |
|---|---|
| Screen | Task workspace: header (task, owner, due), "What to do", "What you need", "What happens next", the working area, and an evidence panel. |
| Inputs | Whatever the underlying activity needs (policy text, control notes, access list, vendor details). |
| Outputs | Work saved against the existing module; an activity moves to **Ready for completion** only when its required artefacts exist. |
| Engines reused | Existing modules opened *behind* the task: access management + control assessment for "Review employee access permissions"; evidence + policy engines for "Upload your approved security policy"; `SecureEvidenceService.ts`, `PolicyGovernanceEngine.ts` |
| Exit criteria | Required artefacts present; submitter confirms. |
| Mode | All. In A the module name is hidden ("Review who can get in" rather than "Control Assessment"); in B the module name is shown as a secondary label. |
| Plain-language copy | **Panel:** "What you need: a list of people with admin access, and the date it was last checked." **Next:** "When you submit, your reviewer checks it. You cannot approve your own work." |

### Stage 7 — Verify implementation

| Field | Detail |
|---|---|
| Screen | Reviewer queue, evidence viewer, control test form, finding/CAPA record, management review pack. |
| Inputs | Reviewer decision, test result, finding severity, CAPA action, management review minutes. |
| Outputs | Provenance advances **Evidence submitted → Reviewed → Verified**; findings and CAPA records; management review record. |
| Engines reused | `SecureEvidenceService.ts`, `CapaLifecycleEngine.ts`, `ManagementReviewEngine.ts`, `control_testing`, `internal_audit`, `findings_capa`, `remediation_desk`, `management_review` |
| Exit criteria | Every completed activity has a reviewer decision that is not the submitter, where the framework requires independence. |
| Mode | B/C primary; A sees a simplified "waiting for review" state. |
| Rule (R7 / SoD) | The person who completes a task cannot be its only verifier. The existing ISO 42001 AI-SIA approval already blocks self-approval; the same guard must apply here (`09` §5). |

### Stage 8 — Certification readiness

| Field | Detail |
|---|---|
| Screen | Six transparent rows — completed, pending, missing evidence, open risks, open findings, pending approvals — each with a count, a provenance breakdown, and a link to the records. Plus a "How this is calculated" page. |
| Inputs | None (read-only). |
| Outputs | Counts **by provenance** (`Declared` / `Evidence submitted` / `Reviewed` / `Verified` / `Expired`) and a stated scope ("ISO/IEC 27001 only · 42 in-scope requirements · as of 13 Nov 2026"). |
| Engines reused | `readiness_cert`, `CompliancePostureCalculator.ts`, evidence freshness service |
| Exit criteria | Not applicable — this is a report. |
| Mode | A shows three lines (what is done, what is missing, what to do next). B/C show the full breakdown and export. |
| Rule (R5, R6) | **No single unexplained percentage.** No "ready", "pass" or "certified" claim. The only permitted wording is descriptive: "34 of 42 requirements have verified evidence." If a score is shown, it is shown with its formula and the record IDs behind it, on the same screen. |

### Stage 9 — Continuous compliance

| Field | Detail |
|---|---|
| Screen | One prioritised activity list: expiring evidence, due policy reviews, risk reassessments, open findings, CAPA due dates, AI governance actions, monitoring signals that need a human. |
| Inputs | None (read-only), plus "snooze with reason" / "assign" actions. |
| Outputs | A dated queue, each item linking to the record that produced it. |
| Engines reused | `monitoring` destination, `ContinuousComplianceEngine.ts`, `evidenceFreshnessService.ts`, `live_monitoring`, `integrations` |
| Exit criteria | Not applicable. |
| Mode | C primary; A/B see the same list filtered to what they own. |
| Rule | Items are shown as activities, never as a wall of monitoring screens. If a signal has no stored record, it is not shown. |

---

## 3. Cross-stage rules

1. **One primary action per screen.** Everything else is secondary, visually subordinate, and never a second filled button.
2. **Progress is a query, not a number.** The only progress model shown is the activity state model in `09`; the 4-milestone, 11-stage, 15-stage and 24-stage vocabularies are collapsed into it.
3. **Every status carries provenance**, on the same line, at the same size (not a tooltip-only).
4. **Every metric shows its scope.** A number without "what it covers" is not rendered.
5. **Nothing is activated, approved or closed by AI.** Drafts are labelled "AI-drafted — needs your review" (`07`).
6. **Exploration is free; completion is gated.** Blocked activities explain the prerequisite in one sentence with a link.
7. **Resumable and multi-contributor.** Every stage saves per question and attributes the author.
8. **Mode switch changes nothing but presentation.** Verified by the tests in `11` §2.4.

## 4. Plain-language copy standard

| Do | Don't |
|---|---|
| "Proof that you do what you say — for example, a screenshot of the setting switched on." | "Evidentiary artefact" |
| "The list of rules you chose to follow." | "Statement of Applicability" (use once, then the plain phrase) |
| "The person who checks your work." | "Approver (SoD-enforced)" |
| "We could not save this. Try again in a moment." | "PERSISTENCE_UNAVAILABLE" |
| Expand an acronym on first use: "multi-factor authentication (MFA)" | Use MFA on first mention |
| Max 20 words per sentence in guided copy | Multi-clause sentences joined by semicolons |

A glossary of the 40 terms a customer will meet is specified in `06` §3; every guided string references a concept ID rather than owning its own copy.
