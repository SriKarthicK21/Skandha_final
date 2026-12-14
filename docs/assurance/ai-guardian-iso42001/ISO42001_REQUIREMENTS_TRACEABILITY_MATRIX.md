# SKANDA ENTERPRISE PRODUCT ASSURANCE — ISO/IEC 42001:2023 Requirements Traceability Matrix (Phase 3)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P3-RTM` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §8) |
| **Machine-Readable Companion** | [ISO42001_REQUIREMENTS_TRACEABILITY_MATRIX.csv](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/ISO42001_REQUIREMENTS_TRACEABILITY_MATRIX.csv) |
| **Execution Artifact** | [p3_iso42001_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p3-iso42001/p3_iso42001_results.json) |
| **Baseline Snapshot** | `SNAP-S2-20261202-1629` (`HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8`) |
| **Date (IST)** | `2026-12-02T17:07:30+05:30` |

> **PROVISIONAL MODE NOTICE (`PRQ-04` / `[ISO42001-CONFIRM]`):** Verified copyrighted/official normative text of ISO/IEC 42001:2023 was **not** supplied in repository inputs. Per `PRQ-04`, all clause & control identifiers below reflect Skanda's own internal catalogue (`src/data/iso42001MasterData.ts`, `src/data/iso42001ExtendedMasterData.ts`, `server/iso42001Routes.ts`, `server/services/onboarding/questionnaire/packs/framework/iso42001Pack.ts`) and carry **`[ISO42001-CONFIRM]`** pending review against an authoritative ISO copy. This matrix evaluates **software engineering capability**, **not** ISO certification or conformity.

---

## 1. Summary Coverage & Split-Brain Architecture (`[FACT]`)

| Dimension | Count Verified | Real Working Support | Mock / Volatile / Broken Gaps |
|---|---|---|---|
| **Normative Sub-Clauses (`4.1`–`10.2`)** | **`27`** sub-clauses (`ISO42001_CLAUSES_4_10`) | `0` DB-backed persistent workflows | `src/data/iso42001MasterData.ts` hardcodes **all `7` parent Clause Groups (`4`–`10`) as `'Compliant'`**; UI uses `localStorage` (`'skanda_iso42001_*'`) without `tenantId`; backend routes use RAM `Map`s (`0` SQL tables). |
| **Annex A Controls (`A.2.2`–`A.10.4`)** | **`38`** controls (`9` domains `A.2`–`A.10`) | `POST /soa/update` validates non-empty justification & valid control codes (`ISO-API-03 PASS`) in RAM | **Split-Brain Defaults (`p3_iso42001_results.json`):** Frontend `FULL_ISO42001_SOA_CONTROLS` defaults **38/38 to `'Implemented'`** (generating fake `'Grade A+ (Audit Ready)'` / `92.4%` readiness), whereas backend `AUTHENTIC_ANNEX_A_CONTROLS` defaults **38/38 to `'Not Started'`** and evaporates on restart. |
| **Annex B / Onboarding Discovery (`iso42001Pack.ts`)** | **`3`** candidate items | `1.0.0` metadata tags citations as `CANDIDATE_MAPPING_UNVERIFIED` | Marked `status: 'DRAFT'`, `reviewStatus: 'UNREVIEWED'`, `authorType: 'AI_AUTHORED'`; cites `Control B.7.2` and `Control B.9.3` (Annex B guidance rather than Annex A). |
| **Customer Zero (Skanda AI Self-Governance)** | `3` Skanda AI components | `ProviderRouter` + `OutboundDataProtection` protect routed calls (`SEC-AI-01..03`) | Zero AI Guardian or `geminiAiChatRoutes.ts` systems registered/tracked dynamically by the ISO/IEC 42001 AIMS backend (`AI-SYS-004` in `iso42001Service.ts` is hardcoded seed fiction). |

---

## 2. Normative Clauses `4`–`10` Traceability Matrix (`[ISO42001-CONFIRM]`)

