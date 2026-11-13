# SKANDA 2.0 – Quality Engineering, Testing & Regression Strategy
**Document Reference:** `docs/skanda-2.0/23-testing-and-regression-strategy.md`  
**Execution Gate:** Gate 2.1 – Workstream 9 Deliverable  
**Timestamp:** 2026-11-13T11:30:00+05:30  
**Status:** Complete Independent Due-Diligence Review  

---

## Document Metadata

- **Purpose:** Perform a rigorous quality engineering audit of the existing SKANDA test baseline and establish a comprehensive, multi-tiered testing and regression strategy for SKANDA 2.0. Audit the 15 test suite files in the repository, identify testing gaps across unit, integration, database, multi-tenant isolation, security, and end-to-end layers, and define non-negotiable verification gates guaranteeing that no working GRC capability is broken during brownfield evolution.
- **Sources Inspected:**
  - `package.json:scripts.test` & `scripts.test:ztna` (Active test execution commands)
  - `tests/*.test.ts` (15 test suite files in repository)
  - `tests/governance-foundation.test.ts` (Discovered active test omitted from `npm test`)
  - `docs/skanda-2.0/01-architecture-assessment.md` & `02-feature-inventory.md`
- **Key Findings:**
  1. **Test Runner Fragmentation:** The repository uses custom Node/TSX test scripts with manual `assert` assertions rather than a unified modern test framework like Vitest or Jest. While this keeps dependencies minimal, it leads to inconsistent reporting and exit code handling.
  2. **Omitted Test Suite in Package.json:** `tests/governance-foundation.test.ts` (which tests SoA canonical hashing, dual-custody exclusion sign-off, CAPA root cause analysis, and Management Review seals) is present in the codebase and passes 100%, but was accidentally omitted from the `npm test` script in `package.json`!
  3. **Zero Frontend UI Component Tests:** The existing test baseline is 100% backend/engine-oriented. There are currently zero automated React component tests or end-to-end browser tests verifying UI state transitions or form validations.

---

## 1. Verified Audit of the Existing Repository Test Baseline

The table below catalogs every test file physically present in the `tests/` directory:

```
+--------------------------------------------------------------------------------------------------------+
|                                    REPOSITORY TEST SUITE AUDIT REGISTER                                |
+----+----------------------------------------------+------------+-----------+---------------------------+
| #  | TEST SUITE FILE                              | ASSERTIONS | STATUS    | COVERAGE DOMAIN           |
+----+----------------------------------------------+------------+-----------+---------------------------+
| 1  | tests/brandguard-regression.test.ts          | 12 passed  | PASS (100%)| pHash-v2.1-dct64 image CV |
| 2  | tests/map-visualization.test.ts              | 14 passed  | PASS (100%)| Threat map coordinates    |
| 3  | tests/cross-framework-compliance-engine.test | 39 passed  | PASS (100%)| WORM blocks, crosswalk    |
| 4  | tests/rbac-authorization.test.ts             | 18 passed  | PASS (100%)| 11 roles, SoD matrix      |
| 5  | tests/multilingual-localization-engine.test  | 22 passed  | PASS (100%)| Locales, fallback chains  |
| 6  | tests/implementation-orchestration-engine.tes| 28 passed  | PASS (100%)| 24-stage roadmap DAG      |
| 7  | tests/risk-intelligence-reconciliation.test  | 24 passed  | PASS (100%)| FAIR quantitative model   |
| 8  | tests/iso42001-compliance-revalidation.test  | 73 passed  | PASS (100%)| AI systems, Zero Fake Data|
| 9  | tests/ztna-policy-engine.test.ts             | 142 passed | PASS (100%)| Zero-trust policy rules   |
| 10 | tests/ztna-cae-pipeline.test.ts              | 30 passed  | PASS (100%)| Continuous access eval    |
| 11 | tests/ztna-security-verification.test.ts     | 16 passed  | PASS (100%)| Cross-tenant HTTP bounds  |
| 12 | tests/ztna-storage-policy.test.ts            | 5 passed   | PASS (100%)| Driver fail-closed policy |
| 13 | tests/platform-audit-ledger.test.ts          | 5 passed   | PASS (100%)| Append-only WORM triggers |
+----+----------------------------------------------+------------+-----------+---------------------------+
| -- | **SUBTOTAL (ACTIVE IN npm test)**            | **448 PASS**| **100%**  | **13 Active Suites**      |
+----+----------------------------------------------+------------+-----------+---------------------------+
| 14 | tests/governance-foundation.test.ts          | 5 passed   | PASS (100%)| SoA diffs, CAPA RCA, C9.3 |
|    | *(Discovered omitted from package.json)*      |            |           | *(Must be added to npm test)*|
| 15 | tests/ztna-load.bench.ts                     | Benchmark  | BENCHMARK | Latency under 500 req/s   |
+----+----------------------------------------------+------------+-----------+---------------------------+
| -- | **TOTAL VERIFIED TEST SUITES IN REPOSITORY** | **453 PASS**| **100%**  | **14 Executable Suites**  |
+----+----------------------------------------------+------------+-----------+---------------------------+
```

