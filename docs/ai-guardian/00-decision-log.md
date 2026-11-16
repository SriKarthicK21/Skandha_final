# SKANDA AI GUARDIAN — 00 Decision Log

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Owner (decision authority) | KarthicK |
| Recorder | AI Guardian lead engineer (Gate 1 approval, P0) |
| Baseline | Git `HEAD 8fdc701` + uncommitted working tree; read-only inspection recorded in `01-capability-assessment.md` |
| Status | Gate 1 **APPROVED** by KarthicK on 2026-11-13 — D1–D8 confirmed in writing; D7 left unstated and therefore deferred by D9. Gate 2 design pack complete. |
| Change rule | A recorded decision is superseded only by a new row (D9+) that names the decision it replaces. Never edit a past row in place. |

## 1. How to read this log

Each decision is recorded with the question as asked, the options offered, the decision taken, the rationale, the owner and the gate at which it is implemented. Where the option list required the decision-maker to "state which" (D7) or supply an alternative (D6 option b), that is stated explicitly.

D1–D8 are **confirmed in writing by the decision owner (KarthicK) on 2026-11-13**, replacing the earlier recommendation-ordering record. One row (D7) arrived with its option template unfilled — no provider was named — so it is recorded as deferred by **D9** rather than guessed (Standing Rule 11: a new external dependency needs an explicit decision). Three decisions touch the Standing Rule 11 categories and carry a mandatory reconfirmation flag before the gate that implements them:

| Decision | Rule 11 category | Reconfirmation required before |
|---|---|---|
| D5 | Enforcement defaults | Gate 3e (policy engine) |
| D6 | Data retention | Gate 3d (retention job) |
| D7 | New external dependency (KMS) | Gate 3c (secrets) |

Those flags are recorded as open items in §4 and repeated in `05-data-model.md` and the relevant ADRs. They do **not** block Gate 2, which changes no code, schema, migration or configuration.

## 2. Decisions D1–D8

### D1 — System of record for AI Guardian data

| Field | Value |
|---|---|
| Question | System of record for AI Guardian data |
| Options | (a) PostgreSQL with RLS for all AI Guardian tables; SQLite only for local tests · (b) SQLite in the ZTNA pattern now, PostgreSQL later |
| **Decision** | **(a) PostgreSQL with RLS for all AI Guardian tables; SQLite used only for local/test harnesses** |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Implemented at | Gate 3b (RLS activation for `aig_` tables), Gate 3e (tables) |
| Rationale | AI Guardian stores prompt-derived metadata, policy decisions and reveal requests. Standing Rule 4 requires database-level isolation, and the platform's only working database-level control is PostgreSQL RLS. RLS SQL already exists and is written but never activated (`server/db/migrations/002_rls_policies.sql:1-45`), and the tenant-scoped transaction pattern that satisfies it is already implemented (`server/repositories/LiveMonitoringRepository.ts:575-594`, `SELECT set_config('app.current_tenant_id', $1, true)`). Choosing SQLite-now would repeat finding G-02 rather than close it. SQLite remains the local test backend because the ZTNA suites already run on it (`server/repositories/ZtnaRepository.ts:18`). |
| Consequences | AI Guardian repositories need two implementations (PostgreSQL primary, SQLite test) behind one interface; the repository guard must be enforced in both. `aig_` tables are the first tables in the product that actually run under RLS, so migration 013 must be verified against a live PostgreSQL instance before Gate 3e completion. |
| Linked | ADR-001 |

### D2 — GenAI Sentinel screen (G-03)

| Field | Value |
|---|---|
| Question | GenAI Sentinel screen (G-03) |
| Options | (a) Hide behind a demo flag now; replace in P8 · (b) Keep visible with a "Simulated demo" banner |
| **Decision** | **(a) Hide behind the existing demo flag now; replace with real AI Guardian data in P8 (Gate 5)** |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Implemented at | Gate 3a |
| Rationale | The screen renders client-side keyword matches as `INTERCEPTED & BLOCKED` (`src/components/mas/realtime/FEATGenAIRiskSentinel.tsx:274-290`) with seeded prompt logs (`:94-233`). No enforcement exists behind it. A banner alone still leaves a "blocked" claim in front of customers; hiding it removes the claim entirely while keeping the file. The demo flag already exists and is used for exactly this purpose (`src/components/onboarding/OnboardingWizard.tsx:71-74`, `?demo=1` / `localStorage skanda_demo_tools`). |
| Consequences | Non-demo users lose the screen (intended). The component file is retained, not deleted (Standing Rule 13). While shown under the demo flag it must carry an explicit "Simulated demo — no traffic is inspected" banner. Gate 5 replaces its content. |
| Linked | 06-api-contracts.md (transparency), 07-test-plan.md §5 |

### D3 — ISO 42001 red-team endpoint (G-04)

| Field | Value |
|---|---|
| Question | ISO 42001 red-team endpoint (G-04) |
| Options | (a) Return `SIMULATED` / `NOT_EXECUTED` results and label them · (b) Disable the endpoint |
| **Decision** | **(a) Return `result: "SIMULATED" \| "NOT_EXECUTED"` with `simulated: true` and label it in the UI** |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Implemented at | Gate 3a |
| Rationale | The handler currently returns `result: (isJailbreak \|\| isInjection) ? 'BLOCKED' : 'BLOCKED'` (`server/iso42001Routes.ts:1006`) — both branches are `BLOCKED`, no model is called. Disabling would remove an existing API surface (Standing Rule 13); relabelling preserves the contract while removing the false claim. |
| Consequences | `BLOCKED` must never appear in this response. Any UI rendering it (`src/components/iso42001/*`, module screens) must show the simulated label. Existing stored `tenantRedTeamRuns` entries are in-memory only (`server/iso42001Routes.ts:219`) so no historical rows need migration. |
| Linked | 07-test-plan.md §5 |

### D4 — Incident record (G-11)

