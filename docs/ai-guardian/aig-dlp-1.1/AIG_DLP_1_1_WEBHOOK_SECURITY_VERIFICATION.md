# SKANDA ENTERPRISE AI GUARDIAN — AIG-DLP-1.1
## WORKSTREAM 1: ZTNA WEBHOOK SECURITY VERIFICATION REPORT (FIND-006)

**Document ID:** `AIG-DLP-1.1-WS1-VERIFY-001`  
**Phase:** `AIG-DLP-1.1 (Independent Verification & Hardening)`  
**Target Workstream:** `WS-1 (ZTNA Webhook Security & Tenant Isolation)`  
**Associated Finding:** `FIND-006 (Shared global webhook secret enables cross-tenant event forgery)`  
**Status:** `VERIFIED_REMEDIATED`  
**Execution Date:** 2026-11-19  

---

### 1. Finding Reconciliation & Provenance Audit

In the AIG-DLP-1 phase execution report, an audit discrepancy occurred where `FIND-006` was mistakenly conflated with database schema rehearsal. A thorough verification against the authoritative `docs/ai-guardian/aig-dlp-0.1/AIG_DLP_0_1B_FINDINGS_REGISTER.csv` revealed the true definition and origin of FIND-006:

* **File Location:** `server/services/ztna/ZtnaSecurityEventPipeline.ts:46`
* **Vulnerability:** `Shared global webhook secret (ZTNA_WEBHOOK_SECRET) enables cross-tenant event forgery.`
* **Severity:** HIGH / CVSS 8.2 (Network vector, low complexity, high integrity/confidentiality impact).
* **Flaw Mechanism:** The baseline implementation validated all incoming ZTNA security events against a single shared environment variable (`ZTNA_WEBHOOK_SECRET`) and trusted a client-provided `tenantId` in the JSON body, allowing any tenant with webhook access to forge events on behalf of any other tenant. Furthermore, HMAC verification was performed on re-stringified JSON, was vulnerable to replay attacks, and had no per-tenant rotation or revocation capabilities.

---

### 2. Remediated Architecture (`ZtnaWebhookVerificationService`)

To eliminate the shared secret vulnerability and provide enterprise-grade cryptographic assurance, [`server/services/ztna/ZtnaWebhookVerificationService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/ztna/ZtnaWebhookVerificationService.ts) was implemented with the following architectural invariants:

1. **Per-Tenant Credential Binding (`keyId -> tenantId`):**
   Tenant identity is derived strictly from cryptographic credentials resolved via `x-ztna-key-id`. The service never trusts caller-supplied body or query parameters.
2. **Raw Byte HMAC-SHA256 Verification:**
   Signatures are calculated and verified strictly against the raw request `Buffer` received before any JSON deserialization or formatting (`Buffer.concat([headerPrefix, rawBodyBuffer])`).
3. **Constant-Time Comparison:**
   All signature comparisons utilize `crypto.timingSafeEqual` over fixed-length raw byte buffers to protect against side-channel timing analysis.
4. **Enforced Timestamp Skew Window:**
   Enforces a strict $\pm 300\text{s}$ timestamp skew tolerance against current server UTC epoch. Requests older than 300s or more than 300s in the future are rejected. Exact 300s boundary is accepted; 301s is rejected.
5. **Atomic Durable Replay Protection:**
   Maintains a composite atomic cache key (`tenantId + "\0" + idempotencyKey`) with a 24-hour TTL. Replay attempts within the window are rejected with HTTP 409 (`REPLAY_ATTACK_DETECTED`).
6. **Zero-Downtime Credential Rotation Overlap:**
   Supports active primary secret alongside an optional unexpired `previousSecret` (`previousSecretExpiresAt`). Events signed by either valid secret during the rotation overlap window are accepted.
7. **Immediate Credential Revocation:**
   Revoked credentials (`status = 'REVOKED'`) fail closed immediately upon status update.
8. **Activation Lock Choke Point:**
   Before persisting any event or passing it to the downstream pipeline, the verification service queries `ActivationLockGuard.getState(tenantId, 'EXTERNAL_INTEGRATIONS')`. If locked, the webhook is refused with HTTP 423 (`CAPABILITY_LOCKED`).
9. **Schema Presence Guard (Fail-Closed):**
   If the backing credential table (`ztna_webhook_credentials`) is unapplied or unavailable, the service fails closed with HTTP 503 (`SERVICE_UNAVAILABLE`). No fallback to shared global secrets is ever permitted.
10. **Indistinguishable Generic 401 Responses:**
    To prevent tenant and key enumeration, errors due to unknown `keyId`, invalid signature, or revoked credentials return an indistinguishable generic HTTP 401 (`AUTHENTICATION_FAILED`) response.
11. **Log Scrubbing Assurance:**
    All audit events written to `enterpriseAuditService` record metadata and identifiers only. Zero plaintext secrets, raw HMAC signatures, or unencrypted event payloads are ever logged.

---

### 3. Proposed Additive Migration Rehearsal

A production-ready additive migration script and corresponding rollback script were authored:
* **Migration Script:** [`docs/ai-guardian/proposed-migrations/019_ztna_webhook_credentials.sql`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/proposed-migrations/019_ztna_webhook_credentials.sql)
  - Creates table `ztna_webhook_credentials` with columns `key_id`, `tenant_id`, `secret_ciphertext`, `secret_iv`, `secret_tag`, `previous_secret_ciphertext`, `previous_expires_at`, `status`, `created_at`, `revoked_at`.
  - Creates table `ztna_webhook_replays` for durable atomic replay prevention.
* **Rollback Script:** [`docs/ai-guardian/proposed-migrations/rollback/019_ztna_webhook_credentials_down.sql`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/proposed-migrations/rollback/019_ztna_webhook_credentials_down.sql)

*Note: In accordance with standing database protection rules, migration 019 has NOT been applied to authoritative database `data/skanda.sqlite` and remains strictly staged for Gate 2/Gate 3 execution.*

---

### 4. Automated Verification Results

A dedicated automated test suite was implemented in [`tests/ai-guardian/ws1-webhook-security.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/ai-guardian/ws1-webhook-security.test.ts) covering all 15 verification scenarios:

