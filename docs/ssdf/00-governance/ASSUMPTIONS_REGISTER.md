> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *Programme: SKD-SSDF-PRG-001 | Execution: SKD-SSDF-EXEC-002*

# Assumptions Register (`ASSUMPTIONS_REGISTER`)

| Control field | Value |
|---|---|
| Document ID | `SKD-SSDF-REG-ASM` |
| Version | `1.0` |
| Status | `FOR REVIEW` |

## Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| `1.0` | `2026-12-02` | Skanda SSDG Programme | Carried forward `ASM-01`–`ASM-06` from Phase 0 `v0.9` and added Step 0 verification assumptions `ASM-07`–`ASM-08`. |

---

## Assumptions (`ASM-01` – `ASM-08`)

| ASM ID | Assumption (Class D) | Impact if Wrong | Affected Deliverables | Validation Owner / Action |
|---|---|---|---|---|
| `ASM-01` | No licensed ISO/IEC 26585:2026 PDF or clause index is available in this engagement; the 42-subsection outline in PRM-001 §5 reflects the provisional baseline structure. | High — Clause counts, numbering, titles, or normative obligations could differ in the published edition. | `D00`–`D10` | Maintain Provisional Mode (`B` / `[ISO-CONFIRM]`); track every clause in `D00-04` (`CNF-01`–`CNF-07`). |
| `ASM-02` | British English is confirmed as the uniform language standard (excluding published US standard titles and existing repo identifiers per §5.4). | Low — Editorial formatting only. | `D00`–`D10` | Confirmed by EXEC-002 control header. |
| `ASM-03` | Primary enterprise deployment uses PostgreSQL with RLS (`002`–`017`); SQLite/JSON parity (`sqliteManager.ts`) is non-production desktop/dev only. | High — Schema DDL, triggers, `outbox_events` relay, and fail-closed startup rely on PostgreSQL. | `D07`, `D08`, `D09`, `D10` | Validate production PostgreSQL runtime role privileges (`NO BYPASSRLS`, non-owner) per `CVR-030`. |
| `ASM-04` | Existing `server/services/ai/gateway/` (`@google/genai`) remains the sole sanctioned LLM gateway for `MOD-P`, with external models currently gated at `PENDING_APPROVAL` and limited to `PUBLIC`/`INTERNAL` data in `ModelRegistry.ts`. | Medium — External LLM invocation over confidential tenant evidence requires explicit data classification clearance & retention review. | `D07`, `D08`, `D09`, `D10` | Confirm Gemini enterprise data-retention/DPA terms and vector/retrieval indexing plan with AI Governance Owner (`SKD-SSDF-PRG-001` Phase 4). |
| `ASM-05` | Canonical 7 `ROLES` in `server/rbac/permissions.ts` can be extended in `EXEC-003` with new dotted `ssdf.*` permissions and engineering role/persona mappings without breaking existing tenant JWTs. | Medium — RACI, approval gates, and developer self-service rely on role granularity. | `D04`, `D07`, `D08`, `D10` | Review proposed RBAC permission matrix in `D07`/`D10` with Security Architect before `EXEC-003`. |
| `ASM-06` | Heavy raw binary artefacts (SBOMs, SARIF files, VEX bundles, provenance attestations) will reside in tenant-partitioned encrypted object storage with AV scan + SHA-256 verification rather than JSON blobs or in-memory arrays. | High — Storage limits, immutability, crypto-shredding, and backup policies depend on object-store choice. | `D06`, `D08`, `D09`, `D10` | Confirm storage adapter choice in `D08` ADR (`EXEC-003` scoping). |
| `ASM-07` | PostgreSQL `018` may be reserved or in flight elsewhere; next SSG migration slots (`>= 019`) require `CF-DEC-07` owner allocation before `EXEC-003`. | Medium — Migration sequence collision risk across active feature branches. | `D08`, `D10` | Confirm migration slot allocation before `EXEC-003`. |
| `ASM-08` | Node.js + `jszip@3.10.2` (already present in repo `node_modules`) plus existing XML/ZIP parsers validate generated `.xlsx` workbooks cleanly without Excel desktop COM automation. | Low — Automated OOXML parsing validates schema/tags; desktop Excel check recommended before final external distribution. | `D00`, `D02`–`D07`, `D10` | Run JSZip + XML parser verification in Phase 1–5 tools (`§5.2`). |
