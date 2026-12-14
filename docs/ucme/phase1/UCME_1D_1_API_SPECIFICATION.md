# SKANDA UCME: GOVERNED IMPORT REST API SPECIFICATION
**Document Reference:** SKD-UCME-1D-1-API-SPEC  
**Classification:** RESTRICTED — ENTERPRISE API CONTRACT  
**Version:** 1.0.0  
**Release Gate:** **UCME-1D-1**  
**Author:** Principal Enterprise SaaS API Architect, Application Security Architect  

---

## 1. Overview & Mount Paths

All import endpoints are mounted under the canonical prefix:
- Primary: `/api/v1/control-mapping/imports`
- Compatibility Alias: `/api/control-mapping/imports`

### Core Security Mandates:
1. **Strict Token Authentication:** Every endpoint validates Bearer JWT identity and extracts authenticated tenant and role claims via `RequestContext`.
2. **Four-Eyes Segregation:** Database and service-level checks guarantee the approver is excluded from the author set (`creator`, `uploader`, `submitter`, `resolver`).
3. **Optimistic Concurrency:** State changes require matching `row_version` via `If-Match` header to prevent lost updates.
4. **Formula Injection Sanitization:** Exported reports escape cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r`.

---

## 2. Endpoint Specification Table (16 Endpoints)

| HTTP Method | Route Relative Path | Required Role / Policy | Permitted Job State | Primary Function |
| :--- | :--- | :--- | :---: | :--- |
| `POST` | `/imports` | `assertCanCreateImport` | N/A | Spawns a new import job in `DRAFT` state |
| `POST` | `/imports/:id/upload` | `assertCanCreateImport` | `DRAFT` | Ingests JSON/CSV payload, verifies magic bytes, stages records |
| `POST` | `/imports/:id/submit` | `assertCanSubmitImport` | `DRAFT` | Seals batch revision as immutable; advances to `SUBMITTED` |
| `POST` | `/imports/:id/verify-source` | System Worker / Admin | `SUBMITTED` | Scans file integrity and provenance; advances to `VALIDATING` |
| `POST` | `/imports/:id/validate` | System Worker / Admin | `VALIDATING` | Runs deterministic validation rules; advances to `VALIDATED` or `VALIDATION_FAILED` |
| `GET` | `/imports/:id/errors` | `assertCanReadImportHistory` | Any | Retrieves structured blocking and warning validation errors |
| `GET` | `/imports/:id/duplicates` | `assertCanReadImportHistory` | `DUPLICATE_REVIEW` / `CONFLICT_REVIEW` | Retrieves duplicate and conflict candidate pairs |
| `POST` | `/imports/:id/resolve-candidate` | `assertCanResolveConflicts` | Review States | Records human determination (`KEEP_EXISTING` / `SUPERSEDE` / `SKIP`) |
| `POST` | `/imports/:id/submit-for-approval`| `assertCanSubmitImport` | `CONFLICT_REVIEW` | Verifies all candidates resolved; advances to `PENDING_APPROVAL` |
| `POST` | `/imports/:id/approve` | `assertCanApproveImport` | `PENDING_APPROVAL` | Enforces Four-Eyes; binds approval to hash, version, and expiry |
| `POST` | `/imports/:id/reject` | Reviewer / Approver | Any Pre-Publication | Rejects job with mandatory documented reason |
| `POST` | `/imports/:id/publish` | `assertCanPublishImport` | `APPROVED` | Re-checks hash and base version; executes atomic `UnitOfWork` publication |
| `GET` | `/imports/:id` | `assertCanReadImportHistory` | Any | Returns current job metadata, state, revision, and rowVersion |
| `GET` | `/imports` | `assertCanReadImportHistory` | Any | Lists paginated import jobs filtered by scope and status |
| `POST` | `/imports/:id/compensate` | `assertCanCompensateImport` | `PUBLISHED` | Creates a new linked compensating job to supersede/retire content |
| `GET` | `/imports/:id/report` | `assertCanReadImportHistory` | Any | Exports sanitized audit report with neutralized formula injection |

---

## 3. Sample Request & Response Payloads

### 3.1 Job Creation (`POST /imports`)
```json
// Request
{
  "scope": "GLOBAL",
  "targetEntity": "BUSINESS_ACTIVITIES",
  "fileName": "seed-business-activities.json",
  "targetCatalogueVersion": "1.0.0"
}

// Response (201 Created)
{
  "success": true,
  "data": {
    "id": "7f8b9a12-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
    "scope": "GLOBAL",
    "targetEntity": "BUSINESS_ACTIVITIES",
    "fileName": "seed-business-activities.json",
    "currentState": "DRAFT",
    "currentRevision": 1,
    "rowVersion": 1,
    "uploadedBy": "user-platform-admin",
    "createdAt": "2026-11-18T12:00:00.000Z",
    "updatedAt": "2026-11-18T12:00:00.000Z"
  }
}
```

### 3.2 Four-Eyes Approval (`POST /imports/:id/approve`)
```json
// Request
{
  "contentHash": "bfe622da8017ce13...",
  "baseCatalogueVersion": "1.0.0",
  "expiryHours": 72,
  "attestations": {
    "contentReviewed": true,
    "provenanceChecked": true,
    "licenceClassConfirmed": true,
    "independentlyAuthored": true
  }
}

// Response (200 OK)
{
  "success": true,
  "data": {
    "id": "7f8b9a12-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
    "currentState": "APPROVED",
    "approvedBy": "independent-ciso@skanda.local",
    "approvedAt": "2026-11-18T12:30:00.000Z",
    "approvalHash": "bfe622da8017ce13...",
    "approvalExpiresAt": "2026-11-21T12:30:00.000Z",
    "rowVersion": 6
  }
}
```

### 3.3 Four-Eyes Segregation Error (403 Forbidden)
```json
{
  "success": false,
  "code": "FOUR_EYES_IMPORT_VIOLATION",
  "error": "FOUR_EYES_VIOLATION: Segregation of duties violation. The approver cannot be the creator, uploader, submitter, or conflict resolver for this import package."
}
```
