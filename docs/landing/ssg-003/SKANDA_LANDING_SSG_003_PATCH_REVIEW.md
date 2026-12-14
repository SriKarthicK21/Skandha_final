# SKANDA-LANDING-SSG-003 — Patch Reconciliation, Option Review & Rollback Plan

| Metadata Field | Value |
|---|---|
| **Programme ID** | `SKANDA-LANDING-SSG-003` |
| **Directive Version** | `v2.0` |
| **Timestamp (IST)** | `2026-12-02T13:24:30+05:30` (`2026-12-02T07:54:30Z` UTC) |
| **Baseline Git HEAD SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (branch: `ai-guardian/gate-3b`) |
| **Target File (`WT-only`)** | `src/components/landing/landingContent.ts` (`SHA-256: 9dfb9729a9593da48d0fed93c0ad6e2b135f908fd598b20e771f0c262299bc2d`) |
| **Candidate Minimal Patch** | `docs/landing/ssg-003/evidence/SKANDA_LANDING_SSG_003_CANDIDATE.patch` (`952` bytes, `SHA-256: 73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f`) |
| **Prior Patch Audited** | `SKANDA_LANDING_SSG_002.patch` (`39,671` bytes, `SHA-256: b70dca788b1171b973797b541f79c2b1f27f7224eebd4881b5fa3c3ea966abbb`) — **NOT recommended for direct use** (exceeds scope & holds stale standard wording) |
| **Mode & Status (Section 10)** | `MODE A — DOCUMENTATION ONLY` \| **`APPROVAL_PENDING`** *(Stop Gate Active: S2 `NOT_VERIFIABLE`, S3 all `PENDING`, Section 3 Authorisation Block blank)* |

> **Evidence Labels Used in This Document:**
> - **`[FACT]`** — Directly observed in repository files, git outputs, file checksums, or prior assurance manifests.
> - **`[ASSUMPTION]`** — Contingency condition (e.g. expecting `AR-01` to confirm `"Published — November 2026"` before Mode B).
> - **`[RECOMMENDATION]`** — Technical or accessibility recommendation for Landing Owner and Marketing/Legal review.

---

## 1. Baseline & Existing Catalogue Audit (Section 7.1)

