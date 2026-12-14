> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *Programme: SKD-SSDF-PRG-001 | Execution: SKD-SSDF-EXEC-002*

# Discrepancy Register (`DISCREPANCY_REGISTER`)

| Control field | Value |
|---|---|
| Document ID | `SKD-SSDF-REG-DSC` |
| Version | `1.0` |
| Status | `FOR REVIEW` |

## Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| `1.0` | `2026-12-02` | Skanda SSDG Programme | Initial Step 0 discrepancies identified between Phase 0 discovery, master prompt assumptions, and verified repository code. |

---

## Discrepancies (`DSC-01` – `DSC-08`)

| DSC ID | Source / Claim Disagreement | Winner (per Section 2 Precedence) | Repository Evidence | Resolution / Blueprint Impact |
|---|---|---|---|---|
| `DSC-01` | Earlier notes cited `server/services/masRAGKnowledgeService.ts` as an active RAG service; recursive search shows file does not exist (`NOT FOUND`) | Codebase at baseline commit | Recursive filesystem scan across `server/` | Regulatory grounded AI logic resides in `server/services/regulatory/AIRegulatoryCopilotService.ts` + `server/services/ai/gateway/*`; do not cite non-existent `masRAGKnowledgeService.ts`. |
| `DSC-02` | Phase 0 implied uniform `FORCE ROW LEVEL SECURITY` across all PostgreSQL tables; migrations `003_enterprise_risk_os.sql` and `004_enterprise_tprm_continuous_assurance.sql` lack `FORCE ROW LEVEL SECURITY`, and `002`/`003` cast `tenant_id` as `::UUID` while `013`–`017` use `TEXT` | Codebase SQL migrations | `server/db/migrations/002`, `003`, `004`, `006`–`008`, `013`–`017` | D08/D09 MUST specify `ENABLE ROW LEVEL SECURITY` **and** `FORCE ROW LEVEL SECURITY` on every new SSG table plus non-`BYPASSRLS` non-owner app role, and note remediation of `003`/`004` as a platform prerequisite. |
| `DSC-03` | Phase 0 grouped PostgreSQL connection & pooling solely under `PostgresConnectionManager.ts`; `PostgresConnectionManager` tracks health/fallback state (`currentSchemaVersion = '003_enterprise_risk_os'`), while actual `pg.Pool` and ACID `withTransaction()` live in `server/lib/DbConnector.ts` | Codebase at baseline commit | `server/services/PostgresConnectionManager.ts:57-69`, `server/lib/DbConnector.ts:1-95` | D08 must reference **`server/lib/DbConnector.ts`** + **`server/lib/tenantGuard.ts` (`withTenantScope`)** for pooled `SET LOCAL` execution. |
| `DSC-04` | Phase 0 noted no formal message broker / event bus without mentioning PostgreSQL `outbox_events` | Codebase SQL migrations | `server/db/migrations/001_canonical_schema.sql`, `002_rls_policies.sql:230` | D08 event architecture will **reuse the existing `outbox_events` transactional outbox table** (with `FORCE ROW LEVEL SECURITY`) plus `tenantSseHub.ts`, avoiding a duplicate outbox or ungrounded broker. |
| `DSC-05` | Canonical `server/rbac/permissions.ts` defines 7 `ROLES` (`SUPER_ADMINISTRATOR`, etc.), while some legacy frontend components check `SUPER_ADMIN` or `PLATFORM_AUDITOR` | Codebase (`permissions.ts` vs UI) | `server/rbac/permissions.ts:156-166`, `src/components/modules/FindingsCAPAModule.tsx:54-56` | D07/D08/D10 RBAC design anchors cleanly to **`server/rbac/permissions.ts`** (`PERMISSIONS` + `ROLES`), flagging legacy role-string cleanup to EXEC-003. |
| `DSC-06` | `WorkflowsModule.tsx:54` still sends legacy `x-tenant-id` header client-side, whereas `authenticateTenant` / `rejectTenantMismatch` refuse spoofed tenant headers | Codebase server middleware vs legacy UI | `src/components/modules/WorkflowsModule.tsx:54`, `server/middleware/authMiddleware.ts`, `server/lib/tenantGuard.ts:134` | SSG frontend calls must rely strictly on verified Bearer JWT / session auth without `x-tenant-id` header authority. |
| `DSC-07` | `CryptographicWormLedger.ts` stores `WormBlock[]` in memory (`private blocks: WormBlock[] = []`) wrapping `CanonicalComplianceEvidence[]`, rather than a SQL-persisted store or arbitrary file-hash WORM table | Codebase at baseline commit | `server/services/CryptographicWormLedger.ts:28-67` | D06/D08 MUST specify persisting WORM block headers/hashes (hashes/IDs/metadata only, zero content/PII) into durable PostgreSQL tables alongside `EnterpriseAuditService.ts` (`ADR-008`). |
| `DSC-08` | `ModelRegistry.ts` defines `embeddings` capability only on `fake-deterministic-model`; real Gemini models (`gemini-3.1-pro-preview`, `gemini-3.8-flash`) are marked `PENDING_APPROVAL` and restricted to `PUBLIC`/`INTERNAL` data; zero `pgvector` or vector index exists in repo | Codebase AI Gateway | `server/services/ai/gateway/ModelRegistry.ts:20-95`, recursive `server/` scan | D08/D09 Copilot RAG (`MOD-P`) cannot assume an existing vector DB or `CONFIDENTIAL` external model clearance; requires explicit ADR + tenant-isolated PostgreSQL retrieval/redaction design. |
| `DSC-09` | Master prompt PRM-001 v2.0 deliverable numbering vs EXEC-002 v2.0 deliverable table (Section 6) | This Directive (§2 Precedence 1) | `SKD-SSDF-EXEC-002` Section 6 | Governed by **`DEC-01`** (EXEC-002 Section 6 supersedes PRM-001 numbering; D01/D08 narrative guide/tenant adoption roadmap deferred to EXEC-003). |
| `DSC-10` | Phase 0 classified `MOD-D` (`Security Requirements Management`) as `NEW`, while `SupportingModules.tsx` (`RequirementsModule`), `frameworkRequirementsMasterData.ts`, and `013`/`015` `cm_*` tables already handle requirements | Directive §3.6 & §11.2 | `src/components/modules/SupportingModules.tsx`, `server/db/migrations/015_unified_control_mapping_foundation.sql` | Proposal in `CHK-00A` / `DEC-04`: reclassify **`MOD-D` from `NEW` to `EXTEND`** (reusing `cm_*` schema & requirements/control-library UI). |
