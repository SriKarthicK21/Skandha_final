# SKANDA AI GUARDIAN — INCREMENT 4
## CRITICAL RBAC SECURITY CONTAINMENT (HR01)
### HR01 SC01 FINDING CLASSIFICATION CLARIFICATION

**Document Identifier:** `SKD-AIG-HR01-DOC-002`  
**Execution Reference:** `SKANDA-AIG-SC01-HR01`  
**Clarification Identifier:** `HR01-C-01`  
**Parent Directive:** `SKANDA-AIG-SC01-HR01 (v2)` Section 7 & Section 11  
**Operating Mode:** `MODE D (Governance & Authorization Verification – Read-Only)`  
**Classification:** Supplemental Technical Clarification & Threat Modeling  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (IMMUTABLE)  
**Execution Date:** `2026-11-25`  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Approval Status:** `PENDING_HUMAN_DECISION`  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. PURPOSE & CLARIFICATION CONTEXT

This document provides a supplemental technical clarification (`HR01-C-01`) regarding the finding classifications and status reporting in predecessor execution **SKANDA-AIG-SC01**.

In accordance with Section 7.1, the SC01 records are not rewritten; this document clarifies how fixed status values were constrained by directive schema and clearly bifurcates the **source defect axis** from the **exploitability axis**.

---

## 2. SEPARATION OF THE TWO RISK AXES

A core principle of security assurance is maintaining strict distinction between code-level defects and live runtime exploitability:

```mermaid
flowchart TD
    subgraph Axis 1: Source Code Defect [Axis 1: Code Implementation Defect]
        D1["server/rbac/permissions.ts:637"] -->|default branch| D2["return ROLES.GRC_ANALYST;"]
        D2 --> D3["CONFIRMED: Function inherits 24 perms (12 write)"]
    end

    subgraph Axis 2: Reachability & Exploitability [Axis 2: Threat Reachability]
        T1["External HTTP Request with Unknown JWT Role"] --> T2["server/middleware/authMiddleware.ts:404"]
        T2 -->|Primary Token Decode Filter| T3["Returns Empty Permissions [] (MITIGATED)"]
        
        T4["Internal Service Calls / Direct Call Sites"] --> T5["server/rbac/authorizationService.ts"]
        T5 -->|Direct Query to mapLegacyRoleToCanonical| T6["GRC_ANALYST Permissions Inherited (REACHABLE)"]
    end
```

1. **Axis 1 (Source Defect – CONFIRMED):**  
   The function `mapLegacyRoleToCanonical(role: string)` in `server/rbac/permissions.ts` contains an explicit fallback to `ROLES.GRC_ANALYST` in its switch default block (line 637). This is an unambiguous source code defect that violates the principle of fail-closed authorization.
2. **Axis 2 (Exploitability – CONDITIONALLY REACHABLE / NOT FULLY VERIFIED):**  
   Direct external exploitation via user JWT tokens is mitigated at the edge because `authMiddleware.ts:404` checks role validity and drops permissions for unrecognized roles. However, internal services, secondary API endpoints, and direct callers of `authorizationService.ts` query `mapLegacyRoleToCanonical` directly, making the defect **conditionally reachable** in internal service contexts.

---

## 3. NINE-DIMENSION EVIDENCE RE-VERIFICATION AT CURRENT HASHES

Every dimension specified in Section 7.2 of Directive v2 was re-evaluated against the active working tree at current file hashes:

| Dimension | Brief's Expected Classification | HR01 Empirical Verification | Basis & Evidence |
|---|---|---|---|
| **Source-Code Fallback** | `CONFIRMED` | **`CONFIRMED`** | Inspected `server/rbac/permissions.ts:637` (SHA-256: `F1257D15...`). Switch default explicitly returns `ROLES.GRC_ANALYST`. |
| **Unknown-Role Permission Inheritance** | `CONFIRMED AT FUNCTION LEVEL` | **`CONFIRMED AT FUNCTION LEVEL`** | Static trace confirms `ROLES.GRC_ANALYST` confers 24 permissions (12 read, 12 write/operational). |
| **Internal Service-Path Reachability** | `CONDITIONALLY REACHABLE` | **`CONDITIONALLY REACHABLE`** | Call site inventory identified 8 direct invocations in `server/rbac/authorizationService.ts` and 2 in `server/userManagementRoutes.ts`. |
| **Exploitability Under Real Conditions** | `NOT FULLY VERIFIED` | **`NOT FULLY VERIFIED`** | Primary auth token decode filter (`authMiddleware.ts:404`) blocks direct external privilege escalation on standard JWT routes. |
| **Frontend & Backend Asymmetry** | To determine | **`CONFIRMED ASYMMETRY`** | Frontend defaults to `EXECUTIVE_VIEWER` (`src/utils/rbacFrontend.ts:423`); backend defaults to `GRC_ANALYST` (`server/rbac/permissions.ts:637`). |
| **Production Account Impact** | `NOT VERIFIED` | **`NOT_VERIFIABLE`** | Authoritative database is unopened and unqueried; production role distribution requires owner-run audit. |
| **Database Impact** | `NOT VERIFIED` | **`NOT_VERIFIABLE`** | Authoritative database is immutable; zero migrations or queries executed. |
| **Remediation Status** | `NOT APPLIED` | **`NOT APPLIED`** | Hashes of all in-scope files identical to SC01. Zero source edits made. |
| **Regression Tests** | `NOT EXECUTED` | **`NOT EXECUTED`** | Tests not run under read-only assurance mode. |

---

## 4. RESOLUTION OF SC01 REPORTING CONSTRAINTS

In predecessor report SC01:
- The exact status line was: `RBAC_ROOT_CAUSE: NOT_CONFIRMED`.
- The accompanying qualifier line was: `RBAC_ROOT_CAUSE_QUALIFIER: NOT_ASSESSED_IN_THIS_EXECUTION (P0.3 status quoted as recorded: ROOT_CAUSE_CONFIRMED)`.
- **Clarification:** The value `NOT_CONFIRMED` was selected because SC01 branched to PATH B (Authorization Not Verified), which strictly prohibited executing root-cause testing or modifying test fixtures. SC01 accurately disclosed this in its qualifier line and did not contradict predecessor findings.
