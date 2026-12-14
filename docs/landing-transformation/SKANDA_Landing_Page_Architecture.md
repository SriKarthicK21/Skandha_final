# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION (STAGE 0)
### LANDING PAGE ARCHITECTURE & RUNTIME AUDIT

**Document Identifier:** `SKANDA-S0-DOC-002`  
**Execution Reference:** `SKANDA-LPT-STAGE-0`  
**Parent Directive:** `SKANDA – STAGE 0: ENTERPRISE FRONTEND BASELINE AND REPOSITORY INTELLIGENCE – DIRECTIVE (v2)`  
**Scope:** Landing Page Component Hierarchy, Routing, Data Sources & Runtime Network Inventory  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (LOCKED & PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING OWNER, LEGAL AND SECURITY REVIEW`

---

## 1. ARCHITECTURE OVERVIEW & ENTRY MECHANISM

The SKANDA landing page is a client-rendered Single Page Application (SPA) view mounted conditionally at the root pathname (`/`) when the visitor is unauthenticated.

### 1.1 Entry Point & Routing Flow
```
Browser Request: GET /
       │
       ▼
index.html (Boot Loader & Inline Theme Script)
       │
       ▼
src/main.tsx (React 19 Root Initialization)
       │
       ▼
src/App.tsx (Root Application Container)
       │
       ├── State: isAuthenticated (false)
       ├── State: publicView ('landing')
       └── Active Module Check: activeModule !== 'login'
               │
               ▼
src/components/landing/LandingPage.tsx (Public Landing Surface)
```

If the visitor has an active authenticated session token, `App.tsx` redirects the visitor from `/` to `/app/command_center`. If the visitor navigates explicitly to `/signin`, `publicView` is set to `'signin'` and `LoginPage.tsx` is rendered.

---

## 2. COMPONENT ASSEMBLY MAP & DATA SOURCES

### 2.1 Component Assembly Matrix

| Section / Component | Source File | Shared with App? | Data Source | Styling System | Build Chunk |
|---|---|---|---|---|---|
| **Page Container** | `src/components/landing/LandingPage.tsx` | No (Landing only) | Static props | Tailwind v4 (`LANDING_TOKENS`) | `index-DR_OOSUC.js` |
| **Sticky Navigation** | `src/components/landing/LandingHeader.tsx` | No | `landingContent.ts` | Tailwind v4 + Lucide icons | `index-DR_OOSUC.js` |
| **Hero Section** | `src/components/landing/LandingHero.tsx` | No | `landingContent.ts` | Tailwind v4 (Two-column grid) | `index-DR_OOSUC.js` |
| **Product Preview** | `src/components/landing/ProductPreviewFrame.tsx` | No | Static typed mock (Zero API) | Tailwind v4 + SVG Icons | `index-DR_OOSUC.js` |
| **Trust Strip** | Inline in `LandingPage.tsx` | No | `landingContent.ts` | Tailwind v4 (`lg:grid-cols-5`) | `index-DR_OOSUC.js` |
| **Capabilities Grid** | Inline in `LandingPage.tsx` | No | `landingContent.ts` | Tailwind v4 (`lg:grid-cols-3`) | `index-DR_OOSUC.js` |
| **How It Works** | Inline in `LandingPage.tsx` | No | `landingContent.ts` | Tailwind v4 (`lg:grid-cols-4`) | `index-DR_OOSUC.js` |
| **Frameworks Grid** | Inline in `LandingPage.tsx` | No | `landingContent.ts` | Tailwind v4 (`xl:grid-cols-4`) | `index-DR_OOSUC.js` |
| **AI GRC Showcase** | Inline in `LandingPage.tsx` | No | `landingContent.ts` | Tailwind v4 (`lg:grid-cols-2`) | `index-DR_OOSUC.js` |
| **Continuous Compliance**| Inline in `LandingPage.tsx` | No | `landingContent.ts` | Tailwind v4 (`lg:grid-cols-4`) | `index-DR_OOSUC.js` |
| **Security Proofs** | Inline in `LandingPage.tsx` | No | `landingContent.ts` | Tailwind v4 (`lg:grid-cols-3`) | `index-DR_OOSUC.js` |
| **Final Conversion** | Inline in `LandingPage.tsx` | No | `landingContent.ts` | Tailwind v4 (Gradient container) | `index-DR_OOSUC.js` |
| **Directory Footer** | `src/components/landing/LandingFooter.tsx` | No | `landingContent.ts` | Tailwind v4 (`lg:grid-cols-5`) | `index-DR_OOSUC.js` |
| **Design Tokens** | `src/components/landing/landingTokens.ts` | No | Pure constants | TypeScript / Tailwind tokens | `index-DR_OOSUC.js` |
| **Content Config** | `src/components/landing/landingContent.ts` | No | Pure constants | Typed TypeScript object | `index-DR_OOSUC.js` |

### 2.2 Reusable Components & Cross-Module Blast Radius
A major architectural virtue of the current landing page implementation is that **zero landing components are imported into authenticated portal modules**. The entire tree under `src/components/landing/` is isolated from internal GRC dashboards (`ComplianceWorkspace.tsx`, `RiskWorkspace.tsx`, etc.). Consequently:
- Modifying landing page design tokens, layout, or copy carries **zero blast radius** to authenticated workflows.
- Only shared global libraries (`lucide-react`, `@fontsource/*`, `tailwindcss`) are shared across bundles.

---

## 3. RESPONSIVE DESIGN & LAYOUT MECHANISM

The landing page enforces fluid responsiveness using standard Tailwind CSS v4 breakpoints:

| Breakpoint Key | Minimum Viewport Width | Typical Target Device Class | Responsive Layout Adaptation |
|---|---|---|---|
| **Default (Mobile)** | `< 640px` | Smart Phones (360px, 390px, 430px) | Single column layout; full-width stacked CTAs; horizontal menu hidden; accessible hamburger drawer active; product preview simplified. |
| **`sm:`** | `640px` | Large Phones / Phablets | 2-column trust strip; side-by-side action buttons. |
| **`md:`** | `768px` | Small Tablets (Portrait) | 2-column capabilities; 2-column journey steps. |
| **`lg:`** | `1024px` | Tablets (Landscape) / Small Laptops | 5-column trust strip; 3-column capabilities; 4-column journey; two-column hero (7 cols copy / 5 cols preview); full desktop header active. |
| **`xl:`** | `1280px` | Standard Desktop (1366px, 1440px) | 4-column framework coverage grid; maximum container width (`max-w-7xl`). |
| **`2xl:`** | `1536px` | Large Desktop / Ultra-wide (1920px) | Centered container with balanced negative margins; no horizontal clipping. |

---

## 4. TYPOGRAPHY, ICONS & ANIMATION IMPLEMENTATIONS

### 4.1 Typography Strategy
- **Primary Body Font:** `Inter` (weights: 400, 500, 600, 700). Self-hosted via `@fontsource/inter`.
- **Monospace Font:** `IBM Plex Mono` (weights: 400, 500, 600). Self-hosted via `@fontsource/ibm-plex-mono`.
- **Display Accent Fonts:** `Cinzel` and `Josefin Sans`. Self-hosted via `@fontsource/cinzel` and `@fontsource/josefin-sans`.
- **Loading Strategy:** Local font bundling in `dist/assets/` via Vite asset hashing.

### 4.2 Iconography
- **Library:** `lucide-react` version `0.546.0`.
- **Tree Shaking:** All icons are individually imported as discrete named exports (`ArrowRight`, `ShieldCheck`, `CheckCircle2`, `Lock`, `Database`, `Activity`, `Sparkles`, `Bot`, `ChevronDown`, `Menu`, `X`, etc.).
- **Accessibility:** All decorative icons include `aria-hidden="true"`.

### 4.3 Animation & Motion Handling
- **Library:** `motion` (Framer Motion v12.23.24) and Tailwind CSS transitions.
- **Accessibility Requirement:** `prefers-reduced-motion` is strictly respected:
  - Transition tokens specify `motion-reduce:transition-none`.
  - Pulse animations specify `motion-reduce:animate-none`.
  - No auto-scrolling, infinite parallax, or layout-shifting animations exist.

---

## 5. RUNTIME REQUEST INVENTORY & NETWORK SECURITY

### 5.1 Network Request Inventory (Initial Page Load at `/`)

| Request Target / Origin | Resource Type | Initiator | Cache Policy | Audit Classification |
|---|---|---|---|---|
| `GET /` | `document` (HTML) | Browser Navigation | `no-cache` / 200 OK | LOCAL_ORIGIN (Valid) |
| `GET /assets/index-Devk182c.css` | `stylesheet` (CSS) | `index.html` link tag | Immutable / 200 OK | LOCAL_ORIGIN (Valid) |
| `GET /assets/index-DR_OOSUC.js` | `script` (ESM) | `index.html` script tag | Immutable / 200 OK | LOCAL_ORIGIN (Valid) |
| `GET /assets/vendor-icons-BNf5Eko-.js`| `script` (ESM) | Dynamic preload | Immutable / 200 OK | LOCAL_ORIGIN (Valid) |
| `GET /favicon.svg` | `image/svg+xml` | Browser icon check | Cached / 200 OK | LOCAL_ORIGIN (Valid) |
| `GET /assets/*.woff2` | `font/woff2` | `@fontsource` imports | Cached / 200 OK | LOCAL_ORIGIN (Valid) |
| `CONNECT https://fonts.googleapis.com`| `preconnect` | `index.html` line 14 | Network handshake | **THIRD_PARTY_ORIGIN (DEFECT)** |
| `GET https://fonts.googleapis.com/...`| `stylesheet` (CSS) | `index.html` line 16 | External CSS fetch | **THIRD_PARTY_ORIGIN (DEFECT)** |
| `GET https://fonts.gstatic.com/...` | `font/woff2` | External stylesheet | External font fetch | **THIRD_PARTY_ORIGIN (DEFECT)** |

### 5.2 Storage & Cookie Assessment
- **Cookies:** **ZERO cookies set on landing load**. The session cookie is only provisioned upon explicit authentication against `/api/v1/auth/login`.
- **Local Storage:**
  - `grc_portal_theme_mode`: Read by early inline boot script to prevent theme flash (FOUC).
  - `grc_portal_theme` / `skanda_theme`: Read-only theme preferences.
  - Zero sensitive tokens or tenant identifiers are stored on landing page load.

---

## 6. AUDIT FINDINGS & RECOMMENDATIONS

1. **Defect `ARC-DEF-001` (External Google Fonts Dependency):**
   - *Severity:* Medium (Security & Sovereignty).
   - *Impact:* Violates sovereign zero-third-party network request requirement.
   - *Remediation:* Remove external `<link rel="preconnect">` and Google Fonts `<link rel="stylesheet">` from `index.html`. Rely entirely on the pre-installed `@fontsource/*` packages.
2. **Architecture Strength `ARC-STR-001` (Pure Isolation):**
   - *Impact:* Landing page components are 100% isolated from authenticated portal views. Stage 1 visual enhancements can proceed with zero regression risk to core GRC workflows.
3. **Architecture Strength `ARC-STR-002` (Zero Data Exposure):**
   - *Impact:* `ProductPreviewFrame.tsx` executes zero API calls, uses strictly synthetic fixtures, and marks inner metrics `aria-hidden="true"`, preventing screen-reader or network leakage.
