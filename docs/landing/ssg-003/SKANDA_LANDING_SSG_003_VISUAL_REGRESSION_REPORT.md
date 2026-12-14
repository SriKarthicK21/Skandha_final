# SKANDA-LANDING-SSG-003 — Browser & Visual Regression Report

| Metadata Field | Value |
|---|---|
| **Programme ID** | `SKANDA-LANDING-SSG-003` |
| **Directive Version** | `v2.0` |
| **Timestamp (IST)** | `2026-12-02T13:25:00+05:30` (`2026-12-02T07:55:00Z` UTC) |
| **Baseline Git HEAD SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (branch: `ai-guardian/gate-3b`) |
| **Execution Mode** | **`MODE A — DOCUMENTATION ONLY`** *(Stopped cleanly after Stage S4)* |
| **Stage S6 / S9 Execution Status** | **Not executed — Mode B prohibited until S2 (`SOURCE_VERIFIED`), S3 (`APPROVED`), and Section 3 Authorisation Block are complete** |
| **Section 10 Statuses Reached** | `APPROVAL_PENDING` *(`BROWSER_VERIFIED` NOT reached)* |

> **Evidence Labels Used in This Document:**
> - **`[FACT]`** — Directly observed from `LandingPage.tsx`, `landingTokens.ts`, `node_modules` check, and `screenshots/` directories.
> - **`[ASSUMPTION]`** — Expected verification behaviour in Mode B S6/S9.
> - **`[RECOMMENDATION]`** — Screenshot matrix and regression thresholds required when Mode B is authorised.

---

## 1. Execution Status & Tooling Findings (`[FACT]`)

- **Before/After Screenshots (`S6` / `S9`):** Not executed — stopped after S4 in Mode A (`docs/landing/ssg-003/screenshots/before/` and `docs/landing/ssg-003/screenshots/after/` exist and are empty).
- **Console Comparison & DOM Inspection:** Not executed — stopped after S4 in Mode A.
- **Browser Automation Tooling Check (`node_modules/playwright`):** `false` (`playwright` is **not** installed; Directive Section 9.1 & 9.4 prohibit installing packages). Mode B S9 must rely on pre-existing browser automation already available on the host (e.g., system Edge/Chromium CDP as used in `SSG-002`) or documented manual human verification across required viewports.

---

## 2. Mode A Accessibility & Theme Analysis of Target Area (`[FACT]`)

From `src/components/landing/LandingPage.tsx:48-53`, `:160-206`, and `src/components/landing/landingTokens.ts:12-46`:
- **Surface Theme Behaviour:** `LandingPage` renders inside `<div data-theme-surface="dark" className="dark-surface ... bg-[#070D1A] text-[#F8FAFC]">`. Framework cards render on `bg-[#0A1124]` with `border-[#1E2E4A]`.
- **Responsive Grid Behaviour:** `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` accommodates the 15th card (`ISO-26585`) cleanly without altering columns (`4` rows on `xl`: `4+4+4+3`).
- **Dual-Fact & Non-Colour Status Conveyance:** In Option 1, Skanda status renders explicitly as badge text (`"Under Development"`, `statusInDevBg` amber pill), and ISO publication status renders explicitly as text (`"ISO publication status: Published — November 2026."`) inside the card description.

---

## 3. Mandatory Mode B Regression Thresholds & Screenshot Matrix (`[RECOMMENDATION]`)

When Mode B is authorised (`S6` before & `S9` after):
- **Viewports & Modes:** `375px`, `768px`, `1280px`, and `1920px` (catalogue section + full page) across light and dark host contexts.
- **Blocking Acceptance Gates:**
  - `0` new TypeScript errors, `0` new console/runtime errors, `0` failed API calls.
  - `0` missing or reordered baseline cards (`ISO-27001` through `CSA-STAR`), `0` duplicates.
  - `0` horizontal overflow or clipped card text at any tested width.
  - Contrast ratio `>= 4.5:1` for title, description, category, and pill badge text.
  - Navigation and all sections outside `#frameworks` visually unchanged between S6 before and S9 after captures.
- **Outstanding Limitation Recorded:** Manual assistive-technology screen-reader verification cannot be automated in headless DOM checks and must be explicitly confirmed or recorded as a limitation in Mode B S9.

---

## Mode B Gate Execution Log — `2026-12-02T14:21:00+05:30` (S10 Not Executed — `STOPPED_AT_S5`)

- **`[FACT]`** Execution halted at Gate **S5** (`STOPPED_AT_S5`). Screenshot sets (`screenshots/B0/`, `screenshots/C0/`, `screenshots/P1/`), server port `:3000` bundle proof, console comparisons, and WCAG 2.2 AA contrast verification were **NOT** executed (`Mode A` retained; browser verification remains unverified). Note additionally that `playwright` is absent in `node_modules` (`false`) and sandboxed tools cannot reach host `localhost:3000`, so human or host-browser CDP execution will be required once `S5`–`S7A` clear.
