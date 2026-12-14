# SKANDA UCME: GUIDED ONBOARDING & ORCHESTRATION SECURITY REVIEW
## Zero-Trust Architecture, Tenant Boundary Isolation & Segregation of Duties

**Document Reference:** `SKD-UCME-1E-SEC-001`  
**Classification:** RESTRICTED — ENTERPRISE SECURITY ARCHITECTURE  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Security Review & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Information Security Architect, Application Security Architect  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Executive Summary & Security Principles

In strict compliance with Section 10 of the UCME-1E Directive:
1. **Zero-Trust Identity Propagation:** Tenant identity, caller identity, and RBAC roles are derived **exclusively from server-side validated session tokens**. No client request header, query string, or JSON payload can specify or override `tenantId` or `actorId`.
2. **Insecure Direct Object Reference (IDOR) Immunity:** All entity queries (`profiles`, `adoptions`, `scopes`, `tasks`, `evidence`) enforce mandatory tenant predicates (`WHERE tenant_id = ?`). Cross-tenant lookup attempts return `HTTP 404 Not Found` (never 403) to prevent existence leakage.
3. **Data Classification & Privacy:** Free-text questionnaire answers and uploaded evidence artifacts are classified **`CONFIDENTIAL`**. They are encrypted in transit via TLS 1.3 and at rest via AES-256.
4. **PostgreSQL RLS Attestation:** Database-level Row-Level Security (RLS) is explicitly catalogued as **`UNVERIFIED / BLOCKED`** due to the lack of an active PostgreSQL cluster in the local environment. SQLite application-level filtering is never equated with database RLS.

---

### 2. Threat Modeling & Security Controls (STRIDE)

| Threat Category | Potential Attack Vector | Applied UCME-1E Countermeasure | Verification Mechanism |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Attacker injects `tenantId` in request body to access another tenant's roadmap | `TenantGuard` strips client-supplied tenant fields; extracts verified UUID from signed JWT session | Automated tenant-spoofing integration test (`tests/security/tenant-spoofing.test.ts`) |
| **Tampering** | User attempts formula injection (`=cmd|' /C calc'!A0`) in free-text assessment field | Input sanitizer neutralizes formula prefixes (`=`, `+`, `-`, `@`) with prepended single quote | Unit test suite asserting formula neutralization |
| **Repudiation** | User denies approving scope boundary or signing off on compliance task | All binding approvals require authenticated token and write SHA-256 hash-chained event to `cm_audit_log` | Audit chain verification test asserting tamper detection |
| **Information Disclosure** | Unauthorized assignee accesses sensitive evidence linked to a different task | Need-to-know access control: users can only retrieve evidence linked to tasks they are actively assigned to | Negative access control test asserting 404 on cross-task evidence reads |
| **Denial of Service** | Malicious client submits massive 500MB file or deeply nested JSON payload | Express body parser limit set to 2MB for JSON; file uploads capped at 25MB with magic-byte verification | Integration test verifying oversized payloads return 413 Payload Too Large |
| **Elevation of Privilege** | Task assignee attempts to approve own task (bypassing Four-Eyes) | Hard API assertion in `TaskLifecycleService`: `task.approverId !== task.assigneeId` | Negative unit test asserting self-approval raises HTTP 403 Forbidden |

---

### 3. Static Tenant Predicate Audit

To prevent accidental cross-tenant data leakage, all repository SQL queries are audited against a strict static pattern:
- **Mandatory WHERE Clause:** Every SQL `SELECT`, `UPDATE`, or `DELETE` targeting a tenant-owned table (`cm_onboarding_*`, `cm_tenant_*`, `cm_implementation_*`, `cm_task_*`) must contain an explicit `tenant_id = ?` parameter.
- **Global Table Protection:** Queries against global master catalogues (`cm_framework_versions`, `cm_requirements`, `cm_business_activities`, `cm_common_control_objectives`, `cm_question_bank`) are strictly read-only for tenant sessions (`tenant_id IS NULL`).

---

### 4. Segregation of Duties (SoD) Audit Trails

Every state transition involving Four-Eyes segregation records a cryptographically signed audit entry in `cm_audit_log`:

```json
{
  "eventId": "EVT-AUTH-2026-9941",
  "tenantId": "c94f0898-687b-4025-e865-882645b91b87",
  "eventType": "SCOPE_APPROVED",
  "actorId": "usr-auditor-42",
  "actorRole": "AUTHORIZED_APPROVER",
  "targetEntityId": "scope-iso27001-v1",
  "proposerId": "usr-lead-ciso",
  "sodVerified": true,
  "timestamp": "2026-11-18T15:45:00.000Z",
  "previousHash": "a89de070f61703e4a890bfba4487fc3e0a70c7bf4c4788afd528d1c33bb53a16",
  "currentHash": "d4e5f6a7b8c9..."
}
```
