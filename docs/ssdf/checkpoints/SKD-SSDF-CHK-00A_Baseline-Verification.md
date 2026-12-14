> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *Programme: SKD-SSDF-PRG-001 | Execution: SKD-SSDF-EXEC-002 | Checkpoint: CHK-00A*

# Step 0 Baseline Verification Checkpoint (`SKD-SSDF-CHK-00A`)

| Control field | Value |
|---|---|
| Document ID | `SKD-SSDF-CHK-00A` |
| Version | `1.0` |
| Status | `PENDING APPROVAL` *(Gate G8 — `PAUSE_AFTER_STEP0 = yes`)* |
| Execution Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| Branch | `ai-guardian/gate-3b` |
| Commits Since Phase 0 Discovery | `0` (`LOG_SINCE_PHASE0 = empty`; baseline commit unchanged) |

## Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| `1.0` | `2026-12-02` | Skanda SSDG Programme | Completed Step 0 baseline verification, CVR audit, discrepancy logging, reclassification proposals, and Checkpoint 0 preservation. |

---

## 1. Checkpoint 0 Preservation Verification (§3.1 & §3.8)
- **Original Phase 0 Discovery File:** `C:\Users\karthikeyan.j\.gemini\antigravity\brain\84a1cea4-b649-4b1e-bf6e-a51c15aa3a9c\ssg_product_blueprint\SKD-SSDF-WRK-001_Phase0_Discovery.md` (`21,765` bytes, SHA-256 `42057205bf74cb26407032bbd66ce0b8ad7a745ee426f5c176509f545b29e1d5`)
- **Preserved Copy in Repo Write Scope:** `docs/ssdf/01-discovery/SKD-SSDF-WRK-001_Phase0_Discovery.md` (`21,765` bytes, SHA-256 `42057205bf74cb26407032bbd66ce0b8ad7a745ee426f5c176509f545b29e1d5`)
- **Hash Equality Verification:** `COPY_HASH_MATCH = true` (original left untouched; copy never edited).

---

## 2. Claim Verification Summary (`CLAIM_VERIFICATION_REGISTER.md`)
All `30` technical, standards-version, schema, security, AI, and tooling claims extracted from `SKD-SSDF-WRK-001` `v0.9` were verified against `HEAD = eaa2b34d3d93b146103a89ae620033d7f239e9f8`:
- **`CONFIRMED`:** `24`
- **`CHANGED`:** `4` (`CVR-009` RLS `FORCE` variance; `CVR-011` `DbConnector` vs `PostgresConnectionManager`; `CVR-015` existing PostgreSQL `outbox_events`; `CVR-024` `MOD-D` reclassification)
- **`NOT FOUND`:** `1` (`CVR-022`: `server/services/masRAGKnowledgeService.ts` absent)
- **`UNVERIFIABLE`:** `1` (`CVR-030`: PostgreSQL `BYPASSRLS` / runtime table-owner role separation cannot be proven from SQL DDL alone — migrations contain zero `CREATE ROLE` / `BYPASSRLS` statements)

**Tooling Confirmed (§5.2):** `jszip@3.10.2` and `docx@9.15.0` exist inside `node_modules/` without touching `package.json`. Spreadsheet generation in Phases 1–5 is unblocked via JSZip OOXML under `docs/ssdf/tools/` (`DEC-03`).

---

## 3. Discrepancies & Module Reclassification Proposals (§3.5 – §3.6)
Ten discrepancies (`DSC-01`–`DSC-10`) are recorded in [DISCREPANCY_REGISTER.md](../00-governance/DISCREPANCY_REGISTER.md). Key findings requiring design alignment in Phases 1–4:
1. **`MOD-D` Reclassification Proposal (`DEC-04`):** Phase 0 marked `MOD-D` (Security Requirements Management) as `NEW`. Verified repo search confirms `RequirementsModule` (`src/components/modules/SupportingModules.tsx`), `src/data/frameworkRequirementsMasterData.ts`, and `cm_common_control_objectives` (`013`/`015`) already exist. **Proposal:** reclassify **`MOD-D` -> `EXTEND`** rather than introducing a competing requirements store.
2. **RLS Hardening Gap (`DSC-02`):** Migrations `002`, `006`, `007`, `008`, `013`, `014`, `015`, `017` apply `FORCE ROW LEVEL SECURITY`, whereas `003_enterprise_risk_os.sql` and `004_enterprise_tprm_continuous_assurance.sql` omitted `FORCE ROW LEVEL SECURITY`; migrations `002`/`003` cast `::UUID` while `013`–`017` use `TEXT`. All new SSG tables in `D08` MUST enforce `FORCE ROW LEVEL SECURITY` and non-owner/non-`BYPASSRLS` runtime roles.
3. **Existing PostgreSQL Outbox (`DSC-04`):** `001_canonical_schema.sql` / `002_rls_policies.sql:230` already implement `outbox_events` with `FORCE ROW LEVEL SECURITY` — `D08` will reuse `outbox_events` rather than proposing a redundant table or ungrounded external broker.
4. **WORM Ledger Persistence (`DSC-07`):** `CryptographicWormLedger.ts` maintains blocks in memory (`WormBlock[]`); `D06`/`D08` will specify PostgreSQL persistence of WORM hashes/metadata only (zero PII or raw evidence content).
5. **AI Gateway Constraints (`DSC-08`):** `ModelRegistry.ts` marks `gemini-3.1-pro-preview` and `gemini-3.8-flash` `PENDING_APPROVAL` restricted to `PUBLIC`/`INTERNAL`, and zero `pgvector`/vector index exists in `server/`.

