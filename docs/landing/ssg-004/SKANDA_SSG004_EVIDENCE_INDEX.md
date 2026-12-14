# SKANDA-LANDING-SSG-004 — Master Evidence Index & SSG-003 Immutability Audit

| Control Field | Value |
|---|---|
| **Execution ID** | `SKANDA-LANDING-SSG-004` (`directive v2.0`, Mode: `READ-ONLY / DOCUMENTATION ONLY`) |
| **Version** | `1.1` *(Re-verified `2026-12-02T15:11+05:30`)* |
| **Date & Time (IST)** | `2026-12-02T15:11:50+05:30` |
| **Status** | **`COMPLETE`** (`20` SSG-004 artefacts hashed; `21/21` SSG-003 files verified immutable) |
| **Evidence References** | All `docs/landing/ssg-004/**` files & `docs/landing/ssg-003/**` files listed below |
| **Reviewer Status** | `PENDING` *(Part of readiness pack)* |
| **Outstanding Dependencies** | `PE-1/2/3` human evidence capture into `evidence/human/` (`AR-01`), `APP-MKT-01`, `APP-LND-01`, Gate 5 signature |
| **What This Adds Over SSG-003** | Unified SHA-256 registry linking every G0–G6 artefact, all four prepared candidate patches (`A1`, `A2`, `B1`, `BA1`), modified working copies (`work/`), and formal byte-level immutability proof across all `21` files in `docs/landing/ssg-003/`. |

> **Label Legend:** **`[FACT]`** Verified filesystem paths, raw byte counts & SHA-256 digests.

---

## 1. SSG-004 Deliverable, Patch, Work & Evidence Registry (`[FACT]`)

