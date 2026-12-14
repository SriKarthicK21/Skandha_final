# L9C Workstream B: NDA Token ("Seal") Cryptographic Integrity

**Status:** `NDA_INTEGRITY: P0 / REMEDIATION_PROPOSED` (validated in the integration worktree). **BLOCKED_ON_OWNER:** trust center.

**Historical records:** no persisted seals exist (by inspection). The count of NDA events in the real ledger is **PENDING_DATA_OWNER_QUERY**.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. **No legal conclusion is drawn:** what the "electronic signature" field means legally is for the legal reviewer, and none was named.

## 1. What the "signature" actually is (VERIFIED_BY_INSPECTION and VERIFIED_BY_EXECUTION)

| Property | Fact |
|:--|:--|
| Algorithm and key | HMAC-SHA256, truncated to 128 bits (32 hex). Key `NDA_HMAC_SECRET = TRUST_CENTER_NDA_SECRET ‖ JWT_SECRET ‖ <committed literal>` (`trustCenterRoutes.ts:26`, introduced in commit `4be8d30`, 2026-11-12) |
| Coverage | The string `tenantId:documentId:email:expiresAt`. **Not** a document digest, the NDA text, the signer's name or company, the `electronicSignature` field, or a timestamp of signing. |
| Format | `SKANDA-NDA-<6 random bytes hex>-<seal>`; no key identifier |
| Storage | In-process `Map` (`ndaAuthorizationsStore`); **not persisted** (lost on restart). The audit entry `NDA_AGREEMENT_RATIFIED` stores only `token.substring(0,18)` (prefix plus random part, never the seal). |
| Verification | `verifyNdaToken` does a **registry lookup only**: status, expiry, document and tenant. The seal is never recomputed. |
| What it proves | **Nothing cryptographic.** A server-held integrity seal that is never checked. It does not identify or bind the signer, and must not be presented as proof of who signed. |

## 2. Severity: P0 under the L9C criterion

> "A known or committed signing secret can be used in a production execution path."

- **The committed literal is used for sealing whenever neither `TRUST_CENTER_NDA_SECRET` nor `JWT_SECRET` is in the environment.** That includes the `npm start` production start script, which the L9 run showed booting without `JWT_SECRET`.
- Test N1 shows the seal equals HMAC(literal, payload).
- Under test N2, with only `JWT_SECRET` set, the seal **reuses the JWT signing key**.

**Exploitability evidence (fact, B8):** a token carrying a correct seal under the committed literal, but not registered, is **rejected**, because verification ignores the seal. Forgery of an *accepted* token is not shown. The owner may weigh this, but the severity is not lowered by the executor.

**Further defects:**

| Defect | Evidence |
|:--|:--|
| Delimiter collision | `tenant:x`+`doc` and `tenant`+`x:doc` produce the same seal (B5) |
| No key identifier | B6 |
| Seal not verified on use | A registered token with a wrong seal is accepted (B7) |

## 3. Tests (`tests/l9c-nda-integrity.test.ts`; Node 22.23.5; fresh test keys only)

| Test | Base | With patch L9C-B |
|:--|:-:|:-:|
| B1 No committed fallback key in source | **FAIL** | PASS |
| B2 Without a configured NDA key (development workstation), signing is refused | **FAIL** (sealed with the committed literal) | PASS |
| B3 NDA key separate from the JWT key (production, JWT key only → refused) | **FAIL** (JWT key reused) | PASS |
| B4 Positive: configured NDA key signs; the JWT key is not used | PASS | PASS |
| B5 Canonical encoding: no two records share a seal | **FAIL** | PASS |
| B6 Key identifier carried with the token | **FAIL** | PASS |
| B7 Seal verified on use (a registered record with a wrong seal is rejected) | **FAIL** | PASS |
| B8 (fact) Correctly sealed, unregistered token not accepted | PASS | PASS |

**Not covered:** the directive's further cases (idempotency of duplicate or concurrent requests; audit of sign and verify events; whitespace, field-order and encoding canonicalisation beyond the delimiter case; legacy-key verification flag).

**Reasons:** idempotency and audit are design items below. A legacy verify-only key has **no records to verify**, because seals are never persisted and do not survive a restart.

## 4. Patch proposal L9C-B

`evidence/l9c/patches/L9C-B_nda_trustCenterRoutes.patch`, SHA-256 prefix `16b51bbcc0714374`. It checks clean against the real tree; **not applied.**

- **Key:** `TRUST_CENTER_NDA_SECRET` (≥ 32 characters) is required, is never the JWT key, and has **no committed fallback**. Only `SKANDA_ENV=test` (not production) may use an ephemeral per-process key. Resolved lazily, so a missing key refuses NDA issuance without stopping the server.
- **Seal:** HMAC-SHA256 (full 256 bits) over the canonical JSON array `["skanda-nda-seal-v1", tenantId, documentId, email(lower), expiresAt]`.
- **Token format:** `SKANDA-NDA-<kid>-<random>-<seal>`, where `kid` = `K` plus 8 hex digits of SHA-256(prefix + key).
- **Verification:** registry lookup **plus** recomputation and constant-time comparison; an unknown `kid` is rejected.
- The committed literal is removed from source. Its presence in **git history** remains (commit `4be8d30`); history rewrite is out of scope.

## 5. Design for the owners (not implemented)

1. **Seal coverage:** extend to a canonical digest of the NDA text version and the requester fields (name, company, `electronicSignature`), plus a server timestamp. Store the seal, `kid` and digest with a **persisted** record. A migration needs a number under CF-DEC-07.
2. **Idempotency:** a duplicate request (same tenant, document and e-mail within the validity window) returns the existing authorization; concurrent requests are serialised by a uniqueness constraint (migration).
3. **Audit:** record sign and verify events through the existing audit service (unchanged), including the `kid`. Verify failures are recorded without the token value.
4. **Transition:** tokens issued before the change live only in memory and expire at restart. No historical record is re-signed, altered or invalidated by the executor.
5. **Rotation and exposure:** the literal is public to anyone with repository access. If any environment ran without `TRUST_CENTER_NDA_SECRET` and `JWT_SECRET`, treat the tokens issued there as **VERIFIABLE_BUT_NOT_AUTHENTICATABLE**. Operations action.

## 6. Blockers

| Blocker | Who |
|:--|:--|
| Approve patch L9C-B | Trust-center owner (OWNER_NOT_ESTABLISHED) |
| Count `NDA_AGREEMENT_RATIFIED` ledger events | Data owner query on `data/skanda.sqlite`, or an authorized copy |
| What the seal means legally | Legal reviewer (not named) |
| Migration numbers for persisted NDA records | CF-DEC-07 (none allocated) |
