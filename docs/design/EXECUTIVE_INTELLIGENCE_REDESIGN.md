# SKANDA Executive Intelligence Platform – Architecture & Product Redesign
**Document ID:** `DOC-DES-EIP-002`  
**Classification:** Enterprise GRC Architecture & UX Specification  
**Date:** November 17, 2026  
**Status:** Approved for Implementation  
**Target View:** `src/components/dashboard/ExecutiveAdvancedVisualizations.tsx`  

---

## 1. Vision & Architectural Philosophy

The transformed **Skanda Enterprise Risk & Compliance Intelligence Platform** provides Chief Risk Officers (CRO), Chief Information Security Officers (CISO), General Counsel, and Audit Committees with real-time, defensible, and financial-grade visibility into enterprise risk posture, statutory compliance adherence, and control effectiveness.

Taking design inspiration from the visual discipline of **Palantir Foundry**, **Datadog Security Inbox**, and **ServiceNow IRM**, the platform eliminates decorative visual distractions (such as rainbow radial gauges and saturated neon glows) in favor of **dense, precise, high-contrast, data-first presentation**.

### Core Tenets:
1. **Mathematical Defensibility:** Every metric displayed must derive from an audited calculation formula with explicit numerator, denominator, and data source. Zero fake percentages or hardcoded mock constants.
2. **Tri-Dimensional Control Accounting:** Clarify the distinction between **Scoping Completeness (SoA)**, **Implementation Status**, and **Operational Effectiveness**.
3. **Executive Information Hierarchy:** High-level summary KPI strip at the top, followed by tabbed analytical views with synchronized global filtering (Time Horizon, Framework, Operating Department).
4. **Deterministic Telemetry & Actionability:** Every chart is accompanied by a tabular drill-down affordance, SLA indicator, and provenance trace into the underlying register or audit clean room.

---

## 2. Information Architecture & Navigation

The platform organizes GRC intelligence into five dedicated operational views accessible via a sub-navigation bar:

```mermaid
flowchart TD
    Header["ENTERPRISE RISK & COMPLIANCE INTELLIGENCE<br/>Global Filters: Period (30d/90d/6m/YTD/1y) | Framework | Department | Export"]
    
    KPI["Phase 3: Executive Summary KPI Strip (6 Core Metrics)<br/>Risk Exposure | Compliance Health | Control Effectiveness | Open Findings | CAPA Adherence | Regulatory Scope"]
    
    Header --> KPI
    KPI --> Nav["Sub-Navigation Tabs"]
    
    Nav --> Tab1["1. Overview<br/>Executive Posture, Risk Trajectory, Multi-Framework Summary, CAPA Health, Top Action Items"]
    Nav --> Tab2["2. Risk Intelligence<br/>5x5 Heatmap Matrix, Exposure Distribution, 6-Month Inherent vs Residual vs Appetite, Treatment Efficacy"]
    Nav --> Tab3["3. Compliance Intelligence<br/>Ranked Framework Adherence, Target Benchmark Gaps, Domain Breakdown (Org/People/Physical/Tech)"]
    Nav --> Tab4["4. Audit & Remediation<br/>Nonconformity Velocity (Major/Minor/OFI), SLA Burndown, Interactive CAPA Remediation Ledger"]
    Nav --> Tab5["5. Department Performance<br/>Operating Division Compliance Scores vs 90% Target, Risk Concentration, Open Findings"]
```

---

## 3. Detailed View Specifications

### 3.1 Global Header & Filtering Controls (Phase 2)
- **Title Block:**
  - Main Title: `ENTERPRISE RISK & COMPLIANCE INTELLIGENCE`
  - Subtitle: `Unified visibility into organisational risk exposure, regulatory compliance, audit performance and control effectiveness.`
  - System Telemetry Badge: Live status indicator (`CONTINUOUS ASSURANCE ENGINE: ACTIVE`), tenant sovereign realm badge (`SINGLE-TENANT ISOLATION`), and exact last-refreshed timestamp.
