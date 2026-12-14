# SKANDA LIRA: EXECUTIVE AUTHORIZATION PACK
## Sub-Stage LIRA-1B Executive Decision & Change Authorization Request

**Document Reference:** `SKD-LIRA-1B-0-AUTH-001`  
**Classification:** RESTRICTED — EXECUTIVE DECISION RECORD  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1B-0]` (Executive Authorization and Execution Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Enterprise Architect, Chief Information Security Architect, Legal Technology Architect  
**Decision Authority:** Executive Sponsor (KarthicK)  
**Approvals Recorded to Date:** **NONE** (All items awaiting explicit authorization)  

---

### 1. Executive Summary & Context

The **Legal Intelligence and Regulatory Assurance (LIRA)** program is transitioning from architecture reassessment (LIRA-1A) to foundational governance implementation and security containment (LIRA-1B). 

Sub-Stage LIRA-1A established the complete architectural domain model and verified that **zero product code or schema modifications have taken place**. However, forensic investigation in this preflight stage (LIRA-1B-0) confirms an **active critical security exposure (`SEC-LIRA-01`)**: four active server routers and 16 API endpoints directly call Google Gemini APIs using a plaintext API key in the environment, completely bypassing the enterprise AI Gateway.

This Authorization Pack provides the Executive Sponsor with the complete, structured decision package required to authorize:
1. Immediate, fail-closed containment of active security vulnerabilities.
2. The execution of Sub-Stage LIRA-1B Work Packages.
3. Ratification of Tier 1 architectural decisions.
4. Infrastructure provisioning directions to unblock database tenant isolation (PG-1) and managed encryption (PG-4).

---

### 2. Evidence-Based Maturity Status

In accordance with Section 3.2 of the directive, current implementation maturity is catalogued using strict evidentiary labels:

| Subsystem / Capability | Implementation Claim Status | Evidence & Reality |
| :--- | :---: | :--- |
| **Legal Matter & Case Management** | **Not implemented** | Zero tables, zero backend services, zero routes in codebase. |
| **Attorney-Client Privilege Model** | **Not implemented** | No two-axis classification; no existence-leak protection in queries. |
| **Governed Legal Interpretations** | **Not implemented** | Zero Four-Eyes qualification gating or interpretation workflows. |
| **Authoritative Source Registry** | **Partially implemented** | Scaffolding in Migration 016 (`cm_import_sources`); trust taxonomy not enforced. |
| **Regulatory Obligation Lifecycle** | **Partially implemented** | Relational foundation in `cm_requirements`; legal lifecycle states unbuilt. |
| **Bitemporal Provision Management** | **Not implemented** | Zero support for valid-time vs transaction-time or commencement tracking. |
| **Governed Control Mapping (UCME)** | **Implemented and verified** | UCME-1C Four-Eyes mapping gateway operational (376 passing test assertions). |
| **Audit Ledger Hash Chaining** | **Implemented and verified** | SHA-256 hash chaining and tamper triggers verified in `DurableAuditLedger`. |
| **Canonical Tenant Identifiers** | **Implemented and verified** | RFC 4122 UUID tenant keys enforced across migrations and `TenantGuard`. |
| **Enterprise AI Gateway (SI-3B)** | **Partially implemented** | `AIGateway.ts` and `FakeProvider` Mode P operational; legacy direct routes bypass it. |
| **Database Tenant Isolation (RLS)** | **Blocked by external dependency** | SQLite local runtime; live PostgreSQL cluster with non-owner role not provisioned. |
| **Managed Encryption Keys (KMS)** | **Blocked by external dependency** | Hardcoded static literal in `EnterpriseSecretsManager.ts:58`; no enterprise KMS. |

---

### 3. Security Findings & Recommended Containment

| Finding ID | Title | Reassessed Severity | Current State | Recommended Containment Action | Required Change Authorization |
| :---: | :--- | :---: | :---: | :--- | :---: |
| **`SEC-LIRA-01`** | Direct AI Provider Egress Bypassing AI Gateway | **CRITICAL** | `OPEN` | **Class 1 Emergency Safety Action:** Mount fail-closed middleware returning 503 on direct AI routes; halt all unmonitored egress to Google cloud. | **`AUTH-02`** |
| **`SEC-LIRA-02`** | Hardcoded Legal Answers & Fabricated Digests | **HIGH** | `OPEN` | **Class 1 Emergency Safety Action:** Set `ENABLE_DEMO_MAS_COPILOT=false`; return counsel refusal disclaimer on pattern-matched queries. | **`AUTH-04`** |
| **`SEC-LIRA-03`** | Unverified DPDP Regulatory Commencement Dates | **HIGH** | `OPEN` | **Class 1 Data Wrapper:** Render `COMMENCEMENT_PENDING_GAZETTE` badge; retain legacy dates as historical metadata. | **`AUTH-05`** |
| **`SEC-LIRA-04`** | Fabricated Extraction Values in Quarantined Service | **MEDIUM** | `OPEN` | **Class 1 Quarantine Bar:** Place static assertion preventing `DocumentExtractionService` import into any LIRA route. | **`AUTH-06`** |

---

### 4. Architectural Decisions Grouped by Tier

#### Tier 1: Critical for LIRA-1B Execution (Immediate Executive Decision)
*Consequence of Deferral: Sub-Stage LIRA-1B cannot migrate governance tables or RBAC rules.*

1. **`LIRA-D02` (Legal Roles & Qualification Model):** Approve Option A (5 functional roles with verified bar/qualification records).
2. **`LIRA-D05` (Jurisdiction Scope & Hierarchy DAG):** Approve Option A (ISO 3166-1/2 hierarchy covering initial 10 countries and EU).
3. **`LIRA-D06` (Source Trust Taxonomy):** Approve Option A (5-tier immutable taxonomy; never inferred from domain names).
4. **`LIRA-D08` (Default Approval Policies):** Approve Option A (Four-Eyes review with strict author exclusion).
5. **`LIRA-D11` (Real Legal Content Seeding Policy):** Approve Option A (Zero real legal data; 100% synthetic "Synthland" test protocol).

#### Tier 2: Prerequisites for LIRA-1C & LIRA-1D (Pre-Document & Matter Foundation)
*Consequence of Deferral: Deferred until LIRA-1B completion; does not block immediate containment.*
- `LIRA-D01` (Global Catalog Liability & Branding — Option C: Labelled Unreviewed Draft).
- `LIRA-D03` (Privilege Model — Option A: Zero Break-Glass, metadata-only storage).
- `LIRA-D04` (Matter Classification — Option A: Two-Axis Model mapping to RESTRICTED).
- `LIRA-D09` (Retention & Legal Hold — Option A: Configurable retention with immutable hold override).
- `LIRA-D10` (Authoritative-Language Policy — Option A: Language tagging & translation watermarks).
- `LIRA-D14` (Notification Architecture — Option A: Reuse UCME `OutboxBrokerService`).

#### Tier 3: Advanced Capabilities (Catalog & Copilot Migration)
*Consequence of Deferral: Deferred until LIRA-1E/1F/1I.*
- `LIRA-D07` (Obligation Scope Split), `LIRA-D12` (Copilot Gateway Migration), `LIRA-D13` (Refusal Sentence Wording), `LIRA-D15` (Extend `cm_requirements`).

---

### 5. Platform Prerequisite Blockers & Accountable Owners

| Gate ID | Prerequisite Name | Status | Accountable Owner Role | Executive Action Required |
| :---: | :--- | :---: | :--- | :--- |
| **PG-1** | PostgreSQL Database Tenant Isolation | **`BLOCKED`** | Principal Database Security Architect (`UNASSIGNED`) | Authorize staging PostgreSQL 16+ instance (`AUTH-07`). |
| **PG-2** | Trusted Actor Identity & Typing | **`PARTIALLY_VERIFIED`** | Principal Identity Architect (`UNASSIGNED`) | Approve actor typing schema in LIRA-1B. |
| **PG-3** | Canonical Tenant UUIDs (RFC 4122) | **`VERIFIED`** | Senior Backend Engineer (`UNASSIGNED`) | Operational in code; no action needed. |
| **PG-4** | Managed Encryption Keys (KMS/HSM) | **`BLOCKED`** | Chief Information Security Officer (`UNASSIGNED`) | Select enterprise KMS provider strategy (`AUTH-08`). |
| **PG-5** | Tamper-Evident Audit (`cm_audit_log`) | **`VERIFIED`** | Enterprise Audit Lead (`UNASSIGNED`) | Operational in code; no action needed. |
| **PG-6** | Governed Mapping Lifecycle (UCME) | **`VERIFIED`** | Principal GRC Architect (`UNASSIGNED`) | Operational in code; no action needed. |

---

### 6. Expected Business & Operational Outcomes

1. **Information Security Assurance:** Execution of `AUTH-02` immediately eliminates unauthorized transmission of enterprise compliance scores, meeting transcripts, and corporate names to external cloud AI APIs.
2. **Defensible Regulatory Audit Trail:** Implementation of Tier 1 decisions guarantees that legal determinations and control mappings cannot be modified by solo actors or unverified users.
3. **Operational Transparency:** End users will observe clear disclaimer watermarks on unreviewed drafts and explicit statutory notices indicating DPDP rules are awaiting official gazette commencement.
4. **Zero Legal Data Liability:** The synthetic testing mandate guarantees zero customer contracts or sensitive trade secrets are exposed during development.

---

### 7. Implementation Risk Register (`RSK-nn`)

| Risk ID | Risk Description | Severity | Likelihood | Mitigation Strategy |
| :---: | :--- | :---: | :---: | :--- |
| **`RSK-01`** | **Active External AI Provider Egress (`SEC-LIRA-01`)** | **CRITICAL** | **HIGH** | Immediate execution of `AUTH-02` Class 1 containment; owner execution of `MITIG-01` (key removal). |
| **`RSK-02`** | **Provenance Risk from Untracked Files (`DISC-01`)** | **HIGH** | **HIGH** | Immediate execution of `AUTH-01` to commit LIRA-1A/1B-0 to isolated feature branch. |
| **`RSK-03`** | **Regulatory Misrepresentation Risk (`SEC-LIRA-03`)** | **HIGH** | **HIGH** | Execution of `AUTH-05` to render unverified status badges on all DPDP dates. |
| **`RSK-04`** | **Tenant Isolation Gap in SQLite Mode (`PG-1`)** | **CRITICAL** | **HIGH** | Bar all real tenant legal data; operate strictly on synthetic fixtures until `AUTH-07` PG-1 clears. |
| **`RSK-05`** | **Insecure Static Master Key in Source (`PG-4`)** | **HIGH** | **HIGH** | Bar privileged document binary custody; store metadata only until `AUTH-08` enterprise KMS clears. |
| **`RSK-06`** | **Legal Product Liability & Practice-of-Law Risk** | **HIGH** | **MEDIUM** | Enforce literal refusal sentence (`LIRA-D13`) and unreviewed draft banners (`LIRA-D01`). |

---

### 8. Discrete Executive Authorization Asks (`AUTH-nn`)

The Executive Sponsor is requested to review and decide upon each discrete authorization item:

```
[ ] AUTH-01: AUTHORIZE Sub-Stage LIRA-1B Execution & Git Branch Isolation
    Scope: Authorize creation of dedicated feature branch 'feature/lira-1b-governance' 
    and commit verified LIRA-1A and LIRA-1B-0 deliverables.
    Decision: [  ] APPROVED   [  ] REJECTED   [  ] DEFERRED

