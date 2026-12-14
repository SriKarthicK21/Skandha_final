# SKANDA-AI-GUARDIAN-EXEC-003 — Unified Remediation Dependency Plan (§11)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-DEP-PLAN` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0 (`directive v2.0`, §11) |
| **Timestamp (IST)** | `2026-12-02T19:03:30+05:30` |
| **Authoritative Findings Scope** | `38` findings (`16 P0 / 14 P1 / 8 P2`) reconciled with `EXEC-002` (`WP-R1-01..11`) |

---

## 1. Workstream Topology (`WS-01`–`WS-08`) & Remediation Dependency Graph

```mermaid
flowchart TD
  DEC001["STOP GATE: DEC-001 & PRQ-05 Worktree Reconciliation + EXEC-002 Absorption"]
  DEC002["DEC-002 ISO 42001 PG Persistence & UI Consolidation"]
  DEC003["DEC-003 WORM PG Durability & KMS/HSM Custody"]
  DEC004["DEC-004 Unified AI Gateway Enforcement Across 6 Paths"]
  DEC005["DEC-005 server.ts createApp Export (Unlocks E3)"]
  DEC006["DEC-006 Canonical Non-Colliding Migrations (>=018+)"]

  PRQ01["PRQ-01 PG 15+ (skanda_app NOBYPASSRLS)"]
  PRQ02["PRQ-02 Ephemeral Tenant A/B Seed"]
  PRQ03["PRQ-03 Playwright Chromium MV3"]
  PRQ04["PRQ-04 KMS SDK & AI Mock/Sandbox Approval"]
  PRQ07["PRQ-07 2 DLP Annotators + DPO/CISO Corpus Approval"]

  WS01["WS-01: Auth, Device Trust, Lock Guard, RBAC & Crypto (AIG-003/004/005/006/007/008/009, AIA-007/008)"]
  WS03["WS-03: Canonical PG Schemas, Migration Renumbering, Telemetry PK & Persistent WORM (AIG-001/002/019, AIA-003/012)"]
  WS02["WS-02: Multi-Tenant PG RLS Hardening & Cache Tenant Isolation (AIG-002, AIA-001)"]
  WS04["WS-04: Unified AI Security Gateway - Close 6/6 Backend Bypass Paths (AIA-009, AIG-012 backend)"]
  WS05["WS-05: ISO 42001 DB Persistence, SoD State Machine, Strict PUT DTO & Honest UI (AIA-001/002/010/011/014)"]
  WS06["WS-06: MV3 Extension Signed Policy Sync, Stratified DLP & Reliable Outbox (AIG-010/011/013/014/021/022, AIA-004/005)"]
  WS07["WS-07: Admin Control Plane, Rate Limit/DLQ & Closed-Loop GRC/CAPA (AIG-016/017/018/023, AIA-006/013)"]
  WS08["WS-08: Unmocked CI E3-E5 Gate, Demo Gating, Accessibility & SRE (AIG-015/020/024, AIA-011/014)"]

  DEC001 --> DEC005
  DEC001 --> DEC006
  DEC001 --> DEC002
  DEC001 --> DEC003
  DEC001 --> DEC004

  DEC005 --> WS01
  PRQ02 --> WS01
  PRQ04 --> WS01

  DEC003 --> WS03
  DEC006 --> WS03
  PRQ01 --> WS03

  WS03 --> WS02
  PRQ01 --> WS02
  PRQ02 --> WS02

  DEC004 --> WS04
  DEC005 --> WS04
  PRQ04 --> WS04
  WS01 --> WS04
  WS03 --> WS04

  DEC002 --> WS05
  WS01 --> WS05
  WS02 --> WS05
  WS03 --> WS05

  WS01 --> WS06
  WS04 --> WS06
  PRQ03 --> WS06
  PRQ07 --> WS06

  WS01 --> WS07
  WS03 --> WS07
  WS04 --> WS07
  WS05 --> WS07

  WS02 --> WS08
  WS04 --> WS08
  WS05 --> WS08
  WS06 --> WS08
  WS07 --> WS08
  PRQ01 --> WS08
  PRQ03 --> WS08
```

---

## 2. Critical Path & Sequencing Policy (`P0` Before `P1`/`P2`)

1. **Critical Path:** `DEC-001` / `PRQ-05` *(Repo hygiene & `EXEC-002` reconciliation)* -> `DEC-005` + `WS-01` *(Unblock `599`/`423`/auth/RBAC + `createApp()` for `E3`)* & `DEC-006` + `DEC-003` + `WS-03` *(Canonical PG migrations, composite PK, WORM)* -> `WS-02` *(PG `FORCE RLS` verification)* -> `WS-04` (`DEC-004`) / `WS-05` (`DEC-002`) / `WS-06` -> `WS-07` -> `WS-08` *(CI `E3`–`E5` release gate)*.
2. **Strict `P0`-First Rule & Explicit Documented Exceptions:**
   - No `P1`/`P2` work may deploy ahead of `WS-01`–`WS-05` P0 fixes.
   - **Exception 1 (`AIG-FND-006`, P1 inside `WS-01`):** Bundled with `AIG-FND-005` (`WP-R1-05`/`06`) in `tokenService.ts` + `telemetryRoutes.ts` because both touch DPoP token/payload validation in the same auth pass.
   - **Exception 2 (`AIA-FND-012`, P1 inside `WS-03`):** Migration numbering (`001`/`017`/`018` collision fix per `DEC-006`) and `021` composite `(tenant_id, event_id)` PK must land inside initial `WS-03` migration authoring (`WP-R1-02`) to avoid rewriting production schema twice.
   - **Exception 3 (`AIG-FND-012` backend half inside `WS-04`):** Closing the `6/6` backend AI bypass paths per `DEC-004` resolves `AIA-FND-009` (P0) and the backend half of `AIG-FND-012` (P1) in one gateway lint/refactor pass.
   - **Exception 4 (`AIA-FND-010`, P1 inside `WS-05`):** Tightening `PUT /ai-systems/:id` DTO validation occurs alongside moving `server/iso42001Routes.ts` off RAM Maps (`AIA-FND-001` P0, `DEC-002`).

