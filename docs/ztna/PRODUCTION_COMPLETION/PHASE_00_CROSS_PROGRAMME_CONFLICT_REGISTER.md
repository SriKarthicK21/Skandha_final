# PHASE 0: Cross-Programme Conflict Register

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-27.
- **Rules:** conflicts are recorded, not resolved. Effects on the real database are always INFERRED.
- **Evidence root:** `evidence/phase0/closure/`.

**Tags:**

| Tag | Meaning |
|:--|:--|
| VBE | VERIFIED_BY_EXECUTION |
| VBI | VERIFIED_BY_INSPECTION |
| INF | Inferred |
| NE | NOT_EXECUTED |
| NF | NOT_FOUND |

## A. Startup DDL and schema mutation

### Static analysis (VBI)

| Path to DDL | Evidence | Gate |
|:--|:--|:--|
| Importing `server/db/sqliteManager.ts` (any route module) opens the database and runs platform DDL, then seeds it | `:1523` `export const sqliteManager = SqliteManager.getInstance()`; `:171` `runMigrations()`; `:172` seeding; HIPAA tables at `:961–1035` | **None** (no `NODE_ENV` or opt-in gate) |
| HIPAA / PCI services create their tables on first use | `HipaaComplianceService.ts:303–311`; `PciDssComplianceService.ts:557–565` | Refused only when `NODE_ENV === 'production'` (`:275`, `:531`). `npm start` sets no `NODE_ENV`, so the gate does not apply there (INF). |
| Durable audit ledger; onboarding repository | `DurableAuditLedger.ts:55–60`; `SqliteOnboardingRepository.ts:49–65` (duplicate ledger DDL) | None |
| ZTNA repositories | `ZtnaSchemaGuard.ts:80` `guardedEnsureSchema`; `ZtnaRepository.ts:152`; `ZtnaDecisionRepository.ts:194` | VERIFY_ONLY by default. AUTO_CREATE only with `SKANDA_ZTNA_SCHEMA_AUTOCREATE=1`, allowlist and non-production. |
| ADR-010 decision-intelligence schema | `docs/ztna/adr/ADR-010-access-decision-intelligence.md:57,78`: "uses the ZTNA `ensureSchema` path"; indexes built at first use | **Conflicts with the guard** (see §C) |
| PCI/HIPAA migration 017 | `server/db/migrations/017_pci_dss_and_hipaa_production.sql` (`978f6d1e…`), rollback (`2c1b2317…`); untracked | **No runner executes it** (no reference in `server/`). Its tables also exist as start-up DDL. |
| Background jobs | `ZtnaBackgroundJobs.ts`: opt-in `SKANDA_ZTNA_JOBS=on`; writes go through the guarded `ensureSchema` | Guarded |

### Dynamic analysis

**Setup:** empty disposable databases; CURRENT environment; probe on. **Production mode was not run**, because the Invocation does not authorize production-mode startup traces. Schema snapshots: `v3/runs/startup/*.schema.json` (`sqlite_master` + `table_xinfo`).

| Mode | Objects after start | Observation |
|:--|:--|:--|
| M1 development, jobs off | 51 tables, 35 indexes | Platform start-up DDL on an empty database (VBE) |
| M2 development, jobs on | 51 / 35 | Same; jobs add no objects at start (VBE) |
| M3 first ZTNA HTTP request (unauthenticated) | 51 / 35; HTTP **401** | No ZTNA object created before authentication (VBE). An authenticated first request was NE. |
| M4 lazy ZTNA repository access, default | Unchanged (51 / 35) | **Refused:** `PERSISTENCE_UNAVAILABLE: ZTNA base schema … 19 object(s) missing … start-up schema creation is disabled` (VBE) |
| M4 lazy access with opt-in (allowlisted scratch directory) | 59 tables, 51 indexes, 8 triggers | ZTNA plus decision-intelligence schema created (VBE) |
| **M5 existing schema missing the 4 HIPAA tables → restart** | 47/31 → **51/35** | **Start-up silently re-created 4 HIPAA tables and 4 indexes in an existing database, with no migration** (VBE on a disposable database) |

The probe recorded 23 processes and 12 opens, all under `scratchpad/v3/sdb` or `:memory:`, with **0 alerts** (`v3/runs/startup/probe_summary.txt`). The real database metadata was unchanged.

**Verdict:**

- **Yes.** A platform start-up path, `sqliteManager` `runMigrations`, can alter an existing schema without an authorized migration. Verified on a disposable database. It is not gated by environment, so it applies in production too (INF from code).
- HIPAA/PCI lazy DDL is gated only by `NODE_ENV` (INF).
- ZTNA paths do not alter a schema unless explicitly opted in (VBE).
- **Effect on `data/skanda.sqlite`: INFERRED only.** Its main file changed between 2026-11-26 16:19 and 16:28 while a user-started server was running (recorded earlier); not investigated by reading.