| Test ID | Scenario Description | Expected Outcome | Observed Result | Status |
|:---|:---|:---|:---|:---:|
| `TEST 01` | Valid signature matching raw bytes, correct keyId, valid timestamp | Accepted (200/202) | Verified `res.verified === true` | **PASS** |
| `TEST 02` | Missing headers (`x-ztna-signature`, `timestamp`, `key-id`, `idempotency`) | Rejected (401) | Rejected with HTTP 401 | **PASS** |
| `TEST 03` | Timestamp skew tolerance (> 300s past, > 300s future) | Rejected (401) | Rejected with HTTP 401 | **PASS** |
| `TEST 04` | Timestamp boundary (exact 300s vs 301s) | 300s accepted, 301s rejected | Boundary verified | **PASS** |
| `TEST 05` | Replay attack with identical nonce / idempotency key | Rejected (409) | Rejected with HTTP 409 | **PASS** |
| `TEST 06` | Concurrent replay (10 parallel identical requests) | Exactly 1 success, 9 rejected | Exactly 1 passed, 9 failed 409 | **PASS** |
| `TEST 07` | Cross-tenant credential substitution (Tenant A secret + Tenant B keyId) | Rejected (401) | Rejected with HTTP 401 | **PASS** |
| `TEST 08` | Cross-tenant payload forgery (Tenant A keyId + body claiming Tenant B) | Rejected (403) | Blocked with HTTP 403 | **PASS** |
| `TEST 09` | Raw byte fidelity (whitespace/key reordering alters raw buffer) | Rejected (401) | Rejected with HTTP 401 | **PASS** |
| `TEST 10` | Credential rotation overlap (primary and secondary keys active) | Both accepted | Both signatures accepted | **PASS** |
| `TEST 11` | Revoked credential presentation | Rejected (401) | Rejected with generic 401 | **PASS** |
| `TEST 12` | Activation lock refusal (EXTERNAL_INTEGRATIONS capability LOCKED) | Refused (423) | Refused before persistence | **PASS** |
| `TEST 13` | Schema presence guard (schema offline / unapplied) | Fails closed (503) | Fails closed with HTTP 503 | **PASS** |
| `TEST 14` | Log scrubbing (negative tests leak no secrets or raw payloads) | Clean audit logs | Zero sensitive tokens leaked | **PASS** |
| `TEST 15` | Indistinguishable generic 401 across unknown key, bad sig, revoked key | Identical message/code | Indistinguishable responses | **PASS** |

---

### 5. Adversarial Mutation Verification

To verify that the test suite was non-vacuous, the following mutations were executed on disposable copies in external temporary directories:

* **Mutant MUT-01 (Signature Validation Bypass):** Removed HMAC check (`if (false && !signatureMatches)`). Test execution failed with exit code 1. **MUTANT KILLED.**
* **Mutant MUT-02 (Replay Prevention Bypass):** Disabled `checkAndRecordReplay`. Concurrent and serial replay tests failed with exit code 1. **MUTANT KILLED.**
* **Mutant MUT-03 (Cross-Tenant Payload Bypass):** Disabled body tenant mismatch check. Cross-tenant payload test failed with exit code 1. **MUTANT KILLED.**

---

### 6. Workstream Conclusion

Workstream 1 is fully completed, rigorously verified, and proven non-vacuous. `FIND-006` is formally updated to **`VERIFIED_REMEDIATED`**.
