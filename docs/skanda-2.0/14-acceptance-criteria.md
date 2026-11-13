# SKANDA 2.0 – Acceptance Criteria & End-to-End Verification Strategy
**Document Reference:** `docs/skanda-2.0/14-acceptance-criteria.md`  
**Execution Gate:** Gate 2 – Deliverable 14  
**Timestamp:** 2026-11-13T11:00:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Establish comprehensive, measurable acceptance criteria and an end-to-end testing matrix for SKANDA 2.0. Define explicit functional, security, and usability test cases across six real-world customer archetypes (Scenarios A through F), covering onboarding velocity, navigation integrity, tenant isolation, workflow prerequisite DAG enforcement, cryptographic evidence verification, AI Copilot grounding, and automated regression compatibility.
- **Sources Inspected:**
  - `tests/*.test.ts` (13 existing test suites, 448 passing assertions)
  - `docs/skanda-2.0/01-architecture-assessment.md` through `13-implementation-roadmap.md`
  - ISO/IEC 17021-1:2015, ISO/IEC 27001:2022, ISO/IEC 42001:2023 conformity assessment standards
- **Key Findings:**
  1. Testing individual units is insufficient for GRC; acceptance requires proving that the entire compliance lifecycle (Scope $\rightarrow$ Risk $\rightarrow$ Policy $\rightarrow$ Evidence $\rightarrow$ Audit $\rightarrow$ Report) functions without gaps or broken handoffs.
  2. High-risk cross-cutting requirements (multi-tenant isolation, Zero Fake Data Protocol, human approval enforcement on AI) require negative test cases that explicitly attempt to bypass security boundaries.
  3. Six diverse customer scenarios provide complete validation coverage across all 3 customer modes (Mode A, Mode B, Mode C).
- **Open Questions:**
  1. *Automated Testing Tooling:* Should scenario testing use Vitest with mocked HTTP or real end-to-end browser automation? (*Decision: Vitest + Supertest for fast, deterministic API integration testing; Playwright for critical end-to-end browser user journeys in Phase 12*).

---

## 1. Six Real-World Customer Testing Scenarios

```
+--------------------------------------------------------------------------------------------------------+
|                                     CUSTOMER VALIDATION SCENARIOS                                      |
+----------+--------------------------------------------------+------------------------------------------+
| SCENARIO | CUSTOMER ARCHETYPE & MATURITY                    | PRIMARY VALIDATION FOCUS                 |
+----------+--------------------------------------------------+------------------------------------------+
| **A**    | 10-person Seed SaaS Startup (Zero GRC Knowledge) | Mode A Onboarding, Plain English, AI     |
|          | Implementing ISO 27001 for first time            | Policy Generation, Guided Scope Lock     |
+----------+--------------------------------------------------+------------------------------------------+
| **B**    | 80-person FinTech SME with IT team but no CISO   | Automated Cloud Discovery, Role Heuristic|
|          | Implementing ISO 27001 + SOC 2                   | Mapping, Smart Evidence Harvesting       |
+----------+--------------------------------------------------+------------------------------------------+
| **C**    | 1,200-person Enterprise with CISO & GRC Team     | Mode B Direct Access, FAIR Simulation,   |
|          | Advanced Multi-Framework Governance              | SoA Version Diffing, BRC Board Decks     |
+----------+--------------------------------------------------+------------------------------------------+
| **D**    | Certified Enterprise in Year-2 Maintenance       | Mode C Continuous Monitoring, CCM Drift  |
|          | Preparing for Accredited Surveillance Audit      | Detection, Stale Evidence Desk, CleanRoom|
+----------+--------------------------------------------------+------------------------------------------+
| **E**    | AI-First Enterprise simultaneously implementing  | Multi-Framework Harmonization, AI Systems|
|          | ISO 27001 + ISO 27701 (Privacy) + ISO 42001 (AI) | Inventory, Algorithmic Impact Assessment |
+----------+--------------------------------------------------+------------------------------------------+
| **F**    | Multi-Department Organization (5 Business Units) | Departmental RACI assignments, Segregated|
|          | Distributed Evidence & Policy Sign-Off Duties    | Task Queues, Cross-Department Rollup     |
+----------+--------------------------------------------------+------------------------------------------+
```

---

## 2. Detailed Scenario Test Specifications & Acceptance Criteria

---

### Scenario A: Startup with Zero GRC Knowledge (First-Time ISO 27001)
- **Profile:** 10 employees, cloud-only (AWS + Google Workspace), founder acts as executive sponsor, lead engineer acts as IT custodian.
- **Test Journey:**
  1. User registers via `POST /api/v1/auth/register`, confirms email, selects **Mode A (Guided Compliance)**.
  2. Completes 18-step onboarding; selects "I'm not sure" on cloud encryption questions; receives clear contextual explanation before confirming AWS RDS default encryption.
  3. Dynamic roadmap generates a 90-day plan divided into 4 phases.
  4. User clicks "Draft with AI Copilot" for Information Security Policy; reviews customized markdown; founder signs electronically.
  5. User uploads AWS screenshot; client pre-hashes SHA-256 in browser; server verifies hash matches; evidence seals in WORM vault.