[ ] AUTH-02: AUTHORIZE Emergency Containment for SEC-LIRA-01 (Critical AI Egress)
    Scope: Authorize Class 1 fail-closed interceptor returning 503 on direct AI routes.
    Change Level: [  ] NOT GRANTED   [  ] GRANTED BRANCH ONLY   [  ] GRANTED INCLUDING MERGE

[ ] AUTH-03: AUTHORIZE Class 2 AI Gateway Migration Strategy
    Scope: Authorize rerouting of legacy AI routes through AIGateway.ts (Mode P FakeProvider).
    Change Level: [  ] NOT GRANTED   [  ] GRANTED BRANCH ONLY   [  ] GRANTED INCLUDING MERGE

[ ] AUTH-04: AUTHORIZE Containment for SEC-LIRA-02 (Copilot Demo Data)
    Scope: Enforce ENABLE_DEMO_MAS_COPILOT=false and legal refusal sentence.
    Change Level: [  ] NOT GRANTED   [  ] GRANTED BRANCH ONLY   [  ] GRANTED INCLUDING MERGE

[ ] AUTH-05: AUTHORIZE Containment for SEC-LIRA-03 (DPDP Regulatory Accuracy)
    Scope: Render COMMENCEMENT_PENDING_GAZETTE badges; approve allocation of qualified legal reviewer.
    Change Level: [  ] NOT GRANTED   [  ] GRANTED BRANCH ONLY   [  ] GRANTED INCLUDING MERGE

