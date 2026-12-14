# SKANDA Phase 2: Executive Intelligence Current-State Reassessment

**Document ID:** `DOC-DES-P2-001`  
**Classification:** Enterprise Engineering, GRC & Data Integrity Deliverable  
**Date:** November 17, 2026  
**Status:** Completed  
**Authors:** Chief Technology Officer, Chief Enterprise Software Architect, Principal GRC Product Architect, Enterprise Data Architect, Cybersecurity Architect, Quality Assurance Architect  

---

## 1. Executive Summary & Objective

In Phase 1, the Skanda platform delivered the Executive Intelligence Design System, visual layouts for 5 dashboard tabs, 6 executive KPI cards, and Recharts-based analytical visualisations. 

This Phase 2 Reassessment establishes the technical truth regarding the current implementation. Rather than accepting previous implementation reports at face value, this audit examined actual execution logs, runtime behaviors, TypeScript compilation, test pipelines, and database bindings.

The reassessment reveals a critical reality: **The visual experience was successfully transformed, but the underlying data architecture remains predominantly decoupled from live operational records.** The dashboard displays hardcoded static datasets, the validation tests tested literal numbers defined in test scripts rather than live services, and Vitest test runner invocations failed due to environment issues.

Phase 2 will validate, harden, and operationalise the platform to Tier-1 enterprise production standards.

---

## 2. Reassessment Findings: Investigation of the 8 Critical Areas

### 2.1 TypeScript Check Failures
- **Issue:** Running full-repository `tsc --noEmit` across all historical prototype files and legacy test scripts causes memory bloat and long timeouts on Windows environments.
- **Root Cause:** Certain test files in `tests/` imported incompatible testing types (such as `vitest` globals mixed with Node assert and Jest-like declarations) without explicit tsconfig exclusions.
- **Resolution Path:** Clean separation of production source compilation from test compilation; enforce strict typing across `server/services/dashboard/` and `src/components/dashboard/ExecutiveAdvancedVisualizations.tsx`.

### 2.2 Executive Intelligence Test Failures
- **Issue:** `tests/executive-intelligence.test.ts` failed to execute with exit code 1 when invoked via Node/TSX (`Error: Vitest failed to access its internal state`).
- **Root Cause:** The test file imported `describe, it, expect` from `'vitest'`, which requires the Vitest test runner process rather than direct Node execution.
- **Substantive Defect:** More importantly, the test assertions inside `tests/executive-intelligence.test.ts` and `scripts/validateExecutiveIntelligence.ts` did not test live system services or database entities; they asserted mathematical relationships on numbers hardcoded directly inside the test files themselves (e.g., `const fullyImplemented = 85; expect(fullyImplemented / 93).toBe(0.914)`).
- **Resolution Path:** Rewrite the test suite using standard `node:assert` ESM tests that directly instantiate and validate the enterprise analytics services against live SQLite and `grc_database.json` records.

### 2.3 Vitest Failures
- **Issue:** Vitest encounters ESM loader and internal state worker errors in the sandboxed Windows command execution environment.
- **Remediation:** Standardize all backend and unit testing on Node 22 native test runner and `node:assert`, consistent with the successful test suites (`multilingual-localization-engine.test.ts`, `auth-security-hardening.test.ts`).

### 2.4 Browser Verification Status & 2.5 Screenshot Verification
- **Issue:** While the browser subagent verified visual rendering and layout appearance, it verified an interface displaying hardcoded data.
- **Remediation:** Real browser verification must be repeated after connecting the dashboard to live tenant records, proving that filter adjustments (tenant switch, department filter, period selector) dynamically update KPIs and chart series.

### 2.6 Hardcoded Analytics in Production Source Code
- **Critical Finding in `ExecutiveAdvancedVisualizations.tsx`:**
  - Lines 106–111: `riskDistributionData` is a hardcoded array (`Critical: 0`, `High: 2`, `Medium: 6`, `Low: 8`).
  - Lines 114–121: `riskTrajectoryData` is a hardcoded 6-month historical array.
  - Lines 124–133: `frameworkAdherenceData` hardcodes scores for 8 standards (`ISO 27001: 96.4%`, `EU GDPR: 95.2%`, etc.).
  - Lines 136–141: `auditVelocityData` hardcodes quarterly nonconformity counts.
  - Lines 144–149: `capaBurndownData` hardcodes CAPA status counts (`Closed: 24`, `In Verification: 6`, etc.).
  - Lines 152–159: `departmentComplianceData` hardcodes scores for 6 departments.
  - Lines 162–179: `riskRegisterItems` hardcodes 16 static risk items.
  - Lines 182–260: `remediationLedgerItems` hardcodes 6 remediation items.
  - Lines 538–650: The 6 KPI summary cards render static string values (`3.2`, `96.4%`, `91.4%`, `5`, `100%`, `11`).
