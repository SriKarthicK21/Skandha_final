# SKANDA 2.0 – Phase 1 Refined Implementation Work Packages (P0 Decomposition)
**Document Reference:** `docs/skanda-2.0/22-phase1-implementation-work-packages.md`  
**Execution Gate:** Gate 2.1 – Workstream 8 Deliverable  
**Timestamp:** 2026-11-13T11:25:00+05:30  
**Status:** Complete Independent Due-Diligence Review  

---

## Document Metadata

- **Purpose:** Decompose the initial monolithic P0 Phase 1 implementation into five discrete, independently reviewable, and testable work packages: Phase 1A (Repository Baseline & Backup Readiness), Phase 1B (Tenant Security Foundation), Phase 1C (Unified API Client), Phase 1D (Canonical Navigation Registry), and Phase 1E (Integrated Verification & Gate 3 Sign-Off). Define technical scope, file modification lists, dependencies, database impacts, API impacts, security impacts, test plans, acceptance criteria, and rollback strategies for each work package.
- **Sources Inspected:**
  - `docs/skanda-2.0/13-implementation-roadmap.md` (Gate 2 High-Level Roadmap)
  - `server/db/sqliteManager.ts`, `server/repositories/SqliteGrcRepository.ts`, `server/repositories/GrcRepositoryFactory.ts`
  - `src/App.tsx`, `src/components/Sidebar.tsx`, `src/services/*.ts`
  - Git commit history (`641d723`) and automated test runner (`npm test`)
- **Key Findings:**
  1. Attempting to deploy tenant security hardening, API client standardization, and navigation registry refactoring in a single monolithic deployment introduces extreme risk of cascading regressions.
  2. Breaking Phase 1 into 5 discrete sub-phases (1A $\rightarrow$ 1B $\rightarrow$ 1C $\rightarrow$ 1D $\rightarrow$ 1E) guarantees that each increment can be independently tested, verified, and rolled back without affecting the others.
  3. Strict rule: No work package can proceed until the preceding package passes 100% of its automated acceptance criteria.

---

## 1. Phase 1 Work Package Decomposition Overview

```mermaid
flowchart TD
    P1A[Phase 1A: Repository Baseline & Verified Backup] -->|Gate A Passed| P1B[Phase 1B: Tenant Security & Repository Hardening]
    P1B -->|Gate B Passed| P1C[Phase 1C: Unified API Client & Bearer Injection]
    P1C -->|Gate C Passed| P1D[Phase 1D: Canonical Route Registry & App.tsx Refactor]
    P1D -->|Gate D Passed| P1E[Phase 1E: Integrated Multi-Tenant Verification & Gate 3 Cut]
```

---

## 2. Detailed Work Package Specifications

---

### Work Package 1A: Repository Baseline & Backup Restoration Readiness
- **Objective:** Establish an immutable baseline of the repository, verify 100% passing automated tests, execute SQLite WAL checkpoint, and mathematically verify database backup restoration before any code changes.
- **Scope:**
  - Record current git HEAD SHA (`641d723`) and verify clean working tree.
  - Run full automated test suite (`npm test`) and record baseline (448/448 passing assertions across 13 test files).
  - Execute database WAL checkpoint (`PRAGMA wal_checkpoint(TRUNCATE);`).
  - Create verified cold copy of `data/skanda.sqlite` to `data/backups/skanda_pre_phase1.sqlite`.
  - **Mandatory Restoration Test:** Connect to `skanda_pre_phase1.sqlite` via independent test script, run `PRAGMA integrity_check;`, assert row counts match live database.
- **Files Likely to Change:**
  - `scripts/verify-backup.ts` (new verification script).
  - `docs/verification/phase1a-baseline-report.md`.
  - Zero application code modified.
- **Dependencies:** None.
- **Database Impact:** Read-only checkpoint; zero schema mutations.
- **API Impact:** None.
- **Security Impact:** Guarantees zero data loss capability in the event of subsequent deployment failures.
- **Test Plan:** Run `npx tsx scripts/verify-backup.ts`; run `npm test`.
- **Acceptance Criteria:**
  - [ ] Git working tree recorded and verified.
  - [ ] 13/13 test suites pass (448/448 assertions).
  - [ ] `PRAGMA integrity_check` returns `ok`.
  - [ ] Restoration script mounts backup and queries `tenants` table with exact count match.