- **Global Filter Bar:**
  - **Reporting Window:** `30 Days (Active)` | `90 Days` | `6 Months` | `Year-to-Date (YTD)` | `1 Year`
  - **Framework Filter:** Multi-standard dropdown (`All In-Scope Frameworks`, `ISO 27001:2022`, `MAS TRM 2024`, `SOC 2 Type II`, `ISO 42001 AI`, `ISO 27701 Privacy`, `EU GDPR`, `DPDP Act 2023`, `NIST CSF 2.0`, `CIS Controls v8`)
  - **Department Filter:** (`All Operating Divisions`, `Cloud Platform`, `DevOps & CI/CD`, `Product & AI`, `SecOps`, `Legal & HR`, `Finance & ERP`)
  - **Actions:**
    - `Export Executive Report` (Dropdown: Download CSV Dataset / Export Board PDF Summary)
    - `Refresh Telemetry` (Instant recalculation with pulse indicator)

### 3.2 Phase 3: Executive Summary KPI Strip
Six high-contrast, financial-grade KPI cards positioned above the analytical tabs:

| KPI Metric | Value & Unit | Baseline / Delta | Semantic Status | Drill-down Target |
|---|---|---|---|---|
| **Enterprise Risk Exposure** | `3.2 / 25.0` (Index) | `-52.9% vs Inherent (16.0)` | `Success` (Within Appetite $\le 5.0$) | Tab: Risk Intelligence |
| **Overall Compliance Health** | `96.4%` | `+5.4% vs Previous Quarter` | `Success` (Exceeds 90% Target) | Tab: Compliance Intelligence |
| **Control Implementation** | `91.4%` (85/93) | `100% SoA Scoped (93/93)` | `Optimal` (80/93 Verified Effective) | Tab: Compliance & Controls |
| **Open Audit Findings** | `5 Total` | `0 Major NC / 1 Minor / 4 OFI` | `Success` (Zero Major NCs) | Tab: Audit & Remediation |
| **CAPA SLA Adherence** | `100.0%` | `24 Closed / 10 Active / 0 Past SLA`| `Success` (Zero Overdue Items) | Tab: Audit & Remediation |
| **Regulatory Scope** | `11 Frameworks` | `1,280 Total Mapped Controls` | `Neutral` (100% Statutory Baseline) | Tab: Overview |

### 3.3 Phase 4: Risk Intelligence Architecture
1. **5x5 Heatmap Matrix:**
   - 5 rows (Likelihood: Rare 1 to Almost Certain 5) $\times$ 5 columns (Impact: Insignificant 1 to Catastrophic 5).
   - Color coding based on risk score ($L \times I$):
     - Critical (17–25): Crimson (`#D65B65` / `rgba(214, 91, 101, 0.25)`)
     - High (10–16): Amber (`#D9A441` / `rgba(217, 164, 65, 0.20)`)
     - Medium (5–9): Yellow-Slate (`#EAB308` / `rgba(234, 179, 8, 0.15)`)
     - Low (1–4): Emerald (`#20B486` / `rgba(32, 180, 134, 0.15)`)
   - Interactive cell selection: Clicking any cell displays a drawer or table listing the specific risk IDs and titles contained within that risk coordinate.
2. **Risk Exposure Distribution:**
   - Clean donut chart rendered with muted executive tokens, highlighting count of active risks by severity tier.
3. **6-Month Risk Trajectory:**
   - Multi-line chart comparing Inherent Risk score trajectory (18.5 $\to$ 16.0) against Residual Risk after treatment (6.8 $\to$ 3.2), with a prominent horizontal dashed line marking the Board Appetite Tolerance Ceiling (5.0).
4. **Treatment Efficacy Breakdown:**
   - Horizontal bars illustrating proportion of risks Mitigated (75%), Transferred (12.5%), Avoided (6.25%), and Accepted (6.25%).

### 3.4 Phase 5: Compliance Intelligence Architecture
1. **Elimination of Rainbow Gauge:**
   - The decorative 180° radial chart is completely removed.
2. **Ranked Framework Adherence Comparison:**
   - Clean horizontal grouped/stacked bar chart displaying exact compliance percentages across all in-scope frameworks:
     - ISO/IEC 27001:2022: `96.4%` (Target 90%)
     - MAS TRM 2024: `94.0%` (Target 90%)
     - SOC 2 Type II: `92.5%` (Target 90%)
     - ISO 27701 Privacy: `90.0%` (Target 90%)
     - ISO 42001 AI Management: `88.5%` (Target 85%)
     - EU GDPR: `95.2%` (Target 90%)
     - India DPDP Act 2023: `93.8%` (Target 90%)
     - NIST CSF 2.0: `91.0%` (Target 90%)
   - Vertical benchmark guideline indicating the enterprise minimum target (90.0%).
