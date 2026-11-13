# 05 — First-Time Customer Journey (Mode A)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Reference customer | Scenario A: startup, no GRC team, first ISO/IEC 27001:2022 implementation |
| Principle | "Don't make customers learn GRC to use SKANDA. Make SKANDA guide customers through GRC." |
| Existing assets reused | Onboarding/discovery services (M04/M05), implementation journey stage gating (M22), SoA engine (M17), policy governance (M21), CAPA/management review (M25/M26) — doc 02 |

## 1. Journey overview

```mermaid
journey
  title Mode A — from registration to certification readiness
  section Start
    Register & verify email: 3: Admin
    Welcome & choose experience: 4: Admin
    Invite team & departments: 3: Admin
  section Understand
    Organisation discovery (with "I'm not sure"): 4: GRC Manager
    Review & approve recommendations: 4: GRC Manager, CISO
    Choose objective & frameworks: 4: GRC Manager
  section Plan
    Generate roadmap (draft): 5: GRC Manager
    Approve roadmap & owners: 4: CISO
  section Implement
    Scope & context: 4: GRC Manager
    Risk assessment & treatment: 3: GRC Manager, Dept Head
    Statement of Applicability: 3: GRC Manager, CISO
    Policies & controls: 3: GRC Manager, Dept Head
    Collect evidence: 3: Dept Head, Employee
  section Verify
    Internal audit: 3: GRC Manager
    Fix nonconformities: 3: Dept Head
    Management review: 4: CISO
    Readiness evaluation (human decision): 4: CISO
```

## 2. Step-by-step specification

Each step lists: screen (doc 08 ID), what SKANDA does, what the human must do, gate to proceed, and the reused/extended component.

| # | Step | Screen | SKANDA does | Human does | Exit gate | Builds on |
|---|---|---|---|---|---|---|
| 1 | Registration | S-01 | Creates tenant + admin server-side; verifies email; enforces MFA enrolment for admin | Enters org name, work email, password; enrols TOTP | Email verified, MFA enrolled | **New** server registration (none today); `AuthSessionService` hashing |
| 2 | Welcome | S-02 | Shows the welcome message; explains what will happen and time to value | Reads; continues | — | New |
| 3 | Experience selection | S-03 | Asks three questions (Have you implemented a framework before? Do you have a GRC team? Are you certified?) and **recommends** Mode A/B/C | Accepts or changes mode (changeable later in Settings) | Mode stored on tenant + user | New `experience_mode` (doc 09) |
| 4 | Team & departments | S-04 | Suggests departments from industry/size; explains roles in plain language | Invites users, assigns Department Heads | ≥1 GRC owner assigned | M03 + new department entity |
| 5 | Organisation discovery | S-05 | Four-section questionnaire (Organisation, Technology, Operations, Security maturity); every question has **"I'm not sure"** → explanation, examples, Copilot help, option to delegate to a colleague | Answers, delegates, saves progress | Required questions answered or explicitly delegated | `onboardingRoutes` (questions, responses, delegate, completeness) — **add persistence** |
| 6 | Recommendations review | S-06 | Generates **draft** departments, processes, applicable requirements, candidate frameworks, potential risks and first activities, each with "why we suggest this" | Accepts / edits / rejects each; authorised approver approves | Recommendations approved (audit-logged) | `scope/generate`, `scope/approve`, `OrganizationalDiscoveryEngine` |
| 7 | Objective & frameworks | S-07 | Asks "What are you trying to achieve?"; groups frameworks by objective; shows overlap and effort; flags that SOC 2 is an attestation and ISO 31000 is guidance | Selects ISO/IEC 27001:2022; confirms scope & regulatory context | Framework applicability confirmed by authorised user | `frameworkFactory`, catalogue — **no auto-activation** (fixes F-17) |
| 8 | Roadmap generation | S-08 | Builds dependency-aware roadmap (14 reference activities, doc 08 §3) with prerequisites, suggested owners and dates from team size | Reviews; adjusts dates/owners | Roadmap approved by CISO/Top Management | Extend `ImplementationOrchestrationService` (6 stages → activity DAG) |
| 9 | Understand organisation (Clause 4.1) | S-10 workspace | Pre-fills issues from discovery; Copilot drafts context statement | Edits; submits for review | Approved | Discovery data |
| 10 | Define ISMS scope (4.3) | S-10 | Drafts scope from departments/locations/services | Confirms boundaries & exclusions with justification | Approved by Top Management | `scope/approve` |
| 11 | Establish context / interested parties (4.2) | S-10 | Suggests interested parties & requirements | Confirms | Approved | `Clause42StakeholderObligations` (renamed in UI) |
| 12 | Identify departments & processes | S-10 | Lists processes per department | Department Heads confirm their processes | All in-scope departments confirmed | Department entity |
| 13 | Risk assessment (6.1.2) | S-11 | Explains risk in plain language; proposes assets/threats per process; provides likelihood/impact scale with examples | Department Heads rate; GRC Manager reviews | All in-scope processes assessed; methodology approved | Unify risk store (doc 09); reuse `EnterpriseRiskIntelligenceEngine` scoring |
| 14 | Risk treatment (6.1.3) | S-11 | Suggests treatment options and controls; flags above-appetite risks | Choose treatment; owners accept; CISO approves acceptance above appetite | Treatment plan approved; risk acceptances signed | Treatment verification ledger (M15) |
| 15 | Statement of Applicability | S-12 | Pre-populates applicability from treatment; requires justification for every inclusion/exclusion | GRC Manager completes; exclusions dual-approved | Baseline frozen | `SoAGovernanceEngine` (unchanged logic; new prerequisite gate) |
| 16 | Policies & procedures | S-13 | Copilot drafts from templates and context; marks as **AI draft** | Edit; reviewer approves; owner publishes; employees acknowledge | Required policies published | `PolicyGovernanceEngine` dual sign-off |
| 17 | Implement controls | S-10 | Turns SoA controls into activities with plain explanations and accepted evidence types | Owners implement; mark "ready for evidence" | Implementation attested by owner | Control entity (implementation state) |
| 18 | Collect evidence | S-14 | Issues evidence requests with expected formats and examples; scans uploads; AI summarises | Upload; reviewer (≠ uploader) approves | Required evidence approved and unexpired | Unified evidence entity; scanner |
| 19 | Internal audit (9.2) | S-15 | Proposes audit programme and checklist; sampling helper (Mode B link) | Independent auditor executes; records findings | Audit report approved | Audit module (server-side persistence) |
| 20 | Nonconformities (10.2) | S-16 | Creates CAPA per finding; RCA guidance | Owners fix; effectiveness verified | All major NCs closed or with approved plan | `CapaLifecycleEngine` |
| 21 | Management review (9.3) | S-17 | Assembles required inputs from live data | Top Management holds review; records decisions | Minutes approved | `ManagementReviewEngine` |
| 22 | Readiness evaluation | S-18 | Shows checklist of objective prerequisites with evidence links; **never states "ready"** | Authorised user records readiness decision and rationale | Decision recorded (audit-logged) | Replaces score-based readiness (F-08) |

