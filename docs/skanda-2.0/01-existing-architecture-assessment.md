# 01 — Existing Architecture Assessment

| Field | Value |
|---|---|
| Programme | SKANDA 2.0 Transformation — Phase 1 |
| Version / date | 1.0 · 2026-11-13 |
| Baseline | Git `HEAD 8fdc701` **plus uncommitted working tree** (35 files modified, mainly `server/services/ztna/*`, `server.ts`, `server/db/sqliteManager.ts`, `EnterpriseAuditService.ts`). Findings reflect the working tree as inspected. |
| Method | Direct code reading, static analysis scripts, isolated test execution on a disposable Linux copy (no access to live data, no Gemini key). Prior SKANDA 2.0 documents were treated as unverified input; see §9 for corrections. |
| Evidence labels | **[V]** Verified in code/config · **[I]** Inferred (basis stated) · **[A]** Assumption (listed in doc 00 §6) |

---

## 1. Summary verdict

SKANDA contains a large amount of genuine GRC domain logic — authentic ISO/IEC 27001:2022 and ISO/IEC 42001:2023 catalogues, a persisted SoA governance engine, CAPA and management-review engines, a hash-chained audit ledger and a well-tested ZTNA module. However, **the application is architecturally a single-browser, demo-seeded prototype with a server attached, not yet a multi-tenant SaaS**:

1. The primary GRC records the user sees (tenants, users, risks, evidence, findings, audits) live in **React state seeded from hard-coded demo data and persisted to browser `localStorage`**, mirrored to **one global JSON file shared by all tenants** [V].
2. Server-side persistence is split across **SQLite, ~8 JSON files, ~107 module-level in-memory stores and a PostgreSQL "repository" that is a facade over the JSON store** [V].
3. Authentication is solid where enforced, but **MFA and SSO are simulated in the browser**, the global API gate is **off by default outside `NODE_ENV=production`**, and **tenant identity is still taken from client input on a majority of routers** [V].

The transformation is viable — most domain logic is reusable — but Phase 2 cannot safely start until a **Phase 1.5 "platform foundation" package** (single system of record, server-authoritative identity and tenancy) is completed. This is the central recommendation of Phase 1.

---

## 2. Runtime topology

```mermaid
flowchart LR
  subgraph Browser["Browser / Electron renderer"]
    SPA["React 19 SPA<br/>src/App.tsx (state-based router, 375 keys)"]
    CTX["GRCContext.tsx (6,069 lines)<br/>INITIAL_* demo seed + localStorage"]
    IDG["identityGatewayService.ts<br/>client-side personas, simulated MFA/SSO"]
  end
  subgraph Node["Single Node.js process — server.ts (7,262 lines)"]
    GATE["Global auth gate<br/>ON only if NODE_ENV=production or SKANDA_ENFORCE_AUTH=1"]
    INL["49 inline routes in server.ts<br/>(/api/ai/*, /api/persistence/*, /api/webhooks/*, /api/telemetry/*)"]
    RT["31 routers × dual mount (/api and /api/v1)"]
    MEM["~107 module-level in-memory Maps/arrays<br/>(risk OS, onboarding, discovery, journey, workflow…)"]
    SSE["SSE broadcast pool (all tenants)"]
    SCHED["setInterval schedulers (in-process)"]
  end
  subgraph Store["Persistence (data/)"]
    SQL[("skanda.sqlite — 30 inline tables<br/>(better-sqlite3 preferred, node:sqlite fallback)")]
    JSON[("JSON stores: grc_database.json (global blob),<br/>auth_store, policy_governance_store,<br/>live_monitoring_store, continuous_compliance_db,<br/>billing_entitlements …")]
    VAULT[("evidence_vault/&lt;tenantId&gt;/ files")]
  end
  PG[("PostgreSQL — optional; PostgresGrcRepository delegates to JSON")]
  GEM["Google Gemini API (@google/genai)"]
  SPA --> CTX
  CTX -- "fetch() without bearer (sync blob)" --> INL
  SPA -- "fetch() (210 calls / 55 files)" --> RT
  IDG -- "POST /api/v1/auth/login" --> GATE
  GATE --> RT
  RT --> MEM
  RT --> SQL
  RT --> JSON
  INL --> JSON
  RT --> VAULT
  RT -. "policy / questionnaire / live-monitoring only" .-> PG
  INL --> GEM
  RT --> GEM
  INL --> SSE
```