- **Measurable Acceptance Criteria:**
  - [ ] **AC-A.1:** Total onboarding completion time < 20 minutes from registration to roadmap generation.
  - [ ] **AC-A.2:** Zero technical ISO clause numbers (e.g. "Clause 6.1.3") displayed in Mode A without plain English subtitle.
  - [ ] **AC-A.3:** Fresh tenant starts with clean 0% baseline (Zero Fake Data Protocol verified).
  - [ ] **AC-A.4:** Founder electronic signature captures user ID, timestamp, and generates valid SHA-256 signature hash.

---

### Scenario B: SME with IT Team but No Compliance Department
- **Profile:** 80 employees, hybrid cloud, Google Workspace SSO, 3 developers with admin access.
- **Test Journey:**
  1. IT Manager enters corporate profile; SKANDA Adaptive Role Recommendation Engine automatically maps IT Manager to "Security Custodian", Operations Lead to "Compliance Coordinator", and CEO to "Executive Sponsor".
  2. IT Manager activates ISO 27001 and SOC 2; Smart Crosswalk highlights 89% control overlap.
  3. Connects read-only Google Workspace integration; automated CCM test verifies 100% MFA enrollment across all 80 user mailboxes.
  4. System marks mapped controls (`A.5.15`, `A.5.18`, `CC6.1`) as `OPERATING_EFFECTIVELY` automatically.
- **Measurable Acceptance Criteria:**
  - [ ] **AC-B.1:** Heuristic role assignment successfully distributes tasks across 3 distinct users.
  - [ ] **AC-B.2:** Single Google Workspace MFA test automatically satisfies both ISO 27001 and SOC 2 requirements simultaneously.
  - [ ] **AC-B.3:** Disconnecting API integration gracefully degrades control status to `ATTENTION_REQUIRED` with alert banner.

---

### Scenario C: Enterprise with Established CISO & GRC Team (Mode B)
- **Profile:** 1,200 employees, multi-region AWS/GCP, full-time CISO, 4 compliance managers.
- **Test Journey:**
  1. CISO logs in; platform detects enterprise tier and mounts **Mode B (Professional GRC)** direct access dashboard.
  2. CISO opens `/risks-controls/risks`, selects FAIR Quantitative Simulator, enters Loss Event Frequency (LEF: Min 0.1, Mode 0.5, Max 2.0) and Loss Magnitude (LM: \$100k–\$2.5M).
  3. Engine executes 10,000-iteration Monte Carlo simulation in < 800ms, rendering 95th percentile Value-at-Risk (\$1.82M).
  4. Compliance Manager modifies 14 controls in Statement of Applicability (SoA), creates SoA Version "v3.0", and views side-by-side git-style diff against "v2.0".
  5. CISO generates Board Risk Committee presentation deck; exports publication PDF in 3 seconds.
- **Measurable Acceptance Criteria:**
  - [ ] **AC-C.1:** Mode B user can navigate directly to SoA and Risk Register without seeing any onboarding banners.
  - [ ] **AC-C.2:** Monte Carlo simulation executes mathematically deterministic calculations without UI thread blocking.
  - [ ] **AC-C.3:** SoA version diffing correctly highlights excluded vs applicable changes with statutory justification audit trails.

---

### Scenario D: Already-Certified Enterprise in Year-2 Surveillance (Mode C)
- **Profile:** ISO 27001 certified 14 months ago; accredited surveillance audit scheduled in 45 days.
- **Test Journey:**
  1. Compliance Lead logs in; dashboard displays **Mode C (Continuous Compliance)** surveillance countdown ("45 Days until Surveillance Audit 1").
  2. Background CCM scheduler runs daily test; developer opens an unencrypted AWS S3 bucket; Control Drift Desk flags drift event in 15 seconds.
  3. CISO receives Slack alert, reviews side-by-side JSON configuration diff, and clicks "Authorize Remediation" with admin re-authentication. Cloud API re-enables encryption; control returns to `EFFECTIVE`.
  4. System flags 4 user access reviews as `STALE` (< 15 days validity remaining); assigns re-harvesting tasks.
  5. CISO invites external certification auditor to the **Auditor Clean Room**; auditor verifies WORM manifest hash and reviews 100% compliant evidence.