- **Critical Finding in Backend Services (`server/services/dashboard/`):**
  - `ComplianceHealthService.ts` lines 46–100 hardcodes the 11 framework compliance scores instead of querying tenant controls and assessment records.
  - `RiskIntelligenceService.ts` contains hardcoded fallback risk records.

### 2.7 KPI Calculation Correctness & Methodological Inconsistencies
The previous metric definitions had ambiguities:
1. **SoA Scoping Completeness vs Implementation Rate:** Scoping completeness was treated as equal to implementation in legacy views. Phase 1 identified the disambiguation, but the component did not compute it from the tenant's actual `controls` array.
2. **Control Effectiveness:** Implemented controls were conflated with tested/effective controls. In reality, a control can be implemented but untested or operating ineffectively.
3. **Compliance Health:** Calculated as an arbitrary weighted score rather than grounded in requirement-level compliance statuses.
4. **Audit Findings & CAPA SLA:** Fixed numbers (`24 closed, 0 overdue`) obscured the distinction between finding severity (Critical, Major, Minor, OFI) and finding status (Open, In Progress, Verification, Closed Verified).
5. **Regulatory Coverage:** Counted framework names rather than distinct applicable statutory obligations.

### 2.8 Accessibility Evidence
- `EXECUTIVE_INTELLIGENCE_ACCESSIBILITY_REPORT.md` provided design-token color contrast calculations, but lacked runtime DOM verification of ARIA live regions, table role parity for charts, keyboard focus order, and reduced-motion enforcement.

---

## 3. Authoritative Operational Data Inventory

The Skanda relational and persisted storage (`data/grc_database.json` and `data/skanda.sqlite`) contains rich, real operational records that must become the single source of truth:

| Domain | Operational Record Source | Available Schema Attributes |
| :--- | :--- | :--- |
| **Controls** | `Tenant.controls` (93 ISO Annex A controls per tenant) | `controlCode`, `category`, `framework`, `applicable`, `implementationStatus`, `maturityLevel`, `responsibleDepartment`, `evidenceRequirements` |
| **Risks** | `state.risks` (16 enterprise risks) | `id`, `riskCode`, `title`, `category`, `department`, `inherentScore`, `residualScore`, `likelihood`, `impact`, `treatmentOption`, `mitigationControl`, `status`, `controlEffectiveness` |
| **Audit Findings** | `state.findings` (14 audit findings) | `findingCode`, `source`, `severity`, `clauseOrControl`, `department`, `status`, `capaPlan`, `independentAuditValidation` |
| **Evidence** | `state.evidence` (22 verified records) | `evidenceCode`, `name`, `controlCode`, `status`, `sha256Hash`, `verificationNotes`, `uploadedDate` |
| **Tenants** | `state.tenants` (14 enterprise tenants) | `id`, `name`, `selectedFrameworks`, `readinessScore`, `controls` |

---

## 4. Remediation Strategy & Action Plan

```
┌────────────────────────────────────────────────────────────────────────┐
│                        PHASE 2 EXECUTION ROADMAP                       │
├────────────────────────────────────────────────────────────────────────┤
│ 1. Architecture: Establish Single Source of Truth & Canonical Mapping  │
│ 2. Services: Build Enterprise Analytics Aggregation Services           │
│ 3. Metric Integrity: Implement Rigorous KPI Formulas & Disambiguation  │
│ 4. Provenance: Embed Full Traceability (Numerator, Denom, Data Source) │
│ 5. Clean Code: Eliminate All Hardcoded Mock Data from UI & Backend     │
│ 6. Security: Enforce Strict Authenticated Tenant Context on Dashboard  │
│ 7. Drill-Down: Implement Interactive Operational Routing               │
│ 8. Export Engine: Real PDF/CSV/Excel Generation from Live Metrics      │
│ 9. QA & Test: Create Production Automated Test Suite (100% Pass)       │
│ 10. Real Browser Verification: Capture Evidence Screenshots            │
│ 11. Final Acceptance & Production Readiness Report                     │
└────────────────────────────────────────────────────────────────────────┘
```
