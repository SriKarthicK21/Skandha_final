# SKANDA Transformation — Cycle 1 Checkpoint Report

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Iteration | 3 (first implementation cycle) |
| Theme | Tenant boundary: authentication gate and tenant authority (P0) |
| Branch | `ai-guardian/gate-3b` (no `main` commits, nothing pushed) |

## 1. Goal and outcome

Close the two critical tenant-boundary defects found in the audit — a fail-open API authentication gate and client-supplied tenant authority across ten routers, including one process-global mutable "active tenant" and a cross-tenant snapshot overwrite. All four P0 defects are fixed or mitigated and verified by 15 new assertions plus live probes; the remaining P0 (shared-blob tenancy) is architectural and needs an owner decision. Nothing outside the tenant boundary was changed: no schema, no migration, no dependency, no UI.

## 2. Changes made

| Module | Change | Issue | Files |
|---|---|---|---|
| Platform auth | New pure policy `resolveApiAuthPolicy()`; production always enforces and refuses an opt-out; other environments enforce unless `SKANDA_ENFORCE_AUTH=0`; boot log states the reason | P0-01 | `server/lib/apiAuthPolicy.ts` (new), `server.ts` |
| Dashboard | Router-level `authenticateTenant`; tenant from token only; removed `x-tenant-id`/`?tenantId=`/`tenant_skanda` fallbacks; empty-state tenant no longer hard-coded | P0-02 | `server/dashboardRoutes.ts` |
| API v1 | Removed process-global `serverActiveContext`; `/context` reports the caller's own context; `/context/organization` requires a token, takes the actor from the token, refuses another tenant's organisation; `/health` returns `activeContext: null` anonymously; guard skips the health probe on both mount prefixes and the signed inbound webhook | P0-02, P0-03 | `server/apiV1Routes.ts` |
| Framework factory | Router-level auth; token-only tenant; no `tenant-default` | P0-02 | `server/frameworkFactoryRoutes.ts` |
| Governance foundation | Removed the development fallback to header/query/`tenant_skanda` (router already authenticated) | P0-02 | `server/governanceFoundationRoutes.ts` |
| Onboarding | Router-level auth; tenant and actor from token; no `tenant-default` | P0-02 | `server/onboardingRoutes.ts` |
| Discovery | Router-level auth; no `SKANDA-DEMO-ENTERPRISE` | P0-02 | `server/discoveryRoutes.ts` |
| Policy governance | Router-level auth; no demo-tenant fallback; spoof attempts are now refused by middleware instead of only logged | P0-02 | `server/policyGovernanceRoutes.ts` |
| Implementation | Owned-path guard (router is mounted at bare `/api/v1`); token-only tenant and actor; no `tenant_skanda` | P0-02 | `server/implementationRoutes.ts` |
| Cross-framework | Router-level auth; token-only tenant; no `tenant-acme-corp` | P0-02 | `server/crossFrameworkComplianceRoutes.ts` |
| Phase 12 | Owned-path guard; 11 query/body/header tenant resolutions replaced with token tenant; inbound webhook keeps signature verification but must now name its tenant explicitly (no `tenant-acme` default) | P0-02 | `server/phase12ApiRoutes.ts` |
| Persistence | `POST /api/persistence/save` refuses (409 `PERSISTENCE_TENANT_CONFLICT` + audit event) to overwrite a snapshot owned by another tenant; platform admins exempt | P0-04 | `server.ts` |
| Tests | New suite `tests/tenant-isolation/api-auth-policy.test.ts` (15 assertions); `test:tenant` script added to `package.json` and to the `test` chain | — | `tests/tenant-isolation/api-auth-policy.test.ts` (new), `package.json` |
| Docs | Iteration 0 baseline, Iteration 1 findings, Iteration 2 plan, this report, ADR-010 | — | `docs/skanda-transformation/**` |