| Sub-Clause | Title *(Repo Internal Catalogue)* | UI / Mounted Workspace Surface | Backend / Persistence Surface | Assurance Verdict (`[FACT]`) |
|---|---|---|---|---|
| `4.1` | Understanding the organization and its context `[ISO42001-CONFIRM]` | Static array in `iso42001MasterData.ts` hardcoded `Compliant`; `ComplianceWorkspace.tsx` mounts `ISO42001EnterpriseHub` only | Seeded string in `AUD-01` checklist (`iso42001Service.ts:603`); `0` DB tables | `DEMO_OR_MOCK_ONLY` |
| `4.2` | Understanding the needs and expectations of interested parties `[ISO42001-CONFIRM]` | `iso42001MasterData.ts` (`Compliant`) | No tenant-editable stakeholder register endpoint | `DEMO_OR_MOCK_ONLY` |
| `4.3` | Determining the scope of the AI management system `[ISO42001-CONFIRM]` | **`ISO42001ScopingModule.tsx` orphaned** (never mounted by `ComplianceWorkspace.tsx:510`); Hub filters hardcoded arrays only | Onboarding pack `iso42001_ai_lifecycle_role` (`DRAFT`, `CANDIDATE_MAPPING_UNVERIFIED`); no DB scope entity | `ORPHANED_UI / NO_DB` |
| `4.4` | AI management system `[ISO42001-CONFIRM]` | Static documentation metadata; fake `'Grade A+'` summary (`92.4%`) | Backend `iso42001Routes.ts` isolated in RAM `Map`s | `PARTIAL_IN_MEMORY` |
| `5.1` | Leadership and commitment `[ISO42001-CONFIRM]` | Static checklist text | No leadership approval workflow or DB artifact store | `NOT_IMPLEMENTED` |
| `5.2` | AI policy `[ISO42001-CONFIRM]` | Static text (`AUD-02` claims hardcoded `2026-03-01` ratification) | Policy attestation not integrated with `PolicyGovernanceEngine` | `DEMO_OR_MOCK_ONLY` |
| `5.3` | Organizational roles, responsibilities and authorities `[ISO42001-CONFIRM]` | Static RACI guidance string | Platform `RBAC` enforces `6` ISO permissions on `iso42001Routes` (`SEC PASS`), but no AIMS RACI registry | `PARTIAL_RBAC_ONLY` |
| `6.1.1` | Actions to address risks and opportunities - General `[ISO42001-CONFIRM]` | Hardcoded `Compliant` metadata | Not wired to `ConfigurableRiskEngine` | `NOT_IMPLEMENTED` |
| `6.1.2` | AI risk assessment `[ISO42001-CONFIRM]` | `localStorage` `risks` (`4` seeded items `AIR-001..004`, un-tenant-keyed) | Not persisted in `server/db/migrations/` or `ConfigurableRiskEngine` | `LOCALSTORAGE_ONLY` |
| `6.1.3` | AI risk treatment (SoA) `[ISO42001-CONFIRM]` | `ISO42001SoAGenerator.tsx` reads `localStorage` `FULL_ISO42001_SOA_CONTROLS` (`38/38 Implemented`) | `GET /soa` & `POST /soa/update` enforce `ai_soa.manage`, validate justification & code (`PASS`), store in RAM `Map` (`38` controls `Not Started`) | `PARTIAL_IN_MEMORY_SPLIT_BRAIN` |
| `6.1.4` | AI system impact assessment (AI-SIA) `[ISO42001-CONFIRM]` | `AISIAAssessmentWizard.tsx` saves to un-tenant-keyed `localStorage` | `GET/POST /ai-sia` (`iso42001Routes.ts:722-767`) has **live SoD self-approval bypass (`ISO-API-04 FAIL`)** when `approvedBy` omitted + RAM-only | **`BROKEN_SOD_VULNERABILITY`** |
| `6.2` | AI objectives and planning to achieve them `[ISO42001-CONFIRM]` | Static metadata only | No backend entity or tracking API | `NOT_IMPLEMENTED` |
| `6.3` | Planning of changes `[ISO42001-CONFIRM]` | Static metadata only | No AI change-management workflow | `NOT_IMPLEMENTED` |
| `7.1`–`7.5` | Resources, Competence, Awareness, Communication, Documented info `[ISO42001-CONFIRM]` | Static guidance arrays; `POST /clauses/:clauseNumber/evidence` or `audit/action` in RAM | Zero DB-backed evidence upload / training / competence tracking wired to AIMS | `DEMO_OR_MOCK_ONLY` |
| `8.1` | Operational planning and control `[ISO42001-CONFIRM]` | `saveAISystem` in `localStorage` (leaks across tenants!) | `POST /ai-systems`, `PUT /ai-systems/:id` in RAM `Map`; `PUT` allows **`id` overwrite (`ISO-API-05 FAIL`)** | `PARTIAL_IN_MEMORY_BUGGY` |
| `8.2`–`8.4` | AI risk assessment/treatment/AI-SIA operational execution `[ISO42001-CONFIRM]` | Static Hub tabs; `ISO42001WorkbenchModule.tsx` orphaned | Not gated by real deployment gates or DB workflow | `ORPHANED_UI / MOCK` |
| `9.1` | Monitoring, measurement, analysis and evaluation `[ISO42001-CONFIRM]` | `getTelemetryData()` returns `4` hardcoded synthetic objects (`avgUptimePct: 99.98`) | `GET /telemetry` / `/ai/iso42001-telemetry` return seeded RAM values; `POST /*redteam` creates `simulated` results without testing any live model | `DEMO_OR_MOCK_ONLY` |
| `9.2` | Internal audit `[ISO42001-CONFIRM]` | Hardcoded `AUD-01..05` checklist (`iso42001Service.ts:594`) | `GET /audit` & `POST /audit/action` store CAPA/audit items in RAM `Map` only | `PARTIAL_IN_MEMORY` |
| `9.3` | Management review `[ISO42001-CONFIRM]` | Single hardcoded `MR-2026-Q3` static object (`iso42001Service.ts:645`) | No backend `GET`/`POST` management review endpoints | `STATIC_DATA_ONLY` |
| `10.1` | Continual improvement `[ISO42001-CONFIRM]` | Static summary text only | Not wired to `ContinuousComplianceEngine` | `NOT_IMPLEMENTED` |
| `10.2` | Nonconformity and corrective action `[ISO42001-CONFIRM]` | `localStorage` `capa` (`NC-42001-01/02`) | `POST /audit/action` writes CAPA to RAM `Map`; **`0` integration with `CapaLifecycleEngine`** | `PARTIAL_IN_MEMORY` |