- **Rollback Strategy:** N/A (read-only baseline).
- **Deployment Gate:** Gate 1A Sign-Off required before modifying any source code in Phase 1B.

---

### Work Package 1B: Tenant Security Foundation & Repository Hardening
- **Objective:** Eliminate IDOR vulnerabilities and static context leakage in the database repository layer.
- **Scope:**
  - Remove mutable static context `private static tenantContext` from `server/repositories/GrcRepositoryFactory.ts`.
  - Refactor `server/repositories/SqliteGrcRepository.ts` to require `tenantId` parameter on all query methods (fix `organizations.getOrganization(tenantId, id)`).
  - Implement request-scoped repository binding in Express middleware (`req.grcStore = new ScopedGrcRepository(req.user.tenantId)`).
  - Build automated cross-tenant security test suite (`tests/security/cross-tenant-isolation.test.ts`).
- **Files Likely to Change:**
  - `server/repositories/GrcRepositoryFactory.ts`
  - `server/repositories/SqliteGrcRepository.ts`
  - `server/repositories/types.ts`
  - `server.ts` (middleware injection)
  - `tests/security/cross-tenant-isolation.test.ts` (new test suite)
- **Dependencies:** Phase 1A complete.
- **Database Impact:** None (pure code hardening of query parameters).
- **API Impact:** Internal caller signatures updated; HTTP API contracts remain 100% backward compatible.
- **Security Impact:** Eliminates the highest-priority cross-tenant data leakage vulnerability in the platform.
- **Test Plan:** Run `tests/security/cross-tenant-isolation.test.ts` (10 cross-tenant scenarios); run `npm test`.
- **Acceptance Criteria:**
  - [ ] Tenant B token attempting to query Tenant A organization ID returns HTTP 404.
  - [ ] Zero static fields exist on `GrcRepositoryFactory`.
  - [ ] 50 concurrent requests alternating between Tenant A and Tenant B tokens execute without data cross-bleeding.
- **Rollback Strategy:** Git revert of Phase 1B commit restores previous repository signatures.
- **Deployment Gate:** Gate 1B Sign-Off required before Phase 1C.

---

### Work Package 1C: Unified API Client & Bearer Token Injection
- **Objective:** Standardize all frontend HTTP network communication through a centralized client with automatic Bearer token injection, session refresh, and RFC 7807 error parsing.
- **Scope:**
  - Implement `src/services/api/apiClient.ts` as specified in Deliverable 21.
  - Refactor all 35 service files in `src/services/` to replace raw `window.fetch()` with `apiClient.get()`, `apiClient.post()`, `apiClient.put()`, `apiClient.delete()`.
  - Eliminate all hardcoded `?tenantId=...` query parameters from frontend service calls.
  - Standardize authentication token storage on key `'skanda_auth_token'`.
  - Implement global 401 interception dispatching `skanda:auth_expired` custom event.
- **Files Likely to Change:**
  - `src/services/api/apiClient.ts` (new client).
  - `src/services/continuousComplianceService.ts`
  - `src/services/onboardingClientService.ts`
  - `src/services/governanceFoundationService.ts`
  - `src/services/iso27001BreakdownService.ts`
  - `src/services/*.ts` (remaining service files).
- **Dependencies:** Phase 1B complete.
- **Database Impact:** None.
- **API Impact:** Frontend requests now consistently supply `Authorization: Bearer <token>`; eliminate rejected query parameters.
- **Security Impact:** Secures all client network calls; eliminates unauthenticated API invocation risks.
- **Test Plan:** Frontend unit tests with fetch mocking; run `npm test`.
- **Acceptance Criteria:**
  - [ ] Grep for raw `fetch(` in `src/services/` returns exactly 0 results outside `apiClient.ts`.
  - [ ] Simulated 401 response successfully clears token and redirects user to `/login`.
  - [ ] Every outgoing request carries `Authorization: Bearer <token>` and `X-Correlation-ID`.
