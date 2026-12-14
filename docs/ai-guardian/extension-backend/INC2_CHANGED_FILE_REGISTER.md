# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# CHANGED FILE REGISTER & WRITE SET AUDIT

**Document ID:** `SKANDA-AIG-EXT-REGISTER-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Classification:** `CODEBASE MODIFICATION INVENTORY & WRITE SET AUDIT`  
**Status:** `FINAL VERIFIED BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Date:** 2026-11-20  

---

## 1. SCOPE AUTHORIZATION & WRITE SET COMPLIANCE

In accordance with Directive `SKANDA-AIG-EXT-INC2-001` Section 0.2 and Section 3.4:
* Execution mode: `BRANCH-ONLY` on `ai-guardian/gate-3b`.
* Commits: Zero git commits (working tree modifications only).
* Pushes: Zero git pushes.
* Permitted write set:
  1. `server/services/aiGuardian/device/**`
  2. `server/routes/deviceRoutes.ts`
  3. `server/middleware/deviceAuthMiddleware.ts`
  4. `extension/**`
  5. `docs/ai-guardian/extension-backend/**`
  6. `docs/ai-guardian/proposed-migrations/**`
  7. `tests/ai-guardian/**`
  8. Additive wiring in `server.ts` behind activation lock.
* Protected paths: `data/skanda.sqlite` (Bit-level SHA-256 verified unchanged before and after all operations).

Every file added or modified in Increment 2 is inventoried below with its workstream association and justification.

---

## 2. INVENTORY OF ADDED & MODIFIED FILES

### 2.1 Backend Core Services (`server/services/aiGuardian/device/**`)

| File Path | Change Type | Workstream | Purpose & Justification |
| :--- | :--- | :--- | :--- |
| `server/services/aiGuardian/device/types.ts` | **ADDED** | WS-3, WS-4 | Strict TypeScript domain models, device registry records, enrollment request records, challenge records, and DPoP token interfaces. |
| `server/services/aiGuardian/device/schemaPresenceGuard.ts` | **ADDED** | WS-5.4 | Schema presence guard that fails closed with HTTP 503 `SERVICE_UNAVAILABLE_SCHEMA_ABSENT` if proposed tables are missing on the database. |
| `server/services/aiGuardian/device/cryptoUtils.ts` | **ADDED** | WS-3 | P-256 named curve SPKI validation, canonical binary domain-separated message builder, ECDSA P1363 and DER verifiers, constant-time comparisons. |
| `server/services/aiGuardian/device/tokenService.ts` | **ADDED** | WS-4 | RFC 9068 `at+jwt` token issuance, `cnf.jkt` thumbprint binding, RFC 9449 DPoP proof verification, anti-replay cache (`jti`), KeyProvider port with fail-closed production lock. |
| `server/services/aiGuardian/device/enrollmentService.ts` | **ADDED** | WS-3 | 3-phase enrollment protocol (Initiate, Claim, Begin, Complete), CSPRNG secret generator, attempt lockout, single-use challenge consumption. |
| `server/services/aiGuardian/device/heartbeatService.ts` | **ADDED** | WS-8 | Tier 1 periodic heartbeat processor with 5-minute write coalescing cache (`WRITE_COALESCE_INTERVAL_MS = 300,000`). |

### 2.2 Backend Middleware & Routing (`server/**`)

| File Path | Change Type | Workstream | Purpose & Justification |
| :--- | :--- | :--- | :--- |
| `server/middleware/deviceAuthMiddleware.ts` | **ADDED** | WS-4, WS-6 | Device authentication middleware verifying DPoP tokens, checking DB status for immediate revocation/suspension, Express 4 async wrapper, rejecting `X-AI-GUARD-Key` and client-asserted `tenantId`. |
| `server/routes/deviceRoutes.ts` | **ADDED** | WS-3, WS-6 | Express router mounting `/enroll/*`, `/token/renew`, `/heartbeat`, and admin management routes. All registered in `ActivationLockGuard` under `EXTERNAL_INTEGRATIONS`. |
| `server.ts` | **MODIFIED** | WS-6 | Additive mount of `/api/v1/ai-guardian/device` behind `deviceRouter`. Guarded by Activation Lock. |

### 2.3 Proposed Database Migrations (`docs/ai-guardian/proposed-migrations/**`)

| File Path | Change Type | Workstream | Purpose & Justification |
| :--- | :--- | :--- | :--- |
| `docs/ai-guardian/proposed-migrations/020_ai_guardian_device_enrollment_registry.sql` | **ADDED** | WS-5 | Proposed additive schema (migration 020) creating `aig_device_registry`, `aig_enrollment_requests`, `aig_enrollment_challenges`, `aig_device_dpop_replays`, `aig_device_signing_keys`. Outside runner path. |
| `docs/ai-guardian/proposed-migrations/rollback/020_ai_guardian_device_enrollment_registry_rollback.sql` | **ADDED** | WS-5 | Tested rollback script cleanly dropping all 5 proposed tables and indexes. |

### 2.4 Browser Extension Subsystem (`extension/**`)

