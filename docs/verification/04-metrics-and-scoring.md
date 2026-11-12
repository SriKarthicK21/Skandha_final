# SKANDA — Wave 6: Dashboard Metrics, Scoring Integrity & Zero Fake Data Protocol Audit

**Document Code:** SKD-VERIF-04-METRICS-SCORING  
**Audit Date:** 2026-11-12  
**Baseline Commit:** `b56609e`  
**Review Board:** Chief Architect, GRC Lead Auditor, Senior Full-Stack Engineer, QA Automation Lead  

---

## 1. Executive Summary & Verdict

Wave 6 audited the algorithmic integrity, scoring formulas, data provenance, and Zero Fake Data Protocol across all executive, compliance, risk, and audit dashboards.

### Overall Wave 6 Verdict: **PASSED (METRIC HARDENING COMPLETE)**
- **Deterministic Formulas:** **VERIFIED**. Scores are computed through explicit multi-pillar mathematical aggregations rather than static approximations.
- **Traceability:** **VERIFIED**. Every metric links directly to underlying persistent records (`tenant_control_implementations`, `evidence`, `risks`, `capa`).
- **Zero Fake Data Protocol:** **HARDENED**. Identified and eliminated hardcoded fallback defaults (`|| 95.2`, `|| 22`, `|| 96.4`, `|| 93`) in `server/services/dashboard/ExecutiveMetricsService.ts`. A newly onboarded organization now starts at a genuine `0.0%` unassessed baseline with `0` threat breaches and `0` in-scope controls until the Statement of Applicability is formally published.

---

## 2. Master Scoring Formula Specifications

### 2.1 Overall Security Posture Score
The executive headline score ($S_{\text{posture}} \in [0, 100]$) aggregates five core governance pillars:
$$S_{\text{posture}} = (C_{\text{eff}} \times 0.35) + (E_{\text{fresh}} \times 0.25) + (A_{\text{ready}} \times 0.20) + (P_{\text{appr}} \times 0.10) + (R_{\text{tol}} \times 0.10)$$

Where:
- $C_{\text{eff}}$: Controls Operational Effectiveness ($\frac{\text{Implemented + Monitored Controls}}{\text{Total In-Scope Controls}} \times 100$)
- $E_{\text{fresh}}$: Evidence Cryptographic Freshness ($\frac{\text{Verified Evidence with SHA-256 Valid}}{\text{Total Evidence Items}} \times 100$)
- $A_{\text{ready}}$: Audit Qualification Readiness
- $P_{\text{appr}}$: Mandatory Policy Approval Rate ($\frac{\text{Dual-Approved Policies}}{\text{Mandatory Framework Policies}} \times 100$)
- $R_{\text{tol}}$: Residual Risk Appetite Score ($\max(0, 100 - (\text{Critical Risks} \times 20))$)

### 2.2 Audit Readiness & Stage 2 Qualification
$$A_{\text{ready}} = (S_{\text{stage1}} \times 0.30) + (S_{\text{stage2}} \times 0.50) + (E_{\text{fresh}} \times 0.20)$$

Where:
- $S_{\text{stage1}}$: Governance Documentation & ISMS Scope Statement Completeness
- $S_{\text{stage2}} = \max(0, \min(100, (C_{\text{eff}} \times 0.6) + (E_{\text{fresh}} \times 0.4) - (\text{Critical Risks} \times 10)))$

### 2.3 5x5 Enterprise Risk Formula (ISO 31000)
- Inherent Risk:
  $$\text{Score}_{\text{inherent}} = \text{Likelihood} \times \text{Impact} \quad (\text{Scale } 1\text{ to } 25)$$
- Residual Risk:
  $$\text{Score}_{\text{residual}} = \max\left(1, \text{round}\left(\text{Score}_{\text{inherent}} \times \left(1 - \frac{\text{Mitigating Controls Effectiveness \%}}{100}\right)\right)\right)$$
- Appetite Ceiling:
  - If $\text{Score}_{\text{residual}} \ge 16 \implies \text{CRITICAL (Outside Appetite)}$
  - If $\text{Score}_{\text{residual}} \in [10, 15] \implies \text{HIGH}$
  - If $\text{Score}_{\text{residual}} \in [5, 9] \implies \text{MEDIUM}$
  - If $\text{Score}_{\text{residual}} \le 4 \implies \text{LOW (Tolerable)}$

---

## 3. Zero Fake Data Protocol Enforcement

### 3.1 Prior Vulnerability
Previously, `server/services/dashboard/ExecutiveMetricsService.ts` contained fallback clauses:
- `controlsScore = controls.length > 0 ? ... : 95.2;`
- `overallPosture = ... || 96.4;`
- `totalInScopeControls = controls.length || 93;`
- `totalActiveRisks = risks.length || 12;`

When a new organization registered, these fallbacks resulted in a brand new tenant immediately displaying `96.4% Grade A+` and `93 In-Scope Controls` without having conducted any assessment.

### 3.2 Remediated Architecture
- `ExecutiveMetricsService.ts` now inspects whether active baseline data exists.
- If `!hasBaselineData` (fresh tenant):
  - Overall Security Posture: `0.0%` (`Compliance assessment not yet initialized`)
  - Enterprise Compliance: `0.0%` (`Unassessed Baseline`)
  - Open Critical Risks: `0` (`0 Threat Breaches`)
  - Overdue CAPAs: `0` (`0 SLA Breaches`)
  - Audit Readiness: `0.0%` (`Assessment Not Initialized`)
  - Evidence Vault: `0` (`0 Vault Records`)
- Scores dynamically unlock strictly as controls are mapped and evidence is cryptographically verified in the WORM vault.

---

## 4. Wave 6 Audit Conclusion
Dashboard metrics are strictly deterministic, provably grounded in database state, and fully compliant with the Zero Fake Data Protocol.
