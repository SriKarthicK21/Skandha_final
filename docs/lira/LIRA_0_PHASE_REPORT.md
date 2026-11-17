# LIRA-0 — Phase Report: Discovery and Architecture

| Field | Value |
|---|---|
| Programme | SKANDA Legal & Regulatory Governance Intelligence (LIRA) |
| Phase | **LIRA-0** (read-only; documentation only) |
| Date | 2026-11-17 |
| Base | `ai-guardian/gate-3b` @ `0c54634` + pre-existing working tree |
| Gate tag | `lira-0` |
| Authority | KarthicK |
| Outcome | **Phase deliverables complete. Gate held pending your review of the Decision Request Pack. LIRA-1 not started.** |

---

## 1. Executive summary

LIRA is architecturally viable inside the existing platform, but it cannot be built on the current data and security foundations without first fixing them. The assessment found genuine, reusable assets — a versioned requirement library with a governed-mapping schema, an orthogonal status model, a hash-chained audit ledger, a substantial DPDP experience and a working tri-state-free readiness engine — and six material gaps that make a legal capability unsafe today: no database-enforced tenant isolation in any running environment, no separate runtime database role, no canonical tenant key, no managed encryption keys, no governed mapping write path, and no legal review/matter/privilege model at all.

It also found a specific and serious pattern that LIRA must not inherit: **several existing "regulatory" and "document intelligence" services return fabricated legal or extraction data** — a seeded change log with invented digests, a keyword-matched "AI regulatory copilot" with hardcoded legal answers, hardcoded document-extraction payloads, and a DPDP dataset that asserts one commencement date for every provision. These are catalogued with dispositions, because a legal capability that reuses them would manufacture exactly the false assurance the programme forbids.

The recommended path is: build the library, source registry, commencement model and review workflow first (LIRA-1) on synthetic tenants and public texts; clear tenant identity and RLS before any tenant determination (LIRA-2); clear key management before any confidential document (LIRA-4); clear the governed mapping engine before any obligation→control write (LIRA-6). Ten decisions are requested; none is assumed.

## 2. Scope delivered

| Deliverable | File | Status |
|---|---|---|
| Current-state assessment | `LIRA_CURRENT_STATE_ASSESSMENT.md` | Complete |
| Architecture design | `LIRA_ARCHITECTURE_DESIGN.md` | Complete (proposed) |
| Implementation roadmap | `LIRA_IMPLEMENTATION_ROADMAP.md` | Complete |
| Existing module mapping | `LIRA_EXISTING_MODULE_MAPPING.md` | Complete |
| Entity Reuse Matrix | `ENTITY_REUSE_MATRIX.md` (+ CSV) | Complete |
| Terminology Glossary | `TERMINOLOGY_GLOSSARY.md` | Complete |
| Prerequisite Gate status | `PREREQUISITE_GATE_STATUS.md` (+ CSV) | Complete |
| Source Terms Register plan | `SOURCE_TERMS_REGISTER_PLAN.md` (+ CSV candidate list) | Complete |
| Threat model | `THREAT_MODEL.md` | Complete (48 STRIDE rows + 9 integrity threats) |
| Decision Request Pack | `DECISION_REQUEST_PACK.md` (+ CSV) | Complete — 10 decisions, 5 confirmations |
| Program state | `PHASE_STATUS.md`, `IMPLEMENTATION_LOG.md`, `DECISIONS.md` | Complete |
| Findings register | `LIRA_CURRENT_STATE_ASSESSMENT.md` §9 (+ CSV) | Complete — 20 findings |

**Explicitly not delivered in LIRA-0 (by design):** database migration scripts, API implementation, frontend components, backend services, RAG integration, applicability engine code, document intelligence code, regulatory monitoring code, DPDP enhancement code, cross-framework mapping implementation, security test execution, production readiness. These belong to LIRA-1…7.

## 3. What was implemented

**Nothing executable.** LIRA-0 created documentation and registers only. No product code, schema, migration, route, component, dependency, configuration, feature flag or data file was added or changed.

The substantive analytical output is: a verified inventory of what exists (with file-level evidence), a reuse decision for 32 entities, an architecture that keeps obligations in the existing requirement library and mapping in the governed engine, a five-dimension status model that replaces the single status list in the brief's source material, a code-enforced Copilot guardrail design, a 48-threat STRIDE model, six prerequisite gates with clearance evidence defined, and a phase plan whose entry conditions are tied to those gates.

## 4. Files created, modified, removed