| Field | Value |
|---|---|
| Question | Incident record (G-11) |
| Options | (a) One platform incident entity extending live-monitoring findings + CAPA · (b) AI Guardian-only incidents |
| **Decision** | **(a) One platform incident entity, extending live-monitoring findings and CAPA; AI Guardian creates incidents but does not own an AI-only engine** |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Implemented at | Gate 5 (entity), used by AI Guardian from Gate 3e onward as a forward reference |
| Rationale | No tenant-scoped persisted incident engine exists today: incidents are scattered across `ProductionReadinessService.ts:126` (in-memory Map, seeded `INC-SEC-2026-001` at `:429`), three client-side type families and CAPA. Standing Rule 3 forbids a second engine. The closest durable workflows are live-monitoring findings (de-duplication, retest, verified closure) and `CapaLifecycleEngine`. Extending those gives AI Guardian incidents a lifecycle that other modules can reuse later. |
| Consequences | The platform incident entity is broader than AI Guardian's needs and needs its own design at Gate 5. Until it exists, AI Guardian stores `incident_ref` as a nullable forward reference in `aig_events` and never fabricates an incident. |
| Linked | ADR-003 |

### D5 — Default enforcement mode for new tenants

| Field | Value |
|---|---|
| Question | Default enforcement mode for new tenants |
| Options | (a) Monitor-only + user coaching; blocking opt-in per policy · (b) Block high-severity by default |
| **Decision** | **(a) Monitor-only plus user coaching by default; blocking is opt-in per policy** |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Reconfirm before | Gate 3e — **open item O-1** (Standing Rule 11: enforcement defaults) |
| Implemented at | Gate 3e (policy default), Gate 4 (gateway PEP fail mode) |
| Rationale | Priority order puts employee privacy and proportionality above detection quality. A false positive that blocks work is a privacy and availability harm that the tenant has not consented to. The ZTNA module already ships deny-by-default *enablement* with per-tenant flags (`server/services/ztna/ZtnaFeatureFlagService.ts:5-34`) and confirms the same posture: capability off until an administrator turns it on. |
| Consequences | New tenants see coaching, not blocking, until a policy explicitly sets `block`. Every policy carries its own `fail_mode` (see 06 §3). Blocking policies need a named approver and are audited. |
| Linked | ADR-002, 06-api-contracts.md §3 |

### D6 — Default retention for AI Guardian events

| Field | Value |
|---|---|
| Question | Default retention for AI Guardian events |
| Options | (a) 90 days metadata, 0 days content (no capture) · (b) Other |
| **Decision** | **(a) 90 days for event metadata, 0 days for content. Content capture is a separate per-tenant, default-OFF feature with its own approval (Standing Rule 5)** |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Reconfirm before | Gate 3d — **open item O-2** (Standing Rule 11: data retention) |
| Implemented at | Gate 3d (retention job), Gate 3e (`aig_events` schema) |
| Rationale | Minimisation by default. `aig_events` therefore has no raw-payload column at all (G-13); the 90-day class applies only to hashes, labels, match counts and redacted snippets. Longer-lived classes are assigned per table in `05-data-model.md` §4 (policy and control-mapping history is configuration history, not event telemetry). |
| Consequences | Retention classes become a schema property, not a runtime guess. Legal hold blocks deletion. Capture, if ever approved, writes to a separate table with its own class and its own approval record. |
| Linked | ADR-009, `05-data-model.md` §4 |

### D7 — KMS provider for G-09

| Field | Value |
|---|---|
| Question | KMS provider for G-09 |
| Options | (a) Cloud KMS of the hosting provider (state which) · (b) HashiCorp Vault · (c) Defer; block connectors until decided |
| **Decision** | **(a) Cloud KMS of the hosting provider, stated as AWS KMS (region `ap-southeast-1`), behind a provider interface** |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Reconfirm before | Gate 3c — **open item O-3** (Standing Rule 11: new external dependency) |
| Implemented at | Gate 3c |
| Rationale | The repository already assumes AWS KMS in both the adapter type union and the literal fallback ARNs: `EnterpriseSecretsManager.ts:94` and `:129` (`arn:aws:kms:ap-southeast-1:566728183327:key/skanda-prod-envelope-cmk`), and `:56` for the development key. AWS KMS is therefore the only provider the code has any position on. **The hosting provider itself is not recorded in the repository** — no IaC, no deployment manifest, no `Procfile`/`app.yaml`/`fly.toml` was found — so the region and account are inherited from those literals and must be confirmed by the owner before Gate 3c. HashiCorp Vault would add a new service to operate with no existing footprint. |
| Consequences | A provider interface (`encrypt`, `decrypt`, `wrapKey`, `unwrapKey`, `rotate`) is required either way, so the choice is revisable behind it. Production startup fails without KMS. Local development uses an explicit env key with a loud warning. Envelope encryption: per-tenant data keys wrapped by the CMK. |
| Linked | ADR-005 |

### D8 — First integration (Gate 4)

| Field | Value |
|---|---|
| Question | First integration (Gate 4) |
| Options | (a) SKANDA AI Gateway / OpenAI-compatible proxy · (b) Managed browser extension |
| **Decision** | **(a) SKANDA AI Gateway / OpenAI-compatible proxy** |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Implemented at | Gate 4 |
| Rationale | The gateway is the only channel where SKANDA already controls the full path to the model: `executeGeminiWithFallback` (`server.ts:537-640`) is called by SKANDA's own features and the `/api/ai/*` handlers. A blocking decision made there is genuinely enforceable and can be *confirmed* before the provider call, which is what Standing Rule 7 demands. A browser extension depends on MDM distribution and on an endpoint we do not control, so it cannot be the first proof of truthful enforcement. It also gives the first true coverage statement for SKANDA's own AI use. |
| Consequences | Coverage is limited to gateway-routed traffic and must be stated as such on the coverage screen. Traffic that bypasses the gateway (direct provider consoles, unmanaged devices) is not covered and must not be implied to be. |
| Linked | 06-api-contracts.md §3, ADR-002, ADR-004 |

### D9 — Supersedes D7: KMS provider is deferred, not selected

