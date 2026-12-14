# SKANDA-AI-GUARDIAN-EXEC-003 — Phase 0 Final Report (§13 & §14)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-PHASE-00-FINAL` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0: Remediation Baseline & Root-Cause Verification (`directive v2.0`) |
| **Exit Timestamp (UTC / IST)** | `2026-12-02T13:32:18Z` (`2026-12-02T19:02:18+05:30`) |
| **Repository Baseline** | Branch `ai-guardian/gate-3b` · `HEAD` `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`442` status entries: `156` tracked/staged modified, `286` untracked) |
| **Phase 0 Overall Exit Status** | **`BLOCKED_BY_REPOSITORY_STATE`** *(awaiting human sign-off on `DEC-001`; `E4` PG & `E5` Chromium also `BLOCKED_BY_ENVIRONMENT` per `PRQ-01`, `PRQ-03`)* |

---

## 1. Repository Preservation & Baseline Verification (§13) `[FACT | Confidence: High]`

- **`exit.sha256` vs `baseline.sha256` (`exec-003/runs/exit-check/manifest_diff.json`):** `10,223` files hashed outside `docs/assurance/ai-guardian-iso42001/exec-003/**` — **`identicalOutsideExec003: true`** (`0` added, `0` removed, `0` modified).
- **`data/skanda.sqlite` Integrity:** SHA-256 unchanged (`c4712d8dce9944292f01aa069704c6fc680bd598ce6ad3a8f9f60587f4b2599b`, `sqliteUnchanged: true`).
- **Prior Programme Preservation:** `SKANDA-AI-ASSURANCE-001` (`317` files), `EXEC-001` (`54` files), and `EXEC-002` (`26` files) untouched (`prior_programmes_sha256.json`); `scratch/skanda-aig-exec002` worktree untouched on `aig-exec-002-integration` @ `eaa2b34d` (`CHK-EXEC002-R0`).
- **Command Safety:** Zero `MUTATING` or `PROHIBITED` scripts run (`AUTHORISATION_LOG.md`).

---

## 2. Revalidation Outcome Summary (`38` Findings) `[FACT | Confidence: High]`

Per directive §5.4, the machine-readable source register `DEFECT_AND_RISK_REGISTER.csv` governs (`38` rows = **`16 P0 Critical / 14 P1 High / 8 P2 Medium`**; narrative summary mismatch `15/15/8` reconciled in `EXEC_003_PROGRAMME_CROSSWALK.md`):

| Severity | Total | `REPRODUCED` | `BLOCKED_BY_ENVIRONMENT` | `INCONCLUSIVE` | `NOT_REPRODUCED` | `CHANGED_BEHAVIOUR` |
|---|---:|---:|---:|---:|---:|---:|
| **`P0 Critical`** | 16 | **15** | **1** (`AIG-FND-011`) | 0 | 0 | 0 |
| **`P1 High`** | 14 | **9** | **1** (`AIG-FND-014`) | **4** (`AIG-FND-013, 018, 019`; `AIA-FND-013`) | 0 | 0 |
| **`P2 Medium`** | 8 | **2** | **1** (`AIG-FND-021`) | **5** (`AIG-FND-015, 022, 023, 024`; `AIA-FND-014`) | 0 | 0 |
| **Total** | **38** | **26** | **3** | **9** | **0** | **0** |

Zero findings were closed or downgraded (`VERIFIED_RESOLVED: 0`). Baseline suites observed: `tsc --noEmit` root & `extension/` `EXIT 0`; `npx vitest run` (`14/14` suites, `29/29` tests, `tests/ui/**` + `tests/unit/**` only, `E1`/`E2`) `EXIT 0`; `npx tsx tests/rbac-authorization.test.ts` **`EXIT 1`** (`46` passed, `1` failed at `src/utils/rbacFrontend.ts:426`).

---

## 3. Confirmed P0 Root Causes & Evidence Gaps (`E0`–`E5`) `[FACT | Confidence: High]`

1. **`WS-01` Auth/Lock/RBAC/Crypto (`9` findings):** Uninvoked `authenticateDevice` factory hangs `5/5` policy & telemetry endpoints (`HTTP 599` vs `3 ms` control); `deviceRoutes.ts:43-51` passes a bare `string` to `ActivationLockGuard.assertUnlocked(scope)` before auth runs, permanently locking even unlocked tenants (`423` referencing `'undefined'`); `db === null` returns `HTTP 200 { bypassed: true }`; DPoP `ath` is optional; `deviceRoutes.ts:95-370` lacks RBAC & `EMPLOYEE_MONITORING` lock; `src/utils/rbacFrontend.ts:425-427` breaks `46/47` RBAC; `KeyProvider.ts:216` emits plaintext `akv-wrap:<hex>`; `LocalKeyProvider` locks prod via RAM ES256 keys.
2. **`WS-02` Multi-Tenancy & PG RLS (`2` findings):** `iso42001Routes.ts` uses `7` global RAM Maps + identical `/suppliers` across tenants, `iso42001Service` leaks unkeyed `skanda_iso42001_systems` `localStorage`; PG `003..016` enable RLS without `FORCE ROW LEVEL SECURITY`, `003:295` retains `tenant_id IS NULL OR`, `013:374` has `SECURITY DEFINER`, and `rlsTestRunner.ts` mocks PostgreSQL (`E2`). Live PG `E4` is `BLOCKED_BY_ENVIRONMENT` (`PRQ-01`).
3. **`WS-03` Schemas, Collisions & WORM (`4` findings):** `0` AIG/ISO tables in `data/skanda.sqlite`; migration sequence collisions at `001`, `017`, `018`; `021` `PRIMARY KEY (event_id)` collides across tenants; `CryptographicWormLedger.ts:28` stores `blocks[]` purely in RAM.
4. **`WS-04` AI Egress Bypass (`2` findings):** `ProviderRouter` (`Mode P` `503`) and `OutboundDataProtection` (`RESTRICTED` block) work when invoked, yet `6/6` backend files (`server.ts`, `geminiAiChatRoutes.ts`, `complianceNewsTickerRoutes.ts`, `meetingAiScopeRoutes.ts`, `policyGenerationRoutes.ts`, `PolicyDocxGenerator.ts`) bypass both (`usesGateway: false`; `PolicyDocxGenerator` `case 'OPENAI'` invokes `@google/genai`).
5. **`WS-05` ISO 42001 Governance & UI (`4` findings):** `POST /ai-sia` (`iso42001Routes.ts:722,741,767`) allows SoD self-approval when `approvedBy` omitted (`HTTP 201`); `PUT /ai-systems/:id` overwrites immutable `id` (`'HIJACKED-EX3-ID'` `HTTP 200`); UI renders hardcoded `'Grade A+'`, `92.4`, `99.98`, `0.40%`.
6. **True Evidence Ceiling (`DEC-005` & `PRQ-01/03`):** `server.ts:7439` executes `startServer()` unconditionally without exporting `app`, capping existing HTTP tests at `E2` (`app.handle`); PostgreSQL `E4` (`psql`/`postgres`/`docker` absent) and Chromium `E5` (`playwright` absent) remain blocked by environment.

---

## 4. Phase 1 Entry Prerequisites & Immediate Next Workstream

- **Required Human Decisions ([`DECISIONS.md`](./DECISIONS.md)):** `DEC-001` *(STOP GATE: clean worktree reconciliation absorbing `EXEC-002` `WP-R1-01..11`)*, `DEC-002` (ISO/IEC 42001 PG persistence & UI reconciliation), `DEC-003` (`CryptographicWormLedger` PG durability & KMS/HSM custody), `DEC-004` (unified `ProviderRouter` + `OutboundDataProtection` enforcement across all `6` live egress paths), `DEC-005` (`createApp()` export in `server.ts` unlocking `E3`), `DEC-006` (canonical non-colliding migration sequencing `>= 018+`). *(Note: shared `src/utils/rbacFrontend.ts` regression `AIG-FND-009` is part of `DEC-001` WT reconciliation / `WS-01`.)*
- **Environment Prerequisites ([`EXEC_003_ENVIRONMENT_PREREQUISITES.md`](./EXEC_003_ENVIRONMENT_PREREQUISITES.md)):** `0 / 7 READY` (`PRQ-01` PG 15+ `NOBYPASSRLS` `MISSING`; `PRQ-02` Tenant A/B seed `PARTIAL`; `PRQ-03` Playwright Chromium `MISSING`; `PRQ-04` KMS/AI mock sandbox strategy `MISSING`; `PRQ-05` `DEC-001` & WT ownership sign-off `MISSING`; `PRQ-06` `MUTATING` script sign-off `MISSING`; `PRQ-07` DLP annotators & DPO/CISO corpus sign-off `MISSING`).
- **Recommended First Execution Scope After `DEC-001` / `PRQ-05` Approval (`[RECOMMENDATION | Confidence: High]`):** **`WS-01` (`WP-R1-03..09` + `AIA-FND-007/008`) paired with `DEC-005` (`server.ts` `createApp()` export)** and followed concurrently by **`WS-03` canonical schema authoring (`DEC-006`)**. Fixing `DEC-005` + `WS-01` clears the `599` endpoint hangs, `423` tenant lockouts, `db=null` fail-open bypass, and `46/47` RBAC failure while unlocking real unmocked `E3` verification for all subsequent workstreams.

---

## 5. Phase 0 Deliverables Index

1. [`AUTHORISATION_LOG.md`](./AUTHORISATION_LOG.md)
2. [`PHASE_00_REMEDIATION_BASELINE.md`](./PHASE_00_REMEDIATION_BASELINE.md)
3. [`DECISIONS.md`](./DECISIONS.md)
4. [`EXEC_003_PROGRAMME_CROSSWALK.md`](./EXEC_003_PROGRAMME_CROSSWALK.md)
5. [`EXEC_003_ROOT_CAUSE_ANALYSIS.md`](./EXEC_003_ROOT_CAUSE_ANALYSIS.md)
6. [`EXEC_003_FINDING_REVALIDATION_REGISTER.md`](./EXEC_003_FINDING_REVALIDATION_REGISTER.md) & [`EXEC_003_FINDING_REVALIDATION_REGISTER.csv`](./EXEC_003_FINDING_REVALIDATION_REGISTER.csv)
7. [`EXEC_003_DLP_EVALUATION_PLAN.md`](./EXEC_003_DLP_EVALUATION_PLAN.md)
8. [`EXEC_003_ENVIRONMENT_PREREQUISITES.md`](./EXEC_003_ENVIRONMENT_PREREQUISITES.md)
9. [`EXEC_003_REMEDIATION_DEPENDENCY_PLAN.md`](./EXEC_003_REMEDIATION_DEPENDENCY_PLAN.md)
10. [`EXEC_003_PHASE_00_FINAL_REPORT.md`](./EXEC_003_PHASE_00_FINAL_REPORT.md)
11. Evidence & Scripts: [`repro/capture_baseline.mjs`](./repro/capture_baseline.mjs), [`repro/repro_phase0_verify.ts`](./repro/repro_phase0_verify.ts), [`repro/verify_exit_manifest.mjs`](./repro/verify_exit_manifest.mjs), [`manifests/baseline.sha256`](./manifests/baseline.sha256), [`manifests/exit.sha256`](./manifests/exit.sha256), [`runs/exit-check/manifest_diff.json`](./runs/exit-check/manifest_diff.json), [`runs/revalidation/revalidation_results.json`](./runs/revalidation/revalidation_results.json).