**Owners:**

- `sqliteManager`: platform database (OWNER_NOT_ESTABLISHED; HIPAA/PCI added the DDL);
- HIPAA/PCI: their programme (owner name NOT_ESTABLISHED);
- ZTNA: guard.

**Options:**

1. Move all start-up DDL into versioned migrations run by an explicit operator command (recommended).
2. Gate start-up DDL to development and test only.
3. Accept the current behaviour for the single-host pilot under a named risk owner.

**Required decision:** platform database owner, plus the HIPAA/PCI owner.

## B. Trust Centre and NDA cryptography

| Item | Evidence | Status |
|:--|:--|:--|
| Module and owner | M35 "Customer Trust Centre", `docs/skanda-2.0/02-module-feature-inventory.md:63` (`f2f5b9b2…`). The inventory has no owner column. | **OWNER_NOT_ESTABLISHED.** Scoped to the platform's Customer Trust Centre product module. |
| Architecture finding | F-12 (High), `docs/skanda-2.0/01-existing-architecture-assessment.md:154` (`8d4948d9…`): "hard-coded fallback secrets (… trust-centre NDA …)" | Same defect as the L9C P0 (L9-C-01): F-12 is the earlier architecture-level record; L9C raised the NDA instance to P0 under its criterion |
| Signing-key fallbacks | `v2/fallbacks.tsv` (`6c02fa45…`): `trustCenterRoutes.ts:26` HMAC key, 37 chars, `4be8d30` (2026-11-12). Others in the architecture findings (PF-02…PF-08). | Values never shown |
| Fix | L9C-B: L1–L4 pass on CURRENT and HEAD; 10/10 | Needs the platform security owner and a key-management decision |

**Required decision:** name a Trust Centre owner and a platform security owner; choose key storage (KMS or a managed secret); approve L9C-B.

## C. ADR-007 and ADR-010

| ADR | Status (VBI) | Implication |
|:--|:--|:--|
| ZTNA ADR-007 (`c7205127…`) | **Accepted** (CTO, 2026-11-12), line 3 | **Pilot:** a single host on SQLite (`better-sqlite3`). **Enterprise GA:** G1 PostgreSQL and G2 external anchoring are **OPEN** (`docs/ztna/production-readiness.md:49–50`). |
| ZTNA ADR-010 (`3f941646…`) | **PROPOSED**, line 5 | **Explicit conflict:** relies on runtime `ensureSchema` (line 57); the L9B guard refuses that path by default (M4, VBE). Choose: amend ADR-010 to a governed migration, or accept the opt-in for a defined scope. |
| AI Guardian ADR-007 (notification delivery) | Not assessed | Number collision with ZTNA ADR-007; qualify references by programme |

## D. Shared audit service

| Item | Evidence |
|:--|:--|
| Change | `server/services/EnterpriseAuditService.ts`: the L8 `inTransaction` hook, added by ZTNA under the in-session reply "Apply it". **No audit-owner record.** Unchanged since the recorded baseline (hash equal; `v3/recon_exit.tsv`). |
| Importers | **61 non-test + 6 tests** (`v2/audit_importers.txt`). By area: `server/services/ztna` 15, `server/services` 14, regulatory 5, `aiGuardian` 3, plus `repositories`, `lib`, `pci`, `hipaa`, `compliance`, `audit`, `trustCenterRoutes`, `ztnaRoutes`, `ztnaDecisionRoutes`, `canonicalGrcRoutes`, `questionnaireIntelligenceRoutes`. Direction: all depend on the service; the service depends on the durable ledger. The L9C record said 54; the count grew with HIPAA/PCI and others. |
| Users of the new parameter | Only `ZtnaDecisionExplanationService.ts` and `ZtnaDecisionReplayService.ts` |
| Test coverage | `platform-audit-ledger` (5/5), `ztna-decision-ledger-concurrency` (5/5), `ztna-decision-audit-double` (4/4), `ztna-decision-equivalence`, `ztna-decision-intelligence`: all pass ×3 (VBE) |

**Required decision:** an audit-service owner approves or rejects the hook.

## E. Webhook integration (ZTNA-020)

