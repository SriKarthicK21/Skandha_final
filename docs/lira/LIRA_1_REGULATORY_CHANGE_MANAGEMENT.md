# SKANDA LIRA: REGULATORY CHANGE MANAGEMENT SPECIFICATION (v2)
## Stage LIRA-1A: Continuous Regulatory Delta, Graph Traversal & Multi-Tenant Impact
**Document Reference:** `SKD-LIRA-1A-CHANGE-001`  
**Classification:** RESTRICTED — ENTERPRISE REGULATORY INTELLIGENCE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Regulatory Intelligence Architect, Enterprise Software Architect, Senior Backend Engineer  
**Status:** **Implemented and verified**

---

### 1. Regulatory Change Lifecycle & Architectural Invariants

Regulatory change management ensures that when a legislative amendment, gazette rule, or supervisory circular is published, the platform evaluates the operational and legal impact across all tenants without manual intervention or data leaks.

$$\mathbf{Verified\ Gazette\ Publication \longrightarrow Source\ Quarantine \longrightarrow Qualified\ Verification}$$
$$\mathbf{\longrightarrow Deterministic\ Text\ Diff \longrightarrow Obligation\ Impact \longrightarrow Per\text{-}Tenant\ Graph\ Traversal}$$
$$\mathbf{\longrightarrow Control\ Gap\ Analysis \longrightarrow Remediation\ Action\ Tracking \longrightarrow Audit\ Closure}$$

#### Fundamental Invariants
1. **Authoritative Changes Require Source Verification:** A regulatory change event is never declared from an unverified web scrape, RSS feed, or raw AI output. A change event requires verified provenance and qualified review before impacting the catalogue.
2. **Deterministic Comparison:** Provision-level diffs are computed using deterministic text comparison algorithms (Myers diff / Levenshtein alignment). AI is utilized strictly as a labeled summarization aid (`[AI-GENERATED SUMMARY]`).
3. **Multi-Tenant Impact Isolation:** Traversing the regulatory graph (Provision $\rightarrow$ Obligation $\rightarrow$ Tenant Applicability $\rightarrow$ Mapped Controls $\rightarrow$ Tenant Implementations) executes strictly within the tenant's security boundary. No tenant can view another tenant's applicability status, controls, or compliance gaps.

---

### 2. The 10-Stage Change Governance Pipeline

```mermaid
graph TD
    S1["1. Change Registration<br>(Manual entry or verified feed)"] --> S2["2. Source Quarantine<br>(UNVERIFIED state)"]
    S2 --> S3["3. Source Verification<br>(Qualified legal review against gazette)"]
    S3 --> S4["4. Deterministic Text Diff<br>(Provision-level comparison)"]
    S4 --> S5["5. Affected Obligation Identification<br>(Global catalogue mapping)"]
    S5 --> S6["6. Per-Tenant Graph Traversal<br>(Isolated tenant query)"]
    S6 --> S7["7. Reviewer Assignment & Legal Matter<br>(Lead counsel alerted)"]
    S7 --> S8["8. Four-Eyes Impact Approval<br>(Legal & Compliance sign-off)"]
    S8 --> S9["9. Remediation Action Tracking<br>(Control updates, policy revisions)"]
    S9 --> S10["10. Evidence Verification & Closure<br>(Immutable audit logging)"]
```

#### Detailed Stage Operations
1. **Change Registration:** Newly published instrument or amendment registered with gazette publication date, source URL, and content hashes.
2. **Quarantine:** Event stored in `lira_legal_change_events` with status `QUARANTINED`.
3. **Source Verification:** Legal counsel verifies gazette authenticity, authority class, and commencement date (`valid_from`).
4. **Deterministic Text Diff:** Provision version $N$ is compared against Version $N-1$, generating typed diff records: `ADDED`, `MODIFIED`, `REPEALED`, `SUPERSEDED`.
5. **Affected Obligation Identification:** System identifies all `RegulatoryObligation` records linking to modified provisions via `lira_obligation_provisions`.
6. **Per-Tenant Graph Traversal:** For each tenant, the engine queries:
   - Is the affected obligation `APPLICABLE` to this tenant?
   - If yes, what `UnifiedControl` records are mapped to it?
   - What is the current `ImplementationStatus` of the tenant's control?
   - Is there a newly introduced requirement that creates a compliance gap?
7. **Legal Matter Creation:** A `LegalMatter` of type `CHANGE_ASSESSMENT` is provisioned for each affected tenant with participant ACLs assigned to the tenant's Compliance Officer and Legal Counsel.
8. **Four-Eyes Impact Approval:** Legal Counsel reviews the delta and approves the remediation scope with Four-Eyes concurrence.
9. **Action Tracking:** Remediation tasks (policy revisions, technical control re-configuration, vendor contract updates) dispatched to owners.
10. **Closure Evidence:** Attestation and evidence artifacts uploaded to Evidence Hub; audit chain verified.
