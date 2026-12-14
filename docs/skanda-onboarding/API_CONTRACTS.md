# SKANDA ADAPTIVE TENANT ONBOARDING — API Contracts & Endpoint Specification

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-API-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Section 7) |
| Base Path | `/api/v1/onboarding` |
| Security Policy | Cryptographic JWT Token Mandatory (`server/middleware/authMiddleware.ts`) |
| Concurrency Control | Optimistic Concurrency via `row_version` & HTTP 409 / 412 |
| Status | **AUTHORITATIVE REST API SPECIFICATION & DTO CONTRACTS** |

---

## 1. Architectural API Standards & Invariants

1. **Identity Invariant:** Tenant identity (`tenantId`) and actor context (`userId`, `email`, `role`) are derived exclusively from the verified cryptographic JWT bearer token (`req.tenantContext`). Any client-supplied body or query parameter attempting to specify `tenantId` is rejected with HTTP 400.
2. **Strict Field Allowlisting:** Server-controlled fields (`status`, `row_version`, `approved_by`, `activated_at`, `entitlement_tier`) cannot be modified directly via mutation payloads; requests containing these fields return HTTP 400.
3. **Optimistic Locking:** All mutations modifying session state or questionnaire answers accept `expectedVersion: number`. If `expectedVersion !== row_version`, the server aborts and returns HTTP 409 `CONCURRENCY_CONFLICT`.
4. **Idempotency Contract:** Asynchronous mutations (provisioning, module activation) require the standard header `Idempotency-Key: <UUIDv4>`. Retrying with the same key returns the existing job status without duplicate execution.
5. **Standard Error Envelope:**
   ```json
   {
     "success": false,
     "code": "VALIDATION_FAILED | CONCURRENCY_CONFLICT | FORBIDDEN | NOT_FOUND | ENTITLEMENT_REQUIRED",
     "error": "Human-readable diagnostic description",
     "correlationId": "corr_88a91b2c",
     "timestamp": "2026-11-19T13:30:00.000Z"
   }
   ```

---

## 2. Endpoint Inventory & RBAC Matrix

| Method | Endpoint Path | Required Permission | State Transition | Emitted Audit Action |
|---|---|---|---|---|
| `GET` | `/api/v1/onboarding/session` | `onboarding.read` | None | `onboarding.session.read` |
| `POST` | `/api/v1/onboarding/session` | `onboarding.create` | `(None) -> DRAFT` | `onboarding.session.initialized` |
| `GET` | `/api/v1/onboarding/session/:id` | `onboarding.read` | None | `onboarding.session.read` |
| `PATCH` | `/api/v1/onboarding/session/:id` | `onboarding.update` | `DRAFT -> IN_PROGRESS` | `onboarding.session.progress_saved` |
| `POST` | `/api/v1/onboarding/session/save` | `onboarding.update` | None (autosave) | `onboarding.stage.autosaved` |
| `POST` | `/api/v1/onboarding/session/reset` | `onboarding.admin` | `* -> ABANDONED` | `onboarding.session.abandoned` |
| `GET` | `/api/v1/onboarding/stages/:stage` | `onboarding.read` | None | `onboarding.stage.viewed` |
| `POST` | `/api/v1/onboarding/stages/:stage/responses` | `onboarding.update` | None | `onboarding.responses.saved` |
| `GET` | `/api/v1/onboarding/suggestions/frameworks` | `onboarding.read` | None | `onboarding.suggestions.queried` |
| `POST` | `/api/v1/onboarding/scope/approve` | `onboarding.approve` | `IN_PROGRESS -> PENDING_REVIEW` | `onboarding.scope.client_approved` |
| `POST` | `/api/v1/onboarding/provision` | `onboarding.activate` | `SUBMITTED -> PROVISIONING` | `onboarding.provisioning.queued` |
| `GET` | `/api/v1/onboarding/provision/status/:jobId` | `onboarding.read` | None | `onboarding.provisioning.polled` |
| `GET` | `/api/v1/onboarding/modules` | `onboarding.read` | None | `onboarding.modules.read` |
| `POST` | `/api/v1/onboarding/modules/activate` | `onboarding.admin` | None | `onboarding.module.activated` |
| `POST` | `/api/v1/onboarding/documents/upload` | `onboarding.upload` | `(ONB-3B Quarantine)` | `onboarding.document.quarantined` |

---

## 3. Detailed DTO Specifications