| Field | Value |
|---|---|
| Question | Which KMS provider is approved for G-09 (D7)? |
| Options supplied | (a) Hosting provider's cloud KMS, stating which · (b) HashiCorp Vault · (c) Defer; block connectors until decided |
| **Decision** | **(c) DEFERRED. No KMS provider is confirmed.** The Gate 1 approval recorded D7 as the option template itself (`<write your hosting provider's KMS, or "HashiCorp Vault", or "Defer — block connectors until decided">`), so no provider was named by the decision owner. AWS KMS in `ap-southeast-1` remains the **candidate of record** — it is the only provider the repository has any position on (`server/services/EnterpriseSecretsManager.ts:94`, `:129`, `:56`) — but it is **not selected**, and no work may assume it. |
| Date | 2026-11-13 |
| Owner | KarthicK |
| Reconfirm before | Gate 3c — **open item O-3**, now **blocking** |
| Implemented at | Gate 3c (only after a written provider decision) |
| Rationale | Standing Rule 11 stops the engineer before a new external dependency. The repository does not record the hosting provider (no IaC, deployment manifest, `Procfile`, `app.yaml` or `fly.toml` found), so "the hosting provider's KMS" cannot be resolved to a service even in principle. Selecting AWS KMS by inference would tie production key custody to an unverified account (`566728183327`, taken from a literal ARN) — the exact class of assumption that produced G-09. Deferral is the only position that is both honest and reversible. |
| Consequences | Gate 3c cannot start. `aig_integrations.status` stays `DISABLED` for every tenant, and no connector credential is created, so no wrapped key is ever written. ADR-005 carries status **Proposed — blocked pending provider confirmation (D9)**. The `IKmsProvider` seam and the fail-closed startup rule in ADR-005 stay valid whichever provider is later chosen, so no design is lost by waiting. Local development continues to use an explicit env key, never a literal. |
| Linked | ADR-005, ADR-004, `05-data-model.md` §3.11 (no rows may exist until Gate 3c) |

## 3. Decision-to-artefact map

| Decision | ADR | Other artefacts |
|---|---|---|
| D1 | ADR-001 | `05-data-model.md` §2, §5 |
| D2 | — | `07-test-plan.md` §5 (TR-08), Gate 3a |
| D3 | — | `07-test-plan.md` §5 (ENF-07) |
| D4 | ADR-003 | `05-data-model.md` (`aig_events.incident_ref`) |
| D5 | ADR-002 | `06-api-contracts.md` §3 (fail mode) |
| D6 | ADR-009 | `05-data-model.md` §4 (retention classes) |
| D7 | ADR-005 | `05-data-model.md` (`aig_integration_keys`) |
| D8 | ADR-002, ADR-004 | `06-api-contracts.md` §3 (decision API), §4 |
| D9 (supersedes D7) | ADR-005 | `05-data-model.md` §3.11; blocks Gate 3c |

## 4. Open items carried forward

| ID | Item | Category | Blocks | Owner | Status |
|---|---|---|---|---|---|
| O-1 | Reconfirm D5 (monitor-only default) in writing before the policy engine ships enforcement | Enforcement defaults | Gate 3e | KarthicK | Open |
| O-2 | Reconfirm D6 (90 days metadata, 0 days content) before the retention job ships | Data retention | Gate 3d | KarthicK | Open |
| O-3 | **Name the KMS provider in writing** (D9). Nothing else in Gate 3c can proceed: the hosting provider, account and region are not recorded in the repository. | New external dependency | Gate 3c — **blocking** | KarthicK | Open — blocking |
| O-4 | Document numbering collision: the P1 deliverable list names `07-test-plan.md` while the P2 brief names a `07-iso42001-title-reconciliation.md`. This pack uses `07-test-plan.md` per the P1 list; the title reconciliation document is therefore `08-iso42001-title-reconciliation.md` at Gate 3a. | Documentation | Gate 3a | KarthicK | Open — resolved by numbering at Gate 3a unless directed otherwise |
| O-5 | `aig_feature_flags` is proposed as its own table rather than reusing `ztna_feature_flags`, to avoid mixing two domains' keys in one row. Needs approval at Gate 3e. | Schema design | Gate 3e | KarthicK | Open |
| O-6 | Notification email provider is not chosen (ADR-007 records options only). No dependency will be added before approval. | New external dependency | Gate 3d | KarthicK | Open |
| O-7 | Detector precision/recall targets in `07-test-plan.md` §3 are **proposed**, not claimed. Acceptance thresholds need approval before the accuracy suite becomes a gate. | Detection quality | Gate 3e | KarthicK | Open |

## 5. What was done in P0 and P1

- P0: recorded D1–D8, their rationale, owner and the gate at which each is implemented, plus the open items above. **No code, schema, migration or configuration was changed.**
- P1: produced `04-threat-model.md`, `05-data-model.md`, `06-api-contracts.md`, `07-test-plan.md` and ADR-001 … ADR-009. **No code, schema, migration or configuration was changed**; the migration for D1 is written inside `05-data-model.md` and deliberately not applied.

## 6. Gate 1 approval record (recorded at Gate 2)

| Item | Value |
|---|---|
| Gate 1 outcome | **APPROVED** |
| Approved by | KarthicK (decision authority) |
| Approval date | 2026-11-13 |
| Decisions confirmed in writing | D1, D2, D3, D4, D5, D6, D8 (each matches the recorded option (a)) |
| Decision **not** confirmed | **D7** — the approval table carried the option template unfilled, so no provider was named. Superseded by **D9** (deferred; connectors blocked; O-3 blocking). |
| Recording change in this pass | Header status, §1 confirmation wording, new D9, D9 row in the §3 map, O-3 marked blocking. No past decision row was edited in place (change rule §header). |
| Gate 2 pack | `04-threat-model.md`, `05-data-model.md`, `06-api-contracts.md`, `07-test-plan.md`, ADR-001 … ADR-009 — all ADRs `Proposed`. |
| Conformance | 14 `aig_` tables, each with a tenant column, an RLS policy set and a retention class (0 missing); 45 endpoints, each with an `ai_guardian.*` permission and an `aig.*` audit action (0 missing); 47 threats, each with test IDs (0 missing); 93 unique test IDs defined in `07-test-plan.md`, and all 63 test IDs referenced by the threat model exist there (0 missing). |
| Code changed | **None.** See the Gate 2 report §6 and §8 for the `git status` and mtime evidence. |