---

## 4. Clause Confirmation Register Carry-Forward (§3.7)

*`CNF-01` to `CNF-05` carried forward verbatim from Phase 0 Discovery `v0.9`; new Step 0 confirmations start at `CNF-06`.*

| ID | Item Requiring Confirmation Against Licensed ISO/IEC 26585:2026 | Provisional Treatment in `v0.9` |
|---|---|---|
| `CNF-01` | Official ISO catalogue metadata (Edition 1, stage `60.60`, publication date `5 November 2026`, page count `25`, ICS `35.030`) blocked behind `iso.org` Cloudflare `403`. | Recorded unverified; marked `[ISO-CONFIRM]` / operator confirmation required. |
| `CNF-02` | Exact numbering, titles, count (`42` across `5.1`–`8.3`), and clauses `1`–`4` (Scope, Normative references, Terms, Framework overview e.g. `4.3`) + any Annexes. | Uses §5 outline as `v0.9` baseline `[ISO-CONFIRM]`. |
| `CNF-03` | Normative verb usage (`"shall"` requirements vs `"should"` guidance vs informational text) and whether the standard states suitability for conformity assessment / certification. | Describes all practices neutrally as outcomes/practices; never uses `"shall"` or implies certifiability. |
| `CNF-04` | Direct relationship / acknowledgement between ISO/IEC 26585 and NIST SP 800-218 v1.1 (`PO`/`PS`/`PW`/`RV`). | Explicitly labelled as a provisional crosswalk `[ISO-CONFIRM]`. |
| `CNF-05` | Whether ISO/IEC 26585 defines any native maturity/capability/implementation-tier model. | Maturity scale (`L0–L5`) and implementation tiers explicitly attributed solely as `[SKANDA-REC]`. |
| `CNF-06` | *(New)* Confirm final published ISO/IEC 26585:2026 text differences relative to March 2026 DIS (since §4.1 warns DIS text cannot substitute final text). | Held at Class `B` (`[ISO-CONFIRM]`); no DIS text ingested. |
| `CNF-07` | *(New)* Confirm exact published sub-version identifier for OWASP Top 10 for LLM Applications (`v2025`) used in `MOD-P` assurance mapping (§7.10). | Pinned provisionally to `2025`; re-verified prior to `D03`/`D09` closure. |

---

## 5. Step 0 Quality Gates (`G0` – `G8`)

| Gate | Status | Evidence |
|---|---|---|
| `G0` Write-scope safety | `PASS` | Verified via `git --no-optional-locks status`: only `docs/ssdf/**` files added (`0` changes to app code, `package.json`, migrations, or pre-existing dirty files). |
| `G1` Source accuracy | `PASS` | Provisional Mode active; Class `A-EXT` versions verified; zero `"shall"` claims attributed to ISO; `CNF-01`–`CNF-07` logged. |
| `G2` Architecture compatibility | `PASS` | Verified `outbox_events`, `DbConnector`, `tenantGuard`, `cm_*`, `ai/gateway`, and proposed `MOD-D` reclassification (`NEW` -> `EXTEND`) to prevent duplication. |
| `G3` Data integrity | `PASS` *(Step 0 scope)* | Preserved `SKD-SSDF-WRK-001` hash match (`42057205...1d5`); full `D00` schema validation executes in Phase 1. |
| `G4` Security | `PASS` *(Step 0 scope)* | Captured RLS `FORCE` gap (`DSC-02`), `BYPASSRLS` runtime audit (`CVR-030`), SQLite local-parity guard (`DEC-06`), and AI gateway classification limits (`DSC-08`). |
| `G5`–`G7` Product, Feasibility & Docs | `PASS` *(Step 0 scope)* | British English consistent; JSZip (`3.10.2`) verified available without modifying `package.json`; `PLN-D00` sequences Phases 1–5. |
| `G8` Acceptance | **`PENDING APPROVAL`** | **Paused per `PAUSE_AFTER_STEP0 = yes`.** Operator sign-off required on `CHK-00A`, `DEC-01` (`PRM-001` v2.0 numbering supersession), and `DEC-04` (`MOD-D` reclassification to `EXTEND`) before launching Phase 1 (`D00`). |
