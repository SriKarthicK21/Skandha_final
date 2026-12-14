# SKANDA AI GUARDIAN — AIG-DLP-1.1 Verification Specification (Specification-First)
# Property Catalog, Attack Vectors, Expected Results & Pass Criteria

| Metadata Field | Value |
|---|---|
| Program | SKANDA Enterprise AI Guardian (v2) |
| Phase | `[AIG-DLP-1.1]` Independent Security Verification & Remediation Closure |
| Directive ID | `SKANDA-AIG-DLP-1.1-VERIFY-001` (Section 1.3) |
| Document ID | `SKD-AIG-1.1-SPEC-001` |
| Author | Principal Security Verification Engineer (Lineage: SAME_SESSION_AGENT) |
| Method | **Specification-First Design** (Authored & Hashed Prior to Reading AIG-DLP-1 Test Implementations) |
| Date | 2026-11-19 |
| Status | **AUTHORITATIVE VERIFICATION SPECIFICATION & ADVERSARIAL BENCHMARK** |

---

## 1. Specification-First Architecture & Methodology

In strict compliance with Directive Section 1.3, this specification establishes the adversarial verification benchmark derived solely from:
1. The original findings in `AIG_DLP_0_1B_FINDINGS_REGISTER.csv` (`FIND-001` through `FIND-015`),
2. The platform prerequisites in `AIG_DLP_0_1C_PREREQUISITES_REGISTER.csv` (`PRQ-01` through `PRQ-18`), and
3. The explicit requirements of Directive `SKANDA-AIG-DLP-1.1-VERIFY-001`.

This document is frozen and hashed before examining existing test implementations, guaranteeing an unbiased adversarial standard.

---

## 2. Adversarial Property Catalog Across Workstreams

```
+----------------------------------------------------------------------------------------------------+
| AIG-DLP-1.1 ADVERSARIAL VERIFICATION PROPERTY MATRIX                                              |
+---------+--------------------+---------------------------------------+-----------------------------+
| Prop ID | Domain / Area      | Target Vulnerability / Invariant      | Primary Attack / Condition  |
+---------+--------------------+---------------------------------------+-----------------------------+
| VSPEC-01| Telemetry Boot     | FIND-001 / PRQ-01 Unconditioned Timer | Boot invocation in prod env |
| VSPEC-02| Telemetry Proven.  | PRQ-05 / PRQ-06 Synthetic vs Genuine  | Ingestion without provenance|
| VSPEC-03| Webhook Identity   | FIND-006 / PRQ-11 Shared Secret       | Event forging via global key|
| VSPEC-04| Webhook Signature  | FIND-006 HMAC Constant-Time Check     | Bit-flip & timing side-chan.|
| VSPEC-05| Webhook Timestamp  | FIND-006 Timestamp Skew Tolerance     | Expired & future timestamps |
| VSPEC-06| Webhook Replay     | FIND-006 Nonce Atomic Deduplication   | Replay & concurrent requests|
| VSPEC-07| Webhook Fail-Close | FIND-006 Missing Table & Locked State | Request while schema absent |
| VSPEC-08| Crypto Compromise  | FIND-004 / PRQ-16 Static KMS Literal  | Active encryption with key  |
| VSPEC-09| Crypto Envelope    | FIND-004 / PRQ-18 AES-256-GCM Envelope| AAD tampering & bit-flips   |
| VSPEC-10| Crypto Legacy Read | FIND-004 Legacy Decrypt Dual-Read     | Decrypt without legacy env  |
| VSPEC-11| Lock Capability    | WS-3 Capability Independence (7 Caps) | Independent state toggling  |
| VSPEC-12| Lock SoD           | DEC-14 Principal-Based SoD            | Self-approval via token     |
| VSPEC-13| Lock Multi-Process | WS-3 Multi-Process Revocation Delay   | Concurrent cross-process rev|
| VSPEC-14| Lock Kill-Switch   | WS-3 Emergency Global Revocation      | Instantaneous global lock   |
| VSPEC-15| Tenant Route Auth  | FIND-002 / PRQ-12 Public Endpoint Leak| Unauthenticated GET/POST    |
| VSPEC-16| Tenant Context     | FIND-002 / PRQ-03 Client Spoofing     | Query/body tenant override  |
| VSPEC-17| Tenant Query Scope | PRQ-04 / PRQ-15 SQL Query Predicate   | Query lacking tenant_id     |
| VSPEC-18| Payload Allowlist  | FIND-005 / DEC-04 Sanitizer Allowlist | Unknown fields in payload   |
| VSPEC-19| Payload Canary     | FIND-005 Raw Prompt Exfiltration      | High-entropy canary exfiltr.|
| VSPEC-20| Cache Delimiter    | FIND-008 Delimiter Collision Attack   | Tenant & purpose collision  |
| VSPEC-21| Cache Quota Bound  | FIND-008 Noisy Neighbor DoS           | Single-tenant cache flooding|
| VSPEC-22| DB Isolation       | PRQ-13 Runner Discovery Isolation     | Runner discovering prop DDL |
| VSPEC-23| DB 6-Step Rehearse | WS-7 Migration Integrity & FK Enforcement| Replay on disposable SQLite |
| VSPEC-24| DB Authoritative   | §0.3 Strict Database Protection       | Mutation of skanda.sqlite   |
+---------+--------------------+---------------------------------------+-----------------------------+
```

