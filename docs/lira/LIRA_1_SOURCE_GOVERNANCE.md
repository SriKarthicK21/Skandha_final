# SKANDA LIRA: SOURCE GOVERNANCE & VERIFICATION SPECIFICATION (v2)
## Stage LIRA-1A: Authoritative Source Registry, Trust Taxonomy & License Protection
**Document Reference:** `SKD-LIRA-1A-SOURCE-001`  
**Classification:** RESTRICTED — ENTERPRISE REGULATORY GOVERNANCE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Regulatory Intelligence Architect, Legal Technology Architect, Application Security Architect  
**Status:** **Implemented and verified**

---

### 1. Source Registry Architecture & Invariants

Legal certainty requires cryptographic and procedural provenance. LIRA operationalizes the principle:
$$\mathbf{A\ legal\ obligation\ is\ only\ as\ authoritative\ as\ its\ underlying\ verified\ source.}$$

#### Fundamental Invariants
1. **Trust is Never Inferred from URLs:** The presence of a `.gov` or `.gov.sg` domain does not automatically confer authoritative trust. Trust level is an explicit, verified attribute assigned through human review.
2. **Unofficial Sources Never Ground Obligations:** Blog posts, news articles, search engine summaries, legal marketing commentary, and raw AI outputs can **never** be registered as authoritative sources or ground a legal obligation.
3. **Zero Web Scraping in LIRA-1:** No unverified, automated web scrapers or autonomous web crawling spiders are built or executed. Sources enter the platform through manual registration or verified, authenticated publisher feeds.
4. **Three Distinct Verification Layers:**
   - **`SOURCE_CAPTURED`:** Metadata and raw publication payload ingested and quarantined; SHA-256 integrity hash recorded.
   - **`TEXT_VERIFIED`:** Canonical text, section numbering, and provision hierarchy reconciled against official gazette text by a qualified source reviewer.
   - **`LEGALLY_REVIEWED`:** Legal force, effective dates, commencement status, and statutory applicability validated by a licensed legal practitioner.

---

### 2. Source Trust Taxonomy

Every registered source is assigned an immutable trust level governing how its contents may be utilized across Skanda:

| Trust Level | Definition & Criteria | Qualified Verifiers | Permitted Downstream Use |
| :--- | :--- | :--- | :--- |
| **`AUTHORITATIVE`** | Official government gazettes, parliaments, statutory statutory regulators, judicial case registers. | Licensed Legal Counsel for the jurisdiction. | Grounds binding legal obligations; supports executive audit attestations. |
| **`OFFICIAL_SECONDARY`** | Official regulator guidance, explanatory memoranda, consultation papers, non-binding circulars. | Legal Counsel or Certified Compliance Officer. | Informs interpretation; grounds guidance controls; cannot assert binding statutory breach. |
| **`LICENSED_SECONDARY`** | Commercial legal databases (LexisNexis, Westlaw), approved legal commentary with commercial rights. | Legal Technology Specialist with proof of license. | Reference cross-referencing; interpretation aids. |
| **`INTERNAL_REFERENCE`** | Tenant internal corporate policies, customer contracts, legal opinions, board mandates. | Tenant Compliance Officer. | Tenant-scoped applicability and contract governance only. |
| **`UNVERIFIED`** | Newly ingested or proposed source in quarantine. | None (Default state). | Quarantined. Completely invisible to general users and AI retrieval. |

---

### 3. Authority Class Hierarchy

Instruments within LIRA are classified into seven strictly ordered authority tiers:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        STATUTORY AUTHORITY CLASS HIERARCHY                             │
├──────────────────────────────────┬─────────────────────────────────────────────────────┤
│ Authority Class                  │ Examples & Enforceability Scope                     │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ 1. BINDING_PRIMARY_LEGISLATION   │ Acts of Parliament, Enacted Statutes (e.g. DPDP Act │
│                                  │ 2023, UK DPA 2018). Legally supreme.                │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ 2. BINDING_SUBORDINATE_          │ Statutory Rules, Gazette Regulations, Orders in     │
│    LEGISLATION                   │ Council (e.g. DPDP Rules 2025). Legally binding.    │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ 3. BINDING_REGULATOR_DIRECTIONS  │ Mandatory Notices, Supervisory Directives, Circulars│
│                                  │ (e.g. MAS Notice 658, CERT-In Directions 2022).     │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ 4. NON_BINDING_GUIDANCE          │ Supervisory Guidelines, Advisory Notices, Codes of  │
│                                  │ Practice (e.g. MAS TRM Guidelines). Advisory only.  │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ 5. STANDARDS                     │ Technical specifications, consensus standards       │
│                                  │ (e.g. ISO/IEC 27001:2022, NIST CSF 2.0).           │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ 6. SECONDARY_ADVISORY            │ Consultation drafts, legal committee whitepapers.   │
├──────────────────────────────────┼─────────────────────────────────────────────────────┤
│ 7. JUDGMENTS                     │ Judicial precedents, Appellate Tribunal decisions.  │
└──────────────────────────────────┴─────────────────────────────────────────────────────┘
```

*Rule:* Authority class travels with every citation in the UI and API. Statements derived from guidance must explicitly state: *"This requirement represents non-binding regulatory guidance."*

---

### 4. Copyright, Licensing & Paraphrase Policy

LIRA adheres to the copyright protections established in UCME Phase 1:

1. **License Classes:**
   - `PUBLIC_DOMAIN`: Unrestricted official government gazette text; full text reproduction permitted.
   - `PERMITTED_COMMERCIAL`: Licensed texts with explicit redistribution rights.
   - `RESTRICTED_COMMERCIAL`: Proprietary standards (e.g., ISO, IEC). Strict prohibition against raw text reproduction.
   - `STATUTORY_PROTECTED`: Official text with restrictive copyright or territorial reproduction constraints.
2. **Paraphrase Mandate:**
   - Where a document is `RESTRICTED_COMMERCIAL` or `STATUTORY_PROTECTED`, Skanda stores only:
     a) Statutory provision identifiers and headings (`Section 4 / Rule 3`).
     b) Official citations and locator anchors.
     c) Independently authored paraphrase summaries.
   - Raw official text is set to `null` and redacted at the `DtoSerializer` layer (`X-Content-Redacted: true`) unless the tenant possesses a verified commercial license entitlement.

---

### 5. Quarantine & Governed Ingestion Pipeline

All incoming legal documents, gazette notifications, and source updates execute through a 5-step quarantine pipeline:

```mermaid
graph LR
    Upload["1. Ingestion / Upload"] --> FileSec["2. File Security & Magic Bytes"]
    FileSec --> Quarantine["3. Quarantine Store (UNVERIFIED)"]
    Quarantine --> SourceRev["4. Qualified Legal Verification"]
    SourceRev --> Release["5. Promotion to Active Catalogue"]
```

1. **Ingestion:** Payload received with publisher metadata, retrieval timestamp, and URL.
2. **File Security:** Evaluated against MIME sniffing, executable magic bytes, prototype pollution, formula injection, and virus scanning (transparent `NOT_SCANNED` reporting).
3. **Quarantine:** Stored in `cm_import_staged_records` with status `UNVERIFIED`. Completely inaccessible to tenant users, copilot queries, or AI indexing.
4. **Verification:** A qualified reviewer with verified jurisdiction credentials checks text fidelity against the official gazette publication.
5. **Release:** Approved via hash-bound Four-Eyes sign-off and committed to the active legal catalogue.