| Action | Path |
|---|---|
| Created | `docs/lira/README.md` |
| Created | `docs/lira/PHASE_STATUS.md` |
| Created | `docs/lira/IMPLEMENTATION_LOG.md` |
| Created | `docs/lira/DECISIONS.md` |
| Created | `docs/lira/LIRA_CURRENT_STATE_ASSESSMENT.md` |
| Created | `docs/lira/LIRA_ARCHITECTURE_DESIGN.md` |
| Created | `docs/lira/LIRA_EXISTING_MODULE_MAPPING.md` |
| Created | `docs/lira/ENTITY_REUSE_MATRIX.md` |
| Created | `docs/lira/TERMINOLOGY_GLOSSARY.md` |
| Created | `docs/lira/PREREQUISITE_GATE_STATUS.md` |
| Created | `docs/lira/SOURCE_TERMS_REGISTER_PLAN.md` |
| Created | `docs/lira/THREAT_MODEL.md` |
| Created | `docs/lira/LIRA_IMPLEMENTATION_ROADMAP.md` |
| Created | `docs/lira/DECISION_REQUEST_PACK.md` |
| Created | `docs/lira/LIRA_0_PHASE_REPORT.md` |
| Created | `docs/lira/registers/LIRA-0_Entity_Reuse_Matrix.csv` |
| Created | `docs/lira/registers/LIRA-0_Findings_Register.csv` |
| Created | `docs/lira/registers/LIRA-0_Decision_Register.csv` |
| Created | `docs/lira/registers/LIRA-0_Prerequisite_Gate.csv` |
| Created | `docs/lira/registers/LIRA-0_Source_Candidates.csv` |
| Modified | **None** |
| Removed | **None** |

The gate commit was made with an explicit `docs/lira` pathspec so the pre-existing staged WS-2 changes and the 33 modified/11 deleted/9 untracked paths were **not** included.

## 5. Verification executed (real output)

| Check | Command | Result |
|---|---|---|
| Typecheck baseline | `node --max-old-space-size=4096 ./node_modules/typescript/bin/tsc --noEmit` | **exit 2, 146 errors** — identical count to the recorded baseline (A-6 §1.2: 146). Per-file: `PolicyDocxGenerator.ts` 64, `MySqlGrcRepository.ts` 43, `CountryFlag.tsx` 9, `map-visualization.test.ts` 6, remainder ≤3 each. **No file created or touched by LIRA-0 appears.** Delta: **0**. |
| Control-mapping engine | `npx --no-install tsx tests/control-mapping/readiness-engine.test.ts` | **32/32 pass, exit 0** (`TOTAL 32 / PASSED 32 / FAILED 0`) |
| RBAC authorisation | `npx --no-install tsx tests/rbac-authorization.test.ts` | **all pass, exit 0** |
| Working-tree isolation | `git status --short docs/lira` and pathspec commit | Only new `docs/lira` files staged/committed |
| Documentation integrity | manual read-back of each file's tables/links during authoring | Consistent cross-references; no broken relative path |

| Recorded baseline (not re-run) | Value | Source |
|---|---|---|
| Full suite | 26 suites, **648 checks**, 0 failures (incl. 49 PostgreSQL checks in `test:control-mapping`) | A-6 §1.2, Linux cloud workspace, Node 22.23.4, 2026-11-16 |
| Previous `tsc` count | 146 | same |

