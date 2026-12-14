# SKANDA AI GUARDIAN: EMPLOYEE PRIVACY & MONITORING STANDARD (v2)
## Mandatory Monitoring Charter, Pseudonymisation Engine & Proportionality Governance
**Document Reference:** `SKD-AIG-DLP-0-PRIV-001`  
**Classification:** RESTRICTED — ENTERPRISE PRIVACY & ETHICS GOVERNANCE  
**Program:** SKANDA AI Guardian — AI Data Loss Prevention & Shadow AI Monitoring  
**Phase:** `[AIG-DLP-0]` (Architecture & Feasibility — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Privacy Engineer, Data Protection Architect, Legal Technology Architect  
**Status:** **Implemented and verified**

---

### 1. Mandatory Privacy Foundations

Employee monitoring in the context of enterprise AI security presents acute privacy, ethical, and labor law considerations (GDPR Art. 88, German BetrVG Works Council requirements, India DPDP Act 2023, Singapore PDPA).

$$\mathbf{AI\ Guardian\ enforces\ privacy\ by\ design\ as\ an\ automated\ product\ gate,}$$
$$\mathbf{not\ as\ a\ policy\ recommendation.\ User\text{-}level\ monitoring\ cannot\ be\ activated\ without\ a\ verified\ Charter.}$$

#### The Five Non-Negotiable Privacy Pillars
1. **The Monitoring Charter Product Gate:** User-level monitoring cannot be enabled for any tenant until an authorized Monitoring Charter is recorded and cryptographically signed.
2. **Pseudonymisation by Default:** All employee identities are pseudonymised across analytics, logs, exports, and dashboards.
3. **Strict Purpose Limitation:** Monitoring data is restricted exclusively to cybersecurity and data leakage prevention. It is architecturally barred from performance management, disciplinary tracking, or employee productivity metrics.
4. **No Covert Monitoring:** Covert monitoring features are strictly prohibited. Transparent employee notices are integrated into the product.
5. **No Full Conversation Storage:** Complete multi-turn conversations and raw prompts are never captured or retained.

---

### 2. The Monitoring Charter Gate (Product Control)

The Monitoring Charter is a first-class database entity and execution gate:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        MONITORING CHARTER PRODUCT SPECIFICATION                        │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Charter Attribute        │ Verification & Governance Requirement                       │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Lawful Basis Declaration │ Explicit GDPR / DPDP lawful basis (e.g. Legitimate Interests│
│                          │ with documented LIA, or Statutory Employment Mandate).      │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Target Scope Definition  │ Explicit whitelist of corporate departments and devices;    │
│                          │ strictly excludes personal BYOD accounts and private email. │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Notice Verification      │ Attestation and proof that the corporate Employee AI Notice │
│                          │ has been published to all monitored personnel.              │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Works Council / DPO Gate │ In designated jurisdictions (e.g. DE, FR), requires formal  │
│                          │ verification of Works Council co-determination sign-off.    │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Retention Schedule       │ Maximum retention ceiling (metadata default 90 days);       │
│                          │ automatic deletion job active.                              │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Four-Eyes Sign-Off       │ Joint cryptographic sign-off by Chief Privacy Officer (DPO) │
│                          │ and CISO.                                                   │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

*Gate Rule:* If `aig_monitoring_charters` is absent or expired, all connectors and gateways operate strictly in **Anonymous Aggregate Mode** (reporting application volumes with zero user identifiers).

---

### 3. Pseudonymisation & Controlled Re-Identification

```mermaid
graph TD
    User["Real Identity (user@corp.com)"] --> SaltKey["Tenant Pseudonym Secret (HMAC-SHA256)"]
    SaltKey --> PseudoID["Pseudonym: ANON-USR-7F82A1"]
    PseudoID --> Dashboards["Dashboards, SOC Incidents, Logs, Exports"]

    subgraph ReId["Controlled Re-Identification Workflow"]
        Analyst["SOC Analyst / Investigator"] --> Request["Formal Re-Identification Request<br>(Case number, justification, scope)"]
        Request --> Approver["Two-Person Approval Gate<br>(DPO + CISO concurrence)"]
        Approver --> Reveal["Time-Limited Reveal Token<br>(Max 4 hours; full audit log)"]
        Reveal --> Decrypt["Decrypted View for Investigator Only"]
    end
```

1. **Deterministic Pseudonym Token:** $\text{Pseudonym} = \text{HMAC-SHA256}(\text{TenantSalt}, \text{UserId})$.
2. **Re-Identification Guard:** Re-identifying an individual employee requires:
   - An open, high-severity data leakage incident.
   - A documented legal and business justification.
   - Two-person authorization (DPO and CISO).
   - Time-limited session validity (maximum 4 hours).
   - Permanent, tamper-evident audit ledger recording.