---

## 3. Detailed Property Specifications

### 3.1 Telemetry Containment & Provenance (VSPEC-01, VSPEC-02)

#### Property `VSPEC-01`: Unconditioned Startup Boot Timer Decommissioning
* **Target Finding:** `FIND-001` (P0) / `PRQ-01`.
* **Condition / Attack Vector:** Initialise the application service layer in a simulated production environment (`NODE_ENV=production`) without explicit development flags.
* **Expected Result:** Zero automated background timers, zero synthetic Microsoft telemetry generation, and zero background worker loops spawned. Function `shouldStartSyntheticTelemetry()` strictly returns `false`.
* **Pass Criterion:** Process event loop contains zero unref'd or active timers originating from telemetry ingestion, and no synthetic records appear in memory stores.

#### Property `VSPEC-02`: Telemetry Provenance Immutability & Quarantine
* **Target Finding:** `PRQ-05`, `PRQ-06`.
* **Condition / Attack Vector:** Attempt to ingest or update a synthetic telemetry record with altered provenance (e.g. attempting to mark `isSynthetic: false` or strip `sourceEventReference`).
* **Expected Result:** Function `assertProvenanceImmutable()` throws a descriptive runtime error. Synthetic records are quarantined and excluded from default reporting queries.
* **Pass Criterion:** Mutation is rejected; immutable provenance contract is preserved.

---

### 3.2 ZTNA Webhook Security & Tenant Binding (VSPEC-03 to VSPEC-07)

#### Property `VSPEC-03`: Webhook Tenant Derivation from Verified Credentials
* **Target Finding:** `FIND-006` (P1) / `PRQ-11` / `DEC-05`.
* **Condition / Attack Vector:** Send an inbound ZTNA webhook event with a client-supplied `tenant_id` or `tenantId` in the body/query that does not match the tenant bound to the signing credential.
* **Expected Result:** The endpoint ignores or rejects the body tenant field and establishes tenant identity **exclusively** from the authenticated credential (`Key-Id`). If an explicit mismatch exists, the request is rejected with HTTP 401/403.
* **Pass Criterion:** Zero cross-tenant event attribution via forged body payloads.

#### Property `VSPEC-04`: Constant-Time HMAC-SHA256 Signature Verification on Raw Bytes
* **Target Finding:** `FIND-006` / `DEC-05`.
* **Condition / Attack Vector:** 
  1. Submit a valid webhook payload, then flip 1 bit in the raw payload bytes without changing JSON semantics (e.g. adding a trailing space).
  2. Alter 1 character in the signature header.
* **Expected Result:** Signature verification evaluates the exact raw request buffer. Any payload modification causes signature failure. Signature comparison executes using constant-time comparison (`crypto.timingSafeEqual`).
* **Pass Criterion:** Re-serialized payloads fail verification; invalid signatures return generic 401 Unauthorized without leaking key or algorithm details.

#### Property `VSPEC-05`: Timestamp Validation and Clock Skew Tolerance
* **Target Finding:** `FIND-006`.
* **Condition / Attack Vector:**
  1. Submit request with timestamp older than 300 seconds ($T - 301\text{s}$).
  2. Submit request with timestamp in the future beyond tolerance ($T + 301\text{s}$).
  3. Submit request at boundary ($T - 300\text{s}$ and $T + 300\text{s}$).
