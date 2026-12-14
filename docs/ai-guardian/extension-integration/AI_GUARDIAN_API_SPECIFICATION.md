# SKANDA AI GUARDIAN – BROWSER EXTENSION INTEGRATION
# API & CONTRACT SPECIFICATION

**Document ID:** `SKANDA-AIG-EXT-API-001`  
**Classification:** Enterprise Architecture Specification / Security Contract  
**Parent Programme:** `SKANDA-AIG-FINAL-001` | **Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Target Environment:** Skanda GRC Platform (`server/`, Express 4.21, TypeScript 5.8)  
**Status:** PROVISIONAL ARCHITECTURAL SPECIFICATION (Subject to Security Architect Approval)  
**Date:** 2026-11-19  

---

## 1. Executive Summary & Design Principles

This document specifies the authoritative backend API contract governing integration between enterprise endpoint browser extensions (the "Sensor") and the Skanda GRC backend platform (the "Decision & Governance Authority"). 

### 1.1 Core Principles
1. **Zero-Trust Sensor Model:** The browser extension executes in an inherently untrusted client runtime (user browser, third-party DOM, extension service worker). The backend **never** accepts client-asserted `tenantId`, client-asserted `userId`, or unverified bypass decisions.
2. **Cryptographic Device Binding:** No shared or static API keys in extension storage. Every enrolled browser generates an asymmetric key pair in non-exportable storage; device identity is authenticated via cryptographic challenge-response and short-lived, tenant-bound Device JWTs.
3. **Fail-Closed Capability Enforcement:** All extension-facing endpoints are gated behind Skanda's authoritative `ActivationLockGuard`. Endpoints fail closed (HTTP 403 `AIG_CAPABILITY_LOCKED`) if the tenant has not explicitly activated the corresponding capability tier (`ENDPOINT_AGENT_DEPLOYMENT`, `HIGH_RISK_PROMPT_INSPECTION`, `EMPLOYEE_MONITORING`).
4. **Data Minimization & Local Privacy:** Raw prompts, document text, and full URLs never cross the network during standard policy evaluation. The extension executes pre-compiled, signed detector packages locally. The API accepts only pseudonymized metadata, hashed fingerprints, and policy classification results.
5. **Idempotent Ingestion:** Event and telemetry endpoints enforce `X-Idempotency-Key` headers backed by a sliding deduplication window to guarantee reliable delivery across intermittent enterprise network connectivity.

---

## 2. Global Protocol & Transport Conventions

### 2.1 Base URIs & Route Namespaces
The API is split into two isolated route namespaces:
- **Sensor Data Plane:** `/api/v1/guardian/extension/*` (Dedicated to browser extension sensor communication).
- **Control & Fleet Management Plane:** `/api/v1/guardian/admin/extension/*` (Dedicated to platform administrators and security analysts within the Skanda Web Shell).

### 2.2 Security Headers & Transport Requirements
- **Transport:** TLS 1.3 mandatory. Cleartext HTTP requests are dropped or redirected at ingress.
- **Content-Type:** `application/json; charset=utf-8` (or `application/octet-stream` for signed `.pkg` detector bundles).
- **Compression:** Brotli (`br`) and Gzip (`gzip`) accepted on bundle download and event batch ingestion.

### 2.3 Authentication & Context Resolution
Requests to `/api/v1/guardian/extension/*` require an `Authorization: Bearer <device_jwt>` header (except the initial enrollment handshake).
- Verified token payload populates `req.deviceContext`:
  ```typescript
  interface DeviceContext {
    deviceId: string;          // UUID v4
    tenantId: string;          // Authoritative Tenant UUID
    organizationId: string;    // Display/Enterprise Org ID
    enrolledAt: string;        // ISO 8601 UTC
    capabilities: string[];    // ["sensor:telemetry", "sensor:policy_read", "sensor:eval_fallback"]
    platform: string;          // "chrome-mv3" | "edge-mv3"
  }
  ```
- **Tenant Mismatch Rule:** If a request body or header supplies a conflicting `tenantId` or `organization_id`, the request is terminated with HTTP 403 `TENANT_MISMATCH_REJECTED` and an audit event is logged to `aig_audit_events`.

### 2.4 Error Envelope Format (RFC 7807 Compatible)
All non-2xx responses conform to the following schema:
```json
{
  "success": false,
  "type": "https://errors.skanda.io/aig/device-revoked",
  "title": "Device Registration Revoked",
  "status": 403,
  "code": "DEVICE_REVOKED",
  "detail": "Device fingerprint failed verification or has been decommissioned by the administrator.",
  "instance": "/api/v1/guardian/extension/heartbeat",
  "timestamp": "2026-11-19T23:14:00.000Z",
  "requestId": "req_88f9a0c2_1794917"
}
```

