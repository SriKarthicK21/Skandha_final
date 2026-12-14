# L9C Workstream E: Audit Service Authorization

**Status:** `AUDIT_SERVICE_AUTHORIZATION: BLOCKED_ON_OWNER`. No HA record from a named audit-service owner was received; this directive is not that approval.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. The change and its records

| Item | Value |
|:--|:--|
| File | `server/services/EnterpriseAuditService.ts`: HEAD `89726e19abe1d3ba` → working tree `6b1a81ad741af533` (unstaged; applied through the L8 delta) |
| Change | An optional `opts.inTransaction` on `recordAuditLog`, plus `supportsInTransactionHook()` |
| Inputs recorded | In-session "Item 7 owns it" and "Apply it" (`PRODUCTION_ASSURANCE_REPORT_REV2.md`, `DELTA_APPLICATION_RECORD.md`) |
| L9 classification | UNAUTHORIZED_ROUTED_TO_OWNER (`L9_CROSS_MODULE_COMPATIBILITY.md` `d46e9307…`) |
| Change request | Routed in the L9 records. **No owner has been named; OWNER_NOT_ESTABLISHED.** |

**Handling:** the validated implementation is preserved as is. No further change to the file.

## 2. Importers (generated: `evidence/l9c/importer_map.tsv`)

| Figure | Value |
|:--|:--|
| Importing files | **54** (48 `server/`, 6 `tests/`). The directive's premise of 47 is **CONTRADICTED**. |
| Users of `inTransaction` | 2, both Item 7: `ZtnaDecisionExplanationService.ts` and `ZtnaDecisionReplayService.ts` |
| All other callers | Use the unchanged one-argument branch |
| Server importers with no test file importing them directly | **24** (coverage gap, listed in the map) |
| Test doubles | `tests/ai-guardian/ws1-webhook-security.test.ts:456` (one-argument replacement; Item 7 protected by the L9B hook-execution check, L9-F-02); `tests/ztna-storage-policy.test.ts:54` (non-durable port) |

## 3. Compatibility (re-run on Node 22.23.5)

| Check | Result |
|:--|:--|
| 213-test baseline (includes the audit ledger, intelligence, ledger concurrency and audit double) | 213/213 PASS |
| Other programmes' tests (all 22 files in `test`, `test:ai-guardian`, `test:tenant`, `test:control-mapping`), unpatched vs with patches A–D | **22/22 exit 0 in both**; per-file results identical |
| TypeScript | 214 errors, identical set to L9 (after L9C-E) |
| Earlier evidence (L9, Node 26) | `tsc` identical with and without the change; 22/22 identical (carried forward) |

## 4. Gate

**BLOCKED_ON_OWNER** until an HA record from the named audit-service owner authorizes the existing change or instructs its reversal.
