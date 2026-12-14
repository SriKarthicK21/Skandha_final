# SKANDA UCME: PERFORMANCE BUDGETS & MEASUREMENT METHODOLOGY
## Onboarding, Roadmap Generation & Metric Query Latency Budgets

**Document Reference:** `SKD-UCME-1E-PERF-001`  
**Classification:** RESTRICTED — ENTERPRISE SYSTEMS PERFORMANCE  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Performance Architecture & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Principal Enterprise Systems Architect, Performance Engineering Lead  
**Status:** **BUDGETS ESTABLISHED — AWAITING IMPLEMENTATION MEASUREMENT**  

---

### 1. Executive Summary & Sizing Disclaimers

In strict compliance with Section 11 of the UCME-1E Directive:
1. **Unvalidated Sizing & Budgets:** The latency and throughput figures defined in this document represent **target performance budgets**. Actual latency will be measured during Sub-Stages UCME-1E.4 and UCME-1E.7 using automated synthetic benchmark harnesses.
2. **Deterministic Synthetic Workloads:** Benchmarks will execute on file-backed SQLite under controlled synthetic data distributions without live customer data.
3. **Hardware & Runtime Environment:**
   - Host OS: Windows 11 Enterprise x64
   - Runtime: Node.js v22.23.5 LTS (Portable)
   - SQLite Engine: SQLite 3.49.2
   - Standard Pragmas: `PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;`

---

### 2. Subsystem Performance Budgets

| Operation / Subsystem | Benchmark Workload | Target Budget (p50) | Target Budget (p95) | Target Budget (p99) | Status |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **1. Multi-Framework Roadmap Generation** | Multi-framework tenant (ISO 27001 + SOC 2 + MAS TRM, ~250 requirements, ~80 activities) | $\le 450\text{ ms}$ | $\le 850\text{ ms}$ | $\le 1000\text{ ms}$ | **Proposed** |
| **2. Diagnostic Question Retrieval** | Paginated question bank read (50 questions with choices & guidance) | $\le 30\text{ ms}$ | $\le 75\text{ ms}$ | $\le 100\text{ ms}$ | **Proposed** |
| **3. Four-Fact Dashboard Metric Calculation** | Dynamic aggregation across tasks, scopes, findings, and evidence links | $\le 80\text{ ms}$ | $\le 150\text{ ms}$ | $\le 200\text{ ms}$ | **Proposed** |
| **4. Task State Machine Transition** | 9-state transition with SoD check, optimistic lock, and SHA-256 audit write | $\le 15\text{ ms}$ | $\le 35\text{ ms}$ | $\le 50\text{ ms}$ | **Proposed** |
| **5. Pinned Catalogue Framework Reads** | Master catalogue version index scan with license class checks | $\le 10\text{ ms}$ | $\le 25\text{ ms}$ | $\le 50\text{ ms}$ | **Proposed** |
| **6. Questionnaire Autosave Throughput** | Bulk response write (25 answers with row version increment) | $\le 40\text{ ms}$ | $\le 80\text{ ms}$ | $\le 120\text{ ms}$ | **Proposed** |

---

### 3. Measurement Protocol & Profiling Harness

During execution stages UCME-1E.4 and 1E.7, performance will be benchmarked via a dedicated script (`scripts/benchmarkOnboardingOrchestration.cjs`):
- **Warmup:** 10 unmeasured iterations to warm SQLite page cache and JIT compiler.
- **Sample Size:** 100 sequential benchmark runs per operation.
- **Metrics Collected:** p50, p95, p99 latency, Peak Heap Used Delta, and Resident Set Size (RSS) Delta.
- **Reporting Rule:** Budgets will be marked `MET` or `NOT_MET` with exact millisecond timings and standard deviations.
