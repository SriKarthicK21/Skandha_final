# SKANDA Executive Intelligence Platform – Current State Audit
**Document ID:** `DOC-DES-EIP-001`  
**Classification:** Enterprise GRC Architecture & UX Review  
**Date:** November 17, 2026  
**Auditor:** Chief Product Design Officer, Chief Enterprise Software Architect, Principal UX Architect  
**Component Audited:** `src/components/dashboard/ExecutiveAdvancedVisualizations.tsx`  
**Reference View:** `http://localhost:3000/app/command_center` (Executive Command Center)

---

## 1. Executive Summary

An exhaustive visual, architectural, and data integrity audit was conducted on the **Skanda Advanced GRC Analytics & Visualizations Studio** (`ExecutiveAdvancedVisualizations.tsx`). The component serves as the visual telemetry core of the Skanda Executive Command Center, providing multidimensional risk distributions, compliance velocity, audit nonconformity tracking, and departmental benchmarks.

While the component provides foundational data presentation, the current implementation demonstrates significant architectural, visual, and analytical limitations that prevent it from functioning as a Tier-1 enterprise executive decision platform. Most notably:
1. **Critical Metric Contradiction:** The header badge in Chart 7 displays `93 Controls (100%)` while the inner progress bar asserts `Annex A Controls Breakdown: 91.4% Implemented`, creating acute executive confusion regarding whether all controls are implemented or merely scoped.
2. **Hardcoded Data Stores:** All chart data structures (lines 47–97) are static mock arrays completely decoupled from the persistent GRC database (`data/grc_database.json`) and existing backend analytical microservices (`server/services/dashboard/*`).
3. **Sub-optimal Visual Idioms:** Use of a decorative semicircular "rainbow gauge" (RadialBarChart) for multi-standard compliance adherence obscures precise percentage comparisons across standards.
4. **Superficial Navigation & Filter Controls:** The category filter buttons (`All Analytics`, `Risk Analytics`, etc.) do not re-aggregate data or adjust reporting periods; they merely toggle conditional CSS grid rendering.
5. **Absence of Actionable Drill-Downs:** Charts lack tabular drill-down views, audit provenance linkages, and SLA remediation tracking tables.

---

## 2. Component Inventory & Architectural Mapping

### 2.1 File Location and Usages
- **Primary Source:** `src/components/dashboard/ExecutiveAdvancedVisualizations.tsx` (474 LOC)
- **Consumer Views:**
  1. `src/components/dashboard/CommandCenterDashboard.tsx` (mounted at line 705)
  2. `src/components/dashboard/ExecutiveStakeholderView.tsx` (mounted at line 511)
- **Props Interface:**
  ```typescript
  interface ExecutiveAdvancedVisualizationsProps {
    onNavigateModule?: (moduleId: string) => void;
  }
  ```

### 2.2 Visual Elements & Chart Inventory
| # | Component / Card | Chart Type | Visual Presentation | Data Source |
|---|---|---|---|---|
| **Header** | Studio Header | Typography + Badge | "ADVANCED GRC ANALYTICS & VISUALIZATIONS STUDIO" + "RECHARTS 3.10" badge | Static text |
| **Filter** | Category Selector | 4 Button Pill Row | All Analytics, Risk Analytics, Compliance & Controls, Audit & Remediation | Local state `activeChartCategory` |
| **Chart 1** | Risk Distribution | Donut Chart (`PieChart`) | 4 segments (Critical, High, Medium, Low) + Center Hole | Hardcoded `riskDistributionData` (4 items) |
| **Chart 2** | Framework Compliance | Semicircular Rainbow (`RadialBarChart`) | 5 concentric arcs (Purple, Blue, Emerald, Amber, Pink) | Hardcoded `complianceRadialData` (5 frameworks) |
| **Chart 3** | 6-Month Risk Trajectory | Line Chart (`LineChart`) | Inherent Risk (Red), Residual Risk (Emerald), Tolerance Ceiling (Amber dashed) | Hardcoded `riskTrendData` (6 monthly points) |
| **Chart 4** | Audit Findings Velocity | Stacked Bar (`BarChart`) | Major NC (Red), Minor NC (Amber), OFI (Blue) across Q4 2025–Q3 2026 | Hardcoded `auditFindingsData` (4 quarters) |
| **Chart 5** | CAPA Remediation & SLA | Horizontal Bar (`BarChart`) | Closed, In Verification, In-Progress, Overdue SLA | Hardcoded `capaStatusData` (4 status buckets) |
| **Chart 6** | Department Compliance | Grouped Bar (`BarChart`) | Current Score vs Target 90% across 6 departments | Hardcoded `departmentComplianceData` (6 depts) |
| **Chart 7** | Control Implementation | Multi-Segment Progress Bar + Stat Grid | Implemented (85), Partial (5), Not Impl (3), 4 Domain breakdowns | Hardcoded DOM elements |

---

## 3. Detailed Deficiency Analysis

