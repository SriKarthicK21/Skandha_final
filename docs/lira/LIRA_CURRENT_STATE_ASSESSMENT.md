# LIRA-0 — Current State Assessment

| Field | Value |
|---|---|
| Programme | SKANDA Legal & Regulatory Governance Intelligence (LIRA) |
| Document | LIRA-0 deliverable 1 of 10 |
| Version / date | 1.0 · 2026-11-17 |
| Base | `ai-guardian/gate-3b` @ `0c54634` **plus the pre-existing working tree** (9 staged WS-2 paths, 33 modified, 11 deleted, 9 untracked). The worktree was inspected as found; nothing in it was changed by this phase. |
| Method | Direct source inspection on the host, `git` state inspection, `tsc --noEmit` run, two read-only engine suites run, prior programme evidence re-used **only where this session re-verified the underlying file or behaviour**. |
| Labels | **Implemented and verified** · **Implemented, not fully verified** · **Partially implemented** · **Not implemented** · **Blocked by external dependency** |

## 1. Verdict

SKANDA today has **real GRC domain substance and no legal-governance spine**.

- It has a genuine framework/requirement library, a governed-mapping **schema** (migration 013) with a correct orthogonal status model, a hash-chained audit ledger, a substantial DPDP user-experience module, a detailed MAS regulatory engine (in memory), evidence hashing, a questionnaire engine with durable storage, and strong AI-route tenancy fixes from Gate 3b.
- It does **not** have: a source registry or source-terms register, a verification-layer model, point-in-time regulatory versioning in a live store, provision-level commencement data, a legal review/approval workflow, a legal role or matter model, a RAG/retrieval layer, an AI interaction record, notification delivery, enforced entitlements, managed encryption keys, or database-level tenant isolation in any running environment.
- Several assets that *look* like LIRA foundations are **not safe to reuse as authoritative**: the MAS change-detection and "AI regulatory copilot" services are seeded with fabricated change events, fabricated SHA-256 digests and hardcoded legal answers; the document extraction service returns hardcoded extraction payloads; the DPDP dataset asserts one commencement date for every provision. These are catalogued in §9 as findings with the exact disposition LIRA must apply.

**Consequence for sequencing:** LIRA-1 can begin on synthetic data and public legal texts using the existing 013 schema, but **no LIRA feature may hold real tenant legal material, claim database-level isolation, or write mapping status** until the six prerequisites in `PREREQUISITE_GATE_STATUS.md` clear.

## 2. Runtime and baseline (measured this session)

| Item | Observation | Label |
|---|---|---|
| Branch / HEAD | `ai-guardian/gate-3b` @ `0c54634`; worktree dirty as described above | Implemented and verified |
| Host runtime | Default `node v26.13.0`; repository pins Node 22 (`.nvmrc` = `22`; `package.json` `engines.node` = `>=22 <24`) | Implemented and verified |
| Native dependency | `better-sqlite3@11.10.0` binding was restored manually from an out-of-band prebuild (`docs/ai-guardian/00-decision-log.md` D11); any `npm install`/`npm ci` removes it again (O-13/O-14) | Blocked by external dependency |
| Typecheck | `node --max-old-space-size=4096 ./node_modules/typescript/bin/tsc --noEmit` → **exit 2, 146 errors**; largest files: `server/services/PolicyDocxGenerator.ts` 64, `server/repositories/MySqlGrcRepository.ts` 43, `src/components/common/CountryFlag.tsx` 9, `tests/map-visualization.test.ts` 6 | Implemented and verified (pre-existing debt) |
| Recorded test baseline | 26 suites / **648 checks** / 0 failures, including 49 PostgreSQL checks in `test:control-mapping` (`docs/control-mapping/a6/00-preflight-and-write-path-register.md` §1.2, Linux cloud workspace, Node 22.23.4, 2026-11-16) | Implemented and verified **on that host**; not re-run in LIRA-0 |
| Suites re-run this session | `tsx tests/control-mapping/readiness-engine.test.ts` → **32/32 pass, exit 0**; `tsx tests/rbac-authorization.test.ts` → **all pass, exit 0** | Implemented and verified |
| Server entry | `server.ts` 368,908 bytes; 31 routers under `server/`; several hundred route declarations plus inline AI/persistence/webhook/telemetry routes | Implemented and verified |
| Client entry | React 19 SPA, state-based router (`src/App.tsx`), single navigation config (`src/navigation/navConfig.ts`, 10 destinations) | Implemented and verified |
| Build / CI / IaC | `npm run build` script present (Vite + esbuild); **no** `.github`, Dockerfile, Helm or Terraform found | Not implemented |
| Deployment target | Not recorded in the repository; hosting provider unresolved (platform decision D9) | Not implemented |
| Primary local store | SQLite (`data/skanda.sqlite`) + JSON blob `data/grc_database.json` (**7,198,175 bytes**) + per-module JSON | Implemented and verified |
| PostgreSQL | Drivers and migrations exist; no reachable instance in this environment; `setupStagingDb.ts` applies only 001–005 | Partially implemented |

