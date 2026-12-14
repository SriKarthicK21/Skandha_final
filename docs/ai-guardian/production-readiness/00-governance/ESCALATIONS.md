# SKANDA AI GUARDIAN — P0 Critical Escalations Log

| Field | Value |
|---|---|
| Document ID | SKD-AIG-PR-GOV-003 |
| Programme ID | SKD-AIG-PROD-001 |
| Execution Reference | SKD-AIG-EXEC-001 (Directive v2.0) |
| Policy | `PAUSE_ON_P0 = report-and-continue` (Directive §2.5, §9.1) |
| Status | **ESCALATED (5 CONFIRMED P0 BLOCKERS)** |
| Last Updated | 2026-12-02 (Stage B/C Trace) |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

> [!CAUTION]
> **GO-LIVE GATE OVERRIDE ACTIVE (§9.3, §9.5):** Under the Master Directive's mandatory blocker overrides, ANY open P0 sets all affected domain maturity scores to a hard ceiling of **Level 2 (Functional)**, forces Go-Live Approval to **FAIL**, and restricts the Product Status Recommendation to `IN_DEVELOPMENT` or `SECURITY_VALIDATION`. Under `PAUSE_ON_P0 = report-and-continue`, full audit execution continues cleanly with zero source modifications.

---

## Escalation Summary Index

| Escalation ID | Linked Finding(s) | Mandatory §9.1 Class | Baseline / WT Scope | Title | Recommended Immediate Containment |
|---|---|---|---|---|---|
| `ESC-P0-01` | `AIG-FND-001`, `AIG-FND-002` | Tenant isolation failure / Unapplied schema | `HEAD` + `WT_ONLY` | Absence from committed `HEAD`, unapplied SQLite-only proposed migrations (`018`–`021`) with zero active PostgreSQL RLS, hardcoded `sqlite_master` guards, and unassigned `global.activeDatabase` | Keep all AI Guardian capabilities **LOCKED** (`ActivationLockGuard` default `LOCKED`); block any PostgreSQL deployment of proposed `018`–`021` until rewritten with `FORCE ROW LEVEL SECURITY` and moved to `server/db/migrations/`. |
| `ESC-P0-02` | `AIG-FND-003`, `AIG-FND-004` | Insecure secrets management / Signing key exposure | `WT_ONLY` | Plaintext hex DEK storage in `AzureKeyVaultCandidateProvider` (`akv-wrap:<hex>`) and ephemeral single-process RAM ES256 signing keys in `DeviceTokenService` (`LocalKeyProvider`) | Forbid instantiation of `AzureKeyVaultCandidateProvider` outside explicit mock tests; block production key issuance (`PRODUCTION_KEY_PROVISIONING_LOCKED` remains enforced) until real KMS/Vault SDK wrapping and asymmetric KMS signing are implemented. |
| `ESC-P0-03` | `AIG-FND-005`, `AIG-FND-006`, `AIG-FND-007` | Auth bypass / DPoP & signature bypass / Broken transport | `WT_ONLY` + `server.ts` (`M`) | Fail-open device revocation bypass when `db` is absent (`deviceAuthMiddleware.ts:263-272`), optional DPoP `ath` verification (`tokenService.ts:349`), global user-JWT vs device-DPoP route collision (`server.ts:185`), Bearer/wrong-URL mismatch in extension clients, and absence of payload HMAC | Fail closed (`HTTP 503`) if `db` handle is unavailable inside `authenticateDevice()`; keep telemetry/policy locks **LOCKED** (`HTTP 423`); require mandatory `ath` claim verification per RFC 9449 §4.2 and separate device auth route mounting before release. |
| `ESC-P0-04` | `AIG-FND-008`, `AIG-FND-009` | Auth/RBAC bypass / Unauthorised employee surveillance risk | `WT_ONLY` + `HEAD` (`rbac`) | Complete absence of RBAC `requirePermission()` and privacy/`EMPLOYEE_MONITORING` gates on all admin device routes (`deviceRoutes.ts`), plus failing RBAC permission regression (`tests/rbac-authorization.test.ts` 46/47) | Restrict `deviceRoutes.ts` behind explicit RBAC permissions (`admin.aig_devices.*`) and dual-custody privacy break-glass gates before unlocking `EXTERNAL_INTEGRATIONS` or `EMPLOYEE_MONITORING`; remediate `getEffectivePermissions()` regression in `src/utils/rbacPermissions.ts`. |
| `ESC-P0-05` | `AIG-FND-010`, `AIG-FND-011` | Unauthorised DLP bypass / Claim-to-reality gap | `WT_ONLY` | Extension `background.ts` disables network egress (`egressDisabledInIncrement1: true`), `content.ts` enforces hardcoded rules bypassing synced signed JWS policies, Aadhaar regex omits Verhoeff (`28.57%` measured FPR), redactor omits cards/bank/unspaced Aadhaar, and zero network/API interception exists | Keep AI Guardian publicly badged `ROADMAP / IN DEVELOPMENT`; revise overclaiming landing copy (`CLM-01`–`CLM-04`); wire `ExtensionPolicyLifecycle` + DPoP transport + Verhoeff/Luhn/secret detectors end-to-end before any enterprise pilot. |