| Aspect | Observation | Label |
|---|---|---|
| Process model | One Express process serves API, Vite middleware (dev) or static `dist/` (prod), SSE, schedulers (`server.ts:7127-7249`). Horizontal scaling impossible while in-memory stores hold state. | [V] |
| Deployment targets | (a) Google AI Studio app (`metadata.json`, README), (b) Electron Windows desktop (`electron/main.ts`), (c) `npm start` Node server. No container, IaC or CI definitions found (`.github/`, Dockerfile, Helm, Terraform: **Not found in repository**; searched repo root). | [V] |
| Desktop hardening | Packaged Electron sets `NODE_ENV=production`, `SKANDA_ENFORCE_AUTH=1`; renderer uses `contextIsolation`, `sandbox`, no `nodeIntegration` (`electron/main.ts:102-112, 164, 208-210`). | [V] |

## 3. Technology stack (verified from `package.json` and code)

| Layer | Technology | Evidence |
|---|---|---|
| Frontend | React 19, Vite 6, Tailwind 4, `motion`, Recharts 3, D3 7, lucide-react, i18next | `package.json` |
| Routing | **No URL router.** `activeModule` state + `switch` in `src/App.tsx:636+` (375 `case` keys → 37 components, 23 `lazy()` imports) | `src/App.tsx` |
| State | `src/context/GRCContext.tsx` (6,069 lines) — god-context holding most domain data | [V] |
| Backend | Express 4.21, TypeScript run via `tsx` (dev) / esbuild bundle (prod) | `package.json` scripts |
| Database | SQLite via `better-sqlite3` (preferred) or `node:sqlite` (`server/db/sqliteManager.ts:5-22`); `pg` and `mysql2` drivers present | [V] |
| AI | `@google/genai`; model IDs in code: `gemini-2.0-flash`, `gemini-3.8-flash`, `gemini-3.5-flash`, `gemini-3.1-pro-preview`, `gemini-3.5-transcribe` | `server.ts`, `server/*Routes.ts` — model availability **[A]** |
| Documents | docx, jsPDF, pptxgenjs, html2canvas, jszip, resvg | `package.json` |
| Desktop | Electron 31, electron-builder 25 | `package.json` |
| Tests | 14 executable `tsx` suites (13 in `npm test`), no framework (no Jest/Vitest/Playwright config) | `tests/` |
| Not present | Three.js, ORM, migration runner for `server/db/migrations/*.sql`, OpenTelemetry/structured logger, job queue, object storage SDK, KMS SDK, malware-scanner client, vector DB | searched `package.json`, `server/` |

## 4. Layering assessment

| Layer | Expected | Actual | Label |
|---|---|---|---|
| Presentation | Thin components calling an API client | 566 components; 210 raw `fetch()` calls across 55 files; no shared API client; domain calculations in components (e.g. scores in `ComplianceOverview.tsx:81`) | [V] |
| Client state | Server cache (query layer) | `GRCContext` is a **system of record** seeded with `INITIAL_TENANTS/USERS/RISKS/EVIDENCE` (`src/data/initialData.ts:634-2860`) and persisted to `localStorage` | [V] |
| API | Versioned, authenticated, authorised | Dual-mounted (`/api` and `/api/v1`) for every router; 49 additional inline routes in `server.ts` | [V] |
| Domain services | Pure, tenant-scoped | Rich logic, but **80 server files import from `src/`** (server depends on frontend code, e.g. `canonicalGrcRoutes.ts:5` imports `src/services/canonical/WorkflowService`) | [V] |
| Persistence | One repository abstraction, one store | Five mechanisms (SQLite, JSON files, in-memory, browser storage, partial PostgreSQL) — see doc 09 | [V] |

## 5. Assessment of the 20 inspection areas