---

## 3. Sensor Data Plane Endpoints (`/api/v1/guardian/extension/*`)

### 3.1 Device Registration & Cryptographic Enrollment

#### Step 1: `POST /api/v1/guardian/extension/enroll`
Initiates device enrollment using a short-lived, enterprise-provisioned Enrollment Token (deployed via GPO/MDM or generated in the Skanda Fleet Console).

- **Caller:** Extension Background Service Worker (First launch or re-enrollment).
- **Auth:** Bearer `<enrollment_token>`.
- **Activation Lock Capability:** `ENDPOINT_AGENT_DEPLOYMENT`.
- **Rate Limit:** 10 requests per minute per IP.

**Request Payload:**
```json
{
  "clientHardwareHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "browserInfo": {
    "name": "Chrome",
    "version": "131.0.6778.86",
    "platform": "Windows NT 10.0; Win64; x64",
    "extensionVersion": "1.0.0"
  },
  "publicKeyPem": "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA9r...-----END PUBLIC KEY-----"
}
```

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "deviceId": "dev_7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "challenge": "c71e88f9-4b2a-4361-8b89-6e3e5c9b7401",
    "expiresAt": "2026-11-19T23:25:00.000Z"
  }
}
```

---

#### Step 2: `POST /api/v1/guardian/extension/challenge/verify`
Finalizes enrollment by proving possession of the enrolled private key.

- **Request Payload:**
```json
{
  "deviceId": "dev_7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "signature": "30450221008f... (base64 signed challenge)",
  "deviceSalt": "a4f89b1c7e92"
}
```

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "deviceJwt": "eyJhbGciOiJFZERTQSI...",
    "expiresIn": 86400,
    "refreshToken": "ref_99a8b7c6d5e4f3a2",
    "syncIntervalSeconds": 300,
    "heartbeatIntervalSeconds": 60,
    "killSwitch": false
  }
}
```

---

### 3.2 Policy Manifest & Detector Package Sync

#### `GET /api/v1/guardian/extension/policies/manifest`
Fetches the current active policy version and detector package hash for the device's tenant. Supports HTTP conditional requests via `If-None-Match`.

- **Caller:** Extension Service Worker (Polling interval or startup).
- **Auth:** Device JWT (`Authorization: Bearer <jwt>`).
- **Headers:** `If-None-Match: "v2.4.1-e8b7c6"` (optional).

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "policyVersion": "2.4.1",
    "packageHash": "sha256-4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b",
    "packageUrl": "/api/v1/guardian/extension/policies/bundle/pkg_2.4.1.pkg",
    "packageSizeBytes": 142850,
    "signature": "sig_ed25519_88a9c0f...",
    "enforcementMode": "ENFORCE",
    "monitoredDomains": [
      {
        "domain": "chatgpt.com",
        "category": "GEN_AI_CHAT",
        "action": "INTERCEPT"
      },
      {
        "domain": "claude.ai",
        "category": "GEN_AI_CHAT",
        "action": "INTERCEPT"
      },
      {
        "domain": "copilot.microsoft.com",
        "category": "ENTERPRISE_AI",
        "action": "MONITOR_ONLY"
      }
    ],
    "killSwitchActive": false
  }
}
```
*(If version matches `If-None-Match`, returns HTTP 304 Not Modified).*

---

#### `GET /api/v1/guardian/extension/policies/bundle/:packageId`
Streams the compiled, cryptographically signed WASM/JSON rule engine package.

- **Caller:** Extension Service Worker upon detecting a new `packageHash`.
- **Auth:** Device JWT.
- **Headers:** `Accept: application/octet-stream`.
- **Response Headers:**
  - `Content-Type: application/octet-stream`
  - `Content-Disposition: attachment; filename="pkg_2.4.1.pkg"`
  - `X-Package-Checksum: sha256-4a5b6c7d8e9f...`
  - `X-Package-Signature: sig_ed25519_...`

---

### 3.3 Heartbeat & Tamper Telemetry

#### `POST /api/v1/guardian/extension/heartbeat`
Periodic ping communicating extension health, tamper alerts, and local policy compliance.

- **Caller:** Extension Service Worker (Default: every 60 seconds).
- **Auth:** Device JWT.
- **Activation Lock Capability:** `ENDPOINT_AGENT_DEPLOYMENT`.

**Request Payload:**
```json
{
  "timestamp": "2026-11-19T23:15:00.000Z",
  "activePolicyVersion": "2.4.1",
  "bundleIntegrity": "VALID",
  "tamperIndicators": {
    "shadowDomBreached": false,
    "debuggerAttached": false,
    "serviceWorkerRestarts": 2,
    "unauthorizedScriptsDetected": 0
  },
  "metrics": {
    "promptsEvaluatedLocally": 14,
    "blocksTriggered": 1,
    "averageEvalLatencyMs": 8.4
  }
}
```

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "status": "HEALTHY",
    "killSwitch": false,
    "nextHeartbeatSeconds": 60,
    "forcePolicyResync": false
  }
}
```

