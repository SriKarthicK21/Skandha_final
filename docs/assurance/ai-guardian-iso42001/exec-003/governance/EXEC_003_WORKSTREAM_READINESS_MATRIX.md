# SKANDA-AI-GUARDIAN-EXEC-003 — Workstream Readiness Matrix (`WS-01` to `WS-08`, Workstream D)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-GOV-MATRIX` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.5 (`directive v2.0`, §7) |
| **Timestamp (IST)** | `2026-12-02T20:03:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Status Listing SHA-256** | `45bf361db4e2575091cf09c70471f1ee81046b9801069fb288d6e2388405df54` (`442` entries) |
| **Closure Report SHA-256** | `b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0` *(excluding final hash line)* |
| **Evidence References** | `EXEC_003_REMEDIATION_DEPENDENCY_PLAN.md`, `EXEC_003_PHASE_00_CLOSURE_VERIFICATION.md`, `EXEC_003_SEVERITY_RECONCILIATION.md`, `EXEC_003_ENVIRONMENT_PREREQUISITES.md` |
| **Status** | `ALL_WORKSTREAMS_NOT_AUTHORISED` (`Phase 0.5 governance baseline`) |
| **Limitations** | Authorisation column fixed to `NOT_AUTHORISED`; overall status derived by weakest dimension rule |
| **Pending Decisions** | `DEC-001`..`DEC-008`, `PRQ-01`..`PRQ-07`, Phase 0 Acceptance, Implementation Authorisation |

---

## 1. Derivation Rule & Controlled Status Vocabularies (§7)

- **Six Dimensions Assessed Separately:**
  - *Technical:* `NOT_ASSESSED`, `READY`, `PARTIAL`, `NOT_READY`
  - *Infrastructure:* `AVAILABLE`, `PENDING:<PRQ>`, `NOT_REQUIRED`
  - *Evidence:* `SUFFICIENT`, `PENDING:<gap>`
  - *Governance:* `DECIDED`, `PENDING:<DEC>`
  - *Dependencies:* `CLEAR`, `BLOCKED_BY:<WS/DEC/PRQ>`
  - *Authorisation:* `NOT_AUTHORISED` *(only value permitted without signed Phase 1 human authorisation)*
- **Overall Status Precedence (Weakest Dimension Wins):** Missing upstream deps -> `BLOCKED_BY_DEPENDENCY` · Missing `PRQ-xx` env -> `BLOCKED_BY_ENVIRONMENT` (or `TECHNICALLY_READY_PENDING_INFRASTRUCTURE` if code/design is otherwise `READY` and isolated prep exists) · Missing evidence -> `TECHNICALLY_READY_PENDING_EVIDENCE` · Pending `DEC-nn` -> `TECHNICALLY_READY_PENDING_GOVERNANCE` · Remaining items gated solely by missing human authorisation -> `BLOCKED_BY_PROGRAMME_AUTHORISATION`.

---

## 2. Workstream Readiness Summary Matrix (`WS-01`–`WS-08`) `[VERIFIED FACT]`

| WS | Scope & Effective Findings (`P0`/`P1`/`P2`) | Technical | Infrastructure | Evidence | Governance | Dependencies | Authorisation | Overall Derived Status |
|---|---|---|---|---|---|---|---|---|
| **`WS-01` *(Unsplit)*** | Auth, Lock, RBAC & Crypto (`9`: `7 P0` `AIG-003,004,005,007,008,009`, `AIA-007,008`; `1 P1` `AIG-006`) | `READY` | `PENDING:PRQ-04,PRQ-02` | `SUFFICIENT` *(root causes E0–E2)* | `PENDING:DEC-001,DEC-005,DEC-007,DEC-008` | `BLOCKED_BY:PRQ-04,DEC-005,WT-Conflict` | **`NOT_AUTHORISED`** | **`BLOCKED_BY_ENVIRONMENT`** *(resolved into `WS-01A`/`01B` in §8)* |
| **`WS-02`** | Multi-Tenant PG RLS & Cache (`2`: `2 P0` `AIG-002`, `AIA-001`) | `PARTIAL` *(needs PG env)* | `PENDING:PRQ-01,PRQ-02` | `PENDING:E4-PG` | `PENDING:DEC-001,DEC-002,DEC-006,DEC-007` | `BLOCKED_BY:WS-03,PRQ-01` | **`NOT_AUTHORISED`** | **`BLOCKED_BY_DEPENDENCY`** |
| **`WS-03`** | PG Schemas, Collisions, Telemetry PK & WORM (`5`: `3 P0` `AIG-001,002`, `AIA-003`; `2 P1` `AIG-019`, `AIA-012`) | `READY` | `PENDING:PRQ-01` | `PENDING:E4-PG` | `PENDING:DEC-001,DEC-003,DEC-006,DEC-007` | `BLOCKED_BY:PRQ-01,DEC-006` | **`NOT_AUTHORISED`** | **`TECHNICALLY_READY_PENDING_INFRASTRUCTURE`** |
| **`WS-04`** | Unified AI Gateway (`2`: `1 P0` `AIA-009`; `1 P1` `AIG-012` backend) | `READY` | `PENDING:PRQ-04` | `SUFFICIENT` *(6/6 bypasses traced E0)* | `PENDING:DEC-001,DEC-004,DEC-005,DEC-007` | `BLOCKED_BY:WS-01,WS-03,DEC-005` | **`NOT_AUTHORISED`** | **`BLOCKED_BY_DEPENDENCY`** |
| **`WS-05`** | ISO 42001 PG Persistence, SoD, `PUT` DTO & UI (`5`: `2 P0` `AIA-001,002`; `2 P1` `AIA-010,011`; `1 P2` `AIA-014`) | `PARTIAL` *(SoD/DTO ready; UI needs E5)* | `PENDING:PRQ-01,PRQ-03` | `SUFFICIENT` *(API bugs E2; UI `E5` gap)* | `PENDING:DEC-001,DEC-002,DEC-005,DEC-007` | `BLOCKED_BY:WS-01,WS-02,WS-03` | **`NOT_AUTHORISED`** | **`BLOCKED_BY_DEPENDENCY`** |
| **`WS-06`** | Extension Policy Sync, Stratified DLP, Outbox, DOM (`9`: `2 P0` `AIG-010,011`; `5 P1` `AIG-012,013,014`, `AIA-004`; `2 P2` `AIG-021,022`, `AIA-005`) *(note `AIA-004` E5 needed)* | `PARTIAL` *(selectors/DLP unvalidated E5)* | `PENDING:PRQ-03,PRQ-07` | `PENDING:E5-Chrome,DLP-Corpus` | `PENDING:DEC-001,DEC-007,PRQ-07` | `BLOCKED_BY:WS-01,WS-04,PRQ-03,PRQ-07` | **`NOT_AUTHORISED`** | **`BLOCKED_BY_DEPENDENCY`** |
| **`WS-07`** | Admin Policy Control Plane, Rate Limit/DLQ & GRC/CAPA (`6`: `4 P1` `AIG-016,017,018`, `AIA-013`; `2 P2` `AIG-023`, `AIA-006`) | `PARTIAL` *(compiler.ts standalone; control plane unbuilt)* | `PENDING:PRQ-01,PRQ-04` | `PENDING:E3-E4-CrossModule` | `PENDING:DEC-001,DEC-007` | `BLOCKED_BY:WS-01,WS-03,WS-04,WS-05` | **`NOT_AUTHORISED`** | **`BLOCKED_BY_DEPENDENCY`** |
| **`WS-08`** | Unmocked CI (`E3`–`E5`), Demo Gating, A11y & SRE (`3` dedicated: `1 P1` `AIG-020`; `2 P2` `AIG-015,024` + cross-cutting `AIA-011/014`) | `NOT_READY` *(downstream CI + SRE unbuilt)* | `PENDING:PRQ-01,PRQ-03,PRQ-06` | `PENDING:E3-E5-All` | `PENDING:DEC-005,PRQ-06` | `BLOCKED_BY:WS-01..WS-07` | **`NOT_AUTHORISED`** | **`BLOCKED_BY_DEPENDENCY`** |

---

## 3. Detailed Workstream Cards (`WS-01` to `WS-08`)

1. **`WS-01` — Auth, Device Trust, Lock Guard, RBAC & Cryptography:**
   - *Scope & Findings:* `AIG-FND-003 (P0)`, `AIG-FND-004 (P0)`, `AIG-FND-005 (P0)`, `AIG-FND-006 (P1)`, `AIG-FND-007 (P0)`, `AIG-FND-008 (P0)`, `AIG-FND-009 (P0)`, `AIA-FND-007 (P0)`, `AIA-FND-008 (P0)`.
   - *Entry Criteria:* Clean isolated worktree (`DEC-007`), `DEC-001`/`DEC-005`/`DEC-008` approvals, Phase 0 Acceptance; `PRQ-04` for key-vault subset (`WS-01B`).
   - *Exit Criteria (`Min E-Level`):* Zero endpoint hangs (`<50ms` `401` on unauth), typed `ActivationScope` (`>=E3`), fail-closed `db=null` (`503`), mandatory DPoP `ath` + raw-body HMAC (`>=E3`), `47/47` RBAC pass (`>=E2`/`E3`), non-plaintext envelope wrap (`WS-01B`, `>=E3`).
   - *Blocking Conditions:* Shared WT ownership conflict on `WS-01` paths (`BLOCKED_BY_REPOSITORY_GOVERNANCE`), unapproved `DEC-001/005/007/008`, `PRQ-04` (`MISSING`).
2. **`WS-02` — Multi-Tenant Isolation & PG `RLS`:**
   - *Entry Criteria:* `WS-03` schema + `PRQ-01` PG 15+ (`skanda_app` `NOBYPASSRLS`) + `DEC-002`/`DEC-006`.
   - *Exit Criteria (`Min E-Level`):* Non-superuser PG `E4` proves zero cross-tenant leaks across all tenant tables (`FORCE RLS`, zero `IS NULL OR`); UI storage cleared across tenant switches (`E5`).
3. **`WS-03` — Canonical PG Schemas, Migrations, Telemetry PK & Durable WORM:**
   - *Entry Criteria:* `DEC-003`, `DEC-006`, `DEC-001`, `DEC-007`, `PRQ-01` (PG for forward/down & WORM triggers).
   - *Exit Criteria (`Min E-Level`):* Conflict-free PG migrations (`>= 018+`), composite `(tenant_id, event_id)` PK verified multi-tenant, WORM trigger blocks `UPDATE`/`DELETE` & survives process restart (`>=E4`).
4. **`WS-04` — Unified AI Security Gateway:**
   - *Entry Criteria:* `DEC-004`, `DEC-005`, `WS-01` auth/RBAC, `PRQ-04` mock/sandbox strategy; `WS-03` for durable WORM telemetry audit events.
   - *Exit Criteria (`Min E-Level`):* AST lint blocks raw SDK/fetch imports (`E0`); all `6/6` backend callers route via `ProviderRouter` + `OutboundDataProtection` (`Mode P` `503` + `RESTRICTED` block verified at `>=E3`).
5. **`WS-05` — ISO/IEC 42001 DB Persistence, SoD Workflow, `PUT` DTO & UI Honesty:**
   - *Entry Criteria:* `DEC-002`, `DEC-005`, `WS-01`, `WS-02`, `WS-03`; `PRQ-01`/`PRQ-03` for persistence & accessible UI.
   - *Exit Criteria (`Min E-Level`):* `POST /ai-sia` enforces distinct approver (`>=E3`); `PUT /ai-systems/:id` rejects immutable `id` overwrite (`>=E3`); PG persistence (`>=E4`); zero hardcoded `'Grade A+'` scores + WCAG 2.1 AA verified (`>=E5`).
6. **`WS-06` — MV3 Browser Extension Enforcement & Stratified DLP:**
   - *Entry Criteria:* `WS-01`, `WS-04`, `PRQ-03` (Playwright Chromium/Edge), `PRQ-07` (annotators + DPO/CISO corpus sign-off).
   - *Exit Criteria (`Min E-Level`):* Verhoeff/Luhn + contextual detectors evaluated on frozen `n >= 139/class` corpus meeting signed Wilson 95% CI thresholds (`>=E1`+`E5`); `contenteditable` write-back, JWS policy sync & durable IndexedDB outbox verified in Chromium (`>=E5`).
7. **`WS-07` — Control Plane, Rate Limit/DLQ & Closed-Loop GRC/CAPA:**
   - *Entry Criteria:* `WS-01`, `WS-03`, `WS-04`, `WS-05`, `PRQ-01`.
   - *Exit Criteria (`Min E-Level`):* Policy CRUD/SoD/JWS sign/revoke endpoints, telemetry 429 throttle/DLQ, malformed rule `400` validation (`AIA-FND-006`), and blocked-egress CAPA/Risk/WORM fan-out verified (`>=E3`/`E4`).
8. **`WS-08` — Unmocked CI (`E3`–`E5`), Demo Gating, Accessibility & SRE:**
   - *Entry Criteria:* `WS-01`..`WS-07` complete, `DEC-005`, `PRQ-01`, `PRQ-03`, `PRQ-06`.
   - *Exit Criteria (`Min E-Level`):* Full CI suite passes with `0` skipped security gates (`>=E3`–`E5`), zero unflagged demo data (`>=E5`), `/metrics` + retention purge verified (`>=E3`/`E4`), runbooks audited.