## 3. Persistence: what a legal record would land in today

| Store | Contents | Tenant scoping | Suitability for LIRA |
|---|---|---|---|
| `data/skanda.sqlite` (30 inline tables, `server/db/sqliteManager.ts`) | Canonical GRC tables, SoA, CAPA, ZTNA, audit ledger | `tenant_id` columns, application-filtered | Partial — no RLS, no runtime role split |
| `data/grc_database.json` | Whole browser state mirrored to one server file | **None** (platform finding F-01; WS-2 staged changes add a persistence key guard but the blob remains) | **Unacceptable** for legal data |
| Per-module JSON (`continuous_compliance_db.json`, `questionnaire_intelligence_store.json`, `billing_entitlements.json`, …) | Module state | In-record `tenantId`, single writer | Partial |
| In-memory maps (≈100 module-level stores) | Risk OS, journeys, workflows, regulatory engines, AI cache | Mixed; some `GLOBAL` keys | **Unacceptable** for legal determinations |
| `platform_audit_ledger` (SQLite) | Hash-chained audit records | `tenant_id NOT NULL` | Reusable, with limitations (§6) |
| PostgreSQL migrations 001–014 | Declared canonical/mapping/RLS schemas | RLS policies declared | **Not applied anywhere**; 013/014 have only run against disposable test databases |
| Evidence vault (`data/evidence_vault/<tenant>/`) | Uploaded evidence files | Directory per tenant, filename = SHA-256 | Reusable for file custody only |

**Key point:** the persistence pattern LIRA must avoid is already the platform default — a global JSON blob plus in-memory engines. Any new LIRA table must be created in the one target database with `tenant_id NOT NULL` and RLS, and LIRA must never write to `/api/persistence/*`.

## 4. Identity, tenancy and authorisation

| Capability | What exists (evidence) | Label | LIRA impact |
|---|---|---|---|
| JWT verification | HS256 with constant-time compare, iss/aud/exp/nbf, session revocation (`server/middleware/authMiddleware.ts`) | Implemented and verified | Reusable |
| Tenant from token | `req.tenantContext` built only from verified claims; header/query mismatch → 403 | Implemented and verified | Reusable as the only tenant source |
| Body/query tenant mismatch guard | One implementation in `server/lib/tenantGuard.ts`, used by AI routes and (WS-2) persistence | Implemented and verified | Reuse for every LIRA mutation |
| DB tenant scope mechanism | `withTenantScope()` sets `app.tenant_id` **and** `app.current_tenant_id` transaction-locally | Implemented, not fully verified (no live PostgreSQL run; platform item O-21) | Reusable mechanism; not proof of isolation |
| RLS enforcement | Policies declared in 002/007/009/013/014; **no table in a running environment has RLS enforced**; application role owns every table (A-6 D-01/B2/B3) | Not implemented | **Blocks** any database-isolation claim |
| Canonical tenant identifier | Token carries a tenant code (e.g. `tenant_skanda`); RLS helpers in 002 cast to UUID; mismatch recorded as CM-P1-19 / A-6 G-14 | Not implemented | Prerequisite PG-3 |
| Roles | 7 canonical RBAC roles, 103 permission constants (`server/rbac/permissions.ts`) | Implemented and verified | No legal role exists |
| Legal role / permissions | **No** `LEGAL_ADVISOR`, no `legal.*`, `matter.*`, `privilege.*`, `reviewer.*` permissions anywhere | Not implemented | LIRA-1 must add them additively |
| Matter-level access / break-glass | **Not found** in `server/` or `src/` | Not implemented | Core LIRA security requirement |
| Actor typing (human / system / AI) | Actor is a string (email or `SYSTEM_DAEMON`); no actor-type field, no AI actor identity | Partially implemented | Blocks "AI can never approve" enforcement evidence |
| MFA / SSO | Server has password + scrypt + lockout; **MFA and SSO are browser-side simulations** (platform finding F-04) | Not implemented | Blocks step-up authentication on approvals |
| External-user scoping | Clean-room service exists for auditors; no time-boxed, matter-scoped counsel model | Partially implemented | Extend, do not duplicate |

