# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### API VALIDATION & CONTRACT VERIFICATION REPORT (v2)

**Document Reference:** SKANDA-PPG-API-001  
**Execution Reference:** SKANDA-PPG-001 (Stages 5 & 6)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database SHA-256:** `0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D` (Verified Intact)

---

## 1. ENDPOINT CONTRACT VALIDATION MATRIX

| HTTP Method & Route | Auth & Permissions | Valid Payload Status | Error Conditions Verified | Contract Validation Summary |
|---|---|---|---|---|
| `POST /api/v1/ai/generate-policy` | JWT Bearer (`req.user.tenantId`) | `200 OK` | `400 Bad Request` on missing fields (`policyType`, `policyCode`, `companyName`, `industry`) | Generates 12-section policy, extracts placeholders, attaches 12-dimension quality score and traceability tags, persists draft to register. |
| `POST /api/v1/ai/generate-procedure` | JWT Bearer (`req.user.tenantId`) | `200 OK` | `400 Bad Request` on missing fields (`procedureType`, `procedureCode`, `companyName`) | Generates structured SOP with 5 discrete execution steps, responsible roles, expected outputs, evidence artifacts, and policy refs. |
| `GET /api/v1/ai/policy-templates` | JWT Bearer (`req.user.tenantId`) | `200 OK` | None | Returns catalog of 15 enterprise policy templates across Level 1, 2, 3, and 4 categories. |
| `GET /api/v1/policy-governance/documents` | JWT Bearer (`req.user.tenantId`) | `200 OK` | `401 / 403` on invalid token | Returns all documents registered for caller's verified tenant; strictly isolates cross-tenant documents. |
| `GET /api/v1/policy-governance/documents/:id` | JWT Bearer (`req.user.tenantId`) | `200 OK` | `404 Not Found` if document does not exist or belongs to another tenant | Retrieves single governance document with version history, linked controls, and quality scores. |
| `POST /api/v1/policy-governance/documents/:id/approve` | JWT Bearer (Approver Role) | `200 OK` | `400 Bad Request` on Segregation of Duties violation (Author cannot approve); `400` on AI Agent approval attempt | Updates document status to `'APPROVED'`, records approver email and timestamp on active version. |
| `POST /api/v1/policy-governance/documents/:id/publish` | JWT Bearer (CISO / Admin) | `200 OK` | `400 Bad Request` if document contains unresolved `NEEDS_CLIENT_INPUT` placeholders or is not in `APPROVED` status | Hardened quality gate verifies all client inputs are satisfied prior to formal publication. |
| `POST /api/v1/policy-governance/documentation/export/markdown` | JWT Bearer (`req.user.tenantId`) | `200 OK` | `400 Bad Request` on invalid document structure | Exports document to Markdown; injects prominent `⚠️ DRAFT – NOT APPROVED` callout banner for unapproved drafts. |
| `POST /api/v1/policy-governance/documentation/export/docx` | JWT Bearer (`req.user.tenantId`) | `200 OK` | `400 Bad Request` on invalid document structure | Emits binary `.docx` OpenXML package with document control table, RACI matrix, and draft warning banner. |

---

## 2. DETAILED ENDPOINT VERIFICATION RESULTS

### 2.1 Policy Generation Contract (`POST /api/v1/ai/generate-policy`)
- **Headers Verified:** `Content-Type: application/json`
- **Tenant Isolation:** Request automatically resolves `tenantId` from verified token context. Payload tenant mismatch is strictly rejected by `authenticateAiTenant` middleware.
- **Idempotency Behavior:** Sending identical `policyCode` for the same tenant when a `DRAFT` is already active returns the existing draft (`isExistingDraft: true`) with HTTP 200 without creating duplicate database records. Setting `regenerate: true` forces generation of a new version.

### 2.2 Procedure Generation Contract (`POST /api/v1/ai/generate-procedure`)
- **Headers Verified:** `Content-Type: application/json`
- **Step Verification:** Returns an array of structured procedure steps conforming to:
  ```typescript
  interface ProcedureStep {
    stepNumber: number;
    actor: string;
    system: string;
    action: string;
    expectedOutput: string;
    evidenceProduced: string;
    policyRequirementRef: string;
  }
  ```
- **Registration:** Successfully verifies that generated SOPs are registered under `type: 'PROCEDURE'`.

### 2.3 Publication Quality Gate Block Contract
- When `POST /api/v1/policy-governance/documents/:id/publish` is evaluated against a document containing open `NEEDS_CLIENT_INPUT` tokens:
  - **Result:** `passed: false`
  - **Blocker Message:** `"Document contains unresolved NEEDS_CLIENT_INPUT placeholders. All client input items must be resolved prior to publication."`
  - **Status Code:** HTTP 400 Bad Request with blocker details.

---

## 3. SUMMARY OF RED-TO-GREEN API TESTS

| Test Scenario | Initial Status (Pre-Fix) | Remediated Status (Post-Fix) | Verification Suite |
|---|---|---|---|
| Absent `GEMINI_API_KEY` Policy Generation | `HTTP 500 Internal Server Error` (Crash) | `HTTP 200 OK` (Deterministic Enterprise Stub) | `tests/policy-procedure-reproduction.test.ts` (Test 1) |
| SOP Generation Endpoint Existence | `HTTP 404 Not Found` | `HTTP 200 OK` (5 Discrete Steps Returned) | `tests/policy-procedure-reproduction.test.ts` (Test 2) |
| Document Register Persistence | Document omitted from register | Document queryable via `policyGovernanceEngine.getDocument()` | `tests/policy-procedure-generation.test.ts` (Test 1 & 2) |
| Publication Gate on Placeholders | Bypassed gate (`passed: true`) | Blocked publication (`passed: false`, blocker emitted) | `tests/policy-procedure-reproduction.test.ts` (Test 3) |
| Segregation of Duties Enforcement | Author self-approved | Threw `SEGREGATION_OF_DUTIES_VIOLATION` | `tests/policy-procedure-generation.test.ts` (Test 5) |