### 3.1 `POST /api/v1/onboarding/session/save` (Debounced Autosave)
* **Headers:** `Authorization: Bearer <JWT>`, `Content-Type: application/json`
* **Request DTO:**
  ```json
  {
    "stageNumber": 2,
    "expectedVersion": 4,
    "orgProfileUpdates": {
      "legalName": "Acme Cloud Services Pte Ltd",
      "tradingName": "Acme Cloud",
      "industrySector": "SAAS_CLOUD_SOFTWARE",
      "countryCode": "SG",
      "employeeCountTier": "51-200",
      "primaryContactName": "David Tan",
      "primaryContactEmail": "david.tan@acmecloud.io"
    },
    "responsesUpdates": [
      {
        "questionId": "Q-SEC-01",
        "answerType": "MULTIPLE_CHOICE",
        "value": "AWS_MULTI_REGION",
        "isUnknown": false
      },
      {
        "questionId": "Q-SEC-02",
        "answerType": "BOOLEAN",
        "value": null,
        "isUnknown": true
      }
    ]
  }
  ```
* **Response DTO (HTTP 200):**
  ```json
  {
    "success": true,
    "data": {
      "sessionId": "sess_019283",
      "newVersion": 5,
      "savedAt": "2026-11-19T13:30:45.102Z",
      "progressPercentage": 25,
      "unansweredCount": 8
    }
  }
  ```

### 3.2 `POST /api/v1/onboarding/scope/approve` (Statutory Sign-Off)
* **Headers:** `Authorization: Bearer <JWT>`, `Content-Type: application/json`
* **Request DTO:**
  ```json
  {
    "sessionId": "sess_019283",
    "expectedVersion": 5,
    "confirmedScopeText": "The ISMS scope covers the development, hosting, and operations of the Acme Cloud SaaS portal hosted within AWS Singapore (ap-southeast-1).",
    "notes": "Reviewed and ratified during executive committee meeting.",
    "isSinglePersonApproval": true
  }
  ```
* **Response DTO (HTTP 200):**
  ```json
  {
    "success": true,
    "data": {
      "scopeStatementId": "scope_9921",
      "approvalStatus": "CLIENT_APPROVED",
      "approvedBy": "david.tan@acmecloud.io",
      "approvalMode": "single-person approval, no independent review",
      "lockedAt": "2026-11-19T13:31:00.000Z",
      "auditBlockHash": "c8a910...b2"
    }
  }
  ```

### 3.3 `POST /api/v1/onboarding/provision` (Idempotent Workspace Provisioning)
* **Headers:** `Authorization: Bearer <JWT>`, `Idempotency-Key: 7b8e1920-8c21-4d1e-9201-982192830192`
* **Request DTO:**
  ```json
  {
    "sessionId": "sess_019283",
    "selectedProgramCodes": ["ISO_27001_2022", "SOC_2_TYPE_2"],
    "primaryFrameworkCode": "ISO_27001_2022"
  }
  ```
* **Response DTO (HTTP 202 Accepted):**
  ```json
  {
    "success": true,
    "data": {
      "jobId": "job_prv_88194",
      "idempotencyKey": "7b8e1920-8c21-4d1e-9201-982192830192",
      "status": "QUEUED",
      "pollUrl": "/api/v1/onboarding/provision/status/job_prv_88194"
    }
  }
  ```

### 3.4 `GET /api/v1/onboarding/suggestions/frameworks` (Rule-Based Discovery)
* **Headers:** `Authorization: Bearer <JWT>`
* **Query Parameters:** None (tenant profile read from verified session context)
* **Response DTO (HTTP 200):**
  ```json
  {
    "success": true,
    "engine": "DETERMINISTIC_RULES_V2",
    "aiAssisted": false,
    "data": [
      {
        "frameworkCode": "ISO_27001_2022",
        "title": "ISO/IEC 27001:2022 Information Security Management",
        "traceabilityStrength": "DIRECT_STATUTORY_MATCH",
        "rationale": "Mandatory standard for SaaS providers processing enterprise data globally with headquarters in Singapore.",
        "ruleId": "RULE-IND-SAAS-01",
        "suggestedByDefault": true
      },
      {
        "frameworkCode": "DPDP_ACT_2023",
        "title": "Digital Personal Data Protection Act (India)",
        "traceabilityStrength": "HEURISTIC_SUGGESTION",
        "rationale": "Recommended based on operations involving personal data processing across Indian residents.",
        "ruleId": "RULE-GEO-IN-02",
        "suggestedByDefault": false
      }
    ]
  }
  ```

---

## 4. Guided Onboarding Experience REST API Specification (V2 — ONB-3)