- **Measurable Acceptance Criteria:**
  - [ ] **AC-D.1:** Configuration drift registered in database within 60 seconds of sensor observation.
  - [ ] **AC-D.2:** Remediation authorization requires security administrator re-authentication (rejects unauthorized users).
  - [ ] **AC-D.3:** Auditor Clean Room token restricts external auditor strictly to read-only views (rejects any attempt to access `/admin` or execute writes).

---

### Scenario E: Simultaneous Triple Certification (ISO 27001 + ISO 27701 + ISO 42001)
- **Profile:** AI SaaS enterprise developing customer-facing LLM agents, processing personal data, requiring ISO 27001 (ISMS), ISO 27701 (Privacy), and ISO 42001 (AI Governance).
- **Test Journey:**
  1. User activates all 3 frameworks; Harmonization Crosswalk maps the 93 ISO 27001 controls, 31 ISO 27701 privacy clauses, and 38 ISO 42001 AI safeguards into a unified master library.
  2. AI Engineer opens `/ai-governance/systems`, registers proprietary fine-tuned customer support model (Claude 3.5 Sonnet foundation), tags deployment as customer-facing.
  3. System flags system as "Specific Transparency Risk" under EU AI Act; launches guided Algorithmic Impact Assessment (AIA) covering bias, explainability, and human oversight.
  4. DPO completes Data Flow mapping in Privacy module, identifying training data sources and cross-border transfers.
  5. Unified SoA generated containing dual Annex A declarations for both ISO 27001 and ISO 42001.
- **Measurable Acceptance Criteria:**
  - [ ] **AC-E.1:** Unified crosswalk prevents duplicate control implementation tasks across ISMS and AIMS.
  - [ ] **AC-E.2:** AI system registered without completed AIA triggers explicit compliance non-conformity warning.
  - [ ] **AC-E.3:** Generated SoA package contains distinct, auditor-compliant tables for both ISO 27001 and ISO 42001 Annex A controls.

---

### Scenario F: Multi-Department Enterprise (5 Distinct Business Units)
- **Profile:** 500 employees across 5 departments: Engineering, Human Resources, Finance, Legal, Customer Operations.
- **Test Journey:**
  1. Organization Administrator creates 5 departments and assigns Department Leads.
  2. GRC Manager launches annual policy review; assigns Information Security Policy to all 500 staff, Employee Background Check Policy to HR Lead, and Secure Coding Standard to Engineering Lead.
  3. HR Lead logs in; sees only HR tasks in Action Queue ("Upload 5 Sample Background Checks").
  4. Software Engineer logs in; sees single task ("Read & Acknowledge Information Security Policy"); signs in 30 seconds; acknowledgment logged in WORM ledger with IP and timestamp.
  5. Executive Cockpit displays aggregate departmental compliance rollup: Engineering 94%, HR 100%, Finance 88%.
- **Measurable Acceptance Criteria:**
  - [ ] **AC-F.1:** Department lead can only view and upload evidence for controls owned by their department.
  - [ ] **AC-F.2:** Policy acknowledgment tracking correctly aggregates across 500 users with zero lost records.
  - [ ] **AC-F.3:** Executive rollup dynamically recalculates without expensive full-table scans.

---

## 3. Cross-Cutting Acceptance Matrix

Every pull request across all 12 implementation phases must satisfy the following non-negotiable cross-cutting acceptance tests:

```
+--------------------------------------------------------------------------------------------------------+
|                                    CROSS-CUTTING ACCEPTANCE MATRIX                                     |
+---------------------+---------------------------------------------------------+------------------------+
| CATEGORY            | TEST PROCEDURE / ASSERTION                              | MANDATORY OUTCOME      |
+---------------------+---------------------------------------------------------+------------------------+
| **Tenant Scoping**  | Query endpoint with valid Token A using Entity ID       | Returns HTTP 404       |
|                     | belonging to Tenant B (`testCrossTenantIsolation`).     | (No cross-tenant leak) |
| **Zero Fake Data**  | Initialize fresh tenant via API; fetch all metrics      | Posture Score: 0%,     |
|                     | (`testZeroFakeDataProtocol`).                           | Active Controls: 0     |
| **AI Governance**   | Submit API request attempting to close an audit finding | Returns HTTP 403       |
|                     | with `isAiGenerated: true` and zero human session.     | (AI cannot approve)    |
| **WORM Ledger**     | Attempt raw SQL `UPDATE` or `DELETE` on `audit_ledger`   | SQLite Trigger Abort:  |
|                     | (`testWormLedgerImmutability`).                         | `WORM_IMMUTABLE`       |
| **Hash Integrity**  | Upload file with mismatched client SHA-256 parameter    | Returns HTTP 422       |
|                     | (`testEvidenceHashMismatch`).                           | (File discarded)       |
| **Regression Base** | Run complete automated suite: `npm test`.               | 448 / 448 tests PASS   |
|                     |                                                         | (Zero regressions)     |
+---------------------+---------------------------------------------------------+------------------------+
```
