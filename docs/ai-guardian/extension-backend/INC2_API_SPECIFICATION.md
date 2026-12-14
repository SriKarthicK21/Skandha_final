# SKANDA AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# REST API SPECIFICATION: DEVICE ENROLLMENT & TELEMETRY GATEWAY

**Document ID:** `SKANDA-AIG-EXT-API-SPEC-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Base Mount Path:** `/api/v1/ai-guardian/device`  
**Authentication Profiles:** `Human Bearer Token (Admin)`, `RFC 9068 at+jwt with RFC 9449 DPoP (Extension)`  
**Activation Lock Capability:** `EXTERNAL_INTEGRATIONS`  
**Status:** `ACTIVE SPECIFICATION`  
**Author:** AI Guardian API & Security Architecture Team  
**Date:** 2026-11-20  

---

## 1. GLOBAL CONVENTIONS, ERROR HANDLING & HEADERS

### 1.1 Content Negotiation & Security Headers
* All request and response bodies MUST use `application/json; charset=utf-8`.
* All device authentication requests MUST present:
  - `Authorization: DPoP <access_token>`
  - `DPoP: <dpop_proof_jwt>`
* Requests carrying unknown, client-asserted tenant or organization fields (e.g., `body.tenantId`, `headers['x-tenant-id']`) are **strictly rejected with HTTP 400 Validation Error** and audited.

### 1.2 Enumeration-Resistant Error Responses
To prevent enumeration of enrollment codes, device identifiers, or tenant boundaries, authentication and enrollment failures return identical generic responses:
```json
{
  "success": false,
  "error": "Invalid enrollment request or challenge parameters",
  "code": "ENROLLMENT_INVALID"
}
```
*The specific failure reason (e.g., `SECRET_EXPIRED`, `CHALLENGE_REPLAYED`, `CURVE_INVALID`) is recorded exclusively within the internal tamper-evident audit ledger.*

---

## 2. DETAILED ENDPOINT INVENTORY

### 2.1 `POST /api/v1/ai-guardian/device/enroll/initiate`
* **Purpose:** Generates a new enrollment invitation and 256-bit CSPRNG enrollment secret.
* **Caller:** Authenticated Tenant Administrator (Human Web Session).
* **Authorization:** Verified `TenantScope` + Permission `ai_guardian.device.enroll`.
* **Activation Lock:** Governed by `EXTERNAL_INTEGRATIONS`.
* **Idempotency:** Non-idempotent; each invocation creates an independent enrollment record.
* **Request Body:**
  ```json
  {
    "associationMode": "ADMIN_BOUND",
    "preBoundUserId": "usr_7f8a9b0c",
    "expiresInMinutes": 60,
    "maxAttempts": 3
  }
  ```
* **Response Body (HTTP 201 Created):**
  ```json
  {
    "success": true,
    "enrollmentId": "enr_d6a4f2e8-9b1c-4e3d",
    "enrollmentSecret": "sec_0a1b2c3d4e5f...64hex",
    "expiresAt": "2026-11-20T02:15:00.000Z",
    "maxAttempts": 3
  }
  ```
* **Security Notice:** `enrollmentSecret` is displayed once to the caller. The database stores only `sha256(enrollmentSecret)`.
* **Audit Event:** `AIG_ENROLLMENT_INITIATED` (Actor: Admin User ID, Tenant: Tenant ID).

---

### 2.2 `POST /api/v1/ai-guardian/device/enroll/begin`
* **Purpose:** Extension presents enrollment secret and SPKI public key; server validates key, pre-allocates device, and issues challenge nonce.
* **Caller:** Unauthenticated Extension Client (Background Context).
* **Rate Limit:** 5 requests / minute per source IP; 3 failed attempts per secret before lockout.
* **Activation Lock:** Governed by `EXTERNAL_INTEGRATIONS`.
* **Idempotency:** Idempotent when called with identical secret and identical public key.
* **Request Body:**
  ```json
  {
    "enrollmentSecret": "sec_0a1b2c3d4e5f...64hex",
    "publicKeySpki": "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...",
    "metadata": {
      "browserFamily": "CHROMIUM",
      "extensionVersion": "0.1.0",
      "installId": "inst_9a8b7c6d"
    }
  }
  ```
* **Response Body (HTTP 200 OK):**
  ```json
  {
    "success": true,
    "deviceId": "aig_dev_8f9a0b1c2d3e4f5a",
    "challengeNonce": "chn_f7e6d5c4b3a2...64hex",
    "expiresAt": "2026-11-20T01:16:00.000Z"
  }
  ```
* **Validation Rules:**
  - `enrollmentSecret` checked via constant-time SHA-256 comparison.
  - `publicKeySpki` validated strictly as named curve `P-256` (65-byte uncompressed point).
  - Challenge nonce has strict 60-second TTL.
* **Audit Event:** `AIG_ENROLLMENT_BEGUN`.

---

### 2.3 `POST /api/v1/ai-guardian/device/enroll/complete`
* **Purpose:** Extension submits cryptographic proof-of-possession signature; server verifies signature, activates device, and issues access credentials.
* **Caller:** Unauthenticated Extension Client.
* **Activation Lock:** Governed by `EXTERNAL_INTEGRATIONS`.
* **Idempotency:** Single-use atomic update. Subsequent calls with identical payload fail.
* **Request Body:**
  ```json
  {
    "enrollmentId": "enr_d6a4f2e8-9b1c-4e3d",
    "deviceId": "aig_dev_8f9a0b1c2d3e4f5a",
    "signature": "MEYCIQDx...base64",
    "encoding": "P1363"
  }
  ```
* **Response Body (HTTP 200 OK):**
  ```json
  {
    "success": true,
    "accessToken": "eyJhbGciOiJFUzI1NiIs...",
    "tokenType": "DPoP",
    "expiresIn": 900,
    "scope": "ai_guardian.heartbeat",
    "deviceThumbprint": "aig_dev_0a1b2c3d..."
  }
  ```
* **Atomic Transaction Execution:**
  1. Conditionally updates challenge: `UPDATE ... SET consumed = 1 WHERE id = ? AND consumed = 0 AND expires_at > now`.
  2. Updates enrollment: `UPDATE ... SET status = 'COMPLETED'`.
  3. Updates device: `UPDATE ... SET status = 'ACTIVE', enrolled_at = datetime('now')`.
  4. Writes audit event `AIG_DEVICE_ENROLLED`.
* **Failure Semantics:** Any verification failure burns the challenge and increments the enrollment's attempt counter.

---

### 2.4 `POST /api/v1/ai-guardian/device/token/renew`
* **Purpose:** Renews access token using cryptographic proof of possession without long-lived client secrets.
* **Caller:** Extension Client holding active or near-expiry token.
* **Authentication:** `Authorization: DPoP <token>` + `DPoP: <proof_jwt>`.
* **Activation Lock:** Governed by `EXTERNAL_INTEGRATIONS`.
* **Request Body:**
  ```json
  {
    "deviceId": "aig_dev_8f9a0b1c2d3e4f5a"
  }
  ```
* **Response Body (HTTP 200 OK):**
  ```json
  {
    "success": true,
    "accessToken": "eyJhbGciOiJFUzI1NiIs...",
    "tokenType": "DPoP",
    "expiresIn": 900
  }
  ```
* **Revocation Guard:** If device status is `SUSPENDED` or `REVOKED`, renewal is refused with HTTP 403 Forbidden.

---

### 2.5 `POST /api/v1/ai-guardian/device/heartbeat` (Tier 1 Default)
* **Purpose:** Periodically reports extension status, updates last active timestamp, and pulls server directive.
* **Caller:** Active Enrolled Extension Client.
* **Authentication:** `Authorization: DPoP <token>` + `DPoP: <proof_jwt>`.
* **Activation Lock:** Governed by `EXTERNAL_INTEGRATIONS`.
* **Rate Limit:** Maximum 1 request per 60 seconds per device.
* **Payload Cap:** Max request body size 2 KB.
* **Request Body:**
  ```json
  {
    "clientVersion": "0.1.0",
    "acknowledgedPolicyVersion": "pol_2026_01"
  }
  ```
* **Response Body (HTTP 200 OK):**
  ```json
  {
    "success": true,
    "serverStatus": "ACTIVE",
    "minimumClientVersion": "0.1.0",
    "nextHeartbeatIntervalSeconds": 300
  }
  ```
* **Write Coalescing Rule:** Database `last_heartbeat` timestamp is updated **at most once every 5 minutes** per device to prevent database write churn. In-memory cache handles intermediate heartbeats.

---

### 2.6 Administrative Device Management Endpoints
* **`GET /api/v1/ai-guardian/device`**: Lists registered devices for caller's tenant (`ai_guardian.device.view`).
* **`GET /api/v1/ai-guardian/device/:id`**: Retrieves specific device details. Returns 404 on cross-tenant requests.
* **`POST /api/v1/ai-guardian/device/:id/suspend`**: Temporarily freezes device (`ai_guardian.device.suspend`).
* **`POST /api/v1/ai-guardian/device/:id/reinstate`**: Re-activates suspended device.
* **`POST /api/v1/ai-guardian/device/:id/revoke`**: Permanently revokes device and burns public key (`ai_guardian.device.revoke`).

---

## 3. TIER 2 & TIER 3 SPECIFICATION (FUTURE SCOPE)

* **Tier 2 – Policy Pull (`GET /api/v1/ai-guardian/device/policy`):** Read-only, tenant-scoped, signed policy manifest with ETag and rollback protection. *(Deferred pending Increment 3).*
* **Tier 3 – Telemetry Ingestion (`POST /api/v1/ai-guardian/device/telemetry`):** Authenticated batch ingestion of Class B decision metadata and Class C health diagnostics. *(Deferred pending Increment 3).*