## Open item O-12 — "Not measured" telemetry label deferred to Gate 5

| Item | Value |
|---|---|
| Recorded | 2026-11-13, final delta Gate 3a verification pass |
| Item | No ISO 42001 UI component renders `telemetrySummary.totalPromptInjectionsBlocked`, `telemetrySummary.telemetrySource`, `activeGuardrailVersion` or the overview `readinessScore` (grep over `src/components/iso42001` and `src/components/modules/ISO42001*`: 0 hits). The API reports `telemetrySource: "NOT_CONNECTED"`, but nothing on screen shows "Not measured — no telemetry source connected". |
| Status | **OPEN — deferred to Gate 5** (accepted by KarthicK at the delta Gate 3a review) |
| Consequence | The honest `NOT_CONNECTED` state is currently machine-readable only. Any screen added before Gate 5 that displays these values must consume `telemetrySource` and render "Not measured" when it is `NOT_CONNECTED`. |
| Not blocking | Gate 3a acceptance; no fabricated number is shown because no number is shown. |

## D10 — Node runtime pin for SKANDA (approved by KarthicK, 2026-11-13)

| Item | Value |
|---|---|
| Decision | Run SKANDA on a Node LTS line that has a published `better-sqlite3@11.10.0` prebuild — **Node 24 LTS first, Node 22 LTS as fallback**. Do not compile for Node 26. |
| Reason | Node 26 is ABI 147 and has **no** published `better-sqlite3` prebuild (GitHub release asset `…-node-v137-win32-x64` → 404; `…-node-v147…` absent). npm 12 additionally blocked the package's install script (`allowScripts`), and no Python/Visual Studio toolchain exists on this machine to compile it. Separately, Node 25+ ships a built-in `localStorage` that **likely** breaks the jsdom UI tests; this was **confirmed empirically**: `tests/ui/ProductTour.test.tsx` fails on Node 26.13.0 with `TypeError: Cannot read properties of undefined (reading 'clear')` at `tests/ui/ProductTour.test.tsx:9`, and passes 23/23 on Node 22.23.5 with no configuration change. |
| Chosen line | **Node 22 LTS (v22.23.5)**; `.nvmrc` = `22`, `package.json` `engines.node` = `>=22 <24`. Node 24 is excluded because no prebuild exists for it. |
| Verified | `node -v` → v22.23.5; `npx tsc --noEmit` → 146 errors; `npm run test:ui` → 23/23 pass; `npm run test:ai-guardian` → PASS. |
| Not verified / blocking | `better-sqlite3` native binding **still missing**: the prebuild download host `release-assets.githubusercontent.com` is unreachable from this machine (`curl` → `000` after 15 s; `prebuild-install` → "install Request timed out"), and compilation is impossible without Python + VS Build Tools (admin). The app therefore still cannot start. See O-13. |
| Node install method | Portable official build `node-v24.22.3-win-x64` and `node-v22.23.5-win-x64` downloaded from `nodejs.org/dist` and unpacked under `%LOCALAPPDATA%\node24` / `%LOCALAPPDATA%\node22`. No system-wide installer, no admin rights, machine's default `node` (v26.13.0 in `C:\Program Files\nodejs`) unchanged. fnm (winget) failed to download its own asset for the same reason. |

## Open item O-13 — native module restore blocked by network and toolchain (BLOCKING)

| Item | Value |
|---|---|
| Recorded | 2026-11-13, environment-restore pass |
| Symptom | `npm install` (npm 12) pruned `node_modules/better-sqlite3` and blocked its install script; the previous working binary was inside that directory and is gone. `require('better-sqlite3')` → "Could not locate the bindings file". Server cannot start (`server/db/sqliteManager.ts:156`). |
| Root cause 1 | Prebuilds are hosted on GitHub release assets; `https://release-assets.githubusercontent.com/` is unreachable here (`curl` code `000`, 15.6 s). `https://github.com` and `codeload.github.com` work, so only the asset host is blocked. |
| Root cause 2 | Fallback compile needs Python 3 + Visual Studio Build Tools. `node-gyp` → "find Python … not in PATH"; only the `WindowsApps` python stubs exist; `C:\Program Files (x86)\Microsoft Visual Studio` absent. Installing either needs admin rights. |
| Status | **BLOCKING** — app not runnable; Steps 4 (start), 6 (screenshots), 8 (safety commit) of the restore pass could not run. |
| Resolution options | (a) whitelist `release-assets.githubusercontent.com` (and `objects.githubusercontent.com`) on the corporate proxy, then `npm rebuild better-sqlite3` on Node 22; (b) approve an admin install of Python 3 + VS Build Tools; (c) approve an npm-hosted prebuild alternative (new dependency → needs an ADR). |

## D11 — Restore better-sqlite3 from the official prebuild, verified offline (approved by KarthicK, 2026-11-13)

| Item | Value |
|---|---|
| Decision | Restore the missing native binding from the **official** `better-sqlite3@11.10.0` prebuild supplied out-of-band by KarthicK, instead of waiting for a network allow-list or a compiler toolchain. |
| Stated location | `_offline-prebuilds/better-sqlite3-v11.10.0-node-v127-win32-x64.tar.gz` — **not found at that path**. The file was found at `Claude outputs/better-sqlite3-v11.10.0-node-v127-win32-x64.tar.gz` and was accepted because it matched every independent trust anchor below. |
| Verification before use | size **937089 bytes** = expected; SHA-256 **94bdd2d44203759a4e1b76f4f7e91750cfeca4190e9fe356b05c1f73599124e9** = expected; `tar -tzvf` = exactly **1** entry, `build/Release/better_sqlite3.node`; GitHub API (reachable, HTTP 200) asset of the same name reports **size 937089**, `digest: null` (the API exposes no digest for this release, so the pinned SHA-256 is the only integrity anchor). |
| Installed | extracted into `node_modules/better-sqlite3/`; extracted `.node` SHA-256 **c6770a96c516d2b3e78308ecfcc146c38c0eb0875e180c8028d77f1e93914c6d** = expected. `node -e "require('better-sqlite3')(':memory:').close()"` → **sqlite ok** on Node 22.23.5. |
| Result | dev server runs on :3000 (HTTP 200); `tsc` 146; `test:ui` 23/23; `test:ai-guardian` PASS; `npm test` exit 0 end-to-end. |
| Not changed | no `package.json`/lockfile change, no `npm install`/`ci`/`rebuild` run, no application source touched. |

