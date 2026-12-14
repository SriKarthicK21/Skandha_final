# SKANDA AI GUARDIAN — D3: Zero Trust & Cryptographic Authentication Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D07` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D3 — Zero Trust and HMAC / DPoP` (Deliverable #7) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope & Key Custody Analysis (`FACT`)
Evaluates key generation, storage, signing, token verification, RFC 9449 DPoP sender constraints, replay defense, tenant binding, and webhook HMAC equivalence across `server/services/aiGuardian/{crypto/KeyProvider,device/tokenService,device/enrollmentService,device/cryptoUtils}.ts`, `server/middleware/deviceAuthMiddleware.ts`, `extension/lib/crypto/deviceKey.ts`, and `server/services/ztna/ZtnaWebhookVerificationService.ts`.

### Key Custody Findings (`EVD-015`, `EVD-017`)
1. **Extension Key Pair (`extension/lib/crypto/deviceKey.ts:210-217`):** Generated in extension background worker using WebCrypto ECDSA P-256 with `extractable: false` and stored in extension-origin IndexedDB (`skanda_guardian_identity_db`). *Limit documented (`line 14`):* Software WebCrypto only, **not** TPM / Secure Enclave hardware-bound; falls back to in-memory `memoryKeyStore` if `indexedDB` is undefined. Zero shared tenant signing secret inside extension (`GOOD` — mitigates shared-key forgery).
2. **Backend DEK KeyProvider (`server/services/aiGuardian/crypto/KeyProvider.ts:105-244`):**
   - `LocalDevelopmentKmsProvider`: Fails closed when `NODE_ENV==='production'` or `KMS_PROVIDER==='AWS_KMS'`; generates ephemeral 256-bit RAM key if `SKANDA_DEV_MASTER_KEY` absent.
   - **`AzureKeyVaultCandidateProvider` (CRITICAL P0 `AIG-FND-003`):** Lines `216` & `232-233` encode wrapped DEKs literally as **`akv-wrap:${plaintextDek.toString('hex')}`** and return `Buffer.from(parts[1], 'hex')` — **zero encryption and zero Key Vault network call**!
3. **Device Token Signing Keys (`server/services/aiGuardian/device/tokenService.ts:32-109`):**
   - `LocalKeyProvider` creates a fresh ephemeral ECDSA P-256 keypair in Node process RAM on first use and hard-throws `PRODUCTION_KEY_PROVISIONING_LOCKED` in `NODE_ENV=production`. Zero distributed KMS/HSM signer exists.
4. **Canonical Signing & Tenant Binding (`device/enrollmentService.ts`, `deviceAuthMiddleware.ts`):**
   - Enrollment challenge uses binary frame `AIG_DEV_ENROLL_V1: + enrId + devId + SHA256(nonce) + SHA256(SPKI) + aud`.
   - `rejectClientAssertedIdentity` blocks `x-tenant-id`, `tenantId`, `userId` in query/body/headers; verified `device.tenant_id` binds tenant from DB when `db` is present (`deviceAuthMiddleware.ts:237-250`).
   - **CRITICAL P0 (`AIG-FND-005`):** When `db` is absent (`deviceAuthMiddleware.ts:263-272` `else` fallback), `authenticateDevice()` skips `aig_device_registry` revocation lookup entirely and calls `next()`, binding `req.deviceContext` purely from the JWT without DB state!
   - **CRITICAL P0 (`AIG-FND-006`):** `verifyDPoPProof()` (`tokenService.ts:349-354`) checks `ath` access-token hash ONLY `if (payload.ath)`, violating RFC 9449 §4.2. Additionally, `authenticateDevice()` never checks `claims.scope`, and **zero raw-body HMAC signature verification exists on `/api/v1/ai-guardian/telemetry/*`** despite `CLM-03`. (Raw-body HMAC + `timingSafeEqual` + `±300s` skew + per-tenant keys exists only in `ZtnaWebhookVerificationService.ts` for ZTNA webhooks).

---

## 2. Adversarial Security Scenario Verification Table (§7 D3)

