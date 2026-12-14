# SKANDA ENTERPRISE PRODUCT ASSURANCE — Responsible AI Artefact Classification Report (Phase 9)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P9-RAI` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §14) |
| **Execution Artifact** | [p9_rai_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p9-rai/p9_rai_results.json) |
| **Baseline Snapshot** | `SNAP-S2-20261202-1629` |
| **Date (IST)** | `2026-12-02T17:17:00+05:30` |

> **Classification Taxonomy (`§14`):** `STRUCTURED_WORKFLOW` (live multi-step enforced process) · `STRUCTURED_RECORD_ONLY` (form/payload capture without durable workflow or security enforcement) · `STATIC_DOCUMENT_ONLY` (hardcoded text/labels/mock metrics presented as governance) · `ABSENT` (missing capability). **`[FACT]`** throughout.

---

## 1. Distribution Summary Across `10` Responsible AI Artefacts (`[FACT]`)

- **`STRUCTURED_WORKFLOW`:** **`1 / 10`** (`RAI-08` Human Oversight / ActivationLock & PolicyService SoD libraries — though weakened by HTTP route bugs & `POST /ai-sia` bypass)
- **`STRUCTURED_RECORD_ONLY`:** **`1 / 10`** (`RAI-09` AI-SIA wizard & RAM-only endpoint)
- **`STATIC_DOCUMENT_ONLY`:** **`7 / 10`** (`RAI-02`..`RAI-07`, `RAI-10`)
- **`ABSENT`:** **`1 / 10`** (`RAI-01` NIST AI RMF interactive workflow)

---

## 2. Detailed Artefact Verification Matrix (`[FACT]`)

| ID | Responsible AI Artefact | Classification | Verified Evidence (`p9_rai_results.json` & Repo Code) | Misrepresentation Risk |
|---|---|---|---|---|
| `RAI-01` | **NIST AI RMF Crosswalk / Scoring** | **`ABSENT`** | No NIST AI RMF interactive control workflow or scoring engine (`src/data/iso42001ExtendedMasterData.ts` omits live NIST scoring workflow). | Low — absent in live UI. |
| `RAI-02` | **EU AI Act Crosswalk** | **`STATIC_DOCUMENT_ONLY`** | Static `euAiActCrosswalk` string properties on Annex A master data only; zero EU AI Act risk classification / Annex III gate logic. | Moderate if claimed as automated compliance. |
| `RAI-03` | **MAS FEAT Crosswalk & Governance Sentinel** | **`STATIC_DOCUMENT_ONLY`** | Static `masFeatCrosswalk` strings + `FEATGenAIRiskSentinel.tsx` (now properly demo-gated by default in SSR: shows `not available` unless `skanda_demo_tools=true`). | Low after demo-gating (`AIG-FND-015`). |
| `RAI-04` | **Bias & Fairness Evaluation** | **`STATIC_DOCUMENT_ONLY`** | Mentioned solely inside hardcoded seed CAPA text `NC-42001-01` (*"Fairlearn disparate impact"*, `iso42001Service.ts:699`). Zero Python/TS dataset fairness runner exists. | **High** if presented to auditors as live capability. |
| `RAI-05` | **Explainability & Model Cards** | **`STATIC_DOCUMENT_ONLY`** | Static text (`ACT-02`: *"Finalize Model Card v2.0"*, `iso42001Service.ts:680`); no Model Card generator or persisted artifact schema. | High. |
| `RAI-06` | **Drift & Hallucination Monitoring Telemetry** | **`STATIC_DOCUMENT_ONLY`** | `iso42001Service.getTelemetryData()` and `/api/v1/iso42001/telemetry` return static seeded metrics (`hallucinationRatePercent: 0.40%`, `driftIndexPsi: 0.009`). No live LLM drift computation. | **High** (`ISO42001EnterpriseHub` surfaces fake `99.98%` / `0.40%`). |
| `RAI-07` | **Adversarial Red Teaming / Prompt Injection Defence** | **`STATIC_DOCUMENT_ONLY`** *(mock in ISO 42001)* | `POST /iso42001/redteam` and `handleSimulateAttack()` emit `simulated: true` synthetic records without testing an actual LLM. *(Note: `OutboundDataProtection` performs genuine regex/Verhoeff/Luhn scrubbing along `ProviderRouter`, bypassed by `geminiAiChatRoutes.ts`.)* | **High** when button simulates `'BLOCKED'` without probing a target model. |
| `RAI-08` | **Human Oversight (HITL / Dual-Custody Activation Locks)** | **`STRUCTURED_WORKFLOW`** | `ActivationLockGuard` and `PolicyService` enforce genuine two-actor Segregation of Duties in unit memory & SQLite; **however**, broken string arg locks AI Guardian device routes (`423`) and `POST /ai-sia` omits `approvedBy` check (`201` bypass). | Requires closing `ESC-AIA-P0-02` & `ESC-AIA-P0-03`. |
| `RAI-09` | **AI System Impact Assessment (AI-SIA)** | **`STRUCTURED_RECORD_ONLY`** | `AISIAAssessmentWizard.tsx` + `POST /ai-sia` compute `0-100` tiers, **but** UI writes un-tenant-keyed `localStorage`, backend keeps records in RAM `Map` (`0` DB tables), and self-approval succeeds when `approvedBy` is omitted. | **Critical (`ESC-AIA-P0-01`, `ESC-AIA-P0-02`).** |
| `RAI-10` | **Third-Party AI Supplier & ZDR Due Diligence** | **`STATIC_DOCUMENT_ONLY`** | `GET /api/v1/iso42001/suppliers` returns a static global array ignoring `tenantId` (`ISO-API-06 FAIL`); UI writes un-tenant-keyed `localStorage`. | **High** (cross-tenant supplier posture misrepresentation). |