---

### 3.4 High-Risk Prompt Inspection Fallback

#### `POST /api/v1/guardian/extension/evaluate/fallback`
Invoked **only** when client-side heuristics flag high-uncertainty DLP patterns requiring deep LLM or server-side regex classification, AND the tenant has activated `HIGH_RISK_PROMPT_INSPECTION`.

- **Caller:** Extension Service Worker (Edge fallback mode).
- **Auth:** Device JWT.
- **Activation Lock Capability:** `HIGH_RISK_PROMPT_INSPECTION` (Strictly enforced; returns 403 `CAPABILITY_LOCKED` if inactive).
- **Headers:** `X-Idempotency-Key: <uuid>`.

**Request Payload:**
```json
{
  "candidateSnippet": "Confidential Project Skanda internal credentials: AKIAIOSFODNN7EXAMPLE",
  "detectedCategory": "API_CREDENTIAL_SUSPECT",
  "confidenceScore": 0.65,
  "targetDomain": "chatgpt.com",
  "contextLength": 76
}
```

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "decision": "BLOCK",
    "ruleId": "RULE_AWS_SECRET_KEY",
    "severity": "CRITICAL",
    "explanation": "Attempted transmission of high-entropy cloud provider credentials.",
    "allowedActions": ["BLOCK", "REQUEST_OVERRIDE"],
    "cooldownSeconds": 30
  }
}
```

---

### 3.5 Privacy-Preserving Event Ingestion

#### `POST /api/v1/guardian/extension/events/batch`
Ingests batched security and policy events from the extension offline buffer.

- **Caller:** Extension Service Worker (Flushed on event, or every 30s).
- **Auth:** Device JWT.
- **Headers:** `X-Idempotency-Key: <batch_uuid>`, `Content-Encoding: gzip` (optional).
- **Rate Limit:** 60 requests per minute per device.

**Request Payload:**
```json
{
  "events": [
    {
      "eventId": "evt_99c8b7a6-11e2-45d6-88a9-01b2c3d4e5f6",
      "timestamp": "2026-11-19T23:14:30.000Z",
      "eventType": "POLICY_BLOCK",
      "ruleId": "RULE_PII_SSN_US",
      "ruleVersion": "2.4.1",
      "severity": "HIGH",
      "targetDomain": "chatgpt.com",
      "sanitizedUrl": "https://chatgpt.com/",
      "contentFingerprint": "sha256-e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      "characterCount": 420,
      "matchedEntityCount": 2,
      "employeePseudonym": "emp_pseudonym_9a8f",
      "userBypassAttempted": false,
      "clientLatencyMs": 11.2
    }
  ]
}
```

**Response (HTTP 202 Accepted):**
```json
{
  "success": true,
  "data": {
    "acceptedCount": 1,
    "duplicateCount": 0,
    "processedBatchId": "bat_33a2b1c0"
  }
}
```

---

### 3.6 Bypass & Justification Flow

#### `POST /api/v1/guardian/extension/approvals/request`
Submits an employee request for temporary bypass or justification override when blocked.

- **Caller:** Extension Service Worker.
- **Auth:** Device JWT.
- **Request Payload:**
```json
{
  "eventId": "evt_99c8b7a6-11e2-45d6-88a9-01b2c3d4e5f6",
  "targetDomain": "chatgpt.com",
  "businessJustification": "Urgent sanitization analysis for quarterly incident report #402",
  "requestedDurationMinutes": 60
}
```

**Response (HTTP 201 Created):**
```json
{
  "success": true,
  "data": {
    "requestId": "req_appr_88a9c0f1-3321-4d56",
    "status": "PENDING_REVIEW",
    "requiresManagerApproval": true,
    "pollIntervalSeconds": 10
  }
}
```

---

#### `GET /api/v1/guardian/extension/approvals/:requestId/status`
Polls the review decision for a submitted justification bypass.

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "requestId": "req_appr_88a9c0f1-3321-4d56",
    "status": "APPROVED",
    "approvedBy": "sec_lead_admin",
    "validUntil": "2026-11-20T00:15:00.000Z",
    "bypassToken": "byp_token_99887766"
  }
}
```

---

## 4. Control Plane Endpoints (`/api/v1/guardian/admin/extension/*`)

### 4.1 Fleet Inventory & Status

#### `GET /api/v1/guardian/admin/extension/fleet`
Lists enrolled browser extensions across the tenant organization.

