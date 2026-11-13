# SKANDA 2.0 – API Impact Assessment & Contract Specifications
**Document Reference:** `docs/skanda-2.0/10-api-impact.md`  
**Execution Gate:** Gate 2 – Deliverable 10  
**Timestamp:** 2026-11-13T10:44:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Provide an exhaustive API impact assessment mapping the existing 534 backend endpoints across 31 route files to the SKANDA 2.0 Guided Compliance Experience. Catalog reusable endpoints, define additive modifications, establish new contracts for onboarding and AI copilot actions, identify deprecated routes, and specify enterprise standards for RFC 7807 error envelopes, rate limiting, audit logging, and fail-closed tenant scoping.
- **Sources Inspected:**
  - `server.ts:80-260` (All mounted route prefixes and middleware order)
  - `server/*Routes.ts` (31 route controllers, 534 verified endpoints)
  - `server/types/permissions.ts:1-120` (62 granular system permissions)
  - `docs/skanda-2.0/01-architecture-assessment.md` & `02-feature-inventory.md`
- **Key Findings:**
  1. The backend API surface is exceptionally comprehensive: 534 endpoints cover ZTNA, FAIR risk simulations, master frameworks, evidence hashes, and SCIM provisioning.
  2. Four key API gaps exist:
     - Missing dedicated endpoint for the 18-step Onboarding State Machine (`GET/POST /api/v1/onboarding/state`).
     - Inconsistent error handling: Some endpoints return `{ error: string }`, while others return `{ message: string, details: any }`.
     - AI endpoints return raw text instead of structured actionable UI commands (`{ responseText, suggestedAction: { actionKey, payload } }`).
     - Legacy routes in `apiV1Routes.ts` duplicate modern routes in `canonicalGrcRoutes.ts`.
  3. Standardizing all routes on an **RFC 7807 Problem Details** envelope and a unified `apiClient` will eliminate frontend edge cases and streamline development.
- **Open Questions:**
  1. *API Versioning:* Should new endpoints be mounted under `/api/v2/` or remain under `/api/v1/` with additive contracts? (*Decision: Retain `/api/v1/` with strictly additive, backward-compatible fields to prevent client-side breaking changes*).

---

## 1. API Surface Rationalization Summary

Across the 534 endpoints analyzed in Gate 1:
- **Reusable As-Is (Zero Modification):** 442 endpoints (82.8%) – fully compliant with tenant isolation and JWT authentication.
- **Requiring Additive Modification:** 68 endpoints (12.7%) – adding optional query parameters, richer pagination, or RFC 7807 error envelopes.
- **New Additive Endpoints Required:** 14 endpoints (2.6%) – onboarding state machine, AI copilot actionable execution, and entitlement metering.
- **Deprecated for Future Sunset:** 10 endpoints (1.9%) – duplicate endpoints in `apiV1Routes.ts` shadowed by `canonicalGrcRoutes.ts`.

---

## 2. Global API Engineering Standards

### 2.1 Standardized RFC 7807 Problem Details JSON Envelope
Every error response across all endpoints must adhere strictly to the RFC 7807 standard:

```json
{
  "type": "https://api.skanda.io/errors/PREREQUISITE_FAILED",
  "title": "Compliance Prerequisite Not Met",
  "status": 400,
  "detail": "Statement of Applicability (SoA) cannot be locked before completing the Organizational Scope Statement.",
  "instance": "/api/v1/canonical/controls/implementations/lock",
  "code": "ERR_PREREQUISITE_FAILED",
  "timestamp": "2026-11-13T10:44:12Z",
  "tenantId": "org_skanda_global_01",
  "invalidParams": [
    {
      "name": "scope_id",
      "reason": "Scope statement is in DRAFT status. Must be APPROVED_LOCKED."
    }
  ]
}
```

### 2.2 Strict Fail-Closed Tenant Context Middleware
Every non-public endpoint executes the canonical `authenticateTenant` middleware:
- Extracts Bearer token from `Authorization: Bearer <token>`.
- Validates HS256 signature using timing-safe comparison.
- Verifies session revocation against `user_sessions` via `sid` claim.
- Injects verified `req.user = { userId, email, role, tenantId, permissions }`.
- **Absolute Rule:** Any route reading `req.query.tenantId` or `req.body.tenantId` without verifying it matches `req.user.tenantId` fails closed immediately with HTTP 403 `FORBIDDEN_TENANT_MISMATCH`.

### 2.3 Tiered Rate Limiting Architecture
Rate limits are enforced at the API gateway layer using Redis / in-memory sliding token buckets:
- **Standard User Traffic:** 120 requests/minute per authenticated user.
- **Public & Unauthenticated (Login, Trust Center):** 10 requests/minute per IP (prevents credential stuffing).
- **Automated CCM Telemetry Ingestion:** 600 requests/minute per tenant integration token.
- **AI Copilot Generation Endpoints:** 20 requests/minute per tenant (prevents LLM budget exhaustion).

