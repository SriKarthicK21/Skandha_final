# SKANDA 2.0 – Professional GRC Customer Journey (Mode B)
**Document Reference:** `docs/skanda-2.0/06-journey-professional.md`  
**Execution Gate:** Gate 2 – Deliverable 06  
**Timestamp:** 2026-11-13T10:26:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Architect the operating experience for experienced GRC teams, Compliance Managers, CISOs, and Internal Audit departments (Mode B: Professional GRC). Define direct, high-efficiency workflows for multi-framework governance, quantitative FAIR risk simulations, master control harmonization, rigorous SoA management, policy versioning with markdown diffs, closed-loop CAPA root cause analysis, and board-level risk committee reporting, completely bypassing introductory onboarding.
- **Sources Inspected:**
  - `src/components/workspaces/RiskWorkspace.tsx:1-550`
  - `src/components/workspaces/ComplianceWorkspace.tsx:1-680`
  - `src/components/workspaces/AuditAssuranceWorkspace.tsx:1-450`
  - `src/components/modules/PolicyGovernanceWorkspace.tsx:1-720`
  - `server/enterpriseRiskRoutes.ts:1-260`, `server/crossFrameworkComplianceRoutes.ts:1-180`
  - `docs/skanda-2.0/01-architecture-assessment.md` & `02-feature-inventory.md`
- **Key Findings:**
  1. Experienced GRC practitioners require speed, bulk operations, advanced filtering, multi-framework harmonization, and zero hand-holding.
  2. Forcing a seasoned CISO or compliance officer through a 18-step basic questionnaire produces immediate product rejection.
  3. Professional teams frequently manage 3–5 simultaneous frameworks (ISO 27001 + SOC 2 + ISO 42001 + DPDP + PCI DSS) and require "test once, satisfy many" harmonization.
- **Open Questions:**
  1. *Bulk Operations Support:* How should bulk control status updates and bulk evidence attachments be audited? (*Decision: Batch API endpoints with single transaction wrapping, generating individual immutable WORM audit ledger entries per affected entity*).

---

## 1. Professional GRC Architecture & Direct Access Matrix

Mode B is designed for velocity, depth, and enterprise control. It eliminates tutorial tooltips and beginner wizards in favor of a dense, keyboard-accessible, data-rich operational environment.

```mermaid
flowchart TD
    subgraph DirectAccessShell [Mode B: Professional Navigation Hub]
        MC[My Compliance: Multi-Framework Crosswalk & Factory]
        RC[Risks & Controls: Unified FAIR Engine & SoA Matrix]
        EV[Evidence: High-Throughput Verification Vault]
        AA[Audits & Assurance: ISO 19011 Sampling & CAPA Desk]
        AG[AI Governance: ISO 42001 AIMS & EU AI Act Tiers]
        REP[Reports: Board Risk Decks & CISO One-Pagers]
    end

    MC -->|Harmonized Controls| RC
    RC -->|Test Demands| EV
    EV -->|Sealed Artifacts| AA
    RC -->|Risk Posture| REP
    AA -->|Audit Findings| RC
```

---

## 2. Core Operational Modules & Deep Workflows

---

### 2.1 Multi-Framework Governance & Crosswalk Factory
- **Business Need:** Organizations must manage multiple frameworks without duplicate control implementations, overlapping evidence requests, or conflicting audits.
- **Direct Workspace:** `/compliance/frameworks` and `/risks-controls/crosswalk`.
- **Key Capabilities:**
  1. **Crosswalk Harmonization Matrix:** Visual and tabular crosswalk engine displaying mathematical requirement overlap between ISO 27001:2022, SOC 2 (2017 TSC), ISO 42001:2023, MAS TRM (2021), NIST CSF 2.0, and India DPDP Act 2023.
  2. **Test Once, Satisfy Many:** Marking a control as `OPERATING_EFFECTIVELY` (e.g. `CC6.1` Logical Access in SOC 2) automatically marks the mapped controls in ISO 27001 (`A.5.15`, `A.5.18`) and MAS TRM (`Domain 5.1`) with a verified audit link.
  3. **Custom Framework Ingestion:** Allows the GRC team to import proprietary enterprise security baselines via JSON-LD or CSV, automatically establishing semantic similarity links to master controls using vector embeddings.
