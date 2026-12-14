# ZTNA Item 7: Production Assurance Report, REV2 (delta)

**Supersession entry:** this record supersedes the sections of `PRODUCTION_ASSURANCE_REPORT.md` listed in §3. The earlier file is unchanged; every other section stands.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. **Date:** 2026-11-25.

## 1. Invocation (recorded verbatim with source; identity not verifiable; not in canonical form)

| Field | Answer | Source |
|:--|:--|:--|
| Owner of the ledger service / audit service | "Item 7 owns it" | In-session reply to the question "Who owns the audit service and can approve the hook patch?" |

**Interpretation applied (narrow):** `server/services/EnterpriseAuditService.ts` is treated as an Item 7 file for this change only, so the in-transaction hook moves from an isolated platform patch into Item 7's delta.

**Not changed by this answer:**

- `DurableAuditLedger.ts` stays unchanged and is not touched.
- The delta is still not applied to the repository working tree (the Invocation default is patch only).
- No commit was made.

**Canonical-form fields not supplied:** signatory, authority, date of decision and conditions. The answer is recorded as given.

## 2. What changed

- **Scratch L8** (`2569a55`, tree `0c04769ecf29154a0a2101025fe0cf7e1b951990`) = L7 plus the audit-service hook, byte-identical to the previously tested platform patch (`8b4f1db7…`). File hashes: `EnterpriseAuditService.ts` `89726e19abe1d3ba` → `6b1a81ad741af533`.
- **Delta L3 → L8:** `docs/ztna/evidence/production-assurance/Z7P_delta_L3_to_L8.patch`, SHA-256 `859df74ae31437b7ad2f6269390b10de95ab884406295a7355327f72eec778b4`, 14 files.
  - Applied to a clean `git archive` of L3, it reproduces tree `0c04769e…` exactly.
  - `git apply --check` against the repository working tree is clean (check only; nothing written).
  - It supersedes delta L3→L7 `5abfc40b…` and the separate platform patch `8b4f1db7…`.
- **Regression on committed L8** (LOCAL; `node:sqlite` EXPERIMENTAL; Node v26.13.0; disposable databases): **15 suites, 197/197 passed**, 0 failed, 0 skipped.
  - `ztna-decision-ledger-concurrency`, 4 processes × 400 decisions × 2 repetitions: 400 rows, 400 ledger entries, 0 duplicated keys, 0 orphans, 0 rows without a ledger entry.
  - Earlier evidence on byte-identical content (the 3 full runs, the race scenarios and the kill/recovery runs in `ledger-concurrency-remediation.md` §8) is CARRIED_FORWARD with fingerprint `6b1a81ad…` for the hook file. The concurrency suite itself was re-run here.
  - Evidence: `docs/ztna/evidence/production-assurance/regression/final_L8.txt`.
- **Limit:** `EnterpriseAuditService.ts` is imported by 47 server modules across programmes.
  - The hook is an optional second parameter, and the existing branch is unchanged.
  - Outside ZTNA, only `platform-audit-ledger` (5/5) exercises it here. Other programmes' suites were not run against L8.

## 3. Superseded sections

| Earlier section | Now |
|:--|:--|
| §1 Executive summary: "still open in the repository because the fix needs a 27-line hook in the platform audit service" | The hook is now part of Item 7's delta. Z7P-F-11 is **fixed in the delta**, and stays open in the repository until the delta is applied and re-verified on the production driver and runtime. |
| §5 / `ledger-concurrency-remediation.md` header and §9: status BLOCKED_BY_EXTERNAL_OWNERSHIP | **FIXED_NOT_FULLY_VERIFIED.** Verified LOCAL on the tested engine and topology (effectively once per logical key; SQLite `node:sqlite`, single host, several processes). Remaining gaps: not applied to the repository; not run on better-sqlite3 or the pinned Node 22 runtime (ADR-007); other programmes' suites not run against the changed audit service. |
| §11 "Delta only (no platform hook): 195/197" | Superseded: the delta now contains the hook. The delta alone gives 197/197. |
| §12 Source changes: delta `5abfc40b…` plus isolated platform patch `8b4f1db7…` | Delta `859df74a…` (14 files), the only Item 7 artifact. ZTNA-020 v2 `50b16235…` remains isolated (other team). |
| §13 Z7P-F-11 / 11b owner "audit-service owner (apply hook)" | Owner: Item 7. Action: apply the delta. |
| §16 dependency "apply the audit-service hook, or designate the ledger owner" | Closed by the answer in §1 |
| §17 prerequisite 1 | "Apply the Item 7 delta `859df74a…` and re-run `ztna-decision-ledger-concurrency` on the production driver and runtime." |

## 4. Unchanged conclusions

The outcome is still **D – NOT ACCEPTED**, and the recommendation is still **NOT_RECOMMENDED**. Open items in the executed scope:

| Item | Status |
|:--|:--|
| Z7P-F-01 (P0 suspected; mechanism reproduced) | Open |
| Z7P-F-02 (P1) | Open |
| Z7P-F-05 (P1) | Open |
| Z7P-F-11 | Open in the repository until the delta is applied |
| ZTNA-020 | Not integrated (other team) |
| ASA-02 (development trust in a production build) | Release criterion hit |
| AIG-DEC-007 | Pending |

## 5. Protection controls (at REV2)

| Control | Value |
|:--|:--|
| `data/skanda.sqlite` | `bb650343…`, identical |
| WAL | `c5781bb7…`, identical |
| Other team's staged set | `6daf263e…`, identical |
| Repository `EnterpriseAuditService.ts` | `89726e19…` (unchanged; the delta is not applied) |
| Contested files touched | NONE |

## Status lines (delta)

```
ZTNA-PA-RESULT: D
LEDGER_CONCURRENCY: Z7P-F-11 FIXED_NOT_FULLY_VERIFIED (in Item 7 delta 859df74a…, not applied); L8 re-run: 400/400/0 dup/0 orphan/0 rows-without-ledger ×2; scope SQLite node:sqlite EXPERIMENTAL, Node v26.13.0, single host, multi-process
SOURCE_CHANGES: delta L3→L8 859df74a… (14 files incl. server/services/EnterpriseAuditService.ts 89726e19…→6b1a81ad…), not applied; ZTNA-020 v2 50b16235… isolated
CONTESTED_FILES_TOUCHED: NONE
RELEASE_RECOMMENDATION: NOT_RECOMMENDED
PRODUCTION_READINESS: NOT_DECLARED
INDEPENDENCE: AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION
```
