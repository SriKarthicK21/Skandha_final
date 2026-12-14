# SKANDA Transformation — Iteration 1: Findings Register

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Basis | Read-only audit of `ai-guardian/gate-3b` @ `0c54634` + working tree, plus live probes against `tsx server.ts` on :3000 |
| Scope covered | API authentication, tenant authority, persistence integrity, AI Guardian capability, scoring/mock data, type/build gates, tooling, UX surface inventory |
| Scope **not** covered this iteration | OWASP ASVS L2 walkthrough of every endpoint; DAST; accessibility scan; per-screen UI verification; PostgreSQL query plans (no reachable instance) |
| Status labels | Implemented and verified · Implemented, not fully verified · Partially implemented · Not implemented · Blocked by external integration |

Severity: **P0** critical security/data integrity · **P1** major functional failure · **P2** important UX/ops · **P3** enhancement.

---

## A. P0 — critical security and data integrity

### P0-01 — API authentication gate was fail-open

| Field | Value |
|---|---|
| Module | Platform auth (`server.ts`, `server/middleware/authMiddleware.ts`) |
| Description | The global API gate was enabled only when `NODE_ENV === 'production'`. Every other value — unset, `development`, `staging` — served every tenant-scoped endpoint to anonymous callers. The repository has **no CI and no record of a staging/production deployment**, so the shipped artefact's default posture was "no authentication". |
| Evidence (before) | Boot log line `[auth] Global API authentication gate: OFF (development)`; anonymous `GET /api/v1/grc/evidence` → 200 with `{"id":"EV-2026-001","tenantId":"tenant_skanda",…}`; `GET /api/v1/dashboard/executive-metrics` → 200 `tenantId: "tenant_skanda"`; `GET /api/v1/canonical/programs` → 200 `tenant-acme-corp`. Code: `server.ts:163-181` (baseline). |
| Root cause | Deny-by-default was inverted at configuration level: presence of a specific string was required to turn protection *on*, instead of an explicit opt-out being required to turn it *off*. |
| Affected components | Every router mounted without its own `authenticateTenant` (21 of 31 at baseline) |
| Impact | Complete cross-tenant read of GRC records, dashboards, frameworks and context by any unauthenticated caller in any non-`production`-labelled environment |
| Fix | `server/lib/apiAuthPolicy.ts` (new, pure function) + `server.ts` uses it. Production always enforces and refuses an opt-out; other environments enforce unless `SKANDA_ENFORCE_AUTH=0` is set explicitly, and warn loudly. |
| Tests | `tests/tenant-isolation/api-auth-policy.test.ts` tests 01–05 (5 assertions) |
| Validation | **Implemented and verified** — 15/15 assertions pass; live probes now 401; authenticated probes still 200 |
| ADR | `adr/ADR-010-fail-closed-api-auth.md` (supersedes the implicit default; related to D5 monitor-only, unrelated in scope) |

### P0-02 — Client-supplied tenant authority with hard-coded fallback tenants

