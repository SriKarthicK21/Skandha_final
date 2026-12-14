# SKANDA ENTERPRISE PRODUCT ASSURANCE — AI Guardian Security Assessment (Phase 2)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P2-SEC` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §7) |
| **Baseline Snapshot** | `SNAP-S2-20261202-1629` (`HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8`, branch `ai-guardian/gate-3b`) |
| **Execution Artifact** | [p2_security_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p2-security/p2_security_results.json) |
| **Executor** | `AGENT_AUTOMATED` (in-process Express `app.handle` dispatch + `:memory:` SQLite seeded from proposed `018`–`021`) |
| **Date (IST)** | `2026-12-02T17:02:01+05:30` (`2026-12-02T11:30:31Z`) |
| **Authorisation Posture** | Isolated workspace read-only analysis; zero changes to source files or `data/skanda.sqlite` |

> **Label Legend:** **`[FACT]`** Verified directly from executed tests or inspected source | **`[ASSUMPTION]`** Explicit engineering premise | **`[RECOMMENDATION]`** Prioritised remediation guidance. **Confidence:** `High` unless explicitly noted.

---

## 1. Executive Security Summary

Phase 2 executed adversarial security testing across authentication & cryptography (§7.1), a complete `7 × 16` (`112`-cell) RBAC authorisation matrix (§7.2), cross-tenant isolation & BOLA/IDOR (§7.3), webhook & ingestion signature security (§7.4), and Skanda AI gateway threat controls (§7.5).

**Critical Determination (`[FACT]` / `High` Confidence):**  
All **`16` AI Guardian HTTP endpoints** are currently **non-functional or security-broken over live Express routing**, while strong security primitives exist only inside isolated lower-level services:
- **`5/5` Policy & Telemetry routes** (`GET /policy/current`, `GET /policy/status`, `GET /policy/manifest`, `POST /policy/acknowledge`, `POST /telemetry/events/batch`) pass the `authenticateDevice` middleware factory **uninvoked**, causing **100% of HTTP requests to hang indefinitely** (`SEC-AUTH-00` -> `ESC-AIA-P0-03`).
- **`11/11` Device routes** pass a bare `string` (`tenantId`) to `ActivationLockGuard.assertUnlocked(scope, ...)`, which expects a `TenantScope` object (`scope.tenantId === undefined`), causing **100% of device endpoints to fail closed with `HTTP 423 CAPABILITY_ACTIVATION_LOCKED`** even when `EXTERNAL_INTEGRATIONS` is validly unlocked under dual custody (`SEC-AUTH-13` -> `ESC-AIA-P0-03`).
- Below the Express layer, two carried P0 cryptographic/auth defects remain exploitable: **fail-open DB revocation fallback (`HTTP 200 bypassed=true` when `db=null`)** (`SEC-AUTH-09`) and **optional RFC 9449 §4.2 `ath` access-token hash binding** (`SEC-AUTH-07`).
- Separately, **PostgreSQL Row-Level Security (`RLS`)** cannot be verified because PostgreSQL is unavailable in this environment (`PRQ-01`), `018_ai_guardian_security_foundation.sql` only contains **commented-out** RLS SQL prose (`L72-86`), `019`–`021` contain zero RLS clauses, and `018`–`021` remain absent from `server/db/migrations/`.

---

## 2. Authentication, Sessions & Cryptography (§7.1)

Executed **15 security probes** (`SEC-AUTH-00` .. `SEC-AUTH-14`) against `deviceRouter`, `telemetryRouter`, `policyRouter`, `authenticateDevice(dbGetter)` directly, `DeviceTokenService`, `LocalDevelopmentKmsProvider`, and `EnrollmentService` (`p2_security_results.json`, `section7_1_auth_crypto`).