**Why the full suite was not re-run:** LIRA-0 is a read-only phase; the suite writes per-module JSON data stores on this shared host, the default runtime is Node 26 (above the repository's `<24` ceiling), and the native SQLite binding is a manually restored binary (platform O-13). Running it would have modified non-LIRA local data for no verification value in a documentation phase. This is a stated limitation, not a pass.

## 6. Database, API and security changes

| Area | Change |
|---|---|
| Database | **None.** No migration created, altered or applied; no data read or written. Proposed schema is design text only (`LIRA_ARCHITECTURE_DESIGN.md` §4, `ENTITY_REUSE_MATRIX.md`). |
| API | **None.** Endpoint table is a proposed contract for LIRA-1+ and adapts to the existing `/api/v1` conventions. |
| Security posture | **Unchanged.** The phase instead records six prerequisite gates and 48 threats with the tests each requires. |
| Secrets / keys | **None created or changed.** Existing literal-derived key and fallback signing secret are recorded as blocking findings. |
| Dependencies | **None added.** |

## 7. Status table (five labels)

| Item | Status |
|---|---|
| LIRA-0 current-state assessment | **Implemented and verified** (source inspection + commands; limitations stated) |
| LIRA-0 architecture design | **Implemented, not fully verified** (design reviewed against code; no implementation to test) |
| Entity Reuse Matrix (32 entities) | **Implemented and verified** (each row grounded in an existing file/migration or marked Create) |
| Terminology glossary (42 terms) | **Implemented and verified** |
| Prerequisite gate definition | **Implemented and verified** (definition and evidence requirements); all six gates themselves are **Not implemented** except PG-2/PG-5 which are **Partially implemented** and PG-4 which is **Blocked by external dependency** |
| Source Terms Register plan | **Implemented, not fully verified** (no source contacted; terms deliberately unasserted) |
| Threat model | **Implemented, not fully verified** (design; threat-mitigation tests do not yet exist) |
| Roadmap | **Implemented, not fully verified** (sizing and entry conditions are proposals) |
| Decision Request Pack | **Implemented and verified** (10 decisions, options, recommendations, blockers) |
| Platform security prerequisites (PG-1…PG-6) | **Not implemented / Partially implemented / Blocked by external dependency** as tabulated in `PREREQUISITE_GATE_STATUS.md` §2 |
| Product code, schema, migrations, APIs, UI | **Not implemented** (correct for LIRA-0) |

## 8. Program acceptance criteria (§16) — honest position

No program acceptance criterion can be met at LIRA-0 because no capability exists yet. Stating them as met would itself violate the programme's truthfulness rule.

| # | Criterion | LIRA-0 status | Where the design addresses it |
|---|---|---|---|
| 1 | Existing modules keep working; LIRA integrated into navigation | **Not verified at LIRA-0** (baseline captured; no change made) | Design §13, module mapping §2.14 |
| 2 | Sources, binding class, versioning, as-of, source terms | **Not implemented** | Design §4.3–4.4 |
| 3 | Section-level traceability, verification layer, no skipped review | **Not implemented** | Design §4.2, §4.6 |
| 4 | Conditional/unknown inputs; never NA from missing info | **Not implemented** | Design §5.1 |
| 5 | Citation resolution, exact quotes, flags, refusal | **Not implemented** | Design §6.2 |
| 6 | Authorised human review, credentials, SoD | **Not implemented** | Design §4.6 |
| 7 | Legal risks integrate without duplicates | **Not implemented** | Design §9 |
| 8 | Secure documents, page/clause findings, originals preserved | **Not implemented** | Design §4.7, §7 |
| 9 | Quarantined changes, proposals, notifications, no mutation | **Not implemented** | Design §4.5, §8 |
| 10 | Governed mappings; independent sufficiency | **Not implemented** (blocked by A-6) | Design §10 |
| 11 | Tenant/matter/shared-boundary isolation verified | **Not implemented** (PG-1/PG-3 open) | Design §4.1, §6.3, §14 |
| 12 | AI provenance reconstructable; audit described honestly | **Not implemented** | Design §6, `ENTITY_REUSE_MATRIX.md` E-26–E-28 |
| 13 | Dashboards from real records; coverage honest | **Not implemented** | Design §11 |
| 14 | Critical automated tests pass; production requirements documented | **Not applicable yet** (no LIRA tests exist) | Roadmap |

**Statement required by the brief:** *LIRA phase not complete.* LIRA-0's own gate (a complete, evidence-based discovery and architecture pack plus the Decision Request Pack) is met; the programme's capability acceptance criteria are not, and cannot be, until LIRA-1…7 execute. What remains is listed in §10.

## 9. Outstanding issues and dependencies

| ID | Issue / dependency | Impact | Owner |
|---|---|---|---|
| O-L1 | Ten decisions unanswered (LIRA-D1…D10) | LIRA-1 cannot start | KarthicK |
| O-L2 | Migration 013 not applied anywhere; no full migration runner | LIRA-1 schema blocked | Platform |
| O-L3 | PG-1/PG-3 (RLS + runtime role + canonical tenant id) | LIRA-2 blocked | Platform |
| O-L4 | PG-4 (KMS) blocked by platform D9/O-3 | LIRA-4 blocked; privileged custody impossible | KarthicK + platform |
| O-L5 | PG-6 / A-6 governed mapping incomplete | LIRA mapping writes blocked | Mapping workstream |
| O-L6 | Platform notification provider O-6 unchosen | LIRA-5 cannot deliver | KarthicK |
| O-L7 | Existing fabricated content in MAS/DPDP/document services | Must be quarantined before reuse; risk of accidental exposure | LIRA-1 scope |
| O-L8 | No real MFA/step-up (PG-2) | Approval records cannot claim step-up | Platform |
| O-L9 | Report packaging (.xlsx/.docx) not produced | Client-facing format limited to Markdown/CSV | C-4 decision |
| O-L10 | 146 pre-existing TS errors, no CI | LIRA work must not increase per-file counts; CI needed for gates | Platform |

## 10. Decisions needed from you

See `DECISION_REQUEST_PACK.md`. Short form: LIRA-D1 (reviewers), D2 (waves), D3 (unified library), D4 (residency), D5 (privilege/AI), D6 (credentials), D7 (signatures), D8 (sources), D9 (disclaimer), D10 (retrieval store); plus confirmations C-1 (sequencing), C-2 (migration 013), C-3 (domain allowlist), C-4 (report packaging), C-5 (LIRA-1 environment).

## 11. Next phase plan (do not start without your go-ahead)

**LIRA-1 — Foundational governance.** Additive migration `015_lira_foundations`; source registry + terms gate; library import with provenance and verification layers; provision-level commencement with human-verified fixtures; legal review/approval core with credentials and SoD; legal permissions and `LEGAL_ADVISOR` role; navigation shell. Environment: `SYNTHETIC_ONLY`, public legal texts, disposable PostgreSQL for RLS/migration tests. Gate: a public instrument imported and source-verified, a synthetic review completed, all tests green, report issued.

## 12. What this report does not claim

- It does not claim any LIRA capability exists, works, or is tested.
- It does not claim any legal content is verified, reviewed or current. No instrument's status, date, penalty or deadline is asserted anywhere in the pack.
- It does not claim database-level isolation, managed encryption, immutable audit or digital signatures. The pack states the opposite where true.
- It does not claim the usability of the future interface; that remains **Not verified** until a moderated test.