Status key: **Implemented** (production-credible) · **Partial** (works but material gaps) · **Stub** (UI/simulation without real backing) · **Not found**.

| # | Area | Status | Key evidence | Principal gaps |
|---|---|---|---|---|
| 1 | Architecture & topology | Partial | §2 | Single process, in-memory state, no IaC/CI |
| 2 | Frontend framework & routing | Partial | `App.tsx` 375 keys→37 components; `Sidebar.tsx` 115 entries | No URL routing/deep links; duplicate entries; 17 orphaned components |
| 3 | Backend layering & services | Partial | 49 services, 31 routers | Server imports `src/`; ~107 in-memory stores; 137 hard-coded demo tenant IDs in `server/` + `server.ts` |
| 4 | Database schema & migrations | Partial | 30 inline SQLite tables (`sqliteManager.ts:173-716`); 12 SQL files never executed | No migration runner; schema drift between SQL files and inline DDL; core tables empty (risks/controls/evidence = 0 rows in local DB) |
| 5 | API routes | Partial | ~600 handler registrations (≈594 router + 49 inline), each router dual-mounted | Tenant from client input on 15 routers; authz on ~6 routers — doc 10 |
| 6 | Authentication | Partial | JWT HS256 with `timingSafeEqual`, iss/aud/exp/nbf, session revocation (`authMiddleware.ts:123-200, 464`); scrypt + lockout (`AuthSessionService.ts:9-10, 76-110, 227-275`) | **MFA and SSO are client-side simulations** (`identityGatewayService.ts:379, 394, 494, 677-684`); sandbox personas when no admin provisioned; single bootstrap admin; no self-service registration endpoint |
| 7 | Authorisation / RBAC | Partial | 7 roles, 103 permissions (`server/rbac/permissions.ts:20-160`); `requirePermission`, SoD helpers | Three divergent role vocabularies (server ROLES, `authMiddleware` switch, frontend `UserRole` with 11 values); authz on ~6/31 routers; no Department Head/Employee roles; **no department ABAC (Not found)**; `PermissionGate.tsx` orphaned |
| 8 | Tenant isolation | Partial / **Critical defects** | Spoofing block (`authMiddleware.ts:496-516`); ZTNA & ISO 42001 fail-closed | Global persistence blob; tenant from body in evidence upload; shared default tenant buckets; SSE broadcast; unscoped workflow store — doc 12 |
| 9 | Framework engines & content | Partial | ISO 27001:2022 Annex A = 93 unique IDs (A.5 37 / A.6 8 / A.7 14 / A.8 34) [V]; ISO 42001:2023 = 38 `controlCode`s [V]; ISO 27701:2019 Annex A 31 + Annex B entries [V] | Other frameworks thin (requirement records: SOC 2 11, PCI DSS 8, NIST CSF 2.0 8, DPDP 6, ISO 42001 3 in `frameworkRequirementsMasterData.ts`); content in TS files, not tenant-versioned data; 27701 Annex B includes `B.8.3.2` — **flag for expert review** |
| 10 | Risk management | Partial | 5×5 L×I, residual ≤ inherent check, appetite (`EnterpriseRiskIntelligenceEngine.ts:473-488`) | Enterprise risk OS is **in-memory only** (7 Maps, lines 75-84); appetite stored under key `'GLOBAL'` (not per tenant); three separate risk stores |
| 11 | Control management | Partial | Catalogue + `controls` table; control testing service | Server `controls` table unused (0 rows); status lifecycle does not separate implemented / evidenced / effective |
| 12 | Statement of Applicability | Implemented (engine) / Partial (flow) | Persisted baselines, freeze, diff, dual-custody exclusion approvals (`SoAGovernanceEngine.ts`, tables `soa_*`) | Not gated on risk treatment; reachable before scope/risk work |
| 13 | Evidence management | Partial / **Critical defect** | SHA-256, extension allow-list, signed URLs (`SecureEvidenceService.ts`) | Tenant from body → path traversal (`canonicalGrcRoutes.ts:177`, `SecureEvidenceService.ts:199`); malware scan = EICAR substring only (lines 154-171); no DB record on upload; no expiry/review lifecycle server-side |
| 14 | Audit management | Partial | Internal audit UI, ISO 19011 sampling calculator, clean room service, CAPA RCA + effectiveness tables | Audits/findings stored in browser state; clean room service in-memory with fallback secret |
| 15 | Policy & procedure management | Partial | `PolicyGovernanceEngine.ts` (2,175 lines) + `PolicyRepository` (JSON or PostgreSQL) | Two generators (`AIPolicyGeneratorModule`, `automated_policy_generator`) + governance workspace; no authz on `policyGovernanceRoutes` |
| 16 | AI & RAG | Stub (RAG) / Partial (generation) | ~20 Gemini call sites; fallback heuristics | **No retrieval, embeddings or vector store (Not found)**; raw prompt interpolation; cache key not tenant-scoped; no AI audit log; no output review workflow — doc 11 |
| 17 | Reporting & dashboards | Partial / **misleading** | PDF/PPTX exporters; `CompliancePostureCalculator.ts` counts verified evidence | `ComplianceHealthService.ts:52-242` returns **hard-coded 96.4 % "Stage 1 & 2 Qualified"** for any tenant via `/api/v1/dashboard`; 63 hard-coded score literals across code; `Math.random()` in 83 component call sites |
| 18 | Subscription, billing, metering | Stub | `BillingEntitlementsService.ts` (JSON + Map) | Stripe webhook **unsigned** (`billingRoutes.ts:20-31`); entitlements **never enforced** (no caller outside billing routes); no usage metering |
| 19 | Workflow, tasks, approvals | Partial | `ImplementationOrchestrationService` stage gating (`:274-288`); policy dual sign-off; SoA dual custody | Universal workflow store in-memory, seeded, unscoped (`WorkflowService.ts:20-192`); approver identity from `x-user-name` header (`implementationRoutes.ts:17-19`) |
| 20 | Testing, CI/CD, secrets, observability | Partial | 14 suites, all passing (doc 14 §2) | `tsc --noEmit` **152 errors**; no CI; fallback secrets in 6 services; `EnterpriseSecretsManager` master key derived from a literal (`:58`); console logging only; rate limiting only on login |

