# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 3.1 CLAIMS VERIFICATION REGISTER
## Traceability, Code Verification, and Empirical Evidence Matrix

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (Section 1.1)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Authoring Timestamp:** `2026-11-20T05:30:00.000Z`
- **Independence Statement:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage; compensated by spec-first testing and code-level verification)

---

## 1. Claims Evaluation Rubric

- **CONFIRMED:** The claim is verified by direct static code inspection and empirical test execution.
- **REFUTED:** The claim is contradicted by the actual implementation or fails under empirical testing (recorded as a finding).
- **PARTIALLY_CONFIRMED:** The core mechanism exists but carries nuances, bounds, or documentation discrepancies not stated in the original report.
- **UNVERIFIABLE_HERE:** The claim pertains to external infrastructure, live cloud KMS, production store, or human executive sign-offs that cannot be produced in this local environment.

---

## 2. Comprehensive Claims Verification Table

| Claim ID | Source Document | Claim Statement | Code / Artifact Location | Verification Method | Result | Evidence ID |
|:---|:---|:---|:---|:---|:---|:---|
| **CLM-001** | `INC3_GATE_ASSESSMENT.md` | Authoritative database `data/skanda.sqlite` is never opened for writing, mutated or migrated. | `data/skanda.sqlite` | File SHA-256 and byte-size verification before and after test execution. | **CONFIRMED** | EVID-DB-HASH-01 |
| **CLM-002** | `INC3_SECURITY_TEST_REPORT.md` | Ingestion routes default to LOCKED behind `LIVE_TELEMETRY_INGESTION`. | `server/routes/telemetryRoutes.ts#L42` | Test asserting HTTP 423 `ActivationLockError` when locked. | **CONFIRMED** | EVID-LOCK-01 |
| **CLM-003** | `INC3_SECURITY_TEST_REPORT.md` | Policy distribution routes default to LOCKED behind `POLICY_DISTRIBUTION_AND_SYNC`. | `server/routes/policyRoutes.ts#L52` | Test asserting HTTP 423 `ActivationLockError` when locked. | **CONFIRMED** | EVID-LOCK-02 |
| **CLM-004** | `TELEMETRY_PRIVACY_MODEL.md` | Privacy guard unconditionally rejects Class A prompt text and raw content. | `server/services/aiGuardian/telemetry/privacyGuard.ts#L93` | Adversarial injection of `prompt_text`, `raw_text`, `payload`. | **CONFIRMED** | EVID-PRIV-01 |
| **CLM-005** | `TELEMETRY_PRIVACY_MODEL.md` | Destination domain must be bare FQDN; URLs with paths/queries are rejected. | `server/services/aiGuardian/telemetry/privacyGuard.ts#L143` | Injection of `https://chatgpt.com/c/123?q=secret` yields `PRIVACY_VIOLATION_CLASS_A`. | **CONFIRMED** | EVID-PRIV-02 |
| **CLM-006** | `TELEMETRY_DATA_MODEL.md` | Ingested telemetry events are stamped with `attestation_level = 'SOFTWARE_KEY'`. | `server/services/aiGuardian/telemetry/ingestionService.ts#L112` | Querying SQLite inserted row confirms `attestation_level == 'SOFTWARE_KEY'`. | **CONFIRMED** | EVID-ING-01 |
| **CLM-007** | `TELEMETRY_API_SPECIFICATION.md` | Idempotent replay of identical payload returns DUPLICATE without double-inserting. | `server/services/aiGuardian/telemetry/deduplicationService.ts#L54` | Submitting duplicate event returns `status = 'DUPLICATE'`. | **CONFIRMED** | EVID-DEDUP-01 |
| **CLM-008** | `TELEMETRY_API_SPECIFICATION.md` | Retransmission of `event_id` with differing payload returns REJECTED `IDEMPOTENCY_CONFLICT`. | `server/services/aiGuardian/telemetry/deduplicationService.ts#L58` | Submitting conflicting action returns `IDEMPOTENCY_CONFLICT`. | **CONFIRMED** | EVID-DEDUP-02 |
| **CLM-009** | `TELEMETRY_API_SPECIFICATION.md` | Batch envelope enforces 1 to 50 events and $\le 256$ KB payload size. | `server/middleware/telemetryValidationMiddleware.ts#L12` | Boundary tests: 0 events -> 400; 51 events -> 400; 300 KB -> 413. | **CONFIRMED** | EVID-ENV-01 |
| **CLM-010** | `POLICY_PACKAGE_SPECIFICATION.md` | Policy compiler produces byte-identical JSON and identical SHA-256 regardless of property order. | `server/services/aiGuardian/policy/compiler.ts#L54` | Compiling reversed rules/patterns yields byte-identical output. | **CONFIRMED** | EVID-COMP-01 |
| **CLM-011** | `POLICY_AUTHORING_AND_APPROVAL.md`| Policy draft author cannot self-approve draft (Segregation of Duties). | `server/services/aiGuardian/policy/policyService.ts#L125` | Self-approval attempt throws `HTTP 403 ERR_SOD_VIOLATION`. | **CONFIRMED** | EVID-SOD-01 |
| **CLM-012** | `POLICY_AUTHORING_AND_APPROVAL.md`| Approval binds cryptographic `approval_hash` to canonical payload. | `server/services/aiGuardian/policy/policyService.ts#L144` | Row in SQLite stores 64-char hex SHA-256 approval hash. | **CONFIRMED** | EVID-SOD-02 |
| **CLM-013** | `POLICY_PACKAGE_SPECIFICATION.md` | Policies are signed as RFC 7515 JWS ES256 Compact with IEEE P1363 raw signature (64 bytes). | `server/services/aiGuardian/policy/signingService.ts#L106` | Decoded signature segment has exactly 64 bytes length. | **CONFIRMED** | EVID-SIG-01 |
| **CLM-014** | `POLICY_PACKAGE_SPECIFICATION.md` | Tampering with signed payload or signature invalidates verification. | `server/services/aiGuardian/policy/signingService.ts#L157` | Flipping single bit in payload causes verification to fail. | **CONFIRMED** | EVID-SIG-02 |
| **CLM-015** | `POLICY_SIGNING_AND_KEY_ROTATION.md`| Trust manifest enforces monotonic epochs and rejects epoch downgrades. | `server/services/aiGuardian/policy/trustManifestService.ts#L38` | Publishing epoch $\le$ current max throws downgrade error. | **CONFIRMED** | EVID-MAN-01 |
| **CLM-016** | `POLICY_DISTRIBUTION_PROTOCOL.md`| Publishing new policy atomically supersedes active policy in single transaction. | `server/services/aiGuardian/policy/policyService.ts#L221` | In DB: old package -> SUPERSEDED, new package -> ACTIVE. | **CONFIRMED** | EVID-PUB-01 |
| **CLM-017** | `POLICY_DISTRIBUTION_PROTOCOL.md`| `GET /policy/current` supports conditional ETag and returns 304 Not Modified. | `server/routes/policyRoutes.ts#L104` | Request with matching `If-None-Match` returns HTTP 304. | **CONFIRMED** | EVID-DIST-01 |
| **CLM-018** | `EXTENSION_POLICY_LIFECYCLE.md` | Extension verifies JWS via native WebCrypto `crypto.subtle.verify`. | `extension/lib/policy/signatureVerifier.ts#L136` | Verified in browser environment and Node test runner. | **CONFIRMED** | EVID-EXT-01 |
| **CLM-019** | `EXTENSION_POLICY_LIFECYCLE.md` | Inbound policy with `sequence_number <= active` is rejected (anti-rollback). | `extension/lib/policy/signatureVerifier.ts#L173` | Sequence $\le$ active returns `ERR_SEQUENCE_ROLLBACK`. | **CONFIRMED** | EVID-EXT-02 |
| **CLM-020** | `EXTENSION_POLICY_LIFECYCLE.md` | Inbound policy for different tenant is rejected (`ERR_TENANT_MISMATCH`). | `extension/lib/policy/signatureVerifier.ts#L165` | Mismatched tenant returns `ERR_TENANT_MISMATCH`. | **CONFIRMED** | EVID-EXT-03 |
| **CLM-021** | `OFFLINE_ENFORCEMENT_MODEL.md` | Time integrity monitor detects local system clock rollback against monotonic counter. | `extension/lib/policy/lifecycle.ts#L36` | Rollback $> 5$ min triggers rollback detection alert. | **CONFIRMED** | EVID-TIME-01 |
| **CLM-022** | `OFFLINE_ENFORCEMENT_MODEL.md` | Embedded baseline policy is immutable and tamper-resistant fallback. | `extension/lib/policy/baselinePolicy.ts` | **PARTIALLY_CONFIRMED:** Immutable against network payloads; however, local root/admin with filesystem access could modify unpacked bundle files. (See Finding INC31-F-001). | EVID-BASE-01 |
| **CLM-023** | `OFFLINE_ENFORCEMENT_MODEL.md` | Outbox bounds queue to 1,000 events / 5 MB and evicts lowest priority first. | `extension/lib/telemetry/outbox.ts#L32` | Over-capacity enqueue evicts lowest priority item; drop counter increments. | **CONFIRMED** | EVID-OUT-01 |
| **CLM-024** | `INC3_GATE_ASSESSMENT.md` | Total automated tests passing: 94 tests (49 backend, 45 extension). | Test suites | Ran test runners; 49/49 backend, 45/45 extension pass. | **CONFIRMED** | EVID-TEST-01 |
| **CLM-025** | `INC3_GATE_ASSESSMENT.md` | Extension bundle size: 50.03 KB uncompressed. | `.output/chrome-mv3` | WXT build output verified: 50.03 KB total size. | **CONFIRMED** | EVID-BUILD-01 |
| **CLM-026** | `POLICY_SIGNING_AND_KEY_ROTATION.md`| Production signing keys are locked and isolated in cloud KMS. | KeyProvider / KMS | **UNVERIFIABLE_HERE:** Cloud KMS / HSM integration is a production staging prerequisite. Local mock/memory providers used for integration testing. | EVID-PROD-KMS-01 |
