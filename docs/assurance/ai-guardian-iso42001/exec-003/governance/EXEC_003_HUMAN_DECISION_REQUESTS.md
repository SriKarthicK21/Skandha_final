# SKANDA-AI-GUARDIAN-EXEC-003 — Consolidated Human Decision Request Pack

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-GOV-DEC-PACK` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.5 (`directive v2.0`, §10) |
| **Timestamp (IST)** | `2026-12-02T20:06:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Status Listing SHA-256** | `45bf361db4e2575091cf09c70471f1ee81046b9801069fb288d6e2388405df54` (`442` entries) |
| **Closure Report SHA-256** | `b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0` *(excluding final hash line)* |
| **Evidence References** | `EXEC_003_SEVERITY_RECONCILIATION.md`, `EXEC_003_DECISION_GOVERNANCE_REVIEW.md`, `EXEC_003_PHASE_00_ACCEPTANCE_REVIEW.md`, `EXEC_003_PHASE_1_ENTRY_CRITERIA.md`, `EXEC_003_PHASE_1_AUTHORISATION_PACKAGE.md` |
| **Status** | `AWAITING_HUMAN_DECISIONS` (`All items PENDING`) |
| **Limitations** | Decision proposals only; the agent cannot approve any item |
| **Pending Decisions** | All `11` decision items below (`REQ-01`..`REQ-11`) |

---

## Decision Request Index

| Req ID | Item | Required Approver Role | `PROPOSAL` (Agent Recommendation) | Status |
|---|---|---|---|---|
| `REQ-01` | **Severity Reconciliation (`15` vs `16` P0 — `AIG-FND-009`)** | CISO | Confirm CSV baseline **`16 P0 / 14 P1 / 8 P2`** (`AIG-FND-009` = `P0 Critical`, resolving `DEFECT_AND_RISK_REGISTER.md` §1 typo) | `PENDING_HUMAN_DECISION` |
| `REQ-02` | **Phase 0 Closure Acceptance** | Security & Engineering Reviewer | **`ACCEPT_WITH_CONDITIONS`** (preserve `46/47` RBAC failure, accept disclosed Vitest cache `CLS-01`, bind `16/14/8` CSV, treat `AIA-FND-004` as `UNVERIFIED` pending `E5`, note `CLS-03/04`) | `PENDING_HUMAN_DECISION` |
| `REQ-03` | **`DEC-001`: `EXEC-002` <-> `EXEC-003` Programme Relationship** | Engineering Lead & Programme Owner | **Option (b): Absorb `EXEC-002` `WP-R1-01..11` into `EXEC-003` (`WS-01`..`WS-08`)** | `PENDING_HUMAN_DECISION` |
| `REQ-04` | **`DEC-007`: Protected Baseline Acceptance & WT Ownership** | Engineering Lead & Programme Owner | Accept protected baseline (`eaa2b34d`, `45bf361...`, `56e478da...`, `b68b67e4...`), confirm ownership of `WT_ONLY` AIG & `254` `UNKNOWN` core auth/RBAC edits, enforce isolated `git worktree` (zero dirty-WT work) | `PENDING_HUMAN_DECISION` |
| `REQ-05` | **`DEC-008`: `WS-01` Scope Split (`WS-01A` vs `WS-01B`)** | Engineering Lead & CISO | Split **`WS-01A`** (`7` runtime/auth/lock/RBAC findings + `DEC-005` `E3`) from **`WS-01B`** (`AIG-FND-003/004` gated on `PRQ-04`), keeping `WS-03` PG persistence out of Phase 1A | `PENDING_HUMAN_DECISION` |
| `REQ-06` | **`DEC-005`: `server.ts` `createApp()` Separation (`E3`)** | Engineering Lead | Approve exporting `createApp()` decoupled from `startServer()` (`L7439`) inside `WS-01A` to enable unmocked `E3` dispatch | `PENDING_HUMAN_DECISION` |
| `REQ-07` | **`DEC-002`: ISO/IEC 42001 PG Persistence & UI Consolidation** | Engineering Lead & Product Owner / CISO | Approve migrating `7` RAM Maps/global `/suppliers`/unkeyed `localStorage` to PG + consolidating `4` orphaned modules (`WS-05`) | `PENDING_HUMAN_DECISION` |
| `REQ-08` | **`DEC-003`: `CryptographicWormLedger` PG & KMS Custody** | CISO & Database Architect | Approve append-only immutable PG table + KMS/HSM signing (`WS-03`, `PRQ-01`/`PRQ-04`) | `PENDING_HUMAN_DECISION` |
| `REQ-09` | **`DEC-004` & `DEC-006`: AI Gateway & Canonical Migrations** | CISO, AI Security Lead & Database Architect | Route all `6/6` backend callers via `ProviderRouter` + `OutboundDataProtection` (`Mode P`); renumber proposed migrations sequentially `>= 018+` without editing `001`–`012` | `PENDING_HUMAN_DECISION` |
| `REQ-10` | **Prerequisite Owners & Provisioning (`PRQ-01`..`PRQ-07`)** | Engineering Lead, DevSecOps, DPO, CISO | Assign named owners & target dates for `PRQ-01` (PG 15+), `PRQ-02` (Tenant A/B seed), `PRQ-03` (Playwright Chrome), `PRQ-04` (KMS/AI mock), `PRQ-06` (mutating gate), `PRQ-07` (DLP annotators/DPO) | `PENDING_HUMAN_DECISION` |
| `REQ-11` | **Phase 1 Implementation Authorisation (`WS-01A`)** | Named Authoriser & Second Approver (CISO for P0) | Complete & sign Section E of [`EXEC_003_PHASE_1_AUTHORISATION_PACKAGE.md`](./EXEC_003_PHASE_1_AUTHORISATION_PACKAGE.md) **after** `REQ-01`–`REQ-06` are resolved and clean isolated worktree exists | `PENDING_HUMAN_DECISION` |