---

## Detailed Escalation Dossiers

### `ESC-P0-01` — Uncommitted Runtime, Unapplied SQLite-Only Schemas, and Unassigned Database Handle (`AIG-FND-001`, `AIG-FND-002`)
- **Stage Discovered:** Stage A/B | **Scope:** `HEAD eaa2b34d` + `WT_ONLY`
- **Verified Evidence (`FACT`):**
  1. At `HEAD eaa2b34d` (`EVD-001`, `EVD-003`, `EVD-006`), `extension/**`, `server/services/aiGuardian/**`, and `server/routes/{deviceRoutes,telemetryRoutes,policyRoutes}.ts` do **not** exist in git history; they exist only as uncommitted working-tree (`WT_ONLY`) files on `ai-guardian/gate-3b`.
  2. Proposed migrations `018`–`021` reside under `docs/ai-guardian/proposed-migrations/` (outside `server/db/migrations/`). In `018_ai_guardian_security_foundation.sql:76-86`, PostgreSQL RLS policies are commented out (`-- ALTER TABLE ... ENABLE ROW LEVEL SECURITY`). In `020` & `021`, DDL uses SQLite-only primitives (`INTEGER PRIMARY KEY AUTOINCREMENT`, `datetime('now')`) with zero RLS and zero foreign keys across tenant tables.
  3. All three runtime guards (`server/services/aiGuardian/device/schemaPresenceGuard.ts:36`, `policy/schemaPresenceGuard.ts:34`, `telemetry/schemaPresenceGuard.ts:34`) query `SELECT name FROM sqlite_master ...` — guaranteed to throw/return false against PostgreSQL.
  4. `getActiveDb(req)` in `deviceRoutes.ts:44`, `telemetryRoutes.ts:37`, `policyRoutes.ts:49`, and `deviceAuthMiddleware.ts:173` resolves `req.deviceDb || (global as any).activeDatabase`. Repo-wide trace (`evidence/trace_wiring.txt:1-5`, `EVD-011`) proves `(global as any).activeDatabase` is **never assigned** in `server.ts` or anywhere else in the codebase.
- **Impact Rationale:** Production PostgreSQL multi-tenant isolation is absent for AI Guardian tables; every HTTP route fails with `HTTP 503 SERVICE_UNAVAILABLE_SCHEMA_ABSENT` on live boot once unlocked.
- **Recommended Containment:** Maintain default `LOCKED` posture on all 8 `GovernedCapability` gates; do not ship or promote uncommitted files to staging/production until PostgreSQL migrations with `FORCE ROW LEVEL SECURITY` are landed in `server/db/migrations/` and wired to `PostgresConnectionManager`/`withTenantScope`.

### `ESC-P0-02` — Plaintext Hex DEK Wrapping and Non-Distributed Ephemeral Token Signing Keys (`AIG-FND-003`, `AIG-FND-004`)
- **Stage Discovered:** Stage B | **Scope:** `WT_ONLY`
- **Verified Evidence (`FACT`):**
  1. `server/services/aiGuardian/crypto/KeyProvider.ts:216,232-233`: `AzureKeyVaultCandidateProvider.wrapDataKey()` constructs `encryptedDek: \`akv-wrap:${plaintextDek.toString('hex')}\``, and `unwrapDataKey()` strips the string prefix and hex-decodes the plaintext DEK without calling any KMS/Key Vault API or performing encryption.
  2. `server/services/aiGuardian/device/tokenService.ts:32-64`: `LocalKeyProvider` generates an ephemeral P-256 ECDSA keypair in process RAM on startup and refuses execution in `NODE_ENV=production` (`PRODUCTION_KEY_PROVISIONING_LOCKED`).
  3. `server/services/aiGuardian/crypto/KeyProvider.ts:105-112`: When `SKANDA_DEV_MASTER_KEY` is unset/short in non-prod, `LocalDevelopmentKmsProvider` uses ephemeral `crypto.randomBytes(32)` in RAM (unrecoverable after restart).
