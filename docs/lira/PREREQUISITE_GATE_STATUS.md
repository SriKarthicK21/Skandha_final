# LIRA — Platform Security Prerequisite Gate

| Field | Value |
|---|---|
| Purpose | Define, with evidence, the platform conditions that must hold before LIRA stores real tenant legal material, and the interim regime until they hold |
| Decision needed | Confirm the sequencing in §4 (`DECISION_REQUEST_PACK.md` §"Sequencing") |
| Version / date | 1.0 · 2026-11-17 |
| Rule | A prerequisite is `Cleared` only with an executed test on the target database and a recorded result. Design intent is not clearance. |

## 1. Why this gate exists

LIRA holds material that is more sensitive than ordinary GRC records: legal advice, matter files, privileged designations, draft positions, contractual terms and regulatory exposure. A cross-tenant leak is not a data-quality incident; it can destroy privilege, prejudice a matter and create direct legal liability. Application-level `WHERE tenant_id = …` filtering is necessary but not sufficient as the only control.

## 2. Gate table

| ID | Prerequisite | Required condition (testable) | Current state (evidence) | Status |
|---|---|---|---|---|
| **PG-1** | Database-level tenant isolation | PostgreSQL RLS **enabled and forced** on every LIRA table; application connects as a **non-owner runtime role** with `SELECT/INSERT/UPDATE/DELETE` only; migration role separate; a two-tenant negative test fails to read across tenants **as the runtime role**; `TRUNCATE` and trigger-disable attempts are refused | RLS policies exist in migrations 002/007/009/013/014 but **no table in a running environment has RLS enforced**. A-6 reproduced 10 bypasses as the app role, including `DISABLE TRIGGER`, `NO FORCE ROW LEVEL SECURITY`, `TRUNCATE`, self-set `app.is_platform_admin` (`docs/control-mapping/a6/00-preflight-and-write-path-register.md` §2.2). One DB role owns every table; no `GRANT`/`CREATE ROLE` in any migration. Migration 009 reads `app.current_tenant`, which nothing sets (CM-P0-04) | **Not implemented** |
| **PG-2** | Trusted actor identity | Actor (human/system/AI) resolved server-side from the verified token or service credential; actor **type** recorded on every legal write; step-up authentication available for approvals; no actor identity accepted from `x-user-name`, body or query | Token identity and session revocation exist (`authMiddleware.ts`). No actor type field; some routes read `x-user-name` (platform F-07); **MFA/SSO are client-side simulations** (F-04); no step-up mechanism | **Partially implemented** |
| **PG-3** | Canonical tenant identifiers | One canonical tenant key (UUID) used by tokens, application rows, RLS predicates and cross-store joins; mapping from legacy tenant codes is explicit and tested | Tokens carry a tenant code (`tenant_skanda`); RLS helper in 002 casts to UUID; the mismatch is recorded as CM-P1-19 and A-6 G-14; tenant guard sets two different GUC names | **Not implemented** |
| **PG-4** | Managed encryption keys | Envelope encryption with a real KMS/HSM per environment; per-tenant (optionally per-matter/per-document) data keys; no literal key material in the repository; production startup fails without KMS; rotation recorded with key version per row | `EnterpriseSecretsManager.ts` derives a "master key" from the literal `skanda-hsm-master-kms-cmk-2026` (`:58`, `:204`); the AWS provider returns the DEK unwrapped (`:105`); provider defaults to `LOCAL_DEVELOPMENT` (`:143`); platform decision **D9** defers provider selection and blocks connectors (open item O-3) | **Blocked by external dependency** |
| **PG-5** | Tamper-evident audit | Append-only audit for legal events; hash chain verified on read; TRUNCATE and trigger-disable refused for the runtime role; independent anchoring or an explicit "not anchored" disclosure; restore-from-backup verification | SQLite `platform_audit_ledger` has hash chain + before-UPDATE/DELETE abort triggers; no TRUNCATE trigger; no external anchoring; A-6 B10 shows a truncated chain verifying as intact. No restore test recorded | **Partially implemented** |
| **PG-6** | Governed mapping lifecycle (A-6) | Obligation→control writes only through the governed gateway: AI Suggested → Pending Validation → Approved / Superseded, with creator≠approver, actor from trusted context, immutable versioned history, and an effective-mapping read view consumed by every reader | Migration 013 schema exists (not applied). **A-6 is not complete**: legacy `POST /api/v1/cross-framework/mappings` still accepts caller-supplied `VERIFIED`; no `v_effective_mappings`; 17 consumers none of which read an effective view; A-6 P0-01/02/03 open | **Not implemented** |

