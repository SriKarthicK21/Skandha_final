# SKANDA ENTERPRISE GRC — PERFORMANCE & SCALABILITY PLAN

**Document ID:** `SKD-CF-P1-013`  
**Execution Status (`§14`):** **`TARGETS_PROPOSED`** (targets proposed for owner sign-off; local disposable-DB benchmarks recorded and explicitly labelled `LOCAL_DISPOSABLE_SQLITE_BENCHMARK`)

---

## 1. Proposed Latency & Query Count Targets (Owner Approval Pending)

| Operation Pattern | Proposed `p50` | Proposed `p95` | Proposed `p99` | Query Count Budget | Primary Supporting Index |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Keyset Catalog Retrieval (`/v2/catalog`) | `<= 15 ms` | `<= 40 ms` | `<= 75 ms` | `<= 1` | `idx_ufe_frameworks_lifecycle` |
| N-Level Requirement Tree (`/v2/:id/requirements/tree`, <= 500 rows) | `<= 20 ms` | `<= 55 ms` | `<= 100 ms` | `1` *(zero N+1)* | `idx_ufe_req_ver_parent` / `idx_ufe_req_search` |
| Requirement Code / Status Search (S1–S3) | `<= 15 ms` | `<= 45 ms` | `<= 85 ms` | `1` | `idx_ufe_req_search` |
| Cross-Framework Mapping Lookup (S3) | `<= 25 ms` | `<= 65 ms` | `<= 120 ms` | `<= 2` | Composite `(tenant_id, mapping_id)` + UCME indexes |
| Assessment Submission & Snapshot Lock (S5) | `<= 40 ms` | `<= 110 ms` | `<= 200 ms` | Batched TX | Composite `(tenant_id, campaign_id)` |
| Evidence Association Lookup (S5) | `<= 20 ms` | `<= 50 ms` | `<= 95 ms` | `<= 2` | `idx_ufe_annot_tenant_act` |

---

## 2. Sprint 1 Measured Local Benchmark & Index Proof (`LOCAL_DISPOSABLE_SQLITE_BENCHMARK`)

Executed inside `phase-1-sprint-1-foundation.test.ts` on `Node v22.23.5` against `500` synthetic requirement rows (`SIMULATED`), `15` iterations:
- **Median (`p50`):** **`7.049 ms`**
- **`p95` / `p99`:** **`11.446 ms` / `11.446 ms`** (note: tight clustering; environment-dependent, NOT production SLA guarantee)
- **N+1 Verification (`queryCount`):** **`1`** single parameterized SQL query reconstructed the generic tree cleanly in-memory (`assert.strictEqual(res.queryCount, 1)`).
- **`EXPLAIN QUERY PLAN` Output:**
  - `SEARCH r USING INDEX idx_ufe_req_search (framework_version_id=? AND status=?)`
  - `USE TEMP B-TREE FOR ORDER BY` *(transparently observed because `ORDER BY r.hierarchy_path ASC, r.requirement_code ASC` sorts post-filter; can be eliminated in Sprint 2+ via composite covering index `(framework_version_id, status, hierarchy_path, requirement_code)` once `CF-DEC-07` approves schema evolution).*