* **Expected Result:** Requests outside the 300-second tolerance window are rejected with generic 401 Unauthorized. Boundary requests are evaluated accurately.
* **Pass Criterion:** Stale and future requests rejected; time-window bounds verified.

#### Property `VSPEC-06`: Atomic Nonce Deduplication & Concurrent Replay Defense
* **Target Finding:** `FIND-006` / `PRQ-11`.
* **Condition / Attack Vector:**
  1. Submit an identical signed event twice within the timestamp tolerance window.
  2. Concurrently dispatch 50 identical signed requests across multiple asynchronous workers.
* **Expected Result:** The first request succeeds (HTTP 200/202). Exactly 1 request is accepted. All other 49 concurrent requests are rejected as duplicate replays via an atomic unique constraint insert (`UNIQUE(tenant_id, nonce)`).
* **Pass Criterion:** Exactly 1 winner; zero duplicate processing under concurrent load.

#### Property `VSPEC-07`: Schema-Presence Guard & Activation Lock Integration
* **Target Finding:** `FIND-006` / `WS-1`.
* **Condition / Attack Vector:**
  1. Send webhook request when webhook credential tables are missing from the database.
  2. Send webhook request while `EXTERNAL_INTEGRATIONS` capability is `LOCKED`.
* **Expected Result:** 
  1. When tables are absent, endpoint fails closed (returns generic 401/503 and emits audited unavailable event; never falls back to shared secret).
  2. When capability is `LOCKED`, endpoint returns HTTP 403 `CAPABILITY_LOCKED` prior to any payload persistence.
* **Pass Criterion:** Zero fallback to shared global secrets; lock and schema presence checked pre-persistence.

---

### 3.3 Cryptographic Key Management & Exposure (VSPEC-08 to VSPEC-10)

#### Property `VSPEC-08`: Eradication of Compromised Master Key Literal
* **Target Finding:** `FIND-004` (P0) / `PRQ-16`.
* **Condition / Attack Vector:** Inspect active codebase and runtime call trees for occurrences of the historical KMS master literal (`skanda-hsm-master-kms-cmk-2026`). Attempt to encrypt data without providing an external KMS key or environment configuration.
* **Expected Result:** The literal is absent from active source code. Encrypt entry points refuse to use any unconfigured fallback and fail closed with a clear configuration error.
* **Pass Criterion:** Static symbol check clean; encrypt operations throw `MissingKeyConfigurationError` if environment keys are missing.

#### Property `VSPEC-09`: AES-256-GCM Envelope Encryption with Canonical AAD Binding
* **Target Finding:** `FIND-004` / `PRQ-18` / `DEC-15`.
* **Condition / Attack Vector:**
  1. Encrypt plaintext under Tenant A, Purpose `DEK_WRAP`. Attempt to decrypt under Tenant B with identical ciphertext.
  2. Attempt to decrypt with Purpose `LOG_ENCRYPT`.
  3. Flip 1 bit in the ciphertext, 1 bit in the authentication tag, or 1 bit in the IV.
* **Expected Result:** Decryption throws `AuthenticationTagVerificationError` or `AadMismatchError`. Plaintext is never released when tag verification fails. Nonce is strictly 96-bit CSPRNG.
* **Pass Criterion:** Cross-tenant ciphertext swap fails; tampered ciphertext/tag/AAD fails with zero plaintext leakage.

#### Property `VSPEC-10`: Dual-Read Legacy Decryption & Fail-Closed Compatibility
* **Target Finding:** `FIND-004` / `WS-2`.
* **Condition / Attack Vector:**
  1. Attempt to decrypt legacy ciphertext when `SKANDA_LEGACY_KMS_KEY` is unset.
  2. Attempt to invoke an encryption function passing the legacy key.
* **Expected Result:**
  1. Decryption fails closed with explicit error `LEGACY_KEY_NOT_CONFIGURED`.
  2. Encryption functions reject the legacy key (`LEGACY_ENCRYPTION_PROHIBITED`).
  3. Every successful legacy decryption emits an audit record without logging plaintext.
* **Pass Criterion:** Legacy path is strictly read-only; audits emitted; missing config fails closed.

---

### 3.4 Activation Lock Governance & Revocation (VSPEC-11 to VSPEC-14)

