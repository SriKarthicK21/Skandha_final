# SKANDA-LANDING-SSG-005 — Gate S0 Baseline & Input Verification Report

| Control Field | Value |
|---|---|
| **Programme ID** | `SKANDA-LANDING-SSG-005` (`directive v2.0`, Candidate: `PATCH-B1`) |
| **Version** | `1.0` |
| **Date & Time (IST)** | `2026-12-02T14:51:30+05:30` (`2026-12-02T09:21:30Z` UTC) |
| **Gate G0 Result** | **`PASS`** *(All 42 SSG-003/SSG-004 inputs bit-identical; zero concurrency conflict)* |
| **Evidence References** | `evidence/s0_baseline_summary.json`, `evidence/s0_git_status_v2.txt`, `evidence/s0_dist_manifest.json` |

> **Label Legend:** **`[FACT]`** Verified from filesystem, SHA-256 digests & git output.

---

## 1. Input Integrity & Patch Checksum Recalculation (§2) (`[FACT]`)

- **SSG-003 & SSG-004 Immutability Verification:** Checked **`42 / 42`** files across `docs/landing/ssg-003/` (`21` files) and `docs/landing/ssg-004/` (`21` files, including `SKANDA_SSG004_EVIDENCE_INDEX.md`) against recorded digests (`allInputsMatch = true`, zero tampering).
- **Four Candidate Patches Recalculated (`patchesMatch = true`, zero edits):**
  - `PATCH-A1` (`docs/landing/ssg-004/patches/PATCH-A1.patch`): `952` B \| `73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f` (*untouched*)
  - `PATCH-A2` (`docs/landing/ssg-004/patches/PATCH-A2.patch`): `945` B \| `cc158f2ffe425ed5983281ee58513e7ce8a9177650de58c1654fd6df78257646` (*untouched*)
  - **`PATCH-B1`** (`docs/landing/ssg-004/patches/PATCH-B1.patch`): **`727` B \| `c29a047ac48b5f8b0db16e72e2871f182321a66b7b0c5015a03b6fdbf1a4b7a9`** (*target candidate — matches expected*)
  - `PATCH-BA1` (`docs/landing/ssg-004/patches/PATCH-BA1.patch`): `1,024` B \| `2fc92cfe43f0ace50a9ae12fa8665a50af9d8a1bc75129af679740de8e773077` (*untouched*)

---

## 2. Gate S0 Baseline & Concurrency State (`[FACT]`)

- **Git State:** Branch `ai-guardian/gate-3b`, `HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`156` modified/staged v2 lines, `285` untracked lines; `addedSinceSsg004 = []` outside new `docs/landing/ssg-005/`).
- **Landing Source Hashes (Unchanged vs SSG-004):**
  - `src/components/landing/landingContent.ts`: `9dfb9729a9593da48d0fed93c0ad6e2b135f908fd598b20e771f0c262299bc2d` (`21,673` B)
  - `src/components/landing/LandingPage.tsx`: `4c13f80fda2760ede2e5bfa91cca32ad7eda31cd5ba3db1307b14bd31ef094af` (`19,695` B)
  - `src/components/landing/LandingFooter.tsx`: `22af6806ab0c02c3ee53c516ca7764d49e05fb6b3e6a05d60d76df2ed611bfdb` (`3,470` B)
  - `src/components/landing/landingTokens.ts`: `71f700d8eebc8cf29591174580b62fdce4f4da410444f77dceeabe6bce1f53a5` (`3,337` B)
- **`dist/` Manifest & Git Tracking Check:** `220` files (`evidence/s0_dist_manifest.json`), `git ls-files dist` = `0` (`dist/` is **untracked and gitignored** per `.gitignore:3`).
- **Processes & Port 3000 Ownership:** Zero background agent tasks running (`manage_task list` = none); `.git/index.lock = false`; `SKD-AIG-EXEC-002` paused at `CHK-EXEC002-R0`. Historical port `3000` task log (`task-18010.log`) previously served static `dist/` (`task-18010` shows `CLEARED`, and host process PID/command outside sandbox cannot be inspected inside sandbox).
- **Gate S0 Outcome:** **`PASS` (`G0`)**.
