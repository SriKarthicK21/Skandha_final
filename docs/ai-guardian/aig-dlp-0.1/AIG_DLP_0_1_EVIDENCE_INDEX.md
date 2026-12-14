# SKANDA ENTERPRISE AI GUARDIAN
# AIG-DLP-0.1 – EVIDENCE INDEX (EVD-031 to EVD-048)

| Field | Value |
|---|---|
| Document ID | `AIG-DLP-0.1-EVD-001` |
| Title | Phase AIG-DLP-0.1 Master Verification Evidence Index |
| Program | Skanda AI Guardian |
| Parent Phase | AIG-DLP-0 | Execution Phase: AIG-DLP-0.1 |
| Last Updated | 2026-11-18 |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| Database Hash | `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (5,566,464 bytes) |

---

## 1. Master Evidence Register (EVD-031 onward)

| Evidence ID | Invocation | Linked Finding / PRQ | Source File or Test | Verification Command / Probe Method | Observed Result & Fact | UTC Date | Status | Related Deliverable | Baseline Commit |
|---|:---:|---|---|---|---|:---:|:---:|---|:---:|
| **EVD-031** | A | General Audit | `docs/ai-guardian/aig-dlp-0/` | Programmatic directory walk & size verification | All 18 deliverables exist on disk; 0 missing, 0 extra, 0 empty files. | 2026-11-18T14:26:00Z | VERIFIED | `AIG_DLP_0_1A_DELIVERABLE_VALIDATION.md` | `eaa2b34` |
| **EVD-032** | A | General Audit | All AIG-DLP-0 Markdown specs | AST/regex identifier extraction across all files | Extracted 15 FIND, 18 PRQ, 14 DEC, 30 EVD, 27 VCL; 0 duplicates, 0 gaps. | 2026-11-18T14:27:00Z | VERIFIED | `AIG_DLP_0_1A_DELIVERABLE_VALIDATION.md` | `eaa2b34` |
| **EVD-033** | A | General Audit | `SKANDA_AI_GUARDIAN_AIG_DLP_0_ASSESSMENT.xlsx` | Unpacked scratch copy XML inspection | 13 sheets, 47 dynamic formulas, exactly 0 formula error cells (`#REF!`, `#DIV/0!`, `#NAME?`, `#VALUE!`). Register row counts match. | 2026-11-18T14:28:00Z | VERIFIED | `AIG_DLP_0_1A_DELIVERABLE_VALIDATION.md` | `eaa2b34` |
| **EVD-034** | A | General Audit | `docs/ai-guardian/aig-dlp-0/diagrams/README.md` | Mermaid diagram parser & syntax check | All 5 diagrams valid syntax (`flowchart`, `stateDiagram-v2`) with complete accompanying text descriptions. | 2026-11-18T14:29:00Z | VERIFIED | `AIG_DLP_0_1A_DELIVERABLE_VALIDATION.md` | `eaa2b34` |
| **EVD-035** | B | FIND-001, PRQ-01 | `server.ts:7394` | Source code symbol inspection | Confirmed un-quarantined startup boot timer calling `telemetryIngestionPipeline.startPipeline(30000)` for `tenant-acme`. | 2026-11-18T14:32:00Z | CONFIRMED | `AIG_DLP_0_1B_SECURITY_REVALIDATION.md` | `eaa2b34` |
| **EVD-036** | B | FIND-002, PRQ-03 | `server/telemetryMonitoringRoutes.ts:462` | Source code symbol inspection | Confirmed route extracts `req.query.tenantId` with fallback to `tenant-acme`, enabling cross-tenant query override. | 2026-11-18T14:32:30Z | CONFIRMED | `AIG_DLP_0_1B_SECURITY_REVALIDATION.md` | `eaa2b34` |
| **EVD-037** | B | FIND-004, PRQ-16 | `server/services/EnterpriseSecretsManager.ts:58` | Source code symbol inspection | Confirmed `LocalDevelopmentKmsProvider` derives master key from static 32-byte string literal in constructor. Value redacted. | 2026-11-18T14:33:00Z | CONFIRMED | `AIG_DLP_0_1B_SECURITY_REVALIDATION.md` | `eaa2b34` |
| **EVD-038** | B | FIND-005, DEC-04 | `server/services/liveMonitoring/LiveMonitoringPipeline.ts:349` | Source code symbol inspection | Confirmed rejected signal path sets `rawPayloadPreserved: true` and calls `saveSignal()`, durably writing raw payload to DB. | 2026-11-18T14:33:30Z | CONFIRMED | `AIG_DLP_0_1B_SECURITY_REVALIDATION.md` | `eaa2b34` |
| **EVD-039** | B | FIND-006, DEC-05 | `server/services/ztna/ZtnaSecurityEventPipeline.ts:46` | Source code symbol inspection | Confirmed single process-wide `process.env.ZTNA_WEBHOOK_SECRET` used for all tenants without tenant key segregation. | 2026-11-18T14:33:45Z | CONFIRMED | `AIG_DLP_0_1B_SECURITY_REVALIDATION.md` | `eaa2b34` |
| **EVD-040** | B | FIND-007, DEC-01 | `server.ts:666-789` | Source code route inspection | Confirmed `/api/persistence/*` guarded by `authenticateTenant` and reserved key check, but uses single shared JSON file on disk. | 2026-11-18T14:34:00Z | CONFIRMED | `AIG_DLP_0_1B_SECURITY_REVALIDATION.md` | `eaa2b34` |
| **EVD-041** | B | FIND-008 | `server.ts:2455..7110` | Source code route inspection | Confirmed active AI routes (`copilot-chat`, `iso-tag`, `dpdp-tag`) compute cache keys without prefixing `tenantId`. | 2026-11-18T14:34:15Z | CONFIRMED | `AIG_DLP_0_1B_SECURITY_REVALIDATION.md` | `eaa2b34` |
| **EVD-042** | C | PRQ-01..18 | Codebase & unit test suites | Comprehensive evaluation of 18 prerequisites | 14 PASS, 2 FAIL, 1 NOT_VERIFIED, 1 IMPLEMENTED_NOT_VERIFIED. Mapped to 5 standard product labels. | 2026-11-18T14:35:00Z | VERIFIED | `AIG_DLP_0_1C_PREREQUISITE_REVALIDATION.md` | `eaa2b34` |
| **EVD-043** | C | PRQ-13 | TCP port 5432 & PostgreSQL catalogue | TCP connection attempt & SQL plan formulation | Port 5432 unreachable (`ETIMEDOUT`). RLS verification queries formulated for `pg_roles`, `pg_class`, `pg_policies`. | 2026-11-18T14:35:30Z | VERIFIED | `AIG_DLP_0_1C_PREREQUISITE_REVALIDATION.md` | `eaa2b34` |
| **EVD-044** | D | Test Baseline | `tests/ai-guardian/*.test.ts` (8 suites) | `tsx` CLI execution under minimal synthetic env | 8 suites passed 100% (182 assertions passed, 0 failed, exit code 0). Zero flaky tests. | 2026-11-18T14:37:12Z | VERIFIED | `AIG_DLP_0_1D_TEST_AND_TYPESCRIPT_RECONCILIATION.md` | `eaa2b34` |
| **EVD-045** | D | FIND-011 | Full workspace compilation | `tsc --noEmit` via TypeScript 5.8.3 | Exactly 163 `error TS` diagnostics across 24 files (expanding to 202 terminal output lines). 0 in AI Guardian, 0 in LIRA. | 2026-11-18T14:42:05Z | VERIFIED | `AIG_DLP_0_1D_TEST_AND_TYPESCRIPT_RECONCILIATION.md` | `eaa2b34` |
| **EVD-046** | D | FIND-011 | Git working tree analysis | Diagnostic mapping by Git file status | 14 diagnostics in untracked files (UCME-1D stage); 149 diagnostics in committed/modified base, reconciling with ~146 baseline. | 2026-11-18T14:42:30Z | VERIFIED | `AIG_DLP_0_1D_TEST_AND_TYPESCRIPT_RECONCILIATION.md` | `eaa2b34` |
| **EVD-047** | D | Regression Gaps | `tests/ai-guardian/` | Domain-to-test mapping across 8 security areas | 2 Covered, 5 Partial, 1 Gap. Specified `TGAP-001` through `TGAP-006` with fixtures and assertions. | 2026-11-18T14:43:00Z | VERIFIED | `AIG_DLP_0_1D_TEST_AND_TYPESCRIPT_RECONCILIATION.md` | `eaa2b34` |
| **EVD-048** | Gate | Integrity Invariant | `data/skanda.sqlite` | Byte stream SHA-256 calculation | Size: 5,566,464 bytes; SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (100% match). | 2026-11-18T14:45:00Z | VERIFIED | `AIG_DLP_0_1_COMPLETION_REPORT.md` | `eaa2b34` |
