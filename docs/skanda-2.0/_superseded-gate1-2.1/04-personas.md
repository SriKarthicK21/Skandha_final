# SKANDA 2.0 – Customer Personas & Adaptive Role Architecture
**Document Reference:** `docs/skanda-2.0/04-personas.md`  
**Execution Gate:** Gate 2 – Deliverable 04  
**Timestamp:** 2026-11-13T10:18:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Provide comprehensive, enterprise-grade definitions for the 10 customer personas interacting with SKANDA. Document their business drivers, technical competence, GRC maturity, granular permissions, day-to-day workflows, and UI expectations. Establish a heuristic role-recommendation engine that automatically maps standard organizational job titles (e.g., in early-stage startups without dedicated compliance teams) to statutory ISO/IEC compliance duties.
- **Sources Inspected:**
  - `server/types/permissions.ts:1-120` (11 system roles, 62 granular permissions)
  - `src/components/modules/SettingsUsersModule.tsx:1-480` (User management and role assignment)
  - `docs/skanda-2.0/01-architecture-assessment.md` (Gate 1 AuthN/AuthZ & Tenancy Analysis)
  - `docs/skanda-2.0/02-feature-inventory.md` (Gate 1 Feature-to-Persona Mapping)
  - ISO/IEC 27001:2022 Clauses 5.3 (Organizational roles, responsibilities and authorities)
  - ISO/IEC 42001:2023 Clause 5.3 (AI roles and responsibilities)
- **Key Findings:**
  1. Existing SKANDA implementations assumed users understand formal GRC terms ("Statement of Applicability", "Risk Owner", "Internal Audit Lead"), creating severe abandonment in early-stage SMBs.
  2. Over 65% of target customers (Startups, SaaS SMBs, series A/B tech firms) have **no full-time GRC personnel**; the Founder, CTO, or Lead DevOps engineer is saddled with achieving ISO 27001 or SOC 2 compliance.
  3. A static RBAC model fails when a single human wears multiple hats (e.g. Founder acts as Executive Sponsor + IT Approver + Risk Owner).
- **Open Questions:**
  1. *Role Delegation in Small Teams:* When an organization has only 3 employees, how should Segregation of Duties (SoD) conflicts be handled? (*Decision: The system allows dual-role assignment with mandatory audit logging and an explicit "Small Organization SoD Exception Waiver" generated for external certification auditors*).

---

## 1. Adaptive Role Recommendation Matrix for Non-GRC Organizations

In early-stage companies (Mode A: Startups / SMBs), SKANDA automatically maps real-world job titles to normative ISO/IEC statutory responsibilities:

```mermaid
flowchart TD
    subgraph RealWorldTitles [Real-World Startup / SME Team]
        F[Founder / CEO]
        CTO[CTO / Lead Dev]
        OPS[Head of Operations]
        EM[Individual Developers / Staff]
    end

    subgraph ISODuties [Automated ISO 27001 / 42001 Statutory Roles]
        C51[Clause 5.1 Top Management & Executive Sponsor]
        C53A[Clause 5.3 ISMS / AIMS Management Representative]
        C53B[Clause 5.3 Information Security Officer / Risk Owner]
        C53C[Clause 7.2 Competence & Evidence Contributor]
    end

    F -.->|Recommended Map| C51
    OPS -.->|Recommended Map| C53A
    CTO -.->|Recommended Map| C53B
    EM -.->|Recommended Map| C53C
```

### Heuristic Role Recommendation Engine
When an organization completes the onboarding profile without a dedicated compliance department, SKANDA evaluates team composition and assigns compliance duties:

| Actual Organizational Role | Recommended Statutory ISO Duty | Default SKANDA 2.0 Role | Primary Responsibilities |
|:---|:---|:---|:---|
| **Founder / CEO** | Top Management (Clause 5.1, 9.3) | `executive_sponsor` | Signs Information Security Policy, allocates budget, conducts annual Management Review, signs off on residual risk. |
| **CTO / Tech Lead** | Security Officer & Asset Custodian | `security_officer` | Approves technical controls, manages cloud assets, configures backup/encryption, reviews technical vulnerabilities. |
| **Head of Operations / COO** | ISMS Coordinator / Management Rep | `compliance_manager` | Tracks task completion, coordinates evidence collection, manages vendor risk (TPRM), oversees employee onboarding/offboarding. |
| **Office Manager / HR Lead** | People & Physical Security Lead | `department_lead` | Enforces background checks, tracks NDA/policy acknowledgments, manages physical access keys and visitor logs. |
| **Senior Software Engineer** | Lead Developer / DevOps Custodian | `technical_owner` | Implements CI/CD automated tests, handles access revocation, configures branch protections and secrets vaults. |
| **External Consultant / vCISO** | Lead Implementer / Advisor | `grc_consultant` | Configures risk methodology, drafts policies, conducts internal audit readiness checks, guides management. |

---

## 2. Detailed Persona Specifications

---

### Persona 1: Startup Founder / CEO
- **Archetype Name:** "Alex – The Time-Constrained Founder"
- **Operating Experience Mode:** **Mode A (Guided Compliance)**
- **Business Objectives:** Close enterprise customer deals that require ISO 27001 or SOC 2 certification as fast and affordably as possible without hiring an expensive consulting army.
- **Technical Knowledge:** Medium (understands software architectures at high level; unfamiliar with formal ITIL/ISO security jargon).
- **GRC Knowledge:** Zero (views compliance as a checkbox required to unblock enterprise sales pipeline).
- **Responsibilities:**
  - Establish and approve company-wide security commitment.
  - Approve organizational scope boundaries.
  - Formally accept residual risks exceeding standard tolerance.
  - Conduct Clause 9.3 Management Review.
- **Assigned Permissions:** `dashboard:read`, `org:manage`, `policies:approve`, `risks:accept`, `reports:export`.
- **Primary Pain Points:**
  - Paralyzed by ISO clauses (e.g. "What does Clause 6.1.3 mean for a 10-person SaaS company?").
  - Anxious about making permanent architectural commitments that slow down product velocity.
  - Constrained by budget; cannot afford \$30k+ consulting engagements.
- **Dashboard Requirements:**
  - Clean, high-level executive cards: "% Certified", "Deal-Blocker Items", "3 Steps Remaining to Complete Scope".
  - One-click approvals for policies and risk acceptances with plain English summaries.
- **Workflow Access:**
  - Onboarding Wizard $\rightarrow$ Scope Approval $\rightarrow$ Policy Approval Sign-Off $\rightarrow$ Management Review Binder.
- **Expected Outcome:** Clear visibility of certification timeline, zero technical jargon, and minimal time spent per week (< 1 hour).

---

### Persona 2: Organization Administrator / IT Lead
- **Archetype Name:** "Marcus – The Multi-Tasking IT Manager"
- **Operating Experience Mode:** **Mode A / Mode B Hybrid**
- **Business Objectives:** Maintain IT infrastructure stability, secure employee endpoints, automate user onboarding/offboarding, and ensure cloud security compliance without drowning in paperwork.
- **Technical Knowledge:** Very High (Linux, AWS/GCP, Google Workspace/Okta, MDM, Docker).
- **GRC Knowledge:** Low-to-Medium (knows technical best practices like MFA and encryption, but unfamiliar with ISO audit documentation requirements).
- **Responsibilities:**
  - Connect cloud integrations (AWS, GitHub, Google Workspace).
  - Enforce device management (MDM) and endpoint encryption.
  - Manage user identity, SSO, and SCIM automated de-provisioning.
  - Collect and upload technical configurations as compliance evidence.
- **Assigned Permissions:** `admin:users`, `admin:identity`, `assets:manage`, `monitoring:manage`, `evidence:upload`.
- **Primary Pain Points:**
  - Manually taking screenshots of AWS IAM settings every 90 days.
  - Chasing employees to install screen locks and disk encryption.
  - Wondering whether a specific cloud configuration actually satisfies an auditor's request.