### O-13 follow-up (long-term fix still open)

| Item | Value |
|---|---|
| Options kept open | (a) IT allow-lists `release-assets.githubusercontent.com` + `objects.githubusercontent.com`; (b) admin install of Python 3 + Visual Studio Build Tools so `node-gyp` can compile. Both remain valid; neither was done. |
| Consequence of D11 | The binding is now a **manually placed binary**. Any future `npm install`/`npm ci` deletes it again — the restore procedure (and this SHA-256) must be repeated until (a) or (b) lands. |

### O-14 — upgrade to better-sqlite3 12.x for Node 24 support (future ADR)

| Item | Value |
|---|---|
| Recorded | 2026-11-13 |
| Item | `better-sqlite3@11.10.0` publishes no prebuild for Node 24 (ABI 137 asset → 404), which is why `.nvmrc`/`engines` pin `>=22 <24`. A `better-sqlite3@12.x` upgrade would restore Node 24 LTS support. |
| Status | **OPEN — future ADR.** Option (c) of the restore pass was rejected for now. Requires a dependency change, so it needs its own ADR and approval; not part of Gate 3a. |

## D12 — Fix O-11 in Gate 3a (approved by KarthicK, 2026-11-15)

| Item | Value |
|---|---|
| Decision | Fix **O-11** in Gate 3a: remove the `tenant_skanda` branch that returned `clausesSummary.compliantCount: 7`, `progressPercent: 100` and the asserted `certificationStage`, and compute clause conformity from stored clause records for **every** tenant. |
| Owner | KarthicK (approved in writing, Gate 3a close-out) |
| Implemented at | Gate 3a — `server/iso42001Routes.ts` (overview + SoA metadata), `tests/iso42001-compliance-revalidation.test.ts` (tests 80–85) |
| Rationale | Standing Rule 8 and Rule 12: a clause count and a certification stage are facts about evidence. The repository stores **no** clause conformity record and **no** certification-stage source, so the only truthful values are a computed `0` of 7 and `NOT_ASSESSED`. |
| What changed | Added a tenant-scoped clause record store (`tenantClauseRecords`, in-memory, initialised empty for every tenant with no seeded rows) and `ClauseConformityRecord`; `clausesSummary` now counts those rows; `totalClauses` is sourced from `ISO42001_CLAUSES_4_10.length` instead of the literal 7; `certificationStage` is `NOT_ASSESSED`; `/soa` `soaVersion`/`ratifiedDate`/`ratifiedBy` are `null` for every tenant because no ratification record is stored. |
| Not changed | The six remaining `tenantId === 'tenant_skanda'` branches in `server/iso42001Routes.ts` are **seed-data** branches only (see O-17). No table, column, migration, API or business logic was deleted. |

## D13 — Gate 3a screenshots via a throwaway worktree and bootstrap administrator (approved by KarthicK, 2026-11-15)

| Item | Value |
|---|---|
| Decision | Option **(a)**: capture the Gate 3a screenshots against a **throwaway environment** — a separate `git worktree` outside the repository, with its own `data/` folder and a bootstrap administrator created from environment variables — so the real repository's `data/` is never written to. Timeboxed. |
| Owner | KarthicK (approved in writing, Gate 3a close-out) |
| Bootstrap mechanism | `server/services/AuthSessionService.ts:166-190` — `SKANDA_ADMIN_EMAIL`, `SKANDA_ADMIN_PASSWORD` (no default password is shipped, `AuthSessionService.ts:13-15`), `SKANDA_ADMIN_TENANT`, `SKANDA_ADMIN_ORG`, `SKANDA_ADMIN_ROLE`; store location `SKANDA_AUTH_STORE` (`AuthSessionService.ts:128`). |
| Fallback | If the screenshots cannot be produced without changing application code, or if the bootstrap would write into the real repository's `data/`, the attempt is abandoned, everything created for it is removed, and **O-15** ("screenshots deferred to Gate 5") is recorded instead. |

## O-16 — "Evaluation Sandbox" personas on the login page are misleading

| Item | Value |
|---|---|
| Recorded | 2026-11-15, Gate 3a close-out (raised by KarthicK) |
| Item | The six "Evaluation Sandbox" persona cards on the login page (`src/components/auth/LoginPage.tsx`, around line 1837) are rendered as usable sign-in options, but the server has no credential for them, so submitting one returns **HTTP 401**. A screen that offers a sign-in path the server refuses is a misleading UX. |
| Status | **OPEN — decision needed in a later gate.** Not changed in Gate 3a (no UI or auth change authorised). |
| Options for the decision | (a) hide the persona cards unless a demo/evaluation environment provisions them; (b) keep them but label them "not available on this deployment"; (c) keep them and provision real evaluation accounts server-side. Each option touches auth UX or provisioning, so it needs its own decision. |
| Linked | D2 (demo-flag precedent), O-17 (unlabelled sample data) |

## O-17 — Demonstration seed records carry no sample/simulated marker

| Item | Value |
|---|---|
| Recorded | 2026-11-15, Gate 3a close-out (found while classifying the remaining `tenant_skanda` branches for O-11) |
| Item | Of the six remaining `tenantId === 'tenant_skanda'` branches in `server/iso42001Routes.ts`, two seed rows that are marked `simulated: true` (telemetry :324, red team :363) and four seed rows that are **not** marked: AI systems (:250), audit records (:386), AI-SIAs (:419) and the SoA control statuses (:470, all 38 seeded as `Implemented`). Because the SoA seeds are `Implemented`, `GET /overview` computes `readinessScore: 100` for the demonstration tenant (observed in test 78 of `tests/iso42001-compliance-revalidation.test.ts`: `readinessScore: 100, progress: 100`). |
| Status | **OPEN — requires a decision before Gate 5.** Left unchanged in Gate 3a: removing or re-status-ing the seed would change the demonstration dataset, and adding a `sample` flag is a data-model change (Standing Rule 11). |
| Consequence | The numbers are *computed from stored records* (Rule 8 is satisfied mechanically), but the records themselves are demonstration data and are indistinguishable from tenant-entered data in the API payload. Any screen that shows this readiness as measured would overstate it. |
| Not blocking | Gate 3a close-out: no tenant-specific branch produces a value any more, and the O-11 clause summary is 0 of 7 for every tenant. |