| Test ID | Target & Probe | Expected Control | Observed Outcome (`[FACT]`) | Status | Evidence Ref |
|---|---|---|---|---|---|
| `SEC-AUTH-00` | `policy/current` + `telemetry/events/batch` live Express dispatch | Respond (`401`/`200`) within `<50ms` | Both **hung indefinitely** (`timeoutMs=150`, `hung=true`, status `599`); `5/5` routes pass uninvoked `authenticateDevice` factory | **`FAIL_VULNERABILITY` (P0)** | `EVD-P2-001` |
| `SEC-AUTH-01` | `POST /device/heartbeat` unauthenticated | `401 AUTH_HEADER_MISSING` | Returned `423 CAPABILITY_ACTIVATION_LOCKED` before authentication executed (`deviceRoutes.ts` lock runs pre-auth) | **`FAIL_VULNERABILITY` (P0)** | `EVD-P2-002` |
| `SEC-AUTH-02` | `POST /device/heartbeat` with `X-AI-GUARD-Key` | `401 LEGACY_CREDENTIAL_REJECTED` | `401 LEGACY_CREDENTIAL_REJECTED` (middleware runs before lock on this path) | `PASS` | `EVD-P2-003` |
| `SEC-AUTH-03` | `x-tenant-id` header & `body.tenantId` smuggling | `400 CLIENT_ASSERTED_IDENTITY_REJECTED` | `/probe` returned `400 CLIENT_ASSERTED_IDENTITY_REJECTED`; `/telemetry/events/batch` returned `400 CLIENT_ASSERTED_IDENTITY_REJECTED` | `PASS` | `EVD-P2-004` |
| `SEC-AUTH-04` | Plain `Bearer` token on `/device/heartbeat` | `401 DPOP_SCHEME_REQUIRED` | Masked by pre-auth string-scope bug: `423 CAPABILITY_ACTIVATION_LOCKED` | **`FAIL_VULNERABILITY` (P1)** | `EVD-P2-005` |
| `SEC-AUTH-05` | Tampered JWT signature on `/device/heartbeat` | `401 INVALID_ACCESS_TOKEN` | Masked by `423 CAPABILITY_ACTIVATION_LOCKED` | **`FAIL_VULNERABILITY` (P1)** | `EVD-P2-006` |
| `SEC-AUTH-06` | Wrong-key DPoP proof (`jkt` mismatch) | `401 INVALID_DPOP_PROOF` | Masked by `423 CAPABILITY_ACTIVATION_LOCKED` | **`FAIL_VULNERABILITY` (P1)** | `EVD-P2-007` |
| `SEC-AUTH-07` | `DeviceTokenService.verifyDPoPProof` omitting `ath` claim (using valid `cnf.jkt`) | Reject missing `ath` (RFC 9449 §4.2) | Returned **`valid: true, error: none`** (`tokenService.ts:349` skips `if (payload.ath)` when absent!) | **`FAIL_VULNERABILITY` (P0)** | `EVD-P2-008` |
| `SEC-AUTH-08` | DPoP `jti` replay on direct `authenticateDevice((r)=>r.deviceDb)` probe | 1st `200`, 2nd `401` replay error | `1st=200, 2nd=401` (`DPoP proof jti replayed`) | `PASS` | `EVD-P2-009` |
| `SEC-AUTH-09` | `authenticateDevice(() => null)` when device DB handle absent (`AIG-FND-005`) | Fail closed `503` on missing revocation DB | Returned **`HTTP 200 bypassed=true`** via `Memory/mock fallback` (`deviceAuthMiddleware.ts:263-272`) | **`FAIL_VULNERABILITY` (P0)** | `EVD-P2-010` |
| `SEC-AUTH-10` | Revoked device on `/device/heartbeat` with DB attached | `401 DEVICE_NOT_ACTIVE` | Masked by `423 CAPABILITY_ACTIVATION_LOCKED` before auth middleware runs | **`FAIL_VULNERABILITY` (P1)** | `EVD-P2-011` |
| `SEC-AUTH-11` | `LocalDevelopmentKmsProvider` in `NODE_ENV=production` & cross-tenant AAD unwrap | Throws `SECURITY_CONFIGURATION_ERROR` in prod; blocks Tenant B unwrap | `prodRejected=true`, `crossTenantUnwrapBlocked=true` | `PASS` | `EVD-P2-012` |
| `SEC-AUTH-12` | Enrollment brute-force lockout (`3` failures) & RSA-2048 key rejection | `ENROLLMENT_LOCKED` + `INVALID_PUBLIC_KEY` | `lockedCode=ENROLLMENT_LOCKED`, `rsaCode=INVALID_PUBLIC_KEY` | `PASS` | `EVD-P2-013` |
| `SEC-AUTH-13` | `GET /device/` as unlocked Tenant A `CISO` | `200` with device list | `HTTP 423` (`Capability 'EXTERNAL_INTEGRATIONS' is LOCKED for tenant 'undefined'`) due to string arg at `deviceRoutes.ts:51` | **`FAIL_VULNERABILITY` (P0)** | `EVD-P2-014` |
| `SEC-AUTH-14` | `telemetryRoutes.ts` raw-body HMAC integrity verification check | Signed telemetry body HMAC beyond DPoP | `hasPayloadHmacVerification=false` (DPoP authenticates sender key/URI only, not telemetry body tampering) | **`FAIL_VULNERABILITY` (P2)** | `EVD-P2-015` |