## 5. Framework library and mapping — the intended LIRA backbone

| Asset | Reality | Label |
|---|---|---|
| Static requirement library | `src/data/frameworkRequirementsMasterData.ts` holds sections and requirements for ISO 27001, ISO 42001, ISO 27701, SOC 2, DPDP and others; DPDP has **2** requirement records (`req-dpdp-sec-6`, `req-dpdp-sec-8-5`) | Implemented, not fully verified |
| Richer DPDP obligation data | `src/data/dpdpCanonicalMasterData.ts`: **11** `DPDP-REQ-*` records with `sectionOrRuleNumber`, `officialText`, `implementationObjective`, `notifiedDate`, `effectiveDate`, `commencementStatus`, `mappedControlCodes`, `evidenceRequirements`, `testProcedure`, `ownerRole`, `changeHistory` | Implemented, not fully verified — and see finding LIRA-CS-06 |
| Governed mapping schema | `server/db/migrations/013_control_mapping_engine.sql`: `cm_framework_versions`, `cm_requirements` (frozen when version is ACTIVE), `cm_requirement_mappings`, `cm_mapping_reviews`, `cm_applicability_decisions`, `cm_audit_log` (hash-chained), `cm_content_provenance`, lineage tables; rollback script present | Implemented, not fully verified (never applied in a real environment) |
| Orthogonal status model | `server/services/controlMapping/types.ts`: separate `ApplicabilityStatus`, `ImplementationStatus`, `EffectivenessStatus`, `MappingValidationStatus`, `CoverageBand`; `RequirementKind` includes `LEGAL_OBLIGATION`; relationship vocabulary `EQUIVALENT / PARTIAL_ALIGNMENT / RELATED / DEPENDENT / NOT_APPLICABLE` | Implemented and verified (32/32 engine tests) |
| Readiness calculation | `server/services/controlMapping/readinessEngine.ts` returns denominator, counts, formula, deductions, per-requirement reasons; `NOT_ASSESSED` never counted as covered | Implemented and verified (32/32) |
| Applicability determinism | `cm_applicability_decisions` stores justification, proposer, approver, review date; **status vocabulary is 3-state `NOT_ASSESSED / APPLICABLE / NOT_APPLICABLE`** — no *Conditionally Applicable*, no *Requires Legal Review*, no unknown-input handling | Partially implemented — LIRA must extend additively |
| Governed approval lifecycle (A-6) | **Not implemented.** Legacy `POST /api/v1/cross-framework/mappings` still accepts a caller-supplied `verificationStatus: "VERIFIED"`; no effective-mapping view exists; 10 database bypasses reproduced on PostgreSQL 16.15 | Not implemented (A-6 P0 open) |
| Legacy mapping engine | `src/services/compliance/CrossFrameworkComplianceEngine.ts` seeds 15 "VERIFIED" mappings, 5 evidence artefacts and named reviewers per tenant, and **defaults to `tenant-acme-corp`** | Must be quarantined, not reused |

**Design consequence (recorded as the default in the programme brief and confirmed here):** model a regulation as a framework of kind `regulation`, an obligation as `cm_requirements` of kind `LEGAL_OBLIGATION`, and put legal-specific fields in a LIRA extension table keyed to `cm_requirements.id` / `cm_framework_versions.id`. No `LegalObligations` or `ObligationControlMappings` duplicate tables.

## 6. Audit, integrity and evidence custody