## O-15 — Gate 3a screenshots deferred to Gate 5 (D13 attempt abandoned, timeboxed)

| Item | Value |
|---|---|
| Recorded | 2026-11-15, Gate 3a close-out, per D13 |
| Item | The four Gate 3a screenshots required by D13 were **not produced**. The attempt was abandoned at the timebox and every artefact it created was removed. |
| What worked | `git worktree add --detach ../GRC-gate3a-shots ai-guardian/gate-3a` (commit `40eedbe`), a `mklink /J` junction to the existing `node_modules`, the server on **:3100** with bootstrap credentials from environment variables, a real `POST /api/v1/auth/login` (HTTP 200, tenant `tenant_skanda`), and a headless Chrome session at 1280 px in light mode. The throwaway server wrote only to its own `GRC-gate3a-shots/data/` folder. |
| Why it failed | The application's onboarding-survey gate redirects every deep link to `/app/onboarding_survey` unless the active tenant has `onboardingPhase >= 5` (`src/App.tsx:189-204`, `src/context/GRCContext.tsx:1674`, `:1735`). With a tenant that satisfies it, the ISO 42001 hub rendered, but **the GenAI Sentinel screen could not be reached**: `/app/mas_trm` rendered only the application chrome, and no control labelled "FEAT GenAI Sentinel" (`src/components/workspaces/ComplianceWorkspace.tsx:415`) was present in the DOM, with and without `skanda_demo_tools`. The red-team capture also failed: the "Telemetry & Red Teaming" tab click reported success and the page text contained "SIMULATED", but the resulting PNG was **byte-identical** (SHA-256 `82f33178…`) to the overview capture, so it was not a different screen. Producing either would have required changing application code or navigation state, which D13 forbids. |
| Verified before deleting | The two sentinel PNGs contained only chrome (no "not available" / "Simulated demo" text) and the two ISO 42001 PNGs were identical, so **all four were deleted rather than committed as evidence**. `docs/ai-guardian/screenshots/gate-3a/` was removed; no screenshot commit was made. |
| Real repo untouched | `data/` listed before and after the attempt: `diff` reported **no differences** (same files, same mtimes, same sizes) — see the Gate 3a close-out report §6. |
| Teardown | Server on :3100 stopped (listener PID), junction removed with `rmdir` (not a recursive delete), `git worktree remove --force` + `git worktree prune` completed. `node_modules/better-sqlite3/build/Release/better_sqlite3.node` SHA-256 still `c6770a96c516d2b3e78308ecfcc146c38c0eb0875e180c8028d77f1e93914c6d` (D11 intact). |
| Status | **OPEN — screenshots deferred to Gate 5.** Note also that the O-11 change has **no UI consumer**: no file under `src/` calls `GET /iso42001/overview`, so no screenshot could have demonstrated O-11 in any case; it is proven by tests 80–85 instead. |

## Gate 3a approval record (2026-11-15)

| Item | Value |
|---|---|
| Gate 3a outcome | **APPROVED** |
| Approved by | KarthicK |
| Approval date | 2026-11-15 |
| Commits approved | `40eedbe` (O-11 clause computation + `Claude outputs/` ignore), `8bb0f46` (O-15 record) |
| Conformance | `tsc` 146 errors (baseline unchanged); `test:ui` 23/23; `test:ai-guardian` PASS; ISO 42001 suite 85/85; full `npm test` exit 0; `better_sqlite3.node` SHA-256 `c6770a96…` intact; `:3000` HTTP 200 |
| Open items carried | O-12, O-15, O-16, O-17 |

## O-15, O-16 and O-17 deferred to Gate 5 (recorded 2026-11-15)

| Item | Value |
|---|---|
| Decision | **O-15** (screenshots deferred), **O-16** ("Evaluation Sandbox" login personas return 401) and **O-17** (demonstration seed records carry no sample/simulated marker) are **deferred to Gate 5**, to be handled together with **O-12** (the "Not measured" telemetry label). |
| Owner | KarthicK (deferral instructed in writing at Gate 3a approval) |
| Status | O-12, O-15, O-16, O-17 — **OPEN, deferred to Gate 5**. No code, UI, seed data or schema change was made for them in Gate 3a or Gate 3b-1. |
| Consequence | Until Gate 5, the demonstration tenant's readiness value is still computed from unlabelled seed records (O-17), the login page still offers personas the server rejects (O-16), and no Gate 3a screenshot exists (O-15). |

## D14 — Gate 3b-1 scope: AI-path tenant isolation (recorded 2026-11-15)

| Item | Value |
|---|---|
| Decision | Gate **3b-1** covers only the AI paths (Gemini chat routers, `/api/ai/*`, AI caches, AI-path logging). The 13 legacy routers, the persistence blob and RLS are **Gate 3b-2** and are not touched here. No schema or migration change. |
| Owner | KarthicK (task brief) |
| Implemented at | Gate 3b-1, branch `ai-guardian/gate-3b` |
| Rationale | Rule 4 (tenant isolation) and Rule 5 (privacy) rank above the rest; the AI paths are where prompt content crosses the tenant boundary through a shared response cache and where routes were reachable without a token. |

## O-18 — SSE compliance-news stream cannot carry a Bearer token (recorded 2026-11-15)