---

## 3. Core New & Extended API Contracts

---

### Contract 1: Onboarding State Machine & Milestone Progression
- **Endpoint:** `GET /api/v1/onboarding/state`
- **Method:** `GET`
- **Purpose:** Retrieve the user's current step, completed steps, and saved discovery answers across the 18-step guided journey.
- **Auth & Permission:** Bearer Token, `org:read`.
- **Response Contract (200 OK):**
  ```json
  {
    "currentStep": 4,
    "completedSteps": [1, 2, 3],
    "isCompleted": false,
    "experienceMode": "MODE_A",
    "discoveryAnswers": {
      "handles_customer_pii": true,
      "processes_payments": false,
      "hosts_cloud_saas": true,
      "uses_ai_models": true
    },
    "nextStepUrl": "/compliance/roadmap?step=4"
  }
  ```

- **Endpoint:** `POST /api/v1/onboarding/state`
- **Method:** `POST`
- **Purpose:** Save progress on a step, update answers, and advance to next stage.
- **Request Contract:**
  ```json
  {
    "completedStep": 4,
    "stepAnswers": {
      "handles_customer_pii": true,
      "hosts_cloud_saas": true,
      "uses_ai_models": true
    }
  }
  ```
- **Response Contract (200 OK):**
  ```json
  {
    "success": true,
    "currentStep": 5,
    "completedSteps": [1, 2, 3, 4],
    "isCompleted": false
  }
  ```

---

### Contract 2: Scope Statement Approval & Locking
- **Endpoint:** `POST /api/v1/onboarding/scope/approve`
- **Method:** `POST`
- **Purpose:** Formally approve and lock organizational scope boundaries with electronic signature.
- **Auth & Permission:** Bearer Token, `org:manage`, Role: `executive_sponsor` or `admin`.
- **Request Contract:**
  ```json
  {
    "scopeId": "scp_8f4a2b91",
    "scopeVersion": "1.0",
    "signatureConfirmation": "I, Alex Vance (CEO), formally approve the Information Security Management System scope boundaries for SKANDA Global Operations Ltd.",
    "electronicSignature": "Alex Vance"
  }
  ```
- **Response Contract (200 OK):**
  ```json
  {
    "status": "APPROVED_LOCKED",
    "scopeId": "scp_8f4a2b91",
    "scopeVersion": "1.0",
    "approvedBy": "usr_alex_vance",
    "approvalTimestamp": "2026-11-13T10:44:30Z",
    "signatureHash": "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  }
  ```

---

### Contract 3: AI Copilot Contextual Consultant & Action Dispatcher
- **Endpoint:** `POST /api/v1/ai/copilot/query`
- **Method:** `POST`
- **Purpose:** Multi-turn conversational compliance consultant capable of returning both plain-language advice and executable UI action links.
- **Auth & Permission:** Bearer Token, `dashboard:read`.
- **Rate Limit:** 20 requests/minute.
- **Request Contract:**
  ```json
  {
    "prompt": "How do I conduct my first risk assessment?",
    "currentRoute": "/home",
    "contextMetadata": {
      "activeFrameworks": ["ISO27001", "ISO42001"],
      "completedSteps": [1, 2, 3]
    }
  }
  ```
- **Response Contract (200 OK):**
  ```json
  {
    "responseId": "ai_resp_7b92f4",
    "plainTextResponse": "A risk assessment helps your organization identify potential security threats (like ransomware or unauthorized access), evaluate their business impact, and decide how to safeguard against them. SKANDA provides guided threat templates specifically for SaaS companies.",
    "citations": [
      { "framework": "ISO/IEC 27001:2022", "clause": "Clause 6.1.2 Information security risk assessment" }
    ],
    "suggestedAction": {
      "actionTitle": "Start Risk Assessment Workshop",
      "actionKey": "LAUNCH_RISK_ASSESSMENT",
      "targetRoute": "/risks-controls/risks?action=new",
      "preFillData": {
        "methodology": "5X5_STANDARD",
        "recommendedScenarios": ["SAAS_CLOUD_BREACH", "REMOTE_WORKER_LEAK"]
      }
    },
    "isAiGenerated": true,
    "humanApprovalRequired": true
  }
  ```

---

### Contract 4: Secure Evidence Ingestion with Client Pre-Hash Verification
- **Endpoint:** `POST /api/v1/canonical/evidence/upload-secure`
- **Method:** `POST (multipart/form-data)`
- **Purpose:** Ingest evidence files, verify client-calculated SHA-256 matches server bytes, record WORM hash, and map to controls.
- **Auth & Permission:** Bearer Token, `evidence:upload`.
- **Form Fields:**
  - `file`: Binary file stream (max 50MB, allowed MIME types: PDF, PNG, JPG, CSV, JSON).
  - `title`: "AWS S3 Default Encryption Screenshot".
  - `clientSha256`: "8f4a2b91c3d5e7..." (Client-side calculated hash).
  - `controlCodes`: `["A.5.15", "A.8.24", "CC6.1"]`.
  - `validityPeriodDays`: `90`.
