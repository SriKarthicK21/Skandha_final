# SKANDA ENTERPRISE PRODUCT ASSURANCE — ISO/IEC 42001 AIMS Functional & Security Test Report (Phase 3)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P3-FUNC` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §8) |
| **Execution Artifact** | [p3_iso42001_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p3-iso42001/p3_iso42001_results.json) |
| **Executor** | `AGENT_AUTOMATED` (Express dispatch with signed `signJwtToken` JWTs + `JSDOM` `localStorage` test + read-only `data/skanda.sqlite` inspection) |
| **Baseline Snapshot** | `SNAP-S2-20261202-1629` |
| **Date (IST)** | `2026-12-02T17:07:30+05:30` |

> **Label Legend:** **`[FACT]`** Verified from executed scripts & file reads | **`[RECOMMENDATION]`** Prioritised engineering action.

---

## 1. Executive Test Verdict (`[FACT]`)

- **Backend API Surface (`17` endpoints across `iso42001Router` + `iso42001AiRouter`):** Properly enforces `authenticateTenant` (`401` on missing JWT) and `requirePermission(...)` across all `7` canonical roles (`119` RBAC matrix cells), **unlike** AI Guardian's broken routes.
- **CRITICAL Failures Confirming Unsuitability for Production (`ESC-AIA-P0-01`, `ESC-AIA-P0-02`):**
  1. **`0` persistent database tables (`ISO-API-07 FAIL_VOLATILE_RAM_ONLY`):** `data/skanda.sqlite` contains zero ISO/IEC 42001 / AIMS / AI-system tables; `server/iso42001Routes.ts:235-241` holds all tenant data in RAM `Map`s that wipe on restart.
  2. **AI-SIA Segregation of Duties bypass (`ISO-API-04 FAIL_VULNERABILITY`):** Omitting `approvedBy` on `POST /api/v1/iso42001/ai-sia` with `approvalStatus: 'APPROVED'` bypassed the SoD guard (`L741`) and returned **`HTTP 201`** (self-approval recorded under `L767`).
  3. **Immutable `id` overwrite via unvalidated spread (`ISO-API-05 FAIL_VULNERABILITY`):** `PUT /api/v1/iso42001/ai-systems/AI-SYS-3659` with body `{ id: 'HIJACKED-SYSTEM-ID', immutableTamperField: true }` returned **`HTTP 200`** and overwrote the stored system `id` to `'HIJACKED-SYSTEM-ID'`.
  4. **Cross-tenant static global supplier leak (`ISO-API-06 FAIL_STATIC_DATA_ONLY`):** `Tenant A` and `Tenant B` received identical static JSON on `GET /suppliers`.
  5. **Browser `localStorage` cross-tenant leak (`frontendServiceProbe` in `JSDOM`):** `src/services/iso42001Service.ts` wrote `'SKANDA-TEST-LEAK-SYS'` under non-tenant-keyed `'skanda_iso42001_systems'`, immediately leaking into a fresh tenant context, while hardcoded `getExecutiveSummary()` claimed `'Grade A+ (Audit Ready)'` (`92.4%`, `100%` SoA readiness).
  6. **Orphaned UI architecture (`Phase 0` verified):** `ComplianceWorkspace.tsx:510` mounts only `ISO42001EnterpriseHub.tsx` (`localStorage`-only), leaving `ISO42001DashboardModule`, `WorkbenchModule`, `ScopingModule`, and `ReportingModule` unmounted.

---

## 2. Detailed Functional & Security Test Results (`[FACT]`)

