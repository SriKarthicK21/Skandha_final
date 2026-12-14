# SKANDA UCME: REST API SPECIFICATION
## Phase 1 Stage UCME-1C: Backend Domain Services & REST API Specification
**Document Identifier:** `SKANDA-UCME-1C-SPEC-001`  
**Date:** 2026-11-18  
**Author:** Enterprise SaaS API Architect, Principal Backend Engineer, Application Security Architect  
**Status:** **ACTIVE SPECIFICATION**

---

### 1. Architectural Overview & Design Patterns

The Unified Control Mapping Engine (UCME) REST API provides a sovereign, multi-tenant interface for enterprise governance, risk, and compliance management.

#### 1.1 Base URLs & Routing
- Enterprise SaaS Root: `https://app.skanda.io/api/v1/control-mapping`
- Local Desktop / Sidecar Alias: `http://localhost:3000/api/v1/control-mapping` and `/api/control-mapping`

#### 1.2 Authentication & Tenant Resolution
- All requests mandate an `Authorization: Bearer <JWT>` header signed with HMAC-SHA256 (`HS256`).
- Tenant context is strictly extracted from verified JWT claims (`sub`, `tenantId`, `role`, `permissions`).
- Client-supplied tenant overrides (e.g. `X-Tenant-ID` or `?tenantId=`) are stripped and disregarded.

#### 1.3 Concurrency Control & Optimistic Locking
- Endpoints supporting optimistic updates evaluate the HTTP `If-Match: "<version>"` request header.
- If the current entity `row_version` does not match `<version>`, the server rejects the request with HTTP `409 Conflict` and error code `OPTIMISTIC_LOCK_CONFLICT`.

#### 1.4 License Protection & Copyright Redaction
- Framework requirements marked with `licenceClass: "RESTRICTED_COMMERCIAL"` or `"STATUTORY_PROTECTED"` require an explicit commercial entitlement in the calling tenant's subscription.
- For unlicensed tenants:
  - `officialText` is returned as `null`.
  - `isRedacted` is set to `true`.
  - An explanatory `redactionNotice` is attached.
  - The response includes the HTTP header `X-Content-Redacted: true`.
  - The `paraphraseSummary` remains accessible for operational control mapping.

---

### 2. Domain Resources & Schemas

#### 2.1 Framework Versions & Requirements

##### `GET /api/v1/control-mapping/frameworks`
Returns all framework versions registered in the catalog.
- **Query Parameters:**
  - `status` (optional): Filter by `ACTIVE`, `DRAFT`, `RETIRED`.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "count": 4,
    "data": [
      {
        "id": "fw-iso27001-2022",
        "frameworkId": "iso-27001",
        "versionLabel": "2022",
        "editionDate": "2022-10-25",
        "contentKind": "CERTIFIABLE_STANDARD",
        "status": "ACTIVE",
        "expectedRequirementCount": 93,
        "licenceClass": "RESTRICTED_COMMERCIAL"
      }
    ]
  }
  ```

##### `GET /api/v1/control-mapping/frameworks/:id/requirements`
Returns requirements for a framework version with license-aware redaction.
- **Headers:** `X-Content-Redacted: true` (if any requirement was redacted)
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "count": 93,
    "redactedCount": 93,
    "data": [
      {
        "id": "req-iso-27001-a-5-15",
        "frameworkVersionId": "fw-iso27001-2022",
        "requirementCode": "A.5.15",
        "title": "Access control",
        "officialText": null,
        "paraphraseSummary": "Rules to control physical and logical access to information and assets shall be established.",
        "domain": "Organizational controls",
        "category": "IDENTITY_AND_ACCESS",
        "licenceClass": "RESTRICTED_COMMERCIAL",
        "isRedacted": true,
        "redactionNotice": "Official clause text is restricted by RESTRICTED_COMMERCIAL copyright."
      }
    ]
  }
  ```

---

#### 2.2 Business Activities (20 Canonical Categories)