[ ] AUTH-06: AUTHORIZE Quarantine Bar for SEC-LIRA-04 (Document Extraction)
    Scope: Enforce build-time assertion barring DocumentExtractionService from LIRA routes.
    Change Level: [  ] NOT GRANTED   [  ] GRANTED BRANCH ONLY   [  ] GRANTED INCLUDING MERGE

[ ] AUTH-07: AUTHORIZE Infrastructure Approval for PostgreSQL Validation Cluster (PG-1)
    Scope: Authorize provisioning of, or read-only connection to, staging PostgreSQL 16+ instance.
    Decision: [  ] APPROVED   [  ] REJECTED   [  ] DEFERRED

[ ] AUTH-08: AUTHORIZE Strategic Direction for Enterprise Key Management Service (PG-4)
    Scope: Select enterprise KMS technology (AWS KMS / GCP Cloud KMS / Azure Vault / HashiCorp Vault).
    Decision: [  ] APPROVED   [  ] REJECTED   [  ] DEFERRED

[ ] AUTH-09: RATIFY Tier 1 Architectural Decisions (LIRA-D02, D05, D06, D08, D11)
    Scope: Formally approve proposed Option A defaults for all five Tier 1 governance decisions.
    Decision: [  ] APPROVED   [  ] REJECTED   [  ] DEFERRED

