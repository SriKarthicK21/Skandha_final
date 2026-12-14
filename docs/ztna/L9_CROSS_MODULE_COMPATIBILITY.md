# L9 Cross-Module Compatibility: Audit Service Change (Workstream F)

**Status:** `AUDIT_SERVICE_CHANGE: UNAUTHORIZED_ROUTED_TO_OWNER`. Compatibility evidence: no regression found (LOCAL, Node 26).

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Authorization

- **The change:** `server/services/EnterpriseAuditService.ts` (`89726e19abe1d3ba` → `6b1a81ad741af533`). It adds an optional `opts.inTransaction` parameter to `recordAuditLog` and a new method `supportsInTransactionHook()`.
- **How it got into the working tree:** it was placed in the real working tree by the L8 delta application. The basis was two in-session replies: "Item 7 owns it" (to the question of who owns the audit service) and "Apply it".
- **Why it counts as unauthorized under L9:** the L9 directive classes the audit service as a **shared module** that changes only with its owner's **recorded** authorization (§2.5). The replies are not in canonical form (no named owner, authority, date or conditions). Under L9 the change is therefore an **unauthorized shared-module change** (finding L9-F-01, P1).
- **Handling:**
  - Routed to the audit-service owner for review.
  - **Not extended.** L9 made no further change to the audit service.
  - **Not reverted.** Editing the real working tree is not authorized.
- **To change this status:** the owner's canonical authorization for the existing change, or the owner's instruction to revert it.

## 2. Interface before and after

| | Before (HEAD) | After (L8) |
|:--|:--|:--|
| `recordAuditLog(params)` | Returns `AuditRecord`; on durable failure, falls back to memory (`persisted:false`) | Unchanged when called with one argument (that branch is byte-identical) |
| `recordAuditLog(params, { inTransaction })` | — | Hook runs inside the durable ledger's write transaction. Errors propagate; no memory fallback. Without a durable ledger, the hook runs and the record is not persisted. |
| `supportsInTransactionHook()` | — | Returns `true` |
| Record shape, hash, chain, serialisation | — | Unchanged (same `build`, `computePayloadDigest`, `computeIntegrityHash`) |

## 3. Importers and call sites (by script; `docs/ztna/evidence/l9/xmod/importers.txt`)

- **53 importing files:** 48 under `server/`, 5 under `tests/`. The earlier "47" was a looser `grep` and is superseded.
- **34 files call `recordAuditLog`.** The only callers passing a second argument are `ZtnaDecisionExplanationService.ts` and `ZtnaDecisionReplayService.ts` (Item 7).
- **Test doubles:**
  - `tests/ai-guardian/ws1-webhook-security.test.ts:456` replaces `enterpriseAuditService.recordAuditLog` with a one-argument function.
  - `tests/ztna-storage-policy.test.ts:54` registers a non-durable ledger port.
- **No event consumers** of the audit service exist beyond the ledger port.

## 4. Compatibility checks

| Check | Result | Evidence |
|:--|:--|:--|
| TypeScript, whole project, with vs without the change (`tsc --noEmit`, working-tree copy) | **214 errors in both; identical error sets** (location-normalised); **0** in the audit service or Item 7 files. The repository's existing baseline is 214 (the decision log's 146 is outdated). | `xmod/tsc_with_change.txt`, `xmod/tsc_without_change.txt` |
| Other programmes' tests: all 22 files named in the `test`, `test:ai-guardian`, `test:tenant` and `test:control-mapping` scripts, run individually on disposable databases, with vs without the change | **22/22 pass in both; identical per-file result** | `xmod/xmod_with.txt`, `xmod/xmod_without.txt`, runner `xmod_run.sh` |
| `platform-audit-ledger` (chain, append-only, tamper detection) | 5/5 | Final validation |
| ZTNA and Item 7 suites using the audit service | Pass (final validation, 3 runs) | `L9_ENTERPRISE_PRODUCTION_ASSURANCE_REPORT.md` §10 |
| **Test-double behaviour (new finding L9-F-02, P2)** | Under a one-argument double that ignores the hook, Item 7 **reported `BUILT` while no explanation row existed**, and **reported a new replay that was never stored**. Red 2/4. | `xmod/audit_double_red.txt` |
| L9-F-02 fix (Item 7 files only; the audit service is untouched) | Item 7 now records whether the hook executed. If not, the explainer returns a retryable failure with no FAILED marker, and replay throws 503. Green 4/4; intelligence 25/25, integrity 10/10, ledger concurrency 5/5. | `xmod/audit_double_green.txt`; included in the guard patch `ac8cfecd…` |

**Not run:** UI (vitest; `jsdom` is known to fail on Node 25+ per the decision log), other programmes' suites outside those four scripts, and the Node 22 runtime.

## 5. Conclusion

No compatibility regression was found within the executed scope. The change is additive, and every existing caller uses the unchanged branch. The authorization defect stands independently of the technical result.