## 6. Strengths to preserve

| Strength | Evidence | Why it matters for 2.0 |
|---|---|---|
| Durable, append-only, hash-chained audit ledger with UPDATE/DELETE-abort triggers and chain verification | `server/services/audit/DurableAuditLedger.ts:1-90`; `tests/platform-audit-ledger.test.ts` (5/5) | Foundation for rule 12/16 audit trails (AI actions, overrides) |
| JWT verification, session revocation, spoofing block | `authMiddleware.ts:174-200, 464, 496-516` | Correct pattern to generalise to every router |
| scrypt hashing, lockout, per-IP throttling | `AuthSessionService.ts` | Reusable for credential auth |
| SoA governance (freeze, diff, dual custody) | `SoAGovernanceEngine.ts`, `soa_*` tables | Directly reusable in roadmap step 7 |
| CAPA RCA/effectiveness, management review persisted | `CapaLifecycleEngine.ts`, `ManagementReviewEngine.ts` | Roadmap steps 12–13 |
| Stage-gated implementation journey (6 stages) | `ImplementationOrchestrationService.ts:274-288, 741-1160` | Seed for the dependency-aware roadmap generator |
| Discovery/onboarding engines (questions, templates, scope generation, approval) | `onboardingRoutes.ts` (31 handlers), `BusinessDiscoveryService.ts`, `OrganizationalDiscoveryEngine.ts` | Seed for the discovery engine (needs persistence) |
| ZTNA and ISO 42001 modules: fail-closed tenancy, permission checks, SoD, feature flags | `ztnaRoutes.ts:38, 84`; `iso42001Routes.ts:16-17` + 18 permission checks | Reference implementation for hardening other routers |
| Authentic control catalogues | ISO 27001 (93), ISO 42001 (38) verified by ID count | Credibility with experts and auditors |

## 7. Gaps and findings (severity-rated)

