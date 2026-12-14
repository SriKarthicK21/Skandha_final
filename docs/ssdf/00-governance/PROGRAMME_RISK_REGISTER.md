> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *Programme: SKD-SSDF-PRG-001 | Execution: SKD-SSDF-EXEC-002*

# Programme Risk Register (`PROGRAMME_RISK_REGISTER`)

| Control field | Value |
|---|---|
| Document ID | `SKD-SSDF-REG-PRK` |
| Version | `1.0` |
| Status | `FOR REVIEW` |

## Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| `1.0` | `2026-12-02` | Skanda SSDG Programme | Initial programme risks (`PRK-01`–`PRK-08`) identified at Step 0 baseline verification. |

---

## Programme Risks (`PRK-01` – `PRK-08`)

| PRK ID | Risk Description | Likelihood | Impact | Owner | Mitigation Strategy |
|---|---|---|---|---|---|
| `PRK-01` | Published ISO/IEC 26585:2026 text differs from the 42-subsection §5 provisional outline (renumbering, extra clauses, or normative `"shall"` obligations) | Medium | High | Product / Legal (`AR-01`, `AR-02`) | Immutable Skanda `SSDF-*` IDs separated from mutable `external_ref`, framework version lifecycle (`26585:2026-provisional-0.9` -> `26585:2026-licensed-1.0`), and full `D00-04` Confirmation Log (`§4.4`). |
| `PRK-02` | PostgreSQL `003` and `004` tables lack `FORCE ROW LEVEL SECURITY` (`DSC-02`), and DDL does not prove runtime role lacks `BYPASSRLS` / table ownership (`CVR-030`) | Medium | Critical | DB Arch / Sec Arch (`AR-04`, `AR-10`) | Mandate `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` on all new SSG tables in `D08`, non-owner/non-`BYPASSRLS` runtime role in deployment spec, and flag `003`/`004` hardening before `EXEC-003` prod release. |
| `PRK-03` | Legacy UI modules (`WorkflowsModule.tsx`, `FindingsCAPAModule.tsx`) reference deprecated `x-tenant-id` headers or legacy role names (`SUPER_ADMIN`) | Medium | Medium | Frontend / Auth Lead | Anchor SSG specification solely on verified Bearer JWT (`authenticateTenant`) and canonical 7 `ROLES` in `server/rbac/permissions.ts`; avoid legacy patterns. |
| `PRK-04` | `CryptographicWormLedger.ts` currently persists blocks in memory only (`DSC-07`), threatening WORM durability expectations | Medium | High | Platform / Evidence Arch | Specify PostgreSQL-persisted WORM block header/hash ledger (zero content/PII, tombstone deletion support) in `D06` & `D08`. |
| `PRK-05` | Gemini gateway models in `ModelRegistry.ts` sit at `PENDING_APPROVAL` for `PUBLIC`/`INTERNAL` only, and no vector store (`pgvector`) exists (`DSC-08`) | High | High | AI Governance / Arch (`AR-03`) | Define ADR for tenant-isolated retrieval without assuming an unbuilt vector DB, apply strict redaction (`OutboundDataProtection`), enforce 4-class AI policy, and require explicit model/classification sign-off before `MOD-P` go-live. |
| `PRK-06` | Duplicate requirements or control engines built across `RequirementsModule`, `FrameworkFactoryEngine`, and `cm_*` mapping tables | Low | High | Chief Architect (`AR-03`) | Reclassify `MOD-D` from `NEW` to `EXTEND` (`DEC-04`), enforcing `0` competing engines (`Gate G2`). |
| `PRK-07` | Repository dirty baseline (`437` existing modified/untracked files) accidentally touched during documentation execution | Low | High | Executor / Release Owner | Strict `docs/ssdf/**` write boundary verified at every checkpoint via `git status` / `git diff --name-only` (`Gate G0`). |
| `PRK-08` | Unverified `SSDF v1.2` (`SP 800-218r1` IPD Dec 2025) requirements accidentally leaked into provisional ISO baseline | Low | Medium | Framework Lead | Keep `v1.1` as strict crosswalk reference and cite `v1.2` only under clearly separated `[EXT:NIST-SSDF-v1.2-DRAFT]` notes. |
