# LIRA — Implementation Roadmap

| Field | Value |
|---|---|
| Document | LIRA-0 deliverable |
| Version / date | 1.0 · 2026-11-17 |
| Structure | One phase per invocation, each ending at a gate. No phase starts automatically. |
| Sizing | Relative only (`S` ≤ ~1 session, `M` ~2–4 sessions, `L` ~5+ sessions). No calendar or cost estimate is asserted before the decisions in `DECISION_REQUEST_PACK.md` are made. |

## 1. Sequencing logic

1. **Content cannot be trusted until sources, versions, commencement and review exist.** Therefore library + source registry + review workflow come first (LIRA-1), not the Copilot.
2. **Applicability produces tenant legal determinations**, so it waits for database-level isolation of tenant legal data (LIRA-2 after PG-1/PG-3).
3. **The Copilot must never answer over unverified content silently**, so it follows the library and its labels (LIRA-3).
4. **Documents carry the highest confidentiality**, so they follow key management (LIRA-4 after PG-4).
5. **Change management depends on the library, quarantine and impact traversal** (LIRA-5).
6. **Cross-framework mapping writes depend on A-6** (LIRA-6 after PG-6); read-only mapping views may appear earlier.
7. **Hardening verifies everything** (LIRA-7).

## 2. Cross-phase definition of done

Every phase: baseline snapshot (tsc per-file counts, test counts, build), scope statement, architecture review against this design, implementation, automated tests (unit/integration/security as applicable), evidence-backed report, tagged commit, updated state files, explicit "not done" list.

No feature is "complete" without executed tests. No legal content is added without provenance and a verification layer.

## 3. LIRA-1 — Foundational governance

| Field | Value |
|---|---|
| Objective | A trustworthy shared library with sources, versions, commencement and a legally accountable review workflow |
| Entry conditions | LIRA-0 reviewed; D-1 (reviewers), D-3 (unified library), D-8 (sources) answered; migration 013 rollout path agreed; environment `SYNTHETIC_ONLY` |
| Size | **L** |

**Scope**

1. Migration `015_lira_foundations.sql` (+ rollback): `lira_regulatory_authorities`, `lira_regulatory_sources`, `lira_source_terms`, `lira_regulation_profile`, `lira_obligation_profile`, `lira_provision_commencement`, `lira_legal_reviews`, `lira_reviewer_credentials`, `lira_legal_matters`, `lira_matter_members`, `lira_notification_intents` (schema only), plus additive columns on `cm_applicability_decisions` for tri-state/versioning.
2. Source registry service + official-domain allowlist + terms gate; import pipeline that refuses an unregistered source.
3. Library service: create/import instrument → version → provisions/obligations; fingerprint; verification layers; freeze on publish; as-of reads.
4. Commencement model + UI showing `Needs verification` until human-verified; unit tests against **human-verified fixtures** (fixtures supplied by reviewers, not authored by the agent).
5. Legal review & approval core: transitions, SoD, credential model, attributable approval record, idempotency, concurrency, audit.
6. Permissions: `legal.library.read/manage`, `legal.obligation.read/validate`, `legal.review.read/decide`, `legal.matter.*`, `legal.credential.verify`; role mapping for a new `LEGAL_ADVISOR` role and for tenant reviewers.
7. Navigation shell for the Legal & Regulatory Governance section (Overview, Regulatory Intelligence, Legal Obligations, Legal Reviews, Settings), role/entitlement-aware.
8. Read-only control-mapping display using `v_effective_mappings` when it exists, else an explicit "governed mapping not available" state.

**Explicit non-scope:** Copilot, documents, monitoring, risk proposals, mapping writes.

**Tests (minimum):** source-registry refusal; allowlist rejection; terms gate; version immutability; as-of retrieval; commencement with unverified/verified/phased fixtures; transition table exhaustive (allowed/forbidden actor pairs); author≠reviewer; unqualified reviewer blocked where configured; idempotent approve; stale row version; permission matrix; cross-tenant matter access denied; audit event per transition.

**Gate:** demonstrated library import of a public instrument with source, terms, fingerprint and Layer-2 verification; a review completed by a synthetic qualified reviewer; all tests green; report.

## 4. LIRA-2 — Applicability and legal risk

| Field | Value |
|---|---|
| Objective | Tenant-specific, tri-state applicability determinations with review, and legal risks proposed (not created) into ERM |
| Entry conditions | LIRA-1 gate; **PG-3 and PG-1 cleared**; high-impact definition approved (D-…/ADR-L05) |
| Size | **M–L** |