| Test ID | Scenario | Expected | Measured Result | Verdict |
|---|---|---|---|---|
| `ISO-API-01` | Unauthenticated `GET /api/v1/iso42001/overview` | `401` | `401` (`Unauthorized: Valid cryptographic Bearer token required...`) | `PASS` |
| `ISO-API-02` | Tenant auto-init (`GET /overview`) + `GET /soa` | `200`, `38` Annex A controls | `overview=200 (keys=success,data)`, `soa=200 count=38` | `PASS` |
| `ISO-API-03` | `POST /soa/update` boundary checks | Empty justification=`400`; `A.99.99`=`400/404`; valid=`200` | `empty=400`, `badCode=400`, `valid=200` | `PASS` |
| `ISO-API-04` | `POST /ai-sia` explicit vs implicit SoD self-approval | Reject both (`400/403/422`) | Explicit equal names=`422`, **omitted `approvedBy`=`201`** (self-approval bypass confirmed) | **`FAIL_VULNERABILITY` (P0)** |
| `ISO-API-05` | `PUT /ai-systems/:id` with `{ id: 'HIJACKED-SYSTEM-ID' }` | Ignore or reject `id` mutation | `create=201 (AI-SYS-3659)`, **`put=200, idOverwrittenToHijacked=true`** | **`FAIL_VULNERABILITY` (P1)** |
| `ISO-API-06` | `GET /suppliers` Tenant A vs Tenant B | Tenant-isolated mutable store | Identical static global JSON returned for Tenant A & Tenant B | **`FAIL_STATIC_DATA_ONLY` (P1)** |
| `ISO-API-07` | Multi-tenant RAM `Map` vs DB persistence | Persistent SQLite/PG tables | Single-process RAM `Map` isolated (`ramIsolated=true`), **`sqliteIsoTablesCount=0`** | **`FAIL_VOLATILE_RAM_ONLY` (P0)** |
| `ISO-UI-01` | `iso42001Service.ts` in `JSDOM` (`localStorage`) | Tenant-scoped keys; API-backed KPIs | Un-tenant-keyed `['skanda_iso42001_systems']`, `leakedAcrossTenantContexts=true`, hardcoded `'Grade A+ (Audit Ready)'` (`92.4`), `simulated: true` redteam | **`FAIL_VULNERABILITY` (P0)** |

---

## 3. ISO/IEC 42001 RBAC Matrix Summary (`7` Roles × `17` Endpoints = `119` Cells, `[FACT]`)

| Canonical Role (`server/rbac/permissions.ts`) | `2xx` Allowed | `403` Denied | Other `4xx` *(Non-AuthZ)* | `5xx` | Behaviour Assessment |
|---|---|---|---|---|---|
| `SUPER_ADMINISTRATOR` | `16` | `0` | `1` *(PUT `AI-SYS-001` `404` on unseeded RBAC tenant)* | `0` | Full access enforced |
| `CISO` | `16` | `0` | `1` | `0` | Full access enforced |
| `GRC_ADMINISTRATOR` | `16` | `0` | `1` | `0` | Full access enforced |
| `GRC_ANALYST` | `15` | `1` *(`POST /soa/update` missing `ai_soa.manage`)* | `1` | `0` | Analyst correctly blocked from mutating SoA, allowed AI-SIA & AI systems |
| `INTERNAL_AUDITOR` | `9` *(`GET`s)* | `8` *(all `POST/PUT` mutations)* | `0` | `0` | Strictly read-only enforced (`403`) |
| `EXTERNAL_AUDITOR` | `9` *(`GET`s)* | `8` *(all `POST/PUT` mutations)* | `0` | `0` | Strictly read-only enforced (`403`) |
| `EXECUTIVE_VIEWER` | `9` *(`GET`s)* | `8` *(all `POST/PUT` mutations)* | `0` | `0` | Strictly read-only enforced (`403`) |

---

## 4. Recommended Remediation Sequence (`[RECOMMENDATION]`)

1. **Create PostgreSQL/SQLite migrations** with tenant composite keys and `FORCE ROW LEVEL SECURITY` for all AIMS entities (`ai_systems`, `ai_sia_assessments`, `aims_soa_controls`, `aims_suppliers`, `aims_audits`, `aims_capa`).
2. **Fix `POST /ai-sia` SoD bypass (`ESC-AIA-P0-02`)** by enforcing `userId`-level non-self-approval before applying any fallback approver name, and **whitelist fields in `PUT /ai-systems/:id`** (never spread `req.body` over `id`/`tenantId`).
3. **Wire `ISO42001EnterpriseHub.tsx` to live APIs** (deleting `'skanda_iso42001_*'` `localStorage` fallback & hardcoded `'Grade A+'` scores), eliminate `AUTHENTIC_ANNEX_A_CONTROLS` vs `FULL_ISO42001_SOA_CONTROLS` split-brain defaults, and reconcile orphaned UI modules.
4. **Verify normative ISO/IEC 42001:2023 text (`PRQ-04`)** including correcting `iso42001Pack.ts` unverified Annex B (`B.7.2`, `B.9.3`) mappings.