| Capability | Reality | Label |
|---|---|---|
| Durable audit ledger | `server/services/audit/DurableAuditLedger.ts`: SQLite table, before-UPDATE/DELETE abort triggers, per-record `previous_hash` + `integrity_hash` read inside `BEGIN IMMEDIATE` | Implemented and verified (5/5 suite recorded; structure re-read this session) |
| Audit service | `server/services/EnterpriseAuditService.ts`: canonical payload digest, chain verification, process-memory fallback with `persisted: false` | Implemented, not fully verified |
| Truncation resistance | No TRUNCATE trigger; external anchoring absent; A-6 proved a truncated history can verify as intact (B10, on `cm_audit_log`) | Not implemented |
| Immutability claim | Only "append-only by application design" is supportable | Implemented and verified |
| Evidence hashing | SHA-256 per file; filename is the digest (`server/services/SecureEvidenceService.ts`) | Implemented and verified |
| Signed evidence URLs | HMAC-SHA256 with `EVIDENCE_SIGNING_SECRET` **falling back to a literal** (`SecureEvidenceService.ts:44`) | Partially implemented — must be fixed before legal documents |
| Malware scanning | EICAR substring check only (`SecureEvidenceService.ts:155-163`) | Not implemented (platform F-13) |
| Per-document keys / crypto-erase | Not found | Not implemented |
| Legal hold | Not found | Not implemented |
| KMS | `EnterpriseSecretsManager.ts:58` derives a "master key" from the literal `skanda-hsm-master-kms-cmk-2026`; AWS provider returns the DEK unwrapped (`:105`); provider default `LOCAL_DEVELOPMENT` (`:143`); platform decision D9 defers KMS selection | Blocked by external dependency |

## 7. AI and retrieval

| Aspect | Reality | Label |
|---|---|---|
| Provider | `@google/genai` (Gemini), key from `GEMINI_API_KEY`; ~20 generation call sites | Implemented, not fully verified |
| Model IDs | Several IDs in code (`gemini-2.0-flash`, `gemini-3.8-flash`, `gemini-3.5-flash`, `gemini-3.1-pro-preview`); availability and data terms **unverified** | Blocked by external dependency |
| AI route authentication | Router-level `authenticateAiTenant` (token tenant, `ai_assistant.use`, body-mismatch 403) | Implemented and verified (20/20 suite recorded) |
| Cache tenancy | Cache key includes tenant (Gate 3b-1) | Implemented and verified |
| Retrieval / embeddings / vector store | **Not found** anywhere (`embedding`, `pgvector`, `vectorStore`, `cosineSimilarity` — no implementation) | Not implemented |
| AI interaction record | No `ai_interactions` table/entity; no prompt/model version record; no reconstruction path | Not implemented |
| Classification / redaction / gateway PEP | Open platform finding G-10; no classification or redaction layer | Not implemented |
| Prompt-injection handling | One regex list inside `DocumentExtractionService.sanitizeExtractedText`; retrieval does not exist, so source-page injection is unaddressed | Partially implemented |
| Existing "regulatory copilot" | `server/services/regulatory/AIRegulatoryCopilotService.ts` is keyword matching over in-memory MAS notices with **hardcoded answer text and hardcoded hashes** | Must not be presented as the Legal Copilot |

## 8. Domain modules LIRA is required to reuse

| Module | State relevant to LIRA | Label |
|---|---|---|
| DPDP | 20+ purpose-built components (consent, rights, children, breach playbook, DPIA, SDF, cross-border, retention/purge, processor DPA, privacy notice, grievance SLA, auditor workbench, reports studio); no DPDP server router found; data lives in client data modules and `GRCContext` | Partially implemented |
| ERM | `EnterpriseRiskIntelligenceEngine` with configurable matrix, appetite thresholds, CAPA-style retest; **in-memory**, appetite under key `GLOBAL`, no legal attributes | Partially implemented |
| Evidence vault / Smart Evidence Hub | Vault + hashing + signed URLs + 8-dimension qualification engine (in-memory) | Partially implemented |
| Workflow / approvals | Stage-gated implementation journey (in-memory); policy dual sign-off; SoA dual custody; **no generic approvals table**; some actor identity read from headers | Partially implemented |
| Notifications | No server-side notification service, template, preference or delivery provider; `OutboxBrokerService` + in-memory outbox only; delivery provider unchosen (platform O-6) | Not implemented |
| Onboarding / questionnaire | 31 onboarding routes, questionnaire engine with PostgreSQL or durable-JSON repository, org profile fields (industry, country, employee count, customer types) | Implemented, not fully verified |
| Document management | `DocumentExtractionService` (see finding LIRA-CS-07); evidence vault; no legal document entity | Partially implemented / unsafe |
| Entitlements / subscription | JSON + Map; `hasFeatureAccess` exists; **no caller enforces it**; Stripe webhook unsigned | Partially implemented |
| Reporting | PDF/PPTX/DOCX exporters; one dashboard service still returns a hardcoded `score: 96.4` / `Stage 1 & 2 Qualified` (`server/services/dashboard/ComplianceHealthService.ts:52-55`) | Partially implemented — must not be reused for LIRA dashboards |