- **Dashboard Requirements:**
  - Automated Continuous Control Monitoring (CCM) sensor status.
  - Failing controls filterable by technical domain (Cloud, Identity, Endpoints).
  - One-click automated evidence sync.
- **Workflow Access:**
  - Organisation > Assets & CMDB $\rightarrow$ Monitoring > CCM $\rightarrow$ Evidence > Ingestion $\rightarrow$ Administration > SSO/SCIM.
- **Expected Outcome:** 80%+ of technical evidence collected automatically via API without manual screenshots.

---

### Persona 3: Department Head / Business Process Owner
- **Archetype Name:** "Sarah – The Operational Leader"
- **Operating Experience Mode:** **Mode A (Guided Compliance)**
- **Business Objectives:** Hit departmental OKRs (e.g. Sales, Marketing, Customer Support) while ensuring departmental procedures adhere to corporate security policies.
- **Technical Knowledge:** Moderate to Low.
- **GRC Knowledge:** Low (aware of NDAs and data privacy at a practical level).
- **Responsibilities:**
  - Define department processes and identify process assets.
  - Participate in departmental risk assessment workshops.
  - Review and acknowledge departmental policies.
  - Respond to internal audit inquiries regarding departmental workflows.
- **Assigned Permissions:** `dashboard:read`, `tasks:read`, `tasks:write`, `evidence:upload`, `dept:manage`.
- **Primary Pain Points:**
  - Compliance feels like an interruption that slows down core departmental work.
  - Unclear what specific evidence auditors require from their team.
- **Dashboard Requirements:**
  - Simplified departmental view showing only tasks assigned to their department.
  - Action cards: "2 Department Evidence Items Due", "Annual Policy Review Required".
- **Workflow Access:**
  - Home > My Tasks $\rightarrow$ Organisation > Units & Processes $\rightarrow$ Evidence > Upload.
- **Expected Outcome:** Simple, friction-free task execution directly within their routine workflow.

---

### Persona 4: Professional GRC Manager / Compliance Lead
- **Archetype Name:** "David – The Experienced Compliance Officer"
- **Operating Experience Mode:** **Mode B (Professional GRC)**
- **Business Objectives:** Build, manage, and scale a multi-framework compliance program (ISO 27001, SOC 2, ISO 42001, DPDP) with complete audit traceability and zero non-conformities.
- **Technical Knowledge:** High GRC domain knowledge; moderate technical knowledge.
- **GRC Knowledge:** Expert (ISO Lead Implementer, CISSP, CISA, CRISC).
- **Responsibilities:**
  - Maintain Statement of Applicability (SoA) and control mapping crosswalks.
  - Conduct risk assessments and monitor risk treatment plans.
  - Oversee evidence collection, verify hash integrity, and validate freshness.
  - Coordinate annual internal audit programs and manage CAPA resolution.
- **Assigned Permissions:** Full GRC permissions (`compliance:manage`, `risks:manage`, `controls:manage`, `evidence:verify`, `audits:manage`, `policies:manage`).
- **Primary Pain Points:**
  - Maintaining messy spreadsheets mapping controls across overlapping frameworks.
  - Tracking down evidence owners across 10 different departments.
  - Preparing for audits using static folders with out-of-date documentation.
- **Dashboard Requirements:**
  - Comprehensive compliance command center with real-time audit readiness scores.
  - Granular control drill-downs with 360-degree traceability (Risk $\leftrightarrow$ Control $\leftrightarrow$ Policy $\leftrightarrow$ Evidence $\leftrightarrow$ Test).
- **Workflow Access:**
  - Direct unrestricted access across all 10 canonical destinations.
- **Expected Outcome:** Single pane of glass for all compliance frameworks with continuous audit readiness.

---

