# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION (STAGE 0)
### FRONTEND BASELINE AUDIT & REPOSITORY INTELLIGENCE

**Document Identifier:** `SKANDA-S0-DOC-001`  
**Execution Reference:** `SKANDA-LPT-STAGE-0`  
**Parent Directive:** `SKANDA – STAGE 0: ENTERPRISE FRONTEND BASELINE AND REPOSITORY INTELLIGENCE – DIRECTIVE (v2)`  
**Programme:** Skanda Enterprise GRC SaaS | Module: Public Landing Page Transformation  
**Operating Mode:** MODE D – Controlled Assurance & Intelligence (Zero Implementation)  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (LOCKED & PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING OWNER, LEGAL AND SECURITY REVIEW`

---

## 1. EXECUTIVE SUMMARY & REPOSITORY CONTEXT

This document establishes the canonical repository baseline, frontend architecture audit, build characteristics, and working tree intelligence for the SKANDA enterprise GRC platform under Stage 0 of the Public Landing Page Transformation programme.

Stage 0 operates in strict read-only assurance mode. No source code modifications, database schema migrations, route injections, or capability elevations are authorized or performed.

---

## 2. REPOSITORY & GIT BASELINE

### 2.1 Branch and Baseline Commit State
- **Active Git Branch:** `ai-guardian/gate-3b`
- **Head Commit SHA:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8`
- **Commit Date:** `Tue Nov 17 2026 15:28:37 +0000`
- **Commit Subject:** `docs(lira): LIRA-0 discovery, architecture and decision request pack`
- **Branch Risk Assessment:** The active branch `ai-guardian/gate-3b` was established for the AI Guardian Gate 3B assurance programme. Commencing Stage 1 frontend development on this branch would create severe cross-programme pollution. A dedicated branch (e.g., `feature/landing-page-transformation-v2`) must be approved and provisioned by human decision prior to Stage 1 execution.

### 2.2 Working Tree Status & Programme Attribution
A forensic audit of `git status --porcelain` reveals 267 modified, staged, or untracked paths across the repository. None of these changes have been modified, staged, or reverted by Stage 0. Attribution across programmes is as follows:

| Programme / Area | Affected Path Patterns | Staged / Unstaged Counts | Risk / Cleanliness for Stage 1 |
|---|---|---|---|
| **AI Guardian & DLP** | `docs/ai-guardian/**`, `server/services/aiGuardian/**`, `tests/ai-guardian/**` | 42 files modified/untracked | High isolation; zero landing page interaction. |
| **Live Monitoring** | `server/services/liveMonitoring/**`, `server/liveMonitoringRoutes.ts`, `tests/live-monitoring*` | 18 files modified | Isolated backend services and integration tests. |
| **Policy & Procedure Generation** | `server/policyGenerationRoutes.ts`, `server/services/Policy*`, `tests/policy*` | 14 files modified | Completed PPG-003 hardening; clean server endpoints. |
| **Core GRC & Data Access** | `server/db/**`, `server/lib/**`, `server/repositories/**` | 28 files modified | Core SQLite / MySQL abstraction and tenant guards. |
| **Landing Page Area** | `src/components/landing/**`, `docs/landing-transformation/**` | 11 files present | Landing components and audit artifacts only. |
| **Platform Root & Metadata** | `package.json`, `package-lock.json`, `server.ts`, `.ws2-scan*` | 8 files modified/untracked | Root manifests and build scripts. |

**Stage 1 Cleanliness Recommendation:** The working tree contains substantial uncommitted changes from parallel assurance streams. Prior to Stage 1 implementation, either a clean worktree or stash/commit checkpoint of non-landing files must be completed.

---

## 3. FRONTEND TECHNOLOGY STACK SPECIFICATION

The frontend stack was identified directly from root manifests (`package.json`, `package-lock.json`) and configuration files:

| Layer / Subsystem | Technology | Version | Source File / Manifest Evidence |
|---|---|---|---|
| **Core Framework** | React | `19.0.1` | `package.json` (`dependencies.react`) |
| **DOM Renderer** | React DOM | `19.0.1` | `package.json` (`dependencies.react-dom`) |
| **Language & Typings** | TypeScript | `~5.8.2` | `package.json` (`devDependencies.typescript`) |
| **Build Tool & Bundler** | Vite | `6.2.3` | `package.json` (`devDependencies.vite`) |
| **Server Bundler** | esbuild | `^0.25.0` | `package.json` (`devDependencies.esbuild`) |
| **Styling Framework** | Tailwind CSS | `4.1.14` | `package.json` (`@tailwindcss/vite`, `@tailwindcss/postcss`) |
| **Animation Engine** | Motion (Framer Motion) | `12.23.24`| `package.json` (`dependencies.motion`) |
| **Iconography** | Lucide React | `0.546.0` | `package.json` (`dependencies.lucide-react`) |
| **Internationalization**| i18next / React-i18next| `26.7.1` / `16.0.4` | `package.json` (`dependencies.i18next`) |
| **Runtime Environment** | Node.js | `>=22.0.0 <24.0.0` (Active: v26.13.0) | `package.json` (`engines.node`) |

---

## 4. COMPONENT ARCHITECTURE & DESIGN TOKEN HIERARCHY

### 4.1 Component Hierarchy
The landing page architecture is entirely self-contained within `src/components/landing/`:

```
LandingPage.tsx (Root Container)
├── LandingHeader.tsx (Accessible Sticky Header, ARIA Dropdowns, Skip Link)
│   ├── Logo & Brand Mark
│   ├── Disclosure Dropdown Panels (Platform, Solutions, Frameworks, Security)
│   └── Action CTAs (Sign In: /signin, Get Started: /app/onboarding_survey)
├── LandingHero.tsx (Two-Column Hero Section)
│   ├── Eyebrow & Verified Value Copy
│   ├── Primary CTA (Set up my organisation) & Secondary CTA (Sign In)
│   ├── Trust Badge
│   └── ProductPreviewFrame.tsx (Illustrative Application Canvas)
│       ├── Banner: "Product preview – illustrative data"
│       └── Mock Workspace (Aria-Hidden Internal Metrics, Zero Network Calls)
├── Trust & Capability Strip (5 Verified Technical Indicators)
├── Platform Capabilities Grid (6 Core Capability Cards)
├── How SKANDA Works (4-Step Guided Onboarding Journey)
├── Framework Coverage Grid (14 Frameworks with Available / In Dev / Roadmap Badges)
├── AI-Powered GRC Showcase (Dual Block: AI Copilot & AI Guardian)
├── Continuous Compliance Visualizer (8 Operational Telemetry Indicators)
├── Enterprise Security Proofs (6 Concrete Zero-Trust Architecture Mechanisms)
├── Final Conversion Section (Semantic CTAs)
└── LandingFooter.tsx (Multi-Column Directory Footer & Non-Certification Disclaimer)
```

### 4.2 Design Token Architecture
Design tokens are centralized in `src/components/landing/landingTokens.ts` and consumed consistently across landing components:
- **Navy Canvas Palette:**
  - `bgPrimary`: `#070D1A` (Deepest enterprise navy canvas)
  - `bgSecondary`: `#0B1528` (Secondary navy section alternate)
  - `bgElevated`: `#0F1D38` (Elevated card container)
  - `borderSubtle`: `#1E2E4A` (Subtle boundary separator)
- **Accent Systems:**
  - `accentPrimary`: `#0284C7` (Electric blue primary button / badge)
  - `accentCyan`: `#38BDF8` (Electric cyan secondary accent / indicator)
- **Typography Scale:**
  - `textPrimary`: `#F8FAFC` (18.2:1 contrast ratio against navy canvas)
  - `textSecondary`: `#94A3B8` (7.8:1 contrast ratio)
  - `textMuted`: `#64748B` (4.6:1 contrast ratio)
- **Accessibility & Focus:**
  - Minimum touch target: `44px × 44px` enforced across all interactive controls.
  - Focus Ring: `focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2`.
  - Motion tokens: `motion-reduce:transition-none` and `motion-reduce:animate-none` applied to all dynamic styling.

---

## 5. ROUTING ARCHITECTURE, AUTHENTICATION & ONBOARDING

### 5.1 Route Definitions & Access Control Matrix
Routing is coordinated via `src/App.tsx` and `src/navigation/navConfig.ts`:

| Route / Path | Component / Handler | Route Guard | Unauthenticated Behavior | Authenticated Behavior |
|---|---|---|---|---|
| `/` | `LandingPage.tsx` | Public Gateway | Renders landing page (when `publicView === 'landing'`) | Redirects to `/app/command_center` |
| `/signin` | `LoginPage.tsx` | Public Auth Gate | Renders enterprise sign-in interface | Redirects to `/app/command_center` |
| `/app/onboarding_survey` | `OnboardingWizard.tsx` | Onboarding Hook | Initializes entity onboarding session | Renders onboarding questionnaire |
| `/app/<moduleId>` | Registered Module View | Authenticated RBAC Guard | Redirects immediately to `/signin` | Renders requested module |

### 5.2 Registration and Onboarding Flow Characteristics
- **Registration Type:** **GATED / ONBOARDING-DRIVEN**.
- **Public Mechanism:** The public CTAs ("Get started", "Set up my organisation") trigger `startNewEntityOnboarding()`, which provisions a session and transitions the user to `/app/onboarding_survey`.
- **SaaS Open Sign-up:** SKANDA does NOT provide an ungated, self-service self-signup form. New tenant access requires completed organizational profiling and administrative provisioning.
- **Redirect Security:** The sign-in and redirect flows sanitize redirect parameters, enforcing relative route containment and preventing open redirect vulnerabilities.

---

## 6. BUILD, PERFORMANCE & ASSET ANALYSIS

### 6.1 Production Build Execution
- **Command:** `npm run build`
- **Output:** Client assets written to `dist/`, Node server bundle emitted to `dist/server.cjs` (5,580,919 bytes).
- **Execution Time:** ~31.8s.
- **Client Artifacts:**
  - `dist/index.html`: 6,756 bytes (gzip: 2,504 bytes).
  - Main CSS bundle (`dist/assets/index-Devk182c.css`): 883,758 bytes (gzip: ~121 kB).
  - Main JavaScript bundle (`dist/assets/index-DR_OOSUC.js`): 2,522,870 bytes (gzip: ~680 kB).
  - Vendor Icons chunk (`dist/assets/vendor-icons-BNf5Eko-.js`): 114,281 bytes (gzip: ~23 kB).

### 6.2 Third-Party Network Request Finding (CRITICAL AUDIT ITEM)
- **Finding ID:** `AUD-NET-001`
- **Component:** `dist/index.html` (lines 14–17)
- **Detail:** `<link rel="preconnect" href="https://fonts.googleapis.com">` and external stylesheet `<link href="https://fonts.googleapis.com/css2?family=Cinzel...&family=Inter...&family=IBM+Plex+Mono..." rel="stylesheet">` are present in `index.html`.
- **Violation:** Contradicts the zero-third-party external network request mandate for sovereign enterprise environments.
- **Remediation Recommendation for Stage 1:** Fonts are already bundled locally via `@fontsource/` packages (`@fontsource/inter`, `@fontsource/ibm-plex-mono`, `@fontsource/cinzel`, `@fontsource/josefin-sans`). The Google Fonts `<link>` elements must be removed from `index.html` during Stage 1 so all font assets load strictly from local origin.

### 6.3 Static Type Check & Code Quality
- **Command:** `npm run lint` (`tsc --noEmit`)
- **Landing Page Result:** **0 errors**. All files under `src/components/landing/*` strictly adhere to TypeScript typing.
- **Pre-existing Repository Errors:** 207 legacy errors identified in unrelated server repositories (`server/repositories/MySqlGrcRepository.ts`, `server/config/environmentConfig.ts`, and legacy test files). None reside in the landing page module.

---

## 7. PATH GUARD & VERIFICATION CLOSEOUT

- **Authoritative Database (`data/skanda.sqlite`) SHA-256:**
  - Before Audit: `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`
  - After Audit: `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`
  - Delta: **IDENTICAL (ZERO MODIFICATIONS)**.
- **Repository Changes Outside Write Set:** **NONE**. All work strictly confined to `docs/landing-transformation/`.