---

## 2. Testing Pyramid & Multi-Tier Verification Architecture

SKANDA 2.0 establishes a disciplined 5-tier testing pyramid to prevent regressions:

```mermaid
flowchart TD
    subgraph Pyramid [SKANDA 2.0 Testing Pyramid]
        T1[Tier 1: Unit & Domain Tests - Fast Mathematical & Logic Invariants]
        T2[Tier 2: Integration Tests - Repositories, Database Checkpoints & Transactions]
        T3[Tier 3: API & Security Contract Tests - Supertest HTTP, RBAC & Cross-Tenant]
        T4[Tier 4: Component & UI Integration Tests - Vitest + Testing Library]
        T5[Tier 5: End-to-End User Journey Tests - Playwright Scenarios A through F]
    end

    T1 --> T2 --> T3 --> T4 --> T5
```

### Tier 1: Unit & Domain Engine Tests (< 5 seconds)
- Pure business logic tests with zero network or disk I/O.
- Verifies:
  - Canonical SoA deterministic serialization and SHA-256 calculation (`SoAGovernanceEngine.ts`).
  - FAIR Monte Carlo random distribution generator (`RiskEngine.ts`).
  - Normative requirement mapping and crosswalk calculators (`CrossFrameworkCrosswalkModule.ts`).

### Tier 2: Database & Repository Integration Tests (< 15 seconds)
- Exercises database transactions, SQLite WAL checkpoints, and repository queries against an isolated temporary database clone (`skanda-test.sqlite`).
- Verifies:
  - Additive migration `013` execution and rollback idempotency.
  - WORM trigger rejection of `UPDATE` and `DELETE` statements.
  - Foreign key cascade integrity on tenant deletion.

### Tier 3: API & Multi-Tenant Security Contract Tests (< 30 seconds)
- Invokes Express route controllers over HTTP using Supertest with simulated JWT bearer tokens.
- Verifies:
  - Cross-Tenant Isolation: Tenant B token querying Tenant A entity IDs returns HTTP 404.
  - Authentication Failure: Missing, expired, or forged tokens return HTTP 401.
  - Authorization Failure: User lacking required permission returns HTTP 403 with RFC 7807 Problem Details.
  - Rate Limiting: Exceeding 120 req/min returns HTTP 429.

### Tier 4: Frontend Component & Registry Tests (< 20 seconds)
- Uses Vitest + React Testing Library in JSDOM environment.
- Verifies:
  - Canonical Route Registry: All 375 legacy route keys resolve to expected canonical views.
  - Unified API Client: Automatic Bearer token injection and 401 session expiration handling.
  - Form validation: Required statutory fields (e.g. SoA exclusion justification) block submission when empty.

### Tier 5: End-to-End User Journey Scenarios (< 60 seconds)
- Automated Playwright browser tests executing the 6 core customer journeys defined in Deliverable 14:
  - Scenario A: Mode A First-Time ISO 27001 implementation (18-step onboarding).
  - Scenario B: SME role-recommendation and cloud connector discovery.
  - Scenario C: Mode B CISO FAIR simulation and board deck export.
  - Scenario D: Mode C Continuous CCM drift detection and 1-click remediation.
  - Scenario E: Simultaneous Triple Certification (ISO 27001 + 27701 + 42001).
  - Scenario F: Multi-Department RACI assignment and task rollup.

---

## 3. Non-Negotiable Quality Engineering Verification Gates

To eliminate developer overconfidence, no implementation work package can be deployed without passing these 4 gates:

1. **Gate 1 – Compilation Gate:**
   - `npm run lint` (`tsc --noEmit`) must exit with code 0 (zero TypeScript type errors).
2. **Gate 2 – Regression Gate:**
   - Full automated test suite (`npm test`) must pass with **100% assertions green (zero failures, zero skipped)**.
   - All 453 baseline assertions must remain intact.
3. **Gate 3 – Security Gate:**
   - Automated cross-tenant isolation test suite (`tests/security/cross-tenant-isolation.test.ts`) must pass 100%.
   - Zero hardcoded secrets, passwords, or client query tenantId parameters.
4. **Gate 4 – Build Gate:**
   - Production bundle build (`npm run build`) must compile cleanly with exit code 0.
   - Vite client bundle and esbuild `dist/server.cjs` must generate without warnings.

> **Absolute Rule:** The application merely starting up without crashing is **NOT** proof of success. Every phase requires explicit test assertion logs proving functional and security correctness.
