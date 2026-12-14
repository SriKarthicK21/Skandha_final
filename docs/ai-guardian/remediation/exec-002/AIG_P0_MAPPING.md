# SKANDA AI GUARDIAN — P0 Finding Group Mapping (`AIG_P0_MAPPING.md`)

| Control Field | Value |
|---|---|
| **Document ID** | `SKD-AIG-E2-P0MAP` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:11:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`aig-exec-002-integration` / `ai-guardian/gate-3b`) |
| **Release** | `R0 — Baseline Reconciliation` |
| **Status** | `PENDING_APPROVAL` *(P0 count reconciled: **11 / 11**)* |

> **Label Legend:**
> - **`[FACT]`** — Verified directly against `EXEC-001` (`docs/ai-guardian/production-readiness/00-governance/ESCALATIONS.md`, `AIG_EXECUTIVE_PRODUCTION_READINESS_REPORT.md`, `tools/canonical_model.mjs`) and repository state.
> - **`[ASSUMPTION]`** — Remediation target premise contingent on human prerequisites (`PRQ-01`..`PRQ-08`).
> - **`[RECOMMENDATION]`** — Proposed engineering sequence and dependency order.

---

## 1. Reconciliation Verification Against `EXEC-001` Baseline (`[FACT]`)

- **Expected per Directive §2.1:** `11` underlying P0 findings across `5` P0 groups (`P0-01`..`P0-05`).
- **Observed in `EXEC-001` (`ESCALATIONS.md` & `canonical_model.mjs`):** **`11` open P0 findings** (`AIG-FND-001` through `AIG-FND-011`) grouped across **`5` critical escalation clusters** (`ESC-P0-01` through `ESC-P0-05`).
- **Reconciliation Result:** **`EXACT MATCH (11/11 findings; 5/5 groups)`** — zero discrepancy; zero invented, merged, or split findings.

---

## 2. P0 Mapping Table (`P0-01` – `P0-05`)

| P0 Group | Underlying Finding IDs (Exactly as Recorded) | EXEC-001 Escalation & Severity | Component(s) | Release | Work Package(s) & Dependencies |
|---|---|---|---|---|---|
| **`P0-01`** Runtime & Database Integration | `AIG-FND-001`<br>`AIG-FND-002` | `ESC-P0-01` (`Critical`, `CVSS 8.6` on `FND-002`) | `server.ts`, `extension/**`, `server/services/aiGuardian/**`, `server/routes/{device,telemetry,policy}Routes.ts`, `server/services/aiGuardian/*/schemaPresenceGuard.ts`, `docs/ai-guardian/proposed-migrations/018..021*.sql` -> `server/db/migrations/` + `server/lib/tenantGuard.ts` | **`R1`** *(minimum secure path; full integration `R2`)* | `WP-R1-01` (`FND-001`), `WP-R1-02` (`FND-002`)<br>**Depends on:** `PRQ-01` (owner confirmation to promote WT code), `PRQ-04` (PG validation instance), `PRQ-05` (reviewer) |
| **`P0-02`** Enterprise Cryptographic Key Management | `AIG-FND-003`<br>`AIG-FND-004` | `ESC-P0-02` (`Critical`, `CVSS 9.1` & `7.9`) | `server/services/aiGuardian/crypto/KeyProvider.ts`, `server/services/aiGuardian/device/tokenService.ts`, `server/services/EnterpriseSecretsManager.ts` | **`R1`** | `WP-R1-03` (`FND-003`), `WP-R1-04` (`FND-004`)<br>**Depends on:** `P0-01` (`WP-R1-01` clean baseline), `PRQ-02` (Vault SDK approval), `PRQ-03` (Non-prod Key Vault) |
| **`P0-03`** Zero-Trust Device Auth & Telemetry Integrity | `AIG-FND-005`<br>`AIG-FND-006`<br>`AIG-FND-007` | `ESC-P0-03` (`Critical`/`High`, `CVSS 8.2`, `7.5`, `8.1`) | `server/middleware/deviceAuthMiddleware.ts`, `server/services/aiGuardian/device/tokenService.ts`, `server/routes/{device,telemetry,policy}Routes.ts`, `server.ts`, `extension/lib/{telemetry,policy}/client.ts` | **`R1`** | `WP-R1-05` (`FND-005`), `WP-R1-06` (`FND-006`), `WP-R1-07` (`FND-007`)<br>**Depends on:** `P0-01` (`WP-R1-02`), `P0-02` (`WP-R1-03`, `WP-R1-04`), `ADR-AIG-003` (DPoP + body digest / HMAC decision) |
| **`P0-04`** Privacy & Authorisation Enforcement | `AIG-FND-008`<br>`AIG-FND-009` | `ESC-P0-04` (`Critical`/`High`, `CVSS 8.8` & `7.2`) | `server/routes/deviceRoutes.ts`, `server/rbac/permissions.ts`, `src/utils/rbacFrontend.ts` *(root cause of `1/47` fail)*, `tests/rbac-authorization.test.ts`, `server/services/aiGuardian/activationLock.ts`, `src/services/canonical/WorkflowService.ts` | **`R1`** | `WP-R1-09` (`FND-009` RBAC regression first!), `WP-R1-08` (`FND-008` device RBAC & privacy)<br>**Depends on:** `WP-R1-09` has zero AIG deps (fixes shared `src/utils/rbacFrontend.ts`); `WP-R1-08` depends on `P0-01` (`WP-R1-02`) & `P0-03` (`WP-R1-07`), `PRQ-06` (DPO privacy rules) |
| **`P0-05`** Browser Extension & DLP Enforcement | `AIG-FND-010`<br>`AIG-FND-011` | `ESC-P0-05` (`Critical`, `CVSS 8.3` & `7.8`) | `extension/entrypoints/{background,content}.ts`, `extension/lib/policy/*`, `extension/lib/detectors.ts`, `server/services/ai/gateway/OutboundDataProtection.ts` | **`R1`** *(minimum secure path; full adapters/MDM `R3`)* | `WP-R1-10` (`FND-010`), `WP-R1-11` (`FND-011`)<br>**Depends on:** `P0-03` (`WP-R1-07`), `PRQ-06` (synthetic corpus approval), `PRQ-07` (DLP thresholds), `PRQ-08` (test browser) |

---

## 3. Closure Rule (§2.1 & §6)

- **`[FACT]`** A P0 group (`P0-01`..`P0-05`) is marked resolved **only** when every underlying finding ID inside it reaches **`VERIFIED_RESOLVED`** (requiring both implemented code and an executed, reproducible test confirmed by a human reviewer).
- **`[FACT]`** Without human-supplied prerequisites (`PRQ-01`..`PRQ-08`), any implemented code change can advance at most to **`FIXED_PENDING_VALIDATION`** or **`BLOCKED`**, never `VERIFIED_RESOLVED`.
- **`[FACT]`** All `11` findings (`AIG-FND-001`..`AIG-FND-011`) remain **`OPEN`** at end of R0.
