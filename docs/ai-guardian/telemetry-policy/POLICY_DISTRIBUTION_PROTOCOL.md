# SKANDA AI GUARDIAN – POLICY DISTRIBUTION PROTOCOL SPECIFICATION
## Enterprise Policy Synchronization, Signed Status Polling, Conditional Retrieval and Bandwidth Management

- **Directive Reference:** `SKANDA-AIG-EXT-INC3-001` (WS-6)
- **Classification:** Enterprise Security Architecture Specification
- **Security Scope:** Cryptographically Bound Policy Distribution & Fleet Synchronization
- **Target Audience:** Backend Engineers, Chromium Extension Developers, SecOps Architects

---

## 1. Protocol Overview and Transport Security

The Skanda AI Guardian Policy Distribution Protocol defines the secure, authenticated, and bandwidth-efficient synchronization mechanism between the backend Policy Authority and enterprise browser extension instances.

```
+--------------------------------------------------------------------------------------------------+
|                                    POLICY DISTRIBUTION FLOW                                       |
+--------------------------------------------------------------------------------------------------+
|                                                                                                  |
|   +-----------------------+                       +------------------------------------------+   |
|   |   Browser Extension   |                       |         Skanda Guardian Backend          |   |
|   |   (Device Context)    |                       |             Policy Authority             |   |
|   +-----------------------+                       +------------------------------------------+   |
|               |                                                         |                        |
|               | 1. Periodic / Event Wakeup (Poll Interval +/- Jitter)   |                        |
|               |-------------------------------------------------------->|                        |
|               |    GET /api/v1/ai-guardian/policy/status                |                        |
|               |    Authorization: DPoP <device_token>                   |                        |
|               |                                                         |                        |
|               | 2. Signed Status Document (ES256 Root/Key Signed)       |                        |
|               |<--------------------------------------------------------|                        |
|               |    { active_version: 14, signature_digest: "sha256-..." }                        |
|               |                                                         |                        |
|               | 3. Compare with Local Active Policy Pointer             |                        |
|               |    [If local_version == 14 -> NO-OP]                    |                        |
|               |    [If local_version < 14 -> Fetch Package]             |                        |
|               |                                                         |                        |
|               | 4. Conditional Policy Retrieval                         |                        |
|               |-------------------------------------------------------->|                        |
|               |    GET /api/v1/ai-guardian/policy/current               |                        |
|               |    If-None-Match: "w/<etag_digest>"                     |                        |
|               |                                                         |                        |
|               | 5. Policy Package Response                              |                        |
|               |<--------------------------------------------------------|                        |
|               |    HTTP 200 OK (JWS Compact Serialization)              |                        |
|               |    ETag: "w/<etag_digest>"                              |                        |
|               |    Cache-Control: private, no-transform, max-age=60     |                        |
|               |                                                         |                        |
|               | 6. Staged Verification & Atomic Activation              |                        |
|               |    (Manifest -> Signature -> Semantic -> IndexedDB)     |                        |
|               |                                                         |                        |
|               | 7. Telemetry Acknowledgment                             |                        |
|               |-------------------------------------------------------->|                        |
|               |    POST /api/v1/ai-guardian/policy/acknowledge          |                        |
|               |    { applied_version: 14, status: "ACTIVATED" }         |                        |
|               |                                                         |                        |
+--------------------------------------------------------------------------------------------------+
```

### 1.1 Strict Transport Security
All distribution endpoints MUST be served over TLS 1.3 (or TLS 1.2 minimum with AEAD cipher suites: `TLS_AES_256_GCM_SHA384`, `TLS_CHACHA20_POLY1305_SHA256`).
- Unencrypted HTTP connections are rejected immediately with no redirect.
- Client requests MUST provide hardware-bound or software-bound DPoP (Demonstrating Proof-of-Possession) device authentication tokens conforming to Increment 2 specifications (`deviceAuthMiddleware`).
- The protocol is payload-integrity verified end-to-end: transport encryption protects confidentiality and metadata, while cryptographic JWS signatures protect policy integrity against compromised proxies or CDNs.

---

## 2. API Endpoints Contract

### 2.1 Get Current Active Policy Package
Retrieves the compiled and cryptographically signed policy package currently assigned to the requesting device's tenant.

- **Method:** `GET`
- **Path:** `/api/v1/ai-guardian/policy/current`
- **Activation Lock Capability:** `POLICY_DISTRIBUTION_AND_SYNC`
- **Headers:**
  - `Authorization: Bearer <device_jwt>` (or DPoP token)
  - `X-Skanda-Device-Id: <uuid>`
  - `X-Skanda-Tenant-Id: <uuid>`
  - `If-None-Match: "<opaque-etag>"` (Optional, client-cached ETag)
  - `Accept: application/jose, application/json`