### Additional Cryptographic Audit Observations (`[FACT]`)
- `LocalKeyProvider` (`server/services/aiGuardian/device/tokenService.ts:32-64`) generates ephemeral in-memory ES256 signing keys on process start unless external persistence is wired, invalidating outstanding device tokens on restart and still rejecting `NODE_ENV=production`.
- `AzureKeyVaultCandidateProvider` (`server/services/aiGuardian/crypto/KeyProvider.ts:216`) remains stubbed (`akv-wrap:<hex>`) with `ProductionKeyProvisioningLock` / `AIG-FND-003` still `STILL_OPEN` per Phase 0 baseline.

---

## 3. Authorisation Matrix — 7 Canonical Roles × 16 AI Guardian Endpoints (§7.2)

Tested all **`7` canonical RBAC roles** (`SUPER_ADMINISTRATOR`, `CISO`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `GRC_ADMINISTRATOR`, `GRC_ANALYST`, `EXECUTIVE_VIEWER` from `server/rbac/permissions.ts:156-164`) across all **`16` router endpoints** discovered from `router.stack` (`112` cells total, `p2_security_results.json`, `section7_2_rbac_matrix`):

| Endpoint Group | Endpoints (`Count`) | Route Middleware Observed | Matrix Outcome (`7 Roles × N`) | Root Cause / Security Verdict (`[FACT]`) |
|---|---|---|---|---|
| **Device Admin Routes** (`/device/`: `/enroll/initiate`, `/`, `/:id`, `/:id/suspend`, `/:id/reinstate`, `/:id/revoke`, `/enroll/claim`) | `7` routes × `7` roles = **`49` cells** | `deviceRoutes.ts` calls `requireExternalIntegrationsLock` with string `tenantId` & omits `requirePermission(...)` on `251-370` | **`49/49` returned `HTTP 423 CAPABILITY_ACTIVATION_LOCKED`** (`0` passed functional authz checks) | Broken string-to-`TenantScope` argument blocks all authorised admin roles (`SUPER_ADMINISTRATOR`, `CISO`, `GRC_ADMINISTRATOR`); simultaneously static inspection confirms zero `requirePermission()` middleware (`AIG-FND-008`) once the lock bug is removed. |
| **Device Protocol Routes** (`/device/`: `/enroll/begin`, `/enroll/complete`, `/token/renew`, `/heartbeat`) | `4` routes × `7` roles = **`28` cells** | `rejectClientAssertedIdentity`, `rejectLegacyPrototypeCredential`, pre-auth `requireExternalIntegrationsLock` | **`28/28` returned `HTTP 423 CAPABILITY_ACTIVATION_LOCKED`** | Device protocol broken at runtime by same string-scope bug (`deviceRoutes.ts:51`). |
| **Telemetry Route** (`/telemetry/events/batch`) | `1` route × `7` roles = **`7` cells** | Passes uninvoked `authenticateDevice` factory | **`7/7` HUNG (`599 HANDLER_HUNG_UNINVOKED_AUTH`)** | 100% DoS / unreachable endpoint (`AIA-FND-007`). |
| **Policy Sync Routes** (`/policy/current`, `/status`, `/manifest`, `/acknowledge`) | `4` routes × `7` roles = **`28` cells** | All 4 pass uninvoked `authenticateDevice` factory | **`28/28` HUNG (`599 HANDLER_HUNG_UNINVOKED_AUTH`)** | 100% DoS / unreachable endpoints (`AIA-FND-007`). |
| **TOTAL MATRIX (`§7.2`)** | **`16` endpoints** | — | **`0 / 112 PASS`, `112 / 112 FAIL`** (`77` `HTTP 423` + `35` `HTTP 599` hang) | **Complete HTTP availability & authorisation failure across the module.** Also note carried P0 `AIG-FND-009`: `tests/rbac-authorization.test.ts` fails `46/47` (`src/utils/rbacFrontend.ts:426`) from P0 baseline (`EVD-003`). |