---

## 3. Workstream Readiness Table & Decision/Prerequisite Links

| Workstream | Scope (`Finding IDs` & `EXEC-002` WPs) | Current Phase 0 Status | Post-`DEC-001` Readiness | Required Decisions & Prerequisites | Required Exit Evidence |
|---|---|---|---|---|---|
| **`WS-01`** | Auth, Device Trust, Lock Guard, RBAC, KMS (`AIG-003/004/005/006/007/008/009`, `AIA-007/008`; `WP-R1-03..09`) | **`BLOCKED`** (`DEC-001`/`PRQ-05`) | **`READY_PARTIAL`** (`E0`–`E3` API/auth/RBAC fixes immediate once `DEC-005` lands; real AKV/HSM wrap needs `PRQ-04`) | `DEC-001`, `DEC-005`, `PRQ-02`, `PRQ-04`, `PRQ-05` | **`E3`** (`supertest`), **`E4`** (replay JTI) |
| **`WS-02`** | Multi-Tenant PG `RLS` & Cache Isolation (`AIG-002` PG, `AIA-001` tenant isolation) | **`BLOCKED`** (`DEC-001`, `PRQ-01`) | **`BLOCKED_ON_PRQ-01`** for `E4` execution (`E0` SQL prep possible) | `DEC-001`, `DEC-002`, `DEC-006`, `PRQ-01`, `PRQ-02`, `PRQ-05` | **`E4`** non-superuser PG + **`E5`** cache switch |
| **`WS-03`** | DB Schemas, Migration Collisions, `021` PK & Persistent WORM (`AIG-001/002/019`, `AIA-003/012`; `WP-R1-01/02`) | **`BLOCKED`** (`DEC-001`/`PRQ-05`) | **`READY_PARTIAL`** (`E0` renumbering/WORM DDL ready; `E4` execution needs `PRQ-01`) | `DEC-001`, `DEC-003`, `DEC-006`, `PRQ-01`, `PRQ-05` | **`E4`** PG migration + restart-safe WORM |
| **`WS-04`** | Unified AI Security Gateway (`AIA-009`, `AIG-012` backend `6/6` bypasses) | **`BLOCKED`** (`DEC-001`/`PRQ-05`) | **`READY`** once `DEC-001`, `DEC-004` & `DEC-005` approved (`Mode P`/`E3` immediate; mock strategy `PRQ-04`) | `DEC-001`, `DEC-004`, `DEC-005`, `PRQ-04`, `PRQ-05` | **`E0`** AST lint + **`E3`** `Mode P`/DLP gate |
| **`WS-05`** | ISO 42001 DB Persistence, SoD Workflow, `PUT` DTO & Honest UI (`AIA-001/002/010/011/014`) | **`BLOCKED`** (`DEC-001`/`PRQ-05`) | **`READY_PARTIAL`** (SoD & `PUT` DTO fixes `E3`; DB migration needs `WS-03`/`PRQ-01`) | `DEC-001`, `DEC-002`, `DEC-005`, `DEC-006`, `PRQ-01`, `PRQ-03` | **`E3`** SoD/DTO + **`E4`** persistence + **`E5`** UI |
| **`WS-06`** | Extension Policy Sync, Stratified DLP, Adapters & Outbox (`AIG-010/011/012/013/014/021/022`, `AIA-004/005`; `WP-R1-10/11`) | **`BLOCKED`** (`DEC-001`, `PRQ-03`, `PRQ-07`) | **`READY_PARTIAL`** (`detectors.ts` & corpus `E1`; Chromium MV3/write-back blocked on `PRQ-03`; corpus sign-off `PRQ-07`) | `DEC-001`, `EXEC_003_DLP_EVALUATION_PLAN`, `PRQ-03`, `PRQ-07` | **`E1`** Wilson 95% CI + **`E5`** Playwright MV3 |
| **`WS-07`** | Admin Control Plane, Rate Limit/DLQ, Closed-Loop GRC/CAPA (`AIG-016/017/018/023`, `AIA-006/013`) | **`BLOCKED`** (`DEC-001`, `WS-01/03/04`) | **Queued after `WS-01` & `WS-03`** (`compiler.ts` `AIA-FND-006` standalone trivial) | `DEC-001`, `WS-01`, `WS-03`, `WS-04`, `PRQ-01` | **`E3`** + **`E4`** end-to-end policy/CAPA flow |
| **`WS-08`** | Unmocked CI (`E3`–`E5`), Demo Gating, Accessibility & SRE (`AIG-015/020/024`, `AIA-011/014`) | **`BLOCKED`** (`DEC-001`, `PRQ-01/03`) | **Final Release Gate** | `DEC-005`, `PRQ-01`, `PRQ-03`, `PRQ-06` | **`E3`** + **`E4`** + **`E5`** 0-skip release gate |

*(See [`DECISIONS.md`](./DECISIONS.md) for `DEC-001`–`DEC-006` and [`EXEC_003_ENVIRONMENT_PREREQUISITES.md`](./EXEC_003_ENVIRONMENT_PREREQUISITES.md) for `PRQ-01`–`PRQ-07`.)*
