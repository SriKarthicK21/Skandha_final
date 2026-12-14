# SKANDA-LANDING-SSG-004 — Gate 6 Build & Validation Plan

| Control Field | Value |
|---|---|
| **Execution ID** | `SKANDA-LANDING-SSG-004` (`directive v2.0`, Mode: `READ-ONLY / DOCUMENTATION ONLY`) |
| **Version** | `1.0` |
| **Date & Time (IST)** | `2026-12-02T14:36:30+05:30` |
| **Status** | **`PLAN_COMPLETE_UNEXECUTED`** *(Zero builds, tests, or `dist/` operations ran in SSG-004)* |
| **Evidence References** | `package.json`, `tests/ui/LandingAndLayout.test.tsx`, `server.ts:7276-7439`, `evidence/g0_dist_manifest.json` (`220` files), `docs/landing/ssg-003/SKANDA_LANDING_SSG_003_BUILD_VALIDATION.md` |
| **Reviewer Status** | `PENDING` |
| **Outstanding Dependencies** | Completed Gate 5 authorisation (`BUILD=YES`, `DIST_BACKUP=YES`, `DIST_OVERWRITE=YES`, server policy) |
| **What This Adds Over SSG-003** | Specifies the exact **8-step `E0 -> C0 -> P1 -> E1 -> Serve -> B0/C0/P1 -> Rollback`** execution protocol isolating patch effects (`C0 -> P1`) from unrelated uncommitted `ai-guardian/gate-3b` drift (`B0 -> C0`), built directly around verified `package.json` commands. |

> **Label Legend:** **`[FACT]`** Verified scripts, files & server config | **`[RECOMMENDATION]`** Validation runbook for future authorised Mode B execution.

---

## 1. Inspected Repository Tooling & Server Topology (`[FACT]`)

- **`package.json` Scripts (Existing — No Installs Allowed):**
  - TypeScript check: `"lint": "node --max-old-space-size=4096 ./node_modules/typescript/bin/tsc --noEmit"` *(verified in SSG-003 `s4_patch_apply_check.txt` & R0 `wt-root-tsc exit 0`; note no ESLint script exists).*
  - UI Component Tests: `"test:ui": "vitest run"` (`tests/ui/LandingAndLayout.test.tsx` checks `<h1>` count `= 1`, CTA buttons, and zero `%` stats — compatible with `15` cards).
  - Production Build: `"build"` (clears `node_modules/.vite`, runs `vite.js build`, bundles `server.ts` -> `dist/server.cjs`).
  - Serve / Preview: `"start": "node dist/server.cjs"` / `"preview": "vite preview"`.
- **Browser Tooling:** `node_modules/playwright` is **absent** (`false`). Future localhost verification requires pre-installed system Edge/Chromium CDP outside sandbox or documented human browser validation + SHA-256 exports.
- **`dist/` Serving Behaviour (`server.ts:7276-7439`):** Serves static `dist/` when `dist/index.html` exists and `--dev` / `VITE_DEV=true` are unset (`Cache-Control: no-cache` on HTML, `immutable` on `/assets`). Note earlier task log `task-18010.log` ran `tsx server.ts` serving `dist/` on `:3000`; host PID/owner must be re-identified outside sandbox prior to any authorised restart.

---

## 2. Exact Future Mode B Execution Sequence (§8) (`[RECOMMENDATION]`)

1. **Pre-Flight Gate Check:** Re-verify `HEAD` (`eaa2b34d`), `landingContent.ts` preimage SHA-256 (`9dfb9729…bc2d`), approved patch SHA-256, `VALID UNTIL` timestamp, `.git/index.lock = false`, and zero concurrent edits (`SKD-AIG-EXEC-002` idle).
2. **Pre-Change Backups & Baseline Error Set (`E0`):**
   - Save unmodified `src/components/landing/landingContent.ts` to backup with SHA-256.
   - Archive all `220` files in `dist/` to `docs/landing/ssg-004/backup/dist-<timestamp>/` with manifest (matching `g0_dist_manifest.json`).
   - Run `npm run lint` (`tsc --noEmit`) and `npm run test:ui` **without** the patch -> record exact baseline `E0`.
3. **Control Build (`C0`):** Run `npm run build` **without** the patch (using backup above for `B0`), record `C0` manifest, and capture `C0` screenshots across `375`, `768`, `1280`, `1920` px (light/dark). Isolates unrelated dirty-tree UI drift (`B0 -> C0`).
4. **Apply Patch:** Run `git --no-optional-locks apply <approved.patch>`. Capture exact diff between pre-copy and modified `landingContent.ts` as `APPLIED_CHANGE.patch` and confirm SHA-256 matches approved patch `1:1`; confirm zero other files modified.
5. **Patched Build (`P1`) & Technical Checks (`E1`):**
   - Run `npm run lint`, `npm run test:ui`, and `npm run build` (`P1`). Verify `E1` adds `0` errors over `E0`.
   - Catalogue assertions (`15` cards, `ISO-27001..CSA-STAR` unchanged order, `1` `ISO/IEC 26585` card right after `CSA-STAR`, `0` duplicates, `0` broken imports, clean security scan of diff). Record `P1` `dist/` manifest.
6. **Serve Verification (`:3000`):** Identify `:3000` listener (restart only if `SERVER_RESTART=YES` and same owner/service). Confirm served HTML references exact `P1` asset hashes (not old `dist/` backup) and served JS contains approved entry text.
7. **Visual & Accessibility Regression (`B0 / C0 / P1`):** Capture `P1` at `375`, `768`, `1280`, `1920` px (light/dark, catalogue + full page). Verify `C0 -> P1` diff is **strictly** the new card after `CSA-STAR`, `0` horizontal overflow, `0` new console errors/warnings, contrast `>= 4.5:1`, keyboard focus visible, and non-colour status indicators.
8. **Rollback Trigger:** On any failure in steps 4–7, run `git --no-optional-locks apply -R APPLIED_CHANGE.patch`, confirm `landingContent.ts` SHA-256 equals `9dfb9729…bc2d`, restore `dist/` backup, verify manifest & served assets, and set `ROLLED_BACK`.