| Field | Value |
|---|---|
| Module | Ten routers: dashboard, api/v1, framework factory, governance foundation, onboarding, discovery, policy governance, implementation, cross-framework, phase-12 |
| Description | Each router resolved the tenant from `x-tenant-id`, `?tenantId=` or a body field, falling back to a hard-coded tenant when none was supplied: `'tenant_skanda'`, `'tenant-acme'`, `'tenant-acme-corp'`, `'SKANDA-DEMO-ENTERPRISE'`, `'tenant-default'`. A caller could therefore choose whose data to read, and a caller that chose nothing read a shared demo tenant. |
| Evidence (before) | `server/dashboardRoutes.ts:38-42`; `server/apiV1Routes.ts:23-27`; `server/frameworkFactoryRoutes.ts:33-37`; `server/governanceFoundationRoutes.ts:25-40`; `server/onboardingRoutes.ts:20-25`; `server/discoveryRoutes.ts:21-23`; `server/policyGovernanceRoutes.ts:31-43`; `server/implementationRoutes.ts:15-20`; `server/crossFrameworkComplianceRoutes.ts:23-25`; `server/phase12ApiRoutes.ts:29,105,134,155,172,201,212,227,249,260,277,304` (`tenant-acme`, 12 sites) |
| Root cause | Two competing identity paths coexisted: the verified token (`req.tenantContext`) and a legacy header/query convention retained for "development". The legacy path had no environment guard in most routers. |
| Affected components | 10 routers, 390 route declarations shared across them |
| Impact | Tenant impersonation and cross-tenant write (onboarding state, policy governance, cross-framework mappings, connector sync) |
| Fix | All ten routers now mount `authenticateTenant` and take **tenant and actor from the token only**; hard-coded tenant literals removed. `phase12` and `implementation` routers are mounted at bare `/api/v1`, so their guard applies only to the path prefixes they own. The phase-12 inbound webhook stays on signature verification and must now name its tenant explicitly instead of defaulting to `tenant-acme`. |
| Tests | Same suite, tests 06–10 (dashboard 401/by-token/403-spoof, framework 401, governance 401) |
| Validation | **Implemented and verified** for dashboard, framework, governance, api/v1 context; **Implemented, not fully verified** for onboarding/discovery/policy/implementation/cross-framework/phase-12 — these have no HTTP assertion yet (they are guarded by the same middleware and the full suite passes, but no test exercises their 401 path) |
| Follow-up | Add per-router 401 assertions (cycle 2) |

### P0-03 — Process-global "active tenant" mutable by any caller

| Field | Value |
|---|---|
| Module | `server/apiV1Routes.ts` |
| Description | A module-level `serverActiveContext` held one tenant for the whole process. `POST /api/v1/context/organization` set it from a **body-supplied** `tenantId` with no authentication, and `resolveTenantId()`/`recordAuditEvent()` used it as the default tenant for any request that did not name one. One request could therefore change the tenant other requests were served from, and audit rows were attributed to it. |
| Evidence (before) | `server/apiV1Routes.ts:16-34` (global + fallbacks), `:613-641` (unauthenticated switch writing the global), `:87` (audit fallback), `:110-116` (`/health` disclosed `activeContext: {"activeTenantId":"tenant_skanda",…}`); live probe `GET /api/v1/context` → 200 with `tenant_skanda` |
| Root cause | Tenant session state was modelled as process state instead of request state. |
| Impact | Cross-tenant data mixing and forged audit attribution; a public probe disclosed the active tenant |
| Fix | Global removed. `/context` reports the caller's own token context; `/context/organization` requires a token, reads `requestedBy` from the token, refuses an organisation belonging to another tenant (403 `TENANT_MISMATCH_BLOCKED`), and no longer changes process state. `/health` returns `activeContext: null` for unauthenticated callers. |
| Tests | Same suite, tests 11–15 |
| Validation | **Implemented and verified** for the "no global, own tenant, 401/404" paths; the cross-tenant 403 branch is **implemented, not fully verified** — this deployment stores no organisations (`state.organizations` is `[]` in `data/grc_database.json`), so no foreign-tenant row exists to test against |

### P0-04 — Durable snapshot was last-writer-wins across tenants

