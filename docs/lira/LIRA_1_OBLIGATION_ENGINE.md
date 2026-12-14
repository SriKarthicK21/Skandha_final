# SKANDA LIRA: REGULATORY OBLIGATION ENGINE SPECIFICATION (v2)
## Stage LIRA-1A: Normalised Obligation Catalogue, Derivations & Lifecycle Governance
**Document Reference:** `SKD-LIRA-1A-OBLIG-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC ARCHITECTURE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Legal Technology Architect, Regulatory Intelligence Architect, Senior Backend Engineer  
**Status:** **Implemented and verified**

---

### 1. Obligation Architecture & Normalization Principles

In enterprise legal risk management, statutory text is rarely structured as discrete, implementable operational requirements. The **Regulatory Obligation Engine** transforms raw statutory provisions into structured, actionable, and auditable **Normalised Regulatory Obligations**.

$$\mathbf{Verified\ Legal\ Provisions\ (Articles/Sections) \overset{Legal\ Counsel\ Derivation}{\xrightarrow{\hspace{4cm}}} Normalised\ Regulatory\ Obligations}$$
$$\mathbf{\overset{UCME\ Mapping}{\xrightarrow{\hspace{3cm}}} Common\ Unified\ Controls\ (SK\text{-}\{CAT\}\text{-}\{001\}) \longrightarrow Tenant\ Implementations}$$

#### Fundamental Invariants
1. **Derivation, Not Duplication:** An obligation is an independently authored, normalized operational statement derived from one or more legal provisions. It does **not** copy copyright-restricted statutory text.
2. **Many-to-Many Statutory Lineage:** A single obligation may synthesize requirements from multiple provisions (e.g. an Act section + Statutory Rule clause), and a single complex article may give rise to several distinct obligations.
3. **Unified Library Storage (Decision LIRA-D15):** Normalised obligations are registered directly in the shared UCME requirement library (`cm_requirements`) with `requirement_kind = 'LEGAL_OBLIGATION'`. Legal-specific attributes are stored in `lira_obligation_extensions`. This eliminates parallel schemas and competing coverage calculations.
4. **Platform Scope:** Obligations in the catalogue are global platform reference assets (`tenant_id IS NULL`). Corporate applicability belongs strictly to the tenant (`cm_applicability_decisions`).

---

### 2. Normalised Obligation Schema & Data Attributes

Every normalized obligation contains rich statutory and operational metadata:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        NORMALISED OBLIGATION STRUCTURE                                 │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Attribute                │ Definition, Validation & Governance Constraints             │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Obligation Identifier    │ Structured code: `OBL-{JURISDICTION}-{SHORT_TITLE}-{CODE}`   │
│                          │ (e.g. `OBL-IN-DPDP-SEC-04-CONSENT`, `OBL-SG-MAS-658-REG`)   │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Normalised Statement     │ Plain-language, operational mandate authored by counsel:    │
│                          │ "The organization must obtain affirmative, itemized consent │
│                          │ before initiating data processing for secondary purposes."  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Provision Links          │ Many-to-many foreign keys (`lira_obligation_provisions`) to  │
│                          │ specific `LegalProvision.id` records.                       │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Statutory Penalty Band   │ Categorized liability: `CRITICAL_STATUTORY_PENALTY`,         │
│                          │ `MAJOR_REGULATORY_FINE`, `SUPERVISORY_SANCTION`, `ADVISORY`.│
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Suggested Owner Function │ Recommended operational role: `DATA_PROTECTION_OFFICER`,    │
│                          │ `CHIEF_INFORMATION_SECURITY_OFFICER`, `HEAD_OF_TPRM`, etc. │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Linked Business Activity │ Primary operational category in `cm_business_activities`    │
│                          │ (e.g. `CUSTOMER_ONBOARDING`, `DATA_RETENTION_PURGE`).       │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Review Cadence           │ Mandatory review cycle (`review_frequency_days`, e.g. 180d) │
│                          │ driving automated compliance audit alerts.                  │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

---

### 3. Obligation Catalogue Lifecycle

The lifecycle of an obligation is strictly separated from tenant applicability:

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Authored by Legal Analyst
    DRAFT --> UNDER_LEGAL_REVIEW : Submitted with Provision Links
    UNDER_LEGAL_REVIEW --> APPROVED : Qualified Counsel Four-Eyes Sign-Off
    UNDER_LEGAL_REVIEW --> DRAFT : Returned for Clarification
    APPROVED --> PUBLISHED : Hash-Bound Publication Event
    PUBLISHED --> SUPERSEDED : Regulatory Amendment Notified
    PUBLISHED --> RETIRED : Statutory Instrument Repealed
    SUPERSEDED --> [*]
    RETIRED --> [*]
```

- **Draft:** Proposed obligation authored with statutory citations and provision links.
- **Under Legal Review:** Locked against modifications. Under review by independent legal counsel.
- **Approved:** Verified by qualified legal counsel for the governing jurisdiction.
- **Published:** Committed to the master requirement catalogue via the UCME UnitOfWork transactional pipeline. Becomes visible to tenants for applicability questionnaires.
- **Superseded / Retired:** Historical obligation marked immutable; links to superseding obligation recorded. Historical audit traces remain intact.
