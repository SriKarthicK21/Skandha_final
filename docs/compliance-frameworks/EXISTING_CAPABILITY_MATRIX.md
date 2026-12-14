# SKANDA — ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE
## PHASE 0: EXISTING CAPABILITY MATRIX & TEST BASELINE LEDGER

**Document Identifier:** `SKD-CF-DOC-002`  
**Directive:** `SKANDA – ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE (v2)` (§1.1–1.2, §4.2–4.3, §15)  
**Operating Mode:** `MODE D (Phase 0 Baseline — Read-Only Source)`  
**Git Branch / HEAD:** `ai-guardian/gate-3b` (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`)  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED)  
**Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Per-Framework Capability Classification Matrix (§1.1 & §1.2)

*(Status definitions: `NOT_IMPLEMENTED`, `PARTIALLY_IMPLEMENTED`, `IMPLEMENTED`, `IMPLEMENTED_BUT_UNVERIFIED`, `PRODUCTION_VERIFIED`. Note: UI stubs or TypeScript constants are NOT evidence of capability implementation.)*

| Capability Domain | HIPAA (45 CFR 160/164) | PCI DSS (v4.0.1) | NIST SP 800-53 (Rev. 5) | CIS Controls (v8.1) | Evidence Basis & Tag |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **1. Global Framework Registry & Versioning** | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | Static catalog entries in `src/data/frameworkMasterCatalogData.ts` (`ACTIVE` with fake `sourceHash` literals); UCME `cm_framework_versions` & `cm_import_jobs` (`016`) infrastructure verified on ISO (`VERIFIED_BY_INSPECTION`). |
| **2. Hashed Authoritative Source Ingestion** | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` (`BLOCKED`) | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` (`BLOCKED`) | Zero fetched CFR XML, OSCAL JSON, PCI licensed files, or CIS licensed files on disk (`VERIFIED_BY_INSPECTION`; PCI & CIS `BLOCKED_ON_LICENSED_SOURCE`). |
| **3. UCF / Cross-Framework Mapping Engine** | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | Generic UCME mapping/four-eyes readiness engine (`readinessEngine.ts`) verified (`VERIFIED_BY_EXECUTION`), but sparse framework seeds (`masTRMRequirements2021.ts`, `UnifiedControlLibrary.ts`) lack `SUPERSET`/`SUBSET` semantics and four-eyes global crosswalks across these 4 frameworks. |
| **4. Framework-Specific Workflows** | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | Missing: HIPAA Required/Addressable rationale, 10 scenarios, & breach workflow; PCI CDE scoping, TRA/Compensating, & owner SAQ/ROC/AOC workflows; NIST SP 800-53 ODP/inheritance, 53A procedures, 7-step RMF, & OSCAL SSP/SAP/SAR/POA&M; CIS IG1–IG3 profiling (`VERIFIED_BY_INSPECTION`). |
| **5. Assessment & Framework-Specific Scoring** | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `readinessEngine.ts` computes readiness %; PCI pass/fail-per-requirement model & version-bound 13-step assessment separation missing (`VERIFIED_BY_INSPECTION`). |
| **6. Evidence Hub & Regulated-Data Screening** | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | `SecureEvidencePipelineService.ts` verifies MIME magic numbers, size (50 MB), & EICAR AV + WORM hashes (`VERIFIED_BY_INSPECTION`), but lacks PHI/PAN/SAD screening to enforce regulated-data rejection/quarantine. |
| **7. Continuous Compliance Connectors** | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `TelemetryConnectors.ts` simulates metrics with `Math.random()` (`SIMULATED`); `IntegrationFabricService.ts` has structural adapters + stubs; only `GitHubMonitoringConnector.ts` makes live `fetch()` calls (`VERIFIED_BY_INSPECTION`). |
| **8. AI Copilot, Citation Check & Reg Change** | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `PolicyGeneration` `GEMINI_API_KEY` is `UNSET` (`BLOCKED`); zero hashed source citation check, zero doc-level/licence-aware RAG ACLs (`masRAGKnowledgeService.ts`), zero 14-step reg change engine (`VERIFIED_BY_INSPECTION`). |
| **9. Management UI (Persisted KPIs, No Mocks)** | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | Landing page shows `IN_DEVELOPMENT` (`landingContent.ts`); internal UI reads static mocks/hardcoded percentages (`frameworkMasterCatalogData.ts`, `FrameworkReadinessTable.tsx`); dedicated workspace views absent (`VERIFIED_BY_INSPECTION`). |
| **10. Dedicated Automated Framework Tests** | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | `NOT_IMPLEMENTED` | Zero dedicated test suites verify HIPAA, PCI DSS, NIST SP 800-53 OSCAL, or CIS Controls E2E or reconciliation (`VERIFIED_BY_INSPECTION`). |

---

## 2. Phase 0 Baseline Verification & Test Ledger (§4.2)

All tests executed on disposable SQLite (`$env:SQLITE_DB_PATH=...scratch/cf_disposable.sqlite`). Authoritative `data/skanda.sqlite` remained unopened and bit-identical (`BB650343...`):

| Suite / Command | Executed | Passed | Failed | Skipped | Not Run | Evidence Tag & Observations |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `tests/cross-framework-compliance-engine.test.ts` | 13 | 13 | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` (ISO 27001 / SOC 2 / MAS TRM reuse baseline) |
| `tests/iso42001-compliance-revalidation.test.ts` | 85 | 85 | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` (ISO 42001 38 controls & AIMS clauses) |
| `tests/governance-foundation.test.ts` | 5 | 5 | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` |
| `npm run test:control-mapping` (`readiness-engine`, `seeded-attestations`, `migration-013.pg`) | 44+ | 44+ | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` (`32` readiness + `12` seeded-attestations + PG migration SQL assertions) |
| `tests/control-mapping/api-and-services.test.ts` | 51 | 51 | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` |
| `tests/control-mapping/import-engine.test.ts` | 185 | 185 | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` (UCME 1D-1 import governance state machine) |
| `npm run test:tenant` (`api-auth-policy`, `tenant-records`) | 29 | 29 | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` |
| `tests/rbac-authorization.test.ts` | 47 | 47 | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` *(note Suite 5 still asserts unknown role -> `GRC_ANALYST`!)* |
| `tests/onboarding/run-all.ts` (19 suites) | 19 suites | 19 suites | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` (includes `migration-018-rehearsal.test.ts`) |
| `npm run lint` (`tsc --noEmit`) | 1 run | 0 | **214 TS errors** | 0 | 0 | `VERIFIED_BY_EXECUTION` (**Baseline `FAIL`:** pre-existing TS errors in `MySqlGrcRepository.ts`, `policyGenerationRoutes.ts`, `environmentConfig.ts`, `tests/live-monitoring-data-integrity.test.ts`, `tests/map-visualization.test.ts`, `tests/policy-procedure-completion.test.ts`) |
| `npm run build` (`vite build` + `esbuild server.ts`) | 1 run | 1 | 0 | 0 | 0 | `VERIFIED_BY_EXECUTION` (`vite` 28.82s with chunk size warning; `esbuild` 272ms producing `dist/server.cjs` with `import.meta` CJS warning) |