#### Response: HTTP 200 OK (New Policy Available)
```http
HTTP/1.1 200 OK
Content-Type: application/jose
Content-Encoding: gzip
ETag: "sha256-4b825dc642cb6eb9a060e54b3c6924876b4a682fa06de43b043236e7a2b9a785"
Cache-Control: private, no-cache, no-transform
X-Skanda-Policy-Version: 14
X-Skanda-Policy-Sequence: 1042
X-Skanda-Policy-Epoch: 3

eyJhbGciOiJFUzI1NiIsImtpZCI6InBvbGljeS1zaWduaW5nLTIwMjYtMTEiLCJjcml0IjpbImJjZiIsInRlbiJdfQ.eyJ0ZW5hbnRfaWQiOiJmZjQ4...
```

#### Response: HTTP 304 Not Modified
If the client's `If-None-Match` header matches the currently active policy ETag, the server returns an empty body:
```http
HTTP/1.1 304 Not Modified
ETag: "sha256-4b825dc642cb6eb9a060e54b3c6924876b4a682fa06de43b043236e7a2b9a785"
Cache-Control: private, no-cache, no-transform
X-Skanda-Policy-Version: 14
```

#### Error Responses
- `401 Unauthorized`: Device token missing, expired, or invalid signature.
- `403 Forbidden`: Device revoked or tenant inactive.
- `423 Locked`: Activation lock engaged (`POLICY_DISTRIBUTION_AND_SYNC` disabled).
- `503 Service Unavailable`: Schema presence guard check failed or authority offline.

---

### 2.2 Get Policy Status Document
Provides a lightweight signed digest of the current active policy without transferring the full policy ruleset. Used for rapid polling.

- **Method:** `GET`
- **Path:** `/api/v1/ai-guardian/policy/status`
- **Activation Lock Capability:** `POLICY_DISTRIBUTION_AND_SYNC`
- **Headers:**
  - Standard device authorization headers.

#### Response: HTTP 200 OK
```json
{
  "tenant_id": "ff48d3aa-60b1-4c19-9488-825597c55aa2",
  "active_package_id": "pkg-a1b2c3d4-e5f6-7890-abcd-ef0123456789",
  "version": 14,
  "sequence_number": 1042,
  "manifest_epoch": 3,
  "published_at": "2026-11-20T04:00:00.000Z",
  "valid_until": "2026-11-27T04:00:00.000Z",
  "package_etag": "sha256-4b825dc642cb6eb9a060e54b3c6924876b4a682fa06de43b043236e7a2b9a785",
  "package_sha256": "4b825dc642cb6eb9a060e54b3c6924876b4a682fa06de43b043236e7a2b9a785",
  "status_signature": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpPU0UifQ..MEUCIQDZ..."
}
```

---

### 2.3 Get Root Trust Manifest
Retrieves the root-signed public key manifest containing authorized policy signing keys and current revocation lists.

- **Method:** `GET`
- **Path:** `/api/v1/ai-guardian/policy/manifest`
- **Activation Lock Capability:** `POLICY_DISTRIBUTION_AND_SYNC`

#### Response: HTTP 200 OK
Returns a JWS Compact string signed by the offline Trust Root Key (`root_trust_key`).
Payload structure:
```json
{
  "manifest_epoch": 3,
  "issued_at": "2026-11-01T00:00:00.000Z",
  "valid_until": "2026-12-01T00:00:00.000Z",
  "authorized_keys": [
    {
      "kid": "policy-signing-2026-11",
      "kty": "EC",
      "crv": "P-256",
      "x": "...",
      "y": "...",
      "not_before": "2026-11-01T00:00:00.000Z",
      "not_after": "2026-12-05T00:00:00.000Z"
    }
  ],
  "revoked_keys": [
    "policy-signing-2026-10"
  ]
}
```

---

### 2.4 Post Policy Activation Acknowledgment
Extensions notify the backend when a policy package has been successfully verified, staged, and atomically activated.

- **Method:** `POST`
- **Path:** `/api/v1/ai-guardian/policy/acknowledge`
- **Activation Lock Capability:** `POLICY_DISTRIBUTION_AND_SYNC`
- **Payload Schema:**
```json
{
  "tenant_id": "ff48d3aa-60b1-4c19-9488-825597c55aa2",
  "device_id": "d1c2b3a4-e5f6-7890-abcd-ef0123456789",
  "package_id": "pkg-a1b2c3d4-e5f6-7890-abcd-ef0123456789",
  "policy_version": 14,
  "sequence_number": 1042,
  "manifest_epoch": 3,
  "status": "ACTIVATED",
  "activated_at": "2026-11-20T04:31:02.120Z",
  "error_code": null,
  "error_message": null
}
```
If activation failed (e.g. signature failure, semantic conflict, IndexedDB quota error), `status` is set to `"FAILED"`, and `error_code` contains the diagnostic code (e.g. `"ERR_SIGNATURE_INVALID"`, `"ERR_SEQUENCE_DOWNGRADE"`).