- **Backend API:** `GET /api/v1/cross-framework/mappings`, `POST /api/v1/cross-framework/qualify`, `POST /api/v1/frameworks/import`.

---

### 2.2 Advanced Risk Management (Qualitative 5x5 + FAIR Quantitative)
- **Business Need:** CISOs must satisfy traditional qualitative audit requirements while providing mathematical, financial loss projections to the Board of Directors.
- **Direct Workspace:** `/risks-controls/risks`.
- **Key Capabilities:**
  1. **Dual-Mode Risk Register:**
     - **Qualitative (5x5):** Standard Likelihood vs Impact scoring with customizable enterprise risk matrices (Inherent Risk $\rightarrow$ Residual Risk calculation).
     - **Quantitative (FAIR):** Factor Analysis of Information Risk simulator running 10,000-iteration Monte Carlo simulations on Loss Event Frequency (LEF) and Loss Magnitude (LM), generating a Value-at-Risk (VaR) 95th percentile distribution curve.
  2. **Risk Appetite Studio:** Enterprise appetite and tolerance ceilings configured by category (Financial, Operational, Regulatory, Reputational). Automated alert banners trigger when residual risk crosses tolerance.
  3. **Executive Decision Queue:** One-click workflow for accepting risk deviations, assigning treatment plans, or allocating remediation budget, complete with electronic signature capture.
- **Backend API:** `GET /api/v1/risk/register`, `POST /api/v1/risk/create`, `POST /api/v1/risk/sensitivity/:id`, `GET /api/v1/risk/appetite-thresholds`.

---

### 2.3 Master Control Library & Statement of Applicability (SoA)
- **Business Need:** Full control over ISO 27001 and ISO 42001 Statement of Applicability with defensible, auditor-ready justification logs.
- **Direct Workspace:** `/risks-controls/soa` and `/risks-controls/controls`.
- **Key Capabilities:**
  1. **Comprehensive SoA Matrix:**
     - 93 Annex A controls (ISO 27001) and 38 Annex A controls (ISO 42001) in an interactive table with instant filtering by status (`APPLICABLE_IMPLEMENTED`, `APPLICABLE_IN_PROGRESS`, `EXCLUDED`).
     - Mandatory statutory justification enforcement: Controls marked as `EXCLUDED` strictly require an auditor-compliant justification note citing standard criteria (e.g. "No physical data centers operated; all infrastructure hosted in AWS").
  2. **Versioned SoA Snapshots:** Create named, time-stamped versions of the SoA (e.g., "SoA v2.1 – Post-Stage 1 Audit") with complete markdown diff comparisons between versions.
  3. **Direct Export:** Instant export to accredited certification body format (Excel, PDF, or cryptographically signed JSON).
- **Backend API:** `GET /api/v1/canonical/controls/definitions`, `PUT /api/v1/canonical/controls/implementations/:code`, `POST /api/v1/canonical/audit/binder`.

---

### 2.4 Policy Governance Studio & Version Control
- **Business Need:** Corporate policy drafting, legal review, executive sign-off, historical diffs, and annual re-validation calendars.
- **Direct Workspace:** `/organisation/policies`.
- **Key Capabilities:**
  1. **Monaco / Markdown Rich Studio:** In-platform policy authoring with semantic linting, ISO clause tag insertion, and side-by-side git-style markdown visual diffs between revisions.
  2. **Multi-Stage Approval State Machine:**
     - `DRAFT` $\rightarrow$ `IN_REVIEW` (GRC Lead) $\rightarrow$ `LEGAL_APPROVAL` (General Counsel) $\rightarrow$ `EXECUTIVE_SIGN_OFF` (CISO/CEO) $\rightarrow$ `PUBLISHED`.
  3. **Automated Employee Distribution & Acknowledgment:** Bulk assignment to organizational departments with email delivery, in-app modal prompts, and an exportable compliance sign-off ledger for auditors.
  4. **Annual Review Calendar:** Automatically schedules re-validation tasks 330 days after publication to ensure no policy exceeds the 365-day ISO review limit.
