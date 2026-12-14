# SKANDA GUIDED GRC EXPERIENCE (AGX) — API Contracts & Interface Specifications

| Field | Value |
|---|---|
| Document ID | `AGX-0-API-001` |
| Title | REST API Interface Specifications, DTO Schemas & Error Models |
| Phase | `[AGX-0]` Design Gate |
| Status | Approved Interface Specification |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 8 |

---

## 1. Executive Summary & Security Invariants

All AGX endpoints conform to enterprise REST standards, strictly authenticate via the platform session middleware, and enforce tenant boundary isolation (`TenantDbGuard`). 

### Core Security Invariants
1. **Tenant Isolation:** Every request derives tenant context from authenticated JWT claims (`req.user.tenantId`). Tenant ID parameters in URL paths or request bodies must match the token, or the request fails with `403 FORBIDDEN`.
2. **Determinism:** `POST /api/agx/documents/generate-draft` is completely deterministic; given identical inputs, it returns identical outputs.
3. **No Direct Provider Invocation:** AI enrichment calls (`/api/agx/documents/:draftId/enrich-ai`) route exclusively through the Shared AI Gateway (`server/services/ai/gateway/`). During Gateway Mode P, they return synthetic previews with Mode P headers.

---

## 2. Terminology Service API

### 2.1 List Terminology Entries
* **Endpoint:** `GET /api/agx/terminology`
* **Query Parameters:**
  * `locale` (optional, string, default: `'en'`)
  * `search` (optional, string - searches term, beginner wording, and tokens)
* **Response (200 OK):**
```json
{
  "locale": "en",
  "entries": [
    {
      "key": "statement_of_applicability",
      "professionalTerm": "Statement of Applicability (SoA)",
      "beginnerWording": "The checklist of security controls that apply to us (and why)",
      "shortDefinition": "A central governance document listing all Annex A controls, stating whether each is included or excluded with justification.",
      "frameworkReference": {
        "standard": "ISO_27001",
        "clauseOrControl": "Clause 6.1.3 d)"
      },
      "searchTokens": ["soa", "applicability", "annex a", "checklist"]
    }
  ]
}
```

### 2.2 Update User Terminology Preference
* **Endpoint:** `PUT /api/agx/user/terminology-preferences`
* **Request Body:**
```json
{
  "displayMode": "BEGINNER_PRIMARY", // "BEGINNER_PRIMARY" | "PROFESSIONAL_PRIMARY" | "SIDE_BY_SIDE"
  "preferredLocale": "en"
}
```
* **Response (200 OK):**
```json
{
  "userId": "usr_998234",
  "displayMode": "BEGINNER_PRIMARY",
  "preferredLocale": "en",
  "updatedAt": "2026-11-19T11:40:00Z"
}
```

---

## 3. Governed Document Generation API

### 3.1 List Governed Templates
* **Endpoint:** `GET /api/agx/templates`
* **Response (200 OK):**
```json
{
  "templates": [
    {
      "templateKey": "TMPL_ISO27001_CLAUSE_5_2_INFOSEC_POLICY",
      "title": "Information Security Policy",
      "category": "GOVERNANCE",
      "frameworkStandard": "ISO_27001",
      "primaryClause": "5.2",
      "latestVersion": "1.0.0",
      "licensingClassification": "ORIGINAL_POLICY_TEXT"
    }
  ]
}
```

### 3.2 Deterministic Draft Generation
* **Endpoint:** `POST /api/agx/documents/generate-draft`
* **Request Body:**
```json
{
  "templateKey": "TMPL_ISO27001_CLAUSE_5_2_INFOSEC_POLICY",
  "templateVersion": "1.0.0",
  "questionnaireAnswers": {
    "annual_review_month": "November",
    "risk_appetite_level": "BALANCED"
  }
}
```
* **Response (201 Created):**
```json
{
  "draftId": "drf_881239",
  "policyId": "pol_771239",
  "templateKey": "TMPL_ISO27001_CLAUSE_5_2_INFOSEC_POLICY",
  "templateVersion": "1.0.0",
  "engineVersion": "1.0.0-deterministic",
  "inputDigestSha256": "4a7d1ed414474e4033ac29ccb8653d9b...",
  "contentMarkdown": "# Information Security Policy\n\n## 1. Scope...\n[TO BE CONFIRMED – backup retention period not provided]",
  "unresolvedPlaceholders": [
    {
      "placeholderKey": "backup_retention_days",
      "label": "Backup Retention Period",
      "sectionTitle": "Data Protection",
      "impact": "RECOMMENDED_OPERATIONAL"
    }
  ],
  "lifecycleState": "DRAFT",
  "createdByUserId": "usr_998234",
  "generatedAt": "2026-11-19T11:40:00Z"
}
```

### 3.3 AI-Assisted Enrichment (Governed Gateway Seam)
* **Endpoint:** `POST /api/agx/documents/:draftId/enrich-ai`
* **Request Body:**
```json
{
  "sectionToEnrich": "3. Security Objectives",
  "additionalContext": "We operate a serverless fintech payment service on Google Cloud."
}
```
* **Response (200 OK — Under Gateway Mode P):**
```json
{
  "draftId": "drf_881239",
  "gatewayMode": "MODE_P_MOCK_SEAM",
  "notice": "AI assistance is currently operating in Governed Preview Mode (Mode P). Standard template text has been applied.",
  "enrichedMarkdown": "### 3. Security Objectives\n* Maintain 99.99% availability for payment APIs.\n* Enforce zero plain-text PAN storage.\n*(Drafted via Mode P Deterministic Synthesizer)*",
  "isMockResponse": true
}
```

---

## 4. Policy Acknowledgement API (AGX-4 Design)

### 4.1 Record Employee Acknowledgement
* **Endpoint:** `POST /api/policies/:policyId/acknowledgements`
* **Request Body:**
```json
{
  "policyVersion": "1.0.0",
  "policyContentSha256": "9b12d8a4f913...",
  "attestationStatementAccepted": true
}
```
* **Response (201 Created):**
```json
{
  "acknowledgementId": "ack_554129",
  "tenantId": "tnt_001",
  "policyId": "pol_771239",
  "policyVersion": "1.0.0",
  "signedByUserId": "usr_998234",
  "signedAt": "2026-11-19T11:40:00Z",
  "hmacSignature": "d38a29b47cf8e1...",
  "receiptStatus": "CRYPTOGRAPHICALLY_VERIFIED"
}
```

---

## 5. Error Representation Contract

All errors return RFC 7807 compliant JSON:
```json
{
  "type": "https://api.skanda.io/errors/SEGREGATION_OF_DUTIES_VIOLATION",
  "title": "Segregation of Duties Violation",
  "status": 403,
  "detail": "Policy author cannot approve their own policy draft. Independent compliance officer approval required.",
  "instance": "/api/policies/pol_771239/approve",
  "timestamp": "2026-11-19T11:40:00Z"
}
```
