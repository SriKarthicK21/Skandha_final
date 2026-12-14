# SKANDA LIRA: REST API SPECIFICATION (v2)
## Stage LIRA-1A: Candidate Endpoint Architecture, Request Schemas & Security Contracts
**Document Reference:** `SKD-LIRA-1A-API-001`  
**Classification:** RESTRICTED — ENTERPRISE API SPECIFICATION  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Enterprise SaaS API Architect, Principal Backend Engineer, Application Security Architect  
**Status:** **Implemented and verified**

---

### 1. Architectural Conventions & Universal Invariants

All candidate endpoints under `/api/v1/lira/*` adhere to Skanda's hardened enterprise API standard:

1. **Authentication & Identity:** Enforces Bearer JWT verification. Tenant context (`tenantId`) and actor credentials (`userId`, `role`, `permissions`) are cryptographically derived exclusively from token claims via `RequestContext.ts`.
2. **Authorization via PolicyRegistry:** Every route is guarded by a declared policy in `PolicyRegistry.ts`. If an endpoint lacks an explicit policy check, automated security tests fail closed.
3. **DtoSerializer & Privacy Protection:** All response payloads pass through `DtoSerializer.ts`, enforcing:
   - License-aware content redaction (`RESTRICTED_COMMERCIAL` clauses redacted unless tenant is licensed).
   - Privilege and existence-leak filtering (unauthorized users receive `HTTP 404 Not Found`).
4. **Concurrency & Idempotency:** State-mutating requests (`PUT`, `PATCH`) require an `If-Match` header bearing the entity's `row_version`. Mismatched versions return `HTTP 409 Conflict`.
5. **Auditing:** Every mutation and access to restricted matter records appends an immutable, hash-chained event to `AuditLedger.ts`.

---

### 2. Candidate Endpoint Coverage Matrix (32 Operations)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        LIRA CANDIDATE REST API MATRIX                                  │
├───────────────────┬─────────────────────────────────────────────────┬──────────────────┤
│ Method & Route    │ Operation Summary & Governance Constraints      │ RBAC / ABAC Policy│
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /sources     │ List registered legal sources with pagination   │ lira.source.read │
│ POST /sources     │ Register a new legal source (quarantined)       │ lira.source.admin│
│ POST /sources/:id/verify │ Promote source trust level via Four-Eyes │ lira.source.verify│
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /jurisdictions│ List hierarchical jurisdictions and authorities│ lira.jurisdiction.read│
│ POST /jurisdictions│ Add or update jurisdiction membership validity │ lira.jurisdiction.admin│
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /documents   │ List legal documents (Acts, Rules, Circulars)   │ lira.doc.read    │
│ POST /documents   │ Register a legal document instrument            │ lira.doc.admin   │
│ GET  /documents/:id/versions │ List bitemporal document versions    │ lira.doc.read    │
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /provisions  │ Query granular provisions by document / citation│ lira.prov.read   │
│ GET  /provisions/as-of │ Point-in-time "as in force on date D" query│ lira.prov.read   │
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /matters     │ List matters (server-filtered; zero leak)       │ lira.matter.list │
│ POST /matters     │ Create a tenant legal matter                    │ lira.matter.create│
│ GET  /matters/:id │ Retrieve matter detail (requires participant ACL│ lira.matter.read │
│ PATCH /matters/:id│ Update matter metadata (concurrency locked)     │ lira.matter.edit │
│ POST /matters/:id/privilege │ Set privilege (qualified lawyer only) │ lira.matter.privilege│
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /interpretations │ List interpretations for a matter / provision│ lira.interp.read│
│ POST /interpretations │ Draft a legal interpretation                │ lira.interp.draft│
│ POST /interpretations/:id/submit │ Submit for formal legal review   │ lira.interp.submit│
│ POST /interpretations/:id/review │ Record qualified reviewer findings│ lira.interp.review│
│ POST /interpretations/:id/approve│ Four-Eyes hash-bound approval    │ lira.interp.approve│
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /obligations │ List normalised regulatory obligations (global) │ lira.oblig.read  │
│ GET  /obligations/:id/provisions │ Trace lineage to legal provisions│ lira.oblig.read  │
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /questionnaires │ List applicability questionnaires and rules │ lira.quest.read  │
│ POST /evaluator/assess │ Deterministic applicability calculation    │ lira.eval.run    │
│ POST /applicability/decide │ Four-Eyes sign-off on applicability   │ lira.applic.decide│
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /changes     │ List verified regulatory change events          │ lira.change.read │
│ GET  /changes/:id/tenant-impact │ Isolated per-tenant impact analysis│ lira.change.impact│
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /qualifications │ List user professional qualifications        │ lira.qual.read   │
│ POST /qualifications/grant │ Four-Eyes credential verification grant│ lira.qual.grant  │
│ POST /qualifications/revoke│ Immediate credential revocation        │ lira.qual.revoke │
├───────────────────┼─────────────────────────────────────────────────┼──────────────────┤
│ GET  /dashboard/metrics │ Persisted legal governance metrics        │ lira.dash.view   │
└───────────────────┴─────────────────────────────────────────────────┴──────────────────┘
```

---

### 3. Standard Request and Response Schemas

#### 3.1 Point-in-Time Provision Query (`GET /api/v1/lira/provisions/as-of`)
```json
{
  "jurisdiction": "IN",
  "documentCode": "doc-in-dpdp-act-2023",
  "provisionCode": "SEC-04",
  "asOfDate": "2026-01-01T00:00:00Z",
  "viewpoint": "TRANSACTION_TIME_BELIEF"
}
```
**Response (`HTTP 200 OK`):**
```json
{
  "provisionId": "7b82e140-5f21-4d3b-9a1c-8e47f2019a32",
  "provisionCode": "SEC-04",
  "citation": "Section 4, DPDP Act 2023",
  "effectiveStatus": "IN_FORCE",
  "validFrom": "2025-11-13T00:00:00Z",
  "validTo": null,
  "recordedAt": "2025-11-14T09:30:00Z",
  "isAuthoritativeLanguage": true,
  "language": "en-IN",
  "paraphrasedSummary": "Personal data may be processed only for lawful purposes with affirmative consent or legitimate statutory uses.",
  "officialText": null,
  "isRedacted": true,
  "authorityClass": "BINDING_PRIMARY_LEGISLATION"
}
```

#### 3.2 Privilege Assertion (`POST /api/v1/lira/matters/:id/privilege`)
```json
{
  "privilegeDesignation": "PRIVILEGED",
  "privilegeBasis": "Legal advice provided in anticipation of regulatory enforcement proceedings under Section 33 of the DPDP Act 2023.",
  "jurisdictionId": "9f21a40e-7c18-4a92-b83d-1a92e401827b",
  "counselQualificationId": "4c81092e-3a1b-4f92-9182-7e0182937482"
}
```
**Response (`HTTP 200 OK`):**
```json
{
  "matterId": "mat-2026-0042",
  "privilegeDesignation": "PRIVILEGED",
  "effectiveClassification": "RESTRICTED",
  "privilegeAssertedAt": "2026-11-18T13:30:00Z",
  "assertedBy": "counsel.jane@enterprise.com",
  "qualificationVerified": true,
  "aiExclusionEnforced": true,
  "auditEventId": "evt-aud-91827401"
}
```
