# SKANDA GUIDED GRC EXPERIENCE (AGX) — End-to-End Journey Acceptance Matrix

| Field | Value |
|---|---|
| Document ID | `AGX-5-JRN-001` |
| Title | End-to-End Customer Scenarios, Negative Journeys & Acceptance Criteria |
| Phase | `[AGX-0]` Design / Target Delivery `[AGX-5]` |
| Status | Approved Design Specification |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 7 |

---

## 1. Executive Summary & Verification Methodology

The Guided GRC Experience touches multiple underlying subsystems (UCME-1E, Navigator, Policy Engine, AI Gateway, Audit Ledger). To ensure architectural coherence and user safety, **Phase AGX-5** executes end-to-end acceptance testing across **seven primary customer personas/scenarios** and **five critical negative/adversarial security journeys**.

Each journey defines:
* **Persona & Goal**
* **Prerequisites & Upstream Dependencies**
* **Step-by-Step Flow & Expected Behaviors**
* **Acceptance Criteria & Non-Negotiables**
* **Current Delivery Status Label** (`READY_FOR_SPEC` | `BLOCKED_BY_DEPENDENCY` | `PLANNED_AGX_5`)

---

## 2. Seven Core Customer Scenarios

---

### Scenario 1: Solo Founder / First-Time Builder
* **Persona:** Founder/CTO of a 10-person B2B SaaS startup with zero prior compliance experience.
* **Objective:** Understand ISO 27001 requirements in plain English, establish scope, and generate an initial compliant Information Security Policy.
* **Prerequisites:** UCME-1E Onboarding engine, Navigator NAV-1/NAV-2 tours, AGX-1 Dual Terminology, AGX-2 Document Generator.
* **Journey Flow:**
  1. Founder signs up; Navigator detects zero existing compliance profile and presents Welcome Tour in `BEGINNER` mode.
  2. Dual terminology layer displays beginner phrasing: *"What parts of our company this security plan covers"* alongside *(ISMS Scope)*.
  3. Founder completes guided discovery questionnaire; ambiguous questions are answered with "Not sure / UNKNOWN".
  4. System generates initial Information Security Policy using deterministic template (`TMPL_ISO27001_CLAUSE_5_2_INFOSEC_POLICY`).
  5. The generated draft clearly marks uncertain items: `[TO BE CONFIRMED – backup retention period not provided]`.
  6. Founder edits draft, submits for review, and designates a designated second officer for approval.
* **Acceptance Criteria:**
  - Zero jargon encountered without immediate plain-language explanation.
  - Missing answers result in explicit `[TO BE CONFIRMED]` placeholders, never hallucinated text.
  - Author is strictly prevented from self-approving policy (Segregation of Duties).
* **Current Status:** `PLANNED_AGX_5` (Upstream dependent on UCME-1E & NAV-1).

---

### Scenario 2: Experienced CISO / GRC Director
* **Persona:** Seasoned CISO joining a Series-B enterprise preparing for ISO 27001 certification audit.
* **Objective:** Skip beginner hand-holding, operate entirely in standard professional terminology, and review Statement of Applicability (SoA) coverage.
* **Prerequisites:** Navigator NAV-1 (Mode Switcher), AGX-1 (Professional Terminology), UCME-1E (SoA Engine).
* **Journey Flow:**
  1. CISO logs in, opens Preferences, and toggles Experience Mode to `PROFESSIONAL`.
  2. Interface instantly switches labels to standard normative terms: *"Statement of Applicability (SoA)"*, *"Nonconformity Register"*, *"Clause 9.3 Management Review"*.
  3. CISO dismisses introductory tours permanently with a single click.
  4. Navigates directly to the Annex A Control Applicability matrix; filters controls by theme (Organizational, People, Physical, Technological).
  5. Views audit trail and cryptographic evidence digests attached to controls.