| Metadata Field | Value |
|---|---|
| Module | Guided Onboarding Experience & Wizard Core |
| Base Path | `/api/v2/onboarding` |
| Router | `server/routes/onboardingV2Routes.ts` |
| Feature Flag Guard | `OnboardingFeatureFlag.isEnabled()` (Uniform 404 if disabled) |
| Schema Presence Guard | `SchemaPresenceGuard.checkPresence(db)` (Uniform 404 if tables missing) |
| Concurrency Control | Optimistic Locking (`rowVersion` / `If-Match` -> HTTP 409) |
| Idempotency Control | `Idempotency-Key: <UUID>` header cached for 24 hours |

### 4.1 V2 Endpoint Inventory

| Method | Endpoint Path | Stage Scope | Description & Access Control | Status Codes |
|---|---|---|---|---|
| `GET` | `/catalogues` | Global | Returns governed industries, org types, objectives with tenant entitlement flags | 200, 401, 404 |
| `GET` | `/questions/:stage` | Stages 3, 5 | Returns declarative question definitions for the requested stage | 200, 400, 401, 404 |
| `POST` | `/session` | Stage 1 | Creates new onboarding session or returns active session; supports `Idempotency-Key` | 201, 400, 401, 404 |
| `GET` | `/session/current` | Global | Returns active in-progress session for authenticated tenant | 200, 401, 404 |
| `GET` | `/session/:id` | Global | Fetches complete session record, draft profile, and all stage responses (IDOR protected) | 200, 401, 404 |
| `PATCH` | `/session/:id/profile` | Stage 2 | Updates organization profile with NFC normalization, SSRF checks, and optimistic locking | 200, 400, 401, 404, 409 |
| `PUT` | `/session/:id/responses` | Stages 3, 4, 5, 6 | Saves questionnaire responses with server-side validation | 200, 400, 401, 404 |
| `POST` | `/session/:id/stage/:stageNumber/complete` | Stages 1-8 | Advances session progress and stage pointer with optimistic concurrency check | 200, 400, 401, 404, 409 |
| `GET` | `/session/:id/review` | Stage 7 | Computes comprehensive review summary, practice distributions, and provenance tags | 200, 401, 404 |
| `POST` | `/session/:id/confirm` | Stage 7 | Freezes profile into immutable `onb_profile_versions` snapshot record (v1, v2...) | 200, 400, 401, 404, 409 |
| `POST` | `/session/:id/provision` | Stage 8 | Gated workspace launch endpoint; returns honest 503 per DEC-10 | 503, 401, 404 |

### 4.2 Security & Integrity Invariants