- **Backend API:** `GET /api/v1/policy-governance/documents`, `POST /api/v1/policy-governance/documents/:id/review`, `POST /api/v1/policy-governance/documents/:id/publish`, `POST /api/v1/policy-governance/acknowledgements/record`.

---

### 2.5 Evidence Management & Triangulation Vault
- **Business Need:** High-volume evidence ingestion, automated verification, expiry tracking, and cryptographic sealing.
- **Direct Workspace:** `/evidence/repository`.
- **Key Capabilities:**
  1. **Bulk Ingestion Desk:** Multi-file drag-and-drop supporting 50+ files simultaneously with parallel client-side SHA-256 hash generation.
  2. **Evidentiary Triangulation:** Automatically binds a single piece of evidence to multiple controls across distinct frameworks (e.g. AWS IAM screenshot satisfies ISO 27001 A.5.15, SOC 2 CC6.1, and MAS TRM 5.1).
  3. **Freshness & Expiration Engine:** Evidence items carry configurable validity windows (e.g. 90 days for firewall reviews, 365 days for penetration tests). The system flags artifacts as `STALE` 15 days before expiration and notifies the asset owner.
  4. **Cryptographic Verification:** One-click hash verification confirms that stored file bytes match the original SHA-256 registered in the immutable WORM ledger.
- **Backend API:** `GET /api/v1/api/v1/evidence`, `POST /api/v1/canonical/evidence/upload-secure`, `PUT /api/v1/api/v1/evidence/:id/verify`.

---

### 2.6 Audit Management, ISO 19011 Sampling & Closed-Loop CAPA
- **Business Need:** Professional management of internal audit programs, sample population testing, findings logging, root cause analysis, and remediation tracking.
- **Direct Workspace:** `/audits/programmes` and `/audits/capa`.
- **Key Capabilities:**
  1. **Annual Audit Program Calendar:** Multi-engagement schedule tracking Internal Audits, Surveillance Audits, Penetration Tests, and Supervisory Inspections.
  2. **ISO 19011 Statistical Sampling Engine:** Mathematically calculates required sample sizes based on population size, confidence interval (90%, 95%, 99%), and expected error rate for employee access reviews or change tickets.
  3. **Findings & Non-Conformity Tracker:**
     - Log Minor Non-Conformities (NC), Major NCs, and Opportunities for Improvement (OFI).
     - **Structured Root Cause Analysis (RCA):** Integrated 5-Whys and Ishikawa (Fishbone) diagram generator to isolate systemic root causes.
     - **Closed-Loop Corrective Action Preventive Action (CAPA):** Assigns remediation tasks, tracks implementation progress, requires evidence of corrective action, and mandates an independent verification re-test before closure.
- **Backend API:** `GET /api/v1/canonical/programs`, `POST /api/v1/api/v1/findings`, `POST /api/v1/canonical/dr/simulate`.

---

### 2.7 Executive & Board Reporting Intelligence
- **Business Need:** Deliver high-impact, defensible reporting to the Board of Directors, Audit Committee, and external stakeholders.
- **Direct Workspace:** `/reports/executive`.
- **Key Capabilities:**
  1. **CISO 1-Page Executive Summary:** High-density, professional PDF dashboard presenting overall posture grade, open critical risks vs tolerance, audit readiness index, and key upcoming regulatory deadlines.
  2. **Board Risk Committee (BRC) Deck:** Auto-compiles an 8-slide presentation deck covering governance maturity, threat intelligence, TPRM vendor concentration, incident metrics, and compliance investment ROI.
  3. **Full Audit Readiness Dossier:** Exportable ZIP binder containing the complete ISMS/AIMS operational package: Scope, SoA, Risk Register, Policy Index, Internal Audit Report, and Management Review Minutes.
- **Backend API:** `GET /api/v1/dashboard/executive-metrics`, `GET /api/v1/dashboard/summary`.
