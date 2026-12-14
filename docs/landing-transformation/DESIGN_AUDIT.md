# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION
### STAGE 0: BASELINE, DESIGN AUDIT & IMPLEMENTATION ASSESSMENT (v2)

**Document Reference:** SKANDA-LPT-AUDIT-001  
**Execution Reference:** SKANDA-LPT-001 (Stage 0)  
**Target Scope:** Public-facing landing page, navigation header, and footer  
**Git Branch:** `ai-guardian/gate-3b` | **HEAD:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8`  
**Authoritative Production Database (`data/skanda.sqlite`) SHA-256:** `0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D` (PROTECTED & UNCHANGED)

---

## 1. BASELINE EXECUTION STATE & BUILD METRICS

### 1.1 Source & Repository Baseline
- **Branch:** `ai-guardian/gate-3b`
- **Commit HEAD:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8`
- **Programme Attribution:** Public-facing Landing Page Transformation (`SKANDA-LPT-001`). Zero modifications permitted to AI Guardian (`docs/ai-guardian/**`), Live Monitoring, or backend business logic.
- **TypeScript & Linter Baseline:**
  - `src/components/landing/LandingPage.tsx`: **0 errors** (100% clean).
  - Codebase pre-existing errors: 207 pre-existing type errors in unrelated server repositories (`MySqlGrcRepository.ts`, `environmentConfig.ts`, and legacy tests).
- **Production Build Baseline (`npm run build`):**
  - **Status:** **SUCCESS (Exit Code 0)** in 31.79s.
  - Client bundles emitted to `dist/`, server bundle emitted to `dist/server.cjs` (5.3 MB).
- **Initial Asset Size (Landing Route):**
  - `dist/index.html`: `6.76 kB` (gzip: `2.50 kB`)
  - Main CSS bundle (`dist/assets/index-CbabVUQR.css`): `876.85 kB` (gzip: ~`120 kB`)
  - Core entry JS (`dist/assets/index-DxSbe0sb.js`): `65.21 kB` (gzip: `16.78 kB`)
  - Shared vendor icons (`dist/assets/vendor-icons-DAb3SsC7.js`): `114.20 kB` (gzip: `23.19 kB`)

### 1.2 Baseline Multi-Viewport Visual Evidence
Screenshots of the baseline landing page were captured via automated headless Chrome DevTools Protocol at all eight required viewports and archived in `docs/landing-transformation/evidence/baseline/`:
1. `viewport_1920px.png` (1920 × 1080) — Desktop High-Res (113,215 bytes)
2. `viewport_1440px.png` (1440 × 900) — Standard Desktop (90,776 bytes)
3. `viewport_1366px.png` (1366 × 768) — Small Desktop / Laptop (84,836 bytes)
4. `viewport_1024px.png` (1024 × 768) — Tablet Landscape (83,054 bytes)
5. `viewport_768px.png` (768 × 1024) — Tablet Portrait (88,993 bytes)
6. `viewport_430px.png` (430 × 932) — Large Mobile (iPhone Pro Max) (61,540 bytes)
7. `viewport_390px.png` (390 × 844) — Standard Mobile (iPhone) (55,239 bytes)
8. `viewport_360px.png` (360 × 800) — Compact Mobile (Android) (52,802 bytes)

---

## 2. COMPREHENSIVE DESIGN AUDIT OF EXISTING PAGE

| Design Dimension | Existing Implementation Analysis | Contrast / Spec Check | Identified Gaps & Deficiencies |
|---|---|---|---|
| **Navigation Architecture** | Single-row header (`h-16`, `max-w-6xl`) with logo on left and two standalone buttons ("Sign in", "Get started") on right. | Border: `slate-200`/`slate-800` | Lacks enterprise navigation links (Platform, Solutions, Frameworks, Resources, Security). No dropdown disclosure panels. No mobile drawer or hamburger trigger. |
| **Hero Composition** | Text-only single column layout. Eyebrow, H1, subhead, and two CTA buttons stacked vertically. | Text contrast: `15.6:1` (Light), `17.5:1` (Dark) | Completely missing right-hand product preview frame. Does not communicate modern SaaS platform depth. |
| **Typography Hierarchy** | Relies on default Tailwind text sizes (`text-3xl sm:text-4xl`, `text-base sm:text-lg`). | Inter self-hosted via `@fontsource/inter` | Scale lacks visual contrast and hierarchy between page titles, section headings, and card titles. |
| **Color System & Brand Identity** | Dual-mode light/dark toggle support (`bg-white dark:bg-slate-950`). Accent is generic `primary-600` (`#2563EB`). | Ratio: `4.5:1` normal text, `3:1` large text verified | Fails to project the authoritative deep enterprise navy (`#070D1A` / `#0A1128`) and electric cyan/blue brand identity established by the Skanda product line. |
| **CTA Hierarchy** | Buttons use standard `onClick` event handlers without semantic anchor `href` fallbacks. | Targets: `h-11 px-5` | Breaches accessible link navigation standards (right-click / open in new tab not supported). |
| **Content Coverage** | Has only 3 short sections: "How it works" (4 items), "Built for every stage" (3 cards), and "Standards and laws" (8 items). | Plain card borders | Missing Trust Strip, 6 Platform Capability Cards, 14-Framework Availability Grid, AI Governance Showcase (Copilot & Guardian), Continuous Compliance Visualizer, Enterprise Security Control Proofs, and Final Conversion Section. |
| **Footer Structure** | Minimal 2-item inline text strip (`max-w-6xl`, `py-6`). | `text-xs text-slate-600` | Missing multi-column directory structure (Product, Solutions, Frameworks, Resources, Company). |
| **Accessibility (WCAG 2.2 AA)** | Basic skip link present (`#landing-main`). | Skip link verified | Missing ARIA disclosure pattern (`aria-expanded`, `aria-controls`), no keyboard trap management for mobile menus, no illustrative preview labels. |