1. **Leak-Proof Uniform 404:** When `skanda_onboarding_v2` is disabled (or unset) or when any of the 6 foundation tables are missing from SQLite, all `/api/v2/onboarding/*` routes return uniform HTTP 404 `{ success: false, error: "Not Found" }` without leaking route presence, table presence, or tenant existence.
2. **Zero IDOR Vulnerability:** All repository queries filter strictly by `tenant_id = ?` derived from verified JWT context. Cross-tenant access attempts return HTTP 404 indistinguishable from a non-existent session.
3. **SSRF-Safe Profile Validation:** The `ProfileValidator` enforces strictly `http:` or `https:` protocols and actively blocks loopback (`127.0.0.0/8`), localhost, link-local metadata (`169.254.0.0/16`), and RFC 1918 private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`).
4. **DEC-02 Compliant Practice Summary:** The `PracticeSummaryEngine` excludes `NOT_SURE` and `NOT_APPLICABLE` answers from the gap count, computes qualitative distributions only, and explicitly disables any composite numeric scoring (`scoringDisabled: true`).
5. **DEC-10 Honest Provisioning Gate:** `/session/:id/provision` rejects live tenant mutation and returns HTTP 503 `PROVISIONING_BLOCKED_BY_DEPENDENCY` until executive approval is explicitly authorized.

---

## 5. Enterprise Dynamic Questionnaire & Assessment Engine V2 API Contracts

| Module | Enterprise Dynamic Questionnaire & Assessment Engine |
|---|---|
| Phase | `[ONB-4]` Enterprise Dynamic Questionnaire |
| Base Paths | `/api/v2/questionnaires/admin` & `/api/v2/assessments` |
| Routers | `server/routes/questionnaireAdminRoutes.ts` & `server/routes/assessmentV2Routes.ts` |
| Feature Flag Guard | `OnboardingFeatureFlag.isEnabled()` (Uniform 404 if disabled) |
| Schema Presence Guard | `SchemaPresenceGuard.checkPresence(db)` (Uniform 404 if tables missing) |
| Concurrency Control | Optimistic Concurrency via `row_version` & HTTP 409 Conflict |
| Provenance Tracking | Every stored answer records `provenance`, `answeredBy`, `answeredAt`, and audit metadata |

### 5.1 Questionnaire Administration Endpoints (`/api/v2/questionnaires/admin`)

| Method | Endpoint Path | Required Permission | Description & Payload | Status Codes |
|---|---|---|---|---|
| `GET` | `/packs` | `questionnaires.admin.read` | Lists all registered question packs (industry and framework) with version summaries. | 200, 401, 404 |
| `POST` | `/packs` | `questionnaires.admin.write` | Registers a new questionnaire pack definition in `DRAFT` status. | 201, 400, 401, 404 |
| `GET` | `/packs/:packId/versions` | `questionnaires.admin.read` | Retrieves version history, publication dates, and canonical SHA-256 digests for a pack. | 200, 401, 404 |
| `POST` | `/packs/:packId/versions` | `questionnaires.admin.write` | Creates a new draft version for an existing pack. Throws 409 if active draft exists. | 201, 400, 401, 404, 409 |
| `POST` | `/packs/:packId/versions/:version/publish` | `questionnaires.admin.publish` | Advances pack from `APPROVED` to `PUBLISHED`. Enforces Segregation of Duties (`author !== publisher`). | 200, 400, 401, 403, 404 |
| `POST` | `/packs/:packId/versions/:version/deprecate`| `questionnaires.admin.publish` | Transitions pack version to `DEPRECATED`. | 200, 400, 401, 404 |

### 5.2 Tenant Assessment Endpoints (`/api/v2/assessments`)

| Method | Endpoint Path | Required Permission | Description & Payload | Status Codes |
|---|---|---|---|---|
| `POST` | `/` | `assessment.create` | Initializes a new tenant assessment session bound to selected packs. Supports `Idempotency-Key`. | 201, 400, 401, 404 |
| `GET` | `/:id` | `assessment.read` | Fetches assessment session status, completeness, and metadata. Enforces tenant isolation. | 200, 401, 404 |
| `GET` | `/:id/questions` | `assessment.read` | Returns active questions evaluated via Kleene 3-valued logic. Excludes questions on disabled branches. | 200, 401, 404 |
| `POST` | `/:id/answers` | `assessment.write` | Submits answers for questions with validation against allowlisted schemas. Updates branch states. | 200, 400, 401, 404 |
| `GET` | `/:id/score` | `assessment.read` | Computes completeness, practice maturity (gated by DEC-02), and deterministic risk indicators. | 200, 401, 404 |
| `POST` | `/:id/submit` | `assessment.submit` | Advances assessment session from `IN_PROGRESS` to `COMPLETED`. Validates all applicable required questions. | 200, 400, 401, 404 |

### 5.3 Request / Response DTO Specifications

#### 5.3.1 Batch Answer Submission Payload (`POST /api/v2/assessments/:id/answers`)
```json
{
  "answers": [
    {
      "questionId": "tech_rate_limiting",
      "value": true,
      "provenance": "MANUAL",
      "notes": "Verified enforced by AWS WAF policies."
    },
    {
      "questionId": "tech_cicd_security",
      "value": ["SAST", "SCA/Dependency scanning", "Secrets detection"],
      "provenance": "MANUAL"
    }
  ],
  "expectedVersion": 4
}
```

#### 5.3.2 Assessment Score Response DTO (`GET /api/v2/assessments/:id/score`)
```json
{
  "success": true,
  "data": {
    "sessionId": "asmt_9921bc",
    "completenessBasisPoints": 8500,
    "completenessPercent": "85.00%",
    "maturity": {
      "status": "AWAITING_APPROVAL",
      "disclaimer": "Customer-facing maturity scoring is awaiting formal approval per Decision DEC-02.",
      "levelDistribution": { "L1": 0, "L2": 0, "L3": 0, "L4": 0, "L5": 0 }
    },
    "controlEffectiveness": "NOT_ASSESSED",
    "complianceStatus": "NOT_ASSESSED",
    "riskIndicators": [
      {
        "ruleId": "RISK-TECH-001",
        "severity": "MEDIUM",
        "title": "Public API Lacks Automated Rate Limiting",
        "impactedFrameworks": ["CSA CCM v4", "SOC 2 CC6.6"],
        "recommendedRemediation": "Deploy WAF rate-limiting and DDoS mitigation policies."
      }
    ]
  }
}
```


