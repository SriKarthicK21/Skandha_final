# L9 Webhook Integration Assurance: ZTNA-020 (Workstream D)

**Status:** `ZTNA-020: BLOCKED_BY_EXTERNAL_OWNERSHIP`. Legacy mode: **none**; no owner decision.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Integration status

- **Ownership:** the webhook handler in `server/ztnaRoutes.ts` belongs to the webhook team (WS-1), and `server.ts` is staged by another team. No recorded agreement exists, so nothing was integrated.
- **Concurrent changes:** the working-tree `server.ts` and `server/ztnaRoutes.ts` webhook section are unchanged against the v2 patch base. The v2 patch applies to the guarded tree (L9b) as well.
- **Isolated patch:** `docs/ztna/evidence/production-assurance/webhook/ZTNA-020_isolated_fix_v2.patch`, SHA-256 `50b1623502ade08ad698be09bc878050b20ccb17200f54c313b0bb0d2eb0e599`.
- **Integration contract for the owners:**
  - capture the raw bytes on the two webhook paths before any parser;
  - reject non-JSON with 415 and over 256 KB with 413 while buffering;
  - reject non-UTF-8 bodies;
  - verify the HMAC over `timestamp.idempotency-key.<exact bytes>` with a constant-time comparison;
  - dedupe on `(tenant, idempotency-key)`;
  - never re-serialise.

## 2. End-to-end re-run on the guarded tree (scratch L9b, complete `server.ts`, disposable database)

The disposable database is opted in through the guard's allowlist. That also proves the guard's opt-in path works for test setups.

| Run | Result | Evidence |
|:--|:--|:--|
| Unpatched | **16/20.** FAIL: W03 (pretty-printed bytes), W04 (`\u` escape), W06 (`1.0`), W19 (`text/plain` accepted into verification) | `evidence/l9/webhook/e2e_guard_unpatched.json` |
| With v2 patch | **20/20** | `e2e_guard_v2.json` |
| W21: no server secret | Fails closed (503) | `e2e_guard_nosecret.json` |

- **Leak canaries:** no secret, signature or subject in the server log, in all runs.
- **The original 17 cases (W01–W17):** status codes identical to the earlier runs, unpatched and with the patch. That count is verified.
- **W18–W21:** added in Production Assurance v2.

## 3. Boundary properties (with the patch, unless stated)

| Property | Status |
|:--|:--|
| Original bytes captured and verified, never re-serialised | VERIFIED_BY_EXECUTION (W03, W04, W06) |
| Constant-time HMAC comparison | VERIFIED_BY_INSPECTION (`timingSafeEqual`) |
| Timestamp window | Enforced (W10); **not configurable** (fixed at 300 s) |
| Replay protection | Legacy branch: durable dedupe on `(tenant, idempotency_key)` (W02, W18). Keyed branch: in-memory nonce store (Z7P-F-07); a durable store needs schema (migration path). |
| Size limit before buffering | VERIFIED with the patch (W15 → 413) |
| Rotation with key identifiers | Keyed service supports primary and previous keys; credentials are in memory only with no registration path, so this is NOT_VERIFIABLE end to end |
| Duplicate delivery | VERIFIED (W18: six simultaneous deliveries → one 202, five deduplicated) |
| Safe failure logging | VERIFIED (canaries) |
| Missing secret fails closed | VERIFIED (W21) |

## 4. Legacy verification

Per the compatibility analysis, senders that sign the canonical `JSON.stringify` output keep working, because those bytes equal the canonical form (W01, W05). There is no automatic fallback. Any per-sender legacy mode needs an owner decision with a sunset date; none was supplied.