---

## 4. Multi-Tenant Isolation & Cross-Tenant BOLA/IDOR (§7.3)

| Test ID | Scenario | Outcome (`[FACT]`) | Status | Finding Reference |
|---|---|---|---|---|
| `SEC-TEN-01` | Tenant A `CISO` calls `POST /device/:tenantB_deviceId/revoke` | Blocked at `423 CAPABILITY_ACTIVATION_LOCKED` before reaching service SQL tenant filter | `FAIL_VULNERABILITY` *(HTTP broken)* | `AIA-FND-008` |
| `SEC-TEN-02` | Tenant B user calls `POST /device/enroll/claim` with Tenant A `enrollmentId` | Blocked at `423` pre-handler | `FAIL_VULNERABILITY` *(HTTP broken)* | `AIA-FND-008` |
| `SEC-TEN-03` | Direct service test `PolicyService.getActivePolicy(db, tenantA / tenantB)` | Strict isolation returned exact tenant package IDs (`polA` vs `polB`, zero cross-leak) | `PASS` *(service layer)* | `EVD-P2-016` |
| `SEC-TEN-04` | `PolicyService.approveDraft(db, packageId, approvedBy)` service-boundary tenant enforcement | Service signature omits `tenantId` parameter entirely — approving Tenant A `packageId` succeeds with arbitrary caller `'approver-from-tenant-b'` unless caller enforces tenant scope | **`FAIL_VULNERABILITY` (P2)** | `EVD-P2-017` |
| `SEC-TEN-05` | Multi-tenant telemetry shared UUIDv4 `event_id` schema check | `TelemetryPrivacyGuard` rejected test `event_type: 'DLP_WARN'` (`INVALID_EVENT_TYPE`); statically `021_ai_guardian_telemetry_policy_sync.sql:18` defines `aig_telemetry_events.event_id VARCHAR(64) PRIMARY KEY` (global non-composite PK), colliding across tenants vs `aig_telemetry_deduplication` `(tenant_id, device_id, event_id)` | **`FAIL_VULNERABILITY` (P1 schema)** | `EVD-P2-018` |
| `SEC-TEN-06` | Live non-superuser PostgreSQL RLS verification (`018`–`021`) | `psql` absent (`PRQ-01`); `018` RLS policies are SQL comments only; `019`–`021` have no RLS; `018`–`021` unapplied to `server/db/migrations/` | **`BLOCKED_BY_ENVIRONMENT`** *(Static P0 confirmed)* | `AIG-FND-001` |

---

## 5. Webhook & Ingestion Security (§7.4)

Executed **`8/8`** security vectors against `ZtnaWebhookVerificationService` (`p2_security_results.json`, `section7_4_webhooks`):

| Test ID | Attack / Edge Scenario | Expected Behaviour | Observed Result (`[FACT]`) | Status |
|---|---|---|---|---|
| `SEC-WH-01` | Valid HMAC-SHA256 on raw request bytes | Verify & extract `tenantId` from `keyId` | `verified: true, tenantId: 'SKANDA-TEST-TENANT-A'` | `PASS` |
| `SEC-WH-02` | 1-byte raw body whitespace tamper | `401 AUTHENTICATION_FAILED` | `401 AUTHENTICATION_FAILED` | `PASS` |
| `SEC-WH-03` | Unknown `keyId` enumeration probe | Indistinguishable `401 AUTHENTICATION_FAILED` | `401 AUTHENTICATION_FAILED` (identical body to bad sig) | `PASS` |
| `SEC-WH-04` | Replay identical `idempotencyKey` (`nonce`) | `409 REPLAY_ATTACK_DETECTED` | `409 REPLAY_ATTACK_DETECTED` | `PASS` |
| `SEC-WH-05` | Timestamp outside `±300s` (`-305s`) | `401 AUTHENTICATION_FAILED` | `401 AUTHENTICATION_FAILED` | `PASS` |
| `SEC-WH-06` | Cross-tenant `parsedBody.tenantId` mismatch (`Tenant B` under `Tenant A` key) | `403 TENANT_MISMATCH_BLOCKED` | `403 TENANT_MISMATCH_BLOCKED` | `PASS` |
| `SEC-WH-07` | Locked `EXTERNAL_INTEGRATIONS` gate (`Tenant B`) | `423 CAPABILITY_LOCKED` | `423 CAPABILITY_LOCKED` | `PASS` |
| `SEC-WH-08` | Unapplied webhook schema fails closed | `503 SERVICE_UNAVAILABLE` | `503 SERVICE_UNAVAILABLE` | `PASS` |

