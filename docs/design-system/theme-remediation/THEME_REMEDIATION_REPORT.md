# SKANDA — PLATFORM THEME VISIBILITY, CONTRAST & VISUAL CONSISTENCY AUDIT REPORT

**Document ID:** `SKD-DS-TR-001`  
**Programme:** Design System and Platform UI Quality  
**Status:** **`BLOCKED_BY_OWNERSHIP`** *(Zero authorized edits in `INVOCATION`; read-only static, token-math, CVD, and SSR visibility audit + verified owner Change Request patches completed)*  
**Git HEAD / Branch:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`, `353` WT entries untouched)  
**Authoritative Database (`data/skanda.sqlite`):** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (`UNTOUCHED`)  
**Running Dev Server (`task-15393` on port `3000`):** **`RUNNING / UNTOUCHED`**  
**Review Independence:** `REVIEWER_JUDGEMENT` — Named Human Design Reviewer: `PENDING`

---

## 1. Premises Register (`TH-PR-01` to `TH-PR-10`)

| Premise | Subject | Verdict | Direct Inspection / Execution Evidence |
| :--- | :--- | :---: | :--- |
| **`TH-PR-01`** | Repository state & uncommitted UI files | **`VERIFIED`** | `HEAD` `eaa2b34d...`, branch `ai-guardian/gate-3b`, `353` dirty entries total including **`41` dirty/untracked `src/` UI/token files** (`LoginPage.tsx`, `Sidebar.tsx`, `GRCContext.tsx`, `index.css`, `landing/*`, `ZtnaCommandCenter.tsx`, etc.). |
| **`TH-PR-02`** | Styling stack, `designTokens.ts` & `Premium*` components | **`VERIFIED`** | `tailwindcss@4.1.14` (`@custom-variant dark (&:where(.dark, .dark *));`), CSS custom properties in `src/index.css`, `src/styles/designTokens.ts`, and `22` files under `src/components/ui/premium/` (`PremiumBadge`, `PremiumButton`, `PremiumCard`, `PremiumChart`, `PremiumDrawer`, `PremiumInput`, `PremiumKpi`, `PremiumModal`, `PremiumTable`, etc.). Note `tests/ui/tokens.test.ts` enforces `--color-primary-*` and `--text-*` sync with `DESIGN_TOKENS`. |
| **`TH-PR-03`** | Theme engine, persistence & start-up flash root cause | **`VERIFIED`** | Centralized React state in [`GRCContext.tsx`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/context/GRCContext.tsx#L989-L1251) + [`ThemeSwitcher.tsx`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/components/layout/ThemeSwitcher.tsx) storing `grc_portal_theme_mode`, `grc_portal_theme_manual`, `grc_portal_theme` in `localStorage`. **Root cause of wrong-theme flash:** [`index.html`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/index.html#L19-L32) checks `prefers-color-scheme: dark` **only when `mode === 'auto'`**, defaulting unset storage (`null`) to `'light'`, whereas `GRCContext.tsx:994` sets `isOSThemeSynced = true` when unset (`&&` its `useState` at `:1015` also initializes `'light'`), causing a white flash before switching to OS dark mode. |
| **`TH-PR-04`** | Backend user/tenant theme preference API | **`VERIFIED` (ABSENT)** | Zero theme/UI preference API exists in `server/` (`server/services/onboarding/profileValidation.ts` only). Tenant/cross-device persistence requires an owner Change Request. |
| **`TH-PR-05`** | Chart library & colour binding | **`VERIFIED`** | `recharts@^3.10.1` + `d3@^7.9.0` wrapped by `PremiumChart.tsx` (`bg-white dark:bg-slate-900/90`). `index.css` defines separate `--skanda-chart-*` light/dark tokens (`lines 232–247` vs `371–378`), while module chart widgets frequently pass inline/hardcoded hexes (`ExecutiveAdvancedVisualizations.tsx`: `373` literals). |
| **`TH-PR-06`** | 20-Module Inventory | **`VERIFIED` (`18` Present, `2` Absent)** | Present: Governance, Risk, Compliance, ISO 27001, ISO 27701, ISO 42001, Audit, Policy, Control, Evidence, Asset, Vendor Risk (`TPRM`), AI Guardian, ZTNA, Continuous Compliance, Executive Dashboards, Tenant Onboarding, AI Copilot. **Explicitly Absent:** **`Threat Intelligence` (`0` files)** and **`Attack Surface Management` (`0` files)**. |
| **`TH-PR-07`** | Test & browser infrastructure | **`VERIFIED`** | `vitest@3.2.7` present (`npm ls`: clean); **`playwright` (`hasPlaywright: false`) and `@axe-core/*` ABSENT**. `chrome.exe` installed at `C:\Program Files\Google\Chrome\Application\chrome.exe`, but exits `1` headless inside the sandbox (`CHROME_EXIT=` blank). Audits executed via Node 22 token/CVD/static scripts + React SSR HTML rendering. |
| **`TH-PR-08`** | Protected Landing Page scoped tokens & palette | **`VERIFIED` (EXCLUDED)** | [`landingTokens.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/components/landing/landingTokens.ts) enforces deep enterprise navy `#070D1A`, elevated `#0F1D38`, `#0284C7` / `#38BDF8` accents, distinct from app `--brand-primary: #3157D5` (brand alignment decision deferred in `INVOCATION`). Excluded untouched. |
| **`TH-PR-09`** | Export, print (`PDF`/`DOCX`) & email paths | **`VERIFIED`** | `jspdf@^4.2.1` + `docx@^9.12.0` (`policyPdfExporter.ts`, `PolicyDocxGenerator.ts`) construct fixed light documents; zero server HTML email templates exist. **Defect found (`@media print` in `index.css:3537-3541`):** `body` binds to `var(--skanda-bg-card)` and `var(--skanda-text-primary)` without resetting Dark tokens to Light, causing dark-mode print bleed. |
| **`TH-PR-10`** | ZTNA L9 DB start-up safety | **`VERIFIED`** | `ZtnaBackgroundJobs.ts:48-55` keeps jobs OFF unless `SKANDA_ZTNA_JOBS === 'on'`, and `ZtnaSchemaGuard.ts` defaults to `VERIFY_ONLY` unless `SKANDA_ZTNA_SCHEMA_AUTOCREATE === '1'` with allowlist. Running dev server (`task-15393`) and `data/skanda.sqlite` remained strictly untouched. |

---

## 2. Inventory Scope & Static Visibility Audit (`Section 4.1`)

- **Scanned Codebase Size:** **`914`** TypeScript/TSX/CSS files across `src/` (`21` application domains + `Landing_Page_EXCLUDED`).
- **Measured Static Violations (`VERIFIED_BY_INSPECTION` via `th_visibility_audit.cjs`):**
  - Hardcoded `#hex` / `rgb()` / `hsl()` literals: **`6,726`**
  - Fixed `bg-white` / `text-white` / `bg-black` / `text-black` without matching `dark:` class on line: **`8,046`**
  - Tailwind arbitrary hex utility classes (`bg-[#...]` / `text-[#...]`): **`3,516`**
  - Component-local `theme === 'light' | 'midnight' | 'dark'` branches: **`1,538`**
  - SVG elements with fixed `fill`/`stroke` (not `currentColor`/`none`): **`490`**
  - Inline `style={{ color / background... }}` bindings: **`21`**

| Module Area | Files | Hex/RGB/HSL | Fixed `white`/`black` (no `dark:`) | Arbitrary `[#...]` | Fixed SVG `fill`/`stroke` | Local Theme Branches |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `Design_System_Core` (`index.css`, `designTokens.ts`, `ui/premium/*`) | `24` | `1,231` | `62` | `70` | `0` | `31` |
| `Compliance_ISO27001` | `107` | `1,399` | `1,433` | `756` | `133` | `380` |
| `Executive_Dashboards` | `62` | `1,288` | `688` | `925` | `160` | `271` |
| `Audit` | `43` | `52` | `673` | `0` | `9` | `143` |
| `Governance` | `31` | `17` | `455` | `6` | `0` | `67` |
| `ISO_27701_Privacy` | `44` | `6` | `462` | `0` | `0` | `7` |
| `Policy` | `26` | `73` | `425` | `70` | `0` | `18` |
| `Risk` | `42` | `182` | `421` | `69` | `0` | `27` |
| `ZTNA` (`3` UI files) | `3` | `318` | `5` | `311` | `0` | `0` |
| `Continuous_Compliance` | `11` | `201` | `74` | `184` | `0` | `7` |
| `Evidence` | `25` | `42` | `294` | `3` | `27` | `32` |
| `Shell_Auth_Common` | `44` | `617` | `150` | `199` | `126` | `57` |
| `ISO_42001` | `10` | `0` | `163` | `0` | `0` | `0` |
| `Asset` | `10` | `8` | `164` | `0` | `0` | `57` |
| `Vendor_Risk_TPRM` | `14` | `12` | `92` | `0` | `0` | `9` |
| `Tenant_Onboarding` | `20` | `22` | `59` | `18` | `0` | `1` |
| `AI_Copilot` | `10` | `65` | `54` | `14` | `9` | `0` |
| `Control` | `8` | `0` | `48` | `0` | `0` | `1` |
| `Framework_Factory` | `9` | `0` | `23` | `0` | `0` | `0` |
| `Other_Platform` (`Questionnaire`, `BrandGuard`, etc.) | `364` | `943` | `2,293` | `655` | `26` | `430` |
| `Landing_Page_EXCLUDED` *(protected untouched)* | `7` | `250` | `8` | `236` | `0` | `0` |

**Top 5 Offending Module Files:** `SecurityQuestionnaireWorkspace.tsx` (`522` arbitrary hex), `ExecutiveAdvancedVisualizations.tsx` (`373` literals, `28` SVG fills), `ComplianceGapVisualization.tsx` (`170` literals, `160` fixed white/black, `69` SVG fills), `LoginPage.tsx` (`242` literals, `43` SVG fills), `MASComplianceWorkflowModule.tsx` (`283` literals).

---

## 3. Findings by Severity, Root Cause & Remediation Disposition

| Finding ID | Severity | Component / Token | Theme & Measured Values | Root Cause | Fix Status |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **`TH-F-01`** | **BLOCKING** | `--input-placeholder` (`src/index.css:90,284` Light; `:401` Dark) & `PremiumInput.tsx:57` | Light `#94A3B8` on `#FFFFFF` = **`2.56:1`** (`< 4.5:1`); Dark `#64748B` on `#111A2E` = **`3.64:1`** (`< 4.5:1`) | Wrong token value + component hardcoded `placeholder:text-slate-400` | **`BLOCKED_BY_OWNERSHIP`** (`CR-02` patch -> **`4.76:1` Light / `6.76:1` Dark**) |
| **`TH-F-02`** | **BLOCKING** | `--input-border` (`src/index.css:279,396`) | Light `#DCE3EC` on `#FFFFFF` = **`1.29:1`** (`< 3.0:1`); Dark `#29364D` on `#111A2E` = **`1.43:1`** (`< 3.0:1`) | Missing distinct interactive UI border token vs subtle decorative border | **`BLOCKED_BY_OWNERSHIP`** (`CR-02` patch -> **`3.41:1` Light / `3.22:1` Dark**) |
| **`TH-F-03`** | **HIGH** | `--text-muted` (`src/index.css:191`) | Light `#64748B` on `--bg-app` `#F5F7FA` = **`4.43:1`**; on `--surface-subtle` `#EEF2F7` = **`4.23:1`** (`< 4.5:1`) | Wrong token value | **`BLOCKED_BY_OWNERSHIP`** (`CR-02` patch `#526075` -> **`5.95:1` / `5.68:1`**) |
| **`TH-F-04`** | **HIGH** | Flash of Wrong Theme (`index.html:19-32`, `GRCContext.tsx:994-1015`) | Unset `localStorage` under OS Dark paints Light first before React switches | Early boot script & React state initializer disagree on System Default | **`BLOCKED_BY_OWNERSHIP`** (`CR-01` & `CR-03` patches verified cleanly) |
| **`TH-F-05`** | **HIGH** | `@media print` (`src/index.css:3537-3541`) | Print inherits dark `#111A2E` bg / `#F1F5F9` text when printed from Midnight mode | Wrong token inheritance in print query | **`BLOCKED_BY_OWNERSHIP`** (`CR-02` forces Light print variables) |
| **`TH-F-06`** | **HIGH** | Chart Series `overall` (`#3157D5`) vs `iso27001` (`#2563EB`) (`src/index.css:232-233`) | Normal RGB dist `27.8`, Protanopia `20.4`, Deuteranopia `19.1`; plus `#3157D5` on `#111A2E` = `2.85:1` if light literal used in dark mode | Adjacent blues indistinguishable under CVD + uncoupled chart literals | **`BLOCKED_BY_OWNERSHIP`** *(Owner palette change + runtime CSS variable binding)* |
| **`TH-F-07`** | **MEDIUM** | Global `.dark .bg-white !important` (`index.css:415-453`) & `Premium*` local `isLight` (`PremiumKpi.tsx`) | Band-aid overrides masking **`8,046`** missing `dark:` utilities & **`1,538`** local theme branches | Missing semantic token adoption across modules & shared UI | **`BLOCKED_BY_OWNERSHIP`** |

---

## 4. Token Contrast Matrix & CVD Chart Palette Analysis (`Section 5.3 & 8.2`)

### 4.1 Token Contrast Summary (Current Baseline vs Proposed `CR-02` Remediation)

| Semantic Token Pair | Theme | Threshold | Current Measured | CR-02 Proposed | Pass After CR-02? |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `--text-primary` on `--bg-app` (`#172033` / `#F5F7FA`) | Light | `4.5:1` | `15.16:1` | `15.16:1` (`kept`) | `PASS` |
| `--text-secondary` on `--bg-app` (`#475569` / `#F5F7FA`) | Light | `4.5:1` | `7.06:1` | `7.06:1` (`kept`) | `PASS` |
| `--text-muted` on `--bg-app` | Light | `4.5:1` | **`4.43:1` (`FAIL`)** | `#526075` -> **`5.95:1`** | **`PASS`** |
| `--text-muted` on `--surface-subtle` | Light | `4.5:1` | **`4.23:1` (`FAIL`)** | `#526075` -> **`5.68:1`** | **`PASS`** |
| `--input-placeholder` on `--input-bg` | Light | `4.5:1` | **`2.56:1` (`FAIL`)** | `#64748B` -> **`4.76:1`** | **`PASS`** |
| `--input-border` on `--input-bg` | Light | `3.0:1` | **`1.29:1` (`FAIL`)** | `#7D8CA3` -> **`3.41:1`** | **`PASS`** |
| `--brand-primary` (`#3157D5`) on `#FFFFFF` & `--focus-ring` | Light | `4.5:1` / `3.0:1` | `6.08:1` | `6.08:1` (`kept`) | `PASS` |
| `--text-primary` on `--bg-surface` (`#F1F5F9` / `#111A2E`) | Dark | `4.5:1` | `15.83:1` | `15.83:1` (`kept`) | `PASS` |
| `--text-muted` on `--bg-surface` (`#94A3B8` / `#111A2E`) | Dark | `4.5:1` | `6.76:1` | `6.76:1` (`kept`) | `PASS` |
| `--input-placeholder` on `--input-bg` | Dark | `4.5:1` | **`3.64:1` (`FAIL`)** | `#94A3B8` -> **`6.76:1`** | **`PASS`** |
| `--input-border` on `--input-bg` | Dark | `3.0:1` | **`1.43:1` (`FAIL`)** | `#5A6B89` -> **`3.22:1`** | **`PASS`** |

### 4.2 Chart Series Viénot sRGB Colour-Vision Deficiency Distances

- **Light Tokens:** `overall` (`#3157D5`) vs `iso27001` (`#2563EB`) shows narrowest separation (`normal 27.8`, `protan 20.4`, `deutan 19.1`, `tritan 27.7`), while `iso42001` (`#475569`), `mastrm` (`#B91C1C`), `soc2` (`#15803D`), `privacy` (`#B45309`), and `benchmark` (`#0369A1`) achieve `5.02:1`–`7.58:1` on `#FFFFFF` and `>= 93.4` CVD distance.
- **Dark Tokens (`--skanda-chart-*`):** All 7 tokens (`#8BA7FF`, `#60A5FA`, `#94A3B8`, `#FDA4AF`, `#4ADE80`, `#FBBF24`, `#7DD3FC`) achieve **`6.76:1`–`10.40:1`** on `#111A2E`, with `overall` vs `iso27001` narrowest (`protan 28.7`, `deutan 34.3`). Recommended owner fix: differentiate `iso27001` toward indigo/cyan (`#0284C7` Light / `#38BDF8` Dark) or attach distinct dash/marker shapes.

---

## 5. Accessibility, Automated Verification & Screenshot Limits

- **Method & Limits (`TESTED_AGAINST_WCAG_2.2_AA`):** Evaluated via CSS token luminance matrix (`WCAG 1.4.3`, `1.4.11`), Viénot CVD matrix (`1.4.1`), codebase static scan, and React SSR `renderToStaticMarkup` (`PremiumButton`, `PremiumInput`, `PremiumBadge`, `PremiumChart` -> confirmed `placeholder:text-slate-400`, `bg-white`, `text-emerald-700` hardcoded classes).
- **Screenshots & Live Runtime Computed Contrast:** **`NOT_VERIFIABLE` in this sandbox** (`playwright` absent, `chrome.exe --headless` exits `1` inside sandbox, and live dev server on port `3000` must remain untouched per §15.2).

---

## 6. Owner Change Requests & Verified Patch Manifest (`Zero WT Edits`)

All patches verified cleanly (`git apply --check === true`) against exact repository originals inside temporary disposable scratch repos (`<appDataDir>/.../scratch/theme-remediation-patches/`):

| CR ID | Target File (`Original SHA-256`) | Patch File (`SHA-256`) | Purpose |
| :--- | :--- | :--- | :--- |
| **`CR-01`** | `index.html` (`6A3743B9...3E21B`) | `CR-01-index-html-no-flash.patch` (`1291538C...76192`) | Apply OS `prefers-color-scheme: dark` pre-paint when `mode` is unset/auto |
| **`CR-02`** | `src/index.css` (`F753EEA0...E347B`) | `CR-02-design-tokens-contrast-and-print.patch` (`3ED69C64...7BC67`) | Fix `--text-muted`, `--input-placeholder`, `--input-border` (Light & Dark) + `@media print` Light override |
| **`CR-03`** | `src/context/GRCContext.tsx` (`197CA944...9CA5F`) | `CR-03-grc-context-system-default.patch` (`F91C3F83...2D2684`) | Align initial React theme state with `detectOSPreference()` when un-overridden |
| **`CR-04..22`** | Module Owners (`Compliance`, `Dashboards`, `Audit`, `Risk`, `Policy`, `ZTNA`, `AI`, etc.) | Per-module static inventory above + Styling Standard (no literals, semantic CSS vars, `currentColor` SVG, `min-12px`, shape+label status) | Incrementally eliminate `6,726` literals, `8,046` un-darkened `white`/`black` classes, and `490` SVG fills; approve `Landing` brand alignment & backend preference API |

---

## 7. Mandatory Section 14 Status Output

- `THEME_REMEDIATION_STATUS:` **`BLOCKED_BY_OWNERSHIP`**
- `INVENTORY:` `914` files scanned; `18` of `20` named modules present (`Threat Intelligence` & `Attack Surface Management` absent; `Landing_Page` excluded)
- `BLOCKING_FINDINGS_REMAINING:` **`2`** (`TH-F-01` input placeholder `2.56:1`/`3.64:1`, `TH-F-02` interactive input border `1.29:1`/`1.43:1`) plus **`4` HIGH** (`TH-F-03`..`TH-F-06`) & `1` MEDIUM (`TH-F-07`)
- `TOKEN_MATRIX:` **`FAIL`** on current `src/index.css` (`6` Light fails, `2` Dark fails); **all checked pairs `PASS`** under `CR-02` (`4.76:1`–`15.83:1` text, `3.22:1`–`6.08:1` UI)
- `THEME_ENGINE:` `localStorage` (`grc_portal_theme*`) client-only persistence; wrong-theme flash root cause verified in `index.html:19-32` vs `GRCContext.tsx:994-1015` (`CR-01` & `CR-03` proposed)
- `CHARTS:` `NOT` full runtime token-bound across module widgets; CVD simulation reveals narrow `overall`/`iso27001` blue distance (`20.4` protan / `19.1` deutan)
- `ACCESSIBILITY:` `TESTED_AGAINST_WCAG_2.2_AA` *(token math, CVD simulation, static scan, React SSR; live headless browser contrast `NOT_VERIFIABLE` without Playwright/sandboxed Chrome bypass)*
- `REGRESSION:` Zero code edits applied -> baseline unchanged (`SSR` component checks clean)
- `BUILD:` Not modified (`0` code edits)
- `MODULES:` `0` directly remediated (`BLOCKED_BY_OWNERSHIP`); `3` core owner CR patches validated (`CR-01..03`) + `21` area static findings catalogued; `2` modules absent (`Threat Intelligence`, `Attack Surface Management`)
- `DESIGN_REVIEW:` **`PENDING`**
- `AUTHORITATIVE_DATABASE:` **`UNTOUCHED`** (`BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`)
- `RUNNING_SERVER:` **`UNTOUCHED`** (`task-15393` `RUNNING` on port `3000`)
- `SOURCE_CHANGES:` Zero codebase source edits applied (`git apply --check: true` verified on `CR-01..03` patches in scratch)
