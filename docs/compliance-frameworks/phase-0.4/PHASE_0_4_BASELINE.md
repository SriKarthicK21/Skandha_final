# SKANDA ENTERPRISE GRC — PHASE 0.4 AUTHORITATIVE BASELINE

**Document ID:** `SKD-CF-P04-001`  
**Programme:** Enterprise Regulatory Compliance Framework Engine  
**Branch / HEAD:** `ai-guardian/gate-3b` (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`)  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNTOUCHED)  
**Pre-Edit Integration Worktree Fingerprint (Phase 0.3):** `16A5440DAE8E4488F8F4DC5A7D329046E7AA12E99605AF6A478E4DAA42B5D470`  
**Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Repository & Working Tree Reconciliation

| Baseline Dimension | Verified Measurement | Status / Match |
| :--- | :--- | :--- |
| Git Branch | `ai-guardian/gate-3b` | `MATCH` |
| Git HEAD | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` | `MATCH` |
| Real Working Tree Dirty Entries (`git status`) | `336` total (`aiGuardian: 66`, `complianceFrameworks: 10`, `onboarding: 6`, `controlMapping: 4`, `policyGen: 20`, `ztna: 53`, `landingStage: 8`, `docs: 58`, `corePlatform: 76`, `other: 35`) | `MATCH` (Uncommitted repo blocker) |
| Authoritative Database (`data/skanda.sqlite`) | Never opened, copied, or queried (`SHA-256: BB650343...9857`) | `MATCH` (`UNMODIFIED`) |
| `server/rbac/permissions.ts` on Real WT | Unmodified (`default: return ROLES.GRC_ANALYST` active) | `MATCH` (`OPEN_AWAITING_AIG-DEC-007`) |
| Phase 0.3 Deliverables (`docs/compliance-frameworks/phase-0.3/`) | **`17` files verified** (reconciled against Phase 0.3 prose saying `"16"`: 14 Section 12 deliverables + 3 Section 1 deliverables) | `RECONCILED` |
| Pending Human Decision Inventory | **`15` distinct IDs** (`AIG-DEC-007` + `CF-DEC-01`..`CF-DEC-14`) + **`1` repository-level cross-programme commit strategy blocker** (reconciles Phase 0.3 table row summary of `"14"`) | `RECONCILED` |
| Highest Existing ADR Identifier | **`ADR-010`** (`docs/skanda-transformation/adr/ADR-010-fail-closed-api-auth.md`, plus `ADR-001..009` AI Guardian, `ADR-006..010` ZTNA). New Phase 0.4 ADRs begin at **`ADR-011` (`PROPOSED`)**. | `VERIFIED` |

---

## 2. Official External Regulatory Edition Verification (Read-Only Search)

Authorized public-domain reference checks confirm the active target regulatory editions to align future licensed/official ingestion sprints against (zero standard text imported into runtime):
- **India DPDP Rules, 2025:** Notified November 13/14, 2025 (`G.S.R. 846(E)`): Phase 1 (Nov 2025 — Data Protection Board of India), Phase 2 (Nov 2026 — Rule 4 Consent Manager), Phase 3 (May 2027 — full operational obligations).
- **ISO/IEC 27701:2025:** Released October 2025 as a standalone Privacy Information Management System (PIMS) management system standard (superseding the 2019 ISO 27001/27002 extension structure).
- **NIST SP 800-53 Rev. 5 Release 5.2.0:** Issued August 2025 (updating 5.1.1 with controls `SA-15(13)`, `SA-24`, `SI-02(07)`, and `SI-07(12)`).

---

## 3. Entitlement & Cross-Programme Head Boundaries

- **`server/services/BillingEntitlementsService.ts`:** Tracked at `HEAD` (`true`), reads/writes `data/billing_entitlements.json` via `fs` when instantiated. Excluded from direct call inside Phase 0.4 capability manifest to guarantee zero side effects inside `data/`.
- **`EntitlementPort.ts`:** Untracked in real working tree (`HEAD: false`). Deferred to Entitlement Owner via optional dependency injection hook (`entitlementReader` in `AuthoritativeFrameworkRegistry.exportCapabilityManifest`).
- **Pre-existing Migration Posture (`HEAD` vs Real WT):** `HEAD` (`scratch/cf-phase-0-2-integration/server/db/migrations/`) contains live SQL `001`–`012`; real WT additionally contains untracked `013`–`016` (UCME & cross-framework RLS fixes) while `docs/` contains colliding proposed prefixes `017` and `018`.

---

## 4. Runtime & Test Environment Diagnostics Baseline

| Component | Baseline Observation | Verdict |
| :--- | :--- | :--- |
| Default Shell Node | `v26.13.0` (`ABI 147`) — fails `better-sqlite3` (`ABI 127`) with `NODE_MODULE_VERSION` mismatch | `UNSUPPORTED_RUNTIME` |
| Supported Tooling Runtime | `C:\Users\karthikeyan.j\AppData\Local\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe` (`v22.23.5`, `ABI 127`) | `VERIFIED_LOCAL` |
| Vitest Windows Sandbox Defect | Empirically proven on `node_modules/vitest/dist/spy.js`: `fs.realpathSync()` succeeds while **`fs.realpathSync.native()` throws `EPERM`** inside this Windows sandbox; Vite 6 `getRealPath()` calls `realpathSync.native` inside spawned Vitest worker threads. | `ROOT_CAUSE_PROVEN` |
| Accessibility Scanner (`axe-core`) | `hasAxe: false` (`axe-core` / `@axe-core` absent from `package.json`; zero new dependencies authorized in Phase 0.4) | `DOCUMENTED_LIMITATION` |
