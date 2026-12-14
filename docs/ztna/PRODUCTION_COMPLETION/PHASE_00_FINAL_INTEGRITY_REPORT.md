# PHASE 0: Final Integrity Report

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Compared:** the recorded Phase 0 baseline (2026-11-27 11:44 IST, `evidence/phase0/PHASE0_ENTRY_INVENTORY.tsv`, `72526394…`) against the final capture (2026-11-27 16:21:57 IST).
- **Final-capture evidence:** `scratchpad/v3/state_final.json`, `entries_final.tsv`, `recon_final.tsv` and `fp_real_final.txt`. Their content is summarised here; the v3 exit capture at 16:08 is in `closure/v3/`.

Captured after this report, so not part of the final capture: this file, `PHASE_00_EXIT_ASSESSMENT.md` and `closure/EVIDENCE_INDEX_REV2.tsv`.

## 1. Verification results

| Check | Result | Evidence |
|:--|:--|:--|
| Staged set byte-identical | **VERIFIED.** `git diff --cached --binary` SHA-256 `6daf263e169e2e33e26d782eee9fe525d7c87c0e7150bb0abbba75adb39432db` at baseline, v2 entry, v3 exit and final. Entry list identical (same 9 name-status lines). | `v2/state_entry.json`, `v3/state_exit.json` |
| Unstaged and untracked entries preserved | **VERIFIED with external changes.** 1,559 entries unchanged by per-file hash. 5 changed and 4 newly modified tracked files: **EXTERNAL_CONCURRENT_ACTIVITY** (§2). 0 removed. | `v3/recon_exit.tsv`; final reconciliation |
| No contested source file modified by this session | **VERIFIED.** This session wrote only under `docs/ztna/PRODUCTION_COMPLETION/` (§3) and scratch. The 9 externally changed files are not attributable to this session (§2). | Reconciliation; command record |
| No test file modified | **VERIFIED.** No `tests/` entry changed between baseline and final. | Reconciliation |
| No patch applied to the real tree | **VERIFIED.** Every patch ran only in `scratchpad/pc*`. The real fingerprint `d4489cf6…` equals the CURRENT copy, which never had a patch. Staged set unchanged. | `v3/fp_real_cur3time.txt` = `fp_real_final.txt` |
| No real-repository database file opened | **VERIFIED for SQLite opens in executed processes:** the probe saw about 4,500 processes across 29 runner labels plus the startup traces and webhook end-to-end runs, with **0 alerts** (`v3/runs/*/probe_summary.tsv`; probe neutrality VBE). **Limitations:** (1) OS file-handle sampling NOT_EXECUTED (Windows has no `/proc`; process inspection not authorized). (2) The probe sees SQLite opens, not plain file reads or copies, so TEST-SAFETY-01-style copies are covered only because every process ran with a disposable working directory, as their ENOENT errors on disposable paths show. (3) **Before v3** (v1/v2 directives), the real database files were *read to hash them*; never opened with SQLite. That does not happen under v3. | As stated |
| Real database metadata (v3: metadata only) | **Unchanged during the whole v3 session:** main 5,804,032 B @ 2026-11-26 16:28:06; WAL 642,752 B @ 2026-11-27 12:50:42; `-shm` 32,768 B @ 2026-11-27 12:01:34 (IST). Earlier WAL/`-shm` changes (12:01–12:50) occurred while the external development server PID 31164 held the database: **EXTERNAL_CONCURRENT_ACTIVITY.** Access itself cannot be proven or disproven from metadata. | `master3.log` start/end; final capture |
| No build artifacts written to the real tree by this session | **VERIFIED for this session.** All builds ran in disposable copies with private `node_modules`. The real `dist/` changed (218 files: listing `a97b33ef…` → `4877d407…`) through **external rebuilds at 12:12 and 12:40 IST**, the latter matching the real `node_modules/.vite-temp` mtime 12:40:14. | `v2/dist_entry.txt`, `v3/dist_exit.txt` |
| Real `node_modules` unchanged | **VERIFIED by proxy:** top-level listing hash `dcc53e86…` and 15 sampled file hashes identical from v2 entry to final. `.vite-temp` mtime changed externally (12:11:55, 12:40:14 IST). | `v2/state_entry.json`, `v3/state_final.json` |
| No secret exported | **VERIFIED:** `grep -rqF -f <secret>` exit **1** (no match) for all 11 secret files (real plus 10 disposable) against all evidence, deliverables and build outputs; secret-pattern scan 0 files. The first export check printed wrong exit codes (script bug); it is superseded by `SECRET_CHECK_EXPORT_REV2.txt`. | `v3/secret_checks.out`, `closure/SECRET_CHECK_EXPORT_REV2.txt` |
| No existing document overwritten | **VERIFIED.** All deliverables are new files or `_REV2`. Originals unchanged: `PHASE_00_REPOSITORY_BASELINE.md` `7b5e2a09…`, `…OWNERSHIP_AND_AUTHORIZATION_REGISTER.md` `4eca2a84…`, `…ARCHITECTURE_GOVERNANCE_FINDINGS.md` `7623cfde…`. | §3 |

## 2. External concurrent activity (not this session)

| Time (IST) | Change |
|:--|:--|
| 12:01:27 | Development server started from the real tree by another process tree (Antigravity IDE → `powershell` → `node … tsx server.ts`, PID 31164, port 3000); still running at exit |
| 12:01:34 | `data/skanda.sqlite-shm` touched |
| 12:11:52 | `src/index.css` edited (Layer U, 235 added lines) |
| 12:12 | Real `dist/` rebuilt |
| 12:23:59 → 12:50:42 | WAL writes (5 observed during v2 test windows, including during tests that open no SQLite database) |
| 12:29:27 | `src/index.css` edited again (Layer U, 73 lines) |
| 12:29:34–12:30:09 | `LandingPage.tsx`, `landingTokens.ts`, `ScopePageHeader.tsx`, `PoliciesModule.tsx`, `LoginPage.tsx`, `ProductPreviewFrame.tsx` |
| 12:39:32–12:39:51 | `PolicyImplementationRemediationHub.tsx`, `CommandPalette.tsx` |
| 12:40 | Real `dist/` rebuilt; `node_modules/.vite-temp` touched |

**Unexplained discrepancies: none.** Every change has a timestamp and a non-session source. Programme ownership of the edits is NOT_ESTABLISHED.

## 3. Documents created by this session (new files only)

**Deliverables:**

| File | SHA-256 (prefix) |
|:--|:--|
| `PHASE_00_REPOSITORY_BASELINE.md` (v1 run) | `7b5e2a09…` |
| `PHASE_00_OWNERSHIP_AND_AUTHORIZATION_REGISTER.md` (v2) | `4eca2a84…` |
| `PHASE_00_ARCHITECTURE_GOVERNANCE_FINDINGS.md` (v2) | `7623cfde…` |
| v3 deliverables | Listed with hashes in the final response and in `closure/EVIDENCE_INDEX_REV2.tsv` |

**Evidence:**

- `evidence/phase0/`: 13 files (v1 run);
- `evidence/phase0/closure/`: 251 files plus the corrected secret check, the startup probe summary and `EVIDENCE_INDEX_REV2.tsv`.

## 4. Pending approvals, external dependencies, assumptions, residual risk

**Pending approvals:**

- owners of the external edits (Layer U and the 8 other files);
- coordination of the shared checkout.

**External dependencies:** process-inspection permission (file-handle sampling).

**Assumptions:** the timing-based attribution of external activity.

**Residual risk:** concurrent sessions keep writing to the shared checkout and the real database.
