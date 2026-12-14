# L9C Workstream F: ZTNA-020 Webhook Integration

**Status:** `ZTNA020: PATCH_APPLIED_IN_INTEGRATION_WORKTREE` (not integrated). Legacy mode: none; no owner decision.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Ownership and approvals

| Item | Value |
|:--|:--|
| Owning team | Webhook team (WS-1) for the handler in `server/ztnaRoutes.ts` and for `ZtnaWebhookVerificationService.ts` / `ZtnaSecurityEventPipeline.ts` |
| `server.ts` | Staged by another team; contested |
| Recorded agreement | **None** (BLOCKED_ON_OWNER) |
| Their existing changes | The working-tree `server.ts` (staged) and `server/ztnaRoutes.ts` webhook section equal the patch base used since v1 |

## 2. Patch

- **File:** `docs/ztna/evidence/production-assurance/webhook/ZTNA-020_isolated_fix_v2.patch`, SHA-256 `50b1623502ade08ad698be09bc878050b20ccb17200f54c313b0bb0d2eb0e599`.
- **Contents:** two text hunks, no new or binary files.
- **Applies cleanly:** to a clean copy of the current tree (L9C base `1d817c7`, detached worktree `wt_l9c_wh`), and to the real tree (check only).

## 3. End-to-end results on Node 22.23.5 (complete `server.ts`, disposable database, synthetic data)

| Run | W01–W17 (original) | W18–W20 | W21 (no secret) | Events | Leaks |
|:--|:-:|:-:|:-:|:-:|:--|
| Current tree (unpatched) | **14/17** (W03, W04, W06 fail) | 2/3 (W19 `text/plain` accepted into verification) | — | 3 | none |
| Integration worktree with v2 | **17/17** | 3/3 | PASS (503) | 6 | none |

**Evidence:** `evidence/l9c/webhook/`.

## 4. Requirements

| Requirement | Status |
|:--|:--|
| Raw bytes captured before any parser; HMAC over the original bytes; constant-time comparison with safe length handling | Met with v2 |
| No fallback to legacy verification | Met; no per-sender legacy mode exists |
| Size limit before buffering (256 KB → 413); enforced `application/json` (415) | Met with v2 |
| Timestamp tolerance | Enforced at 300 s, **not configurable** (P3) |
| Replay store keyed by delivery id | Legacy branch: durable `(tenant, idempotency_key)` dedupe. Keyed branch: in-memory nonces (Z7P-F-07). A durable replay store needs a migration under **CF-DEC-07** (no number allocated). |
| Dual-secret rotation | Keyed service supports primary and previous keys; no registration path in the running application (NOT_VERIFIABLE end to end) |
| Idempotent duplicates | W18: six simultaneous deliveries → one 202, five deduplicated |
| Safe failure logs | Canary: no secret, signature or subject in the logs |