**Scope**

1. Declarative rule-set model + evaluator (yes/no/unknown) + rule-set review state.
2. Applicability service: facts snapshot from the questionnaire engine, determination versioning, missing-input list, conditional/unmet conditions, high-impact escalation.
3. Assessment workflow and screens (Business view / Legal view) with `preliminary` labelling.
4. ERM integration: `lira_legal_risk_profile`, deterministic matching, proposal → human accept/decline, no auto-merge, no fabricated penalty figures.
5. Re-evaluation triggers on profile change and on library version change.

**Tests:** property tests that no fact subset yields `NOT_APPLICABLE` while any required fact is unknown; conditional determinations; re-evaluation creates a new version and preserves the old; duplicate-suppression; risk proposal cannot auto-create; permission and matter tests; audit.

**Gate:** a synthetic tenant completes an assessment, a reviewer approves it, and an unimplemented obligation produces exactly one proposed risk that a human accepts.

## 5. LIRA-3 — Legal Copilot

| Field | Value |
|---|---|
| Objective | Grounded regulatory Q&A with code-enforced citations, quotes, flags, refusals and provenance |
| Entry conditions | LIRA-1 gate; retrieval store decided (D-10); AI provider data terms recorded (D-5); conversation encryption available (PG-4) for confidential content |
| Size | **L** |

**Scope**

1. Verified knowledge base index (global namespace) + tenant document namespace (documents arrive in LIRA-4; index scaffolding now).
2. Retrieval service with tenant/permission predicate inside the query; as-of-aware.
3. Pipeline: classification → jurisdiction resolution → retrieval → authority check → context assembly → model → citation resolver → quote matcher → claim validator → confidence band → disclaimer → persistence.
4. `lira_copilot_conversations/messages/retrieval_logs` + platform `ai_interactions`.
5. Golden Q&A harness with reviewer-validated cases; regression gate on model/prompt/retrieval/knowledge change.
6. UI: business-friendly answer layout, full detail behind one click, citation drawer, flags, disclaimer footer.

**Tests:** unresolved citation rejected; model URL rejected; exact-quote mismatch rejected; refusal string exact; jurisdiction clarification; unreviewed/outdated flags; canary cross-tenant retrieval; prompt injection corpus; no state change from model output; confidence band derivation; regression equality for approved records.

**Gate:** golden set thresholds met (thresholds approved by you), refusal and citation tests green, isolation canaries green, provenance reconstructable from stored records.

## 6. LIRA-4 — Document intelligence

| Field | Value |
|---|---|
| Objective | Secure intake and review of tenant legal documents with clause-level findings and human review |
| Entry conditions | PG-4 cleared; D-4 (residency) and D-5 (privileged processing) answered; document storage design approved (ADR-L08) |
| Size | **L** |

**Scope**

1. Document + version + finding entities; matter-scoped access; classification; per-document keys; legal hold; crypto-erase.
2. Upload pipeline with real scanning and sandboxed parsing/OCR (replace `DocumentExtractionService` result path).
3. Clause extraction and gap analysis as **observations**, with page/clause/offset provenance and OCR confidence.
4. Template comparison against tenant-governed approved templates.
5. Review workflow, final review report, retention reconciliation.
6. Async job runner; quotas.

**Tests:** malicious file corpus; bomb/oversize; type mismatch; OCR low-confidence flagging; offset accuracy; cross-matter denial; privileged-to-external-model block; crypto-erase with hold; original immutability; export restrictions.

**Gate:** end-to-end review of a fabricated document with findings traceable to page/clause, originals preserved, all security tests green.

## 7. LIRA-5 — Continuous regulatory intelligence

| Field | Value |
|---|---|
| Objective | Detect, quarantine, validate and operationalise regulatory change without mutating approved records |
| Entry conditions | LIRA-1 gate; source terms permit retrieval for at least one Wave-1 source; notification channel decision (D-…/platform O-6) |
| Size | **M–L** |

**Scope**

1. Scheduler + source adapters + conditional requests + source health.
2. Fingerprint/version comparison + classification proposal.
3. Quarantine store + promotion workflow.
4. Impact traversal producing proposals across mappings, controls, policies, risks, evidence requirements, deadlines.
5. Notification intents with escalation chain, digesting and minimal content.
6. Coverage and source-health disclosure views.