Files touched: 10 routers + `server.ts` + `package.json` modified; `server/lib/apiAuthPolicy.ts` and `tests/tenant-isolation/api-auth-policy.test.ts` new; five documents under `docs/skanda-transformation/`.

No commit was created. The working tree already contained unrelated staged/unstaged changes from earlier work (including deleted tracked files); committing now would mix them. See §6.

## 3. Tests run (real output)

All commands executed with Node **v22.23.5** (`export PATH="$LOCALAPPDATA/node22/node-v22.23.5-win-x64:$PATH"`).

| Command | Result |
|---|---|
| `tsx tests/tenant-isolation/api-auth-policy.test.ts` | **15 / 15 pass**, exit 0 |
| `npm test` | **exit 0** — suites report 85/85 (ISO 42001), 15/15 (new), 20/20, 28/28, 31/31, 25/25, 13/13 assertions plus the remaining suites in their own formats; vitest 23/23 |
| `tsc --noEmit` | **146 errors, exit 2 — unchanged from baseline**; 0 errors in any touched file or in the new module |
| `npm run build` | **exit 0** (Vite + esbuild; `dist` 32 MB) |
| `npm audit --json` | 3 critical, 15 high, 5 moderate (toolchain; unchanged, P2-02) |

**Coverage delta:** not measurable — the repository has no coverage tooling (P2-03). New-code coverage is unmeasured and is not claimed.

### Live verification (server on :3000, restarted after the change)

| Probe | Before | After |
|---|---|---|
| `GET /api/v1/grc/evidence` | 200, `tenant_skanda` evidence | **401 AUTH_TOKEN_MISSING** |
| `GET /api/v1/dashboard/executive-metrics` | 200, `tenantId: tenant_skanda` | **401** |
| `GET /api/v1/canonical/programs` | 200, `tenant-acme-corp` | **401** |
| `GET /api/v1/context` | 200, global active tenant | **401** |
| `GET /api/v1/production/incidents?tenantId=tenant_skanda` | 200 | **401** |
| `GET /health`, `/api/v1/health`, `/api/v1/health/live`, `/api/v1/health/ready` | 200 | 200 (unchanged) |
| `POST /api/v1/auth/login` (bad credentials) | 401 | 401 (unchanged) |
| `POST /api/webhooks/incoming` (empty body) | 500 | 500 (unchanged; P2-01) |
| Authenticated (`tenant_skanda` token) `/api/v1/grc/evidence` | — | 200 with `tenant_skanda` |
| Authenticated (`tenant_b` token) `/api/v1/dashboard/executive-metrics` | — | 200 with `tenantId: "tenant_b"` |
| `tenant_b` token + `x-tenant-id: tenant_skanda` | — | **403 TENANT_SPOOFING_BLOCKED** |
| `tenant_b` `POST /api/persistence/save` | would have overwritten the blob | **409 PERSISTENCE_TENANT_CONFLICT**; blob unchanged (`tenantId=tenant_new_reg`, 14 tenants) |
| `tenant_b` `GET /api/persistence/load` | — | `{"found":false,"tenantScoped":true}` |

## 4. Newly discovered issues

| ID | Severity | Issue |
|---|---|---|
| P0-05 | P0 | The system of record is one application-filtered JSON blob; no database-level isolation on the deployed path (architectural, needs decision R-1) |
| P0-04 residual | P1 | `save` still accepts a whole-state payload from the client; a proper per-tenant snapshot API is required (Wave A5) |
| P1-08 | P1 | Organisation context is a dead feature — `state.organizations` is empty, so the switcher can never succeed |
| P2-01 | P2 | Malformed inbound webhook returns 500, not 400 |
| — | P3 | The v1 router, mounted at two prefixes, needed a suffix match for the health probe; recorded as an implementation note in ADR-010 rather than a defect |

## 5. Status table