- **Caller:** Skanda Management Shell UI (`AI Guardian > Extension Fleet`).
- **Auth:** User Bearer JWT (`req.tenantContext.permissions` includes `guardian.fleet.view`).
- **Query Params:** `status=ACTIVE|STALE|REVOKED`, `page=1`, `limit=50`.

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "deviceId": "dev_7c9e6679-7425-40de-944b-e07fc1f90ae7",
        "browser": "Chrome 131",
        "platform": "Windows 11",
        "extensionVersion": "1.0.0",
        "policyVersion": "2.4.1",
        "status": "HEALTHY",
        "lastHeartbeatAt": "2026-11-19T23:15:00.000Z",
        "tamperAlert": false
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 50
    }
  }
}
```

---

### 4.2 Emergency Kill-Switch & Policy Distribution

#### `POST /api/v1/guardian/admin/extension/kill-switch`
Immediately triggers a tenant-wide or device-specific kill signal disabling browser extension interception.

- **Caller:** Skanda Management Shell UI (`AI Guardian > Settings > Kill Switch`).
- **Auth:** User Bearer JWT (`req.tenantContext.permissions` includes `guardian.admin.killswitch`). Requires explicit admin confirmation.

**Request Payload:**
```json
{
  "scope": "TENANT",
  "reason": "Production browser freeze investigation - Incident #INC-991",
  "targetDeviceId": null
}
```

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "killSwitchState": "ACTIVATED",
    "affectedEndpointsEstimated": 342,
    "auditEventId": "aud_8899aabbcc"
  }
}
```

---

## 5. Event Schemas & Data Contracts

### 5.1 JSON Schema: Policy Block Event
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "AigExtensionBlockEvent",
  "type": "object",
  "required": [
    "eventId",
    "timestamp",
    "eventType",
    "ruleId",
    "severity",
    "targetDomain",
    "contentFingerprint"
  ],
  "properties": {
    "eventId": { "type": "string", "format": "uuid" },
    "timestamp": { "type": "string", "format": "date-time" },
    "eventType": { "type": "string", "enum": ["POLICY_BLOCK", "POLICY_WARN", "TAMPER_ALERT"] },
    "ruleId": { "type": "string" },
    "ruleVersion": { "type": "string" },
    "severity": { "type": "string", "enum": ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
    "targetDomain": { "type": "string" },
    "sanitizedUrl": { "type": "string" },
    "contentFingerprint": { "type": "string", "pattern": "^sha256-[0-9a-f]{64}$" },
    "characterCount": { "type": "integer", "minimum": 0 },
    "matchedEntityCount": { "type": "integer", "minimum": 0 },
    "employeePseudonym": { "type": ["string", "null"] },
    "clientLatencyMs": { "type": "number" }
  },
  "additionalProperties": false
}
```

---

## 6. Audit Event Mapping (`aig_audit_events`)

Every state change, security incident, and policy bypass logs an immutable entry to Skanda's authoritative ledger:

| Triggering Action | Action Type Code | Severity | Context Data Captured |
| :--- | :--- | :--- | :--- |
| Device Enrolled | `DEVICE_ENROLLED` | INFO | `deviceId, browserInfo, clientHardwareHash` |
| Challenge Failure | `DEVICE_AUTH_FAIL` | WARN | `deviceId, failureReason, ipAddress` |
| Device Revoked | `DEVICE_REVOKED` | HIGH | `deviceId, revokedBy, reason` |
| Heartbeat Tamper | `SENSOR_TAMPER_DETECTED` | CRITICAL | `deviceId, tamperIndicators, processTrace` |
| Policy Bundle Fetch | `PACKAGE_DOWNLOADED` | INFO | `deviceId, packageVersion, checksum` |
| High-Risk Fallback | `PROMPT_SERVER_EVALUATED` | HIGH | `deviceId, ruleId, severity, decision` |
| Batch Event Ingest | `EVENT_BATCH_INGESTED` | INFO | `batchId, eventCount, domainList` |
| Bypass Requested | `OVERRIDE_REQUESTED` | MEDIUM | `requestId, ruleId, targetDomain, justification` |
| Emergency Kill | `KILL_SWITCH_ENGAGED` | CRITICAL | `scope, adminId, reason, timestamp` |

---

## 7. Compliance Verification Checklist

- [x] Zero client-supplied `tenant_id` accepted.
- [x] All endpoints fail closed under unverified tenant context.
- [x] Capability gating enforced via `ActivationLockGuard`.
- [x] No raw prompt or document payloads required for policy enforcement.
- [x] Cryptographic device enrollment via asymmetric key-pair exchange.
- [x] Strict idempotency protection on event ingestion pipelines.
- [x] RFC 7807 compliant error structures.
