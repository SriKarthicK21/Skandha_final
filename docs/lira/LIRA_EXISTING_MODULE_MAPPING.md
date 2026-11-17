# LIRA — Existing Module Mapping

| Field | Value |
|---|---|
| Purpose | For every SKANDA module LIRA touches: what exists, what LIRA reuses, what it extends or creates, and what must not be inherited |
| Version / date | 1.0 · 2026-11-17 |
| Evidence rule | Every row cites a file, a migration or a command result. Where the evidence is a prior programme document, that document is named. |

## 1. At a glance

| Module | Relationship | LIRA phase | Blocking prerequisite |
|---|---|---|---|
| Framework Requirement Library (`frameworkRequirementsMasterData.ts`, `cm_requirements`) | **Reuse + extend** | LIRA-1 | Migration 013 applied |
| Unified Control Mapping Engine (`013`, `controlMapping/*`, A-6) | **Reuse read-only** | LIRA-1 (read) / LIRA-6 (write) | **PG-6** |
| Regulatory intelligence (MAS services) | **Reuse algorithms, quarantine data** | LIRA-1 / LIRA-5 | — |
| DPDP module | **Reuse UI, replace data source** | LIRA-1 / LIRA-6 | — |
| ISO 27001 / 27701 / 42001 catalogues | **Reuse as frameworks** | LIRA-6 | Migration 013 |
| Enterprise Risk Management | **Extend** | LIRA-2 | `risks` persistence; PG-1 |
| Evidence vault / Smart Evidence Hub | **Reuse custody + extend links** | LIRA-4 / LIRA-6 | PG-4 |
| Workflow and approval engine | **Extend for legal reviews; no second workflow** | LIRA-1 | PG-2 |
| Notification infrastructure | **Create intents; delivery blocked** | LIRA-5 | Platform O-6 |
| Audit service + durable ledger | **Reuse** | LIRA-1 | PG-5 for stronger claims |
| AI / Gemini infrastructure | **Reuse runtime, add gateway + retrieval** | LIRA-3 | PG-4 for confidential content |
| Onboarding wizard / questionnaire engine | **Reuse, extend question set** | LIRA-2 | — |
| Document management / extraction | **Reuse storage primitives; replace extraction** | LIRA-4 | PG-4 |
| Entitlement and subscription engine | **Extend, enforce server-side** | LIRA-1 quotas / LIRA-7 | Platform decision |
| Navigation and design system | **Reuse** | LIRA-1 (shell) | — |

## 2. Module detail

### 2.1 Framework Requirement Library

| Aspect | Finding |
|---|---|
| What exists | `src/data/frameworkRequirementsMasterData.ts` — section and requirement records for ISO 27001:2022, ISO 42001:2023, ISO 27701, SOC 2, DPDP and others; `cm_requirements` / `cm_framework_versions` in migration 013 with freeze-on-ACTIVE and lineage |
| Reuse | Requirement identity, hierarchy, versions, lineage, provenance record (`cm_content_provenance`) |
| Extend | `lira_regulation_profile` (authority, binding-effect class, publication/notification dates, language, authoritative flag, verification layer); `lira_obligation_profile` (citation, structured applicability conditions, evidence requirements, obligation origin, legal review state) |
| Do not inherit | Requirement **content** asserted as authoritative from static TS; DPDP has only **2** requirement records in this file while 11 obligation records live elsewhere → the library is not yet the single source |
| Phase | LIRA-1 |

### 2.2 Unified Control Mapping Engine and A-6

| Aspect | Finding |
|---|---|
| What exists | Migration 013: 17 `cm_*` tables with relationship vocabulary, review records, hash-chained audit, freeze triggers, applicability decisions; `readinessEngine.ts` (32/32 tests); `types.ts` orthogonal status model and `LEGAL_OBLIGATION` kind |
| Reuse | Entity model, relationship vocabulary, readiness formula/deductions, review record shape |
| Extend | Applicability status vocabulary (tri-state, conditional, requires-review), versioned re-evaluation |
| Do not inherit | The legacy write path (`POST /api/v1/cross-framework/mappings`), the seeded engine, the browser-side readiness computation |
| Blocking | A-6 not complete: no effective-mapping view, no governed gateway, 10 DB bypasses proven. **LIRA mapping writes are read-only/flag-off until PG-6 clears** (`docs/control-mapping/a6/00-preflight-and-write-path-register.md` §2–§3) |
| Phase | Read in LIRA-1; governed write in LIRA-6 |

### 2.3 Regulatory intelligence (MAS)

