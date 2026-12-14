# SKANDA UCME: REST API ENDPOINT COVERAGE MATRIX
## Phase 1 Stage UCME-1C: Backend Domain Services & REST API Specification
**Document Identifier:** `SKANDA-UCME-1C-ECM-001`  
**Date:** 2026-11-18  
**Author:** Enterprise SaaS API Architect, Principal Backend Engineer, Application Security Architect  
**Status:** **VERIFIED & OPERATIONAL**

---

### 1. Executive Summary

This matrix documents the complete REST API surface implemented for Stage UCME-1C of the Unified Control Mapping Engine (UCME). The API is mounted under `/api/v1/control-mapping` (and aliased to `/api/control-mapping`) and adheres strictly to:
1. **Governing Separation of Concerns:**
   $$\text{Framework Requirements} \longrightarrow \text{Business Activities} \longrightarrow \text{Unified Controls} \longrightarrow \text{Tenant Implementation} \longrightarrow \text{Applicability} \longrightarrow \text{Evidence} \longrightarrow \text{Assessment} \longrightarrow \text{Compliance Status}$$
2. **Dual-Stack Execution:** Production DDL on PostgreSQL with `FORCE ROW LEVEL SECURITY`, local synchronous execution on SQLite with strict parameterised tenant predicates (`WHERE tenant_id = ?`).
3. **Four-Eyes Segregation of Duties:** Proposer cannot validate mappings or approve Not-Applicable determinations.
4. **License-Aware Redaction:** Redacts copyrighted text (`RESTRICTED_COMMERCIAL`, `STATUTORY_PROTECTED`) unless the calling tenant holds an active entitlement.
5. **Optimistic Concurrency Control:** Enforces HTTP `If-Match` headers against `row_version`, returning `409 Conflict` on concurrent mutations.

---

### 2. Comprehensive Endpoint Matrix

