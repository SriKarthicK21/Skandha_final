# SKANDA UCME: GUIDED ONBOARDING & ORCHESTRATION REST API SPECIFICATION
## Comprehensive Endpoint Inventory, Policies, DTOs & Concurrency Controls

**Document Reference:** `SKD-UCME-1E-API-001`  
**Classification:** RESTRICTED — ENTERPRISE API SPECIFICATION  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (API Architecture & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Product Architect, Senior Backend Engineer, API Security Specialist  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Architectural Standards & Security Policies

In strict compliance with Section 8 and Section 10 of the UCME-1E Directive:
1. **Zero Client Identity Trust:** The caller's `tenantId`, `actorId`, and `roles` are resolved exclusively server-side from the verified session token via `TenantGuard`. Client headers or request bodies supplying tenant IDs are rejected or stripped.
2. **Strict DTO Allowlisting:** Payloads are strictly validated against allowlists. Server-controlled fields (`status`, `document_hash`, `row_version`, `approved_by`, `approved_at`, `validation_status`) supplied by clients are rejected with HTTP 400 Bad Request.
3. **Optimistic Concurrency:** State-mutating routes require either the `If-Match: "<row_version>"` header or an explicit `rowVersion` field in the payload. Conflicts return `HTTP 412 Precondition Failed`.
4. **Idempotency Keys:** Irreversible actions (`adopt`, `scope/approve`, `generate-roadmap`, `submit-assessment`) require a unique `Idempotency-Key` header (UUID RFC 4122) to prevent accidental double-execution under network retries.
5. **Cross-Tenant Concealment:** Any cross-tenant access attempt returns `HTTP 404 Not Found` (never 403) to prevent existence leakage.

---

### 2. Comprehensive Endpoint Inventory (14 Functional Groups)

#### Group 1: Organization Profile
- `GET /api/v1/onboarding/profile`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Retrieves the active organization profile for the tenant.
- `PUT /api/v1/onboarding/profile`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_ADMIN')`
  - *Concurrency:* `If-Match` required.
  - *Audit Event:* `PROFILE_UPDATED`
  - *Description:* Updates enterprise demographics and data classification tiers.

#### Group 2: Organization Structure
- `GET /api/v1/onboarding/structure`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Retrieves business unit, operating location, and subsidiary hierarchy.
- `POST /api/v1/onboarding/structure/departments`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_ADMIN')`
  - *Audit Event:* `DEPARTMENT_REGISTERED`
  - *Description:* Registers in-scope departments for control accountability.

#### Group 3: Framework Discovery
- `GET /api/v1/onboarding/frameworks/catalogue`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Retrieves all framework versions marked `PUBLISHED` / `ACTIVE` in the master catalogue with assurance types and business explanations.

#### Group 4: Framework Adoption
- `POST /api/v1/onboarding/frameworks/adopt`
  - *Policy:* `PolicyRegistry.requireRole('COMPLIANCE_LEAD')`
  - *Headers:* `Idempotency-Key` required.
  - *Audit Event:* `FRAMEWORK_ADOPTED`
  - *Description:* Adopts a published framework release and creates a pinned tenant adoption record.
- `GET /api/v1/onboarding/frameworks/adoptions`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Lists all currently adopted frameworks with pinned release IDs.

#### Group 5: Scope Definition & Approval
- `GET /api/v1/onboarding/scope/:adoptionId`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Retrieves active scope boundary, in-scope environments, and exclusions.
- `POST /api/v1/onboarding/scope/:adoptionId/propose`
  - *Policy:* `PolicyRegistry.requireRole('COMPLIANCE_LEAD')`
  - *Audit Event:* `SCOPE_PROPOSED`
  - *Description:* Proposes a scope definition and boundary for review.
- `POST /api/v1/onboarding/scope/:adoptionId/approve`
  - *Policy:* `PolicyRegistry.requireRole('AUTHORIZED_MANAGEMENT_APPROVER')`
  - *Headers:* `Idempotency-Key` required.
  - *Invariant:* **Four-Eyes:** Approver cannot be the proposer (`approverId !== proposedBy`).
  - *Audit Event:* `SCOPE_APPROVED`
  - *Description:* Formally approves compliance boundary; locks scope version.

#### Group 6: Questionnaire Retrieval
- `GET /api/v1/onboarding/assessment/:adoptionId/questions`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Retrieves governed diagnostic questions tailored to adopted framework and profile.

#### Group 7: Questionnaire Submission (Autosave & Final)
- `POST /api/v1/onboarding/assessment/:adoptionId/autosave`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Autosaves partial answers for a section.
- `POST /api/v1/onboarding/assessment/:adoptionId/submit`
  - *Policy:* `PolicyRegistry.requireRole('COMPLIANCE_LEAD')`
  - *Headers:* `Idempotency-Key` required.
  - *Audit Event:* `ASSESSMENT_SUBMITTED`
  - *Description:* Finalizes questionnaire, locks responses, and triggers gap classifier.

#### Group 8: Assessment Results
- `GET /api/v1/onboarding/assessment/:adoptionId/results`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Retrieves completed assessment snapshot and answer audit trail.

#### Group 9: Gap Analysis
- `GET /api/v1/onboarding/assessment/:adoptionId/gaps`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Returns classified findings (`SELF_REPORTED_IMPLEMENTED`, `NOT_IMPLEMENTED`, `EVIDENCE_MISSING`, `SEPARATE_IMPLEMENTATION_REQUIRED`).

#### Group 10: Roadmap Generation & Versions
- `POST /api/v1/ucme/orchestration/roadmap/generate`
  - *Policy:* `PolicyRegistry.requireRole('COMPLIANCE_LEAD')`
  - *Headers:* `Idempotency-Key` required.
  - *Audit Event:* `ROADMAP_GENERATED`
  - *Description:* Generates a deterministic roadmap consolidating activities across frameworks.
- `GET /api/v1/ucme/orchestration/roadmap/current`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Retrieves the active roadmap version with consolidated activity items.

#### Group 11: Task Creation & Assignment
- `POST /api/v1/ucme/orchestration/tasks`
  - *Policy:* `PolicyRegistry.requireRole('COMPLIANCE_LEAD')`
  - *Audit Event:* `TASK_CREATED`
  - *Description:* Spawns persistent implementation tasks from roadmap items.
- `POST /api/v1/ucme/orchestration/tasks/:taskId/transition`
  - *Policy:* Dynamic based on transition (e.g. `INTERNAL_REVIEWER`, `INDEPENDENT_APPROVER`).
  - *Audit Event:* `TASK_STATUS_CHANGED`
  - *Description:* Executes validated state transitions per the 9-state machine.

#### Group 12: Evidence Requests & Linkage
- `POST /api/v1/ucme/orchestration/tasks/:taskId/evidence/link`
  - *Policy:* `PolicyRegistry.requireRole('TASK_ASSIGNEE')`
  - *Audit Event:* `EVIDENCE_LINKED_TO_TASK`
  - *Description:* Links an existing verified artifact from `SmartEvidenceHub` to a task.

#### Group 13: Dashboard Metrics
- `GET /api/v1/onboarding/dashboard/metrics`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Computes four-fact compliance and onboarding progress metrics.

#### Group 14: Onboarding Progress
- `GET /api/v1/onboarding/progress`
  - *Policy:* `PolicyRegistry.requireRole('TENANT_USER')`
  - *Description:* Returns wizard step completion status, blockers, and next recommended action.