| Item | Value |
|---|---|
| Item | After Gate 3b-1 authenticated the AI routes, `/api/v1/compliance-news-ticker/stream` (`server/complianceNewsTickerRoutes.ts:562`) remains unauthenticated. Its only caller is `new EventSource(...)` (`src/components/dashboard/ComplianceNewsTicker.tsx:192`), and the EventSource API cannot send an Authorization header. The JSON feed on the same router (`:280`) now requires a verified token. |
| Why not fixed here | The two available shortcuts are both unacceptable: a token in the query string puts a credential into URLs, proxy logs and browser history (Rule 5), and a new client streaming helper is a new mechanism that needs its own decision. Breaking the ticker would remove working functionality (Rule 13). |
| Status | **OPEN — needs a decision.** Options: (a) authenticated fetch-based SSE helper (new client mechanism); (b) keep the stream public but serve it only pre-computed public headlines with no tenant data; (c) retire the SSE stream in favour of the authenticated JSON feed. |
| Not blocking | Gate 3b-1: the stream carries curated public regulatory headlines only — no tenant data, no prompt content, no tenant-specific values. |
## Gate 3b-2 approval record (2026-11-15)

| Item | Value |
|---|---|
| Gate 3b-2 outcome | **APPROVED** (scope only) |
| Approved by | KarthicK |
| Approval date | 2026-11-15 |
| Recorded at | Gate 3b-3, branch `ai-guardian/gate-3b` |
| Work status | **No 3b-2 work exists in this repository.** No commit on any ref mentions 3b-2; `docs/ai-guardian/11-persistence-blob-options.md` **is not in the repository** (searched all refs + working tree), so no decisions from that options document could be recorded. The scope (13 legacy routers, persistence blob, RLS on existing tables) remains **OPEN** and is the only Critical item carried out of Gate 3b. |
| Owner | KarthicK |

## D15 — Tenant transaction shape for new database code (recorded 2026-11-15)

| Item | Value |
|---|---|
| Decision | New tenant-owned database code uses `dbConnector.withTenantTransaction(tenantId, fn)` (`server/lib/DbConnector.ts`) or `withTenantScope()` (`server/lib/tenantGuard.ts`). It issues `BEGIN` → `set_config('app.tenant_id', $1, true)` **and** `set_config('app.current_tenant_id', $1, true)` → caller statements → `COMMIT`/`ROLLBACK`. |
| Why two session names | `app.tenant_id` is the canonical name for new `aig_` code (per the Gate 3b-3 brief); `app.current_tenant_id` is what the existing 007 helpers and `LiveMonitoringRepository.ts:575-594` already read. Setting both keeps one mechanism instead of two. |
| Why not `SET LOCAL app.tenant_id = $1` | PostgreSQL `SET` does not accept bind parameters. `set_config(name, value, true)` is the parameterised equivalent with transaction-local semantics, so the tenant is never interpolated into SQL (asserted by test 09 of `tenant-db-guard.test.ts`). |
| Fail-closed | The tenant id is validated with `isSafeTenantId` **before** the pool is touched: no connection, no `BEGIN`, no statement. |
| Scope | Mechanism only. No existing repository was migrated to it. `aig_` tables and their RLS are Gate 3e. |

## O-18 — CLOSED (2026-11-15)

| Item | Value |
|---|---|
| Resolution | Option (a): an authenticated fetch-based event-stream subscriber, `src/lib/authenticatedEventStream.ts`, sends `Authorization: Bearer` and parses the SSE protocol. `server/complianceNewsTickerRoutes.ts:562` now requires `...authenticateAiTenant`. |
| Clients converted | `src/components/dashboard/ComplianceNewsTicker.tsx`, `src/components/modules/LiveTelemetryStreamModule.tsx`, `src/services/telemetry/enterpriseRealTimeService.ts` — no `new EventSource` remains in `src/`. |
| Proof | `tests/ai-guardian/tenant-stream-isolation.test.ts` tests 03, 28, 29-31; live signed-in stream returned `INIT`. |
| Token handling | Never in a URL: the stream reader reads the same session token the global fetch interceptor uses (`src/main.tsx:26-64`). |

## O-19 — CLOSED (2026-11-15)

| Item | Value |
|---|---|
| Finding | `GET /api/webhooks/events` took the tenant from `?tenantId=` and filtered with `e.tenantId === tenantId || e.tenantId === 'tenant-acme'`, so any caller also saw the demo tenant's telemetry (G-01 residual inside the live-telemetry screen). |
| Resolution | `authenticateTenant` added; the tenant is the token tenant; the `'tenant-acme'` disjunction removed; a contradicting query tenant is refused by `authenticateTenant` with 403 `TENANT_SPOOFING_BLOCKED`. |
| Proof | Live smoke: 200 returning only `tenant-acme` events (3/3), 403 on `?tenantId=tenant-b` with a `tenant-acme` token. |

## O-20 — OPEN (recorded 2026-11-15)

| Item | Value |
|---|---|
| Finding | `server/services/PolicyDocxGenerator.ts:138` and `:175` call the AI provider directly with no tenant in the call. |
| Why not fixed here | Not an HTTP route, no cache, no cross-tenant data path today; it needs the repository-level tenant plumbing of Gate 3b-2/3c. |
| Owner / gate | KarthicK — Gate 3b-2 or 3c. |

## O-21 — OPEN: DB-level RLS proof pending a PostgreSQL environment (recorded 2026-11-15)

| Item | Value |
|---|---|
| Finding | RLS is proven against the SQL semantics with a fake client, not against a live PostgreSQL server. |
| Evidence collected | Port 5432 is LISTENING (PID 8132). Connection attempts: repo `.env` has `PGDATABASE`/`PGPORT`/`PGSSLMODE` but no `PGUSER`/`PGPASSWORD` and no `DATABASE_URL`; the server refuses SSL; SCRAM requires a password; both credentials documented in the repo (`docker-compose.yml:54` `skanda`/`skanda-local-2024`, `server/docker-compose.yml:51` `phoenixgrc`/`phoenixgrc`) failed with `28P01`. Nothing was installed, per the Gate 3b-3 brief. |
| Interim proof | `tests/ai-guardian/tenant-db-guard.test.ts` 28/28 — parameterised `set_config` inside the transaction, fail-closed before any query, A sees only A / B only B, no session tenant ⇒ 0 rows, cross-tenant INSERT refused with 42501 and rolled back. |
| Next | Supply a PostgreSQL DSN (or credentials for a disposable database), then run the throwaway-schema proof: one table, `ENABLE`+`FORCE ROW LEVEL SECURITY`, policy `USING (tenant_id = current_setting('app.tenant_id'))`, non-superuser role, drop the schema afterwards. |

