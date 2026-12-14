# SKANDA LIRA: ENTERPRISE ARCHITECTURE DESIGN (v2)
## Stage LIRA-1A: Architectural Blueprint for Governed Legal & Regulatory Assurance
**Document Reference:** `SKD-LIRA-1A-ARCH-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC ARCHITECTURE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Legal Technology Architect, Enterprise GRC Architect, Regulatory Intelligence Architect, Application Security Architect  
**Status:** **Implemented and verified**

---

### 1. Architectural Mission & Clean Architecture Principles

LIRA (Legal Intelligence and Regulatory Assurance) is Skanda's governed legal and regulatory management plane. It provides a structured, auditable, jurisdiction-aware foundation for managing legal sources, provisions, interpretations, obligations, applicability, control relationships, and regulatory change, with **human legal review at every material decision**.

$$\mathbf{Legal\ Source \longrightarrow Source\ Verification \longrightarrow Document\ Registration \longrightarrow Provision\ Identification}$$
$$\mathbf{\longrightarrow Legal\ Interpretation \longrightarrow Applicability\ Assessment \longrightarrow Legal\ Review \longrightarrow Approved\ Obligation}$$
$$\mathbf{\longrightarrow Control\ Mapping \longrightarrow Implementation\ Tracking \longrightarrow Evidence\ \&\ Audit \longrightarrow Continuous\ Monitoring}$$

#### Architectural Invariants
1. **No Legal Advice:** Skanda is an enterprise SaaS platform that provides information management and workflow automation. It does not provide legal advice or declare an organization legally compliant. All user-facing views present formal legal disclaimers.
2. **Humans Decide; AI Assists:** AI assists with summarization, text extraction proposals, and draft generation. AI never publishes obligations, determines applicability, approves interpretations, sets privilege, creates control mappings, or declares compliance.
3. **Clean Architecture & Modular Monolith:** Implemented as cleanly bounded domain modules within the existing Express/TypeScript backend. No microservices. Zero parallel infrastructure: 100% reuse of the UCME mapping engine, UCME import pipeline, Evidence Hub, DurableAuditLedger, PolicyRegistry, RequestContext, UnitOfWork, DtoSerializer, and the shared AI Gateway.
4. **Zero Trust & Least Privilege:** Tenant isolation, resource-level authorization (RBAC + ABAC), need-to-know participant ACLs for legal matters, and complete existence-leak protection for restricted content.

---

### 2. Global Catalogue vs. Tenant Scope Architecture

LIRA strictly separates platform-level reference content from tenant-specific determinations across all data models, services, and APIs:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        SKANDA LIRA: DUAL-SCOPE ARCHITECTURE                            │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ GLOBAL PLATFORM CATALOGUE (tenant_id IS NULL)│ TENANT PRIVATE CONTEXT (tenant_id = UUID)   │
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Legal Sources & Source Versions        │ • Legal Matters & Confidentiality ACLs      │
│ • Registered Legal Documents             │ • Legal Privilege Designations (Claimed)    │
│ • Bitemporal Document Versions           │ • Tenant Legal Interpretations              │
│ • Granular Legal Provisions              │ • Applicability Questionnaires & Assessments│
│ • Typed Legal Relationship Graph         │ • Tenant Obligation Adoptions & Overrides   │
│ • Normalised Regulatory Obligations      │ • Obligation-to-Control Mappings (UCME)     │
│ • Hierarchical Jurisdictions & Bodies    │ • Legal Evidence Vault & Qualification Links│
│ • Authoritative Regulatory Authorities   │ • Per-Tenant Regulatory Change Impact       │
│ • Canonical Governance Policies          │ • User Professional Qualifications          │
└──────────────────────────────────────────┴─────────────────────────────────────────────┘
```

#### Multi-Tenant Invariant
- **Applicability is Tenant-Scoped:** Applicability is a property of a tenant's relationship to an obligation, **never** a field on the obligation itself. Global obligations remain immutable and universal.
- **Privileged Content is Strictly Tenant-Scoped:** Global catalogue content can never be marked as privileged. Privilege is a tenant legal determination.

---

### 3. Orthogonal Dimensions (Separation of Lifecycle States)

LIRA strictly rejects overloaded, composite status fields. The system maintains distinct, orthogonal dimensions, each with independent lifecycles, state machines, and audit histories:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        ORTHOGONAL GOVERNANCE DIMENSIONS                                │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Dimension                │ Supported Values & Domain Invariants                        │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 1. Source Verification   │ SOURCE_CAPTURED ──► TEXT_VERIFIED ──► LEGALLY_REVIEWED      │
│    Layer                 │ (Three distinct verification gates; never collapsed)        │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 2. Provision Effective-  │ PROPOSED ──► ENACTED ──► IN_FORCE ──► SUPERSEDED ──► REPEALED│
│    Date Status           │ (Provision-level valid time; never defaulted from document) │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 3. Instrument Legal      │ IN_FORCE, REPEALED, SUPERSEDED, PROPOSED_AMENDMENT          │
│    Status                │ (Derived exclusively from verified legal events, not typed) │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 4. Obligation Catalogue  │ DRAFT ──► UNDER_LEGAL_REVIEW ──► APPROVED ──► PUBLISHED     │
│    Lifecycle             │ ──► SUPERSEDED ──► RETIRED (Global catalogue state)         │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 5. Tenant Applicability  │ NOT_ASSESSED, POTENTIALLY_APPLICABLE, APPLICABLE,           │
│    Status                │ NOT_APPLICABLE, REQUIRES_LEGAL_REVIEW                       │
│                          │ (Never defaults to NOT_APPLICABLE on missing data)          │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 6. Mapping Governance    │ PROPOSED ──► UNDER_REVIEW ──► VALIDATED ──► REJECTED        │
│    Lifecycle             │ (100% reuse of UCME Four-Eyes mapping workflow)             │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 7. Matter Confidentiality│ INTERNAL, CONFIDENTIAL, RESTRICTED                          │
│    Classification        │ (Information security handling boundary)                    │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ 8. Matter Privilege      │ NOT_ASSESSED, NOT_PRIVILEGED, PRIVILEGED                    │
│    Designation           │ (Formal legal determination by verified legal professional) │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