| # | HTTP Method | Endpoint URI | Operation Description | Minimum Role Required | Optimistic Locking | License Redaction | Verified Test Assertion |
| :---: | :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| **01** | `GET` | `/frameworks` | List all canonical & custom framework versions | Authenticated | No | No | `api-and-services.test.ts` (Test 18) |
| **02** | `GET` | `/frameworks/:id` | Get specific framework version metadata | Authenticated | No | No | `api-and-services.test.ts` (Test 19, 20) |
| **03** | `GET` | `/frameworks/:id/requirements` | List requirements for a framework version | Authenticated | No | **Yes** (`X-Content-Redacted`) | `api-and-services.test.ts` (Test 11-17, 21) |
| **04** | `GET` | `/requirements/:id` | Get requirement details by ID | Authenticated | No | **Yes** (`isRedacted: true`) | `api-and-services.test.ts` (Test 22) |
| **05** | `POST` | `/frameworks` | Register new framework version | `PLATFORM_ADMIN` | No | No | `api-and-services.test.ts` (Test 23) |
| **06** | `POST` | `/frameworks/:id/requirements` | Add requirement clause to framework version | `PLATFORM_ADMIN` | No | No | `api-and-services.test.ts` (Suite 3) |
| **07** | `GET` | `/business-activities` | List 20 canonical business categories & activities | Authenticated | No | No | `api-and-services.test.ts` (Suite 4) |
| **08** | `GET` | `/business-activities/:id` | Get business operational activity by ID or Code | Authenticated | No | No | `api-and-services.test.ts` (Test 24) |
| **09** | `POST` | `/business-activities` | Create operational business activity | `PLATFORM_ADMIN` | No | No | `api-and-services.test.ts` (Test 24, 25) |
| **10** | `PUT` | `/business-activities/:id` | Update operational business activity | `PLATFORM_ADMIN` | **Yes** (`If-Match`) | No | `api-and-services.test.ts` (Test 26, 27) |
| **11** | `GET` | `/controls` | List Unified Controls (CCOs / "Implement Once") | Authenticated | No | No | `api-and-services.test.ts` (Suite 5) |
| **12** | `GET` | `/controls/:id` | Get Unified Control details | Authenticated | No | No | `api-and-services.test.ts` (Suite 5) |
| **13** | `POST` | `/controls` | Create Unified Control with atomic `SK-{CAT}-{SEQ}` | `PLATFORM_ADMIN` | No | No | `api-and-services.test.ts` (Test 28, 29) |
| **14** | `PUT` | `/controls/:id` | Update Unified Control (bumps `contentVersion`) | `PLATFORM_ADMIN` | **Yes** (`If-Match`) | No | `api-and-services.test.ts` (Test 30) |
| **15** | `POST` | `/controls/:id/retire` | Retire Unified Control with superseded link | `PLATFORM_ADMIN` | No | No | `api-and-services.test.ts` (Test 31, 32) |
| **16** | `GET` | `/mappings` | List cross-framework & control mappings | Authenticated | No | No | `api-and-services.test.ts` (Suite 6) |
| **17** | `GET` | `/mappings/:id` | Get specific control mapping | Authenticated | No | No | `api-and-services.test.ts` (Suite 6) |
| **18** | `POST` | `/mappings` | Propose 6-relationship mapping | `CISO`, `GRC_MANAGER` | No | No | `api-and-services.test.ts` (Test 33) |
| **19** | `POST` | `/mappings/:id/validate` | Four-eyes validate / approve mapping | `CISO`, `COMPLIANCE` | **Yes** (`If-Match`) | No | `api-and-services.test.ts` (Test 34-36) |
| **20** | `DELETE` | `/mappings/:id` | Supersede mapping | `CISO`, `GRC_MANAGER` | No | No | `api-and-services.test.ts` (Suite 6) |
| **21** | `GET` | `/applicability` | List tenant applicability determinations | Authenticated | No | No | `api-and-services.test.ts` (Suite 7) |
| **22** | `GET` | `/applicability/:requirementId` | Get applicability decision for requirement | Authenticated | No | No | `api-and-services.test.ts` (Suite 7) |
| **23** | `POST` | `/applicability` | Propose applicability determination | `CISO`, `CONTROL_OWNER`| No | No | `api-and-services.test.ts` (Test 37) |
| **24** | `POST` | `/applicability/:requirementId/approve`| Four-eyes approve Not-Applicable decision | `CISO`, `COMPLIANCE` | No | No | `api-and-services.test.ts` (Test 38, 39) |
| **25** | `GET` | `/tenant-controls` | List tenant control overrides & status | Authenticated | No | No | `api-and-services.test.ts` (Suite 8) |
| **26** | `GET` | `/tenant-controls/:masterControlId` | Get single tenant control override | Authenticated | No | No | `api-and-services.test.ts` (Suite 8) |
| **27** | `POST` | `/tenant-controls/adopt` | Adopt master control (pins master version) | `CISO`, `GRC_MANAGER` | No | No | `api-and-services.test.ts` (Test 40) |
| **28** | `PUT` | `/tenant-controls/:masterControlId` | Customize local title/desc/owner (divergence) | `CISO`, `CONTROL_OWNER`| No | No | `api-and-services.test.ts` (Test 41) |
| **29** | `GET` | `/tenant-controls/:masterControlId/diff` | Three-way version diff (master vs pinned vs local) | Authenticated | No | No | `api-and-services.test.ts` (Test 42-44) |
| **30** | `POST` | `/tenant-controls/:masterControlId/upgrade-decision` | Apply upgrade decision (ADOPTED / REJECTED / DEFERRED) | `CISO`, `GRC_MANAGER` | No | No | `api-and-services.test.ts` (Test 45) |
| **31** | `GET` | `/readiness/:frameworkVersionId` | Compute mathematical framework readiness | Authenticated | No | No | `api-and-services.test.ts` (Test 46-48) |
| **32** | `GET` | `/audit` | Query immutable audit log for entity | `CISO`, `AUDITOR` | No | No | `api-and-services.test.ts` (Suite 10) |
| **33** | `GET` | `/audit/verify` | Verify cryptographic hash chain integrity | `CISO`, `AUDITOR` | No | No | `api-and-services.test.ts` (Test 49-51) |

---

### 3. Error Contract & Status Code Standards

| HTTP Status Code | Scenario | Response Structure |
| :---: | :--- | :--- |
| **200 OK** | Successful retrieval, update, or approval | `{ success: true, data: { ... } }` |
| **201 Created** | Successful entity creation or proposal | `{ success: true, data: { ... } }` |
| **400 Bad Request** | Validation failure, constraint violation, missing parameters | `{ success: false, error: string, code: "VALIDATION_ERROR" }` |
| **401 Unauthorized** | Missing or cryptographically invalid JWT token | `{ success: false, error: "AUTH_UNAUTHORIZED" }` |
| **403 Forbidden** | RBAC permission violation or Four-Eyes self-approval attempt | `{ success: false, error: string, code: "FORBIDDEN" \| "FOUR_EYES_VIOLATION" }` |
| **404 Not Found** | Target resource ID does not exist in tenant/global scope | `{ success: false, error: string, code: "NOT_FOUND" }` |
| **409 Conflict** | Optimistic lock concurrency failure (`If-Match` mismatch) | `{ success: false, error: string, code: "OPTIMISTIC_LOCK_CONFLICT" }` |
| **500 Server Error** | Unexpected unhandled server exception | `{ success: false, error: string }` |