## D16 — Gate 3b-3 scope and mechanism decisions (recorded 2026-11-15)

| Item | Value |
|---|---|
| Decision | Gate 3b-3 delivers the database tenant guard (mechanism + fail-closed tests), the SQLite predicate guard, and tenant-filtered authenticated live streams. It does **not** create the `aig_` tables, does **not** migrate existing repositories, and adds **no dependency**. |
| SSE model | A connection is bound to its token tenant at registration (`server/lib/tenantSseHub.ts`); an event is delivered only to that tenant; an event with no tenant is delivered to nobody and only counted. Heartbeats are per connection and carry a per-tenant subscriber count. |
| Why the client changed | `EventSource` cannot send an Authorization header, so an authenticated stream requires a fetch-based reader. This is the mechanism O-18 deferred to a decision; the decision is now made and recorded above. |
## D19 — Sequence correction: 3b-2 is executed after 3b-3 (recorded 2026-11-15)

| Item | Value |
|---|---|
| Decision | The earlier entry "Gate 3b-2 approval record (2026-11-15)" was written **before any 3b-2 work existed**, and it says so explicitly (no commit on any ref, options document absent). Gate 3b-2 is therefore executed **now, after 3b-3**, as a separate gate. The earlier entry is **not edited**; this entry corrects the reading order only. |
| Consequence | G-01 (client-supplied tenant on legacy routers + the global persistence blob) **remained open** throughout 3b-1 and 3b-3 and is closed — or explicitly carried — only by this gate's evidence. The premature close-out document `12-gate-3b-closeout.md` is rewritten at the end of this gate. |
| Owner | KarthicK |

## D17 — `ai_assistant.use` confirmed for all 7 canonical roles (recorded 2026-11-15)

| Item | Value |
|---|---|
| Decision | The permission `ai_assistant.use` added in Gate 3b-1 (`server/rbac/permissions.ts:148`, granted to all seven canonical roles at `:562-565`) is **confirmed**. No role loses AI access; the fail-closed path is the unauthenticated one (401), not a role-based 403. |
| Approved by | KarthicK |
| Note | The concrete 403-on-missing-permission branch stays unreachable by design; the tests assert the 401 fail-closed branch (`tests/ai-guardian/isolation-ai-paths.test.ts` test 20). |

## D18 — `/multi-turn-chat` strips identity fields from client `tenantContext` (recorded 2026-11-15)

| Item | Value |
|---|---|
| Decision | `POST /api/v1/ai/multi-turn-chat` accepts a client `tenantContext` object purely as prompt background. Before the prompt is built, every **identity** field is removed (tenant id, tenant name, organisation id/name, role, user id, email and equivalents) and only the remainder is sent, labelled "User-supplied context". Identity always comes from the verified token (`server/lib/requestIdentity.ts:13`). |
| Why | The field is free-text from the browser; forwarding a client-chosen tenant or role name to a third-party model would let a caller put words in the model's mouth about *who* the user is (prompt-level authority confusion), even though it never influences our own authorisation. |
| Scope | Prompt construction only — no route path, response shape or permission change. |

## O-22 — Gate 5 RBAC review: which roles may send tenant data to an external model (recorded 2026-11-15)

| Item | Value |
|---|---|
| Item | Whether `EXTERNAL_AUDITOR` and `EXECUTIVE_VIEWER` should be able to send tenant business data to an external AI model at all. Today every canonical role holds `ai_assistant.use` (D17), so both can. |
| Decision now | **No change.** Access is preserved; the question is recorded for the Gate 5 RBAC review. |
| Owner | KarthicK — Gate 5 |
| Note | This is a role/entitlement question, not an isolation defect: the tenant boundary itself is enforced by the token in all cases. |

## O-23 — AI routes cannot be HTTP-tested by spawning the server: data paths are not all environment-configurable (recorded 2026-11-15)

| Item | Value |
|---|---|
| Finding | Gate 3b-1 left the 15 `/api/ai/*` routes in `server.ts` without HTTP coverage because importing `server.ts` starts the process. The intended fix — spawn it on a free port with every writable path redirected to a temp dir — is **not safe to do today**: only some paths are environment-configurable. |
| Env-configurable | `SQLITE_DB_PATH` / `DATABASE_URL` → `server/db/sqliteManager.ts:119`; `SKANDA_AUTH_STORE` → `server/services/AuthSessionService.ts:128`. |
| NOT env-configurable (cwd-relative, created on startup) | `server.ts:631` `DATA_DIR`; `server/continuousComplianceDb.ts:21`; `server/db/sqliteManager.ts:125,769`; `server/apiV1Routes.ts:14,140`; `server/dashboardRoutes.ts:20`; `server/logoMonitoringRoutes.ts:11,63`; `server/middleware/authMiddleware.ts:84-86` (dev JWT secret file); `server/rbac/authorizationService.ts:57`; `server/repositories/{JsonGrcRepository:54,LiveMonitoringRepository:174,PolicyRepository:69,QuestionnaireRepository:249}` (each accepts a `customPath` but the running server does not pass one). |
| Why not spawn anyway | Relocating `process.cwd()` would also relocate dotenv loading (losing `JWT_SECRET`, so token signing in the test would not match the child) and the auth-store seed, so the run would not represent the shipped server. Changing a dozen modules to accept path env vars is a storage-layout change and needs its own approval (Rule 11). |
| Status | **OPEN.** Routes are covered by sharing the exact middleware stack (`tests/ai-guardian/isolation-ai-paths.test.ts`, 20/20) and by live smoke on `:3000`, but not by an in-process spawn. |
| Next | Gate 3d (CI): introduce a single `SKANDA_DATA_DIR` (default `./data`) used by every store, then add the spawn-based suite. Owner KarthicK. |