| Item | Status |
|---|---|
| P0-01 fail-open gate | **Implemented and verified** |
| P0-02 client-supplied tenant (dashboard, api/v1 context, frameworks, governance) | **Implemented and verified** |
| P0-02 client-supplied tenant (onboarding, discovery, policy, implementation, cross-framework, phase-12) | **Implemented, not fully verified** — same middleware, no per-router HTTP assertion yet |
| P0-03 process-global active tenant | **Implemented and verified** (main paths); cross-tenant 403 branch **not fully verified** (no organisation rows exist) |
| P0-04 snapshot overwrite | **Implemented and verified** (mitigation) |
| P0-05 shared-blob tenancy | **Not implemented** — approval required |
| P1-01 AI Guardian capability | **Not implemented** (unchanged) |
| P1-02 fabricated drill-down records | **Partially implemented** (unchanged) |
| P1-03 unlabelled demo seed data | **Open** (unchanged) |
| P1-04 146 type errors | **Open** (unchanged, deliberately deferred to Wave B1) |
| P1-05 CI | **Not implemented** (unchanged) |
| P1-06 bundle weight | **Open** (unchanged) |
| P1-07 entitlement registry | **Not implemented** (unchanged) |

## 6. Decisions requiring your approval

| ID | Ask | Recommendation | Blast radius | Rollback |
|---|---|---|---|---|
| R-1 | Tenancy model for P0-05 (PostgreSQL + RLS vs per-tenant files) | PostgreSQL + RLS, as already designed and unit-tested at the SQL level | Every module; data migration | Dual-write for one release; blob kept read-only |
| R-2 | Restore or discard the 11 deleted tracked files in the working tree (including `README.md`, `LICENSE.txt`, `electron-builder.json`) | Restore them; packaging is currently impossible | Repository hygiene, packaging | Files are in git |
| R-3 | Commit strategy: the tree contains unrelated pre-existing staged changes | Approve a commit that stages **only** the cycle-1 files (10 routers, `server.ts`, `package.json`, the new policy module and test suite, and these documents) on this branch | None | `git reset` |

No approval is requested for anything already done: every cycle-1 change is code-only, additive, and revertible by removing the guard.

## 7. Readiness impact

| Criterion (max) | Before | After | Evidence |
|---|---|---|---|
| Security & tenant isolation (20) | 4 | **9** | Anonymous tenant reads eliminated (live probes); token-only authority in 10 routers; snapshot overwrite blocked. Deductions: shared-blob tenancy (P0-05), no per-route RBAC enforcement, no MFA/SSO, advisories open |
| Functional completeness (20) | 7 | 7 | No functional work this cycle |
| AI Guardian truthfulness & detection (15) | 2 | 2 | No capability exists; the demo surface is honestly labelled |
| Test coverage & quality (15) | 4 | 4 | +15 assertions, but no coverage measurement, no E2E, no CI |
| Data integrity & migration safety (10) | 3 | 3 | Overwrite guard helps; still a single mutable blob, no rollback-tested migrations |
| Performance & reliability (10) | 3 | 3 | Unchanged |
| UX & accessibility (5) | 2 | 2 | Unchanged; no axe run |
| Operability & docs (5) | 2 | 2 | New docs, still no CI/observability |
| **Total** | **27** | **32** | |

**Verdict: Not production-ready.** The hard gate applies — P0-05 is open, which caps the score at 60 regardless; the computed score of 32 is below that cap anyway.

## 8. Next iteration plan

1. **Wave A1/A2** — per-router 401 assertions for the six routers fixed without HTTP tests, and a two-tenant organisation fixture for the P0-03 refusal branch (1.5 d, no approval needed).
2. **Wave B1/B2** — fix the 146 type errors file by file (`PolicyDocxGenerator`, `MySqlGrcRepository`, then the 22 singles) and add CI that runs `tsc`, `npm test`, `npm run build` (4–5 d, no approval needed).
3. **Wave A3** — bring the tenancy decision (R-1) to you with the design comparison; C1 (AI Guardian schema) cannot start before it.