---

### 4. Bitemporal Data Architecture & Point-in-Time Queries

To support regulatory audits, historical dispute reconstruction, and legal compliance defense, LIRA models all legal documents, provisions, and obligations bitemporally:

1. **Valid Time (System-Independent Legal Reality):**
   - `valid_from`: The exact date and time the provision or instrument took legal effect in the jurisdiction.
   - `valid_to`: The exact date and time the provision or instrument was repealed, superseded, or expired (`NULL` if currently in force).
2. **Transaction Time (Skanda Knowledge State):**
   - `recorded_at`: The exact transaction timestamp when Skanda recorded or ingested the record.
   - `superseded_at`: The exact transaction timestamp when Skanda recorded an amendment, correction, or retirement (`NULL` if currently active knowledge).

#### Query Capabilities
- **"As in force on Date $D$":**
  $$\text{WHERE } \text{valid\_from} \le D \text{ AND } (\text{valid\_to} > D \text{ OR } \text{valid\_to IS NULL})$$
- **"What we believed on Date $D$":**
  $$\text{WHERE } \text{recorded\_at} \le D \text{ AND } (\text{superseded\_at} > D \text{ OR } \text{superseded\_at IS NULL})$$

Records are append-only. Historical versions are never overwritten or hard-deleted.

---

### 5. Hierarchical Jurisdiction & Authority Model

Jurisdictions are modeled as a hierarchical directed acyclic graph (DAG) with time-bound relationships:

```mermaid
graph TD
    UN["United Nations / International"] --> EU["European Union (Supranational)"]
    UN --> IN["Republic of India (Federal)"]
    UN --> SG["Republic of Singapore (Unitary)"]
    UN --> US["United States of America (Federal)"]
    
    EU --> DE["Federal Republic of Germany (Member State)"]
    US --> US_CA["State of California (Sub-National)"]
    US --> US_NY["State of New York (Sub-National)"]
    
    IN --> DPDP_AUTH["Data Protection Board of India (DPBI)"]
    SG --> MAS["Monetary Authority of Singapore (MAS)"]
    SG --> PDPC["Personal Data Protection Commission (PDPC)"]
    EU --> EDPB["European Data Protection Board (EDPB)"]
```

#### Authority Classes
Instruments are classified into an authoritative legal hierarchy:
1. `BINDING_PRIMARY_LEGISLATION`: Acts of Parliament, Statutory Enactments.
2. `BINDING_SUBORDINATE_LEGISLATION`: Statutory Rules, Executive Orders, Decrees.
3. `BINDING_REGULATOR_DIRECTIONS`: Mandatory circulars, regulatory notices, supervisory requirements.
4. `NON_BINDING_GUIDANCE`: Regulatory guidelines, supervisory expectations, advisory letters.
5. `STANDARDS`: Industry standards, technical specifications (e.g. ISO, NIST).
6. `SECONDARY_ADVISORY`: Whitepapers, consultation drafts.
7. `JUDGMENTS`: Judicial rulings, appellate tribunal determinations.

*Rule:* Authority class is verified by a qualified human reviewer and never inferred from URLs or generated by AI.

---

### 6. Platform Service Reuse Architecture

LIRA does not duplicate foundational infrastructure. It composes directly onto Skanda's hardened platform services:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        LIRA SERVICE REUSE MAPPING                                      │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Platform Subsystem       │ Reused Capabilities in LIRA                                 │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ UCME Mapping Engine      │ • 6-relationship mapping model (`EQUIVALENT`, `DIRECT_...`)  │
│                          │ • Four-Eyes segregation (`proposed_by !== validated_by`)   │
│                          │ • Mathematical readiness engine (`ReadinessEngine.ts`)       │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ UCME Import Pipeline     │ • Staged validation, file security, formula escaping         │
│                          │ • Canonical JSON content hashing with NFKC normalization    │
│                          │ • Hash-bound, time-limited approvals (72h TTL)              │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Durable Audit Ledger     │ • SHA-256 cryptographic hash-chained audit logging          │
│                          │ • Tamper detection and before-UPDATE/DELETE abort triggers  │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ PolicyRegistry & Context │ • Server-authoritative `RequestContext` from verified JWT   │
│                          │ • RBAC + ABAC policy enforcement with fine-grained checks   │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ DtoSerializer            │ • License-aware content redaction (`X-Content-Redacted`)    │
│                          │ • Matter confidentiality & privilege field masking          │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ AI Gateway (SI-3B)       │ • Zero-egress FakeProvider (Mode P) during development      │
│                          │ • Prompt sanitization, canary tokens, and quota accounting  │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```