Full threat analysis is in doc 12. Consolidated list:

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | **Critical** | Global persistence blob: `/api/persistence/save` writes one file for all tenants with `tenantId` from body (default `tenant-acme`); `/load` returns the full blob (14 tenants, 6 users in local file) to any caller. Client calls carry no bearer. | `server.ts:659-729`; `GRCContext.tsx:1600-1661` |
| F-02 | **Critical** | Public webhook `/api/webhooks/incoming` accepts `UNSIGNED` and `MISMATCH`, takes the HMAC secret from the caller's own header/query, and `tenantId` from query/body; event marked `autoEvidenceGenerated` and broadcast to all SSE clients. | `server.ts:129, 1520-1590` |
| F-03 | **Critical** | Evidence upload takes `tenantId` from request body and joins it into a filesystem path → cross-tenant write and path traversal. | `canonicalGrcRoutes.ts:175-195`; `SecureEvidenceService.ts:199-211` |
| F-04 | **Critical** | MFA and SSO are browser-side simulations (fixed/any 6-digit code; SSO accepts `mockUserEmail`); sandbox personas accept any ≥4-char password when no server admin exists. | `identityGatewayService.ts:183-194, 379, 394-401, 494, 677-684` |
| F-05 | **Critical** | Tenant resolved from header/query/body with hard-coded defaults on 15 routers. In production the spoofing block rejects *mismatched* headers, but an **absent** header falls through to shared buckets (`tenant_skanda`, `tenant-acme`) → all tenants share e.g. one implementation journey. | `implementationRoutes.ts:13-15`; `continuousComplianceRoutes.ts` (16 occurrences); `phase12ApiRoutes.ts` (12) |
| F-06 | High | Global auth gate disabled unless `NODE_ENV=production` or `SKANDA_ENFORCE_AUTH=1`; local `.env` sets neither. ~20 routers have no own authentication. | `server.ts:147-165`; `.env` keys |
| F-07 | High | Authorisation present on ~6 of 31 routers; approver/actor identity read from `x-user-name` header or body → SoD and audit attribution forgeable. | doc 10 §2; `implementationRoutes.ts:17-19, 285-296` |
| F-08 | High | Hard-coded compliance scores served as tenant posture (96.4 %, "Stage 1 & 2 Qualified"). Violates operating rule 13. | `ComplianceHealthService.ts:52-242`; `dashboardRoutes.ts:71,106`; `server.ts:4621` |
| F-09 | High | Four sources of truth for risks/evidence/findings (browser, global JSON, SQLite, in-memory engines); several engines lose state on restart. | doc 09 §2 |
| F-10 | High | PostgreSQL path is a facade over JSON; auto-selected when SaaS tier ≠ FREE; SQL migrations never run; RLS never activated (`SET LOCAL` absent from code). | `PostgresGrcRepository.ts:60-162`; `GrcRepositoryFactory.ts:31` |
| F-11 | High | Cross-tenant data paths: SSE broadcast to all clients; workflow tasks GET returns all tenants; risk appetite under `'GLOBAL'`; AI response cache key omits tenant. | `server.ts:446-455, 1502-1508`; `canonicalGrcRoutes.ts:200-203`; `EnterpriseRiskIntelligenceEngine.ts:125, 458` |
| F-12 | High | Hard-coded fallback secrets (evidence URL signing, clean room, policy ACK, trust-centre NDA, CCM ledger); "KMS" master key derived from a literal string. | `SecureEvidenceService.ts:44`; `AuditorCleanRoomService.ts:60`; `PolicyAcknowledgementSecurityService.ts:43`; `trustCenterRoutes.ts:26`; `server.ts:417`; `EnterpriseSecretsManager.ts:58` |
| F-13 | High | Malware scanning is an EICAR substring check labelled "ClamAV Integration Ready". | `SecureEvidenceService.ts:154-171` |
| F-14 | High | Stripe webhook unsigned; entitlements never enforced. | `billingRoutes.ts:20-31` |
| F-15 | Medium | AI: no retrieval grounding, raw prompt interpolation, no AI audit log, no output approval state, unverified model IDs. | doc 11 §2 |
| F-16 | Medium | Misleading assurance labels: in-memory 200-entry "immutable ledger" signed with a literal HMAC and labelled `ED25519`; plaintext JSON labelled "Encrypted-at-Rest". | `server.ts:404-433, 704` |
| F-17 | Medium | Implementation journey auto-created with five hard-coded frameworks and named personas — auto-declares applicability. | `ImplementationOrchestrationService.ts:226-237, 751+` |
| F-18 | Medium | 152 TypeScript errors; no CI; `governance-foundation` suite not in `npm test`; few HTTP-level isolation tests outside ZTNA/ISO 42001. | `tsc` run; `package.json` |
| F-19 | Medium | CSP allows `unsafe-inline`/`unsafe-eval`; `X-Frame-Options` skipped; `frame-ancestors` includes `*.google.com`; 50 MB JSON body limit; SSE `Access-Control-Allow-Origin: *`. | `server.ts:92-112, 1507` |
| F-20 | Medium | Navigation fragmentation and mis-homed routes (support/contract keys render `RiskWorkspace`; `policy_governance`, `billing`, `sso_scim` render `CustomerSuccessCommandCentre`). | `App.tsx` switch — doc 03 |
| F-21 | Medium | Layering: 80 server files import frontend `src/`; 137 hard-coded demo tenant IDs in server code. | grep counts |
| F-22 | Low | `GrcRepositoryFactory` static `tenantContext` is **unused** (latent hazard only). | `GrcRepositoryFactory.ts:18, 46-65`; no callers |
| F-23 | Low | `getOrganizationById` lacks tenant filter but has no callers outside repositories (latent IDOR). | `SqliteGrcRepository.ts:173-174` |
| F-24 | Low | Repository hygiene: 619 MB `release/`, 233 MB `scratch/` (browser profiles) in working tree (git-ignored); working copy in a Downloads folder; `.env` holds live secrets (git-ignored, verified untracked). | `du`, `git check-ignore` |

