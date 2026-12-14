# SKANDA ASSESSMENT SCORING MODEL — Deterministic Fixed-Point Arithmetic & 5-Concept Separation

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Phase | `[ONB-4]` Enterprise Dynamic Questionnaire & Organizational Assessment Engine |
| Document ID | `SKD-ONB-SCORE-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_4_PHASE_DIRECTIVE.md` (Section 4.5 & Section 7.3) |
| Author | Principal Enterprise SaaS Architect, Principal GRC Methodology Director |
| Date | 2026-11-19 |
| Status | **AUTHORITATIVE SCORING MODEL & RISK INDICATOR SPECIFICATION** |

---

## 1. Architectural Philosophy & The 5-Concept Separation

In enterprise GRC platforms, conflating onboarding discovery responses with validated control effectiveness or official compliance certification is a major methodological error. 

The Skanda Questionnaire Engine strictly decouples assessment evaluation into **five distinct, non-overlapping concepts**:

```
+---------------------------------------------------------------------------------------+
| SKANDA 5-CONCEPT ASSESSMENT ARCHITECTURE                                              |
+---+------------------------------+---------------------------+------------------------+
| # | Concept Name                 | Valuation Basis           | Onboarding Engine State|
+---+------------------------------+---------------------------+------------------------+
| 1 | Completeness Percentage      | Answered / Applicable Qs  | Dynamically Computed   |
| 2 | Self-Declared Practice Level | Discrete L1-L5 Indicators | Gated by DEC-02        |
| 3 | Control Effectiveness        | Operating Test Evidence   | STRICTLY NOT_ASSESSED  |
| 4 | Compliance Status            | Accredited Audit Evidence | STRICTLY NOT_ASSESSED  |
| 5 | Risk Indicators              | Deterministic Rules       | Traceable Flags        |
+---+------------------------------+---------------------------+------------------------+
```

### 1.1 Invariants of Separation
1. **Completeness != Maturity:** Completeness measures progress through applicable questions. A 100% complete questionnaire where an organization answers "No" to all security controls has a low practice maturity.
2. **Self-Declaration != Control Effectiveness:** Responses reflect what the organization asserts. Operational effectiveness requires evidence collection, automated telemetry, and testing. Therefore, `controlEffectiveness` is hardcoded to `'NOT_ASSESSED'`.
3. **Maturity != Certified Compliance:** Achieving practice maturity does not confer legal or regulatory compliance certification. Therefore, `complianceStatus` is hardcoded to `'NOT_ASSESSED'`.
4. **DEC-02 Server-Side Gate:** Customer-facing numeric maturity scoring is held behind a server-side gate (`isMaturityScoringEnabled`, default: `false`). Until formally authorized, `status` is `'AWAITING_APPROVAL'` and `averagePracticeLevel` is `undefined`.

---

## 2. Deterministic Integer Fixed-Point Arithmetic

To prevent floating-point rounding discrepancies across different operating systems, database engines, and processor architectures (e.g. `0.1 + 0.2 === 0.30000000000000004`), all calculations use **basis points (bps)** with an integer scale of `0` to `10,000` (representing `0.00%` to `100.00%`):

$$\text{FixedPointCompleteness} = \left\lfloor \frac{\text{Answered Applicable Questions} \times 10000}{\text{Total Applicable Questions}} \right\rfloor$$

* Scale: $0 \le \text{Value} \le 10000$ bps.
* $10000 \text{ bps} \equiv 100.00\%$.
* $5000 \text{ bps} \equiv 50.00\%$.
* All divisions use integer floor truncation (`Math.floor`).

---

## 3. Decision DEC-02 Server-Side Gate Specification

The `ScoringEngine` enforces a mandatory server-side gate:

```typescript
export interface ScoringOptions {
  isMaturityScoringEnabled?: boolean; // Defaults to false
}

// When isMaturityScoringEnabled === false:
return {
  completenessBasisPoints,
  completenessPercent,
  maturity: {
    status: 'AWAITING_APPROVAL',
    disclaimer: 'Customer-facing maturity scoring is awaiting formal approval per Decision DEC-02.',
    levelDistribution: { L1: 0, L2: 0, L3: 0, L4: 0, L5: 0 },
    // averagePracticeLevel is intentionally undefined!
  },
  controlEffectiveness: 'NOT_ASSESSED',
  complianceStatus: 'NOT_ASSESSED',
  riskIndicators,
};
```