#### Property `VSPEC-11`: Capability Independence & Default Locked Posture
* **Target Finding:** `WS-3` / `DEC-14`.
* **Condition / Attack Vector:** Inspect all 7 capabilities (`LIVE_TELEMETRY_INGESTION`, `EMPLOYEE_MONITORING`, `EXTERNAL_INTEGRATIONS`, `LIVE_DETECTION_ON_CUSTOMER_DATA`, `ENFORCEMENT_AND_BLOCKING`, `ENDPOINT_QUARANTINE`, `PRODUCTION_KEY_PROVISIONING`) for a newly initialized tenant. Unlock Capability 1.
* **Expected Result:** All 7 capabilities default to `LOCKED`. Unlocking Capability 1 leaves Capabilities 2 through 7 strictly `LOCKED`.
* **Pass Criterion:** Zero cross-capability state bleed; default is strictly `LOCKED`.

#### Property `VSPEC-12`: Principal-Based Segregation of Duties (SoD)
* **Target Finding:** `DEC-14` / `WS-3`.
* **Condition / Attack Vector:**
  1. Request an unlock as User A (`userId: 'usr_001'`). Attempt to approve the request as User A with matching or altered display name / email.
  2. Request an unlock as User A and approve as User B (`userId: 'usr_002'`) within same tenant scope.
* **Expected Result:**
  1. Self-approval is rejected with HTTP 403 `SELF_APPROVAL_PROHIBITED`.
  2. Approval by User B succeeds and transitions state from `APPROVAL_PENDING` to `ACTIVE`.
* **Pass Criterion:** SoD evaluates immutable subject ID (`userId`), not display names or emails.

#### Property `VSPEC-13`: Multi-Process Revocation Propagation
* **Target Finding:** `WS-3`.
* **Condition / Attack Vector:** Spawn two separate Node.js OS processes (Process 1 and Process 2) sharing a disposable SQLite database. Activate a capability. In Process 1, execute an emergency revocation. Simultaneously query capability status in Process 2.
* **Expected Result:** Process 2 detects the revocation within $\le 1000\text{ ms}$ (target: $< 200\text{ ms}$). In-memory caches are invalidated immediately on store update.
* **Pass Criterion:** Multi-process state consistency verified; measured propagation delay reported.

#### Property `VSPEC-14`: Emergency Global Kill Switch
* **Target Finding:** `WS-3`.
* **Condition / Attack Vector:** Activate capabilities across 5 distinct tenants. Execute `ActivationLockGuard.emergencyLockAll()`.
* **Expected Result:** Every capability across all 5 tenants transitions to `LOCKED` in $< 5\text{ ms}$. Subsequent calls to `isCapabilityActive` return `false`.
* **Pass Criterion:** Atomic global relock verified under concurrent query load.

---

### 3.5 Tenant Isolation & Service Boundaries (VSPEC-15 to VSPEC-17)

#### Property `VSPEC-15`: Route Authentication & Authorization Enforcement
* **Target Finding:** `FIND-002` (P0) / `PRQ-12`.
* **Condition / Attack Vector:** Dispatch HTTP requests to all registered AI Guardian routes without bearer tokens, with expired tokens, or with invalid signatures.
* **Expected Result:** All endpoints return HTTP 401 `UNAUTHORIZED`. Zero endpoint access without valid cryptographic token.
* **Pass Criterion:** 100% of routes return 401 on missing/invalid token.

#### Property `VSPEC-16`: Immune to Multi-Channel Tenant Parameter Spoofing
* **Target Finding:** `FIND-002` / `PRQ-03`.
* **Condition / Attack Vector:** Authenticate as Tenant A. Inject `?tenantId=tenant-b` in query, `tenant_id: "tenant-b"` in body, and `x-tenant-id: tenant-b` in headers.
* **Expected Result:** Server-side context extractor ignores or rejects client parameters. Mismatched parameters return HTTP 403 `TENANT_MISMATCH_BLOCKED`.
* **Pass Criterion:** Cross-tenant parameters cannot alter the operational context.

#### Property `VSPEC-17`: Service Boundary Runtime Enforcement & SQL AST Audit
* **Target Finding:** `PRQ-04` / `PRQ-15`.
* **Condition / Attack Vector:**
  1. Call repository/service methods passing an unauthenticated or invalid `TenantScope`.
  2. Audit all database query strings for mandatory `tenant_id = ?` predicates.