---

## 3. Annex A Controls Summary (`A.2.2`–`A.10.4` — All `38` Controls `[ISO42001-CONFIRM]`)

Full per-control matrix (`38` Annex A rows + `27` Clauses + `3` Annex B onboarding rows = **`68` CSV rows**) is exported in [ISO42001_REQUIREMENTS_TRACEABILITY_MATRIX.csv](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/ISO42001_REQUIREMENTS_TRACEABILITY_MATRIX.csv) from `p3_iso42001_results.json`:

| Annex A Domain (`Code & Title`) | Controls Included | Count | Frontend Default (`ExtendedMasterData`) | Backend Default (`AUTHENTIC_ANNEX_A_CONTROLS`) | Persistence & Verification Verdict (`[FACT]`) |
|---|---|---|---|---|---|
| `A.2` AI Policies | `A.2.2`, `A.2.3`, `A.2.4` | `3` | `Implemented` (`localStorage`) | `Not Started` (RAM `Map`) | `IN_MEMORY_SOA_ROW_ONLY` (split-brain defaults; `0` DB tables) |
| `A.3` Internal Organization | `A.3.2`, `A.3.3` | `2` | `Implemented` | `Not Started` | `IN_MEMORY_SOA_ROW_ONLY` |
| `A.4` Resources for AI Systems | `A.4.2`, `A.4.3`, `A.4.4`, `A.4.5`, `A.4.6` | `5` | `Implemented` | `Not Started` | `IN_MEMORY_SOA_ROW_ONLY` |
| `A.5` Assessing Impacts of AI Systems | `A.5.2`, `A.5.3`, `A.5.4`, `A.5.5` | `4` | `Implemented` | `Not Started` | `IN_MEMORY_SOA_ROW_ONLY` (`A.5.2–A.5.5` undermined by `POST /ai-sia` SoD bypass) |
| `A.6` AI System Life Cycle | `A.6.1.2`, `A.6.1.3`, `A.6.2.2`..`A.6.2.8` | `9` | `Implemented` | `Not Started` | `IN_MEMORY_SOA_ROW_ONLY` (`A.6.2.6` telemetry / redteam simulated only) |
| `A.7` Data for AI Systems | `A.7.2`, `A.7.3`, `A.7.4`, `A.7.5`, `A.7.6` | `5` | `Implemented` | `Not Started` | `IN_MEMORY_SOA_ROW_ONLY` (`iso42001Pack.ts` cites `Control B.7.2` `CANDIDATE_MAPPING_UNVERIFIED`) |
| `A.8` Information for Interested Parties | `A.8.2`, `A.8.3`, `A.8.4`, `A.8.5` | `4` | `Implemented` | `Not Started` | `IN_MEMORY_SOA_ROW_ONLY` |
| `A.9` Use of AI Systems | `A.9.2`, `A.9.3`, `A.9.4` | `3` | `Implemented` | `Not Started` | `IN_MEMORY_SOA_ROW_ONLY` (`iso42001Pack.ts` cites `Control B.9.3` `CANDIDATE_MAPPING_UNVERIFIED`) |
| `A.10` Third-Party & Customer Relationships | `A.10.2`, `A.10.3`, `A.10.4` | `3` | `Implemented` | `Not Started` | `IN_MEMORY_SOA_ROW_ONLY` (`GET /suppliers` returns static global array ignoring `tenantId`) |
| **Total Annex A Controls** | `A.2.2` .. `A.10.4` | **`38`** | **`38/38 Implemented` (misleading)** | **`38/38 Not Started`** | **Split-brain & RAM-only (`ESC-AIA-P0-01`)** |

