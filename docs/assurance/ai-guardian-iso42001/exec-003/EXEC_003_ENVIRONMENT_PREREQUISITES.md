# SKANDA-AI-GUARDIAN-EXEC-003 — Environment & Governance Prerequisites (§12)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-PRQ` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0 (`directive v2.0`) |
| **Timestamp (IST)** | `2026-12-02T18:55:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Overall Prerequisite Status** | **`0 / 7 READY` (`7 PENDING / MISSING`)** |

---

## Prerequisites Matrix (`[FACT]`)

| ID | Prerequisite | Suggested Owner | Purpose | Findings Unblocked | Status (`[FACT]`) |
|---|---|---|---|---|---|
| **`PRQ-01`** | Temporary PostgreSQL 15+ instance matching production major version, configured with **non-superuser, non-table-owner `skanda_app` role (`NOBYPASSRLS`)** and `skanda_migrator` owner role | Database Architect / DevSecOps | Execute true **`E4`** RLS isolation, migration forward/rollback, atomicity, & restart persistence tests | `AIG-FND-002`, `AIA-FND-001`, `AIA-FND-003`, `AIA-FND-012` (`WS-02`, `WS-03`) | **`MISSING`** (`psql`/`pg_ctl`/`docker` absent on PATH) |
| **`PRQ-02`** | Ephemeral isolation procedure & seed script for **Test Tenants A & B** without touching `data/*.json` or `data/skanda.sqlite` | Platform / QA Lead | Reproducible multi-tenant **`E3`/`E4`** RBAC & isolation test execution across worker processes | `AIG-FND-005..008`, `AIA-FND-001`, `002`, `007`, `008`, `010` (`WS-01`, `WS-02`, `WS-05`) | **`PARTIAL`** *(works at `E2` in-process `:memory:` SQLite; blocked at `E3`/`E4`)* |
| **`PRQ-03`** | Browser automation environment (**Chrome & Edge Enterprise**, Playwright + unpacked extension profile harness) | Endpoint Eng / QA Lead | Real **`E5`** MV3 service-worker, `contenteditable` `writeBackText`, `localStorage`, and WCAG 2.2 AA verification | `AIG-FND-010`, `012`, `013`, `020`, `021`, `AIA-FND-004`, `005`, `011` (`WS-06`, `WS-07`) | **`MISSING`** (`playwright` absent from `node_modules`) |
| **`PRQ-04`** | Signed approval of the **AI-provider mock / sandbox strategy** (non-prod Vault KMS SDK approval per EXEC-002 `PRQ-02`/`03` + synthetic Gemini/OpenAI/Anthropic gateway test doubles) | CTO / CISO / AI Security Lead | Unblock **`E3`/`E4`** gateway security tests without leaking secrets or live customer prompts | `AIG-FND-003`, `004`, `023`, `AIA-FND-009` (`WS-04`) | **`MISSING`** |
| **`PRQ-05`** | Human sign-off on **`DEC-001`** (EXEC-002 supersession / absorption) and `PRQ-01` WT ownership adoption | Engineering Lead / Programme Owner | Lift `BLOCKED_BY_REPOSITORY_STATE` gate to permit isolated remediation commits | All `38` findings (`RM` start gate) | **`MISSING` (`STOP GATE`)** |
| **`PRQ-06`** | Explicit human authorisation (`AUTHORISATION_LOG.md`) before executing any test classified **`MUTATING`** (`validatePhase12*`, `validatePhase14*`, or non-temp DB scripts) | Engineering Lead / Security Reviewer | Allow execution of stateful platform regression scripts under controlled backup/restoration | `AIG-FND-018`, `020`, `AIA-FND-013` (`WS-08`) | **`MISSING`** (`unauthorised in Phase 0`) |
| **`PRQ-07`** | Two independent DLP annotators + **Privacy Officer (DPO)** approval of the held-out synthetic corpus & **CISO/Product** approval of per-class thresholds | DPO / CISO / Product Owner | Execute Phase `WS-06` held-out DLP evaluation (`>=139` samples/class) with signed pass/fail criteria | `AIG-FND-011`, `014` (`WS-06`) | **`MISSING`** |
