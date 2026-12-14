# Control Mapping Engine — Iteration 0: System Map and Baseline

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Branch | `ai-guardian/gate-3b` |
| Runtime for all evidence | Node **v22.23.5** (the machine default v26 cannot load `better-sqlite3`, ABI 147 vs 127) |
| Repository | `C:\Users\karthikeyan.j\Downloads\Skandha` |
| Prior work products | `docs/skanda-transformation/` (CTO mandate, Iteration 0–2 + cycle 1) |

## 1. Operating context (discovered)

| Field | Discovered value | Evidence |
|---|---|---|
| Frontend | React 19 + TypeScript, Vite 6, Tailwind 4, Recharts/D3, `motion` | `package.json` |
| Backend | Single Express 4 process, 31 router files, ~390 route declarations | `ls server/*Routes.ts`; `grep -hoE "[A-Za-z]+Router\.(get\|post…)\(" server/*.ts \| wc -l` → 390 |
| Database | JSON blob `data/grc_database.json` + SQLite `data/skanda.sqlite` + per-module JSON; PostgreSQL/MySQL adapters present but not connected | `/api/v1/health` → `"storageStrategy":"JSON_PERSISTENT"`; `.env` has no `PGUSER` |
| Design system | `Premium*` components, `src/styles` tokens, 5,393-line `index.css` | `ls src/components/common` |
| Identity | JWT HS256, roles from canonical RBAC, tenant from token (fixed in cycle 1); no MFA/SSO | `server/middleware/authMiddleware.ts` |
| AI provider | Google GenAI via `GEMINI_API_KEY`; policy/chat only; no mapping assistant | `server/geminiAiChatRoutes.ts` |
| Environments | Local only; no CI, no staging, no IaC | `ls -a .github` → none |

## 2. Where control mapping actually lives today

There are **four independent representations**, and they disagree:

| # | Artefact | Kind | Where | Used by |
|---|---|---|---|---|
| 1 | `requirements`, `global_control_definitions`, `tenant_control_implementations`, `evidence`, `evidence_assertions` | SQL schema (PostgreSQL/MySQL) | `server/db/migrations/001_canonical_schema.sql:134-301` | `canonicalGrcRoutes`, `apiV1Routes`, repositories |
| 2 | `cross_framework_mappings`, `governed_evidence_vault`, `evidence_qualification_evaluations`, `independent_framework_assessments` | SQL schema with RLS | `server/db/migrations/009_cross_framework_compliance_engine.sql:21-145` | `crossFrameworkComplianceRoutes` |
| 3 | `CrossFrameworkComplianceEngine` | In-memory, per-process, **seeded on first access** | `src/services/compliance/CrossFrameworkComplianceEngine.ts` (1,318 lines) | `server/crossFrameworkComplianceRoutes.ts:18` |
| 4 | `frameworkMappingData.ts` | Static client dataset with hand-typed equivalence mappings | `src/data/frameworkMappingData.ts` (1,070 lines) | `src/components/dashboard/FrameworkMappingWidget.tsx` |

Plus the SoA side: `server/services/SoAGovernanceEngine.ts` (629 lines) and `server/db/migrations/011_governance_foundation.sql:49` (`soa_baseline_controls`), and the UI mapping explorer `src/services/grc/MappingExplorerEngine.ts` (1,477 lines) which computes in the browser.

### Request path for the cross-framework feature (verified live)

```
GET /api/v1/cross-framework/dashboard
  → crossFrameworkRouter (authenticateTenant)
  → crossFrameworkComplianceEngine.getDashboardSummary(tenantId)
  → ensureTenantInitialized(tenantId) → seedTenantBaseline(tenantId, partition)   ← fabricated seed
  → returns "dataSource":"Persisted Sovereign Data Store (SQLite / PostgreSQL)","isLiveTenantData":true
```

Observed body excerpt for a normal tenant token (`tenant_skanda`), 2026-11-16:

```json
{"success":true,"data":{"tenantId":"tenant_skanda",
 "reportingPeriod":{"startDate":"2026-04-01T00:00:00.000Z","endDate":"2026-10-18T23:59:59.000Z"},
 "dataSource":"Persisted Sovereign Data Store (SQLite / PostgreSQL)","isLiveTenantData":true,
 "totalSharedEvidenceArtifacts":5,"totalEvidenceReuses":15,"evidenceReuseEfficiencyPercent":100,
 "estimatedAuditHoursSaved":160,"totalRequirementsAssessed":15,"supportedRequirementsCount":9,
 "frameworkSummaries":{"ISO_27001_2022":{"readinessPercent":80,...},"SOC_2_TYPE_2":{"readinessPercent":70,...}}}}
```

and `GET /api/v1/cross-framework/mappings` → `count: 15`, first record:

```json
{"id":"MAP-IAM-01-ISO","requirementId":"A.5.15","requirementTitle":"Access Control",
 "relationshipType":"FULL","provenance":"SKANDA Certified Mapping Registry v2.4",
 "verificationStatus":"VERIFIED","reviewer":{"name":"Sarah Chen", ...}}
```

Those 15 mappings, the 5 evidence artefacts and the 160 "audit hours saved" exist only because the engine's constructor seeded them.

## 3. Baseline measurements (observed)

| Check | Command | Result |
|---|---|---|
| Test suite | `npm test` | **exit 0** (all suites) — including `cross-framework-compliance-engine.test.ts`, which asserts the seeded numbers are > 0 |
| Type check | `tsc --noEmit` | **146 errors, exit 2** (unchanged baseline; 107 in two files) |
| Build | `npm run build` | **exit 0**, `dist` 32 MB |
| App | `tsx server.ts` on :3000 | **200** at `/`, `/signin`; auth enforced |
| New engine suite | `tsx tests/control-mapping/readiness-engine.test.ts` | **32/32 pass** (added in this iteration) |

## 4. Assumptions register

| ID | Assumption | Consequence if wrong |
|---|---|---|
| A-1 | The Canonical schema (001) is the intended long-term model, because it is the only one with a requirement→implementation→evidence→assertion chain | Migration target changes |
| A-2 | No customer has production data in `cross_framework_mappings` (the table is only exercised through the in-memory engine; no PostgreSQL instance is reachable) | A data migration would be needed before any schema change |
| A-3 | ISO/IEC text is **not** licensed to SKANDA (no licence record exists anywhere in the repo) | Requirement titles already stored inline (§5, CM-P1-07) would need removal |
| A-4 | The 15 seeded mappings are illustrative demo content, not an approved publisher crosswalk — no provenance document exists for "SKANDA Certified Mapping Registry v2.4" | If such a registry exists, its evidence must be produced before reuse |

## 5. Open questions

| ID | Question | Blocks |
|---|---|---|
| Q-1 | Is the Canonical schema (001) the target, or should mapping live in its own service-owned schema? | Migration design |
| Q-2 | Which framework content is licensed for tenant-visible text (none recorded)? | Library import, AI grounding |
| Q-3 | Does any customer hold mapping data that must be preserved (none found locally)? | Migration blast radius |
| Q-4 | Is the AI mapping assistant in scope for the first release, or after library integrity? | Sequencing |