---

## Detailed Options, Consequences & Evidence per Request

1. **`REQ-01` Severity (`AIG-FND-009`):** *Question:* Confirm `16 P0 / 14 P1 / 8 P2` (CSV) vs historical `.md` §1 typo (`15/15/8`). *Options:* (a) Confirm `16 P0` (`PROPOSAL`); (b) Downgrade `AIG-FND-009` to `P1` (requires formal CISO risk acceptance of a failing `46/47` RBAC gate). *Review:* `EXEC_003_SEVERITY_RECONCILIATION.md`, `DEFECT_AND_RISK_REGISTER.csv`, `rbac_test.log`.
2. **`REQ-02` Phase 0 Acceptance:** *Question:* Accept Closure Report `b68b67e4...`? *Options:* (a) `ACCEPT` unconditioned (hides `CLS-01`–`05`); (b) `ACCEPT_WITH_CONDITIONS` (`PROPOSAL` — preserves all open product failures & discloses cache/JSDOM caveats); (c) `REJECT` & re-run baseline in fresh worktree (delays Phase 1 without new technical insight). *Review:* `EXEC_003_PHASE_00_ACCEPTANCE_REVIEW.md`, Closure Report.
3. **`REQ-03` (`DEC-001`):** *Question:* Reconcile `EXEC-002` & `EXEC-003`. *Options:* (a) Supersede `EXEC-002`; (b) Absorb `EXEC-002` WPs into `EXEC-003` (`PROPOSAL`); (c) Parallel split (risks dual-edit collisions on `server.ts`, RBAC, migrations). *Review:* `EXEC_003_PROGRAMME_CROSSWALK.md`, `DECISIONS.md`.
4. **`REQ-04` (`DEC-007`):** *Question:* Accept baseline snapshot & resolve WT ownership conflict on `WS-01` paths? *Options:* (a) Confirm exact WT promotion manifest for `WT_ONLY` AIG files & `UNKNOWN` auth/RBAC edits (`authMiddleware.ts`, `rbacMiddleware.ts`, `authRoutes.ts`, `server.ts`, `package.json`), then create isolated worktree (`PROPOSAL`); (b) Branch from raw `HEAD eaa2b34d` cleanly without WT files (drops existing AIG codebase); (c) Edit inside shared dirty WT (**prohibited** — risks destroying SSG/LIRA/ZTNA work). *Review:* `EXEC_003_DECISION_GOVERNANCE_REVIEW.md` §2.
5. **`REQ-05` (`DEC-008`):** *Question:* Split `WS-01` into `WS-01A` (`7` findings, test key provider, no external HSM) & `WS-01B` (`AIG-FND-003/004`, gated on `PRQ-04`)? *Options:* (a) Approve split (`PROPOSAL` — unblocks fixing `599`/`423`/`db=null`/`46-47` RBAC immediately after WT/decision approval); (b) Keep unsplit (blocks `WS-01` entirely until `PRQ-04` Vault SDK & cloud HSM arrive). *Review:* `EXEC_003_PHASE_1_ENTRY_CRITERIA.md`.
6. **`REQ-06`–`REQ-09` (`DEC-002`..`DEC-006`):** *Review:* `DECISIONS.md`, `EXEC_003_DECISION_GOVERNANCE_REVIEW.md` §1.
7. **`REQ-10` Prerequisites:** Assign named owners in `EXEC_003_ENVIRONMENT_PREREQUISITES.md` (`0 / 7` currently ready).
8. **`REQ-11` Phase 1 Authorisation:** Complete Section E (`EXEC_003_PHASE_1_AUTHORISATION_PACKAGE.md`) only after resolving `REQ-01`–`REQ-06` and confirming isolated worktree path/base commit.