| Attack / Edge Scenario | Expected Production Behaviour | Current Behaviour in Repo (`WT_ONLY`) | Evidence | Result |
|---|---|---|---|---|
| 1. Forged JWT or ECDSA signature | `401` indistinguishable generic error; security audit event; zero persistence | Signature verified via `crypto.createVerify('SHA256')` (`tokenService.ts:229-236`); error string leaks reason (`Invalid token signature`). No audit log on failure. | `EVD-013`, `EVD-017` | `PARTIAL` (rejected, verbose error, unaudited) |
| 2. Replayed DPoP `jti` request | Atomic DB `INSERT ... ON CONFLICT DO NOTHING` -> `401`, audit + alert | Queries then inserts non-atomically (`SELECT` then `INSERT`); silently falls back to RAM `memoryReplayCache` on DB error (`tokenService.ts:379-391`). | `EVD-017` | `FAIL` (non-atomic race + RAM fallback) |
| 3. Expired `at+jwt` or `dpop+jwt` (`>60s` skew) | `401` rejected | `at+jwt` (`exp < now - 5`); DPoP (`Math.abs(now - payload.iat) > 60`); passes in unit tests (`SEC-TOK-05`). | `EVD-013`, `EVD-017` | `PASS` (unit test) |
| 4. Future timestamp beyond skew | `401` rejected | `nbf > now + 5` and `Math.abs(now - iat) > 60` reject future skew. | `EVD-017` | `PASS` |
| 5. Missing signature or missing `DPoP` header | `401` rejected before body parsing | `authenticateDevice()` returns `401`; however `express.json()` already parsed body in `server.ts:125`! | `EVD-011` | `PARTIAL` |
| 6. Missing or unknown `kid` / embedded `jwk` header | `401` rejected cleanly | Token verifier rejects `jwk`/`jku`/`x5u` and unknown `kid`; leaks `Unknown or revoked key kid: ...` (`oracle` diff). | `tokenService.ts:211-221` | `PARTIAL` |
| 7. Modified request body (tampered payload) | Request body integrity HMAC / digest rejected (`401`) | **NO body digest or HMAC checked by `telemetryRoutes.ts` or `verifyDPoPProof()`!** Relying solely on TLS + JSON parse after token check. | `EVD-011`, `EVD-017` | `FAIL` |
| 8. Modified HTTP path or method (`htu`/`htm`) | `401` mismatch rejected | `verifyDPoPProof()` compares uppercase `htm` and `htu` sans query/hash (`lines 331-346`). Note: stripping query allows query smuggling if route uses query! | `tokenService.ts:338-346` | `PARTIAL` |
| 9. Cross-tenant key reuse / tenant mismatch | `403` / `401` logged as security anomaly | Enrollment binds unique `(tenant_id, key_fingerprint)`; `device.tenant_id !== claims.tenant_id` rejects `403`. Bypassed if `db` is undefined! | `deviceAuthMiddleware.ts:237,263` | `FAIL` (when `db` absent) |
| 10. Omitted `ath` claim in DPoP proof | Rejected per RFC 9449 §4.2 (`401`) | **Accepted!** Wrapped in `if (payload.ath)` (`line 349`), permitting proof decoupled from token hash. | `tokenService.ts:349-354` | `FAIL` |
| 11. Revoked or suspended device | `401/403` revoked/suspended immediately | Enforced when `db` exists (`lines 209-234`), **bypassed via `else` memory fallback when `db` undefined** (`lines 263-272`). | `EVD-017` | `FAIL` |
| 12. Algorithm downgrade (`alg: none` / `HS256`) | `401` rejected | Explicitly rejects anything `!== 'ES256'` (`SEC-TOK-01`, `SEC-TOK-02` PASS). | `EVD-013`, `EVD-017` | `PASS` |
| 13. Compromised signing or device key runbook | Instant `revokeKey(kid)` + `engageGlobalKillSwitch` + documented runbook | Methods exist in memory (`LocalKeyProvider.revokeKey`), NOT persisted across pods; **zero runbook** exists. | `EVD-017`, `D11` | `FAIL` |
| 14. Malformed / oversized payloads (`>256KB`) | `413` rejected prior to crypto/DB work | `telemetryValidationMiddleware.ts:85` enforces `256KB`, but runs **after** `express.json(50mb)` and **after** `authenticateDevice` (`telemetryRoutes.ts:89-92`). | `EVD-016` | `PARTIAL` |

---

## 3. Findings (`AIG-FND-*`) & Gaps (`AIG-GAP-*`)
- **`AIG-FND-003` (Critical / P0, `ESC-P0-02`):** Plaintext hex DEK storage in `AzureKeyVaultCandidateProvider` (`akv-wrap:<hex>`). -> Gap **`AIG-GAP-007`**.
- **`AIG-FND-004` (Critical / P0, `ESC-P0-02`):** `DeviceTokenService` RAM-only signing keys (`PRODUCTION_KEY_PROVISIONING_LOCKED`). -> Gap **`AIG-GAP-007`**.
- **`AIG-FND-005` (Critical / P0, `ESC-P0-03`):** Fail-open `authenticateDevice()` `else` fallback skipping revocation checks + non-atomic/RAM DPoP replay fallback. -> Gap **`AIG-GAP-006`**.
- **`AIG-FND-006` (High / P0, `ESC-P0-03`):** Optional DPoP `ath`, absent scope checks, verbose auth errors (`kid`/signature oracles), and missing raw-body HMAC claimed in `CLM-03`. -> Gap **`AIG-GAP-006`**.

---

## 4. Target Design (`RECOMMENDATION`), Tests & Domain Maturity
- **Target Design:** Back token signing with Cloud KMS / Azure Key Vault asymmetric keys (`ES256`) and real Vault `wrapKey`/`unwrapKey`; eliminate `else` fallback in `authenticateDevice()` (return `503` if DB unavailable); enforce mandatory DPoP `ath` + atomic PostgreSQL `INSERT ... ON CONFLICT DO NOTHING` for `jti`; bind optional raw-body `SHA-256` digest inside DPoP proof (`bdy` claim) or raw-body HMAC; normalise generic `401` auth error payloads (`no oracle leakage`).
- **Required Tests:** Distributed concurrency replay race test across PostgreSQL connections, KMS fault-injection test, DPoP `ath` omission negative test, query-tamper test, and DB-unavailable `503` fail-closed test.
- **Domain Maturity:** Raw Assessed Level **1 (Foundational)** (enrollment crypto passes isolated unit suites, but `akv-wrap:hex`, RAM token keys, optional `ath`, and DB-absent revocation bypass are live critical flaws). P0 override (`AIG-FND-003..006`): Capped <= 2 -> **Final Maturity: Level 1**.
- **Open Questions:** `OQ-01` (target KMS vendor AWS vs Azure Key Vault).