| Item | Evidence |
|:--|:--|
| Owners | `ZtnaWebhookVerificationService.ts` (untracked): ZTNA by path, but `UNATTRIBUTED` in the AI Guardian inventory, and its suite lives under AI Guardian WS-1. **CONTESTED.** `ZtnaSecurityEventPipeline.ts`: ZTNA. `server.ts`: platform (staged by AI Guardian, edited by HIPAA/PCI). |
| Current behaviour | The service verifies raw bytes when given them. The route falls back to `JSON.stringify(req.body)` (`server/ztnaRoutes.ts:295`), and `server.ts:138` `express.json` has no raw-body hook. **End to end, current tree: 16/20, failing W03, W04, W06, W19 (VBE).** |
| Required changes | (1) A raw-body capture hook on the JSON parser in `server.ts`, scoped to the webhook route. (2) The route passes `req.rawBody`, with no re-serialisation fallback. Both are in patch v2. With them: **20/20** (VBE), no secret or signature in the log. |
| Owners of the change | `server.ts`: platform; route: ZTNA; verification service: owner to be established |

## F. Additional conflicts found

| ID | Conflict | Evidence | Owner | Decision needed |
|:--|:--|:--|:--|:--|
| F1: **`src/index.css` (GOV-CSS-01 / Layer U)** | A shared platform stylesheet was modified by ZTNA (Layer Z, the port) and is being modified by others, **after the baseline: 12:11:52 and 12:29:27 IST** | `v3/css/origin_summary.txt` (`e021b960…`). Of 370 non-blank lines added since HEAD: **45 from the ZTNA port** (identical lines; 15 `__dark_surface_scope` rules; ZTNA-026/028; `docs/ztna/progress.md` §"Skandha folder port"). **325 unmatched (Layer U):** 17 present at the 11:44 baseline, **235 from the 12:11 edit, 73 from the 12:29 edit**. The 12:29 edit replaces a dark-surface `background-image: none` rule with a comment, in the area ZTNA-028 addressed; visual effect NOT_TESTED (browser not authorized). The 12:29:27 edit is time-clustered with landing-transformation files (12:29:34–12:30:09) and four newly modified UI files (12:29:43–12:39:51): an attribution lead only (INF). | **Layer Z: ZTNA programme** (GOV-CSS-01: shared file changed without a platform-owner record). **Layer U: CONTESTED / OWNER_NOT_ESTABLISHED / PHASE_0_BLOCKING.** | The platform UI owner names the owner of Layer U; ZTNA moves its rules to a scoped stylesheet |
| F2: concurrent development server | A server started from the real tree by the Antigravity IDE (PID 31164, from 12:01:27 IST, port 3000) holds the real database. The WAL changed while it ran (last mtime 12:50:42 IST). The real `dist/` was rebuilt at 12:12 and 12:40 IST. | Process table; `v3/state_exit.json`; `v2/dist_entry.txt` vs `v3/dist_exit.txt` | External (not this executor) | Coordinate access to the shared checkout |
| F3: **TEST-SAFETY-01** | Five untracked suites read, copy or open `<cwd>/data/skanda.sqlite`: `aig-p01-rbac-containment.test.ts:21` (copy), `control-mapping/migration-016.test.ts:27,71` (copy), `ai-guardian/device-enrollment-integration.test.ts:51` and `telemetry-policy-integration.test.ts:58` (read for hashing), `onboarding/migration-018-rehearsal.test.ts:89` (read-only SQLite open). Run in the real tree they would read the authoritative database. In this session they ran only in disposable copies and failed with ENOENT (VBE). | Code (VBI); test logs (VBE) | AI Guardian (3), control mapping (1), onboarding (1) | Rewrite them to use a fixture, or run them only in disposable environments |
| F4: unassessed dependency | `package.json` / lockfile add `"22": "^0.0.0"` (registry package `22@0.0.0`) and `allowScripts`. Unstaged; installed in the real `node_modules` since 2026-11-17. | `git diff HEAD -- package.json package-lock.json` (VBI) | `package.json` owner (OWNER_NOT_ESTABLISHED) | Assess or remove the dependency |
| F5: `package.json` scripts | `test:ztna` omits the 10 item 7 / L9B suites. 53 discovered suites are in no script. | `v3/suite_list_v3.tsv` | Platform (`package.json`) | Add the suites to scripts |
| F6: migration numbering | 017 (PCI/HIPAA), 018 (onboarding, rehearsal), 019 (proposed `ztna_webhook_credentials`, `docs/ai-guardian/proposed-migrations/`) versus the CF-DEC-07 allocation | VBI | Platform database | Allocate numbers centrally |

## Pending approvals, external dependencies, assumptions, residual risk

**Pending:** every "required decision" above.

**External dependencies:**

- browser permission (F1 visual check);
- PostgreSQL (§C G1);
- KMS (§B).

**Assumptions:** the INF attributions above.

**Residual risk:** concurrent edits in the shared checkout continue (F1, F2).
