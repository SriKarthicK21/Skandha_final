# SKANDA AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# MASTER EXECUTION & ARCHITECTURAL INTEGRATION PLAN

**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Execution Phase:** `Increment 2: Backend Core Integration & Cryptographic Device Enrollment`  
**Status:** `ACTIVE EXECUTION PLAN`  
**Classification:** `ENTERPRISE SECURITY & PLATFORM ARCHITECTURE ARTIFACT`  
**Branch:** `ai-guardian/gate-3b` | **HEAD:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8`  
**Author:** AI Guardian Enterprise Architecture & Security Engineering Team  
**Date:** 2026-11-20  

---

## 1. AUTHORITY, OPERATING RULES & BOUNDARIES

1. **Execution Authority:** Directive `SKANDA-AIG-EXT-INC2-001`, persisted verbatim as `docs/ai-guardian/extension-backend/INC2_DIRECTIVE.md` (SHA-256 `3056ea54ce8fb18f34ee07fd49d4c063a5d3b64ffbfff560af8bcdaf99cb8f3d`).
2. **Authorized Scope:** Backend cryptographic enrollment protocol, device registry domain services, device token issuance (RFC 9068 `at+jwt`), DPoP sender constraint (RFC 9449), server-side revocation checks, heartbeat processing (Tier 1), extension background client integration, and additive migration proposals.
3. **Strict Non-Negotiables:**
   - **Authoritative Database Protection:** `data/skanda.sqlite` is NEVER opened for writing or migrated. Bit-level integrity verified by path guard before and after every workstream.
   - **Allowed Write Set:** `server/services/aiGuardian/device/`, `server/routes/deviceRoutes.ts`, `server/middleware/deviceAuthMiddleware.ts`, `extension/**`, `docs/ai-guardian/extension-backend/**`, `docs/ai-guardian/proposed-migrations/**`, and `tests/ai-guardian/`.
   - **Activation Lock:** All new entry points default to `LOCKED` behind `EXTERNAL_INTEGRATIONS`. Nothing is unlocked in production or authoritative settings.
   - **No Shared File Breakage:** Characterization tests (`tests/ai-guardian/characterization-inc2-shared.test.ts`) pinned before any changes; zero modifications to human authentication or existing tenant isolation.
   - **Software-Bound Key Attestation:** The device key is software-held and non-extractable (`attestation_level = 'SOFTWARE_KEY'`). No claims of hardware attestation or "trusted device".

---

## 2. WORKSTREAM SPECIFICATIONS (12-FIELD STANDARD)

### WS-1: Discovery, Reuse Analysis & Governance Foundation
* **1. Scope:** Evaluation of existing platform entities, authorization roles, audit ledger, and activation lock to maximize asset reuse.
* **2. Objectives:** Establish Entity Reuse Matrix, Schema Fit Assessment, and author specification-first test contracts.
* **3. Dependencies:** Preflight integrity checks, baseline hashes.
* **4. Deliverables:** `INC2_EXECUTION_PLAN.md`, `INC2_SECURITY_TEST_SPEC.md`, `ENTITY_REUSE_MATRIX`.
* **5. Files Affected:** `docs/ai-guardian/extension-backend/*`.
* **6. Security Requirements:** Cryptographic hashing of test specifications; zero trust in client assertions.
* **7. Database Impact:** None.
* **8. API Impact:** None.
* **9. Acceptance Criteria:** Complete Entity Reuse Matrix proving why a dedicated entity is required with reference links to `assets` and `ztna_device_postures`.
* **10. Automated Tests:** Verification of baseline suites (`ws7-activation-lock.test.ts`, `ws2-tenant-isolation.test.ts`).
* **11. Exit Conditions:** Path guard passes; test specifications persisted.
* **12. Rollback Strategy:** Discard documentation drafts; reset working tree.

### WS-2: Domain Model & Lifecycle State Machines
* **1. Scope:** Formal state machine modeling for `EnrollmentRequest` and `DeviceRegistry`.
* **2. Objectives:** Define explicit transition tables, guards, side effects, and audit events; establish re-enrollment and supersession rules.
* **3. Dependencies:** WS-1.
* **4. Deliverables:** `STATE_MACHINES.md` (in `DEVICE_IDENTITY_AND_TOKEN_DESIGN.md`).
* **5. Files Affected:** `server/services/aiGuardian/device/types.ts`.
* **6. Security Requirements:** Terminal states (`COMPLETED`, `EXPIRED`, `LOCKED`, `REVOKED`, `SUPERSEDED`) are final and immutable. Client claims cannot trigger transitions.
* **7. Database Impact:** In-memory models and proposal DDL constraints.
* **8. API Impact:** State representation in API payloads.
* **9. Acceptance Criteria:** Both state machines documented with complete transition tables and audit linkages.
* **10. Automated Tests:** Unit tests validating state machine transitions and invalid transition rejections.
* **11. Exit Conditions:** Types compiled with strict TypeScript; state machine assertions verified.
* **12. Rollback Strategy:** Revert `server/services/aiGuardian/device/types.ts`.

### WS-3: Enrollment Protocol (Backend Engine)
* **1. Scope:** Implementation of three-phase cryptographic enrollment: Initiation, Begin, and Complete.
* **2. Objectives:** Secure exchange of CSPRNG 256-bit enrollment secret, ECDSA P-256 public key validation, 256-bit challenge nonce generation, and canonical binary signed proof-of-possession verification.
* **3. Dependencies:** WS-2.
* **4. Deliverables:** `server/services/aiGuardian/device/enrollmentService.ts`, `ENROLLMENT_PROTOCOL.md`.
* **5. Files Affected:** `server/services/aiGuardian/device/*`.
* **6. Security Requirements:** Constant-time secret comparison; single-use challenge consumption; IEEE P1363 and DER cross-decoding; atomic transaction commit; generic enumeration-resistant errors.
* **7. Database Impact:** Disposable database table operations for challenges and enrollments.
* **8. API Impact:** `POST /api/v1/ai-guardian/device/enroll/initiate`, `POST /api/v1/ai-guardian/device/enroll/begin`, `POST /api/v1/ai-guardian/device/enroll/complete`.
* **9. Acceptance Criteria:** Successful end-to-end enrollment on disposable database; concurrent completes produce exactly one winner.
* **10. Automated Tests:** `tests/ai-guardian/device-enrollment/enrollment-protocol.test.ts`.
* **11. Exit Conditions:** All negative test cases (expired, replayed, wrong curve, wrong signature) rejected with indistinguishable errors.
* **12. Rollback Strategy:** Remove enrollment service files; re-run path guard.

### WS-4: Device Credentials, Authentication & Revocation
* **1. Scope:** Short-lived asymmetric JWT token issuance (`at+jwt`), DPoP sender-constraint verification, and continuous server-side revocation checks.
* **2. Objectives:** Issue ES256 JWTs with `cnf` confirmation claims; enforce per-request DPoP proof matching; enforce immediate status check on every request.
* **3. Dependencies:** WS-3.
* **4. Deliverables:** `server/services/aiGuardian/device/tokenService.ts`, `server/middleware/deviceAuthMiddleware.ts`.
* **5. Files Affected:** `server/services/aiGuardian/device/*`, `server/middleware/*`.
* **6. Security Requirements:** Token lifetime $\le 15 \text{ min}$; reject symmetric algorithms; reject embedded key headers (`jku`, `jwk`); DPoP proof replay prevention; reject legacy prototype key (`X-AI-GUARD-Key`).
* **7. Database Impact:** DPoP `jti` replay store and token metadata.
* **8. API Impact:** `POST /api/v1/ai-guardian/device/token/renew`.
* **9. Acceptance Criteria:** Stolen token without private key fails DPoP proof; revoked device immediately denied.
* **10. Automated Tests:** `tests/ai-guardian/device-enrollment/token-auth.test.ts`.
* **11. Exit Conditions:** Token verification and revocation benchmarks recorded; zero crash on missing provider.
* **12. Rollback Strategy:** Remove token service and middleware files.

### WS-5: Device Registry & Persistence Proposals
* **1. Scope:** Schema definition for device registry, enrollment requests, challenges, DPoP replays, and signing keys.
* **2. Objectives:** Author SQL migration proposals outside discovery runner path; rehearse on disposable databases.
* **3. Dependencies:** WS-2, WS-3, WS-4.
* **4. Deliverables:** `docs/ai-guardian/proposed-migrations/020_ai_guardian_device_enrollment_registry.sql`, `DEVICE_REGISTRY_DESIGN.md`.
* **5. Files Affected:** `docs/ai-guardian/proposed-migrations/*`.
* **6. Security Requirements:** Foreign keys enforced; schema-presence guard fails closed when tables absent in authoritative DB; no migration auto-applied.
* **7. Database Impact:** ZERO modification to `data/skanda.sqlite`. Full rehearsal on temporary memory/file SQLite DB.
* **8. API Impact:** Schema-presence guard returns 503 Service Unavailable when tables missing.
* **9. Acceptance Criteria:** 100% rehearsal success (DDL, atomicity, rollback, reapply); ordering collision analysis completed.
* **10. Automated Tests:** Migration rehearsal test script.
* **11. Exit Conditions:** Authoritative database hash unchanged.
* **12. Rollback Strategy:** Delete proposed SQL migration file.

### WS-6: Authorization, Tenancy, Activation Lock & Audit
* **1. Scope:** Human RBAC permissions for device governance, activation lock wiring, and audit logging.
* **2. Objectives:** Map `ai_guardian.device.*` permissions to roles; register device routes in entry point registry under `EXTERNAL_INTEGRATIONS`; write tamper-evident audit logs.
* **3. Dependencies:** WS-3, WS-4, WS-5.
* **4. Deliverables:** `server/routes/deviceRoutes.ts`, `server/services/aiGuardian/device/auditHelper.ts`.
* **5. Files Affected:** `server/routes/*`, `server/services/aiGuardian/device/*`.
* **6. Security Requirements:** TenantScope verified from server records; cross-tenant requests return 404 with no existence leak; audit logs written in same transaction.
* **7. Database Impact:** Audit ledger writes on disposable DB.
* **8. API Impact:** Mount `/api/v1/ai-guardian/device/*` behind activation lock.
* **9. Acceptance Criteria:** Every device route refuses while activation lock is `LOCKED`; audit chain verified intact.
* **10. Automated Tests:** `tests/ai-guardian/device-enrollment/activation-lock-routes.test.ts`.
* **11. Exit Conditions:** Static registry test confirms all device endpoints registered.
* **12. Rollback Strategy:** Unmount router; revert route files.

### WS-7: Extension Enrollment Client & Transport
* **1. Scope:** Background-context enrollment client and credential lifecycle manager in browser extension.
* **2. Objectives:** Implement extension enrollment state machine in IndexedDB; add single backend origin to manifest; render minimal enrollment UI.
* **3. Dependencies:** WS-3, WS-4.
* **4. Deliverables:** `extension/lib/enrollment/client.ts`, `extension/entrypoints/options/main.ts`.
* **5. Files Affected:** `extension/lib/enrollment/*`, `extension/entrypoints/*`, `extension/wxt.config.ts`.
* **6. Security Requirements:** Background-only execution; private key never exported; zero raw enrollment secrets logged or stored; automatic renewal via alarms.
* **7. Database Impact:** Extension IndexedDB stores only.
* **8. API Impact:** Client contacts `/api/v1/ai-guardian/device/*`.
* **9. Acceptance Criteria:** Interrupted enrollment recovers safely across service worker restarts without generating secondary keys.
* **10. Automated Tests:** Extension unit tests for enrollment client.
* **11. Exit Conditions:** Extension builds cleanly; bundle size remains <60KB; Increment 1 tests pass.
* **12. Rollback Strategy:** Revert extension changes.

### WS-8: Heartbeat Engine (Tier 1 Default Authorized)
* **1. Scope:** Authenticated periodic device heartbeat with write coalescing and rate limiting.
* **2. Objectives:** Implement `POST /api/v1/ai-guardian/device/heartbeat` updating `last_heartbeat` and policy acknowledgment.
* **3. Dependencies:** WS-4, WS-5.
* **4. Deliverables:** `server/services/aiGuardian/device/heartbeatService.ts`, `INC2_API_SPECIFICATION.md`.
* **5. Files Affected:** `server/services/aiGuardian/device/*`, `server/routes/deviceRoutes.ts`.
* **6. Security Requirements:** Rate limited; payload size bounded ($\le 2\text{ KB}$); write coalescing (no DB update more than once per 5 minutes); client version logged as client-reported.
* **7. Database Impact:** Updates `last_heartbeat` and `acknowledged_policy_version` on disposable DB.
* **8. API Impact:** `POST /api/v1/ai-guardian/device/heartbeat`.
* **9. Acceptance Criteria:** Coalescing verifies subsequent calls within threshold update in-memory cache without emitting redundant database writes.
* **10. Automated Tests:** `tests/ai-guardian/device-enrollment/heartbeat.test.ts`.
* **11. Exit Conditions:** Latency $<5\text{ ms}$; tested under load.
* **12. Rollback Strategy:** Remove heartbeat service.

### WS-9: Security Verification, Interoperability & Mutation
* **1. Scope:** Comprehensive security verification suite, real WebCrypto cross-implementation test, mutation checks, and performance measurement.
* **2. Objectives:** Execute end-to-end tests against real WebCrypto signatures produced in Chromium fixture; execute mutation checks; measure token issuance/verification latencies.
* **3. Dependencies:** WS-1 through WS-8.
* **4. Deliverables:** `INC2_TEST_REPORT.md`, `INC2_GATE_ASSESSMENT.md`.
* **5. Files Affected:** `tests/ai-guardian/device-enrollment/*`, scratch mutation runners.
* **6. Security Requirements:** Negative tests outnumber positive tests; all mutation controls caught cleanly.
* **7. Database Impact:** Disposable test DB execution only.
* **8. API Impact:** None.
* **9. Acceptance Criteria:** All 5 gates (Gates A–E) satisfied; path guard confirms authoritative DB unchanged.
* **10. Automated Tests:** 100% of Increment 2 suites passing.
* **11. Exit Conditions:** Gate 1A and Gate 2 evaluation documented.
* **12. Rollback Strategy:** Stop at Increment 2 gate boundary.

---

## 3. ACTIVATION LOCK MAPPING & CHOKE POINTS

In accordance with WS-6 and Directive Section 2:
```typescript
// Registered Live Entry Points for Device Integration
ActivationLockGuard.registerLiveEntryPoint('/api/v1/ai-guardian/device/enroll/initiate', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('/api/v1/ai-guardian/device/enroll/begin', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('/api/v1/ai-guardian/device/enroll/complete', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('/api/v1/ai-guardian/device/token/renew', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('/api/v1/ai-guardian/device/heartbeat', 'EXTERNAL_INTEGRATIONS');
```
* **Status:** All capabilities default strictly to `LOCKED`.
* **Fail-Closed Semantics:** Attempting to invoke any endpoint while `EXTERNAL_INTEGRATIONS` is locked immediately returns HTTP 423 Locked with error code `CAPABILITY_ACTIVATION_LOCKED`.
* **Production Key Provisioning:** Signing key rotation and creation are locked behind `PRODUCTION_KEY_PROVISIONING`. Local development provider operates exclusively in `development` and `test` environments.
