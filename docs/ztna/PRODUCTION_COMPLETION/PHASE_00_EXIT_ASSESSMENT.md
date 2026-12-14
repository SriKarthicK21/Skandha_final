# PHASE 0: Exit Assessment

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-27.
- **Rules:** the exit rules of the Final Evidence Closure (v3) directive §9 are applied mechanically.

```
PHASE_0_DECISION: PHASE_0_PARTIALLY_COMPLETE
```

## 1. Exit rules applied

| Rule | Condition | Met? | Evidence |
|:--|:--|:-:|:--|
| COMPLETE | Layer U attributed to an owner | **No** | Ownership register REV2, G16 |
| COMPLETE | Every baseline ran in CURRENT and HEAD | **Partly.** 3× each, but HEAD used CURRENT's `node_modules` minus `22` (`npm ci` NOT_EXECUTED: offline `ENOTCACHED`, network not authorized). 72 of 94 suites do not exist at HEAD. PostgreSQL suites NOT_EXECUTED. | Test report §1, §3 |
| COMPLETE | TypeScript delta fully classified | **Yes:** 144 / 78 / 2 by delta class; ownership classes assigned (163 UNCLASSIFIED among them) | Test report §6 |
| COMPLETE | Database isolation proven by probe **and** file handles | **No.** Probe: yes (0 alerts, neutrality verified). File-handle sampling: NOT_EXECUTED. | Integrity report §1 |
| COMPLETE | All six patches at least L2 | **Yes on CURRENT** (all at L4). At HEAD, D, E and V2 fail L1. | Test report §7 |
| COMPLETE | Integrity fully VERIFIED | **Verified except for external activity** (explained, owners not established) | Integrity report |
| BLOCKED | Unexplained integrity discrepancy | **No.** All changes are timestamped and external. | Integrity report §2 |
| BLOCKED | Any open of a real-repository database path | **No** (probe: 0 alerts; pre-v3 hash reads disclosed) | Integrity report §1 |
| BLOCKED | Secret leakage | **No** (all `grep` exit 1) | `SECRET_CHECK_EXPORT_REV2.txt` |
| BLOCKED | Baseline cannot be reconciled | **No:** reconciled entry by entry | Repository baseline REV2 §3 |
| PARTIALLY_COMPLETE | Every gap documented; open blockers are owner decisions or external dependencies only | **Yes** (§3) | — |

## 2. Item classification

| # | Item | Classification | Evidence |
|:-:|:--|:--|:--|
| 1 | Recorded baseline and state capture | VERIFIED | Repository baseline REV2 §1–2 |
| 2 | Reconciliation with the baseline | VERIFIED (external changes attributed by timestamp) | `v3/recon_exit.tsv`; integrity report §2 |
| 3 | `src/index.css` Layer Z | VERIFIED (owner ZTNA); GOV-CSS-01 OWNER_APPROVAL_REQUIRED | Conflict register F1 |
| 4 | `src/index.css` Layer U | **OWNER_APPROVAL_REQUIRED** (owner not established; blocking) | Conflict register F1 |
| 5 | CURRENT baselines ×3 | VERIFIED | Test report §3 |
| 6 | HEAD baselines ×3 | PARTIALLY_VERIFIED (dependency approximation; 72 suites absent) | Test report §1 |
| 7 | PostgreSQL suites (migration 013 and others) | EXTERNAL_DEPENDENCY (NOT_EXECUTED) | Test report §3 |
| 8 | Browser UI suites (`*.ui.cjs`) | BLOCKED (not authorized) | Test report §2 |
| 9 | UI failure classification | VERIFIED | Test report §4 |
| 10 | `security-architecture-v2` cause | VERIFIED (TEST_INFRASTRUCTURE; 12/12 under `node --test`) | Test report §4 |
| 11 | "41/42", "222", "216", "214", "9/96" traced | VERIFIED | Test report §5 |
| 12 | TypeScript delta | VERIFIED | Test report §6 |
| 13 | Database isolation, in-process probe | VERIFIED | Integrity report §1 |
| 14 | Database isolation, file handles | BLOCKED (platform; process inspection not authorized) | Integrity report §1 |
| 15 | Real database metadata | VERIFIED (unchanged during v3) | Integrity report §1 |
| 16 | Generated secrets (ASA-02) | VERIFIED (PRE_EXISTING, IGNORED, LOCAL; no leakage; no copies) | Architecture REV2 PF-23 |
| 17 | Start-up DDL per mode | PARTIALLY_VERIFIED (development modes VBE; production mode BLOCKED) | Conflict register §A |
| 18 | Guard vs ADR-010 | VERIFIED (conflict); OWNER_APPROVAL_REQUIRED (decision) | Conflict register §C |
| 19 | Migration ownership | PARTIALLY_VERIFIED; OWNER_APPROVAL_REQUIRED | Architecture REV2 §3 |
| 20 | Patch matrix CURRENT L1–L4 | VERIFIED | Test report §7 |
| 21 | Patch matrix HEAD | VERIFIED (A, B, C pass L4; D, E, V2 fail L1 with reasons) | Test report §7 |
| 22 | Patch approval records (Phase 0) | OWNER_APPROVAL_REQUIRED (ABSENT) | Ownership REV2 §3 |
| 23 | TEST-SAFETY-01 | VERIFIED (finding); OWNER_APPROVAL_REQUIRED | Conflict register F3 |
| 24 | Webhook end-to-end | VERIFIED (16/20 → 20/20) | Test report §7 |
| 25 | Final integrity | VERIFIED (with documented external activity) | Integrity report |
| 26 | P0 NDA key (L9-C-01) | OWNER_APPROVAL_REQUIRED + EXTERNAL_DEPENDENCY (KMS) | Architecture PF-01 |
| 27 | GA gates G1 / G2 | EXTERNAL_DEPENDENCY | Conflict register §C |