- **Impact Rationale:** Any record wrapped by `AzureKeyVaultCandidateProvider` exposes its DEK in cleartext hex; token validation breaks across horizontal replicas or restarts because keys live only in single-process memory.
- **Recommended Containment:** Quarantine `AzureKeyVaultCandidateProvider` behind a non-production throw or remove plaintext simulation; integrate real `@azure/keyvault-keys` / `@aws-sdk/client-kms` signing and key-wrapping prior to any production key issuance (`G10`).

### `ESC-P0-03` — Authentication Fallback Bypass, Optional DPoP `ath`, Middleware Collision, and Broken Extension Transport (`AIG-FND-005`, `AIG-FND-006`, `AIG-FND-007`)
- **Stage Discovered:** Stage B | **Scope:** `WT_ONLY` + `server.ts` (`M`)
- **Verified Evidence (`FACT`):**
  1. `server/middleware/deviceAuthMiddleware.ts:195-272`: When `db` is falsy (`else` branch at line 263), `authenticateDevice()` skips querying `aig_device_registry` for `REVOKED` / `SUSPENDED` status, constructs `req.deviceContext`, and invokes `next()` — failing **open** on revocation checks if DB wiring is missing. Similarly, `tokenService.ts:379-391` falls back to non-atomic single-process `memoryReplayCache` on DB error.
  2. `server/services/aiGuardian/device/tokenService.ts:349-354`: DPoP access-token hash (`ath`) verification executes only `if (payload.ath)` — omitting `ath` permits proof reuse decoupled from token hash, breaching RFC 9449 §4.2. Furthermore, `authenticateDevice()` never validates `claims.scope` (e.g., `enrollmentService.ts:434` issues `['ai_guardian.heartbeat']`, yet ingestion/policy routes never check scopes).
  3. `server.ts:158-197,392-398`: `PUBLIC_API_PATHS` excludes `/api/v1/ai-guardian/*`; when global auth is enabled (the default in `apiAuthPolicy.ts:65-69`), `authenticateTenant` intercepts device requests before line 392 and rejects valid `DPoP` tokens because it only accepts user `Bearer` JWTs. Meanwhile, `deviceRoutes.ts:51` passes a raw string (`tenantId`) to `ActivationLockGuard.assertUnlocked(scope, ...)` instead of a `TenantScope` object, and `telemetryRoutes.ts:44` / `policyRoutes.ts:56` fabricate an `isPlatformAdmin: true` internal scope (`tenantScope.ts:108-123`).
  4. `extension/lib/telemetry/client.ts:13,48` & `extension/lib/policy/client.ts:11,39`: Both send `Authorization: Bearer ...` (no `DPoP` proof header, rejected `401 DPOP_SCHEME_REQUIRED` by `deviceAuthMiddleware.ts:130`) to hardcoded `http://localhost:3000/api/v1/ai-guardian/*` (blocked by MV3 CSP/host_permissions allowing only `https://api.skanda.io/*`). Neither route verifies raw-body HMAC signatures claimed by `CLM-03`.
- **Impact Rationale:** Compromised/revoked device tokens pass revocation check when `db` handle is omitted; extension telemetry and policy sync are completely broken end-to-end against server auth and MV3 host permissions.
- **Recommended Containment:** Patch `authenticateDevice()` to return `503` fail-closed when `db` is absent, mandate `payload.ath`, segregate human vs device route auth cleanly, and align extension clients to DPoP + configured gateway origin.