## 9. Findings register (LIRA-specific, severity-rated)

| ID | Sev | Finding | Evidence | Disposition for LIRA |
|---|---|---|---|---|
| LIRA-CS-01 | **Critical** | No database-enforced tenant isolation in any running environment; runtime role owns all tables and can disable RLS/triggers | A-6 §2.2 (B1–B10); `server/lib/tenantGuard.ts:182`; migrations 002/009/013 | Do not hold real legal data; PG-1 prerequisite |
| LIRA-CS-02 | **Critical** | Global JSON persistence blob holds all tenants and is still an accepted write path for adjacent data | `server.ts` `/api/persistence/*`; `data/grc_database.json` 7.2 MB | LIRA must never write it; add a deny test |
| LIRA-CS-03 | **High** | No legal role, no matter model, no privilege classification, no break-glass; tenant admins have no separation from legal matters | grep across `server/`, `src/` — zero `matter`/`privilege` implementation | LIRA-1 security foundation |
| LIRA-CS-04 | **High** | No legal review/approval entity or workflow; approvals are per-module fields; no reviewer credentials; no author≠reviewer enforcement at platform level | `server/governanceFoundationRoutes.ts` SoA only; no `legal_reviews` | LIRA-1 review core |
| LIRA-CS-05 | **High** | Mapping write path is ungoverned: any authenticated caller can post `VERIFIED`; no effective-mapping view | A-6 W-01, CM-P0-03 | LIRA mapping writes read-only / flag-off until A-6 closes |
| LIRA-CS-06 | **High** | DPDP dataset asserts a single effective date and `IN_FORCE` for all nine dated provisions, with no notification identifiers or provision-level commencement | `src/data/dpdpCanonicalMasterData.ts` (9 × `effectiveDate: '2025-11-13'`; `commencementStatus: 'IN_FORCE'`) | Treat as `Needs verification`; do not display as commencement truth; LIRA-1 commencement model |
| LIRA-CS-07 | **High** | Document extraction returns **hardcoded** parsed values (organisation `CloudMetrics Global Analytics Inc`, certificate number `ISMS-2026-SG-9941`, confidence 90–96) from any file containing trigger words | `server/services/DocumentExtractionService.ts:260-300` | Quarantine; LIRA-4 must not reuse the extraction result path |
| LIRA-CS-08 | **High** | MAS regulatory change store is seeded with fabricated change events, fabricated SHA-256 digests and hardcoded future dates | `server/services/regulatory/RegulatoryChangeDetectionService.ts` (`seedDefaultChangeEvents`, e.g. `documentSha256: '6f8e7d6c…'`, published 2026-10-07) | Reuse the diff/traversal *algorithm*, never the data |
| LIRA-CS-09 | **High** | "AI Regulatory Copilot" is keyword matching with hardcoded legal answers, hardcoded hashes and hardcoded effective dates | `server/services/regulatory/AIRegulatoryCopilotService.ts` | Not the Legal Copilot; retire or gate behind demo flag before LIRA-3 |
| LIRA-CS-10 | **High** | No source registry, source-terms register, verification layer or content fingerprint model for legal text | No such entity in `server/db`, `src/data` | LIRA-1 |
| LIRA-CS-11 | **High** | No KMS; literal-derived master key; per-document keys absent | `server/services/EnterpriseSecretsManager.ts:58,105,143,204`; D9 | PG-4; blocks privileged document custody |
| LIRA-CS-12 | **Medium** | MFA/SSO simulated client-side; no step-up authentication available for approvals | platform F-04; `AuthSessionService.ts` | Approval records cannot claim step-up yet |
| LIRA-CS-13 | **Medium** | No AI interaction record or prompt/model/source version store; no reconstruction path | no `ai_interactions` entity | LIRA-3 provenance |
| LIRA-CS-14 | **Medium** | No retrieval layer; answers cannot be grounded, so citation and quote validation cannot be built on today's AI path | no embeddings/vector store | LIRA-3 |
| LIRA-CS-15 | **Medium** | Notification infrastructure does not exist beyond client toasts and an in-memory outbox | grep; `OutboxBrokerService.ts` | LIRA-5 must build intent records; delivery provider blocked |
| LIRA-CS-16 | **Medium** | Entitlements are not enforced and the Stripe webhook is unsigned | `server/services/BillingEntitlementsService.ts`; `server/billingRoutes.ts` | LIRA quota enforcement is new work, not reuse |
| LIRA-CS-17 | **Medium** | A dashboard service still returns a hardcoded 96.4 % posture for any tenant | `server/services/dashboard/ComplianceHealthService.ts:52-55` | LIRA dashboards must compute from records only |
| LIRA-CS-18 | **Medium** | `cm_applicability_decisions` is 3-state; LIRA needs `CONDITIONALLY_APPLICABLE`, `REQUIRES_LEGAL_REVIEW`, unknown-input handling and versioned re-evaluation | `server/db/migrations/013_control_mapping_engine.sql:391-410`; `server/services/controlMapping/types.ts` | Additive extension in LIRA-2 |
| LIRA-CS-19 | **Low** | No migration runner for the full 001–014 chain; `setupStagingDb.ts` applies 001–005 only | `scripts/setupStagingDb.ts:57-90` | Platform prerequisite for LIRA schema rollout |
| LIRA-CS-20 | **Low** | 146 pre-existing TypeScript errors; no CI to prevent growth | `tsc --noEmit`, this session | Per-file snapshot in `LIRA_0_PHASE_REPORT.md` §5; LIRA must not add to any touched file |

