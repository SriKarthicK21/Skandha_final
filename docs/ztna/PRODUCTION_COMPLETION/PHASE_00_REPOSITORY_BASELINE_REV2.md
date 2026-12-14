# PHASE 0: Repository Baseline, REV2

> **Supersession:** this revision supersedes `PHASE_00_REPOSITORY_BASELINE.md` (SHA-256 `7b5e2a09d50e4dab…`, written 2026-11-27 12:09 IST). The original is unchanged. Corrections to it are listed in §5.

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Directives:** Phase 0 Finalization (v2) and Final Evidence Closure (v3).
- **Evidence root:** `evidence/phase0/closure/` (index `EVIDENCE_INDEX.tsv`).

**Tags:**

| Tag | Meaning |
|:--|:--|
| VBE | VERIFIED_BY_EXECUTION |
| VBI | VERIFIED_BY_INSPECTION |
| INF | Inferred |
| NF | NOT_FOUND |

## 1. Recorded baseline (the anchor)

| Item | Value |
|:--|:--|
| Record | `PHASE_00_REPOSITORY_BASELINE.md` (`7b5e2a09…`) plus `evidence/phase0/PHASE0_ENTRY_INVENTORY.tsv` (`72526394…`; captured 2026-11-27 11:44 IST; 1,564 entries with per-file SHA-256; 13 sensitive paths by path only) |
| Branch / HEAD | `ai-guardian/gate-3b` @ `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| Staged | 9 entries; set hash `6daf263e169e2e33e26d782eee9fe525d7c87c0e7150bb0abbba75adb39432db` |
| Unstaged / untracked | 96 / 1,459 |
| Code fingerprint | `07c431de…` (`fp.sh`: SHA-256 of sorted per-file hashes of `package.json`, `server.ts`, `server/`, `src/`, `tests/`) |

## 2. Current state (VBE)

| Capture | Time (IST) | Staged | Unstaged | Untracked | Staged hash | Code fingerprint | File |
|:--|:--|:-:|:-:|:-:|:--|:--|:--|
| v2 entry | 12:14 | 9 | 96 | 1,472 | `6daf263e…` | `c5330347…` | `v2/state_entry.json` (`0152d38d…`) |
| v3 CURRENT copy | ≈ 13:30 | — | — | — | — | `d4489cf6…` | `v3/fp_real_cur3time.txt` |
| v3 exit | 16:08 | 9 | 100 | 1,474 | `6daf263e…` | — | `v3/state_exit.json` (`11b5bce8…`) |

The final integrity capture, after all documents, is in `PHASE_00_FINAL_INTEGRITY_REPORT.md`.

**Real database** (v3: metadata only, content never read):

| File | Size | mtime (IST) |
|:--|:--|:--|
| `data/skanda.sqlite` | 5,804,032 B | 2026-11-26 16:28:06 |
| `-wal` | 642,752 B | 2026-11-27 12:50:42 |
| `-shm` | 32,768 B | 2026-11-27 12:01:34 |

These values are unchanged from the v3 pipeline start (13:37 IST) to the end of the session. Earlier, under the v1/v2 directives (which required hashing), the files were **read to hash them** at 11:44, 11:59, 12:08, 12:14 and per test file in v2 runs. They were never opened with SQLite. The v3 rule forbids such reads; none occurred after v3 was received.

## 3. Reconciliation with the recorded baseline (`v3/recon_exit.tsv`, `5fd8e61f…`)

| Status | Count | Attribution |
|:--|:-:|:--|
| UNCHANGED | 1,559 | — |
| CHANGED | 5 | **EXTERNAL_CONCURRENT_ACTIVITY** (not this executor): `src/index.css` (12:11:52 and 12:29:27), `LandingPage.tsx` (12:29:34), `landingTokens.ts` (12:29:39, untracked), `ProductPreviewFrame.tsx` (12:30:09, untracked), `LoginPage.tsx` (12:30:04) |
| ADDED, tracked files newly modified | 4 | EXTERNAL_CONCURRENT_ACTIVITY: `ScopePageHeader.tsx` (12:29:43), `PoliciesModule.tsx` (12:29:48), `PolicyImplementationRemediationHub.tsx` (12:39:32), `CommandPalette.tsx` (12:39:51) |
| ADDED, new files | 15 at the v3 exit capture, more after it | **This executor:** documents and evidence under `docs/ztna/PRODUCTION_COMPLETION/` only (list in the integrity report) |
| REMOVED | 0 | — |

**Attribution evidence for external activity:**

- No executor command wrote outside `docs/ztna/PRODUCTION_COMPLETION/` and the scratch directory.
- A development server and build in the real tree were run by another process tree: Antigravity IDE language server → `powershell` → `node … tsx server.ts`, PID 31164, started 12:01:27, port 3000. Real `dist/` rebuilds at 12:12 and 12:40 match the real `node_modules/.vite-temp` mtime 12:40:14.
- The edits are time-clustered with landing-transformation files.

Programme ownership of these edits is **NOT_ESTABLISHED**.

**Earlier ZTNA write-backs** (in-session authorizations, quoted in the ownership register):

- the L8 delta ("Apply it", 2026-11-25/26);
- the L9B guard ("Apply the guard", 2026-11-26);
- the L9C record copy ("Copy records in", 2026-11-26 ≈ 16:19);
- the `docs/ztna/P1_I7_PROD/` records (P1 item 7).

## 4. `src/index.css` attribution (v3 §1; detail in the conflict register F1)

| Lead | Re-verification |
|:--|:--|
| (a) +371 / −311 vs HEAD | VBE: `git diff --stat` 371 insertions, 311 deletions. Diff stored as `v3/css/index.css.diff_vs_HEAD.patch` (`65601ca6…`). Current file: SHA-256 `cea4dc95…`, 235,563 B, mtime 2026-11-27 12:29:27 IST (06:59:27 UTC). `git status`: ` M`. Commits touching it: `2de8295` (2026-11-13), `4be8d30` (2026-11-12). |
| (b) 15 `__dark_surface_scope` rules match the port copy | VBE: 15 in the current file, 15 in `scratch/ztna-port-x/src/index.css` (`f753eea0…`), 0 at HEAD. The scope lines are byte-identical. |
| (c) Differs from the port copy; later edit adds `:not(.dark-surface *)` exclusions | VBE: 325 added lines are not in the port. 235 arrived with the 12:11 edit and 73 with the 12:29 edit, compared against the copy captured at 12:22 (`77e478f5…`); 17 were present at the 11:44 baseline (`4a5a5c5c…`). |

| Layer | Owner | Status |
|:--|:--|:--|
| Z (45 lines) | ZTNA programme | Governance finding GOV-CSS-01 |
| U (325 lines) | OWNER_NOT_ESTABLISHED | **CONTESTED / PHASE_0_BLOCKING** |

**The baseline is not declared stable while Layer U is unattributed.**

## 5. Corrections to the original baseline record

1. **"`-shm` identical at 11:44:30, 11:59:16 and 12:08:11"** overstated the evidence. The 11:59 and 12:08 checks hashed only the main file and the WAL; `-shm` was checked only at 11:44.
2. **"`npm test` = 9 files"** missed the nested `npm run` groups (`test:tenant`, `test:control-mapping`, `test:ui`). The full inventory is 94 entries (test report §2).
3. **"No running server"** was true at 11:44. A server was started from the real tree at 12:01:27 by another process (§3).
4. Under the v3 rules, database content is no longer read (§2).

## 6. Pending approvals, external dependencies, assumptions, residual risk

**Pending approvals:**

- the owner of Layer U and of the other external edits;
- a platform-owner record for GOV-CSS-01.

**External dependencies:** none for the baseline itself.

**Assumptions:** the timing-based attribution leads in §3 (INF).

**Residual risk:** the shared checkout keeps changing under concurrent sessions, so any later baseline must be re-captured.