### `ESC-P0-04` — Unauthorised Admin Device/User-Mapping Access (`deviceRoutes.ts`) & RBAC Regression (`AIG-FND-008`, `AIG-FND-009`)
- **Stage Discovered:** Stage B | **Scope:** `WT_ONLY` + `HEAD+WT` (`rbac`)
- **Verified Evidence (`FACT`):**
  1. `server/routes/deviceRoutes.ts:95-119,251-370`: Endpoints `/enroll/initiate`, `GET /`, `GET /:id`, `POST /:id/suspend`, `POST /:id/reinstate`, and `POST /:id/revoke` verify ONLY `req.tenantContext?.tenantId` (any logged-in user in the tenant). **Zero** RBAC `authorize()` / `requirePermission()` middleware guards these routes — an `EXECUTIVE_VIEWER` or `INTERNAL_AUDITOR` can enumerate enrolled devices, read `user_id` attribution (`line 262`), generate enrolment secrets, or revoke fleet sensors.
  2. `deviceRoutes.ts` never checks `ActivationLockGuard` for `EMPLOYEE_MONITORING` before returning `user_id` mappings per device.
  3. T2 test execution (`EVD-013`) confirms `tests/rbac-authorization.test.ts` **FAILS (46/47 passed, 1 failed)**: `getEffectivePermissions` expands full role permissions even when restricted server permissions are supplied (`Should use server permissions verbatim`), contradicting the landing page proof claim (`47/47 passing tests` in `landingContent.ts:437`).
- **Impact Rationale:** Privilege escalation / BFLA allowing unprivileged roles to compromise sensor fleet availability and read employee-to-device attribution without privacy workflow governance.
- **Recommended Containment:** Keep `EXTERNAL_INTEGRATIONS` and `EMPLOYEE_MONITORING` locked; add explicit server-side RBAC permission keys and purpose-bound privacy filtering before enabling device admin endpoints.

### `ESC-P0-05` — Disconnected Policy Evaluation, Incomplete DLP Redaction/Detectors, and Bypassable Enforcement (`AIG-FND-010`, `AIG-FND-011`)
- **Stage Discovered:** Stage B/C | **Scope:** `WT_ONLY`
- **Verified Evidence (`FACT`):**
  1. `extension/entrypoints/background.ts:10,164,191-198` disables egress (`egressDisabledInIncrement1: true`) and never imports `ExtensionTelemetryClient`, `ExtensionPolicyClient`, or `ExtensionEnrollmentClient` (`trace_wiring.txt:111-175`).
  2. `extension/entrypoints/content.ts:50-94` executes hardcoded `evaluateLocalPolicy()` decisions and never reads `ExtensionPolicyStore` (signed JWS packages cannot change browser enforcement).
  3. Synthetic DLP corpus evaluation (`EVD-012`, `corpusSize=26`) measured `extension/lib/detectors.ts` precision `85.71%`, recall `63.16%`, **FPR `28.57%`**, FNR `36.84%`: Aadhaar regex `\b\d{4}[ -]\d{4}[ -]\d{4}\b` (`detectors.ts:8`) lacks Verhoeff checksum (causing false positives on Luhn-invalid card numbers and 12-digit invoice IDs) and misses unspaced 12-digit Aadhaar (`DLP-AAD-02`). `redactText()` (`detectors.ts:45-54`) omits `payment_card`, `bank_account`, `internal_confidential`, and unspaced Aadhaar. Zero detectors exist for source code, SSN, PHI, or non-English confidential terms (`lang:ja` recall `0%`, `internal_confidential` recall `33.33%`).
  4. `extension/wxt.config.ts:10` omits `declarativeNetRequest`/`webRequest`; enforcement covers DOM events on 5 baseline consumer web hosts tested only via `MockElement` (`extension/tests/adapters.test.ts:15`), leaving network/WebSocket requests, desktop/mobile apps, Office add-ins, Incognito, unmanaged browsers, and binary PDF/DOCX/XLSX attachments (`documents.ts:80-85`) uninspected or uncovered.
- **Impact Rationale:** Promised real-time policy enforcement and regulated IP/PII protection either fail to execute customer policies, leak undetected/unredacted data on bypass paths, or false-positive on benign numeric strings.
- **Recommended Containment:** Retain `ROADMAP / IN DEVELOPMENT` product status; downgrade overclaiming marketing statements (`CLM-01`–`CLM-04`); wire background sync, policy evaluation from verified store, Verhoeff/Luhn validation, complete redaction, and enterprise browser MDM prerequisites before customer trials.
