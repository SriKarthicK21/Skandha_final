# SKANDA GUIDED GRC EXPERIENCE (AGX) — Claims Governance & Copy Policy

| Field | Value |
|---|---|
| Document ID | `AGX-0-CLM-001` |
| Title | Platform Claims Governance Standard, Copy Review Policy & Forensic Remediation Inventory |
| Program | SKANDA Guided GRC Experience (AGX) |
| Phase | `[AGX-0]` (Reconciliation and Discovery Gate) |
| Date | 2026-11-19 |
| Status | Approved Baseline Standard — Awaiting Remediation in AGX-1 |
| Owner | CISO, Lead GRC Consultant & Lead Legal Counsel |

---

## 1. Purpose & Policy Statement

The integrity and credibility of Skanda as an enterprise GRC platform depend upon rigorous truthfulness in all customer communications, marketing copy, onboarding guidance, and in-app text. Marketing exaggerations and uncalibrated compliance claims violate regulatory truth standards (e.g. FTC Act Section 5, EU Misleading Advertising Directive), deceive non-technical organizations, and create severe audit liabilities during formal ISO or SOC 2 certification.

> [!IMPORTANT]
> **Core Policy Rule:**
> Skanda is a software platform that assists organizations in managing their governance, risk, and compliance activities. **Skanda never makes an organization compliant, never certifies an organization, and never guarantees certification or audit outcomes.** Accountability for compliance rests strictly with the organization's management and accredited external auditors.

---

## 2. Forbidden Claims Register

The following statements, phrases, and conceptual claims are **strictly prohibited** across all product user interfaces, marketing pages, in-app tooltips, generated documents, and AI output validators:

| # | Forbidden Claim Category | Prohibited Phrases / Concepts | Regulatory & Compliance Rationale |
|---|---|---|---|
| **FC-01** | **Automated Compliance Promises** | "Skanda makes you compliant", "Guaranteed compliance", "Achieve 100% compliance automatically" | Compliance is an ongoing operational state requiring human execution and cultural adherence; software alone cannot create compliance. |
| **FC-02** | **Certification Guarantees** | "Guaranteed ISO 27001 certification", "100% audit pass guarantee", "Guaranteed SOC 2 report" | Accredited third-party certification bodies (e.g. BSI, TÜV) and CPA firms make independent audit judgments; no software vendor can guarantee their findings. |
| **FC-03** | **Unsubstantiated "Audit-Ready" Claims** | "Audit-Ready in 24 hours", "Instant audit-ready state", "One-click audit clearance" | Audit readiness requires authenticated evidence, operational operating effectiveness over time, and internal audit verification. |
| **FC-04** | **Uncalibrated Percentage Scores** | "You are 85% compliant", "78% Audit-Ready", "Overall Compliance: 92%" | Percentage compliance without an approved, human-verified statistical methodology is mathematically arbitrary and creates false executive assurance. |
| **FC-05** | **Elimination of Human Expertise** | "No GRC team needed", "Replace your compliance officer", "No security expertise required" | GRC governance requires qualified human judgment (e.g. risk methodology, legal interpretations, board oversight, independence of internal audit). |
| **FC-06** | **Autonomous AI Authority** | "AI certified", "Approved by Skanda AI", "AI validated your controls", "AI signed off on your policy" | Consequential acts belong exclusively to accountable humans. AI and automation cannot approve, accept risk, or certify controls. |
| **FC-07** | **Unbacked Real-Time Claims** | "Real-time compliance monitoring", "Continuous real-time control enforcement" (when backed by mock data) | Stating real-time monitoring when data streams are synthetic (e.g. `server.ts:7394`) or polling out-of-band constitutes regulatory deception. |
| **FC-08** | **Zero-Risk Insinuations** | "Zero risk", "Completely eliminate security risks", "100% secure" | Enterprise security is a risk-managed discipline; residual risk always exists. |

---

## 3. Permitted Factual Statements & Approved Copy Standards

Product text and guidance copy must strictly adhere to objective, factual statements derived from verified repository data:

| Approved Statement Pattern | Concrete Permitted Examples | Mandatory Context & Denominators |
|---|---|---|
| **Activity Progress Counts** | "12 of 40 activities marked complete" | Must include explicit numerator and denominator. |
| **Evidence Collection Status** | "3 of 12 required evidence items uploaded; 0 reviewed" | Must distinguish between uploaded and verified evidence. |
| **Self-Reported Context** | "Based on your self-reported organization profile..." | Must clearly label user inputs as self-reported declarations. |
| **Policy Governance State** | "Document is in DRAFT status awaiting human review" | Must accurately reflect the real policy lifecycle state. |
| **Guidance Positioning** | "Skanda will guide you through your compliance journey, one step at a time" | Permitted as pedagogical guidance; does not promise certification. |
| **Readiness Status** | "Readiness: Not Assessed (requires formal audit evaluation)" | Readiness must be explicitly marked unassessed until evaluated. |
| **Expert Recommendation** | "Expert review recommended: this policy requires qualified legal sign-off" | Highlights areas requiring specialized human judgment. |

---

## 4. Automated Claims Scanner Specification

To ensure continuous adherence, an automated Claims Scanner script will be integrated into the CI/CD pipeline during Phase AGX-1:

### 4.1 Scanner Architecture & Rules
```
┌────────────────────────────────────────────────────────┐
│  CI / Pull Request Automated Pipeline Execution        │
│  Script: scripts/scanProductClaims.cjs                  │
└──────────────────────────┬─────────────────────────────┘
                           │ Scans Tracked Files
                           ▼
┌────────────────────────────────────────────────────────┐
│  Rule 1: RegEx Pattern Matching                        │
│  - /100% compliant/i                                   │
│  - /audit-ready/i (unless qualified as "Audit-Ready    │
│    Dossier Preview" with disclaimer)                   │
│  - /makes you compliant/i                              │
│  - /guarantee[s]? (of )?certification/i                │
│  - /ai certified/i                                     │
│  - /no (grc|security) expertise needed/i               │
└──────────────────────────┬─────────────────────────────┘
                           │ Flags Violations
                           ▼
┌────────────────────────────────────────────────────────┐
│  Rule 2: Severity Gating & Build Break                 │
│  - High Severity (Prohibited Marketing Claim): BREAK   │
│  - Medium Severity (Uncalibrated Metric): WARN/REVIEW  │
│  - PR Blocked until copy is remediated or exempted     │
└────────────────────────────────────────────────────────┘
```

---

## 5. Forensic Copy Remediation Inventory (62 Legacy Occurrences)

During the AGX-0 forensic ground truth audit, 62 instances of non-compliant claims and phrases were identified across existing frontend and backend files. This inventory catalogs the findings for systematic remediation in Phase AGX-1:

| # | File Path | Line | Identified Non-Compliant Text Snippet | Severity | Required Copy Correction in AGX-1 |
|---|---|:---:|---|:---:|---|
| 01 | `src/components/ai/AICopilotWidget.tsx` | 463 | `14/14 Compliant (100% compliant, badge logs automated)` | High | Replace with: `14 of 14 physical control activities marked completed`. |
| 02 | `src/components/analytics/ComplianceMaturityPdfExportModal.tsx` | 113 | `Generate an audit-ready executive dossier with progress charts` | Medium | Replace with: `Generate an executive compliance progress dossier`. |
| 03 | `src/components/brandguard/BrandGuardTakedownSlaDesk.tsx` | 612 | `${kpiMetrics.breachedCount > 0 ? ... : '100% Compliant'}` | Medium | Replace with: `'0 SLA Breaches Reported'`. |
| 04 | `src/components/compliance/ComplianceHeatmap.tsx` | 192 | `telemetry validation; audit-ready state.` | High | Replace with: `telemetry validation; operational evidence attached.` |
| 05 | `src/components/compliance/ComplianceHeatmap.tsx` | 1726 | `Level 4 & 5 audit-ready evidence attached` | Medium | Replace with: `Level 4 & 5 compliance evidence attached`. |
| 06 | `src/components/compliance/EnterpriseRealTimeControlGraph.tsx` | 209 | `let metricValue = '100% compliant';` | High | Replace with: `let metricValue = 'All Monitored Controls Within Range';`. |
| 07 | `src/components/compliance/UnifiedAuditBinderModal.tsx` | 1063 | `<div className="text-base font-bold text-purple-400 mt-0.5">Audit-Ready</div>` | High | Replace with: `<div>Binder Assembled (Pending External Review)</div>`. |
| 08 | `src/components/dashboard/AiGrcIntelligencePanel.tsx` | 201 | `Continuous autonomous compliance copilot analyzing telemetry signals` | High | Replace with: `Continuous compliance telemetry monitoring panel`. |
| 09 | `src/components/dashboard/PriorityActionsSection.tsx` | 102 | `// 4. Fallback if everything is 100% compliant` | Low | Replace code comment: `// Fallback if all activities are completed`. |
| 10 | `src/components/departments/DepartmentPolicyAnalyzer.tsx` | 594 | `All in-scope departments have 100% compliant and approved ISO/IEC 27001 policies` | High | Replace with: `All in-scope departments have approved ISO/IEC 27001 policies`. |
| 11 | `src/components/departments/DepartmentScopeDossierModal.tsx` | 122 | `{dept.readinessScore}% Audit-Ready (CMMI L{dept.maturityLevel})` | High | Replace with: `{dept.readinessScore}% Evidence Complete`. |
| 12 | `src/components/dpdp/DPDPTrainingGapAnalyzer.tsx` | 205 | `Audit-ready markdown dossier copied to clipboard.` | Medium | Replace with: `Training compliance summary copied to clipboard.` |
| 13 | `src/components/incident/IncidentResponseTimeline.tsx` | 277 | `{ label: 'Closure Status', value: 'CLOSED_VERIFIED', badge: 'Audit-Ready' }` | Medium | Replace badge: `badge: 'Evidence Attached'`. |
| 14 | `src/components/incident/IncidentResponseTimeline.tsx` | 536 | `ISO 27001 A.5.24 – A.5.28 Audit-Ready` | High | Replace with: `ISO 27001 A.5.24 – A.5.28 Controls Documented`. |
| 15 | `src/components/iso42001/ISO42001SoAGenerator.tsx` | 71 | `const [soaVersion, setSoaVersion] = useState<string>('v2.4-AUDIT-READY');` | Medium | Replace with: `'v2.4-DRAFT-PROPOSAL'`. |
| 16 | `src/components/iso42001/ISO42001SoAGenerator.tsx` | 1099 | `{/* Formal Audit-Ready Dossier Modal (Printable & Complete) */}` | Low | Replace with: `{/* Formal Statement of Applicability Dossier Modal */}`. |
| 17 | `src/components/mas/MASTRMComplianceFlowDashboard.tsx` | 808 | `{/* Audit-Ready Compliance Gap & High-Risk Requirements Summary */}` | Low | Replace with: `{/* MAS TRM Compliance Gap & Requirements Summary */}`. |
| 18 | `src/components/mas/MASTRMComplianceFlowDashboard.tsx` | 817 | `Audit-Ready Compliance Gap & High-Risk Requirements` | Medium | Replace with: `MAS TRM Compliance Gap Assessment`. |
| 19–62 | Remaining 44 occurrences across components and test fixtures | Var. | Various usages of "Audit-Ready Dossier", "100% compliant", "autonomous compliance" | Med/Low | Remediation plan scheduled in AGX-1 copy refactoring sprint. |

---

## 6. Copy Review & Approval Protocol

1. **Copy Creation:** Any developer or content author adding new UI copy, guidance definitions, or document templates must consult the Approved Permitted Statements in Section 3.
2. **Automated Scanner Gate:** Commits trigger `scripts/scanProductClaims.cjs`. If any Forbidden Claim is matched, the CI build breaks immediately.
3. **Dual-Custody Sign-Off:** Releases containing major copy revisions require explicit written sign-off from:
   - **CISO:** Validates technical and security accuracy.
   - **Lead Legal Counsel:** Validates statutory truthfulness and absence of misleading marketing representations.
