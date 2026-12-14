# SKANDA AI GUARDIAN — AIG-DLP-1.1 Execution Plan
# Independent Security Verification, Remediation Closure & Gate 1 Acceptance Recommendation

| Metadata Field | Value |
|---|---|
| Program | SKANDA Enterprise AI Guardian (v2) |
| Phase | `[AIG-DLP-1.1]` Independent Security Verification & Remediation Closure |
| Directive ID | `SKANDA-AIG-DLP-1.1-VERIFY-001` |
| Parent Directive | `SKANDA-AIG-FINAL-001` |
| Governing Document | `docs/ai-guardian/AIG_GUARDIAN_MASTER_EXECUTION_DIRECTIVE.md` |
| Branch | `ai-guardian/gate-3b` |
| Change Authorization | `BRANCH-ONLY` (Working tree only; zero commits / push without explicit authorization) |
| Independence Level | **SAME_SESSION_AGENT** (Adversarial re-verification by implementer's lineage; subject to compensating controls: specification-first test design, mutation verification, and original register tracking) |
| Date | 2026-11-19 |
| Status | **AUTHORITATIVE EXECUTION PLAN & VERIFICATION SPECIFICATION** |

---

## 0. Operating Rules & Independence Statement

### 0.1 Independence Statement
In accordance with Directive Section 0.2:
* **Independence Level:** `SAME_SESSION_AGENT`. This verification is performed by the same agent lineage that executed AIG-DLP-1.
* **Bias Reduction & Compensating Controls:** Because self-review bias cannot be eliminated through nomenclature alone, strict compensating controls govern this phase:
  1. **Specification-First Testing:** `AIG_DLP_1_1_VERIFICATION_SPEC.md` is authored and cryptographically hashed before reviewing existing AIG-DLP-1 tests.
  2. **Mutation Verification:** Every security control must fail when deliberately disabled in a disposable copy outside the repository.
  3. **Register-First Reconciliation:** All evaluations track back to the original `AIG_DLP_0_1B_FINDINGS_REGISTER.csv`, discarding AIG-DLP-1 report claims where discrepancies exist.
* **Certification Boundary:** This session cannot and does not issue "Gate 1 Certification". It delivers an evidenced **Gate 1 Acceptance Recommendation**. Formal acceptance is an exclusive human prerogative.

### 0.2 Database Integrity & Preservation Snapshot
* **Preflight Database Baseline:** `data/skanda.sqlite` file size `5,566,464 bytes`, SHA-256 `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`. Zero writes, zero DDL, zero modifications permitted.
* **Preservation Snapshot:** Created outside the repository at `<appDataDir>/brain/<conversation-id>/scratch/preservation_snapshot_aig_dlp_1/` containing full git diff patch (630,038 bytes), git status porcelain, and SHA-256 manifest of 682 modified and untracked files.

---

## 1. Twelve-Field Execution Plan Across Workstreams

```
+---------------------------------------------------------------------------------------------------+
| AIG-DLP-1.1 WORKSTREAM ROADMAP                                                                    |
+-------+---------------------------------------+-----------+---------------------------------------+
| WS #  | Workstream Title                      | Mode      | Primary Focus                         |
+-------+---------------------------------------+-----------+---------------------------------------+
| WS-1  | Findings Reconciliation & FIND-006    | Phase A/B | ZTNA Webhook HMAC & Tenant Binding    |
| WS-2  | Cryptographic Exposure Assessment     | Phase A   | Static Key History & KeyProvider      |
| WS-3  | Activation Lock Verification          | Phase A   | Principal-Based SoD & Revocation      |
| WS-4  | Tenant Isolation Verification         | Phase A   | Runtime TenantScope & Query Predicates|
| WS-5  | Payload Privacy & Data Sinks          | Phase A   | Zero Raw Payload & Canary Byte Scans  |
| WS-6  | Persistence & Cache Isolation         | Phase A   | Key Length-Prefixing & Tenant Quotas  |
| WS-7  | Database Migration Verification       | Phase A   | Rehearsal 018 & Multi-Level Taxonomy  |
| WS-8  | Regression, Types & Reproducibility   | Phase A/B | Suite Baseline, TypeScript & Scripts  |
| WS-9  | Final Findings Reconciliation         | Phase A/B | Formal Status Mapping (6 States)      |
+-------+---------------------------------------+-----------+---------------------------------------+
```

---

### WS-1: Findings Reconciliation and FIND-006 (ZTNA Webhook Security)
1. **Scope:** Forensic audit of all 15 original findings against `AIG_DLP_0_1B_FINDINGS_REGISTER.csv`. Deep-dive investigation and complete remediation of `FIND-006` (`server/services/ztna/ZtnaSecurityEventPipeline.ts` shared global secret).
2. **Objectives:**
   - Restore true finding descriptions; uncouple FIND-006 from database rehearsal.
   - Investigate ZTNA webhook signature schemes, raw request byte capture, timestamp tolerance, replay guards, credential rotation, and tenant binding.
   - Remediate FIND-006 in code with per-tenant KMS-wrapped signing secrets, replay cache, constant-time verification, and proposed additive migration.
   - Wire webhook endpoint to `ActivationLockGuard` (`EXTERNAL_INTEGRATIONS` capability) and `SchemaPresenceGuard` (fail closed when tables absent).
3. **Dependencies:** `KeyProvider` (WS-2), `ActivationLockGuard` (WS-3), `SchemaPresenceGuard` (WS-7).
4. **Deliverables:** `docs/ai-guardian/aig-dlp-1.1/AIG_DLP_1_1_WEBHOOK_SECURITY_VERIFICATION.md`, `server/services/ztna/ZtnaWebhookVerificationService.ts`, proposed migration `019_ztna_webhook_credentials.sql`, and `tests/ai-guardian/ws1-webhook-security.test.ts`.
5. **Files Affected:** `server/services/ztna/ZtnaSecurityEventPipeline.ts`, `server/routes/ztnaRoutes.ts` (or relevant webhook route), `server.ts`.
6. **Security Requirements:** Credential-derived tenant identity; constant-time comparison (`crypto.timingSafeEqual`); raw body hashing (never re-serialized JSON); 300s timestamp tolerance; replay cache with atomic deduplication; fail-closed generic errors (401 Unauthorized for all failures); zero secret or raw payload in logs.
7. **Database Impact:** Additive proposed migration outside runner path for per-tenant encrypted credentials and nonces. Zero modifications to `data/skanda.sqlite`.
8. **API Impact:** Webhook endpoints enforce signature headers (`X-ZTNA-Signature`, `X-ZTNA-Timestamp`, `X-ZTNA-Key-Id`).
9. **Acceptance Criteria:** All 18 valid/invalid test conditions pass; mutation check fails when signature check or replay check is removed.
10. **Automated Tests:** `tests/ai-guardian/ws1-webhook-security.test.ts` (18+ tests covering valid, invalid, replay, rotation, timing, lock refusal, schema-absent fail-closed).
11. **Exit Conditions:** FIND-006 fully verified remediated at code and test level; regression suites passing.
12. **Rollback Strategy:** Revert webhook service code; delete proposed migration 019 file.

---

### WS-2: Cryptographic Exposure Investigation
1. **Scope:** Forensic analysis of the historical static KMS master key literal (`skanda-hsm-master-kms-cmk-2026`) across git history, commit objects, branches, and codebases. Independent verification of `KeyProvider` AES-256-GCM envelope encryption.
2. **Objectives:**
   - Execute out-of-repo history probe without logging or printing literal value.
   - Categorize exposure questions into determinable vs owner-action-required.
   - Independently verify `KeyProvider` envelope encryption, 96-bit CSPRNG IV, 128-bit GCM tag verification, canonical AAD binding `(formatVersion, keyVersion, tenantId, purpose)`.
   - Verify dual-read legacy decryption (`SKANDA_LEGACY_KMS_KEY`) and fail-closed behavior when key missing.
   - Author formal `AIG_DLP_1_1_OWNER_ACTION_REGISTER.md` with timing classes.
3. **Dependencies:** `crypto` module, environment configuration.
4. **Deliverables:** `AIG_DLP_1_1_CRYPTOGRAPHIC_EXPOSURE_ASSESSMENT.md`, `AIG_DLP_1_1_OWNER_ACTION_REGISTER.md`, `tests/ai-guardian/ws2-crypto-verification.test.ts`.
5. **Files Affected:** `server/services/aiGuardian/crypto/KeyProvider.ts`, `server/services/EnterpriseSecretsManager.ts`.
6. **Security Requirements:** Zero key literals in code or logs; AAD context tampering detection; CSPRNG nonce uniqueness; key version rotation support; fail closed in production without unhandled crashes.
7. **Database Impact:** None. Read-only verification.
8. **API Impact:** None.
9. **Acceptance Criteria:** Zero active encryption paths use compromised key; AAD bit-flip and tenant swap tests throw; legacy decryption audits without printing plaintext; mutation check fails when AAD or tag verification is removed.
10. **Automated Tests:** `tests/ai-guardian/ws2-crypto-verification.test.ts` (AAD binding, tag verification, IV uniqueness, legacy decrypt fail-closed).
11. **Exit Conditions:** All determinable questions answered; owner actions cataloged with timing classes; KeyProvider verified.
12. **Rollback Strategy:** Code changes in working tree only; restore from preservation patch if required.

---

### WS-3: Activation Lock Verification
1. **Scope:** Independent verification of `server/services/aiGuardian/activationLock.ts` governing the 7 capabilities across all tenants.
2. **Objectives:**
   - Verify capability independence, per-tenant scoping, and default `LOCKED` status.
   - Verify Segregation of Duties (SoD) based on authenticated principal identifiers (`req.tenantContext.userId`), not display names or emails.
   - Verify multi-process state consistency and measured revocation propagation delay using multiple OS processes sharing a disposable SQLite database.
   - Verify emergency global kill switch and tamper-evident audit ledger recording.
3. **Dependencies:** `EnterpriseAuditService`, disposable SQLite database.
4. **Deliverables:** `AIG_DLP_1_1_ACTIVATION_LOCK_VERIFICATION.md`, `tests/ai-guardian/ws3-activation-lock-multiprocess.test.ts`.
5. **Files Affected:** `server/services/aiGuardian/activationLock.ts`.
6. **Security Requirements:** Principal-based SoD (`requesterId !== approverId`); single-use approval tokens; multi-process revocation propagation $\le 1000\text{ ms}$; fail-closed on table unavailability or database error.
7. **Database Impact:** Rehearsed on disposable SQLite copy with migration 018 tables. Authoritative DB untouched.
8. **API Impact:** Activation routes `/api/aig/activation/*` enforce RBAC and SoD.
9. **Acceptance Criteria:** Multi-process test verifies revocation propagation across separate OS processes; self-approval rejected; kill-switch revokes all active capabilities in $< 5\text{ ms}$; mutation check fails when SoD check is removed.
10. **Automated Tests:** `tests/ai-guardian/ws3-activation-lock-multiprocess.test.ts` (multi-process propagation, race conditions, kill-switch, negative permissions).
11. **Exit Conditions:** Multi-process verification complete with measured latencies and distribution metrics.
12. **Rollback Strategy:** Restore working tree from snapshot.

---

### WS-4: Tenant Isolation Verification
1. **Scope:** Complete route and service layer tenant isolation verification across all AI Guardian endpoints and shared utilities.
2. **Objectives:**
   - Generate exhaustive Route Coverage Matrix (auth, tenant context derivation, object-level checks, rate limiting, audit).
   - Verify `TenantScope` runtime enforcement at service and repository boundaries (preventing compile-time bypass).
   - Execute cross-tenant attacks across JWT claims, query parameters, body payloads, headers, cache keys, and persistence lookups.
   - Confirm not-found semantics (indistinguishable HTTP 404/403) with zero tenant existence side channels.
3. **Dependencies:** `tenantScope.ts`, `telemetryMonitoringRoutes.ts`, `AiGuardianPersistenceService.ts`.
4. **Deliverables:** `AIG_DLP_1_1_TENANT_ISOLATION_VERIFICATION.md`, `tests/ai-guardian/ws4-tenant-isolation-adversarial.test.ts`.
5. **Files Affected:** `server/lib/tenantScope.ts`, `server/telemetryMonitoringRoutes.ts`.
6. **Security Requirements:** Server-side derivation of tenant identity; rejection of mismatched client query/body parameters; SQL queries enforce `tenant_id = ?` parameterization.
7. **Database Impact:** None.
8. **API Impact:** All routes enforce authenticated tenant scope.
9. **Acceptance Criteria:** Zero cross-tenant data leakage across all test channels; static AST query check confirms 100% tenant table queries contain tenant predicate; mutation check fails when tenant predicate is removed.
10. **Automated Tests:** `tests/ai-guardian/ws4-tenant-isolation-adversarial.test.ts` (token manipulation, IDOR probes, cross-tenant cache/persistence, static SQL audit).
11. **Exit Conditions:** Full route matrix documented; all adversarial tests pass.
12. **Rollback Strategy:** Restore working tree from snapshot.

---

### WS-5: Payload Privacy and Data Sink Verification
1. **Scope:** Verification of raw prompt payload non-retention and allowlist instrumentation sanitization across all data sinks.
2. **Objectives:**
   - Construct Data-Flow & Data-Sink Coverage Matrix (ingestion, errors, traces, logs, metrics, dead-letter, database).
   - Verify allowlist sanitizer (`payloadPrivacy.ts`) denies by default, strips unknown fields, and handles circular/nested structures.
   - Execute runtime synthetic canary injection (emails, credit cards, SSNs, API keys, passwords) across all input and error paths.
   - Perform raw binary disk scan of file-backed database and WAL to prove zero canary leakage.
3. **Dependencies:** `payloadPrivacy.ts`, `LiveMonitoringPipeline.ts`.
4. **Deliverables:** `AIG_DLP_1_1_PAYLOAD_PRIVACY_VERIFICATION.md`, `tests/ai-guardian/ws5-payload-privacy-canary.test.ts`.
5. **Files Affected:** `server/services/aiGuardian/payloadPrivacy.ts`, `server/services/liveMonitoring/LiveMonitoringPipeline.ts`.
6. **Security Requirements:** Deny-by-default allowlist; zero raw prompt storage in database or logs; SHA-256 metadata-only retention; no reversible low-entropy hashes.
7. **Database Impact:** Disposable file-backed database scanned at raw byte level.
8. **API Impact:** None.
9. **Acceptance Criteria:** Zero canary strings found in logs, error traces, or raw database file bytes; mutation check fails when allowlist filter is disabled.
10. **Automated Tests:** `tests/ai-guardian/ws5-payload-privacy-canary.test.ts` (synthetic canaries, error reflection, byte scan of SQLite and WAL files).
11. **Exit Conditions:** Sink matrix completed; canary tests pass with zero bytes detected.
12. **Rollback Strategy:** Restore working tree from snapshot.

---

### WS-6: Persistence and Cache Isolation Verification
1. **Scope:** Verification of `AiGuardianPersistenceService` and `aiResponseCache.ts`.
2. **Objectives:**
   - Validate namespace and key regex allowlists, payload size bounds (64KB), optimistic locking (`rowVersion`), and in-transaction audit logs.
   - Validate cache key length-prefixed encoding `L(t):t|L(p):p|...` against delimiter collision attacks (`a` + `b:c` vs `a:b` + `c`).
   - Validate per-tenant cache quotas (max 50 entries) and noisy-neighbor eviction containment.
3. **Dependencies:** `AiGuardianPersistenceService.ts`, `aiResponseCache.ts`.
4. **Deliverables:** `AIG_DLP_1_1_PERSISTENCE_CACHE_VERIFICATION.md`, `tests/ai-guardian/ws6-persistence-cache-adversarial.test.ts`.
5. **Files Affected:** `server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts`, `server/lib/aiResponseCache.ts`.
6. **Security Requirements:** Delimiter collision resistance; tenant quota enforcement; no cross-tenant eviction or state bleed; atomic concurrency controls.
7. **Database Impact:** Disposable SQLite tables.
8. **API Impact:** None.
9. **Acceptance Criteria:** Collision tests fail to cross-leak cache entries; quota flooding by Tenant A does not evict Tenant B entries; mutation check fails when length prefixing is removed.
10. **Automated Tests:** `tests/ai-guardian/ws6-persistence-cache-adversarial.test.ts` (delimiter injection, quota flooding, optimistic lock conflicts).
11. **Exit Conditions:** Persistence and cache isolation verified under adversarial load.
12. **Rollback Strategy:** Restore working tree from snapshot.

---

### WS-7: Database Migration Verification
1. **Scope:** Verification of proposed migration `018_ai_guardian_security_foundation.sql`, rollback script, and runner discovery isolation.
2. **Objectives:**
   - Prove migration runner cannot discover or apply migration 018 from `docs/ai-guardian/proposed-migrations/`.
   - Check migration numbering across repository (016, 017, 018 proposals) for sequence collisions.
   - Rehearse 6-step lifecycle on fresh disposable database outside repo with `PRAGMA foreign_keys=ON`: create, apply, inspect constraints, rollback, reapply, teardown.
   - Explicitly document three verification levels: SQLite rehearsal (verified here), PostgreSQL integration (NOT_VERIFIED), production database (not performed).
3. **Dependencies:** SQLite3 engine, proposed SQL files.
4. **Deliverables:** `AIG_DLP_1_1_DATABASE_VERIFICATION.md`, `tests/ai-guardian/ws7-database-rehearsal-adversarial.test.ts`.
5. **Files Affected:** `docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql`, `server/services/aiGuardian/SchemaPresenceGuard.ts`.
6. **Security Requirements:** Discovery path isolation; additive DDL only; composite primary keys; CHECK and FOREIGN KEY constraints; immutability triggers on ledger tables.
7. **Database Impact:** Zero impact on `data/skanda.sqlite`. 100% executed on disposable copies in scratch directory.
8. **API Impact:** None.
9. **Acceptance Criteria:** Full 6-step rehearsal succeeds with foreign keys enabled; authoritative DB remains bit-for-bit unchanged; runner discovery isolation confirmed.
10. **Automated Tests:** `tests/ai-guardian/ws7-database-rehearsal-adversarial.test.ts` (rehearsal, constraint validation, trigger enforcement, runner isolation).
11. **Exit Conditions:** Migration verification report complete across all three verification tiers.
12. **Rollback Strategy:** Proposed migration stays outside runner path.

---

### WS-8: Regression, Type Safety and Reproducibility
1. **Scope:** Independent discovery of test files, comprehensive regression execution, per-file TypeScript analysis, and reproducibility verification.
2. **Objectives:**
   - Discover all test suites independently without relying on AIG-DLP-1 inventory.
   - Execute baseline suites against unmodified AIG-DLP-1 state; record exact commands, timestamps, exit codes, and counts.
   - Execute final suites after any Phase B remediations; reconcile suite counts and individual test assertions.
   - Perform dual-measurement TypeScript type checks (AI Guardian subsystem vs full repository) with counting units stated.
   - Verify evidence reproducibility from a clean export.
3. **Dependencies:** Node 22 native test runner, TSX, TypeScript compiler.
4. **Deliverables:** `AIG_DLP_1_1_TEST_AND_EVIDENCE_REGISTER.md`, `tests/ai-guardian/aig-dlp-1-1-all.ts`.
5. **Files Affected:** Test scripts.
6. **Security Requirements:** Zero swallowed exceptions, zero vacuous tests (`assert(true)`), harness database guard active aborting if authoritative DB accessed.
7. **Database Impact:** None.
8. **API Impact:** None.
9. **Acceptance Criteria:** 100% test pass rate across all discovered AI Guardian suites; 0 TypeScript errors in AI Guardian files; reproducible from clean export.
10. **Automated Tests:** Master runner executing all regression and verification suites.
11. **Exit Conditions:** Test register reconciled; TypeScript diagnostics documented per file.
12. **Rollback Strategy:** Restore working tree from snapshot.

---

### WS-9: Final Findings Reconciliation & Gate Handoff
1. **Scope:** Comprehensive reconciliation of all 15 findings against `AIG_DLP_0_1B_FINDINGS_REGISTER.csv`.
2. **Objectives:**
   - Map each finding to one of six authoritative states: `VERIFIED_REMEDIATED`, `PARTIALLY_REMEDIATED`, `OPEN`, `NOT_VERIFIED`, `OWNER_ACTION_REQUIRED`, `ACCEPTED_RISK`.
   - Ensure findings with open owner actions (e.g. FIND-004) are classified as `OWNER_ACTION_REQUIRED` and never `VERIFIED_REMEDIATED`.
   - Author `AIG_DLP_1_1_COMPLETION_REPORT.md` and update governance registers.
   - Formulate explicit Gate 1 Acceptance Recommendation with clear pre-AIG-DLP-2 conditions.
   - **HALT AT GATE 1 BOUNDARY.**
3. **Dependencies:** All workstream deliverables (WS-1 through WS-8).
4. **Deliverables:** `AIG_DLP_1_1_FINDINGS_RECONCILIATION.md`, `AIG_DLP_1_1_COMPLETION_REPORT.md`, updated `PHASE_STATUS.md`, `IMPLEMENTATION_LOG.md`, `DECISIONS.md`, and `EXECUTION_EVIDENCE_INDEX.md`.
5. **Files Affected:** Governance registers in `docs/ai-guardian/`.
6. **Security Requirements:** Zero unsubstantiated closure claims; truthful reporting of gaps and owner prerequisites.
7. **Database Impact:** Zero. Postflight hash verified.
8. **API Impact:** None.
9. **Acceptance Criteria:** Reconciled findings table complete; Gate 1 recommendation delivered; execution halted before AIG-DLP-2.
10. **Automated Tests:** Master regression suite clean run.
11. **Exit Conditions:** All 12 phase deliverables completed; stop condition enforced.
12. **Rollback Strategy:** Preservation snapshot preserved in scratch directory.
