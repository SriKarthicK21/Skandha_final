# SKANDA AI GUARDIAN — Implementation Roadmap (RMP-01 to RMP-08)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-15 |
| Title | Multi-Phase Implementation Roadmap, Dependency Graph & Critical Path (AIG-DLP-0 to AIG-DLP-7) |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Principal Enterprise Architect, Technical Program Director |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Strategic Engineering Roadmap |
| Sources of Truth | AI Guardian Specification (v2), Prerequisite Matrix (`PRQ-01`–`18`), Clean Architecture Plan |

---

## Executive Summary
This roadmap establishes the phased execution strategy for Skanda AI Guardian across eight gated phases (`RMP-01` through `RMP-08`), spanning foundational schema engineering through full enterprise certification. In strict adherence to program governance, each phase defines explicit prerequisites, blocking dependencies, independently executable workstreams, acceptance gates, rollback mechanisms, and the earliest milestone at which real customer data may be ingested. Relative sizing estimates are provided as unvalidated engineering guidance without committing to calendar durations. The critical path runs through database migrations, KMS integration, deterministic detector calibration, and gateway policy enforcement.

---

## 1. Multi-Phase Dependency Graph & Critical Path

```mermaid
flowchart TD
    RMP01["RMP-01: Phase AIG-DLP-0\nArchitecture & Feasibility (Gate 0)\n[COMPLETED & VERIFIED]"]
    RMP02["RMP-02: Phase AIG-DLP-1\nSchema, Migrations & KMS Integration"]
    RMP03["RMP-03: Phase AIG-DLP-2\nIn-Memory Classifier & Ingestion Pipeline"]
    RMP04["RMP-04: Phase AIG-DLP-3\nPolicy Engine (PDP) & Coverage Engine"]
    RMP05["RMP-05: Phase AIG-DLP-4\nGateway PEP & Readback Protocol"]
    RMP06["RMP-06: Phase AIG-DLP-5\nInvestigator Console & Privacy Workflow"]
    RMP07["RMP-07: Phase AIG-DLP-6\nEnterprise UI Workspaces & De-Mocking"]
    RMP08["RMP-08: Phase AIG-DLP-7\nEnd-to-End Enterprise Certification"]

    RMP01 -->|"Executive Approval"| RMP02
    RMP02 -->|"KMS & DB Verified (PG-1, PG-2)"| RMP03
    RMP03 -->|"Detectors Verified (PG-3, PG-4)"| RMP04
    RMP04 -->|"PDP Verified (DEC-08)"| RMP05
    RMP05 -->|"Gateway PEP Verified (PG-6)"| RMP06
    RMP06 -->|"Privacy Controls Verified (DEC-03)"| RMP07
    RMP07 -->|"UI Verified"| RMP08

    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d;
    classDef path stroke:#b91c1c,stroke-width:3px;
    class RMP01 done;
    class RMP02,RMP03,RMP04,RMP05,RMP08 path;
```

* **The Critical Path:** `RMP-01` $\rightarrow$ `RMP-02` $\rightarrow$ `RMP-03` $\rightarrow$ `RMP-04` $\rightarrow$ `RMP-05` $\rightarrow$ `RMP-08`. Delay in schema migrations or KMS envelope encryption blocks the entire live telemetry pipeline.

---

## 2. Phase-by-Phase Execution Register (RMP-01 to RMP-08)