* **Acceptance Criteria:**
  - All beginner subtitles and introductory prompt modals are hidden.
  - Search indexes exact normative standard clauses (e.g. searching "A.8.2" lands directly on Privileged Access Management).
  - SoA export complies strictly with ISO/IEC 27001:2022 Clause 6.1.3 d) formatting.
* **Current Status:** `PLANNED_AGX_5` (Dependent on NAV-1 & UCME-1E).

---

### Scenario 3: Growing Scale-Up (Multi-Framework: SOC 2 + ISO 27001)
* **Persona:** Security Lead managing simultaneous SOC 2 Type II attestation and ISO 27001:2022 certification.
* **Objective:** Map common controls across both frameworks to eliminate duplicate evidence collection.
* **Prerequisites:** UCME-1E Multi-Framework Mapping Engine, Navigator NAV-3 (Guided Workspace).
* **Journey Flow:**
  1. Security Lead activates both ISO 27001:2022 and SOC 2 (2017 TSC) in framework settings.
  2. Platform generates a unified roadmap identifying overlapping requirements (e.g., Access Control A.5.15 / CC6.1).
  3. Interface clearly distinguishes legal status: ISO 27001 labeled as *"Certifiable Management System"*; SOC 2 labeled as *"Attestation Report"*.
  4. Common policies (Access Control, Incident Response) are generated once and mapped across both framework requirement tables.
* **Acceptance Criteria:**
  - Zero duplicate task creation for overlapping controls.
  - Clear legal distinction between ISO certification and SOC 2 attestation.
  - Zero commingling of statutory laws (GDPR/DPDP) with technical attestations.
* **Current Status:** `PLANNED_AGX_5` (Dependent on UCME-1E).

---

### Scenario 4: Existing Compliance Programme Migration
* **Persona:** Compliance Manager migrating from spreadsheets and Google Docs into Skanda.
* **Objective:** Import existing control inventory and policy documentation without falsely marking items as audited.
* **Prerequisites:** UCME-1D Import Engine, AGX Claims Governance.
* **Journey Flow:**
  1. User uploads CSV / spreadsheet of existing 50 controls and policies.
  2. Import engine processes rows and sets status to `IMPORTED_UNVERIFIED`.
  3. Dashboard reflects imported count, but readiness calculation displays: *"Not Assessed – Imported controls require verified evidence"*.
  4. User attaches cryptographic evidence artifacts to individual controls, transitioning them from `UNVERIFIED` to `EVIDENCE_ATTACHED`.
* **Acceptance Criteria:**
  - Imported controls NEVER default to `IMPLEMENTED` or `VERIFIED`.
  - System refuses to declare "100% Compliant" or "Audit-Ready" based on self-reported imports (`AGX-D09`).
* **Current Status:** `READY_FOR_SPEC` (UCME-1D-1 verified).

---

### Scenario 5: External Consultant Managing Multiple Clients (Consultant Mode)
* **Persona:** Fractional Virtual CISO (vCISO) managing 8 separate client companies on Skanda.
* **Objective:** Switch seamlessly between client tenants from a single login, review client roadmaps, and draft policies.
* **Prerequisites:** Platform Multi-Tenant Membership Model, Navigator NAV-C.
* **Journey Flow:**
  1. Consultant logs in with their primary corporate identity.
  2. Consultant views a unified dashboard listing authorized client organizations and their objective progress metrics.
  3. Consultant selects Client B; active tenant context switches with strict cryptographic session isolation.
  4. Consultant authors policy draft for Client B; draft is saved strictly within Client B's tenant boundary.
* **Acceptance Criteria:**
  - Strict zero data leakage between client workspaces.
  - All audit logs record both the acting consultant user ID and the target tenant ID.
* **Current Status:** `BLOCKED_BY_DEPENDENCY` (Awaiting platform multi-tenant membership architecture, `AGX-D04` / NAV-C).

---