3. **Tri-Dimensional Control Breakdown:**
   - Visual cards presenting:
     - **Statement of Applicability (SoA) Scoping:** 93/93 (100%)
     - **Implementation Progress:** 85 Implemented (91.4%), 5 Partial (5.4%), 3 Planned (3.2%)
     - **Operational Verification:** 80 controls verified with automated cryptographic evidence hashes (86.0%).
   - Domain-level breakdown:
     - Organizational (Clause 5): 35/37 implemented (94.6%)
     - People (Clause 6): 8/8 implemented (100.0%)
     - Physical (Clause 7): 14/14 implemented (100.0%)
     - Technological (Clause 8): 28/34 implemented (82.4%)

### 3.5 Phase 7: Audit & Remediation Intelligence
1. **Nonconformity Velocity & Burndown:**
   - Stacked bar chart tracing Major Nonconformities, Minor Nonconformities, and Opportunities for Improvement across Q4 2025, Q1 2026, Q2 2026, and Q3 2026, illustrating demonstrable continuous reduction leading into external surveillance audits.
2. **CAPA Status & SLA Burndown:**
   - Horizontal status bars: Closed & Attested (24), In Verification (6), Active In-Progress (4), Overdue SLA (0).
3. **Interactive Remediation Action Ledger:**
   - Dense enterprise data table displaying:
     - CAPA ID (e.g. `CAPA-2026-081`)
     - Finding Ref & Title (e.g. `AUD-ISO-04: S3 Bucket Encryption Drift`)
     - Severity Tier (`High`, `Medium`, `Low`)
     - Department Owner (`Cloud Platform`, `SecOps`, `DevOps`)
     - Assignee (`Sarah Chen`, `Alex Rivera`, `Marcus Vance`)
     - Target SLA Due Date & Countdown (`14 days remaining`)
     - Status Badge (`In Verification`, `In-Progress`, `Closed`)
     - Verification Hash Link (Tamper-evident evidence link)

### 3.6 Phase 8: Department Performance Intelligence
- Comparative analytics across 6 operating divisions:
  - Cloud Platform (`98%` compliance, 1 low risk, 0 open NCs)
  - Security Ops (`97%` compliance, 2 medium risks, 0 open NCs)
  - DevOps & CI/CD (`95%` compliance, 1 high risk, 1 minor NC)
  - Finance & ERP (`94%` compliance, 1 medium risk, 0 open NCs)
  - Product & AI (`92%` compliance, 2 medium risks, 1 OFI)
  - Legal & HR (`91%` compliance, 1 low risk, 0 open NCs)
- All operating divisions comfortably exceed the 90.0% board baseline.

### 3.7 Phase 10: Executive Insight Engine
- Analytical synthesis block displaying:
  - **Key Positive Trends:** Residual risk reduction of 52.9% across 6 months; 100% CAPA SLA adherence sustained over 180 days.
  - **Management Action Priorities:** Close out remaining 6 technological controls under ISO 27001 Annex A Clause 8 (specifically A.8.12 Data Leakage Prevention and A.8.28 Secure Coding).
  - **External Audit Readiness:** Stage 1 & 2 ISO 27001 surveillance audit readiness evaluated at 96.4%, with zero blocking major nonconformities.

---

## 4. Technical Implementation & Data Binding Strategy

1. **Dual Data Fetching Pipeline:**
   - Attempts HTTP GET request to `/api/v1/dashboard/executive-metrics`, `/api/v1/dashboard/risk-intelligence`, and `/api/v1/dashboard/compliance-health` using authenticated tenant credentials.
   - If offline or during local test execution, gracefully loads the deterministic dataset calculated by `ExecutiveMetricsService` and `ComplianceHealthService`.
2. **State Management:**
   - `activeTab`: `'overview' | 'risk' | 'compliance' | 'audit' | 'departments'`
   - `selectedPeriod`: `'30d' | '90d' | '6m' | 'ytd' | '1y'`
   - `selectedFramework`: `'all' | 'iso27001' | 'mastrm' | 'soc2' | ...`
   - `selectedDepartment`: `'all' | 'cloud' | 'devops' | 'product' | 'secops' | 'legal' | 'finance'`
   - `searchQuery`: String query for filtering the CAPA remediation table.
3. **Recharts Configuration:**
   - Standardized `CustomTooltip` component with dark elevated styling (`#111B2B` background, `#263449` border, `#E8EDF5` text, monospace numbers).
   - `ResponsiveContainer` on all charts with fixed aspect ratios and zero layout shift.
