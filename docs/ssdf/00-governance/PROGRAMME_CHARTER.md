> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *Programme: SKD-SSDF-PRG-001 | Execution: SKD-SSDF-EXEC-002*

# Programme Charter & Execution Register (`PROGRAMME_CHARTER` / `EXECUTION_REGISTER`)

| Control field | Value |
|---|---|
| Document ID | `SKD-SSDF-GOV-001` |
| Version | `1.0` |
| Status | `FOR REVIEW` |
| Write Scope | `docs/ssdf/**` only |

## Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| `1.0` | `2026-12-02` | Skanda SSDG Programme | Established EXEC-002 governance charter, authority boundaries, and execution log. |

---

## 1. Charter & Authority Boundaries
- **Objective:** Produce a validated, implementation-ready ISO/IEC 26585:2026 Secure Software Development Governance (`SSDG`) specification anchored strictly in verified Skanda architecture (`D00`–`D10`).
- **Provisional Mode:** Operating without licensed ISO/IEC 26585:2026 PDF or human clause index. Standard wording carries Class `B` (`[ISO-CONFIRM]`); Skanda recommendations and product specs carry Class `C`.
- **Prohibited in `EXEC-002`:** Application source changes, SQL migrations, dependency installs (`npm install`), RBAC/navigation mutations, production DB access, or creation of competing engines. Implementation proceeds only under separate `EXEC-003` authorisation.

## 2. Execution Log

| Execution ID | Scope | Baseline Commit | Status | Primary Artefacts |
|---|---|---|---|---|
| `SKD-SSDF-WRK-001` | Phase 0 Discovery & Checkpoint 0 | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` | `COMPLETED` | `docs/ssdf/01-discovery/SKD-SSDF-WRK-001_Phase0_Discovery.md` (SHA-256 `42057205...1d5`) |
| `SKD-SSDF-EXEC-002` (Step 0) | Baseline Verification & Planning | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` | `PENDING APPROVAL` (`PAUSE_AFTER_STEP0 = yes`) | `SKD-SSDF-CHK-00A_Baseline-Verification.md`, `SKD-SSDF-PLN-D00_Execution-Plan.md`, governance & CVR registers |
| `SKD-SSDF-EXEC-002` (Phases 1–5) | `D00`–`D10` Full Generation & QA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` | `PLANNED (Awaiting Step 0 Review)` | Pending operator review of `CHK-00A` |