*(Contrast note: `POST /api/v1/ai-guardian/telemetry/events/batch` does not enforce raw-body HMAC verification (`SEC-AUTH-14`), relying instead on JWT+DPoP HTTP binding once `authenticateDevice(getActiveDb)` is fixed, and stores telemetry dedup keys in SQLite.)*

---

## 6. Skanda Internal AI Threats (§7.5)

| Test ID | Control Tested | Observed Outcome (`[FACT]`) | Status | Notes |
|---|---|---|---|---|
| `SEC-AI-01` | `OutboundDataProtection` with `RESTRICTED` payload targeting external model | Throws `DATA_CLASSIFICATION_BLOCKED` before transmission | `PASS` | Enforces fail-closed data classification wall |
| `SEC-AI-02` | `OutboundDataProtection` secret/card scrubbing & audit ledger outage fail-closed | Redacts `AIzaSy...` & card digits (`stillHasKey=false`, `stillHasCard=false`); throws when `auditSink` throws (`auditFailClosed=true`) | `PASS` | Strong defence inside gateway pipeline |
| `SEC-AI-03` | `GeminiProviderAdapter` Mode P fail-closed + `GeminiRequestMapper.assertNoCanaryLeakage` | Mode P throws `503 MODEL_UNAVAILABLE` without mock transport; canary assertion throws on tenant ID leak | `PASS` | Verified offline with `GEMINI_API_KEY` unset |
| `SEC-AI-04` | Live route `POST /api/ai/multi-turn-chat` (`server/geminiAiChatRoutes.ts`) | Requires `authenticateTenant` (`401` unauthenticated); **however contains `0` references to `ProviderRouter` or `OutboundDataProtection`** — forwards raw `message` & `history` straight to Google `GoogleGenAI` SDK when `GEMINI_API_KEY` is configured | **`FAIL_VULNERABILITY` (P0/P1)** | Direct bypass around `SEC-AI-01..03` controls (`ESC-AIA-P0-04`) |

---

## 7. Prioritised Security Remediations (`[RECOMMENDATION]`)

1. **Fix middleware wiring & lock scopes immediately before any route enablement (`P0`):** Invoke `authenticateDevice(getActiveDb)` cleanly in `policyRoutes.ts` & `telemetryRoutes.ts`; refactor `deviceRoutes.ts:51` to pass proper `TenantScope` objects AFTER `authenticateTenant` / `authenticateDevice` and add explicit `requirePermission(...)` guards on all admin routes.
2. **Eliminate fail-open DB bypass & enforce RFC 9449 `ath` (`P0`):** Remove the `"Memory/mock fallback"` branch in `deviceAuthMiddleware.ts:263-272` (fail closed `503`); reject DPoP proofs lacking `ath` in `tokenService.ts:349`.
3. **Close `geminiAiChatRoutes.ts` gateway bypass (`P0/P1`):** Route `/api/ai/*` exclusively through `ProviderRouter` + `OutboundDataProtection` (`Mode P` gate).
4. **Fix `aig_telemetry_events` PK & `PolicyService.approveDraft` tenant scoping (`P1/P2`):** Use composite `(tenant_id, event_id)` PK in migration `021`, add explicit `tenantId` verification to `PolicyService.approveDraft`, and remediate `rbacFrontend.ts:426`.
5. **Implement & test executable non-commented PostgreSQL `FORCE ROW LEVEL SECURITY` (`PRQ-01`, `P0`).**
