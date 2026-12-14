# Webhook Security Assurance: ZTNA-020

- **Status:** **BLOCKED_BY_EXTERNAL_OWNERSHIP.** The fix exists as a validated isolated patch and is not integrated.
- **Legacy compatibility:** no legacy acceptance (default; no owner decision supplied).
- **Environment:** LOCAL. The complete scratch application (`server.ts`) ran on a disposable database with synthetic data and per-run secrets that were never written to disk.
- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Ownership and integration authority

- **Code ownership:** `server.ts` is staged by the other team, and the webhook handler in `server/ztnaRoutes.ts` is WS-1's code. The Invocation gave no recorded agreement and no `server.ts` authorization, so nothing was integrated.
- **Other team's concurrent changes:** the patch base (working-tree `server.ts` and `server/ztnaRoutes.ts`) was re-compared before v2 and is byte-identical to the files the v1 patch was cut from. `git apply --check` is clean against the working tree.
- **Patch:** `docs/ztna/evidence/production-assurance/webhook/ZTNA-020_isolated_fix_v2.patch`, SHA-256 `50b1623502ade08ad698be09bc878050b20ccb17200f54c313b0bb0d2eb0e599`. It supersedes v1 (`7070781b…`) by adding the content-type check.
  - **Hunk 1, `server.ts`:** on the two webhook paths only, before the global `express.json`:
    - refuse non-`application/json` with 415, before buffering;
    - `express.raw` with a 256 KB limit enforced while buffering;
    - refuse non-UTF-8 bodies (lossless check);
    - set `req.rawBody`, then parse JSON from the same bytes.
  - **Hunk 2, `server/ztnaRoutes.ts` webhook handler:** `body` and `rawBody` are the captured bytes. This is required because the legacy `verify()` signs `input.body`; hunk 1 alone does not fix ZTNA-020 (proved in Z7P_02 §5).

## 2. The twelve properties (with the patch, unless stated)

| # | Property | Status | Evidence |
|:-:|:--|:--|:--|
| 1 | Original bytes captured before any parsing | VERIFIED_BY_EXECUTION with patch / FAIL without | W03, W04, W06: 401 → 202 |
| 2 | Verification over those exact bytes | VERIFIED_BY_EXECUTION with patch | W03, W04, W06 202; W08 altered payload 401 |
| 3 | No re-serialisation before verification | VERIFIED with patch / FAIL without | Hunk 2; without it the route passes `JSON.stringify(req.body)` |
| 4 | Constant-time HMAC comparison | VERIFIED_BY_INSPECTION | `crypto.timingSafeEqual` with length pre-check in both branches (`ZtnaSecurityEventPipeline.ts:113`; `ZtnaWebhookVerificationService.ts:348,354`) |
| 5 | Configurable timestamp window | **NOT MET** | Fixed constants `WEBHOOK_MAX_SKEW_SECONDS = 300` and `WEBHOOK_TIMESTAMP_TOLERANCE_SECONDS = 300`. Expired requests are rejected (W10), but the window is not configurable. P3, owning team. |
| 6 | Replay protection keyed on the delivery id, with TTL, safe across restarts and processes | **PARTIAL** | Legacy branch: dedupe on `(tenant, idempotency_key)` through `INSERT OR IGNORE` on `ztna_security_events` (durable, restart-safe, cross-process). W02 and W18: six simultaneous identical deliveries gave one 202 and five deduplicated responses. Keyed branch: in-memory nonce `Map` (Z7P-F-07). No TTL store; the timestamp window bounds replay age. A durable nonce store for the keyed branch needs schema (migration path). |
| 7 | Body size limited before buffering | VERIFIED with patch / FAIL without | W15 (5 MB): 401 after a full 50 MB-limit parse → **413** while buffering at 256 KB |
| 8 | Unsupported content types rejected | VERIFIED with patch / FAIL without | W19 `text/plain`: 401 (entered verification) → **415** before buffering |
| 9 | Invalid signatures rejected | VERIFIED_BY_EXECUTION | W07, W11, W14 (401) before and after |
| 10 | Missing secret fails closed | VERIFIED_BY_EXECUTION | W21: server without `ZTNA_WEBHOOK_SECRET` → 503 `WEBHOOK_SECRET_NOT_CONFIGURED`, no event |
| 11 | Secret rotation with several active keys and an overlap window | **PARTIAL / NOT_VERIFIABLE end to end** | The keyed service supports primary and previous keys (WS-1 service test 10). Credentials are in-memory only, with no registration route (Z7P-F-07), so no rotation is possible in the running application. W20 (unknown key id) → 401. The legacy branch has a single global secret and no rotation. |
| 12 | Safe logging (no secrets or signatures) | VERIFIED_BY_EXECUTION | Canary in every run: no webhook secret, JWT secret, real signature or synthetic subject in the server log |

## 3. End-to-end results (20 cases plus W21)

| Run | Result | Evidence |
|:--|:--|:--|
| L6, unpatched | **16/20.** FAIL: W03 (pretty-printed), W04 (`\u` escape), W06 (`1.0`), W19 (text/plain). Events: 3. | `e2e_L6_unpatched.json` |
| L6 + v2 patch | **20/20.** Events: 6 (W01, W03, W04, W05, W06 and W18's single accepted delivery). | `e2e_L6_patch_v2.json` |
| v2 patch, no server secret | W21 PASS (503) | `e2e_nosecret_v2.json` |

**Earlier case comparison:** the 17 cases from Z7P_01 / Z7P_02 (W01–W17) gave identical status codes in this re-run, both unpatched and with the patch. The only difference is W12 and W13 error codes under the patch (`VALIDATION_ERROR` from the new middleware), as before. The added cases are W18–W21.

**Regression with the patch (from Z7P_02, carried forward with fingerprint `7070781b…`):** WS-1 15/15, HTTP route security 16/16, CAE 30/30, decision intelligence 25/25. The v2 difference (the content-type gate) was exercised only by the end-to-end runs above.

## 4. Legacy compatibility

There is no fallback from raw-byte verification to re-serialised verification, which would widen what is accepted. If legacy senders that sign `JSON.stringify` output must be supported, the canonical output equals its own bytes, so those senders keep working with the patch (W01, W05). Senders that sign other byte forms were never verifiable and are now accepted only if they sign their actual bytes.

A per-sender legacy mode would need an owner decision with a sunset date. None was supplied, so there is no legacy mode.

## 5. Open items

| ID | Sev. | Status | Owner |
|:--|:-:|:--|:--|
| ZTNA-020 (re-serialised verification) | Availability | Fix validated (LOCAL); BLOCKED_BY_EXTERNAL_OWNERSHIP | Webhook owning team (WS-1) plus `server.ts` owner |
| Z7P-F-07 (keyed credentials and nonces in memory; no registration path) | P2 | REPRODUCED by inspection | WS-1 plus Migration Owner |
| Z7P-F-04 (keyed tenant replaces the authenticated tenant) | P2 | SUSPECTED | WS-1 |
| Webhook-1 (timestamp window not configurable) | P3 | REPRODUCED by inspection | WS-1 |
