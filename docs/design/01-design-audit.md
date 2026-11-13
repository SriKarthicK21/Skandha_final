# SKANDA — Phase 1 Design Audit

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Baseline | Git `HEAD 8fdc701` + uncommitted working tree (same snapshot as `docs/skanda-2.0/`) |
| Scope | Frontend only. **No code was changed.** |
| Companion documents | `docs/skanda-2.0/03-navigation-mapping.md` (full register of 375 route keys), `docs/skanda-2.0/01-existing-architecture-assessment.md` (backend/data findings referenced here as F-xx) |
| Evidence | File references are `path:line`. Screenshots are in `docs/design/screenshots/baseline/` and named `{theme}-{routeKey}-{width}.jpg`. Raw measurements are in `docs/design/screenshots/baseline/results-*.json`. |

---

## 0. Method and commands actually run

The app was built and run from a disposable copy of the working tree in a Linux sandbox: Node 22.23.4, Chromium via Playwright, an empty `data/` folder and no `.env`, so no Gemini key and no live customer data.

| Step | Command | Result |
|---|---|---|
| Install | `npm ci --ignore-scripts && npm rebuild better-sqlite3 esbuild` | OK (798 packages) |
| Production build | `node --max-old-space-size=8192 ./node_modules/vite/bin/vite.js build` | OK in 27.4 s; 158 assets; warning: chunks > 2,000 kB |
| Type check | `node node_modules/typescript/bin/tsc --noEmit` | **152 errors** (14 in `src/`, the rest in `server/` and `tests/`) |
| Test suites | `npx tsx tests/<suite>.test.ts` ×14 | 409 assertions, 0 failures. All are service-level; **there are no component, visual or E2E tests** |
| Run | `PORT=3100 npx tsx server.ts` | Serves `dist/` statically. Global auth gate OFF (dev default) |
| Screenshots | Playwright: 16 routes × 5 widths (1440/1280/1024/768/390) × 2 themes (`light`, `midnight`) = 160 captures, viewport-only, JPEG | All captured; 0 page errors |
| Accessibility | `@axe-core/playwright` 4.x, tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`, 16 routes at 1440 px light | Per-route counts in §5 |
| Keyboard / landmarks | Playwright Tab-order probe on `my_work` | §5.3 |
| Performance | Lighthouse 12 (desktop, simulated throttling) on the sign-in page; Playwright PerformanceObserver (LCP, long tasks) on 4 authenticated pages | §5.4 |
| Static inventory | Python scans of `src/**/*.tsx` (569 files) | §1 and §2 |

How routes were reached: the app has **no URLs per screen**. Each screen was opened by presetting the `localStorage` keys the app itself reads (`grc_portal_state_v1_active_module`, `…_is_authenticated`, `…_active_tenant=tenant_skanda`, theme keys). The screens therefore show the built-in demo tenant's seeded data.

---

## 1. Inventory

### 1.1 Frontend architecture

| Item | Finding | Evidence |
|---|---|---|
| React / build | React 19, Vite 6, Tailwind CSS 4 via `@tailwindcss/vite`, `motion` 12 | `package.json` |
| TypeScript | `strict: false`, `noUnusedLocals: false`; one `tsconfig` covers `src`, `server` and `tests` | `tsconfig.json` |
| Routing | **No router library.** `activeModule` state in `GRCContext.tsx:733` is persisted to `localStorage` and resolved by a `switch` in `src/App.tsx:636+`. There are 375 keys, 37 components and 23 `lazy()` imports. No deep links and no browser back/forward. | `App.tsx`, `GRCContext.tsx:733-740` |
| State / data | One context, `GRCContext.tsx` (6,069 lines). Workspaces read seeded state synchronously with `useGRC()`. No query/cache library is present. | §4 |
| Code splitting | `manualChunks`: `vendor-docs`, `vendor-charts`, `vendor-icons` (`vite.config.ts`). All three are **modulepreloaded on first paint**. | `dist/index.html` |

### 1.2 Layouts and shell

| Shell part | File | Lines | Notes |
|---|---|---|---|
| Header | `src/components/layout/Header.tsx` | 1,351 | 12+ controls; hard-coded content (e.g. "3 Overdue Evidence Items", `:688`) |
| Sidebar | `src/components/layout/Sidebar.tsx` | 1,023 | 13 groups, 115 entries, role branches hard-coded (`:253-560`) |
| Command palette | `src/components/navigation/CommandPalette.tsx` | 1,312 | Its own navigation list (a separate definition) |
| Page wrappers | `layout/PageContainer.tsx` (44), `layout/PageHeader.tsx` (86), `ui/premium/PremiumPageHeader.tsx` (105) | — | Three page-header implementations: `PageHeader` used in 4 files, `PageContainer` in 7, `PremiumPageHeader` in **0** |
| Persistent chrome | Consultant Guide bar, bottom "Actions Require Attention" bar, footer, floating Copilot button | screenshots | About 140 px of vertical chrome at 1440 px; about 25 % of the viewport at 390 px |

### 1.3 Primary routes audited (screenshots)

| Route key | Renders | Visible H1s | Screenshot (1440 light) |
|---|---|---|---|
| `command_center` | `CommandCenterDashboard` | **4** | `light-command_center-1440.jpg` |
| `my_work` | `CanonicalMyWorkWorkspace` | 1 | `light-my_work-1440.jpg` |
| `frameworks` | `ComplianceWorkspace` | 3 | `light-frameworks-1440.jpg` |
| `iso27001` | `ComplianceWorkspace` | 2 | `light-iso27001-1440.jpg` |
| `statement_of_applicability` | `ComplianceWorkspace` | 1 | `light-statement_of_applicability-1440.jpg` |
| `risk_register` | `RiskWorkspace` | 1 | `light-risk_register-1440.jpg` |
| `control_library` | `ControlsEvidenceWorkspace` | 2 | `light-control_library-1440.jpg` |
| `evidence_centre` | `ControlsEvidenceWorkspace` | 2 | `light-evidence_centre-1440.jpg` |
| `internal_audit` | `AuditAssuranceWorkspace` | 2 | `light-internal_audit-1440.jpg` |
| `iso42001` | `ComplianceWorkspace` | 2 | `light-iso42001-1440.jpg` |
| `live_monitoring` | `LiveMonitoringWorkspace` | 1 | `light-live_monitoring-1440.jpg` |
| `reports_analytics` | `ReportsIntelligenceWorkspace` | 2 | `light-reports_analytics-1440.jpg` |
| `vendors` | `ThirdPartyAssetsWorkspace` | 2 | `light-vendors-1440.jpg` |
| `policies` | `GovernanceWorkspace` | 2 | `light-policies-1440.jpg` |
| `ztna_overview` | `ZtnaCommandCenter` | 1 | `light-ztna_overview-1440.jpg` |
| `settings` | `PlatformSettingsWorkspace` | 2 | `light-settings-1440.jpg` |

All 375 keys and the component each renders are listed in `docs/skanda-2.0/03-navigation-mapping.md`, Appendix A.

### 1.4 Component library: defined vs used

`src/components` contains 566 components; 17 have no importer (listed in `docs/skanda-2.0/02` §4).

| Component | JSX uses | Files | Variants / sizes | Status |
|---|---|---|---|---|
| `ui/Button` | 46 | 2 | `ButtonVariant` / `ButtonSize` | Duplicate of PremiumButton |
| `ui/Badge` | 44 | 2 | sizes `sm\|md` | Duplicate of PremiumBadge |
| `ui/Input` | 0 | 0 | — | Unused |
| `ui/EnterpriseInput` | 4 | 1 | — | 4-line wrapper |
| `PremiumButton` | 68 | 14 | `PremiumButtonVariant` / `PremiumButtonSize` | Low adoption |
| `PremiumBadge` | 66 | 16 | `PremiumBadgeVariant`, `sm\|md` | Low adoption |
| `PremiumInput` | 38 | 6 | — | Low adoption |
| `PremiumKpi` | 24 | 4 | — | — |
| `PremiumCard` | 18 | 8 | — | — |
| `PremiumModal` | 11 | 5 | `PremiumModalSize` | — |
| `PremiumSelect` | 8 | 1 | — | — |
| `PremiumEmptyState` | 4 | 3 | — | — |
| `PremiumDrawer` | 2 | 2 | — | — |
| `PremiumSkeleton` | 2 | 2 | text/circular/rectangular/card/table/kpi/chart | — |
| `PremiumTable` | **0** | 0 | — | Unused |
| `PremiumTabs` | **0** | 0 | underline/pills/segmented; sm/md/lg | Unused |
| `PremiumToast` | **0** | 0 | — | Unused (`common/ToastContainer` is used instead) |
| `PremiumPageHeader`, `PremiumSectionHeader`, `PremiumStat`, `PremiumTimeline`, `PremiumChart`, `PremiumPageTransition` | **0** | 0 | — | Unused |

**Native elements bypass the library at scale:** 4,814 `<button>`, 900 `<input>`, 484 `<select>`, 170 `<textarea>`, 174 `<table>`, 302 hand-built overlays (`fixed inset-0`). Fewer than 2 % of buttons go through a design-system component.

### 1.5 Tokens defined vs used

| Source | Defines | Consumed by |
|---|---|---|
| `src/styles/designTokens.ts` (369 lines, `DESIGN_TOKENS`) | Colours, spacing, heights, input, radii, shadows, typography, icon sizes, z-index, motion, depth, grid | **No TypeScript importer.** It is only mentioned in a comment in `index.css:28` |
| `src/styles/motionTokens.ts` (`MOTION_TOKENS`) | Durations and easings | 10 files in `components/motion/*` |
| `src/index.css` `:root` (5,314 lines; 668 custom properties) | `--skanda-*` brand, neutral, spacing, and more | 499 `var(--skanda-*)` references in TSX |
| Tailwind default palette (no `@theme` mapping found) | — | **90,661** palette classes (`slate` 51,029; `emerald` 9,519; `indigo` 7,699; `rose` 6,850; `amber` 6,435; `sky` 4,091; …) |
| Literal values | — | 4,168 hex literals in TSX (321 unique); **11,618** arbitrary `text-[Npx]` sizes (22 unique); 483 arbitrary spacing values; 425 inline `style={{}}` |

---

## 2. Findings register

Severity: **Critical** blocks the north star or causes data or accessibility harm on primary flows. **High** is a systemic defect across many screens. **Medium** is localised. **Low** is polish.

| ID | Area | Issue | Evidence | Severity | Recommendation |
|---|---|---|---|---|---|
| D-01 | Real data | Screens show fabricated or contradictory figures. The same screen shows "Critical Risks 0" next to "2 Critical" in the action bar, and "Evidence Fresh 0 %" next to "Evidence Freshness 94 %". The welcome modal says "1,284 Verified Vault Items" and "Stage 1 Ready". Header says "LIVE CCM 1477ms". | `light-command_center-1440.jpg`; `Header.tsx:406-407, 688`; `ComplianceHealthService.ts:52` (F-08); `probe` welcome modal | **Critical** | Phase 4 must bind every metric to a real source or show an empty state. See open question Q1: many sources do not exist server-side. |
| D-02 | Tokens | Two token systems disagree. `designTokens.ts` brand primary is `#3157D5`; `index.css` `--skanda-brand-primary` is `#0F2747` with accent `#2563EB`. `designTokens.ts` is not imported anywhere. | `designTokens.ts:9-17`; `index.css:33-38` | **High** | Make `designTokens.ts` the single source and generate CSS variables plus a Tailwind `@theme` from it. |
| D-03 | Tokens | The spacing scale labelled "Strict 4px Grid" is 3/6/10/12/16/20 px. | `designTokens.ts` `spacing`; `index.css:52-58` | High | Move to a true 4-pt scale and keep aliases during migration. |
| D-04 | Theming | Dark mode works by **globally overriding Tailwind utility classes** (`.dark .bg-white`, `.text-slate-900`, inputs, …) with 781 `!important`s. Light and dark are not token-driven, and opt-outs need `data-keep-*` attributes. | `index.css:298-600+` | High | Semantic tokens with light and dark values; remove overrides progressively per migrated surface. |
| D-05 | Typography | 11,618 arbitrary font sizes. 6,175 are `text-[10px]`, 4,587 `text-[11px]`, 500 `text-[9px]`, plus 20 at 8 px. **65 % of measured text nodes render below 11 px** on every audited route. | static scan; `results-light.json` `textUnder11px` | **High** | Type scale with a 12 px floor for body and supporting text (11 px only for overlines, with ≥ 4.5:1 contrast). |
| D-06 | Typography | Font stack references fonts that are not installed (`Plus Jakarta Sans`, `Sora`). Josefin Sans is loaded in five weights. KPI numerals use the monospace font (screenshots). | `index.css:6-23`; `package.json` fontsource | Medium | Inter for the UI with `tnum` for numbers, IBM Plex Mono only for IDs and hashes. Drop Josefin unless it is the logotype. |
| D-07 | Components | Two button and badge families (`ui/*` and `Premium*`). Nine Premium components have zero usages. 4,814 raw buttons. | §1.4 | High | One `Button`/`Badge` API under the Premium library; codemod call sites; retire `ui/*` after migration. |
| D-08 | Components | Three page-header primitives and no shared `PageLayout`. Pages render 2–4 `<h1>`s each. | §1.2; `results-*.json` `h1count` (command_center 4, frameworks 3) | High | One `PageLayout` with exactly one H1. |
| D-09 | Components | 302 hand-built overlays, but only 14 use `role="dialog"` and 13 use `aria-modal`. Focus trapping is not guaranteed. | static scan | High | Route every overlay through `PremiumModal`/`PremiumDrawer` with focus management. |
| D-10 | IA / navigation | State-based routing: no URLs, deep links, back button or shareable links. | `App.tsx:636+`; `GRCContext.tsx:733` | High | URL route registry with legacy-key redirects (Phase 3). |
| D-11 | IA / navigation | Navigation is defined in four places that drift apart: the `Sidebar.tsx` arrays, the `App.tsx` switch, `CommandPalette.tsx` and `utils/navigationMapping.ts`. | files cited | High | One navigation config feeding the sidebar, breadcrumbs, palette and redirects. |
| D-12 | IA / navigation | Up to **four stacked navigation layers** on one screen: sidebar submenu → workspace tab strip → framework sub-tabs → in-card tabs. | `light-iso27001-1440.jpg`, `light-internal_audit-1024.jpg` | High | At most two levels in content: destination and tabs. |
| D-13 | IA / navigation | Duplicate sidebar label: "Auditor Clean Room" appears twice because `auditor_portal` is translated as "Auditor Clean Room". Duplicate entries for `policies` ×3, `board_risk_appetite` ×3 and others. | `Sidebar.tsx:147, 439-440`; `locales/en-IN/navigation.json:55`; `light-internal_audit-1024.jpg` | Medium | Fix the key; adopt one home per capability (doc 03). |
| D-14 | IA | Mis-homed screens: support, contracts and incidents render `RiskWorkspace`; billing, SSO/SCIM and policy governance render `CustomerSuccessCommandCentre`. | `App.tsx` switch; doc 03 §1 | Medium | Re-home in the new information architecture. |
| D-15 | Layout | The header clips at 768 px: theme, language and profile controls fall outside the viewport with no overflow menu. | `light-risk_register-768.jpg` | **High** | Header priority rules plus an overflow menu (Phase 3). |
| D-16 | Layout | Collisions at 390 px: the Compliance Radar toolbar overlaps ("Grou CRITIC All Feeds"); the action toolbar wraps to three rows. | `light-command_center-390.jpg` | High | Responsive toolbar collapse rules. |
| D-17 | Layout | Persistent chrome (guide bar, bottom action bar, footer, floating Copilot) uses about 25 % of the 390 px viewport. The floating Copilot button covers content and controls ("Excluded" toggle at 1440). | `light-control_library-390.jpg`, `midnight-control_library-1440.jpg` | High | Collapse chrome on small screens; put Copilot in the header toggle. |
| D-18 | Layout | No page-level horizontal overflow at any width (0/160 captures). Content is **clipped** inside containers instead: on average 34 elements at 1440 and 226 at 390 extend past the viewport inside `overflow-hidden`/scroll strips, including tab strips cut mid-label. | `results-*.json` `elementsBeyondViewport`; tab strip in `light-control_library-390.jpg` | Medium | Scroll affordances (fade edges, overflow menus) for tab strips. |
| D-19 | Responsive | The sidebar does not become a rail at 1024 px; it stays 240 px wide and compresses content. At 768 px it is hidden behind the hamburger (correct). | `light-internal_audit-1024.jpg` | Medium | Rail at 1024–1279 px. |
| D-20 | Accessibility | `button-name` (critical): 93 unnamed buttons on `control_library` (the per-row expand chevrons). | axe `control_library` | **Critical** | Accessible names in the row primitive. |
| D-21 | Accessibility | `nested-interactive` (serious, 14 per page) in sidebar items and `target-size` (11–14 per page) on sidebar expand buttons. These are shell-level and appear on every page. | axe; `button[aria-label="Expand Dashboard"]` | High | Fix once in the shell. |
| D-22 | Accessibility | Colour contrast: 51 failures on `ztna_overview`, 5 on `evidence_centre`, 62 across the routes. | axe | High | Token contrast table (Phase 2). |
| D-23 | Accessibility | No `<nav>` landmark, no skip link, `lang="en-IN"`; best-practice failures `heading-order` and `region`. | Tab probe on `my_work` | High | Landmarks plus a skip link in the shell. |
| D-24 | Accessibility | Inconsistent focus indication: the logo button shows `outline:none` and no shadow (invisible focus). 901 `focus:outline-none` vs 108 `focus-visible:`. 302 clickable `<div>`s; 25 `tabIndex`. | Tab probe; static scan | High | One focus-ring token on all primitives; replace clickable divs. |
| D-25 | Accessibility | Tables: 1,023 `<th>`, 7 `scope=`, 1 `<caption>`. Notification button's accessible name is just "12". | static scan; Tab probe | Medium | DataGrid primitive; meaningful labels. |
| D-26 | Accessibility | 6 `aria-live` regions in the whole app; toasts and async updates are not announced. | static scan | Medium | Live-region toast. |
| D-27 | States | Main workspaces have **no loading, error or empty states**: 0 matches each in `ComplianceWorkspace`, `RiskWorkspace`, `ControlsEvidenceWorkspace`, `AuditAssuranceWorkspace`, `ReportsIntelligenceWorkspace`, `MyWorkWorkspace`. They render seeded context data synchronously. | static scan of the listed files | **High** | State primitives (Skeleton, EmptyState, ErrorState, NoPermission) required by `PageLayout`. |
| D-28 | Motion | 184 `<motion.*>`, 206 `AnimatePresence`, 356 `animate-pulse`, 228 `animate-spin` vs 25 `useReducedMotion`; `prefers-reduced-motion` appears 13 times in CSS. Motion tokens are used only in `components/motion/*`. | static scan | Medium | Global reduced-motion override; use motion tokens only. |
| D-29 | Visual consistency | Decorative effects at scale: 637 `bg-gradient`, 420 `backdrop-blur`, 366 `shadow-2xl`, 1,419 `rounded-2xl`, and `canvas-confetti` in dependencies. Card-on-card nesting throughout. | static scan; screenshots | Medium | Restrained radius and elevation scale; borders first. |
| D-30 | Colour semantics | Status colours are used decoratively: rose, amber, emerald, sky and purple KPI tiles on `command_center` encode categories, not status. Eight "domain" accent colours in `designTokens.ts` (`gateway.domains`). | screenshot; `designTokens.ts:47-56` | Medium | Status colours reserved for status; neutral tiles. |
| D-31 | Performance | The initial page loads **8.45 MB raw / 2.12 MB gzip of JS**: `index` 7.0 MB plus preloaded `vendor-docs` 0.97 MB (jsPDF, pptx, docx), `vendor-charts` 0.55 MB and `vendor-icons` 0.11 MB. CSS is 865 kB (90 kB gzip). | `vite build` output; `dist/index.html` | **High** | Lazy-load exporters and charts; split `GRCContext` seed data; route-level splitting. |
| D-32 | Performance | Main-thread cost: `command_center` lab LCP 4.8 s, total blocking (long tasks > 50 ms) 3.7 s, 6,175 DOM nodes. Lighthouse (desktop, simulated): sign-in 54, `control_library` 31 (LCP 29.1 s), `command_center` 31 (LCP 32.0 s, TBT 17.8 s). | §5.4 | **Critical** | Budgets in §5.4; virtualise lists; defer below-the-fold tiers. |
| D-33 | Charts | Two chart stacks: Recharts (14 files) and D3 (9 files), plus an unused `PremiumChart`. There are 5 pie and 2 radar charts. No shared axis, tooltip or empty-state wrapper. | static scan | Medium | Token-driven Recharts wrappers; D3 only for the heatmap if justified. |
| D-34 | Copy / terminology | Jargon and internal labels in primary UI: "PROD HARDENED", "SAAS MULTI-TENANT ARCHITECTURE", "3.8 Flash", "Search Grounded", "Clause 6.1.2 & MAS TRM Section 4". | screenshots `frameworks`, `command_center` | Medium | Copy guidelines (`docs/skanda-2.0/08` §4). |
| D-35 | Testing | No component, visual-regression, accessibility or E2E tests exist. The ~84 `scripts/validate*.ts` harnesses are not wired into `npm test`. | `package.json`; `scripts/` | High | Vitest plus Testing Library, a Playwright visual and axe suite, and a route-resolution test. |
| D-36 | Engineering | `strict: false`; 14 TypeScript errors in `src/`. | `tsconfig.json`; tsc run | Medium | Strict mode for new design-system code via a separate `tsconfig` path. |

---

## 3. Token gap analysis

| Category | `designTokens.ts` covers | Missing | Inconsistent |
|---|---|---|---|
| Brand colour | primary, hover, dark variants, accent | 50–950 scales; focus/selection roles | Disagrees with `index.css` (D-02); accent equals primary |
| Neutrals | 50–950 with comments | Semantic roles (canvas, surface, raised, border, separator, text primary/secondary/tertiary/disabled) | Scale includes 150/250/850 half-steps; differs from `--skanda-neutral-*` |
| Status | success, warning, danger, info × bg/text/border (light and dark) and solid | `critical` naming; consistent `fg/bg/border/solid` per theme | Dark values are rgba overlays (contrast depends on the surface) |
| Risk/severity scale | — | Ordered Very low → Critical | 5×5 heatmaps use ad-hoc colours |
| Data-vis palette | — | Categorical (CVD-safe), sequential, diverging | "Domain" colours act as a de facto categorical palette |
| Typography | display, pageTitle, … (named, rem-based) | Body, small, caption, overline, table, KPI roles; `tnum` | Not used; 22 ad-hoc px sizes in use |
| Spacing | 0–16 | Semantic aliases (gutter, section, card, field, row heights) | Not a 4 px grid (D-03) |
| Layout | heights, sidebar widths, grid | Breakpoints as tokens, reading max-width | Header token 54 px vs target 56 px |
| Radius | xs–xl, pill | — | 1,419 `rounded-2xl` (16 px) used vs `xl` = 14 px |
| Elevation | none → modal | Rules (borders first) | 366 `shadow-2xl` in use |
| Z-index | defined | — | Not consumed |
| Motion | duplicated in `designTokens.motion` and `motionTokens.ts` | Global reduced-motion contract | Two sources |
| Focus | input focus ring only | Global focus-ring token meeting 3:1 | — |

---

## 4. Data fetching and states (major pages)

| Page | Data source | Loading | Empty | Error |
|---|---|---|---|---|
| Compliance, Risk, Controls & Evidence, Audit, Reports, My Work workspaces | `useGRC()` context (seeded browser state; F-01/F-09) | None | None | None |
| `CommandCenterDashboard` | Context plus 1 `fetch` (persistence save, `:265`) | None | None | None |
| `LiveMonitoringWorkspace` | Context plus service calls | None | None | Partial (5 references) |
| `ZtnaCommandCenter` | 25 `fetch` calls to `/api/v1/ztna/*` | Partial (3) | None | Partial (5) |

Implication: designed empty and error states (rule 6) cannot be shown honestly until workspaces read from APIs. Most data is client-seeded today (see Q1).

---

## 5. Baseline metrics

### 5.1 Tests

409 / 409 service-level assertions pass (14 suites). `tsc`: 152 errors. **Frontend test coverage: none.**

### 5.2 axe (1440 px, light; WCAG 2.0–2.2 A/AA tags)

| Route | Critical | Serious | Top rules |
|---|---|---|---|
| command_center | 2 | 50 | aria-prohibited-attr 19, nested-interactive 14, target-size 14 |
| my_work | 0 | 29 | nested-interactive 14, target-size 14 |
| frameworks | 0 | 27 | nested-interactive 14, target-size 12 |
| iso27001 | 2 | 29 | nested-interactive, target-size, select-name 2, color-contrast 2 |
| statement_of_applicability | 0 | 27 | shell rules |
| risk_register | 0 | 29 | shell rules |
| control_library | **95** | 29 | **button-name 93** |
| evidence_centre | 5 | 34 | color-contrast 5, select-name 5 |
| internal_audit | 0 | 28 | shell rules, color-contrast 1 |
| iso42001 | 0 | 28 | shell rules, color-contrast 1 |
| live_monitoring | 0 | 29 | shell rules |
| reports_analytics | 0 | 28 | shell rules |
| vendors | 0 | 29 | shell rules |
| policies | 0 | 28 | shell rules |
| ztna_overview | 0 | **80** | **color-contrast 51** |
| settings | 0 | 31 | color-contrast 2 |
| **Totals** | **104** | **535** | nested-interactive 224, target-size 211, button-name 93, color-contrast 62, aria-prohibited-attr 19, label-content-name-mismatch 18, select-name 10 |

These tags report only critical and serious issues. A separate best-practice run on `my_work` added `heading-order` and `region`. Moderate and minor counts are not represented by this tag set.

### 5.3 Keyboard and landmarks (`my_work`)

Landmarks: 1 `main`, 1 `header`, **0 `nav`**, **no skip link**, `lang="en-IN"`. First 8 Tab stops: sidebar toggle → logo (**no visible focus**) → LIVE CCM → search → org switcher → Copilot → notifications (name "12") → help. Focus styling alternates between outline and box-shadow.

### 5.4 Performance

| Metric | Value | Method |
|---|---|---|
| Initial JS (index + preloads) | 8,447 KB raw / 2,124 KB gzip | Built `dist/` |
| Largest chunks | `index` 7,014 KB; `ComplianceWorkspace` 3,128 KB; `SkandaIntelligenceWorkspace` 1,205 KB; `vendor-docs` 970 KB | `vite build` |
| CSS | 865 KB / 90 KB gzip | `vite build` |
| Lighthouse, sign-in page (desktop, simulated) | Performance **54**, Accessibility **91**, FCP 1.4 s, LCP 1.4 s, **TBT 4,900 ms**, TTI 7.3 s, unused JS ≈ 5.4 MB | Lighthouse 12 |
| Lighthouse, `control_library` (desktop, simulated) | Performance **31**, Accessibility **84**, FCP 1.4 s, **LCP 29.1 s**, **TBT 8,300 ms**, CLS 0.004, unused JS ≈ 5.7 MB | Lighthouse 12 |
| Lighthouse, `command_center` (desktop, simulated) | Performance **31**, Accessibility **84**, FCP 1.4 s, **LCP 32.0 s**, **TBT 17,820 ms**, CLS 0.05, unused JS ≈ 4.6 MB | Lighthouse 12 |
| Lighthouse best-practices | Score not returned by the run (reported as null); not used | — |
| Lab (Playwright, unthrottled, container CPU) | `command_center` LCP 4.8 s, long-task blocking 3.7 s, 6,175 DOM nodes, 45 MB heap. `control_library` 2.0 s / 0.86 s / 2,905 nodes. `risk_register` 1.6 s / 0.47 s. `evidence_centre` 1.8 s / 0.69 s | PerformanceObserver |

Caveat: Lighthouse ran with `disableStorageReset` so it could keep the session state, so transfer sizes reflect a warm cache. CPU metrics (TBT/TTI) are unaffected.

---

## 6. Navigation map

**Current tree (13 sidebar groups, 115 entries):** Dashboard · My Work · Governance · Compliance · Zero Trust (ZTNA) · Risk · Controls & Evidence · Audit & Assurance · Documents & AI Policy · Assets & Third Parties · Reports & Insights · Skanda Intelligence · Service Management · Administration. Source: `Sidebar.tsx:253-560`.

**Proposed tree:** Home · My Compliance · Organisation · Risks & Controls · Evidence · Audits · AI Governance · Monitoring · Reports, with **Administration separated at the bottom**. The Copilot is a header toggle, not a destination.

**Mapping:** the group-level table and all 375 legacy keys with their new location, mode visibility and change type are in `docs/skanda-2.0/03-navigation-mapping.md` §3 and Appendix A. Every key needs a redirect because no URLs exist today. The redirect source is the legacy `activeModule` value, including values already stored in users' `localStorage`.

Summary by destination: My Compliance 88 · Monitoring 57 · Administration 50 · Risks & Controls 40 · Audits 40 · Organisation 29 · Reports 23 · Home 22 · AI Governance 9 · Evidence 9 · Onboarding 4 · Copilot 3 · Sign-in 1.

---

## 7. Top 10 priorities and phase plan

| # | Priority | Findings | Phase |
|---|---|---|---|
| 1 | Stop showing fabricated or contradictory numbers. Every metric has a source or an empty state. | D-01 | 4 (depends on Q1) |
| 2 | One token source (`designTokens.ts` → CSS vars → Tailwind `@theme`) with semantic light and dark roles | D-02, D-03, D-04, D-30 | 2 |
| 3 | Type scale with a 12 px floor and `tnum`; remove sub-11 px body text | D-05, D-06 | 2 |
| 4 | Consolidate primitives (Button, Badge, Input, Modal/Drawer, Tabs, Table) into the Premium library and migrate call sites | D-07, D-09 | 2 → 5 |
| 5 | URL route registry plus a single navigation config (sidebar, palette, breadcrumbs, redirects) | D-10, D-11, D-13, D-14 | 3 |
| 6 | Shell rebuild: header priority/overflow rules, rail at 1024, off-canvas at 768, landmarks, skip link, chrome reduction | D-15–D-19, D-21, D-23 | 3 |
| 7 | `PageLayout` with one H1, max two navigation layers, required loading/empty/error/no-permission slots | D-08, D-12, D-27 | 3 |
| 8 | Accessibility in primitives: names, focus ring, target size, dialogs, tables, live regions | D-20–D-26 | 2–3 |
| 9 | Initial bundle reduction: lazy exporters and charts; target ≥ 60 % cut in initial gzip JS | D-31, D-32 | 3 (shell) + 7 |
| 10 | Frontend test harness: Vitest + Testing Library, Playwright visual + axe, route-resolution test | D-35, D-36 | 2 (before any change) |

**Phase plan (as briefed, with gates):**

| Phase | Entry gate | Exit evidence |
|---|---|---|
| 2 Design system | Approval of this audit; Q1–Q6 answered | Tokens, contrast table, consolidated primitives, gallery at `/design-system` (dev flag), primitive tests and axe = 0 critical/serious |
| 3 Shell | Phase 2 approved | New sidebar, header and palette from one config; `PageLayout`; route-resolution test for 375 keys; before/after screenshots at all breakpoints |
| 4 Dashboard | Phase 3 approved; data sources confirmed | Command centre on real data or designed empty states; persona/mode variants |
| 5 Workspaces | Pilot (recommended: **Evidence**) signed off first | Then the remaining core workspaces |
| 6 AI & Monitoring | — | Copilot drawer, AI Governance, Monitoring, Reports |
| 7 Hardening | — | Responsive, accessibility, visual-regression and performance budgets |

**Budgets proposed from this baseline:** the initial JS gzip must not regress by more than 5 % at any phase, with a goal of ≤ 850 KB gzip after Phase 3. LCP < 2.5 s and INP < 200 ms on key pages (production build). Lighthouse accessibility ≥ 95 on redesigned pages.

---

## 8. Open questions (need your decision before Phase 2)

| # | Question | Options | Recommendation |
|---|---|---|---|
| Q1 | Most dashboard and workspace numbers come from seeded browser state or hard-coded services, and no real API exists for them (F-01, F-08, F-09). Rule 5 forbids backend changes and rule 6 forbids placeholders. | (a) Design phases show designed empty states wherever no real source exists, so screens will look sparse. (b) Sequence the backend "Platform Foundation" (SKANDA 2.0 Phase 1.5) before Phase 4. (c) Allow a clearly labelled demo tenant. | **(b) + (c)** for demos only, clearly badged "Demo data" |
| Q2 | Theme naming: the code calls dark mode `midnight`. Keep the name? | Keep / rename `dark` | Keep internally; label "Dark" in the UI |
| Q3 | Fonts: Inter (installed) for the UI, IBM Plex Mono (installed) for IDs; drop Josefin Sans? | — | Yes, unless Josefin is the logotype |
| Q4 | Brand hue: `#3157D5` (tokens file) or `#0F2747` navy (CSS)? | Either as base for the 50–950 scale | Deep navy-blue primary derived from `#0F2747`, with `#3157D5`-range as the interactive accent. To be shown as options in Phase 2. |
| Q5 | Pilot workspace for Phase 5 | Evidence / Risk / Compliance | **Evidence**: smallest surface and clearest status lifecycle (submitted ≠ verified ≠ effective) |
| Q6 | Test tooling (new dev dependencies): Vitest, @testing-library/react, @axe-core/playwright, Playwright test runner | Add / not | Add as devDependencies only (zero runtime bundle cost); justification in DDR-001 at Phase 2 |

### Note on Lighthouse vs lab numbers

Lighthouse applies simulated 4× CPU throttling. The unthrottled Playwright lab figures in §5.4 are therefore much lower, but both show the same ranking: `command_center` is the heaviest page, and main-thread blocking (not network) is the dominant cost.

---

## Status update

Priorities 1–10 were implemented on 2026-11-13. Results, before/after metrics and the status of each finding are in `02-implementation-report.md`. Screenshots taken after the changes are in `screenshots/after/`.