- **Rollback Strategy:** Git revert of Phase 1C restores previous service files.
- **Deployment Gate:** Gate 1C Sign-Off required before Phase 1D.

---

### Work Package 1D: Canonical Route Registry & App.tsx Refactor
- **Objective:** Consolidate navigation onto the 10 canonical destinations, deploy the data-driven Canonical Route Registry, and eliminate the 375-case switch monolith in `App.tsx`.
- **Scope:**
  - Implement `src/routing/routeRegistry.ts` with typed `CanonicalRouteTarget` and `LEGACY_ROUTE_MAP`.
  - Refactor `src/App.tsx` to resolve current views through `resolveCanonicalRoute(currentView)`.
  - Update `src/components/Sidebar.tsx` to render the 10 canonical primary destinations (`Home`, `My Compliance`, `Organisation`, `Risks & Controls`, `Evidence`, `Audits`, `AI Governance`, `Monitoring`, `Reports`, `Administration`).
  - Implement silent HTML5 `pushState` URL rewriting preserving legacy query parameters.
  - Implement route-level permission guards (checks `user.permissions` before rendering view).
- **Files Likely to Change:**
  - `src/routing/routeRegistry.ts` (new registry).
  - `src/App.tsx`
  - `src/components/Sidebar.tsx`
  - `src/utils/navigationMapping.ts`
  - `tests/routing/navigation-registry.test.ts` (new test suite).
- **Dependencies:** Phase 1C complete.
- **Database Impact:** None.
- **API Impact:** None.
- **Frontend Impact:** Primary sidebar transitions to 10 canonical items; deep links and bookmarks continue resolving.
- **Security Implications:** Route-level authorization guards prevent UI privilege escalation.
- **Test Plan:** Automated navigation test verifying all 375 legacy aliases; run `npm test`.
- **Acceptance Criteria:**
  - [ ] All 375 legacy route aliases resolve to their canonical view without 404 errors.
  - [ ] Query parameters (`?code=A.5.1&framework=iso27001`) are preserved and passed to components.
  - [ ] Sidebar renders exactly the 10 canonical destinations with active state styling.
- **Rollback Strategy:** Git revert of Phase 1D restores legacy `App.tsx` and `Sidebar.tsx`.
- **Deployment Gate:** Gate 1D Sign-Off required before Phase 1E.

---

### Work Package 1E: Phase 1 Integrated Verification & Gate 3 Cut
- **Objective:** Execute comprehensive end-to-end integration tests, verify performance, and confirm complete Phase 1 stability.
- **Scope:**
  - Execute full automated test suite (`npm test`) covering all 14 test files.
  - Execute multi-tenant security verification tests (`tests/security/cross-tenant-isolation.test.ts`).
  - Execute route registry coverage tests (`tests/routing/navigation-registry.test.ts`).
  - Verify production build compilation: `npm run build` exits with code 0.
  - Measure API response latency (< 300ms at 95th percentile).
  - Prepare Phase 1 Completion Report for product owner sign-off.
- **Files Likely to Change:**
  - `docs/skanda-2.0/reports/phase1-completion-report.md`.
  - Zero code modifications.
- **Dependencies:** Phases 1A through 1D complete.
- **Database Impact:** None.
- **API Impact:** None.
- **Security Impact:** Full verification of all Phase 1 security controls.
- **Test Plan:** Complete automated test run; browser manual smoke test on 10 canonical screens.
- **Acceptance Criteria:**
  - [ ] 100% of automated tests passing (0 failures).
  - [ ] Production build (`npm run build`) completes with exit code 0.
  - [ ] Zero cross-tenant data leakage observed across all test scenarios.
- **Rollback Strategy:** Revert Phase 1 merge commit; restore pre-migration database snapshot.
- **Deployment Gate:** Formal Gate 3 Approval required before initiating Phase 2 (18-Step Onboarding).
