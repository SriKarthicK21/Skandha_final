# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# WORKSTREAM EXECUTION PLAN & ACCEPTANCE MATRIX

**Document ID:** `SKANDA-AIG-EXT-INC3-PLAN-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `PROGRAMME EXECUTION PLAN & WORKSTREAM SPECIFICATION`  
**Operating Mode:** `BRANCH-ONLY (ai-guardian/gate-3b)`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** Principal Enterprise Software Architect & Security Engineering Lead  
**Date:** 2026-11-20  

---

## 1. PURPOSE & GOVERNANCE MODEL

This Execution Plan establishes the operational blueprint for **Browser Extension Increment 3: Enterprise Telemetry Ingestion and Signed Policy Synchronization**. In strict compliance with the AI Guardian Master Directive and Directive `SKANDA-AIG-EXT-INC3-001`, each workstream is defined across twelve mandatory fields to guarantee predictable, auditable, and security-hardened delivery.

---

## 2. WORKSTREAM SPECIFICATIONS (WS-1 TO WS-12)

### WS-1: Foundation Verification, Reuse & Crosswalks
1. **Scope:** Verification of Increment 2 foundation; authoring event terminology, route namespace, and data class crosswalks; entity reuse assessment; execution plan and security test specification.
2. **Objectives:** Ensure zero divergence between Increment 2 and Increment 3; establish entity reuse before authoring new tables; author hashed test spec before implementation.
3. **Dependencies:** Verified completion of Increment 2 (Gate 1A reached); preflight snapshot and path guard script.
4. **Deliverables:** `INC3_PREFLIGHT_REPORT.md`, `INC3_EXECUTION_PLAN.md`, `INC3_SECURITY_TEST_SPEC.md`, `INC3_ARCHITECTURE.md`, `INC3_DECISIONS.md`.
5. **Files Affected:** `docs/ai-guardian/telemetry-policy/*`.
6. **Security Requirements:** All tests hashed before code authoring; zero assumptions regarding Increment 2 completeness.
7. **Database Impact:** Read-only verification of existing schema. Zero writes to `data/skanda.sqlite`.
8. **API Impact:** Verification of existing `/api/v1/ai-guardian/device` namespace.
9. **Acceptance Criteria:** Crosswalks complete; entity reuse matrix justifies every proposed table; test spec hashed.
10. **Automated Tests:** Preflight characterization test suite execution; path guard execution.
11. **Exit Conditions:** All architectural deliverables approved in Stage 1 baseline.
12. **Rollback Strategy:** Delete untracked files in `docs/ai-guardian/telemetry-policy/`.

### WS-2: Telemetry Contract & Privacy Boundary
1. **Scope:** Versioned event schema, backend allowlist validation, denylist defense-in-depth, and anti-surveillance privacy boundary.
2. **Objectives:** Define 15 structured event types; guarantee zero Class A content can enter backend; enforce bounded field lengths and numeric ranges; derive tenant and device strictly from server authentication context.
3. **Dependencies:** WS-1 schema crosswalk and data classification standards.
4. **Deliverables:** `TELEMETRY_EVENT_SPECIFICATION.md`, `TELEMETRY_PRIVACY_MODEL.md`, `server/services/aiGuardian/telemetry/types.ts`, `server/services/aiGuardian/telemetry/privacyGuard.ts`.
5. **Files Affected:** `docs/ai-guardian/telemetry-policy/*`, `server/services/aiGuardian/telemetry/*`.
6. **Security Requirements:** No free-text wire fields; prototype pollution keys rejected; unknown properties stripped and rejected; reject before persistence.
7. **Database Impact:** None (schema definition only).
8. **API Impact:** Defines wire schemas for batch ingestion.
9. **Acceptance Criteria:** Injected Class A prompt content, nested objects, and encoded payloads are rejected 100%.
10. **Automated Tests:** Unit tests injecting canaries, XSS strings, oversized arrays, and prototype keys.
11. **Exit Conditions:** Privacy guard and schema validator fully pass unit test suite.
12. **Rollback Strategy:** Discard added telemetry types and privacy guard modules.

### WS-3: Ingestion API, Acknowledgements & Persistence
1. **Scope:** Backend endpoint `POST /api/v1/ai-guardian/telemetry/events/batch`, idempotency engine, per-event acknowledgement contract, and disposable database persistence.
2. **Objectives:** Process batches atomically; enforce unique constraint on `(tenant_id, device_id, event_id)`; return per-event dispositions (`ACCEPTED`, `DUPLICATE`, `REJECTED`, `RETRYABLE_FAILURE`); commit before acknowledging.
3. **Dependencies:** WS-2 schemas; Increment 2 `deviceAuthMiddleware.ts` and `ActivationLockGuard`.
4. **Deliverables:** `TELEMETRY_API_SPECIFICATION.md`, `TELEMETRY_DATA_MODEL.md`, `server/services/aiGuardian/telemetry/ingestionService.ts`, `server/routes/telemetryRoutes.ts`.
5. **Files Affected:** `server/services/aiGuardian/telemetry/*`, `server/routes/telemetryRoutes.ts`, `server.ts`.
6. **Security Requirements:** Express 4 async wrapper fail-closed; activation lock `LIVE_TELEMETRY_INGESTION` default `LOCKED`; DPoP sender constraint enforced.
7. **Database Impact:** Proposed migration 021 tables (`aig_telemetry_events`, `aig_telemetry_batches`, `aig_telemetry_event_deduplication`) rehearsed on disposable DB only.
8. **API Impact:** New endpoint mounted behind activation lock and device auth.
9. **Acceptance Criteria:** Batch ingestion succeeds; duplicates detected; conflicts flagged; locked routes return 423.
10. **Automated Tests:** Multi-process concurrency tests; duplicate conflict tests; activation lock tests.
11. **Exit Conditions:** Ingestion service and routes pass all integration tests.
12. **Rollback Strategy:** Remove `telemetryRoutes.ts` mount in `server.ts`; discard service files.

### WS-4: Policy Model, Authoring Lifecycle & Compilation
1. **Scope:** Policy administration service layer, lifecycle state machine, deterministic compilation engine, and RBAC mapping.
2. **Objectives:** Implement 7-state policy lifecycle (`DRAFT` to `EXPIRED`); enforce Segregation of Duties (author cannot approve); deterministic byte-identical compilation.
3. **Dependencies:** Existing platform `EnterpriseAuditService` and RBAC models.
4. **Deliverables:** `POLICY_PACKAGE_SPECIFICATION.md`, `POLICY_AUTHORING_AND_APPROVAL.md`, `server/services/aiGuardian/policy/policyService.ts`, `server/services/aiGuardian/policy/compiler.ts`.
5. **Files Affected:** `server/services/aiGuardian/policy/*`, `docs/ai-guardian/telemetry-policy/*`.
6. **Security Requirements:** Publishing policy with `BLOCK` or `REDACT` requires `ENFORCEMENT_AND_BLOCKING` unlocked; immutable published packages.
7. **Database Impact:** Proposed migration 021 tables (`aig_policy_packages`, `aig_policy_versions`, `aig_policy_approvals`).
8. **API Impact:** Administrative policy management endpoints (human-authenticated).
9. **Acceptance Criteria:** Deterministic compilation verified; self-approval rejected; approval-hash binding enforced.
10. **Automated Tests:** Compilation reproducibility tests; SoD violation tests; state machine transition tests.
11. **Exit Conditions:** Policy service compiles, transitions, and validates policy packages cleanly.
12. **Rollback Strategy:** Discard policy service and compiler modules.

### WS-5: Signing, Trust Roots, Key Rotation & Revocation
1. **Scope:** RFC 7515 JWS ES256 signing of raw transmitted bytes, dedicated policy signing and trust-root keys, trust manifest generation, epoch rollback protection.
2. **Objectives:** Sign exact payload bytes; integrate KeyProvider port; enforce `PRODUCTION_KEY_PROVISIONING` lock; build trust manifest with epoch and expiry.
3. **Dependencies:** WS-4 compiled packages; Increment 2 KeyProvider interfaces.
4. **Deliverables:** `POLICY_SIGNING_AND_KEY_ROTATION.md`, `server/services/aiGuardian/policy/signingService.ts`, `server/services/aiGuardian/policy/trustManifestService.ts`.
5. **Files Affected:** `server/services/aiGuardian/policy/*`.
6. **Security Requirements:** Key separation (device key != token key != policy signing key != trust root); zero production keys provisioned.
7. **Database Impact:** Proposed migration 021 table `aig_policy_trust_manifests`.
8. **API Impact:** Internal signing and manifest generation services.
9. **Acceptance Criteria:** JWS ES256 signatures produced in IEEE P1363 layout; verified cleanly by WebCrypto; epoch rollback rejected.
10. **Automated Tests:** Cross-implementation WebCrypto signature verification; epoch downgrade tests.
11. **Exit Conditions:** Signing service produces valid verifiable JWS packages and signed manifests.
12. **Rollback Strategy:** Discard signing and trust manifest service modules.

### WS-6: Policy Distribution Protocol
1. **Scope:** Device-facing distribution endpoints for signed policy packages, status documents, and trust manifests.
2. **Objectives:** Mount `GET /policy/current`, `GET /policy/status`, `GET /policy/manifest`, and `POST /policy/acknowledge`; support conditional retrieval via ETag; derive tenant from device context.
3. **Dependencies:** WS-4 and WS-5 services; `deviceAuthMiddleware.ts`.
4. **Deliverables:** `POLICY_DISTRIBUTION_PROTOCOL.md`, `server/routes/policyRoutes.ts`.
5. **Files Affected:** `server/routes/policyRoutes.ts`, `server.ts`.
6. **Security Requirements:** `Cache-Control: private, no-cache`; activation lock `POLICY_DISTRIBUTION_AND_SYNC` default `LOCKED`; cross-tenant requests return 404/403.
7. **Database Impact:** Queries `aig_policy_packages` and `aig_policy_trust_manifests`.
8. **API Impact:** Device distribution endpoints mounted under `/api/v1/ai-guardian/policy`.
9. **Acceptance Criteria:** Authenticated device retrieves signed package; 304 Not Modified returned on matching ETag; cross-tenant access blocked.
10. **Automated Tests:** Conditional GET tests; cross-tenant query tests; activation lock refusal tests.
11. **Exit Conditions:** Policy routes pass all integration and DPoP verification tests.
12. **Rollback Strategy:** Unmount `policyRoutes.ts` from `server.ts`.

### WS-7: Extension Policy Lifecycle, Offline Behavior & Time Integrity
1. **Scope:** Extension background policy client, WebCrypto JWS signature verification, trust manifest evaluation, staged-then-atomic IndexedDB activation, and offline state machine.
2. **Objectives:** Verify root signature before manifest; verify manifest active `kid` before policy; verify sequence and tenant binding; atomicity under crash injection; time integrity and clock anomaly handling.
3. **Dependencies:** WS-5 JWS format and WS-6 distribution API.
4. **Deliverables:** `EXTENSION_POLICY_LIFECYCLE.md`, `OFFLINE_ENFORCEMENT_MODEL.md`, `extension/lib/policy/*`.
5. **Files Affected:** `extension/lib/policy/*`.
6. **Security Requirements:** Background-only verification; content scripts receive compiled config only; invalid package never replaces valid package.
7. **Database Impact:** Extension IndexedDB storage (`skanda_guardian_policy_db`). Zero server DB impact.
8. **API Impact:** Consumes WS-6 distribution endpoints.
9. **Acceptance Criteria:** Verified policy activated atomically; sequence rollback rejected; clock rollback transitions to `EXPIRED_CACHED`.
10. **Automated Tests:** Simulated crash during activation; clock rollback tests; tampered signature rejection tests.
11. **Exit Conditions:** Extension policy manager compiles cleanly and passes all extension unit tests.
12. **Rollback Strategy:** Discard `extension/lib/policy/*` modules.

### WS-8: Enforcement Integration
1. **Scope:** Connect verified policy configuration to existing platform adapters (`chatgpt`, `claude`, etc.) and DLP inspection rules.
2. **Objectives:** Configure local inspection dynamically from verified policy; record rule ID, detector ID, category, decision, and verified outcome; raw prompts stay local.
3. **Dependencies:** WS-7 active policy configuration; Increment 1 platform adapters.
4. **Deliverables:** `extension/lib/policy/enforcementBridge.ts`.
5. **Files Affected:** `extension/lib/policy/*`, `extension/entrypoints/content.ts`.
6. **Security Requirements:** Local inspection only; zero external AI calls for decisions; decisions never reported as unverified outcomes.
7. **Database Impact:** None.
8. **API Impact:** Feeds events into extension outbox for WS-3 ingestion.
9. **Acceptance Criteria:** Adapters apply policy rules; disabled platform returns `NOT_ENFORCEABLE_ON_PATH`; decision matches Increment 1 baseline.
10. **Automated Tests:** Dynamic policy enforcement tests with mock adapters.
11. **Exit Conditions:** Content script and background worker apply active policy rules cleanly.
12. **Rollback Strategy:** Revert content script wiring to hardcoded Increment 1 baseline.

### WS-9: GRC & Audit Integration (Ports Only)
1. **Scope:** Define domain-event emission ports mapping telemetry to GRC concepts (governance, risk, compliance, incident, asset) and log administrative lifecycle events.
2. **Objectives:** Zero direct writes to GRC tables; zero automated incident creation; map events as client-reported observations.
3. **Dependencies:** Existing `EnterpriseAuditService`.
4. **Deliverables:** `server/services/aiGuardian/telemetry/grcMappingPort.ts`.
5. **Files Affected:** `server/services/aiGuardian/telemetry/*`.
6. **Security Requirements:** AGX claims compliance; labels events as untrusted observations; audit events in same transaction.
7. **Database Impact:** Writes to existing `audit_logs` table via `EnterpriseAuditService`.
8. **API Impact:** Internal domain event listener interface.
9. **Acceptance Criteria:** Administrative actions logged; telemetry events map to GRC vocabulary without mutating GRC tables.
10. **Automated Tests:** Audit ledger emission tests.
11. **Exit Conditions:** GRC mapping port complete and documented.
12. **Rollback Strategy:** Discard `grcMappingPort.ts`.

### WS-10: Observability & Performance Benchmarks
1. **Scope:** Observability metrics, correlation tracking, synthetic benchmarking, and performance characterization.
2. **Objectives:** Implement metric counters without tenant/device cardinality; benchmark event validation, batch ingestion, signature verification, and IndexedDB operations.
3. **Dependencies:** WS-3 and WS-5 services.
4. **Deliverables:** `INC3_PERFORMANCE_REPORT.md`, `server/services/aiGuardian/telemetry/metrics.ts`.
5. **Files Affected:** `server/services/aiGuardian/telemetry/*`, `docs/ai-guardian/telemetry-policy/*`.
6. **Security Requirements:** No raw content, keys, or personal values in metrics or logs; canary tests prove zero leakage.
7. **Database Impact:** None.
8. **API Impact:** Metrics exported via internal collector.
9. **Acceptance Criteria:** Benchmarks report median, p95, p99; zero canary leakage in logs.
10. **Automated Tests:** Benchmark execution script; canary privacy scan.
11. **Exit Conditions:** Performance report documented with synthetic data results.
12. **Rollback Strategy:** Discard metrics module.

### WS-11: Database Schema & Migration Proposals (021)
1. **Scope:** Authored proposed migration 021 and rollback DDL in `docs/ai-guardian/proposed-migrations/` outside runner path.
2. **Objectives:** Define schema for telemetry and policy; rehearse on fresh disposable database; implement schema presence guards.
3. **Dependencies:** WS-3, WS-4, WS-5 schemas.
4. **Deliverables:** `docs/ai-guardian/proposed-migrations/021_ai_guardian_telemetry_policy_sync.sql` and rollback DDL.
5. **Files Affected:** `docs/ai-guardian/proposed-migrations/*`, `server/services/aiGuardian/telemetry/schemaPresenceGuard.ts`.
6. **Security Requirements:** Authoritative DB untouched; foreign keys enabled; CHECK constraints; schema presence guard fails closed (503).
7. **Database Impact:** Zero mutations to `data/skanda.sqlite`. Disposable DB rehearsal only.
8. **API Impact:** Schema presence guard protects all Increment 3 endpoints.
9. **Acceptance Criteria:** Rehearsal passes apply, constraints, rollback, and re-apply cleanly.
10. **Automated Tests:** Disposable database rehearsal test script.
11. **Exit Conditions:** Migration 021 validated and recorded.
12. **Rollback Strategy:** Delete migration 021 SQL files.

### WS-12: Comprehensive Verification & Gate Pack
1. **Scope:** Full verification test suite, mutation testing, cross-implementation tests, and final gate assessment.
2. **Objectives:** Execute all negative and positive test scenarios; perform mutation checks; assert authoritative DB immutability.
3. **Dependencies:** All workstreams WS-1 through WS-11.
4. **Deliverables:** `INC3_SECURITY_TEST_REPORT.md`, `INC3_IMPLEMENTATION_LOG.md`, `INC3_CHANGED_FILE_REGISTER.md`, `INC3_GATE_ASSESSMENT.md`.
5. **Files Affected:** `tests/ai-guardian/*`, `docs/ai-guardian/telemetry-policy/*`.
6. **Security Requirements:** Negative tests outnumber positive; zero regressions; authoritative DB SHA-256 bit-level match.
7. **Database Impact:** None.
8. **API Impact:** None.
9. **Acceptance Criteria:** 100% test pass rate; path guard clean; gate assessment complete.
10. **Automated Tests:** Full AI Guardian and extension test suites.
11. **Exit Conditions:** Formal Gate 1B acceptance recommendation delivered.
12. **Rollback Strategy:** Revert working tree if validation fails.