| Aspect | Finding |
|---|---|
| What exists | `server/services/regulatory/`: `MASRegulatoryIngestionService`, `MASRegulatorySourceAdapter` (2,061 lines), `MASApplicabilityEngine`, `MASRegulatoryIntelligenceService`, `RegulatoryChangeDetectionService`, `RegulatoryImpactAssessmentService`, `AIRegulatoryCopilotService`, `MASTRMStructuredEngine`, drill harness — all in memory, MAS-only |
| Reuse | `RegulatorySourceAdapter` **interface shape**; `compareVersions` diff semantics; effective-date-before-active rule; 9-stage blast-radius traversal concept; applicability rationale text pattern |
| Quarantine | Seeded change events + fabricated digests (`RegulatoryChangeDetectionService.seedDefaultChangeEvents`); keyword-matched copilot with hardcoded answers (`AIRegulatoryCopilotService`); seeded `verifiedBy` role titles (A-6 A6-P1-06) |
| Extend | Generalise authority/notice/version model from MAS to all jurisdictions |
| Do not inherit | In-memory storage, hardcoded reference date `2026-10-08`, `NOT_APPLICABLE` on boolean-false inputs, fixed 30-day remediation SLA |
| Phase | LIRA-1 (library/change model), LIRA-5 (monitoring) |

### 2.4 DPDP module