When `isMaturityScoringEnabled` is explicitly set to `true`:
* Calculates discrete practice maturity levels for applicable questions ($L1 = \text{Ad-hoc}$, $L2 = \text{Repeatable}$, $L3 = \text{Defined}$, $L4 = \text{Managed}$, $L5 = \text{Optimized}$).
* Computes `averagePracticeLevel` scaled in fixed-point basis points ($10000 = L1.00$, $50000 = L5.00$).
* Populates `levelDistribution`.

---

## 4. Traceable Risk Indicator Rules Catalog

The `ScoringEngine` runs deterministic, rule-based risk evaluation against explicit question answers. Each identified risk indicator is completely traceable to the underlying question response, severity level, framework mapping, and recommended remediation:

| Rule ID | Trigger Condition | Severity | Title | Impacted Frameworks | Recommended Remediation |
|---|---|:---:|---|---|---|
| `RISK-TECH-001` | `tech_rate_limiting == false` | `MEDIUM` | Public API Lacks Automated Rate Limiting | CSA CCM v4, SOC 2 CC6.6 | Deploy WAF rate-limiting and DDoS mitigation policies. |
| `RISK-HC-001` | `hc_phi_handling == true && hc_baa_execution == false` | `CRITICAL` | Unexecuted BAAs for Protected Health Information | HIPAA 45 CFR § 164.502(e) | Execute Business Associate Agreements with all vendors. |
| `RISK-HC-002` | `hc_phi_encryption == 'No encryption'` | `CRITICAL` | Unencrypted ePHI Storage at Rest | HIPAA 45 CFR § 164.312(a)(2)(iv) | Enforce AES-256 encryption on all ePHI datastores. |
| `RISK-FIN-001` | `fin_cardholder_data == true && fin_pci_level == 'Level 1'` | `HIGH` | High-Volume Cardholder Data Environment | PCI DSS v4.0.1 Req 3 & 4 | Engage an accredited QSA for annual Report on Compliance. |
| `RISK-FIN-002` | `fin_fraud_monitoring == false` | `HIGH` | Absence of Real-Time Fraud Monitoring | GLBA Safeguards, FFIEC | Implement automated transaction anomaly detection. |
| `RISK-AI-001` | `iso42001_human_oversight == 'Fully autonomous'` | `CRITICAL` | Autonomous AI Decision-Making Without Human Oversight | ISO/IEC 42001:2023 A.8.4, EU AI Act | Implement human-in-the-loop controls for high-risk AI decisions. |
| `RISK-AI-002` | `iso42001_data_provenance == false` | `HIGH` | Undocumented AI Training Data Provenance | ISO/IEC 42001:2023 A.7.2 | Establish data lineage and copyright compliance tracking. |
| `RISK-ISO-001` | `iso27001_internal_audit == false` | `HIGH` | Absence of Annual ISMS Internal Audit Program | ISO/IEC 27001:2022 Clause 9.2 | Establish an independent annual internal audit schedule. |
| `RISK-SOC2-001` | `soc2_mfa_enforcement == false` | `CRITICAL` | Multi-Factor Authentication (MFA) Not Enforced | AICPA SOC 2 CC6.1 | Mandate phishing-resistant MFA for all privileged access. |
| `RISK-GDPR-001` | `gdpr_breach_notification == false` | `HIGH` | Personal Data Breach Notification Capability Missing | EU GDPR Article 33 | Deploy 72-hour regulatory breach response escalation procedures. |
| `RISK-DPDP-001` | `dpdp_children_data == true` | `HIGH` | Child Personal Data Processing Governance Required | DPDP Act 2023 Section 9 | Implement verifiable parental consent and ban behavioral tracking. |

---

## 5. Implementation Reference
* Scoring Engine Service: [`server/services/onboarding/questionnaire/ScoringEngine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/questionnaire/ScoringEngine.ts)
* Unit & Invariant Tests: [`tests/onboarding/scoring-engine.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/scoring-engine.test.ts)