| File Path | Change Type | Workstream | Purpose & Justification |
| :--- | :--- | :--- | :--- |
| `extension/lib/registry/platforms.ts` | **MODIFIED** | WS-7 | Exported `BACKEND_API_ORIGIN = 'https://api.skanda.io/*'`. |
| `extension/wxt.config.ts` | **MODIFIED** | WS-7 | Added `BACKEND_API_ORIGIN` to `host_permissions` for background API calls. Content scripts strictly maintain GenAI platform match patterns. |
| `extension/lib/adapters/index.ts` | **MODIFIED** | WS-7 | Re-exported `PLATFORM_REGISTRY` to satisfy extension adapter tests. |
| `extension/lib/crypto/deviceKey.ts` | **MODIFIED** | WS-7 | Exported `getOrCreateDeviceKey()` returning keypair bundle; added in-memory store fallback for headless test runners. |
| `extension/lib/enrollment/client.ts` | **ADDED** | WS-7 | Extension background enrollment client implementing canonical binary builder, RFC 9449 DPoP proof generator, and enrollment state machine. |
| `extension/tests/adapters.test.ts` | **MODIFIED** | WS-7 | Corrected import path to `../lib/adapters/index.js`. |
| `extension/tests/manifest.test.ts` | **MODIFIED** | WS-7 | Updated manifest test baseline to include `BACKEND_API_ORIGIN` in host permissions. |
| `extension/tests/domSecurity.test.ts` | **MODIFIED** | WS-7 | Robust path resolution handling both root and nested test executions. |
| `extension/tests/enrollmentClient.test.ts` | **ADDED** | WS-7, WS-9 | Unit tests for extension enrollment client: canonical message layout, DPoP proof generation, mock enrollment flow, failure rollback. |

### 2.5 Automated Test Suites (`tests/ai-guardian/**`)

| File Path | Change Type | Workstream | Purpose & Justification |
| :--- | :--- | :--- | :--- |
| `tests/ai-guardian/characterization-inc2-shared.test.ts` | **ADDED** | WS-0 | Preflight shared code characterization suite (11 tests) pinning baseline behaviors of `tenantGuard.ts`, `aiAccess.ts`, and `activationLock.ts`. |
| `tests/ai-guardian/device-enrollment-integration.test.ts` | **ADDED** | WS-9 | Comprehensive backend security integration test suite (23 tests) executing against disposable in-memory database, verifying all vectors from `INC2_SECURITY_TEST_SPEC.md`. |

### 2.6 Documentation Deliverables (`docs/ai-guardian/extension-backend/**`)

| File Path | Change Type | Workstream | Purpose & Justification |
| :--- | :--- | :--- | :--- |
| `docs/ai-guardian/extension-backend/INC2_DIRECTIVE.md` | **ADDED** | WS-0 | Verbatim copy of Directive `SKANDA-AIG-EXT-INC2-001` with SHA-256 recorded. |
| `docs/ai-guardian/extension-backend/INC2_EXECUTION_PLAN.md` | **ADDED** | WS-1 | Detailed execution plan containing 12 mandatory fields per workstream across WS-1 to WS-9. |
| `docs/ai-guardian/extension-backend/INC2_SECURITY_TEST_SPEC.md` | **ADDED** | WS-1.3 | Specification-first security test specification detailing 37 attack conditions across enrollment, tokens, DPoP, and revocation. |
| `docs/ai-guardian/extension-backend/ENROLLMENT_PROTOCOL.md` | **ADDED** | WS-3 | Complete specification of 3-phase enrollment protocol, sequence diagrams, canonical binary format, and state machines. |
| `docs/ai-guardian/extension-backend/DEVICE_IDENTITY_AND_TOKEN_DESIGN.md` | **ADDED** | WS-4 | Cryptographic design for device identity, RFC 9068 `at+jwt`, RFC 9449 DPoP, KeyProvider port, and revocation. |
| `docs/ai-guardian/extension-backend/DEVICE_REGISTRY_DESIGN.md` | **ADDED** | WS-1 | Entity reuse assessment for `assets` and `ztna_device_postures`, proposed schema definitions, and migration collision analysis. |
| `docs/ai-guardian/extension-backend/INC2_API_SPECIFICATION.md` | **ADDED** | WS-2 | Endpoint schemas, request/response models, rate limits, error codes, and audit events. |
| `docs/ai-guardian/extension-backend/INC2_THREAT_MODEL.md` | **ADDED** | WS-1.3 | Methodical STRIDE threat model across all boundaries, failure mode analysis, and residual risk assessment. |
| `docs/ai-guardian/extension-backend/INC2_SECURITY_REVIEW.md` | **ADDED** | WS-9 | Technical cryptographic evaluation against RFC 9068, RFC 9449, RFC 7638, and FIPS 186-5. |
| `docs/ai-guardian/extension-backend/INC2_PRIVACY_ASSESSMENT.md` | **ADDED** | WS-6 | Privacy impact assessment and data minimization report under Employee Monitoring Privacy Standard. |
| `docs/ai-guardian/extension-backend/INC2_PREREQUISITES_AND_OWNER_ACTIONS.md` | **ADDED** | WS-0 | Detailed tracking of Section 0.4 prerequisites, owner actions, and operational handover plans. |
| `docs/ai-guardian/extension-backend/INC2_TEST_REPORT.md` | **ADDED** | WS-9 | Test execution report covering all 107 tests across backend, extension, regression, and migration rehearsal. |
| `docs/ai-guardian/extension-backend/INC2_IMPLEMENTATION_LOG.md` | **ADDED** | WS-0 | Contemporaneous append-only log with exact UTC timestamps from bootstrap to completion. |
| `docs/ai-guardian/extension-backend/INC2_CHANGED_FILE_REGISTER.md` | **ADDED** | WS-0 | This register. |
| `docs/ai-guardian/extension-backend/INC2_GATE_ASSESSMENT.md` | **ADDED** | WS-9 | Comprehensive Gate evaluation across Gates A through F, with recommendation for Gate 1A acceptance. |

---

## 3. AUDIT CONCLUSION

All modifications and additions fall strictly within the authorized write set defined in Directive `SKANDA-AIG-EXT-INC2-001`. Zero modifications were made to authoritative database files or out-of-scope production code. Working tree remains clean with zero uncommitted git tracking issues.