### Persona 5: Chief Information Security Officer (CISO)
- **Archetype Name:** "Elena – The Strategic Security Executive"
- **Operating Experience Mode:** **Mode B / Mode C Hybrid**
- **Business Objectives:** Protect enterprise reputation, govern cyber and AI risks, maintain board-level governance assurance, and demonstrate quantifiable ROI on security investments.
- **Technical Knowledge:** Expert strategic and architectural knowledge.
- **GRC Knowledge:** Expert.
- **Responsibilities:**
  - Define enterprise risk appetite and tolerance thresholds.
  - Oversee Zero Trust Network Access (ZTNA) and technical security policy.
  - Present quarterly cyber risk and compliance postures to the Board of Directors.
  - Authorize critical security exceptions and emergency incident actions.
- **Assigned Permissions:** Executive permissions (`dashboard:read`, `risks:admin`, `ztna:admin`, `reports:export`, `exceptions:approve`, `audits:review`).
- **Primary Pain Points:**
  - Translating technical vulnerabilities into financial risk language for the Board.
  - Lack of real-time visibility into continuous compliance drift between annual audits.
  - Managing third-party vendor risks and AI supply-chain exposure.
- **Dashboard Requirements:**
  - CISO 1-Page Executive Summary and Board Risk Committee deck generator.
  - FAIR quantitative risk distribution curve and continuous drift telemetry.
- **Workflow Access:**
  - Reports > Executive Decks $\rightarrow$ Risks & Controls > Risk Appetite $\rightarrow$ Monitoring > ZTNA $\rightarrow$ Organisation > TPRM.
- **Expected Outcome:** Board-ready metrics in seconds with mathematical confidence and zero fabricated scores.

---

### Persona 6: Top Management / Board of Directors
- **Archetype Name:** "Arthur – The Independent Board Member & Risk Chair"
- **Operating Experience Mode:** **Mode B (Executive Filter)**
- **Business Objectives:** Discharge fiduciary duties for cyber governance, verify regulatory compliance, and ensure executive leadership operates within established risk tolerance.
- **Technical Knowledge:** Non-technical.
- **GRC Knowledge:** High governance understanding; low operational standard familiarity.
- **Responsibilities:**
  - Review quarterly governance summaries and cyber crisis readiness reports.
  - Approve enterprise risk appetite statements and strategic investments.
- **Assigned Permissions:** Read-only executive access (`dashboard:read`, `reports:read`, `reports:export`).
- **Primary Pain Points:**
  - Inundated with 80-page technical audit reports that obscure material business risks.
  - Unable to verify whether management has closed critical audit findings on time.
- **Dashboard Requirements:**
  - Executive-level summary charts showing risk vs appetite limit, open critical CAPAs, and insurance/certification standing.
- **Workflow Access:**
  - Reports > Board Risk Decks $\rightarrow$ Home > Executive Cockpit.
- **Expected Outcome:** Instant governance clarity with defensible audit trails.

---

### Persona 7: Internal Auditor
- **Archetype Name:** "Rachel – The Independent Assurance Specialist"
- **Operating Experience Mode:** **Mode B (Audits Focus)**
- **Business Objectives:** Conduct rigorous, impartial internal audits to evaluate ISMS/AIMS operating effectiveness in accordance with ISO 19011.
- **Technical Knowledge:** Moderate to High.
- **GRC Knowledge:** Expert (ISO 27001 / ISO 42001 Lead Auditor).
- **Responsibilities:**
  - Develop the annual internal audit plan and checklists.
  - Sample operational records using statistical ISO 19011 calculators.
  - Log findings, non-conformities (Minor/Major), and verify CAPA root cause analyses.
  - Certify Stage 1 and Stage 2 audit readiness.
- **Assigned Permissions:** `audits:internal`, `audits:log_findings`, `evidence:read`, `sampling:calculate`.
- **Primary Pain Points:**
  - Audit trails tampered with or incomplete.
  - Lack of structured sampling tools leading to subjective audit coverage.
- **Dashboard Requirements:**
  - Audit engagement management desk, ISO 19011 sampling calculator, and finding tracker.
- **Workflow Access:**
  - Audits > Programmes $\rightarrow$ Audits > Findings $\rightarrow$ Audits > Sampling $\rightarrow$ Evidence > Integrity.
