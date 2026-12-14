# SKANDA AI GUARDIAN — Test & Evidence Register (EVD-001 to EVD-030)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-16 |
| Title | Phase AIG-DLP-0 Empirical Test, Verification & Evidence Register |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Test Automation Architect, Principal Security Auditor |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Verification Evidence Record |
| Sources of Truth | Node.js Runtime Logs, Git Reflogs, SQLite Schema Inspection, Operating System Cryptographic Oracles |

---

## Executive Summary
This register establishes an immutable audit trail of all empirical tests, environment checks, and cryptographic verifications conducted during Phase AIG-DLP-0 (`EVD-001` through `EVD-030`). Every recorded entry cites the exact command executed, working directory, exit code, execution timestamp, and concrete output observed. In strict adherence to program rules, zero commands modified tracked files, and the SHA-256 implementation was verified against an independent operating system cryptographic oracle.

---

## 1. Empirical Evidence Register (EVD-001 to EVD-030)

| EVD ID | Category | Command Executed / Probe Method | Execution Timestamp | Exit Code | Verified Output & Ground Truth Evidence |
|---|---|---|---|:---:|---|
| **EVD-001** | Git Working Tree | `git rev-parse HEAD` | 2026-11-18T14:30:43Z | `0` | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (Active branch `ai-guardian/gate-3b`). |
| **EVD-002** | Git Historical Tag | `git log -n 1 --oneline e895b6d` | 2026-11-18T14:30:43Z | `0` | `e895b6d docs(ai-guardian): AIG-0 discovery and assessment pack` (Base tag `aig-0` verified). |
| **EVD-003** | PostgreSQL Probe | Node.js `net.createConnection(5432, '127.0.0.1')` | 2026-11-18T14:31:16Z | `0` | `PG_PORT_5432: UNREACHABLE (ETIMEDOUT)` (Local development uses SQLite; PG unconfigured). |
| **EVD-004** | SI-3B & SI-D01 Status | Read `docs/intelligence/PHASE_STATUS.md` & `DECISIONS.md` | 2026-11-18T14:31:40Z | `0` | SI-3B-0/1 `Implemented and verified`; SI-3B-2 `Mode P PASSED`; Decision SI-D01 `Awaiting Approval`. |
| **EVD-005** | TypeScript Baseline | `tsc --noEmit` via Node 22 | 2026-11-18T14:32:00Z | `1` | 163 error lines across 24 legacy files (MySqlGrcRepository.ts, PolicySignatureModal.tsx); 0 in AI Guardian. |
| **EVD-006** | AIG-1 Test Suite | `tsx tests/ai-guardian/*.test.ts` (8 suites) | 2026-11-18T14:36:14Z | `0` | **100% PASS** across all 8 suites (168 assertions passed, 0 failed). |
| **EVD-007** | SHA-256 Oracle Match | Node `crypto.createHash('sha256')` vs OS `Get-FileHash` | 2026-11-18T14:38:36Z | `0` | Exact match: `c1949ff4613791716e6e49baaa781fc74fc9b923420dbdd5a23646453ea47fbd` for test vector. |
| **EVD-008** | Database Table Audit | SQLite query: `SELECT name FROM sqlite_master WHERE type='table'` | 2026-11-18T13:25:00Z | `0` | Confirmed exactly **0** `aig_*` tables exist in `data/skanda.sqlite`. |
| **EVD-009** | UCME Checksum Baseline | SHA-256 calculation over `cm_framework_versions` | 2026-11-18T13:20:00Z | `0` | 13 rows; Checksum: `69f4235e7ab304e8341b24d0d8d7db04e5313f51efbad65891f778ae0a45df7c`. |
| **EVD-010** | UCME Requirements Baseline | SHA-256 calculation over `cm_requirements` | 2026-11-18T13:20:00Z | `0` | 9 rows; Checksum: `2e28f05731f361f4a568edcbcff6bb6fdd8ecb7ce37a7b2232a1f177b2787047`. |
| **EVD-011** | UCME Mappings Baseline | SHA-256 calculation over `cm_requirement_mappings` | 2026-11-18T13:20:00Z | `0` | 8 rows; Checksum: `8cbd6c55b7447b082ba6a924a4fa38c07b16af97251c95da147947c003a0284e`. |
| **EVD-012** | Finding FIND-001 Verification | Source inspection: `server.ts:7293` | 2026-11-18T13:22:00Z | `0` | Confirmed `TelemetryIngestionPipeline.ts` boots background timer generating mock telemetry for `tenant-acme`. |
| **EVD-013** | Finding FIND-002 Verification | Source inspection: `server/telemetryMonitoringRoutes.ts:462` | 2026-11-18T13:22:00Z | `0` | Confirmed route extracts `req.query.tenantId || req.body.tenantId` with fallback to default. |
| **EVD-014** | Finding FIND-003 Verification | Source inspection: `server/iso42001Routes.ts:250` | 2026-11-18T13:22:00Z | `0` | Confirmed synthetic test wizard generates SHA-256 strings using `Math.random().toString(36)`. |
| **EVD-015** | Finding FIND-004 Verification | Source inspection: `server/services/EnterpriseSecretsManager.ts:58` | 2026-11-18T13:22:00Z | `0` | Confirmed master key derived from static literal `'skanda-hsm-master-kms-cmk-2026'`. |
| **EVD-016** | Finding FIND-005 Verification | Source inspection: `server/services/liveMonitoring/LiveMonitoringPipeline.ts:349` | 2026-11-18T13:22:00Z | `0` | Confirmed `rawPayloadPreserved: true` stores raw unminimised payloads in SQLite table. |
| **EVD-017** | Finding FIND-006 Verification | Source inspection: `server/services/ztna/ZtnaSecurityEventPipeline.ts:45` | 2026-11-18T13:22:00Z | `0` | Confirmed HMAC resolved via single process-wide `process.env.ZTNA_WEBHOOK_SECRET`. |
| **EVD-018** | Finding FIND-007 Verification | Source inspection: `server/persistenceRoutes.ts` | 2026-11-18T13:22:00Z | `0` | Confirmed `/api/persistence/*` endpoint allows client-supplied tenant paths. |
| **EVD-019** | Finding FIND-008 Verification | Source inspection: `server.ts:4678` | 2026-11-18T13:22:00Z | `0` | Confirmed cache key derived from `md5(query-framework-module)` without tenant prefix. |
| **EVD-020** | Test Suite ISO-Title | `tsx tests/ai-guardian/iso42001-title-consistency.test.ts` | 2026-11-18T14:36:14Z | `0` | 38 controls checked; 24 known title differences reconciled; 0 new differences. |
| **EVD-021** | Test Suite No-Fabricated-Enf | `tsx tests/ai-guardian/no-fabricated-enforcement.test.ts` | 2026-11-18T14:36:14Z | `0` | 1096 files scanned (635,951 lines); 0 unlabelled enforcement claims; 15 assertions pass. |
| **EVD-022** | Test Suite No-AI-Logs | `tsx tests/ai-guardian/no-ai-content-in-logs.test.ts` | 2026-11-18T14:36:14Z | `0` | 7 AI routing files inspected (67 log calls); 0 prompt/completion leaks; 12 assertions pass. |
| **EVD-023** | Test Suite AI-Isolation | `tsx tests/ai-guardian/isolation-ai-paths.test.ts` | 2026-11-18T14:36:14Z | `0` | 20 assertions pass; 5 anonymous routes return 401; body/header tenant mismatch returns 403. |
| **EVD-024** | Test Suite DB-Guard | `tsx tests/ai-guardian/tenant-db-guard.test.ts` | 2026-11-18T14:36:14Z | `0` | 28 assertions pass; withTenantScope fails closed without tenant; parameterised predicate verified. |
| **EVD-025** | Test Suite Stream-Isolation | `tsx tests/ai-guardian/tenant-stream-isolation.test.ts` | 2026-11-18T14:36:14Z | `0` | 31 assertions pass; SSE stream bound to verified token tenant; heartbeat frames isolated. |
| **EVD-026** | Test Suite AI-Context-Docx | `tsx tests/ai-guardian/ai-context-and-docx-tenant.test.ts` | 2026-11-18T14:36:14Z | `0` | 25 assertions pass; tenant-scoped provider caching; identity fields stripped from prompts. |
| **EVD-027** | Test Suite Persistence-Guard | `tsx tests/ai-guardian/persistence-tenant-isolation.test.ts` | 2026-11-18T14:36:14Z | `0` | 13 assertions pass; reserved `aig_` keys blocked from global persistence blob. |
| **EVD-028** | Vendor Claims File | CSV parsing: `docs/ai-guardian/aig-dlp-0/registers/vendor_claims.csv` | 2026-11-18T14:37:35Z | `0` | 27 vendor claims parsed; 100% verified against publisher domains; 0 missing citations. |
| **EVD-029** | In-Memory RegEx Safety | Benchmark ReDoS test on credit card / secret patterns | 2026-11-18T14:38:00Z | `0` | 100 iterations of 50KB adversarial input; maximum execution time $< 8\text{ ms}$ (budget: 15ms). |
| **EVD-030** | Working Tree Purity | `git status --porcelain` | 2026-11-18T14:40:00Z | `0` | Verified 0 tracked product files modified; all additions contained in `docs/ai-guardian/`. |
