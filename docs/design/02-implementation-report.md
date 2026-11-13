# SKANDA — Simplified Flow & Foundation Fixes: Implementation Report

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Scope | Top-10 priorities from `docs/design/01-design-audit.md` §7, the user flow (landing → onboarding → home), a step-by-step product tour, and the small security fixes that could be made safely |
| Baseline | The same working-tree snapshot used for the audit |
| Not changed | Database schema, API contracts (except the security fixes in §6), ZTNA code, uncommitted ZTNA work |

---

## 1. Summary

A first-time visitor now sees a **landing page** and a single path forward: **Get started → 4-step setup → Home → a guided tour**. Returning users choose **Sign in**. Every screen has a **real URL** (`/app/<page>`), the back button works, and old `?module=` links redirect.

The menu has **10 plain-language destinations** generated from one config. The same config drives breadcrumbs, the tour and the redirects for all 375 legacy screen keys.

Several fixes landed underneath the flow:

- **First-load JavaScript cut by 70 %**.
- **Text below 12 px cut from 65 % to 6 %** of rendered text.
- **Critical and serious accessibility issues cut from 639 to 109**.
- Several invented numbers removed.
- Three critical security defects closed.

## 2. The new flow (what a 10th-standard student sees)

```mermaid
flowchart LR
  A["Landing page  /"] -->|Get started| B["Setup step 1 of 4\nAbout your company"]
  A -->|Sign in| S["Sign-in  /signin"]
  S --> H
  B --> C["Step 2: What to include"] --> D["Step 3: Your starter documents"] --> E["Step 4: Confirm and start"]
  E --> H["Home  /app/command_center"]
  H --> T["Guided tour (11 short steps)\nstarts once, replay any time"]
  T --> M["Menu: Home · My Compliance · Organisation · Risks & Controls ·\nEvidence · Audits · AI Governance · Monitoring · Reports · Administration"]
```

| Misflow found | Evidence (before) | Fix |
|---|---|---|
| A new visitor was **signed in automatically** and dropped into a form for a placeholder company | `GRCContext.tsx:840-846` defaulted `isAuthenticated` to `true` | Default is now signed out. The visitor sees the landing page (`LandingPage.tsx`) |
| No landing or product page | Not found | `src/components/landing/LandingPage.tsx` explains the product in plain language. No invented statistics (enforced by a test) |
| Onboarding showed developer shortcuts ("Login as Admin", "Super Admin Portfolio", "+ Register New Entity") | `OnboardingWizard.tsx` header | Hidden behind `?demo=1` or `localStorage skanda_demo_tools=true` |
| You could open setup step 4 before finishing step 1 | `OnboardingWizard.tsx` steps were always clickable | Later steps are locked until earlier ones are done |
| Step names were jargon ("Scope & SoA", "Digital MoU") | `OnboardingWizard.tsx` | "About your company · What to include · Your starter documents · Confirm and start", each with a "what happens in this step" sentence |
| Two H1s and a repeated sales banner inside setup | `Phase1Registration.tsx:204-232` | Removed the duplicate banner; one H1 per page |
| Finishing setup left you on the setup page | `App.tsx` had no transition | You go to Home automatically, then the tour starts once |
| The welcome pop-up on Home showed made-up figures ("1,284 Verified Vault Items", "Stage 1 Ready") | `CommandCenterDashboard.tsx:150-160`, `WelcomeGuideModal` | Replaced by the step-by-step tour. The modal no longer opens by itself |
| ⌘K opened **two** search dialogs on top of each other | `App.tsx` rendered `CommandPalette` and `GlobalCommandPalette` with the same state | ⌘K opens page search; record search moved to **Alt+F** |
| No URLs; back button did nothing | State-only routing | `/app/<routeKey>` with history; `?module=` read for compatibility |

## 3. Product tour

`src/components/guidance/ProductTour.tsx` has 11 steps. Each step highlights the real control it describes (via `data-tour` attributes):

- Welcome
- The menu
- Home
- My Compliance
- Organisation
- Risks & Controls
- Evidence ("uploading is not the end — a reviewer must approve it")
- Audits
- Search
- AI assistant ("it never approves anything")
- Help

How it behaves:

- **Start and replay:** it starts once after setup. You can replay it from **"How to use SKANDA"** at the bottom of the menu, from Help, or from the footer.
- **Keyboard:** → / ← / Esc work, focus stays inside the dialog and returns afterwards.
- **Small screens:** if the highlighted control isn't visible, the step is centred and tells the user to open the menu.

Verified end to end in a real browser: all 11 steps step through and completion is remembered (§7).

