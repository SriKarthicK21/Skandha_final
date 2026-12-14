# SKANDA-AI-GUARDIAN-EXEC-003 — Consolidated Human Decision Package (Workstream G)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-P06-HUMAN-DEC-PKG` |
| **Supersedes (Versioned Successor)** | [`governance/EXEC_003_HUMAN_DECISION_REQUESTS.md`](../EXEC_003_HUMAN_DECISION_REQUESTS.md) (`sha256: 3b6d39829cad81caaf4cb051bed53c7668609cc9896bbaa7f46f2e5e60134cfa`) |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.6 (`directive v2.0`, §11) |
| **Timestamp (IST)** | `2026-12-03T09:17:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Role Separation Rule (§11)** | One person's approval **never** satisfies a decision assigned to another role unless written governance records confirm dual role custody |

---

## Mandatory Decision Execution Order (§11)

`[1] Severity Baseline` -> `[2] CISO Escalations (ESC-06-01/02)` -> `[3] WT_ONLY / Mixed / Auth Ownership Attestations` -> `[4] Repository Baseline Acceptance (DEC-001 / DEC-007)` -> `[5] Architecture Decisions (DEC-002..DEC-008)` -> `[6] Isolated Worktree Strategy` -> `[7] Phase 0 Closure Acceptance` -> `[8] WS-01A Scope Acceptance` -> `[9] Phase 1A Implementation Authorisation`

---

### Order 1 — `HDP-01`: Severity Baseline Confirmation (`AIG-FND-009` `15 -> 16` P0 Variance)
- **Required Decision-Maker(s):** **CISO / Information Security Head**
- **Question:** Confirm the `38`-finding baseline as **`16 P0 Critical / 14 P1 High / 8 P2 Medium`** per authoritative CSV (`AIG-FND-009` = `P0 Critical`, resolving `DEFECT_AND_RISK_REGISTER.md` §1 summary typo).
- **Options & Consequences:** (a) *Confirm `16 P0`* (`PROPOSAL`) — aligns CSV/§2/EXEC-002 `WP-R1-09` with `0` downgrades; (b) *Downgrade `AIG-FND-009` to `P1`* — triggers formal CISO risk acceptance of a failing `46/47` RBAC gate.
- **Consequences of Rejection:** Cannot freeze P0 exit criteria or sign Phase 1A (`AIG-FND-009` priority remains unresolved).
- **Evidence:** `DEFECT_AND_RISK_REGISTER.csv`, `EXEC_003_SEVERITY_RECONCILIATION.md` (`693e4e54...`), `rbac_test.log` (`5572699...`).
- **Approval Conditions:** Historical summary vs row discrepancy preserved permanently.
- **Response Block:** `[ ] Option (a) PROPOSE ACCEPT` / `[ ] Option (b)` · Name: `__________` Role: `CISO` Date: `________` Ref: `________`

---

### Order 2 — `HDP-02`: CISO Disposition of Unattributed `A4` Auth Escalations (`ESC-06-01` & `ESC-06-02`)
- **Required Decision-Maker(s):** **CISO / Information Security Head** (with DevSecOps containment check)
- **Question:** Determine containment & disposition of unattributed diffs in `server/authRoutes.ts` (`ESC-06-01`: public `/dev-unlock`, `/security-config`, email/IP login logs) and `server/middleware/rbacMiddleware.ts` (`ESC-06-02`: `PERMISSION_EQUIVALENCE_MAP` widening `external_auditor.*` / `ciso.finding.approve`).
- **Options & Consequences:** (a) *Verify zero prod/staging deployment, exclude `/dev-unlock` from Phase 1A, and mandate scoping audit of `PERMISSION_EQUIVALENCE_MAP`* (`PROPOSAL`); (b) *Retain as-is in clean branch* — preserves unauthenticated env-flagged lockout bypass and unreviewed coarse RBAC widening; (c) *Full security forensic freeze* — halts all work pending branch reconstruction.
- **Consequences of Rejection:** Phase 0.6 remains **`BLOCKED_BY_REPOSITORY_GOVERNANCE`** (Rule §12.2 unresolved A4 escalation).
- **Evidence:** [`ESCALATIONS.md`](./ESCALATIONS.md), `authRoutes_unstaged.patch` (`2acf2d25...`), `rbacMiddleware_unstaged.patch` (`4cb18b15...`).
- **Response Block:** `[ ] Option (a)` / `[ ] (b)` / `[ ] (c)` · Name: `__________` Role: `CISO` Date: `________` Ref: `________`

---

### Order 3 — `HDP-03`: Ownership Attestation for `WT_ONLY`, Mixed (`server.ts`, `package.json`), RBAC & Auth Files
- **Required Decision-Maker(s):** **Engineering Lead**, **CTO**, and **CISO** (for `AUTH`/`RBAC` entries)
- **Question:** Confirm file owners and select `Permitted Action` across `29` attestation rows in `EXEC_003_PHASE_06_OWNERSHIP_ATTESTATION.md`, plus explicit disposition of unintended `"22": "^0.0.0"` in `package.json`/`package-lock.json`.
- **Options & Consequences:** (a) *Attest `WS-01A` runtime/route/RBAC files (`PROMOTE_TO_ISOLATED_BRANCH_BY_PATCH` / `OWNER_TO_COMMIT`), preserve other streams (`PRESERVE_ONLY`), exclude `"22": "^0.0.0"`* (`PROPOSAL`); (b) *Leave `UNKNOWN` / `SHARED_OWNERSHIP` unresolved* — keeps all `WS-01A` findings blocked (Rule §12.3).
- **Consequences of Rejection:** Zero `WS-01A` code can enter an isolated worktree without risking unattributed IP loss or merge corruption.
- **Evidence:** `EXEC_003_PHASE_06_REPOSITORY_OWNERSHIP_REGISTER.csv`, `EXEC_003_PHASE_06_OWNERSHIP_ATTESTATION.md`.
- **Response Block:** `Attested in Ownership Register? [ ] Yes` · Eng Lead: `________` CTO: `________` CISO: `________` Date: `________`

---

### Order 4 — `HDP-04`: `DEC-001` (`EXEC-002` <-> `EXEC-003`) & `DEC-007` (Protected Baseline Acceptance)
- **Required Decision-Maker(s):** **Engineering Lead**, **CTO**, and **Product Owner / Programme Owner**
- **Question:** (i) Reconcile `EXEC-002` with `EXEC-003` (`DEC-001`); (ii) Formally accept protected baseline (`HEAD eaa2b34d`, status SHA-256 `45bf361...`, manifest `56e478da...`, closure `b68b67e4...`) and isolated-WT freeze (`DEC-007`).
- **Options & Consequences:** (a) *Absorb `EXEC-002` `WP-R1-01..11` into `EXEC-003` + bind baseline & prohibit dirty-WT work* (`PROPOSAL`); (b) *Parallel split* — high merge-conflict risk on shared `server.ts`/RBAC/SQL; (c) *Reject baseline* — forces full repo reset/re-baseline.
- **Consequences of Rejection:** Programme remains stopped at Phase 0/0.5 governance gate.
- **Evidence:** `EXEC_003_PHASE_06_DECISION_CLOSURE_REGISTER.md`, `EXEC_003_PROGRAMME_CROSSWALK.md`.
- **Response Block:** `DEC-001: [ ] (a) [ ] (b) [ ] (c)` · `DEC-007: [ ] ACCEPT` · Eng Lead: `________` CTO: `________` PO: `________` Date: `________`

---

### Order 5 — `HDP-05`: Architectural Decisions (`DEC-002`–`DEC-006`, `DEC-008`) & Prerequisites Owners (`PRQ-01`–`07`)
- **Required Decision-Maker(s):**
  - `DEC-002`: Engineering Lead, Product Owner, CISO
  - `DEC-003`: CISO, Database Architect
  - `DEC-004`: CISO, AI Security Lead
  - `DEC-005` (`createApp()` `E3` separation): Engineering Lead
  - `DEC-006` (migrations `>=018+`): Database Architect, Engineering Lead
  - `DEC-008` (`WS-01A` / `WS-01B` split): Engineering Lead, CISO
  - `PRQ-01..07` provisioning owners: DevSecOps Lead, Database Architect, Endpoint/QA Lead, DPO, CISO, Engineering Lead
- **Question:** Approve architecture patterns (`DEC-002`–`006`), `WS-01A`/`WS-01B` split (`DEC-008`), and commit named owners/dates for `PRQ-01`–`PRQ-07`.
- **Consequences of Rejection:** Rejecting `DEC-005` caps backend tests at `E2`; rejecting `DEC-008` stalls `WS-01` until `PRQ-04` live Key Vault/HSM arrives.
- **Evidence:** `EXEC_003_PHASE_06_DECISION_CLOSURE_REGISTER.md`, `EXEC_003_PHASE_06_PREREQUISITE_CLOSURE_PLAN.md`.
- **Response Block:** Signatures per role recorded in `DECISIONS.md` / `EXEC_003_ENVIRONMENT_PREREQUISITES.md`.

---

### Order 6 — `HDP-06`: Isolated Worktree Strategy (`Option 2` vs `Option 3`) & Worktree `npm ci`
- **Required Decision-Maker(s):** **Engineering Lead** & **DevSecOps Lead**
- **Question:** Approve clean worktree creation from `HEAD eaa2b34d` via Option 2 (owners commit first) or Option 3 (`PROPOSAL` — hashed owner-approved promotion patch), plus explicit approval for `npm ci` inside the isolated worktree using `HEAD` lockfile `9d8ab2b` (excluding `"22": "^0.0.0"`).
- **Consequences of Rejection:** Zero isolated workspace exists to edit code safely outside the shared `442`-entry WT.
- **Evidence:** `EXEC_003_PHASE_06_ISOLATED_WORKTREE_STRATEGY.md`, `package_json_unstaged.patch`.
- **Response Block:** `Strategy: [ ] Opt 1 [ ] Opt 2 [ ] Opt 3` · `Worktree npm ci: [ ] YES [ ] NO` · Eng Lead: `________` DevSecOps: `________` Date: `________`

---

### Order 7 — `HDP-07`: Phase 0 Closure Acceptance
- **Required Decision-Maker(s):** **Security & Engineering Reviewer** (`!=` Phase 0 executor)
- **Question:** Accept Phase 0 Closure Report (`b68b67e4...`)?
- **Options:** (a) `ACCEPT` unconditioned; (b) `ACCEPT_WITH_CONDITIONS` (`PROPOSAL` — `5` conditions incl. preserving `46/47` RBAC failure & `CLS-01`–`05`); (c) `REJECT`.
- **Consequences of Rejection:** Requires re-running Phase 0 checks in a clean environment before planning remediation.
- **Evidence:** `EXEC_003_PHASE_00_CLOSURE_VERIFICATION.md` (`b68b67e4...`), `EXEC_003_PHASE_00_ACCEPTANCE_REVIEW.md` (`92fac7a3...`).
- **Response Block:** `[ ] ACCEPT [ ] ACCEPT_WITH_CONDITIONS [ ] REJECT` · Reviewer: `________` Role: `________` Date: `________`

---

### Order 8 — `HDP-08`: `WS-01A` Scope Acceptance (`7` Findings + `DEC-005`) & `WS-01B` Deferral
- **Required Decision-Maker(s):** **CISO**, **Engineering Lead**, **Product Owner**
- **Question:** Accept `WS-01A` scope (`AIA-007/008`, `AIG-005/006/007(backend)/008/009` + `DEC-005`) while explicitly deferring `AIG-003/004` (`WS-01B`, `PRQ-04`) and `E4` PG JTI replay (`WS-03`, `PRQ-01`).
- **Consequences of Rejection:** Scope remains unvalidated; cannot bind Phase 1A authorisation.
- **Evidence:** `EXEC_003_PHASE_06_WS01A_SCOPE_VALIDATION.md`.
- **Response Block:** `[ ] ACCEPT WS-01A SCOPE` · CISO: `________` Eng Lead: `________` PO: `________` Date: `________`

---

### Order 9 — `HDP-09`: Phase 1A Implementation Authorisation *(Final Gate — Requires Orders 1–8 Complete)*
- **Required Decision-Maker(s):** **Authoriser (Engineering Lead / CTO)**, **Second Approver (`CISO` for P0 scope)**, and named **Independent Reviewer (`!=` Implementer)**
- **Question:** Sign Section E of [`EXEC_003_PHASE_1_AUTHORISATION_PACKAGE.md`](../EXEC_003_PHASE_1_AUTHORISATION_PACKAGE.md) binding `HEAD`, `status SHA-256`, `manifest SHA-256`, closure SHA-256 (`b68b67e4...`), isolated worktree path, exact approved source/test paths, and expiry.
- **Consequences of Rejection:** `PHASE_1_IMPLEMENTATION_AUTHORISATION` stays **`NOT_GRANTED`**; zero code edits permitted.
- **Response Block:** Sign directly in Section E of `EXEC_003_PHASE_1_AUTHORISATION_PACKAGE.md`.