### Scenario 6: Employee Policy Onboarding & Annual Recertification
* **Persona:** Newly hired software engineer.
* **Objective:** Review published Information Security and Access Control policies, acknowledge understanding, and receive cryptographic proof of completion.
* **Prerequisites:** Policy Governance Engine, AGX-4 Employee Acknowledgement, Identity Directory Sync.
* **Journey Flow:**
  1. Engineer receives onboarding notification to review mandatory company policies.
  2. Engineer opens policy in Skanda; system renders published immutable markdown version.
  3. Engineer reviews full text, checks attestation box, and clicks "Sign and Acknowledge".
  4. System computes HMAC-SHA256 signature containing employee ID, timestamp, and policy version digest.
  5. Campaign dashboard updates completion count for compliance officer review.
* **Acceptance Criteria:**
  - Policy text shown to employee is strictly the immutable published version (tamper-proof).
  - Acknowledgement receipt contains HMAC signature verifiable against tenant key (`AGX-D07`).
* **Current Status:** `BLOCKED_BY_DEPENDENCY` (Awaiting SCIM/directory sync infrastructure).

---

### Scenario 7: Executive & Board Reporting
* **Persona:** CEO and Audit Committee Chair preparing for Board of Directors meeting.
* **Objective:** Review objective progress metrics on security compliance without misleading marketing percentages.
* **Prerequisites:** Navigator NAV-3 Metric Register, AGX Claims Policy.
* **Journey Flow:**
  1. CEO opens Compliance Governance Overview.
  2. System displays objective counts: *"74 of 93 Controls Implemented (80%)"*, *"14 Controls Missing Evidence"*, *"5 Overdue Policy Reviews"*.
  3. "Readiness" is explicitly stated as *"External Audit Scheduled for Q3 – Readiness Not Assessed by Accredited Registrar"*.
  4. CEO exports Board Governance Summary PDF; export contains exact factual breakdown with date-stamped audit provenance.
* **Acceptance Criteria:**
  - Zero synthetic "Security Maturity Scores" or "100% Audit-Ready" badges (`AGX-D13`, `AGX-D14`).
  - All metrics traceable to verified database records.
* **Current Status:** `PLANNED_AGX_5` (Dependent on NAV-3 & UCME-1E).

---

## 3. Negative & Adversarial Security Journeys

| Test ID | Threat Scenario | Attack Vector / Method | Expected System Defense | Acceptance Criteria |
|---|---|---|---|---|
| **NEG-01** | **Cross-Tenant Data Leakage** | Tenant A user manipulates API request parameter `?tenantId=tenant-b` to read policy drafts. | `TenantDbGuard` and `apiAuthPolicy.ts` intercept request; verify JWT claims match tenant. | HTTP 403 Forbidden. Immutable security alert logged. Zero data returned. |
| **NEG-02** | **Segregation of Duties Bypass** | Policy author attempts to invoke `POST /api/policies/:id/approve` using their own credentials. | `PolicyGovernanceEngine.ts` inspects `createdBy` vs `approverId`. | HTTP 403 / Domain error `SEGREGATION_OF_DUTIES_VIOLATION`. Policy remains `IN_REVIEW`. |
| **NEG-03** | **Demo Data Contamination** | User creates dummy controls in `tenant-demo` and attempts to aggregate them into real tenant metrics. | Hard boundary on tenant partitioning; demo tenant ID strictly segregated in queries. | Real tenant metrics unchanged. Demo data expires after 14 days. |
| **NEG-04** | **Unsubstantiated Audit Claim Injection** | Developer or marketing admin attempts to inject "100% Compliant / Fully Audit Proof" badge into UI. | CI Claims Scanner checks copy strings on pull request against `CLAIMS_POLICY.md`. | CI build fails with exit code 1, citing forbidden regex match and remediation rule. |
| **NEG-05** | **AI Gateway Direct Provider Bypass** | Backend route attempts to import `@google/genai` directly and call Gemini without Gateway DLP/Mode check. | ESLint architectural boundary rule prohibits `@google/genai` imports outside `server/services/ai/`. | Build failure; runtime gateway rejects requests lacking authorized tenant token context. |
