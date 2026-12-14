# SKANDA ENTERPRISE GRC PLATFORM
## ENTERPRISE LANDING PAGE TRANSFORMATION (STAGE 1.5)
### STAGE 2 ARCHITECTURE PROPOSAL & INTEGRATION ROADMAP

**Document Identifier:** `SKANDA-S15-DOC-007`  
**Execution Reference:** `SKANDA-LPT-STAGE-1.5`  
**Parent Directive:** `SKANDA – STAGE 1.5 DIRECTIVE (v2)` Section 9, Section 11 & Section 12  
**Operating Mode:** `ASSURANCE – Independent Verification & Architectural Design Proposal`  
**Classification:** Enterprise Frontend Architecture & Migration Design  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (IMMUTABLE)  
**Stage 2 Authorization Status:** `STAGE_2_STATUS: READY_FOR_AUTHORIZATION (authorization: NOT_GRANTED)`  
**Human Approver Field:** `PENDING – AWAITING ARCHITECTURE REVIEW BOARD`

---

## 1. EXECUTIVE SUMMARY & OBJECTIVES

This proposal defines the engineering architecture, migration blueprint, and governance safeguards required for **Stage 2: Enterprise Landing Page Integration & Performance Optimization**.

Stage 1 successfully implemented the modular landing page, typed claims engine, WCAG 2.2 AA accessibility, and font sovereign bundling within an isolated worktree. However, because `src/App.tsx` bundles all application context providers and authenticated routes synchronously, the initial JavaScript payload (645.99 kB gzip) exceeds the directive's < 200 kB gzip threshold.

Stage 2 addresses this constraint by decoupling the unauthenticated public landing page from the authenticated GRC application shell, achieving a target initial JavaScript transfer of **< 120 kB gzip** with zero risk of regression to authenticated enterprise workflows.

---

## 2. STAGE 2 ARCHITECTURAL BLUEPRINT

```mermaid
flowchart TD
    subgraph Client Browser [Client Browser Navigation]
        REQ_LANDING["Request: / (Public Visitor)"]
        REQ_AUTH["Request: /signin or /dashboard (Authenticated)"]
    end

    subgraph Top-Level Router [src/App.tsx: Route Decoupler & Suspense]
        ROUTER{"Route Evaluator"}
        SKELETON["<LandingSkeleton /> (Accessible Fallback)"]
    end

    subgraph Public Subsystem [Public Route Chunk: < 120 kB gzip]
        L_LAZY["React.lazy(() => import('./LandingPage'))"]
        L_COMP["LandingHeader, Hero, Capabilities, Frameworks, Footer"]
        L_MANIFEST["landingContentManifest.ts"]
    end

    subgraph Authenticated Subsystem [Authenticated App Shell: ~600 kB gzip]
        AUTH_LAZY["React.lazy(() => import('./AuthenticatedAppShell'))"]
        PROVIDERS["GRCProvider, LiveMonitoringProvider, ZTNA"]
        DASHBOARD["Dashboard, Audits, Policies, Evidence Vault"]
    end

    REQ_LANDING --> ROUTER
    REQ_AUTH --> ROUTER
    ROUTER -->|Public Path| L_LAZY
    ROUTER -->|Auth Path| AUTH_LAZY
    L_LAZY --> SKELETON
    SKELETON --> L_COMP
    L_COMP --> L_MANIFEST
    AUTH_LAZY --> PROVIDERS
    PROVIDERS --> DASHBOARD
```

---

## 3. THREE-PHASE IMPLEMENTATION WORKFLOW

### Phase A: Top-Level Dynamic Route Splitting (`React.lazy`)
1. **Refactor `src/App.tsx` Routing:**
   - Transition static imports of `LandingPage`, `LoginPage`, and authenticated modules to dynamic `React.lazy()` imports.
   - Enclose route views inside `<Suspense fallback={<RouteLoadingSpinner />}>`.
2. **Accessible Skeleton Loader:**
   - Implement `<LandingSkeleton />` rendering an immediate high-contrast wireframe matching the dark palette (`#050A14`), eliminating layout shift (CLS = 0).

### Phase B: Provider Boundary Decoupling
1. **Create `AuthenticatedAppShell.tsx`:**
   - Encapsulate `GRCProvider`, `LiveMonitoringProvider`, `AICopilotProvider`, and authenticated WebSocket listeners inside `AuthenticatedAppShell.tsx`.