| File Path | Size (Bytes) | Verified SHA-256 | Source / Purpose | Capture / Generation Method | Timestamp (UTC) |
|---|---|---|---|---|---|
| `docs/landing/ssg-004/SKANDA_SSG004_BASELINE_REPORT.md` | `4,678` | `7b617efe65bb13c5cab5c2b51762cd0de97fdf57e558219ff8936ba4fd800c36` | Deliverable #1 (G0 Baseline) | Authored + re-verified G0 captures | `2026-12-02T09:41:09Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_SOURCE_RECONCILIATION.md` | `4,638` | `8aebb711a18ea10a1581ce0520b3a80737f32b99ae65e3a37344770b4504ff1f` | Deliverable #2 (G1 Reconciliation) | Authored from SSG-003 ref + empty `evidence/human/` | `2026-12-02T09:41:13Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_HUMAN_EVIDENCE_CAPTURE_KIT.md` | `5,974` | `db28aa5f3a180cb02bf04f1bcc544a00d43b67e97f2b4f3912e853c624850686` | Deliverable #3 (`PE-1/2/3` Kit) | Governance SOP authoring | `2026-12-02T09:05:25Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_PRESENTATION_OPTIONS.md` | `8,079` | `c54b613c7191b8de7dde7da9a6bf45d41b846c0e477a39394897e21930c0d0c1` | Deliverable #4 (G2 Options & Field Map) | Inspected `landingContent.ts` & `LandingPage.tsx` | `2026-12-02T09:05:29Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_APPROVAL_REGISTER.md` | `4,470` | `e365a11b2e242bdc8bc0cde1e4f84bdc40b89daaa7bca58d3b2ae6357a89f931` | Deliverable #5 (G3 Register) | Authored cleanly (`PENDING`) | `2026-12-02T09:05:34Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_PATCH_DESIGN_REVIEW.md` | `8,263` | `392d74356ca98ec8be38302b44ac38c49bf37b40d282dc59095794146d2ed98a` | Deliverable #6 (G4 Patch Review) | Embedded verified unified diffs | `2026-12-02T09:06:23Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_CHANGE_AUTHORISATION.md` | `6,314` | `7a92557c2fe4fa99f51a978c911e3b35816968784166258cc0df420a6c5c03be` | Deliverable #7 (G5 Auth Package) | Hash-bound human templates (`NO` defaults) | `2026-12-02T09:06:28Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_BUILD_AND_VALIDATION_PLAN.md` | `5,095` | `08d6a91243a1c219d62a03a82ae2b6b81d16e62ad32deac1ac8c24c2c1b67a71` | Deliverable #8 (G6 Validation Plan) | Inspected `package.json`, Vitest & `server.ts` | `2026-12-02T09:06:33Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_FINAL_READINESS_DECISION.md` | `5,670` | `e06717260db5ef2b7a4fbcd4052452b11b50f3691bddbaaefb0d7307d82aed8f` | Deliverable #9 (§9 Decision Tokens) | Computed per §9 decision rules | `2026-12-02T09:41:20Z` |
| `docs/landing/ssg-004/patches/PATCH-A1.patch` | `952` | `73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f` | Exact copy of `SKANDA_LANDING_SSG_003_CANDIDATE.patch` | File copy + `git apply --check` (`exit 0`) | `2026-12-02T07:53:20Z` |
| `docs/landing/ssg-004/patches/PATCH-A2.patch` | `945` | `cc158f2ffe425ed5983281ee58513e7ce8a9177650de58c1654fd6df78257646` | Regenerated Option A (§4.3 exact split) | `git diff --no-index` + `--check` (`exit 0`) | `2026-12-02T09:04:17Z` |
| `docs/landing/ssg-004/patches/PATCH-B1.patch` | `727` | `c29a047ac48b5f8b0db16e72e2871f182321a66b7b0c5015a03b6fdbf1a4b7a9` | Conservative Option B (§4.4) | `git diff --no-index` + `--check` (`exit 0`) | `2026-12-02T09:04:18Z` |
| `docs/landing/ssg-004/patches/PATCH-BA1.patch` | `1,024` | `2fc92cfe43f0ace50a9ae12fa8665a50af9d8a1bc75129af679740de8e773077` | Incremental `B1 -> A2` upgrade diff | `git diff --no-index` + `--check` (`exit 0`) | `2026-12-02T09:04:18Z` |
| `docs/landing/ssg-004/work/option-a2/landingContent.ts` | `22,210` | `36fd26cbb1c10b0abddc1cc5fb1c7deace64cb4cc300c536aa7d294b5f3d1e79` | Option A2 full modified working copy | Copy of `landingContent.ts` + Option A2 entry | `2026-12-02T09:04:17Z` |
| `docs/landing/ssg-004/work/option-b/landingContent.ts` | `21,992` | `eddfed24f51e77570ecc4e9d444acb31765a7f5535f00de5eb759dd64716bb8c` | Option B full modified working copy | Copy of `landingContent.ts` + Option B entry | `2026-12-02T09:04:17Z` |
| `docs/landing/ssg-004/evidence/g0_baseline_summary.json` | `3,442` | `16a04febae7c084e61fb52a69dfe829a8d7b0a96c2a346e56381a6fcbb74168c` | G0 repository & concurrency summary | `ssg004_g0_and_patches.mjs` + re-check | `2026-12-02T09:41:02Z` |
| `docs/landing/ssg-004/evidence/g0_dist_manifest.json` | `47,495` | `d381f13299fd4a9aa7f8a9f3020a654801c4787298cc7539921d94138110bb4d` | `220` live `dist/` file hashes | Read-only filesystem walk + SHA-256 | `2026-12-02T09:04:17Z` |
| `docs/landing/ssg-004/evidence/g0_git_status_v1.txt` | `17,975` | `55713fdd4c780e06f8f86400957347f59ee4ff5b1d75447f66249c71906193fc` | `git status --porcelain` capture | `git --no-optional-locks` | `2026-12-02T09:04:16Z` |
| `docs/landing/ssg-004/evidence/g0_git_status_v2.txt` | `34,850` | `b6306188ac712ae696c7a7bd1cbfb3460bcc6620b7e177a9a7fe9d8b66a8d48e` | `git status --porcelain=v2` capture | `git --no-optional-locks` | `2026-12-02T09:04:16Z` |
| `docs/landing/ssg-004/evidence/g0_ssg003_hashes.json` | `4,716` | `6b5813e3b4f77e24d738b58380eab4a7eaeec4966579311590f283d62f0bb360` | Snapshot of `21` `ssg-003` hashes | Read-only hash walk | `2026-12-02T09:04:15Z` |
| `docs/landing/ssg-004/SKANDA_SSG004_EVIDENCE_INDEX.md` | *Self* | *This file* | Deliverable #10 (Master Index) | Generated after hashing `#1`–`#9` | `2026-12-02T09:41Z` |

---

## 2. `docs/landing/ssg-003/**` Hash-Verification Results (`21 / 21` Immutable — `[FACT]`)

Every file in `docs/landing/ssg-003/**` was re-hashed after SSG-004 authoring and matched `evidence/g0_ssg003_hashes.json` identically (`21/21 unchanged = true`):