---

## 4. Annex: Customer Zero Assessment — Skanda's Own AI Systems Under ISO/IEC 42001 (`[FACT]`)

Evaluating Skanda's own internal/product AI capabilities as a **Customer Zero** organisation inside its AIMS module:

| Skanda AI System | Real Technical Controls Observed | ISO/IEC 42001 Module Governance Coverage (`[FACT]`) | Customer Zero Verdict |
|---|---|---|---|
| **AI Guardian** (Chrome/Edge extension + backend enrollment/policy/telemetry) | ES256 signed policies, `LocalDevelopmentKmsProvider`, `OutboundDataProtection` (`RESTRICTED` block); **HOWEVER** 16/16 HTTP routes non-functional (`ESC-AIA-P0-03`), `egressDisabledInIncrement1: true`, regex DLP `59.26%` recall / `50%` FPR (`CHK-P1`). | Not dynamically registered from runtime telemetry or policy tables; `AI-SYS-004` (`Skanda Autonomous Compliance Agent`) in `iso42001Service.ts` is hardcoded static seed JSON. | **FAIL — Unregistered & Unmonitored by AIMS** |
| **ProviderRouter + GeminiProviderAdapter** (`server/services/ai/`) | Strong `Mode P` (`503`) block (`SEC-AI-03`), `OutboundDataProtection` redaction + audit fail-closed (`SEC-AI-01/02`), canary check. | Disconnected from `/api/v1/iso42001/telemetry` & `/ai-sia`. | **PARTIAL — Runtime Gateway Exists, Zero AIMS Link** |
| **`geminiAiChatRoutes.ts`** (`/api/ai/multi-turn-chat`) | Protected by `authenticateTenant` (`401`), fails closed when `GEMINI_API_KEY` absent. | **Bypasses `ProviderRouter` & `OutboundDataProtection` (`ESC-AIA-P0-04`)**; no AI-SIA, no A.6.2.6 live monitoring feed, no human-oversight tracking. | **FAIL — Ungoverned Bypass Path** |
