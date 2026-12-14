# SKANDA LIRA: PLATFORM PREREQUISITE ASSESSMENT (PG-1 TO PG-6)
## Work Package WP-07 Deliverable — Stage LIRA-1B-0

**Document Reference:** `SKD-LIRA-1B-0-PREREQ-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC INFRASTRUCTURE & PLATFORM SECURITY  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1B-0]` (Executive Authorization and Execution Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Information Security Architect, Database Security Architect, Principal Enterprise Architect  
**Status:** **ASSESSMENT COMPLETE — GATES PG-1 & PG-4 BLOCKED**  
**Governing Directive:** LIRA-1B-0 Executive Authorization Directive (v2) §7  
**Canonical Register Reference:** `docs/lira/registers/LIRA-1_Prerequisite_Gate.csv`  

---

### 1. Executive Summary

Work Package **WP-07** assesses the operational status of the six foundational platform security controls (`PG-1` through `PG-6`) required before enterprise legal governance features can be activated. 

The assessment establishes that while application-level identity, tenant UUID canonicalization, tamper-evident audit logging, and governed mapping workflows are verified in code (`PG-3`, `PG-5`, `PG-6`), **the platform remains BLOCKED on two critical infrastructure dependencies**:
1. **PG-1 (PostgreSQL Database Tenant Isolation):** Blocked because no live PostgreSQL instance with an unprivileged non-owner runtime role exists in the local environment. SQLite application-level filtering is explicitly rejected as equivalent to database-level Row Level Security (RLS).
2. **PG-4 (Managed Encryption Keys):** Blocked because key derivation in `server/services/EnterpriseSecretsManager.ts:58` relies on a static string literal in source code under a `LOCAL_DEVELOPMENT` provider, rather than an enterprise KMS/HSM service.

In strict adherence to the LIRA Security Directive, **privileged document binary storage remains completely disabled** until PG-1 and PG-4 are cleared.

---

### 2. Platform Prerequisite Gate Summary Matrix

| Gate ID | Platform Control Prerequisite | Assessed Status | Accountable Owner Role | Blocks What | Clearing Evidence Required |
| :---: | :--- | :---: | :--- | :--- | :--- |
| **PG-1** | PostgreSQL Row-Level Security with FORCE and Non-Owner Role | **`BLOCKED`** | Principal Database Security Architect (`UNASSIGNED: owner to nominate`) | Any real tenant legal data; DB-level isolation claims | Automated CI execution connecting to target PostgreSQL as unprivileged non-owner role asserting not superuser, no `BYPASSRLS`, and passing cross-tenant negative isolation tests. |
| **PG-2** | Trusted Actor Identity Propagation & Server-Side Actor Typing | **`PARTIALLY_VERIFIED`** | Principal Identity Architect (`UNASSIGNED: owner to nominate`) | Attributable legal approvals; Segregation of Duties (SoD) | Unit tests verifying `RequestContext.actor` populates immutable `actor_type` (`HUMAN`, `SYSTEM`, `AI`) and step-up challenge for legal sign-offs. |
| **PG-3** | Canonical Tenant UUIDs (RFC 4122) across Schema and Tokens | **`VERIFIED`** | Senior Backend Engineer (`UNASSIGNED: owner to nominate`) | Cross-store joins and PostgreSQL RLS policies | Verified in migrations 015/016 schema DDL (`tenant_id TEXT NOT NULL` with UUID checks) and `TenantGuard.ts`. |
| **PG-4** | Managed Encryption Keys (KMS/HSM) for Privileged Custody | **`BLOCKED`** | Chief Information Security Officer (`UNASSIGNED: owner to nominate`) | Privileged document binary storage and crypto-erase | Integration of cloud KMS provider (AWS KMS, GCP Cloud KMS, Azure Key Vault, or Vault); removal of static literals; KMS wrap/unwrap and key rotation tests. |
| **PG-5** | Tamper-Evident Audit for LIRA Records (`cm_audit_log`) | **`VERIFIED`** | Enterprise Audit Lead (`UNASSIGNED: owner to nominate`) | Audit claims beyond append-only application design | Verified in UCME-1C `DurableAuditLedger` with SHA-256 hash-chaining and immutability triggers. |
| **PG-6** | Governed Mapping Lifecycle & Segregation of Duties | **`VERIFIED`** | Principal GRC Architect (`UNASSIGNED: owner to nominate`) | Any LIRA obligation-to-control mapping writes | Verified in UCME-1C `controlMappingRepository` Four-Eyes mapping gateway with 376 passing test assertions. |

---

### 3. Detailed Forensic Assessment by Prerequisite

#### 3.1 PG-1: PostgreSQL Database Tenant Isolation
- **Prerequisite Condition:** PostgreSQL Row-Level Security (RLS) enabled and forced (`FORCE ROW LEVEL SECURITY`) on all tenant tables; application connects via an unprivileged non-owner runtime role; role is verified `NOT SUPERUSER` and does not hold `BYPASSRLS`; cross-tenant read/write attempts fail with SQL error; `TRUNCATE` and trigger disabling are prohibited.
- **Current Technical Reality:**
  - The local development environment operates on SQLite (`data/skanda.sqlite`).
  - While PostgreSQL migration scripts (`server/db/migrations/013_control_mapping_engine.sql` through `016_ucme_library_and_import_governance.sql`) contain RLS DDL (`ENABLE ROW LEVEL SECURITY`, `CREATE POLICY`), they are static SQL files that have not been executed against a live PostgreSQL cluster in this environment.
  - Port 5432 network probe timed out (`ETIMEDOUT`), confirming no active local PostgreSQL instance is reachable.
  - Per Section 7 of the directive, SQLite application-level filtering (`WHERE tenant_id = ?`) cannot be certified as equivalent to database-level RLS.
- **Assessed Status:** **`BLOCKED`** (by external infrastructure dependency).
- **Impact on LIRA:** Real tenant legal data cannot be stored. Development and testing must proceed strictly under the synthetic test data protocol ("Synthland").
- **Accountable Owner:** Principal Database Security Architect (`UNASSIGNED: owner to nominate`).

---

#### 3.2 PG-2: Trusted Actor Identity Propagation & Server-Side Actor Typing
- **Prerequisite Condition:** Actor identity is resolved exclusively server-side from signed JWT sessions; actor type (`HUMAN`, `SYSTEM`, `AI`) is captured in `RequestContext`; client headers and body parameters attempting to spoof actor identity are stripped; step-up authentication is available for approval actions.
- **Current Technical Reality:**
  - Token identity validation and session revocation are implemented via `server/services/AuthSessionService.ts`.
  - Identity headers are stripped by `server/lib/tenantGuard.ts`.
  - However, explicit `actor_type` taxonomy (`HUMAN`, `SYSTEM`, `AI`) is not yet formalized across all Express request handlers, and cryptographic step-up verification is not yet wired to legal approval endpoints.
- **Assessed Status:** **`PARTIALLY_VERIFIED`**.
- **Impact on LIRA:** Legal approvals cannot be certified as fully attributable under strict non-repudiation standards until LIRA-1B RBAC is implemented.
- **Accountable Owner:** Principal Identity Architect (`UNASSIGNED: owner to nominate`).

---

#### 3.3 PG-3: Canonical Tenant UUIDs (RFC 4122)
- **Prerequisite Condition:** Every multi-tenant table uses a standard UUID (RFC 4122) primary or partition key; tenant tokens carry canonical UUIDs; token-to-database foreign key joins operate without translation or casting heuristics.
- **Current Technical Reality:**
  - Verified across Migrations 015 and 016: all `cm_` tables enforce `tenant_id TEXT NOT NULL` with UUID length/format constraints.
  - `server/lib/tenantGuard.ts` enforces RFC 4122 UUID validation (`/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i`).
- **Assessed Status:** **`VERIFIED`**.
- **Impact on LIRA:** Schema foundation is fully prepared for multi-tenant isolation and joins.
- **Accountable Owner:** Senior Backend Engineer (`UNASSIGNED: owner to nominate`).

---

#### 3.4 PG-4: Managed Encryption Keys (KMS/HSM) for Privileged Document Custody
- **Prerequisite Condition:** Enterprise key management service (AWS KMS, GCP Cloud KMS, Azure Key Vault, or HashiCorp Vault) provides master key encryption; data encryption keys (DEKs) are generated and wrapped via KMS APIs; master keys never exist in plaintext in application memory or code; keys are rotatable and audited; platform startup fails if KMS is unreachable.
- **Current Technical Reality:**
  - Forensic inspection of `server/services/EnterpriseSecretsManager.ts:58` reveals that the `LOCAL_DEVELOPMENT` provider derives its master key via `crypto.createHash().update('...')` using a **hardcoded static string literal in source code**.
  - No enterprise KMS or HSM SDK is active.
  - Platform decision `D9 / O-3` formally deferred enterprise KMS selection.
- **Assessed Status:** **`BLOCKED`** (by external dependency: KMS selection and infrastructure provisioning).
- **Impact on LIRA:** **Privileged document binary custody is completely barred.** LIRA is restricted to storing matter metadata and external pointers only. Binary document upload routes will be locked down until PG-4 is cleared.
- **Accountable Owner:** Chief Information Security Officer (`UNASSIGNED: owner to nominate`).

---

#### 3.5 PG-5: Tamper-Evident Audit for LIRA Records
- **Prerequisite Condition:** Append-only audit log with SHA-256 cryptographic hash-chaining; database triggers or permissions prevent `UPDATE`, `DELETE`, or `TRUNCATE` operations; audit log verification routine validates chain integrity on demand.
- **Current Technical Reality:**
  - Verified in UCME-1C: `server/services/controlMapping/DurableAuditLedger.ts` maintains cryptographic SHA-256 hash chains across all audit events.
  - Database schema enforces immutable audit triggers on `cm_audit_log`.
- **Assessed Status:** **`VERIFIED`**.
- **Impact on LIRA:** Audit foundation is fully certified to record LIRA governance events.
- **Accountable Owner:** Enterprise Audit Lead (`UNASSIGNED: owner to nominate`).

---

#### 3.6 PG-6: Governed Mapping Lifecycle & Segregation of Duties
- **Prerequisite Condition:** Four-Eyes review gateway gates all requirement-to-control mapping writes; state machine enforces `SUGGESTED` -> `PENDING_REVIEW` -> `APPROVED` / `REJECTED`; author exclusion prevents self-approval; legacy un-governed write paths are retired.
- **Current Technical Reality:**
  - Verified in UCME-1C: `controlMappingRepository.ts` and `governedControlMappingService.ts` enforce Four-Eyes review and immutable state transitions.
  - All 376 UCME regression assertions pass.
- **Assessed Status:** **`VERIFIED`**.
- **Impact on LIRA:** Governed mapping gateway is ready to receive LIRA obligation-to-control mapping candidates in Sub-Stage LIRA-1G.
- **Accountable Owner:** Principal GRC Architect (`UNASSIGNED: owner to nominate`).

---

### 4. Infrastructure Approval Asks for Executive Sponsor

To unblock the two blocked platform prerequisites, the following discrete infrastructure approvals are submitted to the Executive Sponsor in the Authorization Pack:
1. **`AUTH-07` (PostgreSQL Validation Cluster):** Authorize access to, or provisioning of, a disposable staging PostgreSQL 16+ instance configured with a non-owner runtime role to enable live validation of PG-1 RLS policies.
2. **`AUTH-08` (Enterprise Key Management Direction):** Select and authorize the enterprise KMS provider strategy (e.g. AWS KMS, GCP Cloud KMS, or HashiCorp Vault) to resolve platform decision D9 and clear PG-4.