**Tests:** quarantine isolation (unreviewed never in answers); no approved record mutated; source failure handling; terms-violation guard; idempotent monitoring runs; impact proposal completeness; notification contains no privileged text.

**Gate:** a synthetic change flows source → quarantine → human validation → impact proposal → notification with zero mutation of approved records.

## 8. LIRA-6 — Cross-framework and DPDP integration

| Field | Value |
|---|---|
| Objective | Governed obligation↔control mappings, the DPDP enhancement set, dashboards and management reporting |
| Entry conditions | **PG-6 (A-6) cleared**; LIRA-1/2 gates; DPDP content re-imported with verification layers |
| Size | **L** |

**Scope**

1. Governed mapping endpoints routed through the mapping engine; effective-mapping view consumers; stale flagging on change.
2. Cross-framework mappings to ISO 27001/27701/42001, SOC 2, NIST, CIS and other regulations with rationale and review.
3. DPDP enhancement set: obligation registry, section→control mapping, applicability, change monitoring, legal review, advisory, risk integration, notice review, DPA review, breach legal assessment with clocks from validated obligations, deadline management, legal evidence register, management reporting.
4. Dashboards per the metric contract (formula, as-of, denominator, drill-through); coverage disclosure.
5. Business and Legal projections completed; UI Verification Matrix.

**Tests:** mapping write requires governance; AI-suggested mapping cannot be approved by AI; sufficiency per obligation; DPDP commencement-driven deadlines; breach clock from validated obligation only; dashboard arithmetic against fixtures; duplicate-risk suppression.

**Gate:** mapping through the governed engine with SoD, dashboards reproducible from records, DPDP Wave-1 slice complete with honest coverage.

## 9. LIRA-7 — Enterprise hardening

| Field | Value |
|---|---|
| Objective | Independent verification that LIRA meets its security, isolation, performance, accessibility and audit claims |
| Entry conditions | LIRA-1…6 gates (or an explicit scope reduction approved by you) |
| Size | **M–L** |

**Scope**

1. Full security test pass (IDOR on every endpoint, search/export paths, RAG leakage, injection, privilege escalation, matter access, counsel scoping, upload attacks, entitlement races, crypto-erase, credential gating, SoD, DB bypass as runtime role).
2. Performance and load on target volumes; query plans for every hot path.
3. Accessibility audit (WCAG 2.2 AA) and light/dark parity.
4. Resilience: backup/restore test with stated RPO/RTO results; migration forward/backward test.
5. Audit and provenance verification; honest-wording review of every customer-facing claim.
6. Production readiness assessment with an explicit list of what is not ready.

**Gate:** all critical tests pass; report states remaining failures plainly; production requirements documented.

## 10. Dependency map

| Dependency | Needed by | Owner |
|---|---|---|
| Migration 013 applied + migration runner | LIRA-1 | Platform |
| PG-3 canonical tenant id | LIRA-2 | Platform |
| PG-1 RLS + runtime role | LIRA-2, LIRA-7 | Platform |
| PG-4 KMS + per-document keys | LIRA-3 (confidential), LIRA-4 | Platform + D-… |
| PG-6 A-6 governed mapping | LIRA-6 | Platform / mapping workstream |
| Real MFA/step-up (PG-2) | LIRA-2 approvals shown as step-up; LIRA-7 | Platform |
| Notification provider (O-6) | LIRA-5 | Platform decision |
| Retrieval store decision (D-10) | LIRA-3 | Your decision |
| Qualified library reviewers (D-1) | LIRA-1 Layer 3 | Your decision |
| Source terms review (D-8) | LIRA-1 import, LIRA-5 monitoring | Your decision |

## 11. Risk-adjusted view of the plan

| Risk | Effect | Mitigation |
|---|---|---|
| Platform prerequisites slip | LIRA-2/4/6 block | Build LIRA-1 fully on synthetic + public text; keep phase boundaries honest |
| Reviewer availability | Layer 3 never achieved | Start with Layer 2 + visible "not legally reviewed"; platform-level labelling |
| Source terms restrict storage | Library limited to citations/summaries | Design already supports `LINK_ONLY`; do not promise full text |
| AI provider terms unresolved | Copilot limited to internal/synthetic content | Gate LIRA-3 tenant use on D-5 |
| Scope inflation | Nothing finishes | Phase gates with explicit non-scope; no parallel systems |