## 3. Interim regime (what is permitted while the gate is open)

| Allowed | Not allowed |
|---|---|
| Synthetic tenants with fabricated legal documents clearly marked (e.g. `TEST-FABRICATED-*` in filename and content) | Any real customer legal document, matter, advice or privileged material |
| Public legal texts imported with provenance for the shared library (subject to source terms) | Storing official text where the source's terms are unclear or restrictive |
| Deterministic engines, schema, APIs and UI developed against synthetic fixtures | Any claim of database-level isolation, encryption-at-rest by managed keys, or externally anchored audit |
| Read-only display of library content with explicit verification-layer labels | Any tenant legal determination presented as approved |
| Local/test SQLite runs | Presenting SQLite test results as evidence of PostgreSQL RLS behaviour |

**Environment marking:** every LIRA environment must state its regime (`SYNTHETIC_ONLY` / `GATE_CLEARED`) in `/health` and in the UI footer, so a demo can never be mistaken for a production-ready legal store.

## 4. Recommended sequencing (for your confirmation)

1. **LIRA-1 may start now** with public legal texts and synthetic tenants: source registry, library/versioning, commencement model, obligation registry on `cm_requirements`, and the review/approval workflow core. These are additive schema + services and do not require real tenant legal material.
2. **PG-3 then PG-1 must clear before LIRA-2** (applicability produces tenant legal determinations) is demonstrated to any real tenant. PG-1 and PG-3 are the same platform workstream; splitting them creates a false sense of progress.
3. **PG-4 must clear before LIRA-4** stores any tenant document with a classification above `Internal Confidential`. Until then LIRA-4 runs only against fabricated documents in a `SYNTHETIC_ONLY` environment.
4. **PG-2 must clear before** any approval record is described as written after step-up authentication, and before Decision 7 (signatures) can be revisited.
5. **PG-5 must clear before** any LIRA audit statement stronger than "append-only by application design; hash-chained; not externally anchored".
6. **PG-6 must clear before** any LIRA screen exposes an obligation→control write. Until then, mapping is read-only and the write control is behind a default-off flag with a 503 `GOVERNED_STORE_REQUIRED` response in non-PostgreSQL mode (mirroring the A-6 DQ-5 recommendation).

## 5. Evidence required to mark each gate cleared

| Gate | Minimum evidence artefact |
|---|---|
| PG-1 | CI job against target PostgreSQL: two-tenant read/insert/update/delete attempts as runtime role; `NO FORCE RLS` attempt; trigger-disable attempt; TRUNCATE attempt; policy-coverage query proving every tenant table has a policy. Stored output, not a summary. |
| PG-2 | Tests showing actor type on each legal write, header/body identity ignored, and step-up challenge on approve/reject. |
| PG-3 | Test showing one tenant identity across token → request context → SQL session → RLS predicate → audit record. |
| PG-4 | KMS integration test: wrap/unwrap, rotation with two active versions, startup failure without KMS, no literal key material (static scan). |
| PG-5 | Chain verification test plus TRUNCATE-refusal test plus a backup/restore test with stated results. |
| PG-6 | A-6 closure report with the governed gateway test, effective-view consumer tests and legacy write path disabled (410). |