| Field | Value |
|---|---|
| Module | `POST /api/persistence/save`, `GET /api/persistence/load` (`server.ts:671-800`) |
| Description | The system-of-record JSON blob is a **single file per data directory**. `save` writes the caller's `state` object wholesale and stamps `tenantId` with the caller's tenant. Any authenticated tenant could therefore replace every other tenant's records, and the previous owner's `load` would then return `found:false` (permanent data loss from that tenant's perspective). |
| Evidence (before) | Code path above; the live blob's owner is `tenantId: tenant_new_reg` while the running server's default tenant was `tenant_skanda` — proof the file has already been rewritten by more than one tenant. Authenticated `POST /api/persistence/save` with a `tenant_b` token succeeded (no conflict check existed). |
| Root cause | Multi-tenant SaaS deployed onto a single-tenant file store with no ownership check. Recorded as G-01 residual in the prior gate log; not previously fixed. |
| Impact | Cross-tenant data destruction and denial of service; audit trail loses the original ownership |
| Fix (mitigation, cycle 1) | `save` now reads the existing blob and returns **409 `PERSISTENCE_TENANT_CONFLICT`** (with an audit event) when the blob belongs to another tenant, unless the caller is a platform admin. |
| Validation | **Implemented and verified** — live: `tenant_b` save → 409; blob unchanged (`tenantId=tenant_new_reg`, 14 tenant records); `tenant_b` load → `{"found":false,"tenantScoped":true}` |
| Remaining (P0-05) | The store is still one file; the real fix is a tenancy decision, not a guard |

### P0-05 — System of record is an application-filtered shared blob (architectural)

| Field | Value |
|---|---|
| Module | Persistence layer (`server/repositories/*`, `server/apiV1Routes.ts`, `server/dashboardRoutes.ts`, `data/grc_database.json` 7.2 MB) |
| Description | Tenant confinement inside the blob is implemented **only in application code** (`filter(e => e.tenantId === tenantId)` in services). There is no row-level security on the deployed path; the SQLite file and the JSON blob are both readable by the process, and the only DB-level control that exists (PostgreSQL RLS SQL, `server/db/migrations/002_rls_policies.sql`) is **not active** because no PostgreSQL instance is reachable. |
| Evidence | `/api/v1/health` → `"storageStrategy":"JSON_PERSISTENT"`; `PGDATABASE`/`PGPORT` set but no `PGUSER`/`PGPASSWORD` in `.env`; prior gate log O-21 records both documented credentials failing with `28P01` |
| Root cause | Tenancy model never migrated from prototype (JSON) to the designed model (PostgreSQL + RLS, decision D1) |
| Impact | Any filter omission anywhere is a cross-tenant read; no defence in depth |
| Status | **Not implemented** — requires an architectural decision and schema/data migration (**approval required**, blast radius: every module, rollback: keep dual-write + snapshot) |
| Recommendation | Do not attempt before Q-2 is answered and a PostgreSQL instance exists |

---

## B. P1 — major functional gaps

### P1-01 — AI Guardian has no capability behind it

| Field | Value |
|---|---|
| Module | AI Guardian (strategic differentiator) |
| Description | No AI Guardian screens, routes, tables, connectors, incidents, detections, policies, exceptions or audit chain exist. Searches: `find src -iname '*guardian*'` → 10 matches, all locale files plus `AiGrcIntelligencePanel.tsx`; `grep -rl "aig_" src server` → 2 files, both guards; `grep -rn "ai-guardian" server` → 1 hit (a forbidden-key list). `server/connectors/` has no AI, CASB, DLP, DNS or EDR connector. |
| Evidence | §2.4 of the baseline report; `server/lib/persistenceKeyGuard.ts:12`; `server/connectors/{ITelemetryConnector,TelemetryConnectors,GitHubMonitoringConnector}.ts` |
| Impact | The mandated differentiator is absent. Coverage statement is unambiguous: **0 OBSERVED, 0 INFERRED, 100% UNMONITORED**. |
| Status | **Not implemented** |
| Note | What exists is honest: the GenAI Sentinel screen is demo-gated (`src/components/layout/Sidebar.tsx:120`) and its verdicts read "Would be flagged (demo)" (`…/FEATGenAIRiskSentinel.tsx:91-93`). No "blocked" claim is made. |

### P1-02 — Fabricated compliance records rendered in a production screen

| Field | Value |
|---|---|
| Module | Compliance score drill-down / data lineage |
| Description | A hard-coded array renders a control as `status: 'Failed'` with finding `NC-2026-006 Overdue Access Review`, risk `R-221 Unauthorized IAM Escalation`, owner `Vikram Patel (IAM Lead)` and remediation `REM-402`, as if these were tenant records. |
| Evidence | `src/components/compliance/ComplianceScoreDrillDownModal.tsx:131`; `src/components/compliance/EnterpriseDataLineageModal.tsx:105,155-156` |
| Impact | A customer can be shown a non-existent failing control and a non-existent finding/owner; directly contradicts the "no fabricated records" non-negotiable |
| Status | **Partially implemented** (screen works, data is fabricated) — not yet fixed: it needs a real data source, which is a module design change |
| Severity rationale | P1: wrong information presented as tenant data, not a security breach |

### P1-03 — Demo seed data indistinguishable from tenant data

| Field | Value |
|---|---|
| Module | `src/data/initialData.ts` (49 files under `src/data`), ISO 42001 hub |
| Description | Seed tenants/risks/controls/evidence are imported into the running client state and into services (`src/context/GRCContext.tsx:100`, `src/services/auth/identityGatewayService.ts:35`, `src/services/risk/riskIntelligenceService.ts:11`, five modules import `MASTER_ISO27001_CONTROLS`). Records carry no `sample`/`simulated` marker, so computed scores (e.g. ISO 42001 `readinessScore: 100` for the demo tenant, prior log O-17) are presented as measured. |
| Evidence | importers above; prior gate log O-17 records readiness 100 from 38 seeded `Implemented` SoA controls |
| Impact | Overstated readiness shown to customers |
| Status | **Open** — carried from O-17; needs a data-model decision (add a `sample` flag) |

### P1-04 — TypeScript gate is failing (146 errors)

| Field | Value |
|---|---|
| Module | Build quality |
| Description | `tsc --noEmit` exits 2 with 146 errors. 107 of them are in two files: `server/services/PolicyDocxGenerator.ts` (64) and `server/repositories/MySqlGrcRepository.ts` (43). Real defects hide among them, e.g. `src/utils/policyLifecycleUtils.ts:194` (undefined shorthand property), `src/main.tsx:9` (import with `.tsx` extension), `src/context/GRCContext.tsx:2601` (`implementationStatus: 'Not Implemented'` not in the union), `src/data/initialData.ts:722,772` (missing required tenant fields). |
| Evidence | `tsc --noEmit` → 146 error lines; per-file counts in baseline report §3.1 |
| Impact | The `lint` script is not a gate; type regressions accumulate silently. Two of the errors are shipping-visible (`AIPolicyGeneratorModule.tsx:471,480` treat a `string[]` as a `string`). |
| Status | **Open** — not fixed in cycle 1 (deliberately: 107 fixes in two files is a separate, mechanical cycle with its own regression risk) |

### P1-05 — No CI pipeline or automated gate

| Field | Value |
|---|---|
| Evidence | `ls -a .github` → "NO .github"; no `azure-pipelines.yml`, `Dockerfile`, `gitlab-ci.yml` |
| Impact | Nothing enforces the test suite, the type check, the build or the dependency audit; the failing `tsc` above is the direct consequence |
| Status | **Not implemented** |

### P1-06 — Bundle and route weight

| Field | Value |
|---|---|
| Evidence | Build log: `ComplianceWorkspace` 3,123.07 kB (689.74 gzip), `index` 2,321.72 kB (633.54 gzip), `CommandCenterDashboard` 1,313.15 kB, `SkandaIntelligenceWorkspace` 1,233.29 kB, CSS 870.12 kB; Vite emits the >2000 kB warning |
| Impact | Time-to-interactive risk on mid-range hardware; one workspace dominates |
| Status | **Open** (P2 candidate; needs a measurement before a fix) |

### P1-07 — No entitlement/module registry (Phase 4 requirement)

| Field | Value |
|---|---|
| Description | Navigation is a static array (`src/navigation/navConfig.ts`, 10 destinations, 60 links) rendered for every tenant; entitlement data exists only as numbers in admin dashboards (`saasProfile.entitlements`) and does not gate modules. The four mandated customer profiles (ISO 27001 only; +27701; 42001 only; all four) cannot be expressed. |
| Evidence | `src/navigation/navConfig.ts:60-240`; `grep -rn "MODULE_REGISTRY\|moduleRegistry" src` → no registry; entitlements only at `src/components/admin/*` |
| Status | **Not implemented** |

### P1-08 — Organisation context is a dead feature

| Field | Value |
|---|---|
| Evidence | `data/grc_database.json` → `state.organizations` is `[]`; authenticated `POST /api/v1/context/organization` with any id → 404; `GET /api/v1/health` previously advertised `activeOrgId: "org_skanda_operations"` |
| Impact | The org switcher cannot succeed for any user; the health payload advertised an organisation that does not exist |
| Status | **Partially implemented** (endpoint exists, no data, no UI path verified) |

---

## C. P2 — operational and UX

| ID | Module | Description | Evidence | Status |
|---|---|---|---|---|
| P2-01 | Webhooks | Malformed inbound webhook body returns **500** instead of 400 | live `POST /api/webhooks/incoming -d '{}'` → 500 | Open |
| P2-02 | Dependencies | 23 advisories (3 critical: `tar`, `tinypool`, `vitest`; 15 high incl. `electron`, `electron-builder`, `node-gyp`, `pptxgenjs`) | `npm audit --json` → `{critical:3, high:15, moderate:5}` | Open |
| P2-03 | Quality tooling | No coverage, E2E, accessibility, load or SAST tooling; no CI to run them | `grep -c "playwright\|axe-core\|k6\|@axe" package.json` → 0 | Open |
| P2-04 | Observability | No structured request logging/trace IDs, no metrics endpoint, no SLOs; errors logged as free text (e.g. `console.error('[Dashboard API] Error reading GRC database:', err)`) | `server/dashboardRoutes.ts:22-24` | Open |
| P2-05 | Public health payload | `/api/v1/health` (anonymous, allowlisted) returns `dataStats` with platform-wide counts (`tenantCount: 14`, `riskCount: 16`, `controlCount: 93`) and a checksum prefix | live probe body | Open (P3 boundary: aggregate, no names) |
| P2-06 | Dark/light parity | No verification evidence for either theme on any screen; 5,393-line hand-written stylesheet with 467 `dark` occurrences and no token-level parity test | `wc -l src/index.css`; `grep -c dark` | Suspected → requires visual verification |

## D. P3 — enhancements

| ID | Description |
|---|---|
| P3-01 | 375 UI route keys map to 570 components through one 1,536-line switch in `src/App.tsx`; no lazy boundary per destination |
| P3-02 | `server.ts` is 7,351 lines and bundles 4.7 MB; routing, AI calls and business logic share one file |
| P3-03 | `docs/` has ~40 overlapping reports from earlier engagements; no single index |

---

## E. Status summary

| Label | Count | Items |
|---|---|---|
| Implemented and verified | 4 | P0-01, P0-02 (4 of 10 routers), P0-03 (main paths), P0-04 (mitigation) |
| Implemented, not fully verified | 2 | P0-02 (6 routers without HTTP assertions), P0-03 (cross-tenant 403 branch) |
| Partially implemented | 3 | P1-02, P1-08, P2-06 |
| Not implemented | 5 | P0-05, P1-01, P1-05, P1-07, P2-03 |
| Blocked by external integration | 0 (P0-05 and Q-3 are blocked on owner decisions, not integrations) | — |

Open P0 items after cycle 1: **P0-05 only** (architectural tenancy). Per the mandate's hard gate this caps readiness at 60 and the verdict at "Not production-ready".