| SSG-003 Path | Bytes | Verified SHA-256 | Match? |
|---|---|---|---|
| `docs/landing/ssg-003/ISO_26585_APPROVAL_REGISTER.md` | `6,938` | `781ab1fa3a585859b886f48b9678a985356b002c80e09af98bfb6f4792279eb0` | **TRUE** |
| `docs/landing/ssg-003/ISO_26585_SOURCE_RECONCILIATION.md` | `11,211` | `a70a8419e05ac82c47dcb8996cbbe5f5c6a2b47dc83220bfa2207873cec89858` | **TRUE** |
| `docs/landing/ssg-003/SKANDA_LANDING_SSG_003_BUILD_VALIDATION.md` | `4,348` | `34f2c3fc7e75f42523e78bd9a9c000e99d1a8647b98184e2a8e43c71776f29b0` | **TRUE** |
| `docs/landing/ssg-003/SKANDA_LANDING_SSG_003_FINAL_ACCEPTANCE.md` | `4,850` | `e789630e4e071684f8c84ce621239f84c719e20dcd7c6b5172af551e8e79fe32` | **TRUE** |
| `docs/landing/ssg-003/SKANDA_LANDING_SSG_003_IMPLEMENTATION_REPORT.md` | `7,708` | `9decddebed5273d2037295f9a85f15e20034eaeca418fb9adf29c538df8a75e0` | **TRUE** |
| `docs/landing/ssg-003/SKANDA_LANDING_SSG_003_PATCH_REVIEW.md` | `15,515` | `0909e504326d7fd1dc4f5bcd31cf20d42bcadc77ee556e1aa6d36ef93f17e310` | **TRUE** |
| `docs/landing/ssg-003/SKANDA_LANDING_SSG_003_VISUAL_REGRESSION_REPORT.md` | `4,358` | `fd0d5d05e1198cc613a0d05e7844fb46eebed2fde0d8435019c28583f1f29d9e` | **TRUE** |
| `docs/landing/ssg-003/evidence/SKANDA_LANDING_SSG_003_CANDIDATE.patch` | `952` | `73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f` | **TRUE** |
| `docs/landing/ssg-003/evidence/s1_dist_manifest.json` | `47,275` | `b091a1522193cabd4dc43ffc42f8a7f2c6f071938670e54623796cfc6a286785` | **TRUE** |
| `docs/landing/ssg-003/evidence/s1_git_diff_head.txt` | `6,119` | `dff57117c102897b2c44f6f3d5a1f914e2fc2f953366a011ec6fa016ec5b57ab` | **TRUE** |
| `docs/landing/ssg-003/evidence/s1_git_status.txt` | `17,925` | `44e33c56aeb5f39fef8409920dd33efcdff4483508af4d0a4ec2d0050cbe12c1` | **TRUE** |
| `docs/landing/ssg-003/evidence/s2_agent_fetch_attempt.txt` | `1,896` | `6f9e938edf96ab2f5853229ea3b90d9e24c7575194383c84e78e7b5f28f3ae69` | **TRUE** |
| `docs/landing/ssg-003/evidence/s2_iso_93532_headers_ssg002.txt` | `2,157` | `89ef2e23b9109c17137c6431e88984081e5b2bd005a131bc56549b49799dbe3a` | **TRUE** |
| `docs/landing/ssg-003/evidence/s2_iso_93532_page_ssg002.html` | `5,426` | `108c6b560b0e23419f75f5a7e979274e82ac777ef7dae84640df1f9cb0f30f9f` | **TRUE** |
| `docs/landing/ssg-003/evidence/s4_dependent_locations.txt` | `8,183` | `1a62c4a1bc903cdfaa66229c6584832173a814e1549a44ba520a9508956ad4e5` | **TRUE** |
| `docs/landing/ssg-003/evidence/s4_patch_apply_check.txt` | `17,789` | `5e525a3cd7588d01a5ff66262a5a1ac81b4f7959153474596dc08f81bdc5960c` | **TRUE** |
| `docs/landing/ssg-003/evidence/mode-b/s2_input_hashes.json` | `2,749` | `233f70e82b60db51fe71324ac650ff0a60ea3a4bbc5665a372e9c606df0764b1` | **TRUE** |
| `docs/landing/ssg-003/evidence/mode-b/s4b_git_status_v1.txt` | `17,975` | `55713fdd4c780e06f8f86400957347f59ee4ff5b1d75447f66249c71906193fc` | **TRUE** |
| `docs/landing/ssg-003/evidence/mode-b/s4b_git_status_v2.txt` | `34,850` | `b6306188ac712ae696c7a7bd1cbfb3460bcc6620b7e177a9a7fe9d8b66a8d48e` | **TRUE** |
| `docs/landing/ssg-003/evidence/mode-b/s4b_summary.json` | `1,795` | `cb726833fcb13846057e71d0943a5f9f38fd907fe07cf6a2b392c84b708f8b36` | **TRUE** |
| `docs/landing/ssg-003/evidence/mode-b/s5_source_verification.json` | `2,363` | `398c21898c6c6c73c97a8193144089eb151daa7ec47e971155bc558e7a452ab3` | **TRUE** |