## 3. Open blockers (owner decisions and external dependencies only)

**Owner decisions:**

- owner of `src/index.css` Layer U and the other 8 external edits;
- ASA-02 / platform authentication owner;
- Trust Centre M35 owner and platform security owner (P0);
- platform database owner (start-up DDL, driver, migration numbering);
- audit-service owner;
- webhook-service owner;
- ADR-010 disposition;
- TEST-SAFETY-01 owners;
- the `package.json` owner (DEP-22, test scripts);
- risk owners and a release authority.

**External dependencies:**

- PostgreSQL;
- npm registry access (HEAD `npm ci`);
- process-inspection permission;
- browser permission;
- KMS;
- WORM storage;
- an independent reviewer.

## 4. Attempt ledger (all runs, including failures and repeats)

| # | Directive | Attempt | Outcome |
|:-:|:--|:--|:--|
| 1 | v1 | Phase 0 baselines (34 files ×3), `tsc`, build in `p0copy` | Completed; later found incomplete (nested groups missed); corrected in REV2 |
| 2 | v2 | Entry state capture and reconciliation | Completed; found the `src/index.css` change and the external development server |
| 3 | v2 | Fresh disposable copy (`fcopy`); smoke run (3 files) | Completed |
| 4 | v2 | Master pipeline, attempt 1 | **Stopped** at baseline run 1: a WAL change inside the smoke-test window prompted a vitest network check. No network calls were found in the UI test import graph. Per-file real-database proxy added. |
| 5 | v2 | Master pipeline, attempt 2: baselines ×3, `tsc`, build | Completed (42 entries, 41 exit 0, ×3 identical; `tsc` 222; build exit 0) |
| 6 | v2 | HEAD vitest | **Failed:** `node_modules` junction not created (`cmd mklink` argument error); switched to PowerShell junctions |
| 7 | v2 | `master2` (HEAD vitest, L9C snapshot ×3, patches A–B) | Partial; **stopped** on receipt of v3, because its runner hashed the real database, which v3 forbids |
| 8 | v3 | `src/index.css` attribution (four snapshots) | Completed |
| 9 | v3 | HEAD `npm ci --offline` | **Failed:** `ENOTCACHED` (`yauzl`); fallback documented |
| 10 | v3 | Environment preparation (CURRENT and HEAD) | Completed |
| 11 | v3 | `master3`, attempt 1 | **Stopped:** the probe passed an explicit `undefined` options argument to `node:sqlite` and changed test behaviour (schema guard 10/12). Fixed to forward only given arguments; neutrality run added. |
| 12 | v3 | `master3`, attempt 2 | Completed: CURRENT ×3, probe-off ×1, HEAD ×3, `node --test` info run, `tsc` ×2, patch matrix CURRENT and HEAD, startup traces |
| 13 | v3 | Webhook end-to-end | **Aborted** by its own path guard (old harness path form); fixed substitution; rerun completed |
| 14 | v3 | Evidence export | Completed. The startup probe summary failed (different folder layout) and was written separately. The export's secret-check exit codes were wrong (script bug) and are superseded by `_REV2`. |
| 15 | v3 | Secret checks; final capture | Completed |

**Deviation (recorded):** while identifying external processes, an IDE's local CSRF token appeared in this executor's tool output, because the command-line redaction was incomplete. It was not written to any file or document.

## 5. Pending approvals, external dependencies, assumptions, residual risk

See §3.

**Assumptions:** INF attributions as marked in the other documents.

**Residual risk:** the shared checkout and the real database are being changed by concurrent sessions.