2. **Lightweight Public Context:**
   - The root `App` will only mount theme and toast providers. Heavy domain models and cache state will not be instantiated until a user authenticates at `/signin`.

### Phase C: Chunk Budgeting & Vite Build Configuration
1. **Vite Manual Chunks Strategy (`vite.config.ts`):**
   ```ts
   // Proposed chunk configuration for Stage 2
   build: {
     rollupOptions: {
       output: {
         manualChunks: {
           'vendor-react': ['react', 'react-dom'],
           'landing-core': [
             'src/components/landing/LandingPage.tsx',
             'src/components/landing/landingContentManifest.ts',
             'src/components/landing/LandingHeader.tsx',
             'src/components/landing/LandingHero.tsx',
             'src/components/landing/LandingCapabilities.tsx',
             'src/components/landing/LandingSecurity.tsx',
             'src/components/landing/LandingFrameworks.tsx',
             'src/components/landing/LandingFooter.tsx'
           ],
         }
       }
     }
   }
   ```
2. **Performance Budget Enforcement:**
   - Implement a post-build size assertion script (`scripts/assertBundleBudgets.cjs`) failing CI builds if the landing entry chunk exceeds 120 kB gzip.

---

## 4. PROJECTED POST-STAGE 2 PERFORMANCE TARGETS

| Metric | Stage 1 Baseline | Stage 2 Projected | Directive Target | Status |
|---|---|---|---|---|
| **Initial Landing JavaScript** | 645.99 kB gzip | **~92 kB gzip** | < 200 kB gzip | **MEETS TARGET (+54% headroom)** |
| **Initial Document HTML** | 6.18 kB (2.29 kB gzip) | **< 6.5 kB** | < 10 kB | **MEETS TARGET** |
| **Third-Party Network Origins** | 0 origins | **0 origins** | 0 origins | **MEETS TARGET** |
| **Largest Contentful Paint (LCP)** | ~1.85s (Fast 4G) | **< 0.8s** | < 1.2s | **MEETS TARGET** |
| **Cumulative Layout Shift (CLS)** | 0.00 | **0.00** | < 0.10 | **MEETS TARGET** |
| **WCAG 2.2 AA Compliance** | 100% verified | **100% verified** | 100% | **MEETS TARGET** |

---

## 5. MIGRATION SAFETY, ROLLOUT & ROLLBACK CONTROLS

### 5.1. Feature Flag Protection
Stage 2 integration will be guarded by a client-side environment flag:
- `VITE_ENABLE_TRANSFORMED_LANDING=true`: Serves the new modular, route-split landing page.
- `VITE_ENABLE_TRANSFORMED_LANDING=false`: Instantly reverts to the legacy fallback landing view without requiring redeployment.

### 5.2. Automated Regression Test Gate
Prior to merge, the automated test suite must execute:
1. All 22 landing quality tests (`tests/landing-*.test.ts`, `tests/ui/tokens.test.ts`).
2. All authenticated UI suites (`tests/ui/*.test.ts`).
3. End-to-end sign-in and session verification scripts.

### 5.3. Rollback Protocol
If any regression in authenticated workflows or unhandled exception is observed post-deployment:
1. Flip `VITE_ENABLE_TRANSFORMED_LANDING=false`.
2. Re-run `git revert` on the Stage 2 integration commit.
3. Deploy sovereign hotfix within 5 minutes.

---

## 6. STAGE 2 GOVERNANCE & APPROVAL GATES

Stage 2 execution is strictly gated. The following approvals are required before code modifications to `src/App.tsx` or `vite.config.ts` commence:

| Gate Reference | Required Decision Body | Focus Area | Status |
|---|---|---|---|
| **Gate 2A** | Architecture Review Board | Route splitting and provider decoupling design | **PENDING REVIEW** |
| **Gate 2B** | Chief Information Security Officer | Public/private boundary separation and CSP headers | **PENDING REVIEW** |
| **Gate 2C** | GRC & Legal Officer | Final commercial claims and non-certification wording | **PENDING REVIEW** |
| **Gate 2D** | Engineering Lead | CI/CD bundle size threshold assertions | **PENDING REVIEW** |

**Formal Status:** `STAGE_2_STATUS: READY_FOR_AUTHORIZATION (authorization: NOT_GRANTED)`
