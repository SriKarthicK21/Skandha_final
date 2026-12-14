# SKANDA AI GUARDIAN — Master Acceptance Matrix

| Metadata Field | Value |
|---|---|
| Program | SKANDA AI GUARDIAN: Enterprise AI DLP & Governance (v2) |
| Document ID | `SKD-AIG-ACCP-001` |
| Governing Directive | `docs/ai-guardian/AIG_GUARDIAN_MASTER_EXECUTION_DIRECTIVE.md` (Section 0.2 & Section 9.2) |
| Author | Principal Enterprise Quality Engineer, Lead Security Architect |
| Status | **AUTHORITATIVE ACCEPTANCE CRITERIA & GATING REGISTER** |

---

## 1. Acceptance Criteria Crosswalk (Phases 0.1A through 7)

| Phase ID | Acceptance Criterion | Verification Method | Associated Invariants | Evidence ID | Target Status |
|---|---|---|---|---|:---:|
| **0.1A** | 100% presence of AIG-DLP-0 deliverables; zero workbook cell errors; 100% register cross-reference consistency | File existence, hash checks, openpyxl/xlsx formula audit, regex ID crosswalk | Manifest completeness, no unsupported production claims | EVD-031..035 | **PASSED** |
| **0.1B** | Re-evaluation of all P0/P1 findings (FIND-001..015) by active code symbol & commit; Azure Key Vault candidate design | Code inspection, static AST analysis, commit pinning (`eaa2b34`) | Ground truth accuracy, no silent finding dismissal | EVD-036..042 | **PASSED** |
| **0.1C** | Re-evaluation of all 18 platform prerequisites (PRQ-01..18); PostgreSQL RLS and cloud KMS offline verification plans | Runtime environment audit, socket checks, offline SQL query specification | Zero SQLite mocks for PostgreSQL; zero dev literals for KMS | EVD-043..045 | **PASSED** |
| **0.1D** | Execution of existing test suites (100% pass); reconciliation of 146/163 TS diagnostics; 6 TGAP security test specs | Test execution (`tests/ai-guardian/`), compiler invocation (`tsc --noEmit`) | Real exit codes only, clean export vs working tree delta | EVD-046..048 | **PASSED** |
| **0.1E** | Implementation readiness consolidated; decision classification completed; hosting & DB provisional decisions recorded | Readiness assessment document, decision register update | Clear isolation boundaries for AIG-DLP-1 | EVD-053..055 | **PASSED** |
| **Phase 1** | Synthetic telemetry contained; trusted tenant identity enforced; KeyProvider port & envelope crypto; payload privacy canary proven; persistence & cache isolated; activation lock delivered (LOCKED default) | Red-then-green automated test suites, canary input tests, lock refusal tests | Zero raw payload in sinks, zero client tenant derivation, static key deprecated | Target: Phase 1 Evidence | *Awaiting Authorization* |
| **Phase 2** | In-memory deterministic detectors (credentials, PII, financial, source code, infra); Luhn/Mod-97/Verhoeff checksums; ReDoS timeouts; Unicode normalization; finding outputs masked; zero raw sensitive values | Unit tests, synthetic evaluation corpus (1,200 fixtures), precision/recall measurement | Deterministic first, zero unmasking, ReDoS protection | Target: Phase 2 Evidence | *Awaiting Authorization* |
| **Phase 3** | Capability registry core schema & service; declarative policy schemas; tri-state PDP (ALLOW/BLOCK/NOT_EVALUATED); most-restrictive-wins conflict resolution; enforcement state machine with CONFIRMED proofs | Unit tests, simulation tests, policy engine tests, state machine tests | Truthful enforcement, mock never yields CONFIRMED, four-eyes audit | Target: Phase 3 Evidence | *Awaiting Authorization* |
| **Phase 4** | Integration with platform incident, risk, and evidence modules; pseudonymous employee identity default; dual-authorization unmasking workflow; minimum aggregation group size | Service-level tests, dual-authorization tests, aggregation suppression tests | Privacy-by-design, no statutory breach determinations by software | Target: Phase 4 Evidence | *Awaiting Authorization* |
| **Phase 5** | Vendor-agnostic connector framework; signed webhooks with replay guard; Microsoft 365/Purview/Defender contract tests; evidence-derived capability states; customer gateway design | Contract tests against labelled fixtures, signature verification tests | Fixtures labelled "not live", secrets write-only, SSRF protection | Target: Phase 5 Evidence | *Awaiting Authorization* |
| **Phase 6** | 12 brief workspaces implemented; honest empty & unmonitored states; blind spot indicators; WCAG 2.2 AA accessibility; light/dark parity; zero unmasked sensitive values | Component rendering tests, accessibility audit, heuristic evaluation | No non-functional controls, claims policy compliance | Target: Phase 6 Evidence | *Awaiting Authorization* |
| **Phase 7** | STRIDE & OWASP hardening; repeatable SQLite performance benchmark (p95 < 100ms measured); fault injection recovery tests; structured observability; DevSecOps CI gates | Automated benchmark runner, fault injection tests, CI verification scripts | Honest measured latency, zero raw prompts in logs, verified rollback | Target: Phase 7 Evidence | *Awaiting Authorization* |

---

## 2. Release Classification Crosswalk (Level 1 Criteria (§9.2))

All 16 Level 1 criteria are tracked continuously:
1. `CRIT-01`: AIG-DLP-0.1 governance and validation completed with evidence (**VERIFIED** in 0.1A..E).
2. `CRIT-02`: Critical security findings remediated or recorded as release-blocking (Mapped to Phase 1).
3. `CRIT-03`: Application-level tenant isolation implemented and tested on SQLite (Mapped to Phase 1).
4. `CRIT-04`: Synthetic telemetry fail-closed and provenance enforced (Mapped to Phase 1).
5. `CRIT-05`: Metadata-only persistence defaults implemented and canary-tested (Mapped to Phase 1).
6. `CRIT-06`: Key management implemented behind `KeyProvider` port with envelope encryption (Mapped to Phase 1).
7. `CRIT-07`: Detection functional, versioned, and measured on synthetic corpus (Mapped to Phase 2).
8. `CRIT-08`: Policy evaluation functional, auditable, and enforcement states truthful (Mapped to Phase 3).
9. `CRIT-09`: Incident, evidence, and audit integration operational on existing modules (Mapped to Phase 4).
10. `CRIT-10`: Connector framework functional against labelled fixtures, registry evidence-derived (Mapped to Phase 5).
11. `CRIT-11`: Monitoring coverage derived from authoritative data with UNKNOWN preserved (Mapped to Phase 3/6).
12. `CRIT-12`: UI connected to real backend services with honest empty states (Mapped to Phase 6).
13. `CRIT-13`: Security, privacy, and regression tests pass; performance measured and reported (Mapped to Phase 7).
14. `CRIT-14`: Observability defined; deployment and recovery procedures documented (Mapped to Phase 7).
15. `CRIT-15`: Activation lock closed and tested (Mapped to Phase 1).
16. `CRIT-16`: All phase deliverables and acceptance evidence exist (Tracked incrementally).