| Aspect | Finding |
|---|---|
| What exists | 20+ components in `src/components/dpdp/` (consent lifecycle, data-principal rights, children's data, breach playbook, DPIA, SDF, cross-border, retention/purge, processor DPA, privacy notice, grievance SLA, auditor workbench, reports studio); `src/data/dpdpCanonicalMasterData.ts` (11 `DPDP-REQ-*`); validation scripts `scripts/validateDpdpCanonicalGraph.ts`, `validateDpdpRegulatoryAccuracy.ts`; no DPDP server router |
| Reuse | Screen inventory and workflows as the Wave-1 tenant experience; requirement titles/objectives as **unverified draft content** to be re-imported |
| Replace | Data source: all DPDP records must come from the LIRA library with provenance and verification layer; the static module becomes a read model |
| Fix first | Single `effectiveDate: '2025-11-13'` and `IN_FORCE` for all nine dated provisions; no notification identifiers; no provision-level commencement (LIRA-CS-06) |
| Do not claim | Any DPDP commencement, penalty or deadline as verified until human-verified against the official notification |
| Phase | LIRA-1 (library), LIRA-6 (full DPDP enhancement set) |

### 2.5 Risk management (ERM)

| Aspect | Finding |
|---|---|
| What exists | `server/services/regulatory/EnterpriseRiskIntelligenceEngine.ts`: configurable matrix dimension, appetite thresholds, residual vs inherent, retest/waiver logic; `risks` table in canonical schema with 0 rows locally; browser risk register |
| Reuse | Matrix configuration, appetite concept, treatment/retest lifecycle |
| Extend | `risks` with `department_id`, legal category, regulation/obligation reference, legal review status via `lira_legal_risk_profile` |
| Fix first | Engine is in memory; appetite stored under `GLOBAL`; no legal attributes; three risk stores today |
| Do not inherit | Silent risk creation; automatic merge of proposed risks; model-generated penalty figures |
| Phase | LIRA-2 |

### 2.6 Evidence vault and Smart Evidence Hub

| Aspect | Finding |
|---|---|
| What exists | `SecureEvidenceService` (SHA-256, tenant-dir validation, signed URL), evidence vault directory, `evidence_assertions` canonical table, 8-dimension qualification engine (in memory), Smart Evidence Hub client |
| Reuse | Hashing, vault path convention, signed-URL mechanism, evidence qualification dimensions, `evidence_links` |
| Extend | Link type for obligations; sufficiency assessed per obligation; classification metadata |
| Fix first | Literal fallback signing secret (`SecureEvidenceService.ts:44`); EICAR-only malware check (`:155-163`); no per-document keys; no legal hold |
| Phase | LIRA-4 (documents), LIRA-6 (evidence register) |

### 2.7 Workflow and approvals

| Aspect | Finding |
|---|---|
| What exists | Stage-gated implementation journey (in memory), policy dual sign-off, SoA freeze/diff/dual custody, CAPA lifecycle |
| Reuse | State-machine and SoD *patterns*; SoA governance as the precedent for four-eyes |
| Create | `lira_legal_reviews` with an explicit transition table (AI Analysis Completed → Awaiting Legal Review → … → Published → Superseded), author≠reviewer, reviewer≠approver, AI actor never approves, idempotent concurrency-safe transitions |
| Do not inherit | Approver identity from `x-user-name`; per-module approval fields as the legal record |
| Phase | LIRA-1 |

### 2.8 Notifications

| Aspect | Finding |
|---|---|
| What exists | Client toasts (`ToastContainer`), BrandGuard notification service (browser), `OutboxBrokerService` + in-memory outbox events; no template, preference, escalation chain or delivery provider |
| Reuse | Outbox concept; platform audit for notification intent |
| Create | `lira_notification_intents` with tenant-scoped escalation chain and minimal, non-privileged content (labels and links only) |
| Blocking | Provider selection is platform open item O-6; no delivery claim until a provider exists |
| Phase | LIRA-5 |

### 2.9 Audit

| Aspect | Finding |
|---|---|
| What exists | `EnterpriseAuditService` (canonical hash chain, `persisted` flag, process-memory fallback) + `DurableAuditLedger` (SQLite, append-only triggers) |
| Reuse | Every LIRA state change emits an audit event with references and hashes |
| Limit | No TRUNCATE trigger, no external anchoring, SQLite-only durability today; LIRA may claim "append-only by application design" only |
| Phase | LIRA-1 onward |

### 2.10 AI infrastructure

| Aspect | Finding |
|---|---|
| What exists | Gemini client with fallback, tenant-scoped cache, `authenticateAiTenant`, ~20 call sites, no retrieval, no AI interaction record |
| Reuse | Provider adapter, route authentication, cache tenancy, refusal-on-no-key behaviour |
| Create | Retrieval service over a verified knowledge base, citation/quote validators, guardrail pipeline, confidence band computation, golden evaluation harness, conversation store |
| Must not reuse | `AIRegulatoryCopilotService` answers; model self-rated confidence; the hardcoded `readinessScore` context injection |
| Phase | LIRA-3 |

### 2.11 Onboarding and questionnaire

| Aspect | Finding |
|---|---|
| What exists | 31 onboarding routes; `QuestionnaireEngine` + repository with PostgreSQL/durable-JSON storage; org profile fields (industry, country, employee count, customer types) in `src/types/onboardingTypes.ts` |
| Reuse | Collection mechanism for applicability inputs — **no new forms** |
| Extend | Question set for LIRA inputs: incorporation/operation countries, activities, data subjects and geographies, sensitive/children's data, volume, sharing, transfers, cloud, AI systems, sector, registrations, designations |
| Phase | LIRA-2 |

### 2.12 Documents

| Aspect | Finding |
|---|---|
| What exists | `DocumentExtractionService` (MIME/magic checks, size cap, EICAR check, regex injection sanitisation) but **hardcoded extraction results**; no legal document entity; evidence vault for custody |
| Reuse | Upload validation pattern, size limits, sanitisation idea, custody primitives |
| Replace | Extraction/OCR layer: real parser with OCR confidence, page/offset provenance and human review |
| Do not reuse | Any extracted value produced by the current service |
| Phase | LIRA-4 |

### 2.13 Entitlements and subscription

| Aspect | Finding |
|---|---|
| What exists | `BillingEntitlementsService` (JSON + Map), feature list, tier logic, unsigned Stripe webhook handler |
| Reuse | Tier/feature concept |
| Extend | Server-enforced quota checks with atomic counters (`usage_events`), graceful degradation, read-only on downgrade |
| Do not inherit | Unenforced `hasFeatureAccess`, unsigned webhook |
| Phase | LIRA-1 (gates on library/AI/doc features) / LIRA-7 (verification) |

### 2.14 Navigation and design system

| Aspect | Finding |
|---|---|
| What exists | Single `NAV_DESTINATIONS` config (10 destinations) feeding sidebar, breadcrumbs, tour and URL redirects; Premium components; tokenised styles; light/dark |
| Reuse | The config and design system — **no second design system** |
| Extend | A `legal` destination (or a grouped "Legal & Regulatory Governance" section) with 12 links; role/entitlement-aware visibility; collapse for new tenants |
| Constraint | Every visible control must work end to end; a UI Verification Matrix is a LIRA-1 deliverable |
| Phase | LIRA-1 (shell), then per phase |

## 3. Integration risks carried forward

| Risk | Module | Mitigation |
|---|---|---|
| Two sources of legal content (static TS vs library) | Framework library, DPDP | Library is authoritative; static modules become read models behind a flag until parity |
| Mapping writes bypass governance | Mapping engine | Read-only/flag-off until PG-6 |
| Legal doc text leaking into evidence semantics | Evidence | Separate document entity; shared custody primitives only |
| AI answering over unverified content | AI | LIRA-3 starts only after LIRA-1 library + verification labels exist |
| Legal risk duplicating ERM | Risk | Extension table only, deterministic matching, human acceptance |
| Notification content leaking privilege | Notifications | Labels and links only; body never included |
| Dashboard reusing hardcoded posture | Reporting | LIRA dashboards compute from records with formula/denominator/as-of |