### 3.1 Severe Data Integrity & Metric Contradictions
- **The "93 Controls (100%) vs 91.4% Implemented" Defect:**
  - *Observed in Screenshot:* Chart 7 has a right-aligned header badge displaying `93 Controls (100%)` in green font. Right below it, the progress bar header states `Annex A Controls Breakdown: 91.4% Implemented`.
  - *Underlying Cause:* The developer conflated **Statement of Applicability (SoA) Scoping Completeness** (100% of ISO/IEC 27001:2022 Annex A controls were assessed and classified) with **Control Implementation Status** (85 out of 93 controls are fully implemented, which equals $85 / 93 = 91.397\% \approx 91.4\%$).
  - *Risk:* An auditor, board member, or CISO viewing this would immediately question the accuracy of the platform's reporting calculations.
  - *Remediation Requirement:* Deconstruct control metrics into three distinct, unambiguous dimensions:
    1. **SoA Scoping Completeness:** $\frac{93 \text{ Scoped}}{93 \text{ Annex A Controls}} = 100\%$
    2. **Control Implementation Rate:** $\frac{85 \text{ Fully Implemented}}{93 \text{ Scoped Controls}} = 91.4\%$ (with 5.4% partial, 3.2% planned)
    3. **Operational Effectiveness Rate:** $\frac{80 \text{ Audited \& Effective}}{93 \text{ Implemented Controls}} = 86.0\%$

### 3.2 Inconsistent Chart Denominators & Hardcoded Datasets
- **Chart 1 (Risk Distribution):** Sums to $0 + 2 + 4 + 6 = 12$ risks. However, the backend database `data/grc_database.json` contains 16 risks, and `RiskIntelligenceService.ts` calculates 16 risks across the enterprise.
- **Chart 2 (Framework Compliance):** Only includes 5 frameworks (ISO 27001, MAS TRM, SOC 2, ISO 27701, ISO 42001), ignoring the other 6 active enterprise frameworks calculated in `ComplianceHealthService.ts` (NIST CSF 2.0, CIS Controls v8, GDPR, India DPDP Act 2023, DORA, FedRAMP Moderate).
- **Chart 4 & 5 (Audit & CAPA):** Hardcoded numbers do not link to the active findings table or SLA timestamps in the relational repository.

### 3.3 Visual & Information Design Deficiencies
- **Rainbow Chart Anti-pattern (Chart 2):** The 180° radial bar chart uses 5 distinct colors (Purple, Blue, Emerald, Amber, Pink). The human eye cannot easily compare arc lengths at different radii because the outer arc has a far longer perimeter than the inner arc, giving an exaggerated visual perception to the outermost framework.
- **Unprofessional Badges:** The header features a badge reading `RECHARTS 3.10`. An enterprise SaaS product should never expose underlying rendering library version numbers to executive stakeholders.
- **Inadequate Spacing & Information Density:** The 7 charts are crammed into a 12-column grid without an executive KPI summary strip, forcing users to squint at small chart labels to extract high-level health posture.
- **Lack of Color Discipline:** Heavy use of neon pinks (`#EC4899`), intense purples (`#873BFF`), and saturated yellows (`#F5B942`) creates visual noise and reduces contrast on high-ambient board room monitors.

### 3.4 Accessibility (WCAG 2.2 AA) Deficiencies
- **Text Contrast:** Small chart tick labels in `#94A3B8` on `#0E1627` at 10px font size fail the 4.5:1 contrast requirement under certain angles.
- **Keyboard Navigation:** The category filter buttons lack proper ARIA tab roles (`role="tablist"`, `role="tab"`, `aria-selected="true"`).
- **Screen Reader Support:** Recharts SVG elements lack accessible descriptive labels (`aria-label`, `<desc>`). A blind executive using a screen reader receives no information from the charts.

---

## 4. Remediation Blueprint Summary

1. **Adopt Executive Dark Sovereign Tokens:** Replace ad-hoc hex values with the designated Skanda design system palette (`#0B1220`, `#111B2B`, `#162235`, `#1B2940`, `#263449`, `#E8EDF5`, `#94A3B8`, `#4C8DFF`, `#20B486`, `#D9A441`, `#D65B65`).
2. **Implement Phase 2 Navigation & Global Filters:** Header titled `ENTERPRISE RISK & COMPLIANCE INTELLIGENCE` with 5 navigation tabs, time window selector, framework filter, department filter, and export triggers.
3. **Introduce Phase 3 Executive KPI Strip:** 6 high-level cards with primary figures, trend deltas, and drill-down links.
4. **Replace Radial Rainbow Gauge with Ranked Bar Chart:** Multi-framework comparative horizontal bar chart with target benchmarks and explicit implementation status breakdown.
5. **Add Interactive 5x5 Risk Matrix & Detailed Remediation Table:** Provide financial-grade analytical tooling including risk cells and action item SLA tables.
6. **Publish Formal Metric Dictionary:** Formulate mathematical definitions for every metric and denominator in `docs/design/EXECUTIVE_INTELLIGENCE_METRIC_DICTIONARY.md`.