## 8. Architectural direction (detail in docs 09–13)

1. **Server-authoritative system of record.** Retire the browser/global-blob persistence for regulated records; route all GRC entities through tenant-scoped repositories on one database. Browser keeps only UI preferences and a query cache.
2. **One tenancy primitive.** `req.tenantContext` from a verified token is the only tenant source; a request-scoped repository (AsyncLocalStorage) makes `tenantId` mandatory; PostgreSQL RLS as defence-in-depth.
3. **One identity path.** Server-side OIDC/SAML and TOTP/WebAuthn MFA; remove client persona/MFA simulation from production builds.
4. **One experience shell.** URL-based route registry with legacy-key redirects, ten destinations, mode-aware visibility (A/B/C) — configuration over the same engine.
5. **Honest metrics.** Every score computed from approved, validated records with a published formula; demo data isolated to an explicit demo tenant.

## 9. Corrections to prior SKANDA 2.0 documents

The earlier deliverables (archived in `docs/skanda-2.0/_superseded-gate1-2.1/`) contained statements not supported by the code. They are superseded by this set.

| Prior claim | Finding | Label |
|---|---|---|
| Three.js inflates the bundle | No `three` dependency in `package.json` | [V] |
| Gemini 1.5 Pro with Zero Data Retention | Code uses `gemini-2.0-flash` / `gemini-3.x` IDs; no ZDR configuration found | [V] |
| `node:sqlite` is the primary driver | `better-sqlite3` preferred in `auto` mode (`sqliteManager.ts:20-22`); tests fail without it | [V] |
| 11 canonical roles, 62 permissions | 7 roles, 103 permission constants (`permissions.ts:20-160`) | [V] |
| AI RAG retrieval requires `tenantId` | No retrieval, embedding or vector store exists | [V] |
| Static factory context is a Critical race | Field is never written by any caller — latent, Low (F-22) | [V] |
| Zero TypeScript compiler errors | 152 errors (`tsc --noEmit`) | [V] |
| 448 / 453 passing assertions | 409 assertions observed across 14 suites (counting differs; all pass) | [V] |
| Stripe webhook signature parsing | No signature verification present | [V] |
| Not identified previously | F-01, F-02, F-03 (path traversal), F-04, F-05 default buckets, F-08, F-10 facade | [V] |