##### `GET /api/v1/control-mapping/business-activities`
Lists operational business activities bridging business operations to controls.
- **Query Parameters:**
  - `category`: Filter by canonical category (e.g. `IDENTITY_AND_ACCESS`, `VULNERABILITY_MANAGEMENT`).
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "count": 20,
    "data": [
      {
        "id": "act-iam-01",
        "activityCode": "ACT-IAM-01",
        "primaryCategory": "IDENTITY_AND_ACCESS",
        "name": "Enterprise Identity Life-Cycle Management",
        "businessObjective": "Enforce governed cryptographic identity and access lifecycles across enterprise assets.",
        "suggestedDepartment": "IT Security",
        "createdAt": "2026-11-18T10:00:00.000Z"
      }
    ]
  }
  ```

---

#### 2.3 Unified Controls ("Implement Once")

##### `POST /api/v1/control-mapping/controls`
Registers a new common control objective.
- **Access:** Platform Admin only.
- **Request Body:**
  ```json
  {
    "title": "Centralized Multi-Factor Authentication",
    "objective": "Enforce phishing-resistant multi-factor authentication on all endpoints.",
    "category": "IDENTITY_AND_ACCESS",
    "activityId": "act-iam-01",
    "frequency": "CONTINUOUS"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "cco-uuid",
      "controlId": "SK-IAM-001",
      "ccoCode": "SK-IAM-001",
      "contentVersion": 1,
      "status": "DRAFT"
    }
  }
  ```

---

#### 2.4 Control Mappings (6-Relationship Semantic Model)

##### `POST /api/v1/control-mapping/mappings`
Proposes a new mapping link between a standard requirement and a Unified Control.
- **Access:** CISO, Compliance Manager, GRC Manager.
- **Request Body:**
  ```json
  {
    "sourceRequirementId": "req-iso-27001-a-5-15",
    "targetKind": "CCO",
    "targetCcoId": "cco-uuid",
    "relationship": "PARTIAL_ALIGNMENT",
    "coverageBand": 75,
    "residualGap": "Unified control covers logical cloud IAM but does not mandate physical keycard revocation.",
    "rationale": "High alignment on directory services and RBAC with identified physical scope gap."
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "map-uuid",
      "relationship": "PARTIAL_ALIGNMENT",
      "coverageBand": 75,
      "validationStatus": "PROPOSED",
      "proposedBy": "user-ciso-01"
    }
  }
  ```

##### `POST /api/v1/control-mapping/mappings/:id/validate`
Validates / approves a proposed mapping.
- **Access:** CISO, Compliance Manager.
- **Enforcement:** Four-Eyes Rule (`ctx.userId !== mapping.proposedBy`).
- **Headers:** `If-Match: "1"` (optimistic locking)
- **Request Body:**
  ```json
  {
    "action": "VALIDATE",
    "reason": "Reviewed technical scope and verified 75% coverage band with recorded physical gap."
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "map-uuid",
      "validationStatus": "VALIDATED",
      "validatedBy": "user-compliance-reviewer",
      "validatedAt": "2026-11-18T10:45:00.000Z"
    }
  }
  ```

---

#### 2.5 Independent Applicability Determinations

##### `POST /api/v1/control-mapping/applicability`
Proposes an applicability determination for a standard requirement.
- **Request Body:**
  ```json
  {
    "requirementId": "req-iso-27001-a-8-2",
    "status": "NOT_APPLICABLE",
    "justification": "Organization operates exclusively serverless cloud infrastructure with zero on-premise hardware.",
    "reviewDueOn": "2027-11-18T00:00:00.000Z"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "requirementId": "req-iso-27001-a-8-2",
      "status": "NOT_APPLICABLE_PENDING_APPROVAL",
      "proposedBy": "user-ciso-01"
    }
  }
  ```

##### `POST /api/v1/control-mapping/applicability/:requirementId/approve`
Approves a Not-Applicable determination with Four-Eyes sign-off.
- **Enforcement:** Approver must differ from proposer.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "requirementId": "req-iso-27001-a-8-2",
      "status": "NOT_APPLICABLE",
      "approvedBy": "user-independent-auditor",
      "approvedAt": "2026-11-18T10:46:00.000Z"
    }
  }
  ```

---

#### 2.6 Tenant Control Overrides & Upgrades

##### `POST /api/v1/control-mapping/tenant-controls/adopt`
Adopts a master control into the tenant's operational control environment.
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "override-uuid",
      "masterControlId": "SK-IAM-001",
      "pinnedVersion": 1,
      "divergenceFlag": false,
      "adoptionStatus": "ADOPTED"
    }
  }
  ```

##### `GET /api/v1/control-mapping/tenant-controls/:masterControlId/diff`
Inspects upstream master changes against local customisations.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "hasUpdate": true,
      "masterVersion": 2,
      "pinnedVersion": 1,
      "isDivergent": true,
      "fieldDiffs": {
        "title": {
          "master": "Centralized Multi-Factor Authentication v2",
          "local": "Acme MFA with Hardware Tokens"
        }
      }
    }
  }
  ```

---

#### 2.7 Readiness Engine API

##### `GET /api/v1/control-mapping/readiness/:frameworkVersionId`
Computes real-time mathematical readiness score and gap deductions.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "frameworkCode": "iso-27001",
      "frameworkVersion": "2022",
      "asOf": "2026-11-18T10:45:00.000Z",
      "denominator": 92,
      "counts": {
        "requirements": 93,
        "applicable": 92,
        "notApplicable": 1,
        "notAssessed": 0,
        "covered": 70,
        "partiallyCovered": 10,
        "notCovered": 12,
        "blockedByDependency": 0
      },
      "readinessPercent": 81.5,
      "formula": "(sum of credited coverage 75.0 ÷ 92 applicable requirements) × 100 = 81.5%"
    }
  }
  ```

---

#### 2.8 Durable Cryptographic Audit Ledger

##### `GET /api/v1/control-mapping/audit/verify`
Verifies the tamper-evident cryptographic hash chain of the audit log.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "intact": true,
      "verifiedCount": 42
    }
  }
  ```