- **Response Contract (201 Created):**
  ```json
  {
    "evidenceId": "evd_99182a4",
    "fileName": "aws_s3_encryption_proof.png",
    "fileSizeBytes": 452819,
    "verifiedSha256": "8f4a2b91c3d5e7...",
    "hashMatch": true,
    "status": "SUBMITTED",
    "validUntil": "2027-02-11T10:44:00Z",
    "mappedControls": ["A.5.15", "A.8.24", "CC6.1"],
    "wormBlockId": "WORM-BLK-2026-9041"
  }
  ```
- **Error Behavior:** If server SHA-256 does not match `clientSha256`, request fails with HTTP 422 `INTEGRITY_HASH_MISMATCH` and file is discarded immediately.

---

### Contract 5: Statement of Applicability Exclusion Declaration
- **Endpoint:** `PUT /api/v1/canonical/controls/implementations/:code/applicability`
- **Method:** `PUT`
- **Purpose:** Mark an Annex A control as applicable or excluded with mandatory statutory justification.
- **Auth & Permission:** Bearer Token, `soa:manage`, Role: `compliance_manager` or `admin`.
- **Request Contract:**
  ```json
  {
    "isApplicable": false,
    "justificationCategory": "NO_PHYSICAL_ASSETS",
    "statutoryReference": "ISO/IEC 27001:2022 Annex A.7 Physical Controls",
    "justificationText": "SKANDA Global Operations operates as a 100% remote software organization with all production infrastructure hosted in AWS Dublin. No physical data centers, server rooms, or physical media storage facilities are owned or operated."
  }
  ```
- **Response Contract (200 OK):**
  ```json
  {
    "controlCode": "A.7.1",
    "isApplicable": false,
    "status": "EXCLUDED",
    "justificationText": "SKANDA Global Operations operates as a 100% remote software organization...",
    "updatedBy": "usr_david_grc",
    "updatedAt": "2026-11-13T10:44:45Z"
  }
  ```
- **Error Behavior:** Omitting `justificationText` or submitting less than 20 characters returns HTTP 400 with RFC 7807 error `STATUTORY_JUSTIFICATION_MANDATORY`.

---

### Contract 6: Continuous Control Monitoring (CCM) Trigger & Drift Remediation
- **Endpoint:** `POST /api/v1/compliance/monitoring/drift/:driftId/remediate`
- **Method:** `POST`
- **Purpose:** Authorize and execute a verified technical remediation on a drifted cloud resource.
- **Auth & Permission:** Bearer Token, `monitoring:remediate`, Role: `security_officer` or `admin`.
- **Request Contract:**
  ```json
  {
    "driftId": "dft_00192a",
    "authorizedConfirmation": true,
    "securityAdminPasswordVerification": "MySecureAdminPass123!"
  }
  ```
- **Response Contract (200 OK):**
  ```json
  {
    "remediationId": "rem_88291a",
    "driftId": "dft_00192a",
    "resourceId": "arn:aws:s3:::skanda-customer-backups",
    "remediationCommand": "aws s3api put-bucket-encryption --bucket skanda-customer-backups --server-side-encryption-configuration ...",
    "executionStatus": "SUCCESS_RECONCILED",
    "controlStatus": "EFFECTIVE",
    "remediatedAt": "2026-11-13T10:45:00Z"
  }
  ```

---

## 4. Deprecated Endpoints & Graceful Sunset

The following 10 legacy endpoints in `apiV1Routes.ts` duplicate modern canonical endpoints and will be phased out across a 90-day sunset cycle:

| Deprecated Endpoint | Modern Replacement Endpoint | Deprecation Notice Header |
|:---|:---|:---|
| `GET /api/v1/controls` | `GET /api/v1/canonical/controls/definitions` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `GET /api/v1/controls/:code` | `GET /api/v1/canonical/controls/implementations/:code` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `PUT /api/v1/controls/:code` | `PUT /api/v1/canonical/controls/implementations/:code` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `GET /api/v1/evidence` | `GET /api/v1/canonical/evidence/assertions` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `POST /api/v1/evidence` | `POST /api/v1/canonical/evidence/upload-secure` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `GET /api/v1/exceptions` | `GET /api/v1/canonical/exceptions` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `POST /api/v1/exceptions` | `POST /api/v1/canonical/exceptions` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `GET /api/v1/workflows` | `GET /api/v1/canonical/workflows/tasks` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `GET /api/v1/compliance/iso27001/breakdown` | `GET /api/v1/dashboard/summary` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
| `GET /api/v1/command-center/attention` | `GET /api/v1/canonical/my-work` | `Sunset: Wed, 10 Feb 2027 00:00:00 GMT` |