---

## 3. Synchronization Triggers and Lifecycle

The extension synchronizes policies according to a multi-tiered triggering architecture:

```
+-----------------------------------------------------------------------------+
|                        POLICY SYNCHRONIZATION TRIGGERS                      |
+-----------------------------------------------------------------------------+
|                                                                             |
|  [Extension Startup] --------> Full Sync (Manifest -> Status -> Package)    |
|                                                                             |
|  [Alarm: Periodic Poll] -----> Lightweight Status Check (every 5 min +/- 1) |
|                                                                             |
|  [Network Reconnect] --------> Immediate Status Check (online event)       |
|                                                                             |
|  [Push / SSE Hint] ----------> Immediate Targeted Fetch (policy update)    |
|                                                                             |
|  [User Session Unlock] ------> Background Status Verification              |
|                                                                             |
|  [Manual Diagnostic Sync] ---> Administrative Sync Request                 |
|                                                                             |
+-----------------------------------------------------------------------------+
```

### 3.1 Timing Parameters and Jitter Strategy
To prevent thundering herd spikes against the Policy Authority API when thousands of devices wake or connect simultaneously, all polling schedules incorporate uniform randomized jitter:

| Parameter | Default Value | Bounded Range | Description |
|:---|:---|:---|:---|
| `BASE_POLL_INTERVAL_SEC` | 300 s (5 min) | 60 s – 3600 s | Nominal interval between status poll alarms |
| `POLL_JITTER_RATIO` | 0.20 (20%) | 0.10 – 0.50 | Random variance factor applied to poll interval |
| `EFFECTIVE_POLL_INTERVAL` | 240 s – 360 s | Uniform random | Calculated interval = $Base \times (1 \pm Jitter)$ |
| `RETRY_BACKOFF_BASE_SEC` | 5 s | 2 s – 30 s | Initial retry delay after network/server error |
| `RETRY_MAX_DELAY_SEC` | 300 s (5 min) | 60 s – 1800 s | Upper bound on exponential retry backoff |
| `MAX_RETRY_ATTEMPTS` | 5 | 3 – 10 | Max retries before entering offline fallback |

---

## 4. Bandwidth Optimization and Caching Rules

1. **Conditional GET via ETag:**
   - Every policy package is assigned a deterministic ETag based on its payload SHA-256 digest: `ETag: "sha256-<hash>"`.
   - Extensions MUST persist the active policy ETag and send `If-None-Match: "<etag>"` on all retrieval requests.
   - Servers MUST return `304 Not Modified` with zero content body when hashes match.

2. **HTTP Compression:**
   - Servers MUST support gzip and Brotli (`br`) compression on `/policy/current`.
   - Typical compiled JSON policies compress by 75% to 85% due to repetitive rule structures and domain patterns.

3. **Status Document Pre-flight:**
   - Extensions poll `/policy/status` (payload < 500 bytes) rather than downloading the entire policy package.
   - The full package is only fetched when `status.sequence_number > local_active.sequence_number` or `status.package_etag != local_active.etag`.

4. **HTTP Cache Control Directives:**
   - `Cache-Control: private, no-cache, no-transform`: Prevents intermediate corporate proxies from caching policies across different tenants or modifying payload bytes (which would break cryptographic signature verification).

---

## 5. Stale Policy Detection and Cutoff Windows

To protect enterprise endpoints from operating under obsolete security rules while ensuring operational continuity during transient outages, the protocol defines three operational windows:

```
[ Active Period ] -------------------> [ Grace Period ] -------------> [ Stale Cutoff ]
      |                                       |                               |
0 to 7 Days (Valid)                     7 to 14 Days                   > 14 Days (Hard Cutoff)
Full enforcement                       Enforcement continues           Emergency Baseline
Silent background sync                 Warning telemetry emitted       Restrictive blocking
```

1. **Active Valid Window (`valid_until`):**
   - Standard lifetime of a published policy package (nominally 7 days).
   - Signatures are fresh; enforcement executes with standard priority.

2. **Grace Period Window (`valid_until + GRACE_PERIOD`):**
   - Nominally 7 days past nominal expiration (total 14 days from publication).
   - Policy remains strictly active to avoid disrupting business workflows during network outages.
   - A warning telemetry event `POLICY_GRACE_PERIOD_ACTIVE` is dispatched to the backend outbox.

3. **Stale Hard Cutoff Window (`> 14 Days`):**
   - When offline duration exceeds the hard cutoff, the policy is classified as `EXPIRED_STALE`.
   - The extension automatically falls back to the immutable **Embedded Baseline Policy** (fail-closed for high-risk generative AI tools, restricted audit for enterprise suites) as defined in `OFFLINE_ENFORCEMENT_MODEL.md`.