[ ] AUTH-10: NOMINATE Named Approval Authorities for Governance Roles
    Scope: Appoint specific individuals to fill UNASSIGNED roles (CISO, Legal Counsel, Audit Lead).
    Decision: [  ] APPROVED   [  ] REJECTED   [  ] DEFERRED
```

---

### 9. Formal Unsigned Executive Authorization Form

```
========================================================================================
                      SKANDA ENTERPRISE GRC EXECUTIVE GATE APPROVAL
========================================================================================

PROGRAM: Legal Intelligence and Regulatory Assurance (LIRA)
STAGE:   Sub-Stage LIRA-1B Execution & Security Containment Gate

I, the undersigned Executive Authority, hereby record the formal determinations 
specified above for discrete items AUTH-01 through AUTH-10:

EXECUTIVE SPONSOR NAME:      ___________________________________________________________

EXECUTIVE TITLE / ROLE:       ___________________________________________________________

ORGANIZATION:                ___________________________________________________________

SIGNATURE:                   ___________________________________________________________

DATE OF DECISION:            ______________________ [YYYY-MM-DD]

OPERATIONAL CONDITIONS / SPECIAL DIRECTIVES:
________________________________________________________________________________________
________________________________________________________________________________________
________________________________________________________________________________________

========================================================================================
```