## 3. Guidance mechanics (apply to every step)

| Mechanic | Rule |
|---|---|
| Plain language first | Title and first sentence in plain English; ISO reference shown as secondary "Technical reference: ISO/IEC 27001:2022 clause 6.1.2". |
| "I'm not sure" | Always available; opens explanation, example answers for the customer's industry, Copilot, and "ask a colleague". Unanswered-but-delegated questions do not block unrelated steps. |
| Next action | Home always shows a single next recommended action derived from the roadmap DAG (first unblocked, highest-priority activity assigned to the user). |
| AI boundaries | Copilot may draft, explain, pre-fill; status changes require a human with the right permission (operating rule 12). |
| Progress | Percent complete = approved activities ÷ applicable activities (doc 14 §5). Uploads alone never count. |
| Escape hatch | "Switch to Professional view" available at any time; returns to Mode A without data change. |

## 4. Time-to-value targets (to be validated) [A]

| Milestone | Target |
|---|---|
| Registration → discovery started | < 10 minutes |
| Discovery complete → approved roadmap | < 1 working day |
| First policy published | < 1 week |

## 5. Failure points observed in the current product [V]

| Current behaviour | Evidence | Mode A fix |
|---|---|---|
| After the survey, users land in a dense Command Centre | `App.tsx:260-268`; `CommandCenterDashboard` | Home with single next action |
| Journey starts with five frameworks pre-selected | `ImplementationOrchestrationService.ts:226-237` | Explicit selection with applicability confirmation |
| Dashboards show 96.4 % readiness for a brand-new tenant | `ComplianceHealthService.ts:52` | Calculated metrics; empty states |
| SoA reachable before risk work | Sidebar `statement_of_applicability` | Prerequisite gate with explanation |
| ISO clause numbers as titles | doc 02 §5 | Plain-language labels |