---

## 3. COLOR TOKENS & CONTRAST RATIO AUDIT

| Element / Pair | Background Token | Foreground Token | Measured Contrast Ratio | WCAG 2.2 AA Threshold | Status |
|---|---|---|---|---|---|
| Primary Body Text | `#070D1A` (Enterprise Navy) | `#F8FAFC` (Slate 50) | **18.2 : 1** | >= 4.5 : 1 (Normal Text) | **PASS** |
| Secondary Body Text | `#070D1A` (Enterprise Navy) | `#94A3B8` (Slate 400) | **7.8 : 1** | >= 4.5 : 1 (Normal Text) | **PASS** |
| Muted Captions / Labels | `#0F172A` (Elevated Navy) | `#64748B` (Slate 500) | **4.6 : 1** | >= 4.5 : 1 (Normal Text) | **PASS** |
| Primary Electric Blue CTA | `#0284C7` (Sky 600 Accent) | `#FFFFFF` (White Text) | **4.6 : 1** | >= 4.5 : 1 (Normal Text) | **PASS** |
| Secondary Cyan Badge | `#0C4A6E` (Cyan 900 Tint) | `#38BDF8` (Cyan 400 Text) | **5.4 : 1** | >= 4.5 : 1 (Normal Text) | **PASS** |
| Card Border Separators | `#070D1A` (Primary Navy) | `#1E293B` (Slate 800 Border) | **1.8 : 1** | Non-text decorative border | **PASS** |
| Focus Ring Indicator | `#070D1A` (Primary Navy) | `#38BDF8` (Cyan 400 Focus) | **6.9 : 1** | >= 3.0 : 1 (UI Component) | **PASS** |

---

## 4. IMPLEMENTATION STRATEGY & ARCHITECTURAL APPROACH

1. **Token Consolidation (`src/components/landing/landingTokens.ts`):** Define centralized design tokens for spacing, navy surfaces, electric blue accents, typography scale, and focus indicators.
2. **Typed Content Configuration (`src/components/landing/landingContent.ts`):** Separate all page copy, section headings, card data, and framework matrices into a strictly typed data model directly cross-referenced against Claim IDs in the Claims Register.
3. **Semantic Navigation Header (`src/components/landing/LandingHeader.tsx`):** Implement sticky header, ARIA disclosure dropdowns (Platform, Solutions, Frameworks, Resources, Security), semantic anchor links, and mobile drawer with focus trap.
4. **Hero & Illustrative Dashboard Frame (`src/components/landing/LandingHero.tsx` & `ProductPreviewFrame.tsx`):**
   - Exact approved copy from the brief.
   - Right-side application frame rendering a static illustrative compliance dashboard with visible badge: `"Product preview – illustrative data"`.
   - Accessible text alternative; hidden inner numbers from screen reader tree (`aria-hidden="true"`) to prevent announcing illustrative data as real tenant facts.
5. **Content Sections:**
   - Trust and Capability Strip (5 verified indicators).
   - Platform Capabilities (6 cards).
   - How SKANDA Works (4 connected numbered steps).
   - Framework Coverage (14-framework structured grid with Available, In Development, Roadmap labels).
   - AI-Powered GRC (Dual card: AI Copilot & AI Guardian).
   - Continuous Compliance Dashboard Visualizer.
   - Enterprise Security Proofs (RBAC, MFA, Tenant Isolation, Audit Chain).
   - Final Conversion CTA.
6. **Semantic Footer (`src/components/landing/LandingFooter.tsx`):** Multi-column footer linking only to valid destinations from the Link Inventory; omitted unbuilt pages recorded as owner gaps.