| Roadmap ID | Phase Identifier & Scope Summary | Mandatory Prerequisites | Primary Blocking Dependencies | Independently Executable Work | Concrete Acceptance Gate Criteria | Rollback Strategy | Earliest Real Data Ingestion Point | Relative Sizing (Unvalidated) |
|---|---|---|---|---|---|---|:---:|:---:|
| **RMP-01** | **Phase AIG-DLP-0:** Architecture, Feasibility & Baseline Verification | Baseline tag `aig-0` (`e895b6d`) | None | All architectural docs, vendor claims CSV, threat model, evaluation plan | 100% read-only gate pass; 8/8 test suites green; 18 formal documents authored | Git branch discard; zero state changed | **PROHIBITED** (Read-Only) | Baseline (Complete) |
| **RMP-02** | **Phase AIG-DLP-1:** Schema, Migrations & KMS Integration | Gate 0 Approval, `PRQ-01`, `PRQ-02`, `PRQ-13`, `PRQ-16` | Resolution of `DEC-01`, `DEC-04`, `DEC-09` | Migration SQL scripts, KMS envelope classes, repository unit tests | `aig_*` tables created; `TenantDbGuard` verified; boot mock timers removed; cloud KMS connected | Downward SQL rollback script (`017_rollback.sql`); restore SQLite backup | **PROHIBITED** (Synthetic Only) | Medium |
| **RMP-03** | **Phase AIG-DLP-2:** In-Memory Classifier & Ingestion Pipeline | Phase 1 Gate, `PRQ-03`, `PRQ-04`, `PRQ-08`, `PRQ-11` | Resolution of `DEC-02`, `DEC-03`, `DEC-05`, `DEC-13` | RegEx compiler, Luhn/Mod-97/Verhoeff validators, synthetic test harness | 1,200 synthetic corpus cases evaluated; Critical Secrets recall $\ge 99.5\%$; HMAC webhooks verified | Revert classifier commits; disable webhook receiver routes | **PROHIBITED** (Synthetic Only) | Large |
| **RMP-04** | **Phase AIG-DLP-3:** Policy Decision Point (PDP) & Coverage Engine | Phase 2 Gate, `PRQ-05`, `PRQ-09`, `PRQ-10` | Resolution of `DEC-07`, `DEC-08` | Policy compiler, versioning engine, simulation test runner, coverage calculator | Deny-by-default verified in 20 policy test cases; simulation engine executes on stored events; blind spots reported | Revert PDP engine to monitor-only; disable policy publication | **PROHIBITED** (Synthetic Only) | Medium |
| **RMP-05** | **Phase AIG-DLP-4:** Gateway PEP & Readback Protocol | Phase 3 Gate, `PRQ-06`, `PRQ-12`, `PRQ-17` | Resolution of `DEC-06`, `DEC-10`, `DEC-11`, `DEC-12` | Pre-flight interception hook in `server.ts`, multi-tenant cache keys, readback tracker | Inline decide latency $p95 < 100\text{ ms}$; socket drop verified; readback receipt required for `CONFIRMED_BLOCKED` | Disable gateway inspection hook (bypass to upstream LLM); circuit breaker trip | **RESTRICTED PILOT** (Controlled Sandbox Only) | Large |
| **RMP-06** | **Phase AIG-DLP-5:** Investigator Console & Privacy Workflow | Phase 4 Gate, `PRQ-14`, `PRQ-15` | Resolution of `DEC-03`, `DEC-14`, Counsel sign-off on `PRV-01` | Dual-authorization API routes, time-bounded reveal handler, purpose logger | Investigator queries require case reference; unmasking requires DPO dual-custody; all queries in audit ledger | Revoke investigator permissions; purge unmasking session cache | **RESTRICTED PILOT** (Pseudonymised Only) | Medium |
| **RMP-07** | **Phase AIG-DLP-6:** Enterprise UI Workspaces & De-Mocking | Phase 5 Gate | Resolution of `DEC-09`, `FIND-003` | React components under AI Governance destination, PageLayout, Recharts widgets | Removal of all `Math.random()` SHA stubs; dynamic capability badges; zero mock counters | Rollback UI bundle to previous release | **RESTRICTED PILOT** | Medium |
| **RMP-08** | **Phase AIG-DLP-7:** End-to-End Enterprise Certification | Phase 6 Gate, All Prerequisites (PG-1 to PG-6) | Executive Sign-Off, Counsel Approval (`PRV-01`–`16`) | Automated regression harness, chaos tests, external auditor evidence export | Full synthetic corpus pass; latency SLA certified; penetration test sign-off; SOC 2/ISO 42001 pack ready | Safe rollback of production flags; tenant-by-tenant feature flag disable | **FULL PRODUCTION TELEMETRY PERMITTED** | Large |

---

## 3. Order-of-Execution Invariants & Change Rationale

* **No Order Alteration:** The phase sequence `AIG-DLP-0` $\rightarrow$ `AIG-DLP-7` is structurally sequential and must not be reordered.
* **Rationale:** Building UI workspaces (Phase 6) before the policy engine (Phase 3) or gateway PEP (Phase 4) inevitably results in the exact failure mode observed in legacy code: fabricating mock counters and fake `CONFIRMED_BLOCKED` states to populate static UI components.