### 1.1 Git & Working Tree Baseline (`[FACT]`)
- `HEAD`: `eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `ai-guardian/gate-3b`.
- Dirty working tree: `439` entries in `s1_git_status.txt` (`283` untracked `??` entries).
- Uncommitted landing changes relative to `HEAD`:
  - Tracked modified (`M`): `src/components/landing/LandingPage.tsx` (`SHA-256: 4c13f80fda2760ede2e5bfa91cca32ad7eda31cd5ba3db1307b14bd31ef094af`, Stage 2 landing transformation diff `28,615` bytes vs `HEAD`).
  - Untracked (`??`, WT-only): `docs/landing-transformation/`, `src/components/landing/LandingFooter.tsx`, `LandingHeader.tsx`, `LandingHero.tsx`, `ProductPreviewFrame.tsx`, `landingContent.ts` (`SHA-256: 9dfb9729a9593da48d0fed93c0ad6e2b135f908fd598b20e771f0c262299bc2d`), `landingTokens.ts`.
- **Important Git Baseline Observation (`[FACT]`):** Because `src/components/landing/landingContent.ts` is currently **untracked (`??`)** at `HEAD`, neither `SKANDA_LANDING_SSG_002.patch` nor `SKANDA_LANDING_SSG_003_CANDIDATE.patch` can be applied to bare `HEAD` without the untracked Stage 2 file already present on disk. Against the real working tree, both pass `git apply --check`.

### 1.2 Current `FrameworkItem` Schema & Ordered Entries (`[FACT]`)
From `src/components/landing/landingContent.ts:70-78` and `:248-379`:
- Interface `FrameworkItem`:
  - `code: string`
  - `title: string`
  - `category: string`
  - `description: string`
  - `status: 'AVAILABLE' | 'IN_DEVELOPMENT' | 'ROADMAP'`
  - `statusLabel: string`
  - `badgeColor: 'emerald' | 'amber' | 'slate'`
- Existing `14` items in exact array order:
  1. `ISO-27001` (`AVAILABLE` / `'Available'` / `emerald`)
  2. `ISO-27701` (`AVAILABLE` / `'Available'` / `emerald`)
  3. `ISO-42001` (`AVAILABLE` / `'Available'` / `emerald`)
  4. `SOC-2` (`AVAILABLE` / `'Available'` / `emerald`)
  5. `GDPR` (`AVAILABLE` / `'Available'` / `emerald`)
  6. `DPDP-2023` (`AVAILABLE` / `'Available'` / `emerald`)
  7. `MAS-TRM` (`AVAILABLE` / `'Available'` / `emerald`)
  8. `NIST-CSF` (`AVAILABLE` / `'Available'` / `emerald`)
  9. `HIPAA` (`AVAILABLE` / `'Available'` / `emerald`)
  10. `PCI-DSS` (`AVAILABLE` / `'Available'` / `emerald`)
  11. `NIST-800-53` (`IN_DEVELOPMENT` / `'In development'` / `amber`)
  12. `CIS-CONTROLS` (`IN_DEVELOPMENT` / `'In development'` / `amber`)
  13. `ISO-22301` (`ROADMAP` / `'Roadmap – not yet available'` / `slate`)
  14. `CSA-STAR` (`ROADMAP` / `'Roadmap – not yet available'` / `slate`)
- Rendering, Filter, Layout & Theme Behaviour (`LandingPage.tsx:48-53`, `:160-206`; `landingTokens.ts:12-46`):
  - Fixed dark landing surface (`data-theme-surface="dark"`, `className="dark-surface ... bg-[#070D1A]"`, card `bg-[#0A1124] border-[#1E2E4A]`) — independent of authenticated portal `theme-light`/`theme-midnight` toggle.
  - All `LANDING_CONTENT.frameworks.items` map unconditionally (zero client-side filter/visibility rules).
  - Responsive Tailwind grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`.
  - Badge style for `status === 'IN_DEVELOPMENT'` maps to `LANDING_TOKENS.colors.statusInDevBg` (`bg-amber-950/60 border-amber-700/50 text-amber-300`).

---

## 2. Prior Patch Reconciliation & Checksum Verification (Sections 7.1 & 7.3)

| Patch Artefact | Size (Bytes) | Verified SHA-256 | Prior Record Match | `git apply --check` on WT | Scope & Reconciliation Finding (`[FACT]`) |
|---|---|---|---|---|---|
| `SKANDA_LANDING_SSG_001.patch` | `38,649` | `992567513650a8aa5f2ac38b87bf3203bc26696517c678682a59eb36c1627a88` | Matches `SSG-002` manifest | Exit `0` | Superseded by `SSG-002`; contains 9 verified claim-register defects. |
| `SKANDA_LANDING_SSG_002.patch` | `39,671` | `b70dca788b1171b973797b541f79c2b1f27f7224eebd4881b5fa3c3ea966abbb` | Matches `SSG_002_PATCH_INTEGRITY_MANIFEST.md` | Exit `0` | **Rejected for direct SSG-003 use (Scope & Text Mismatch):** touches 5 files (`851+ / 6-`), adds spotlight cards, `SsgGovernanceDetail.tsx`, `SsgGovernanceIllustration.tsx`, `ssgPositioning.css`, URL routing, and JSON-LD — exceeding `SKANDA-LANDING-SSG-003`'s "minor catalogue change — no redesign" scope. Also labels ISO/IEC 26585 `(under development)` and Skanda status `Planned`. |
| `landing-stage-1.patch` | `126,365` | `5ad16c4f5f82536c7520673eecf51082629402c5a4afb988ad6e4979641df5fc` | Workspace baseline reference | Exit `1` (fails) | Fails because Stage 2 files already exist untracked / modified in working tree. |
| **`SKANDA_LANDING_SSG_003_CANDIDATE.patch`** *(Regenerated minimal patch)* | **`952`** | **`73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f`** | Newly created for `SSG-003` (Option 1) | **Exit `0`** | Touches **only** `src/components/landing/landingContent.ts` (`9+ / 0-`); adds `ISO-26585` after `CSA-STAR` with separate publication & Skanda support facts (contingent on `S2 = SOURCE_VERIFIED` and Section 6 approvals). |

- Evidence command log: [`docs/landing/ssg-003/evidence/s4_patch_apply_check.txt`](evidence/s4_patch_apply_check.txt).

---

## 3. Dependent Locations Search (Section 7.2)

Searched `src/`, `tests/`, `public/`, and `index.html` (`57` matches saved to [`docs/landing/ssg-003/evidence/s4_dependent_locations.txt`](evidence/s4_dependent_locations.txt)).

| Location | Observation (`[FACT]`) | Needs Change for SSG-003? | Decision / Limitation |
|---|---|---|---|
| `src/components/landing/landingContent.ts` | Holds `LANDING_CONTENT.frameworks.items` (`14` entries, last = `CSA-STAR`). Headline/subheadline (`lines 249-250`) contain no count (`"One platform. Multiple compliance frameworks."`). | **Yes** (primary change) | Add 15th entry (`ISO-26585`) in approved patch. |
| `src/components/landing/LandingPage.tsx:13,160` | Developer comments read `(14 frameworks ...)` and `{/* 6. Framework Coverage (14 Frameworks Structured Grid) */}`. Visible UI (`line 164`) renders eyebrow `Multi-Standard Catalog` (no count). | **Optional** (comment only; leave unchanged under minimal Option 1 unless owner requests) | Log stale developer comments as non-user-facing documentation debt if Option 1 is kept to 1 file. |
| `index.html:7,9` | `meta name="description"` and `og:description` contain generic GRC wording without framework counts or lists; no JSON-LD in `index.html`. | **No** | Unchanged. |
| `tests/ui/LandingAndLayout.test.tsx:10-26` | Asserts 1 `<h1>`, 2 CTA buttons, and zero percentage strings (`/\d+(\.\d+)?\s?%/`). No framework-count snapshot or card-count assertion. | **No** | Existing tests remain compatible; Mode B adds non-mutating S8 catalogue checks. |
| Sitemap / i18n JSON / Hero stats | No sitemap XML, Hero framework count badge, or i18n framework array found in public landing components. | **No** | None. |

---

## 4. Representation Options & Rationale (Section 7.4)

### Option 1 — No Schema Change (**`[RECOMMENDATION]` Preferred**)
- Uses existing `FrameworkItem` contract (`status: 'IN_DEVELOPMENT'`, `badgeColor: 'amber'`).
- Places the Skanda support status (`'Under Development'`) in `statusLabel` (matching the existing amber pill token `statusInDevBg`), and places the separate ISO publication fact (`"ISO publication status: Published — November 2026."`) in `description` alongside the standard summary, with the full official title (`ISO/IEC 26585:2026 — Information technology — Cybersecurity — Secure software development framework`) in `title`.
- **Pros:** Zero TypeScript interface edits; touches only `1` file (`9` added lines); preserves exact card layout across `375px`–`1920px` and both themes; simplest rollback.
- **Note for Approvers (`APP-MKT-01` / `APP-LND-01`):** Existing `IN_DEVELOPMENT` cards (`NIST-800-53`, `CIS-CONTROLS`) use sentence-case `statusLabel: 'In development'`, whereas Section 7.5 specifies `Under Development`. `Marketing/Legal` should confirm `'Under Development'` (as drafted) or `'In development'`.

### Option 2 — Minimal Type Extension *(Alternative — Requires Additional Owner Approval & New Patch)*
- Extend `FrameworkItem` in `landingContent.ts` with optional `publicationStatus?: string;` (and optionally `shortTitle?: string;`) without altering existing 14 items.
- Update `LandingPage.tsx:188-200` to render an explicit metadata row (`{fw.publicationStatus}`) visually distinct from `fw.statusLabel`.
- **Cons:** Requires explicit schema/UI approval from Landing Owner (`APP-LND-01`), modifies `LandingPage.tsx` (which already carries uncommitted Stage 2 changes), and increases visual height of the 15th card inside the 4-column grid.
- **Decision:** **`PENDING`** (`APP-LND-01`). If Option 2 is chosen, a new candidate patch against WT must be generated with a new SHA-256 before Section 3 can be signed.

---

## 5. Proposed Minimal Candidate Patch (Option 1 — Unapplied)

- **File:** [`docs/landing/ssg-003/evidence/SKANDA_LANDING_SSG_003_CANDIDATE.patch`](evidence/SKANDA_LANDING_SSG_003_CANDIDATE.patch)
- **Size & Checksum:** `952` bytes \| `SHA-256: 73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f`
- **`[ASSUMPTION]` Contingency Notice:** `"ISO publication status: Published — November 2026"` is conditional on `AR-01` verifying stage `60.60` / Published / `2026-11` on `https://www.iso.org/standard/93532.html`. **Do not approve or apply if `AR-01` returns DIS stage (`40.xx`) or `DISCREPANCY`.**

```diff
diff --git a/src/components/landing/landingContent.ts b/src/components/landing/landingContent.ts

--- a/src/components/landing/landingContent.ts
+++ b/src/components/landing/landingContent.ts
@@ -374,6 +374,15 @@ export const LANDING_CONTENT = {
         status: 'ROADMAP',
         statusLabel: 'Roadmap – not yet available',
         badgeColor: 'slate'
+      },
+      {
+        code: 'ISO-26585',
+        title: 'ISO/IEC 26585:2026 — Information technology — Cybersecurity — Secure software development framework',
+        category: 'Secure Software Development Governance',
+        description: 'ISO publication status: Published — November 2026. International framework of practices for governing and assuring secure software development across the software development lifecycle.',
+        status: 'IN_DEVELOPMENT',
+        statusLabel: 'Under Development',
+        badgeColor: 'amber'
       }
     ] as FrameworkItem[]
   },
```

---

## 6. Accessibility Considerations (Section 7.6)

1. **Contrast (`WCAG 2.2 AA >= 4.5:1`):** Card text uses existing design-system tokens in `landingTokens.ts`: heading `text-[#F8FAFC]`, category `text-[#38BDF8]`, description `text-[#94A3B8]`, pill `statusInDevBg` (`bg-amber-950/60 border-amber-700/50 text-amber-300`) over `bg-[#0A1124]`. Contrast ratios must be re-verified across the served bundle in Stage S9 (`>= 4.5:1`).
2. **Status Not Conveyed by Colour Alone:** Skanda status renders as explicit text (`"Under Development"`) inside the pill badge alongside the amber styling, and ISO publication status renders as explicit prose (`"ISO publication status: Published — November 2026."`) rather than relying on colour differentiation.
3. **Screen-Reader Clarity:** Because the card places `"Under Development"` in the top-right badge and `"ISO publication status: Published — November 2026."` inside `<p>`, screen readers announce the card heading (`<h3>`) before reading `"ISO publication status: ..."` cleanly in DOM order (`code`, pill `statusLabel`, `h3`, `category`, `description`).
   - **`[RECOMMENDATION]`:** Notice in DOM order (`LandingPage.tsx:189-193`) the badge text `"Under Development"` reads before the `<h3>` title without a prefix; if Landing Owner selects Option 2 or permits a minor ARIA enhancement, adding `<span className="sr-only">Skanda support status: </span>` before `{fw.statusLabel}` prevents assistive tech from associating `"Under Development"` with the ISO standard rather than Skanda. In Option 1 (`landingContent.ts`-only), `"Under Development"` remains Skanda-scoped under the section subheadline `"Availability statuses reflect active repository implementation."` and explicit `"ISO publication status: Published — November 2026."` copy.

---

## 7. Rollback Plan (Mandatory Before Any Mode B Execution)

If any blocking threshold fails in Stage S8 or S9 (TypeScript, unit test, build, catalogue integrity, bundle delta, layout overflow, contrast `< 4.5:1`, visual regression outside `#frameworks`, or unexpected served assets):

1. **Revert Code Changes:**
   - Run `git --no-optional-locks apply -R docs/landing/ssg-003/evidence/<approved.patch>` against the repository working tree.
   - Verify SHA-256 of `src/components/landing/landingContent.ts` matches S1 baseline identically: `9dfb9729a9593da48d0fed93c0ad6e2b135f908fd598b20e771f0c262299bc2d`.
   - Confirm `git --no-optional-locks status --porcelain` matches `docs/landing/ssg-003/evidence/s1_git_status.txt` outside `docs/landing/ssg-003/**`.
   - **Strictly Prohibited:** `git reset`, `git checkout -- <file>`, `git stash`, or `git clean` (especially critical because `landingContent.ts` is untracked!).
2. **Restore Production `dist/` Backup:**
   - Replace `dist/` completely from the S6 backup archive (`docs/landing/ssg-003/backup/dist-<timestamp>/`).
   - Verify every file path and SHA-256 in `dist/` equals `docs/landing/ssg-003/evidence/s1_dist_manifest.json` (`220` files).
3. **Server State & Restart Handling (`localhost:3000`):**
   - Only if Section 3 explicitly authorised server restart (`Server restart permitted = Y`) AND the Mode B server was restarted: restart the same production static service (`node dist/server.cjs` / `npm start`) using the restored `dist/`. If server restart was `N`, report immediately that `:3000` served files must be refreshed manually by the owner if cached.
4. **Verify Rollback & Set Status:**
   - Confirm served landing page matches S6 before-state captures and record `ROLLED_BACK` (Section 10) with timestamp and restored checksums.