## 10. What LIRA can reuse now, and what it cannot

**Reusable now (with the stated conditions):**

1. `cm_*` schema and `controlMapping` types/readiness engine — **schema only**, not applied; extend additively.
2. `tenantGuard` / `authenticateTenant` identity and mismatch guards — reuse as the only tenant source.
3. Durable audit ledger + audit service — reuse for LIRA audit events; do not claim more than append-only-by-design.
4. Evidence hashing, vault directory pattern and signed-URL mechanism — reuse **after** removing literal fallback secrets and adding real malware scanning.
5. Questionnaire engine and onboarding profile fields — reuse as applicability inputs; extend the question set, do not add a second form system.
6. ERM matrix configuration and appetite concept — reuse configuration; legal attributes become an extension, and the persistence gap must be closed first.
7. DPDP component set — reuse as the Wave-1 tenant experience; replace its data source with the LIRA library.
8. `ReadinessEngine`'s formula/deduction output — reuse for coverage disclosure and dashboards.
9. AI route authentication, tenant-scoped cache and AI access middleware — reuse; add the missing gateway PEM/classification work.

**Not reusable as authoritative:**

1. Legacy `CrossFrameworkComplianceEngine` seed and its `tenant-acme-corp` defaults.
2. `RegulatoryChangeDetectionService` seeded change log and hashes.
3. `AIRegulatoryCopilotService` answers.
4. `DocumentExtractionService` extraction payloads.
5. `MASTRMStructuredEngine` seeded mappings carrying role-titled `verifiedBy` values.
6. `ComplianceHealthService` hardcoded posture.
7. Any DPDP date/status presented as verified commencement.

## 11. Limitations of this assessment

- The full `npm test` chain was **not** re-run in LIRA-0: it writes per-module data stores on this shared machine, and the phase is read-only. The recorded 26-suite/648-check baseline is quoted with its host and date. Two read-only suites were re-run and passed.
- No live PostgreSQL instance was available, so RLS and migration behaviour are reported from the A-6 database evidence and the migration source, not re-executed.
- No UI click-through, accessibility audit or performance test was performed in this phase.
- Model availability and provider data-processing terms are unverified and treated as external dependencies.
- No official legal source was contacted; no legal text or status is asserted anywhere in this deliverable set.
