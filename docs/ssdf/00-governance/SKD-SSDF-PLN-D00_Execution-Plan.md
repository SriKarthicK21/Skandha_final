> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *Programme: SKD-SSDF-PRG-001 | Execution: SKD-SSDF-EXEC-002*

# Execution Plan (`SKD-SSDF-PLN-D00_Execution-Plan`)

| Control field | Value |
|---|---|
| Document ID | `SKD-SSDF-PLN-D00` |
| Version | `1.0` |
| Status | `FOR REVIEW` |
| Supersession Basis | `DEC-01` (EXEC-002 §6 D00–D10 scheme supersedes PRM-001 v2.0 numbering) |

## Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| `1.0` | `2026-12-02` | Skanda SSDG Programme | Sequenced execution plan for Phases 1–5 (`D00`–`D10`), validation gates, and deferred scope tracking. |

---

## 1. Execution Phases & Deliverable Schedule

| Phase | Target Deliverables | Upstream Dependencies | Tooling & Format Plan (§5.1–§5.2) | Completion Checkpoint |
|---|---|---|---|---|
| **Step 0** | `CHK-00A`, `PLN-D00`, Governance Registers, `CLAIM_VERIFICATION_REGISTER.md`, preserved `WRK-001` | Phase 0 Discovery `v0.9`, repo baseline `eaa2b34d` | Read-only repo checks, Markdown registers, SHA-256 verification | `SKD-SSDF-CHK-00A_Baseline-Verification.md` (**PAUSE HERE**) |
| **Phase 1 (`D00`)** | `D00_Canonical-Dataset.json`, `D00_Dataset.schema.json` (JSON Schema 2020-12), `D00-01`–`D00-06` (MD + XLSX via JSZip) | Approved `CHK-00A` (`DEC-01`, `DEC-03`, `DEC-04`) | Node JSON Schema validator + zero-duplicate/zero-orphan validator + OOXML JSZip generator (`docs/ssdf/tools/`) | `SKD-SSDF-CHK-01_Phase1.md` |
| **Phase 2 (`D01`–`D03`)** | `D01` Framework Registration (MD/JSON), `D02` Practice & Control Mapping + 19-Doc Register (MD/XLSX), `D03` Cross-Framework Mapping (MD/XLSX) | Validated `D00` + verified external versions | Generated strictly from `D00`; `fullCalcOnLoad` + XML parser verification | `SKD-SSDF-CHK-02_Phase2.md` |
| **Phase 3 (`D04`–`D06`)** | `D04` Assessment Architecture + Questionnaire (MD/XLSX), `D05` Maturity & Risk Architecture + 8 Scenarios (MD/XLSX), `D06` Evidence & Audit Architecture (MD/XLSX) | `D00` + verified `assessmentV2`, Risk, `CryptographicWormLedger` | Generated from `D00`; deterministic scoring formula checks in XLSX | `SKD-SSDF-CHK-03_Phase3.md` |
| **Phase 4 (`D07`–`D09`)** | `D07` Product Requirements Spec (MD + XLSX annex), `D08` Enterprise Technical Architecture (MD + `openapi/ssdf-api.yaml` OpenAPI 3.1 + Mermaid diagrams), `D09` Integration & Security Architecture (MD: SARIF/CycloneDX/SPDX/CSAF/OpenVEX/Sigstore/in-toto/NVD/KEV/EPSS/OSV + Copilot guardrails) | `D00`–`D06` + verified repo `DbConnector`, `tenantGuard`, `outbox_events`, `ai/gateway` | Verified vs proposed path tagging; ADRs for every `NEW` module & storage/vector/local-parity choice | `SKD-SSDF-CHK-04_Phase4.md` |
| **Phase 5 (`D10` & Closure)** | `D10` Implementation Readiness & Engineering Handover (MD + WBS XLSX + Mermaid capability dependency graph), QA Gate Report (`G0`–`G8`), `SKD-SSDF-EXEC-002_COMPLETION_REPORT.md` | `D00`–`D09` complete & validated | Cross-file consistency check (`D00` == `D01`–`D10`), workbook XML validation, Gate `G0` write-scope check | `SKD-SSDF-CHK-05_Phase5.md` (`G8 = PENDING APPROVAL`) |

---

## 2. Explicit Scope Deferrals Logged Under `DEC-01` (§6)
- Narrative Customer-Zero / Producer-Agnostic prose **Implementation Guide** (old PRM-001 D01 narrative) -> *Practice guidance fields captured structurally inside `D00`/`D02`; full narrative guide deferred to `EXEC-003` documentation stream.*
- **Tenant 90-day / 12–24-month Adoption Roadmap** (old PRM-001 D08 Track A) -> *Engineering product delivery sequencing & WBS captured in `D10`; customer adoption playbook deferred to `EXEC-003`.*
- **Rendered DOCX Exports** (§5.1) -> *Source Markdown + canonical JSON + XLSX generated in `EXEC-002`; DOCX rendering deferred per §5.1.*

---

## 3. Standard Validation Sequence Per Phase (Gates `G0`–`G8`)
Every phase checkpoint runs automated checks in `docs/ssdf/tools/`:
1. **Classification & Provenance Check (`G1`):** Scan for zero Class `A-ISO` claims on clause content and zero `"shall"` verbs attributed to ISO.
2. **Compatibility Check (`G2`):** Confirm zero duplicated engines and decision records for all `NEW` items.
3. **Dataset & Schema Validation (`G3`):** Validate `D00` against `D00_Dataset.schema.json` (0 duplicates, 0 orphans).
4. **Security Traceability (`G4`):** Every new entity, API, job, and AI path includes tenant isolation (`FORCE ROW LEVEL SECURITY` / `SET LOCAL`), RBAC, and WORM audit coverage.
5. **Product & WBS Traceability (`G5`–`G6`):** 42/42 practices -> FRs -> MUST TCs; all file paths marked `VERIFIED PATH` or `PROPOSED PATH`.
6. **Editorial & Workbook Validation (`G7`):** British English check (§5.4 exceptions respected); JSZip + XML parser re-opens every XLSX checking valid XML, `fullCalcOnLoad`, matching table ranges, data validations, and conditional formatting.
7. **Write-Scope Safety (`G0`):** `git --no-optional-locks status` / `git diff --name-only` confirms changes exist **only** under `docs/ssdf/**`.
8. **Acceptance (`G8`):** Recorded strictly as **`PENDING APPROVAL`** until human review.
