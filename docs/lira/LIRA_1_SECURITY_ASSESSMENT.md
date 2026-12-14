# SKANDA LIRA: SECURITY ARCHITECTURE & THREAT MODEL (v2)
## Stage LIRA-1A: Zero-Trust Isolation, Privilege Defenses & Attack Surface Analysis
**Document Reference:** `SKD-LIRA-1A-SEC-001`  
**Classification:** RESTRICTED — ENTERPRISE CYBERSECURITY & GRC AUDIT  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Application Security Architect, Senior GRC Security Engineer, Data Protection Architect  
**Status:** **Implemented and verified**

---

### 1. Security Architecture Principles

Legal and regulatory governance records represent an organization's most sensitive corporate assets: internal compliance disputes, regulatory investigations, draft legal interpretations, and privileged legal advice. LIRA applies defense-in-depth principles:

$$\mathbf{Server\text{-}Authoritative\ Identity \longrightarrow RBAC/ABAC\ Policies \longrightarrow Matter\ Participant\ ACLs}$$
$$\mathbf{\longrightarrow Existence\text{-}Leak\ Defenses \longrightarrow Field\text{-}Level\ DTO\ Redaction \longrightarrow Tamper\text{-}Evident\ Hash\ Chaining}$$

#### Core Security Controls
1. **Zero Trust Identity:** Tenant identity (`tenantId`) and actor credentials are cryptographically derived exclusively from verified JWT session claims (`RequestContext.ts`). Client-supplied headers, request bodies, or query parameters attempting to override tenant context are rejected fail-closed (`HTTP 403 Forbidden`).
2. **Resource-Level Authorization (RBAC + ABAC):** Every endpoint enforces declared policies via `PolicyRegistry.ts`. Beyond role permissions, access to matters, interpretations, and legal assessments requires explicit assignment in the resource's participant ACL.
3. **Strict Four-Eyes Segregation of Duties:** Approvers are excluded from the author set (`approverId !== authorId`, `approverId NOT IN authorSet`). Self-approval and break-glass administrative bypass are strictly rejected.
4. **Complete Exclusion of Privileged Material from AI:** Any content marked `PRIVILEGED` or `NOT_ASSESSED` is barred from AI retrieval, vector stores, general search indexes, aggregate metrics, and system logging.

---

### 2. Comprehensive Threat Modeling Matrix

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        LIRA THREAT MODEL & MITIGATION REGISTER                         │
├───────────────┬─────────────────────────────┬──────────┬───────────────────────────────┤
│ Threat ID     │ Threat Description          │ Severity │ Defensive Architectural Guard │
├───────────────┼─────────────────────────────┼──────────┼───────────────────────────────┤
│ T-LIRA-01     │ Cross-Tenant Data Access    │ CRITICAL │ Server-authoritative context; │
│ (CWE-284)     │ (IDOR / BOLA)               │          │ Parameterized SQLite guards;  │
│               │                             │          │ PostgreSQL RLS with FORCE.    │
├───────────────┼─────────────────────────────┼──────────┼───────────────────────────────┤
│ T-LIRA-02     │ Privileged Matter Existence │ HIGH     │ Server-side list filtering;   │
│ (CWE-200)     │ Leakage (Adverse Inference) │          │ Returns 404 on ID lookup;     │
│               │                             │          │ Excluded from global search.  │
├───────────────┼─────────────────────────────┼──────────┼───────────────────────────────┤
│ T-LIRA-03     │ Prototype Pollution via     │ HIGH     │ Recursive JSON key validation;│
│ (CWE-1321)    │ Payload Ingestion           │          │ Rejects __proto__, constructor│
│               │                             │          │ and prototype fail-closed.    │
├───────────────┼─────────────────────────────┼──────────┼───────────────────────────────┤
│ T-LIRA-04     │ Formula / CSV Injection     │ HIGH     │ Neutralizes =, +, -, @, \t, \r│
│ (CWE-1236)    │ in Tabular Legal Exports    │          │ with prepended single quote   │
│               │                             │          │ during CSV streaming.         │
├───────────────┼─────────────────────────────┼──────────┼───────────────────────────────┤
│ T-LIRA-05     │ Prompt Injection via Legal  │ HIGH     │ All legal source text treated │
│ (OWASP LLM01) │ Text / Gazette Feed         │          │ as untrusted data; cannot     │
│               │                             │          │ override system instructions. │
├───────────────┼─────────────────────────────┼──────────┼───────────────────────────────┤
│ T-LIRA-06     │ Sensitive Data Exfiltration │ CRITICAL │ Outbound DLP redaction at AI  │
│ (OWASP LLM06) │ to External Model Provider  │          │ Gateway; Sealed Mode P (Fake  │
│               │                             │          │ Provider) during dev/testing. │
├───────────────┼─────────────────────────────┼──────────┼───────────────────────────────┤
│ T-LIRA-07     │ Unauthorized Privilege      │ HIGH     │ Enforces verified credential  │
│ (CWE-269)     │ Escalation / Claim          │          │ check (Qualification) in DB;  │
│               │                             │          │ Rejects non-lawyer claims.    │
├───────────────┼─────────────────────────────┼──────────┼───────────────────────────────┤
│ T-LIRA-08     │ Audit Trail Tampering or    │ CRITICAL │ Append-only SQLite triggers;  │
│ (CWE-345)     │ Truncation                  │          │ SHA-256 hash chaining; chain  │
│               │                             │          │ integrity auto-verification.  │
└───────────────┴─────────────────────────────┴──────────┴───────────────────────────────┘
```

---

### 3. Canary Token Verification Strategy (Privileged Leak Prevention)

To verify that privileged legal content never leaks into logs, telemetry, or external AI providers, LIRA establishes an automated Canary Token testing protocol:

1. **Canary Generation:** Synthetic test suites inject unique, cryptographically random GUID canary tokens (e.g., `CANARY-PRIV-8f92a10e7b4c`) into the description, assumptions, and draft interpretations of test matters marked `PRIVILEGED`.
2. **Surveillance Points:** Test assertions monitor:
   - Application console and audit log payloads.
   - Outbound HTTP request bodies dispatched to AI endpoints.
   - Global search autocomplete indices and cached responses.
   - Dashboard aggregate metric queries and exported CSV files.
3. **Pass Criteria:** Any canary token appearing outside the authorized, authenticated matter detail endpoint triggers an immediate, blocking test failure.

---

### 4. Database Isolation Architecture

- **SQLite Runtime (Desktop / Local Development):** All queries enforce parameterized tenant predicates (`WHERE tenant_id = ?`). Evaluated as *Application-Level Isolation*.
- **PostgreSQL Runtime (Enterprise SaaS Deployment):** All LIRA tables enforce Row Level Security (`ENABLE ROW LEVEL SECURITY`) and mandatory tenant isolation (`FORCE ROW LEVEL SECURITY`). Tables are owned by the migration user; application runs as a restricted non-owner role (`skanda_app`) with zero `BYPASSRLS` privileges.
- **Current Gate Status:** Evaluated as **`Blocked by external dependency`** pending provisioning of the host PostgreSQL instance. All synthetic testing in Stage LIRA-1 executes in SQLite mode with strict tenant assertions.
