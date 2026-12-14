> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *Programme: SKD-SSDF-PRG-001 | Execution: SKD-SSDF-EXEC-002*

# Architecture & Programme Decision Register (`DECISION_REGISTER`)

| Control field | Value |
|---|---|
| Document ID | `SKD-SSDF-REG-DEC` |
| Version | `1.0` |
| Status | `FOR REVIEW` |

## Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| `1.0` | `2026-12-02` | Skanda SSDG Programme | Recorded governance, tooling, numbering supersession, and Step 0 architecture decisions. |

---

## Decisions (`DEC-01` – `DEC-06`)

| DEC ID | Title | Status | Context & Basis | Decision | Consequences & Affected Artefacts |
|---|---|---|---|---|---|
| `DEC-01` | Deliverable Numbering Supersession (`PRM-001` v2.0 -> `EXEC-002` v2.0) | `APPROVED_BY_DIRECTIVE` (`§6`) | Master Prompt PRM-001 v2.0 used a 10-deliverable numbering where D01 was the full implementation guide and D08 was the roadmap. Directive EXEC-002 §6 restructures D00–D10 cleanly around framework, governance, product/technical/integration, and readiness handover. | Adopt EXEC-002 §6 numbering (`D00`–`D10`). Map old PRM-001 items per §6: practice guidance -> fields in `D00`/`D02` (**narrative Implementation Guide deferred to `EXEC-003`**); old D02 -> `D02`; old D03 -> `D04`; old D04 -> `D06`; old D05 -> `D03`; old D06 -> `D07`; old D07 -> `D08 + D09`; old D08 -> `D10` (**tenant adoption roadmap deferred to `EXEC-003`**); old D09 -> `D02` annex; old D10 -> `D10`. | All Phase 1–5 files follow EXEC-002 §6 IDs; all deferred items listed explicitly in `SKD-SSDF-EXEC-002_COMPLETION_REPORT.md`. |
| `DEC-02` | Programme Directory Structure (`docs/ssdf/**`) | `ACCEPTED` (`§16`) | Existing `docs/` uses kebab-case domain folders (`docs/compliance-frameworks/`, `docs/ztna/`, `docs/ucme/`) with no existing `docs/ssdf/` folder. | Adopt the §16 directory structure strictly under `docs/ssdf/**` without modifying any outside folder. | Write scope Gate `G0` stays strictly bounded to `docs/ssdf/**`. |
| `DEC-03` | Spreadsheet Generation Strategy (JSZip OOXML) | `ACCEPTED` (`§5.2`) | Python (`python.exe` / `openpyxl`) is unavailable on host, while `jszip@3.10.2` already exists in the repository `node_modules` tree without changing `package.json`. | Build deterministic OOXML `.xlsx` generators using existing Node.js + `jszip@3.10.2` stored solely in `docs/ssdf/tools/`, setting `fullCalcOnLoad`, Excel Tables, `autoFilter`, data validations, conditional formatting, sheet protection (no hardcoded passwords), and parser validation. | Zero dependency or lockfile edits; satisfies Gate `G7` & §5.2. |
| `DEC-04` | Module Reclassification Proposal: `MOD-D` (`NEW` -> `EXTEND`) | `PROPOSED` *(for CHK-00A review)* | `RequirementsModule` (`SupportingModules.tsx`), `frameworkRequirementsMasterData.ts`, and `cm_common_control_objectives` (`013`/`015`) already store and render framework requirements. Creating a separate `MOD-D` requirements engine would breach §1 (`no competing engine`). | Propose reclassifying `MOD-D` (Security Requirements Management) from `NEW` to **`EXTEND`** (extending existing requirements/control-library UI + `cm_*` repository for tenant SDLC baselines). Keep `MOD-E` (`NEW` entity/UI under `risks_controls`), `MOD-G` (`NEW` supply chain ingestion/SBOM service under `monitoring`/`ThirdPartyAssets`), and `MOD-I` (`NEW` canonical CVE/KEV/EPSS/VEX engine surfaced under existing `ThreatIntelWorkspace` / `FindingsCAPAModule`). | Prevents duplicate requirements engines; clean `navConfig.ts` footprint (zero new top-level menus). |
| `DEC-05` | Design Token Source of Truth (§5.3) | `ACCEPTED` | Shared CSS tokens live in `src/index.css` (`--skanda-*`, `--surface`, `--status-*`) and landing tokens in `src/components/landing/landingTokens.ts`. | Document UI/UX wireframes and XLSX themes using existing `src/index.css` + `landingTokens.ts` palette (`#0F2747` / `#0284C7` / `#1E293B`), falling back to `#1F3864` / `#00788A` where neutral report styling applies. | Zero competing design system introduced. |
| `DEC-06` | Transactional Outbox & Local-Parity Mode Guard (§12) | `PROPOSED` *(for D08)* | `001_canonical_schema.sql` / `002_rls_policies.sql:230` already define PostgreSQL `outbox_events` (`FORCE ROW LEVEL SECURITY`), while SQLite/JSON local mode (`sqliteManager.ts`) has no RLS (`tenantGuard.ts:11-15`). | Reuse existing PostgreSQL `outbox_events` for SSG domain events (`D08`) and declare SQLite/JSON local mode strictly **non-production** with `ADR-007` + mandatory `tenantScopedQuery()` / `assertRowTenant()` checks (`§12`). | Reuses canonical outbox; eliminates silent cross-tenant fallback ambiguity in local mode. |