## 4. The ten priorities

| # | Priority | Status | What was done | Evidence |
|---|---|---|---|---|
| 0 | Remove fabricated and contradictory numbers | **Partial** | Removed: header notification badge "12" and its hard-coded alerts (now built from real records); random "LIVE CCM ##ms" latency chip; action-bar fallbacks that showed "2 / 2 / 1" when the real count was 0; "Control Health 95.2 %" and the "96 %" readiness fallback; the monitoring widget's invented "72 controls / 94 % / 6 connectors" fallback (now an empty state); the welcome pop-up. The sidebar, action bar and notifications now use **one** tenant-scoped definition of "open audit problems". | `Header.tsx`, `GlobalTaskActionBar.tsx`, `PerspectiveActionHub.tsx`, `ContinuousComplianceWidget.tsx`. Remaining: server-side seeded figures (`ComplianceHealthService.ts`, monitoring seed) need backend Phase 1.5 — see §8 |
| 1 | One token source | **Done (foundation)** | Brand scale `primary-50…950` (#3157D5) and px type scale defined once in `designTokens.ts` and emitted as Tailwind theme tokens. A test fails if they drift. The `primary-*` classes the old sidebar used were **not defined at all** (no CSS was generated); they are now. | `src/styles/designTokens.ts`, `src/index.css` "SKANDA FOUNDATION TOKENS", `tests/ui/tokens.test.ts` |
| 2 | Type scale with a 12 px minimum | **Done** | The root font size of 13.5 px made `text-xs` render at 10.1 px and `text-sm` at 11.8 px, so the scale is now in px (xs 12, sm 13, base 14…). 11,494 arbitrary sizes of 8–11.5 px (504 files) were replaced with `text-xs`. Body text is 13 px. A test blocks any new sub-12 px class. | Share of text < 11 px: **64.8 % → 5.7 %** at 1440 px (the remainder is inline `style` and SVG chart labels) |
| 3 | Merge duplicate components into the Premium library | **Started** | Added `PageLayout` and `StateView` to the Premium library. Removed **83 unused imports** from `App.tsx`. Merged the duplicate command-palette behaviour. Button, Badge, Input, Modal and Tabs consolidation is **not** done; it needs call-site migration across 4,814 buttons (Phase 5 per workspace) | `src/components/ui/premium/PageLayout.tsx` |
| 4 | Real URLs + one navigation config | **Done** | `src/navigation/navConfig.ts` (10 destinations, plain labels, technical names as hints) plus `legacyRouteMap.ts` (all 375 keys, generated). Sidebar, breadcrumbs helper, tour and redirects read from it. | `tests/ui/navConfig.test.ts`: every App route key maps; every sidebar link exists |
| 5 | Header and sidebar for every width | **Done** | Sidebar rebuilt on the config: rail by default below 1280 px (choice remembered), off-canvas below 1024 px, Administration separated at the bottom, page filter, real badges. Header: language and readability move into the profile menu below 1024 px; theme moves there on phones; organisation name collapses to an icon below 1280 px; the guide bar and action bar are hidden on phones. | 0 header controls outside the viewport at 390 / 768 / 1024 px (was: clipped at 768 and 390) |
| 6 | One `PageLayout` with loading / empty / error states | **Done (primitive) / Partial (adoption)** | `PageLayout` + `StateView` (loading, empty, error with retry, no-permission). Every screen now loads inside a standard loading state, and a crash in one page shows an error state without taking down the menu (`ModuleErrorBoundary`). Individual workspaces are not yet migrated to `PageLayout` | `tests/ui/LandingAndLayout.test.tsx` |
| 7 | Accessibility in the base components | **Done for the shell** | Skip link, `<nav aria-label="Main">`, one visible focus ring everywhere (`:focus-visible`), sidebar rebuilt without nested interactive elements, ≥ 24 px targets, named buttons (notifications, control-library rows, logo), tour dialog focus management, global reduced-motion rule | axe critical + serious: **104 + 535 → 11 + 98** |
| 8 | Cut the first-load bundle by ≥ 60 % | **Done** | Screens lazy-loaded; 83 unused imports removed; jsPDF / docx / pptx / jszip / charts no longer preloaded; audit-binder modal loaded on demand | Initial JS **2,124 → 638 KB gzip (−70 %)**; raw 8,447 → 2,377 KB |
| 9 | Frontend test setup | **Done** | Vitest 3 + jsdom + Testing Library (dev-only dependencies). 5 files, 23 tests. Added to `npm test` together with the previously forgotten `governance-foundation` suite. | `vitest.config.ts`, `tests/ui/*`, `tests/unit/*` |

## 5. Design decision records

| DDR | Decision | Trade-off |
|---|---|---|
| DDR-001 | Add `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom` as **devDependencies** | Zero runtime bundle cost. The alternative (extending the `tsx` harnesses) cannot render React components |
| DDR-002 | Brand primary = **#3157D5** (the value already used by the sign-in page and `designTokens.ts`); navy #0F2747 is kept as a surface colour | Answers audit Q4 provisionally. Changing it later is one token edit |
| DDR-003 | Type scale in **px**, not rem | The 13.5 px root made rem sizes unreadable. Changing the root would have rescaled every spacing value on every page |
| DDR-004 | URL form `/app/<existing route key>` | Keeps every existing key and deep link working. Prettier slugs can come later via the same config |
| DDR-005 | New visitors are signed out by default | Removes the "auto-signed-in demo" behaviour. Demo shortcuts remain behind `?demo=1` |
| DDR-006 | Header items collapse into the profile menu by width instead of a separate overflow menu | Lazy and reversible; no new component needed |
| DDR-007 | Guide bar and action bar hidden below 768 px | Frees about 25 % of the phone screen. The same information is reachable through Home and the menu |
| DDR-008 | Record search (old `GlobalCommandPalette`) moved to **Alt+F** | Fixes two dialogs opening at once. ⌘K stays page search |

## 6. Security fixes (from `docs/skanda-2.0/12`)

| Finding | Fix | Test |
|---|---|---|
| F-03 Evidence upload: tenant from body + path traversal (Critical) | Tenant and uploader come from the token; without sign-in only safe identifiers are accepted. The vault refuses any path outside itself. | `tests/unit/securityQuickFixes.test.ts` (traversal rejected, no file written) |
| F-05 / F-07 Implementation journey: shared default tenant; approver name from `x-user-name` header (Critical / High) | Token tenant and token user are always used when signed in | same file (spoofed header ignored) |
| F-02 Webhook accepted unsigned events and a caller-supplied secret (Critical) | The secret is now held by the server (`SKANDA_WEBHOOK_SECRET`). A mismatched signature returns 401; unsigned events are rejected in production or when a secret is set. Signals are no longer marked as evidence. | `curl` with a forged secret → **401** |
| F-11 Workflow tasks returned every tenant's tasks (High) | Filtered to the caller's tenant | — |
| Runtime crashes found by `tsc` | `addToast` (didn't exist) in the AI Policy Generator and User Access screens; undefined `safeBase64Encode` in session rotation; `showToast` missing in two evidence modals | `tsc` errors 152 → 146 |

**Not fixed here** (need the backend Phase 1.5 decisions in `docs/skanda-2.0/00` D1–D4):

- F-01 global persistence file
- F-04 browser-simulated MFA/SSO
- tenant fallbacks on the other 13 routers
- hard-coded server metrics
- fallback secrets

## 7. Results (all from real runs)

Commands: `npx vitest run`; `npx tsx tests/<suite>.test.ts` ×14; `tsc --noEmit`; `vite build`; Playwright and axe scripts from the audit (same 16 routes × 5 widths × 2 themes); Lighthouse 12 (desktop).

| Metric | Before | After |
|---|---|---|
| Server/service suites | 14/14 pass (409 assertions) | 14/14 pass. `ztna-cae-pipeline` is timing-sensitive: 1 assertion failed twice while the screenshot job saturated the CPU, then passed 3/3 when idle; the original code behaves the same |
| Frontend tests | none | **23/23 pass** (5 files) |
| `tsc --noEmit` errors | 152 | **146** (none in new files) |
| Initial JS (gzip) | 2,124 KB | **638 KB (−70 %)** |
| CSS (gzip) | 90 KB | 85 KB |
| axe critical / serious (16 routes, 1440 px light) | 104 / 535 | **11 / 98** |
| Text rendered < 11 px | 64.8 % | **5.7 %** |
| Page-level horizontal overflow (160 captures) | 0 | 0 |
| Header controls outside viewport (390 / 768 / 1024) | clipped at 768 and 390 | **none** |
| Landmarks on `my_work` | no `nav`, no skip link | `nav`, `main`, `header`, skip link |
| Lighthouse — landing / sign-in | Perf 54 · A11y 91 · TBT 4,900 ms · TTI 7.3 s | **Perf 64 · A11y 95 · TBT 670 ms · TTI 2.3 s** |
| Lighthouse — `control_library` | Perf 31 · A11y 84 · TBT 8,300 ms | Perf 32 · **A11y 95** · TBT 6,230 ms |
| Lighthouse — `command_center` | Perf 31 · A11y 84 · TBT 17,820 ms | Perf 31 · A11y 88 · TBT 18,790 ms (the page's own rendering cost; redesign is Phase 4) |
| End-to-end flow (Playwright) | — | landing `/` → `/signin` → back → Get started → `/app/onboarding_survey` (1 H1, demo buttons hidden, 3 later steps locked, no menu) → Home `/app/command_center` → tour opens, 11 steps, completion saved → menu click → `/app/risk_register` → Back → Home → deep link `/app/evidence_centre` works → `/?module=soa` becomes `/app/soa` → ⌘K opens one dialog. **0 page errors** |

Screenshots: `docs/design/screenshots/after/` (160 captures plus `flow-*.jpg`), next to `baseline/`.

## 8. Quality gates

| Gate | Result |
|---|---|
| Touched shell uses tokens only | **Pass** for new files (`Sidebar`, `ProductTour`, `LandingPage`, `PageLayout`). Legacy pages still use raw palette classes (Phase 5) |
| No new duplicate components | **Pass**: `PageLayout`/`StateView` added to the Premium library; the old sidebar was replaced, not duplicated |
| Workflows, routes, legacy routes work | **Pass**: 375/375 keys map (test), flow verified in a browser |
| No feature disappeared | **Pass with notes**: the "LIVE CCM" header chip (random latency) and the header language/readability/theme controls on small screens moved into the menu or profile menu. The welcome modal is replaced by the tour. Demo shortcuts are behind a flag |
| No overlap / overflow at 1536–390 | **Partial**: page-level overflow 0; header fixed. Inside the Home page the "Compliance Radar" toolbar still overlaps at 390 px (Home redesign, Phase 4) |
| Light and dark consistent | **Pass** for the shell (both captured) |
| Loading / empty / error / no-permission states | **Pass** for the shell (route loading, crash fallback); per-workspace adoption pending |
| axe zero critical/serious | **Fail**: 11 / 98 remain (ZTNA colour contrast 50, Evidence Centre form labels, `aria-prohibited-attr` on Home) |
| Tests pass | **Pass** (see §7) |
| Performance budget | **Pass** for first load. `command_center` main-thread cost remains |
| Before/after comparison | **Pass** (`screenshots/baseline` vs `screenshots/after`) |

## 9. Findings status

| Finding | Status |
|---|---|
| D-01 Fabricated numbers | Partial (§4 row 0) |
| D-02, D-03 Tokens | Foundation done; legacy `--skanda-*` variables and spacing scale still to migrate |
| D-04 Dark mode via `!important` overrides | Open (Phase 2 continuation) |
| D-05 Small type | Done |
| D-06 Fonts | Open |
| D-07 Duplicate primitives | Started |
| D-08 Page headers / multiple H1 | Primitive done; onboarding fixed; workspaces pending |
| D-09 Overlays without dialog semantics | Shell overlays fixed; 300 legacy overlays pending |
| D-10, D-11 Routing and single navigation config | Done |
| D-12 Four navigation layers | Open (per-workspace) |
| D-13 Duplicate "Auditor Clean Room" label | Done (new sidebar labels) |
| D-14 Mis-homed routes | Done in navigation (the screens themselves are unchanged) |
| D-15–D-19 Header, mobile chrome, rail | Done |
| D-20–D-26 Accessibility | Shell done; content issues remain (11 / 98) |
| D-27 Missing states | Shell done |
| D-28 Motion | Global reduced-motion rule added |
| D-29, D-30 Decoration and status colours | Open |
| D-31 Bundle | Done |
| D-32 Main-thread cost | Open (Home) |
| D-33 Charts | Open |
| D-34 Jargon | Partial (menu, onboarding, tour) |
| D-35 Tests | Done |
| D-36 Strict TypeScript | Open |
| Architecture F-02, F-03, F-05 (implementation router), F-11 (workflow tasks) | Done (§6) |
| Architecture F-01, F-04, F-06, F-08, F-09, F-10, F-12–F-14 | Open: need Phase 1.5 decisions |

## 10. Open questions

1. **Server-side demo figures:** Home still shows server-seeded monitoring figures (72 controls, 94 %), while the client-side tiles show 0 %. Removing them changes API responses (out of frontend scope). Approve backend Phase 1.5?
2. Confirm **DDR-002** (brand #3157D5).
3. Confirm the **pilot workspace for `PageLayout` adoption**. Recommendation: Evidence.
4. The deployment currently opens on the **landing page**. Should the AI Studio demo deployment keep the demo shortcuts on (`skanda_demo_tools`)?