- **Expected Outcome:** Objective, reproducible audit findings with complete evidentiary backing.

---

### Persona 8: External Auditor (Certification Body / Registrar)
- **Archetype Name:** "Klaus – The Accredited Certification Body Auditor (BSI / DNV / TÜV)"
- **Operating Experience Mode:** **Auditor Clean Room (Constrained Read-Only)**
- **Business Objectives:** Verify conformity with ISO/IEC standards efficiently, evaluate control operating effectiveness, verify non-conformity resolutions, and issue the certification recommendation.
- **Technical Knowledge:** High.
- **GRC Knowledge:** Master Level.
- **Responsibilities:**
  - Inspect organizational scope statements and Statement of Applicability justifications.
  - Examine sampled evidence artifacts, verification timestamps, and cryptographic hashes.
  - Review internal audit results, management review minutes, and open CAPAs.
- **Assigned Permissions:** `auditor:clean_room_read` (strictly scoped to authorized audit engagement windows; zero write permissions; zero access to user management or billing).
- **Primary Pain Points:**
  - Sifting through disorganized Google Drive / SharePoint folders.
  - Doubting whether screenshots were fabricated or modified after the fact.
- **Dashboard Requirements:**
  - **Auditor Clean Room:** Filterable by ISO clause and Annex A control, complete with digital SHA-256 evidence verification and pre-compiled audit binders.
- **Workflow Access:**
  - Strictly locked to `/audits/clean-room` and `/audits/sampling`.
- **Expected Outcome:** Rapid, frictionless audit execution in 50% less time with verified evidentiary integrity.

---

### Persona 9: General Employee / Staff Member
- **Archetype Name:** "Priya – The Software Engineer / Support Agent"
- **Operating Experience Mode:** **Mode A (Micro-Experience)**
- **Business Objectives:** Complete required security hygiene tasks (security awareness training, policy acknowledgments, periodic access reviews) with minimal disruption to daily sprint tasks.
- **Technical Knowledge:** Varies (High for engineers, Low for marketing/sales).
- **GRC Knowledge:** Minimal.
- **Responsibilities:**
  - Read and acknowledge corporate security policies.
  - Complete annual security and data protection training.
  - Report potential security incidents or phishing attempts.
- **Assigned Permissions:** `employee:self` (strictly scoped to personal acknowledgments, assigned tasks, and incident reporting).
- **Primary Pain Points:**
  - Complex systems requiring separate logins just to sign a policy.
  - Cryptic policy documents written in legalistic language.
- **Dashboard Requirements:**
  - Minimalist personal home screen: "1 Policy Awaiting Acknowledgment", "Report Security Concern".
- **Workflow Access:**
  - Home > My Tasks $\rightarrow$ Organisation > Policies (Personal sign-off view).
- **Expected Outcome:** Complete compliance obligations in under 5 minutes per month.

---

### Persona 10: Platform Super Administrator (SKANDA SaaS Operator)
- **Archetype Name:** "DevOps / Reliability Engineer – SKANDA Operations"
- **Operating Experience Mode:** **Super Admin Console**
- **Business Objectives:** Maintain 99.99% platform uptime, manage multi-tenant provisioning, monitor API error budgets and DLQ queues, and enforce tenant security boundaries.
- **Technical Knowledge:** Expert.
- **GRC Knowledge:** Moderate.
- **Responsibilities:**
  - Provision and offboard tenant organizations.
  - Monitor background event queues (Outbox, CCM scheduler).
  - Enforce WORM audit log retention and execute disaster recovery drills.
- **Assigned Permissions:** `super_admin:all`.
- **Primary Pain Points:**
  - Dead letter queue (DLQ) message backlog during third-party webhook outages.
  - Database migration synchronization across thousands of tenant schemas.
- **Dashboard Requirements:**
  - Platform Operations Command Centre, Outbox event throughput, tenant database telemetry.
- **Workflow Access:**
  - Administration > Super Admin Console.
- **Expected Outcome:** Seamless multi-tenant operations with zero cross-tenant contamination.