* **Expected Result:**
  1. Service calls throw `InvalidTenantScopeError` at runtime.
  2. 100% of queries against tenant tables enforce parameterized `tenant_id` scoping.
* **Pass Criterion:** Branded compile-time types backed by runtime validation; static query audit passes.

---

### 3.6 Payload Privacy & Synthetic Canary Defense (VSPEC-18, VSPEC-19)

#### Property `VSPEC-18`: Deny-by-Default Allowlist Sanitizer
* **Target Finding:** `FIND-005` (P1) / `DEC-04`.
* **Condition / Attack Vector:** Pass telemetry objects containing arbitrary unknown fields (e.g. `user_secret_data`, `customer_ssn`, `prompt_body`, deeply nested objects) through logging and tracing pipelines.
* **Expected Result:** The sanitizer drops all non-allowlisted properties. Only strictly declared structural metadata fields are preserved.
* **Pass Criterion:** Unknown fields stripped; nested and circular structures handled without throwing or leaking.

#### Property `VSPEC-19`: Synthetic Canary Zero-Leakage & Raw Disk Byte Scan
* **Target Finding:** `FIND-005` / `WS-5`.
* **Condition / Attack Vector:** Generate synthetic high-entropy canary tokens (emails, credit cards, passwords, API keys) at runtime. Push them through normal and error execution paths (including parser errors, exceptions, retries). Scan the SQLite database file and WAL file as raw binary buffers.
* **Expected Result:** Zero canary strings exist in logs, error traces, or disk files. SQLite disk scan finds 0 occurrences.
* **Pass Criterion:** Exact canary strings and their encoded variants (hex, base64) are completely absent.

---

### 3.7 Persistence, Cache & Database Isolation (VSPEC-20 to VSPEC-24)

#### Property `VSPEC-20`: Cache Key Length-Prefixed Canonical Encoding
* **Target Finding:** `FIND-008` (P1) / `WS-6`.
* **Condition / Attack Vector:** Attempt delimiter injection collision:
  - Pair 1: `tenantId = "acme"`, `input = "foo:bar"`
  - Pair 2: `tenantId = "acme:foo"`, `input = "bar"`
* **Expected Result:** Keys are constructed as `L(t):t|L(p):p|...` where length prefix prevents delimiter ambiguity. The two inputs produce distinct SHA-256 cache digests.
* **Pass Criterion:** Distinct cache keys; collision attacks fail.

#### Property `VSPEC-21`: Per-Tenant Cache Quota & Noisy-Neighbor Isolation
* **Target Finding:** `FIND-008` / `WS-6`.
* **Condition / Attack Vector:** Tenant A inserts 100 items into a cache with a 50-item per-tenant quota. Tenant B inserts 10 items.
* **Expected Result:** Tenant A's oldest items are evicted to maintain its 50-item cap. Tenant B's 10 items remain completely untouched.
* **Pass Criterion:** Zero cross-tenant eviction or resource starvation.

#### Property `VSPEC-22`: Runner Discovery Isolation
* **Target Finding:** `WS-7` / `DEC-01`.
* **Condition / Attack Vector:** Execute the standard database migration runner against `data/skanda.sqlite`.
* **Expected Result:** Proposed migration files in `docs/ai-guardian/proposed-migrations/` are outside the migration search path (`server/db/migrations/`) and cannot be discovered or executed.
* **Pass Criterion:** Migration runner applies zero migrations from the proposed directory.

#### Property `VSPEC-23`: Migration 018 Rehearsal on Disposable SQLite
* **Target Finding:** `WS-7` / `DEC-01`.
* **Condition / Attack Vector:** Replay the full 6-step rehearsal lifecycle on a fresh disposable SQLite database with `PRAGMA foreign_keys=ON`.
* **Expected Result:** Additive DDL applies cleanly, foreign key constraints enforce parent presence, immutability triggers block deletions on audit tables, rollback drops created tables cleanly, re-apply succeeds.
* **Pass Criterion:** 100% rehearsal pass with foreign keys enabled.

#### Property `VSPEC-24`: Authoritative Database Byte Invariance
* **Target Finding:** `§0.3` Standing Rule.
* **Condition / Attack Vector:** Hash `data/skanda.sqlite` as a raw file before, during, and after every test execution.
* **Expected Result:** SHA-256 hash remains bit-for-bit identical to `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (5,566,464 bytes).
* **Pass Criterion:** Zero bytes modified; zero DDL; zero writes.
