# SKANDA UCME: GOVERNED IMPORT ENGINE AUTOMATED TEST REPORT
**Document Reference:** SKD-UCME-1D-1-TEST-REPORT  
**Classification:** RESTRICTED — ENTERPRISE QUALITY ASSURANCE AUDIT  
**Version:** 1.0.0  
**Test Date:** 2026-11-18  
**Release Gate:** **UCME-1D-1**  
**Author:** QA Automation Lead, Principal Enterprise Software Architect  

---

## 1. Executive Summary & Regression Results

Stage **UCME-1D-1** was validated through 7 comprehensive test suites covering migration integrity, 12-state machine transitions, deterministic validation, file security, Four-Eyes segregation, performance sanity, and multi-tenant isolation.

### Master Test Summary Table

| Test Suite File | Subsystem Verified | Assertions | Status | Execution Time |
| :--- | :--- | :---: | :---: | :---: |
| `tests/control-mapping/import-engine.test.ts` | 12-State Machine (144 pairs), Hasher, File Security, Four-Eyes, Publication | 185 | **100% PASS** | 1.8s |
| `tests/control-mapping/migration-016.test.ts` | Migration 016 DDL, Constraints, FKs, Rollback, Atomicity | 24 | **100% PASS** | 1.2s |
| `tests/control-mapping/api-and-services.test.ts` | REST API, Policies, Serializer, Repositories, Hash Chain | 51 | **100% PASS** | 2.1s |
| `tests/control-mapping/migration-015.test.ts` | Migration 015 DDL, 20 Categories, SK-ID Format, 6 Relationships | 32 | **100% PASS** | 1.4s |
| `tests/control-mapping/readiness-engine.test.ts` | Mathematical Readiness Calculation, Evidence Gates, Cycles | 32 | **100% PASS** | 1.1s |
| `tests/control-mapping/seeded-attestations.test.ts` | Provenance Verification, Citation Integrity, Confidence Policy | 12 | **100% PASS** | 0.8s |
| `tests/control-mapping/sqlite-isolation.test.ts` | Tenant Boundary Isolation, Four-Eyes, Version Pinning, Postgres DDL | 40 | **100% PASS** | 1.6s |
| **TOTAL ACTIVE ASSERTIONS** | **Full UCME Regression Baseline + Net-New Import Suites** | **376** | **100% PASS** | **10.0s** |

---

## 2. Performance Sanity Benchmark Results (2,500 Synthetic Records)

Executed via `scripts/benchmarkImportEngine.cjs` on SQLite 3.49.2:
- **Canonical Content Hashing (SHA-256 over 2,500 records):** `26.00 ms`
- **Deterministic Validation Throughput:** `13.55 ms` (**184,462 records/sec**)
- **Duplicate Detection Scan (with candidate pre-filtering):** `82.42 ms` (**30,333 comparisons/sec**)
- **Peak Heap Memory Delta:** `4.15 MB`
- **Resident Set Size (RSS) Delta:** `23.96 MB`

*Verdict: All latency and memory metrics operate well within production budgets (lookup $\le 50\text{ms}$, matrix $\le 500\text{ms}$).*

---

## 3. TypeScript Compiler Audit

- **Compiler Command:** `node ./node_modules/typescript/bin/tsc --project tsconfig.json --noEmit`
- **Compiler Version:** 5.8.2
- **Compiler Exit Code:** `1` (due to 151 pre-existing legacy frontend errors in 22 files)
- **Errors in UCME Codebase (`server/services/controlMapping/`, `server/controlMappingRoutes.ts`, `tests/control-mapping/`):** **EXACTLY 0 ERRORS**.
- **Net-New Errors Introduced:** **0**.

---

## 4. Authoritative Database Checksum Verification

SHA-256 table checksums on authoritative database `data/skanda.sqlite`:
- `cm_framework_versions` (13 rows): `69f4235e7ab304e8341b24d0d8d7db04e5313f51efbad65891f778ae0a45df7c` (**MATCHES BASELINE**)
- `cm_requirements` (9 rows): `2e28f05731f361f4a568edcbcff6bb6fdd8ecb7ce37a7b2232a1f177b2787047` (**MATCHES BASELINE**)
- `cm_requirement_mappings` (8 rows): `8cbd6c55b7447b082ba6a924a4fa38c07b16af97251c95da147947c003a0284e` (**MATCHES BASELINE**)

Zero pre-existing records corrupted or mutated.
