# SKANDA AI GUARDIAN — P0 Remediation Plan & Rollback Strategy (`AIG_P0_REMEDIATION_PLAN.md`)

| Control Field | Value |
|---|---|
| **Document ID** | `SKD-AIG-E2-P0PLAN` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:14:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`aig-exec-002-integration`) |
| **Release** | `R0 — Baseline Reconciliation` |
| **Status** | `PENDING_APPROVAL` *(Awaits R0 Exit Acceptance + `PRQ-01`..`PRQ-08`)* |

> **Label Legend:** **`[FACT]`** Verified code/test evidence from `EXEC-001` or `R0` capture | **`[ASSUMPTION]`** Prerequisite availability premise | **`[RECOMMENDATION]`** Proposed architecture, execution sequence, or rollback step.

---

## 1. Execution Sequence & Dependency Graph (`[RECOMMENDATION]`)

Execution follows P0 dependencies strictly **one logical fix per finding** inside the isolated workspace (`scratch/skanda-aig-exec002`, branch `aig-exec-002-integration`) ONLY after R0 exit approval and `PRQ-01` owner confirmation:

```mermaid
flowchart TB
  R0["R0 Exit + PRQ-01 Owner Sign-off"]:::gate --> W9["WP-R1-09 [P0-04 / AIG-FND-009]\nFix shared getEffectivePermissions()\n(47/47 RBAC pass)"]:::crit
  R0 --> W1["WP-R1-01 [P0-01 / AIG-FND-001]\nPromote & commit audited WT AIG code\nvia staged PRQ-01 review"]:::crit
  W1 --> W2["WP-R1-02 [P0-01 / AIG-FND-002]\nRe-number PG 018+ migrations, FORCE RLS,\npg_tables guard, inject TenantDb (ADR-002)"]:::crit
  W1 --> W3["WP-R1-03 [P0-02 / AIG-FND-003]\nDelete akv-wrap:hex; Azure Key Vault KEK/DEK\n& fail-closed guard (ADR-003)"]:::crit
  W3 --> W4["WP-R1-04 [P0-02 / AIG-FND-004]\nRemote Key Vault ES256 signing & key registry;\nhard-fail LocalDevKeyProvider in prod"]:::crit
  W2 & W4 --> W5["WP-R1-05 [P0-03 / AIG-FND-005]\nFail-closed 503 on missing DB;\natomic PG jti replay store"]:::crit
  W4 & W5 --> W6["WP-R1-06 [P0-03 / AIG-FND-006]\nMandatory DPoP ath, scope enforcement,\nraw-body SHA-256 bdy claim (ADR-004)"]:::crit
  W2 & W6 --> W7["WP-R1-07 [P0-03 / AIG-FND-007]\nSplit human JWT vs device DPoP routes;\nfix extension DPoP & gateway URL"]:::crit
  W7 & W9 --> W8["WP-R1-08 [P0-04 / AIG-FND-008]\nDevice RBAC + EMPLOYEE_MONITORING lock;\npseudonym default (ADR-005)"]:::crit
  W7 --> W10["WP-R1-10 [P0-05 / AIG-FND-010]\nWire content.ts to ExtensionPolicyStore JWS\n& controlled egress toggle"]:::crit
  W10 --> W11["WP-R1-11 [P0-05 / AIG-FND-011]\nShare Verhoeff Aadhaar + Luhn +\ncomplete redactText across engine"]:::crit

  classDef gate fill:#7C2D12,stroke:#F59E0B,color:#ffffff,stroke-width:2px;
  classDef crit fill:#1F3864,stroke:#00788A,color:#ffffff,stroke-width:2px;
```

- **Critical Path:** `R0 -> WP-R1-01 -> WP-R1-02 / WP-R1-03 -> WP-R1-04 -> WP-R1-05 -> WP-R1-06 -> WP-R1-07 -> WP-R1-08 / WP-R1-10 -> WP-R1-11`.
- **Parallel Track (`Shared Code Approval Needed §3.4`):** `WP-R1-09` (`AIG-FND-009`) targets uncommitted regression in shared `src/utils/rbacFrontend.ts:418-429` and can execute immediately once shared-file approval is recorded.

---

## 2. Work-Package Remediation Specifications (`WP-R1-01` – `WP-R1-11`)

Before coding each work package in R1, an individual WP pre-execution brief must verify target paths, architecture rationale, security review, tests, and rollback.

| WP ID | Finding & Group | Design Approach & ADRs | Target Files (Verified Baseline Paths) | Required Tests to Reach `VERIFIED_RESOLVED` | Per-Finding Rollback (`R1`) |
|---|---|---|---|---|---|
| **`WP-R1-09`** | `AIG-FND-009` (`P0-04`) | Remove `...roleDefaults` expansion when canonical dot-syntax `serverPermissions` are present in `src/utils/rbacFrontend.ts:425-427`; keep legacy colon-string fallback untouched. **Never weaken `server/rbac/permissions.ts`.** *(Touches shared platform code -> requires explicit R0 approval §3.4.)* | `src/utils/rbacFrontend.ts`, `tests/rbac-authorization.test.ts` | `tests/rbac-authorization.test.ts` `47/47 PASS` + full platform suite (`npm run test`). | `git revert` commit on `aig-exec-002-integration`; shared tree untouched. |
| **`WP-R1-01`** | `AIG-FND-001` (`P0-01`) | Staged, component-by-component promotion from main WT into `scratch/skanda-aig-exec002` ONLY for `PRQ-01` confirmed items (`AIG_COMPONENT_PROMOTION_REGISTER.xlsx`), excluding `.ws2-scan*.mjs` and unrelated diffs. Record original SHA-256 per commit. | `extension/**`, `server/services/aiGuardian/**`, `server/routes/{device,telemetry,policy}Routes.ts`, `server/middleware/{deviceAuth,telemetryValidation}Middleware.ts`, `tests/ai-guardian/*` | `tsc --noEmit` (`root` & `extension`) `exit 0`; clean `git status` in worktree. | `git revert` / reset worktree branch commit cleanly (`HEAD` unaffected). |
| **`WP-R1-02`** | `AIG-FND-002` (`P0-01`) | Author **`ADR-AIG-002`**: replace `global.activeDatabase` with explicit dependency injection (`DbPort`/`withTenantScope(pgPool)`); write PostgreSQL migrations with `ENABLE` + `FORCE ROW LEVEL SECURITY` (`tenant_id NOT NULL`, FKs, indexes), resolving collision against `017`/`018` onboarding migrations (`evidence/r0/migration_sequence.json`); switch `SchemaPresenceGuard`s to inspect `information_schema`/`pg_tables` on Postgres and hard-block SQLite in `NODE_ENV=production`. Fix `PolicyService` missing `AND tenant_id = ?` defense-in-depth clauses. | `server/db/migrations/018..021_*.sql` *(re-numbered per sequence check)*, `server/services/aiGuardian/*/schemaPresenceGuard.ts`, `server/lib/tenantGuard.ts`, `device/telemetry/policyRoutes.ts`, `policyService.ts` | **Needs `PRQ-04`:** Postgres non-superuser `skanda_app` role tests (`Roles × Endpoints × Missing/Invalid/Cross-Tenant` contexts), outbox tenant propagation, SQLite prod hard-fail test. *(Stops at `FIXED_PENDING_VALIDATION` until `PRQ-04` supplied.)* | Run migration rollback DDL on disposable PG + `git revert`; capability locks stay `LOCKED`. |
| **`WP-R1-03`** | `AIG-FND-003` (`P0-02`) | Author **`ADR-AIG-003`**: delete `akv-wrap:<hex>` plaintext wrapper in `KeyProvider.ts:216-233`; implement `@azure/keyvault-keys` (`wrapKey`/`unwrapKey` RSA-OAEP-256 / AES-KW) with Managed/Workload Identity (`DefaultAzureCredential`), bounded DEK unwrap cache TTL, throttling backoff, fail-closed startup/runtime behaviour (zero fallback to `LocalKeyProvider`), and `LocalDevKeyProvider` production hard-fail test. | `server/services/aiGuardian/crypto/KeyProvider.ts`, `server/services/EnterpriseSecretsManager.ts`, `package.json` *(needs `PRQ-02`)* | **Needs `PRQ-02` & `PRQ-03`:** Provider contract tests, NIST KAT envelope tests, negative `NODE_ENV=production` fail-closed test (`LocalDevKeyProvider` throws), Vault integration test. | `git revert`; keep `PRODUCTION_KEY_PROVISIONING_LOCKED = LOCKED`. |
| **`WP-R1-04`** | `AIG-FND-004` (`P0-02`) | Remove ephemeral single-process RAM signing keys in `DeviceTokenService` (`tokenService.ts:32-64`) & `PolicySigningService` for non-dev; implement remote Key Vault asymmetric ES256/RS256 signing (`CryptographyClient.sign`), key versioning (`kid`), rotation/overlap registry, algorithm allowlist (`ES256`/`RS256 >=3072`), and safe audit logging. | `server/services/aiGuardian/device/tokenService.ts`, `server/services/aiGuardian/policy/signingService.ts` | **Needs `PRQ-02` & `PRQ-03`:** Cross-instance stateless verification test, key rotation overlap test, negative test rejecting `HS256`/`none` downgrade. | `git revert`; revoke test `kid`; fail-closed key lock stays active. |
| **`WP-R1-05`** | `AIG-FND-005` (`P0-03`) | Eliminate fail-open `else` branch in `deviceAuthMiddleware.ts:263-272` (`HTTP 503` when DB unavailable); replace SELECT+INSERT TOCTOU in `tokenService.ts:369-391` with atomic `INSERT ... ON CONFLICT DO NOTHING` in Postgres (`memoryReplayCache` removed for multi-worker/prod). | `server/middleware/deviceAuthMiddleware.ts`, `server/services/aiGuardian/device/tokenService.ts` | Reproducible tests: DB down -> `503`; `REVOKED`/`SUSPENDED` device -> `401/403`; concurrent duplicate DPoP `jti` race -> exactly `1` accepted, all others `401`. | `git revert`; capability locks fail closed `423`. |
| **`WP-R1-06`** | `AIG-FND-006` (`P0-03`) | Author **`ADR-AIG-004`**: make RFC 9449 `ath` (`SHA-256(accessToken)`) **mandatory**, validate `htm`/`htu`/`iat`/`jti` & endpoint `claims.scope`, enforce **raw-body byte integrity** captured prior to body parsing (signed `bdy` SHA-256 digest in device proof or HMAC for server webhooks), derive tenant strictly from verified device credential (`mismatch -> 403`). | `server/services/aiGuardian/device/tokenService.ts`, `server/middleware/deviceAuthMiddleware.ts`, `server/routes/{telemetry,policy}Routes.ts`, `server.ts` | All §6.3 negative matrix tests (bad sig, missing sig, tampered raw body, tampered query/path, expired/future `iat`, replayed `jti`, concurrent dup, cross-tenant, mismatch tenant, revoked/unknown device, `503` DB down, bad `alg`/`ath`/`cnf.jkt`, downgrade, oversized body). | `git revert` on `aig-exec-002-integration`; update `CLM-03` alignment in landing governance backlog. |
| **`WP-R1-07`** | `AIG-FND-007` (`P0-03`) | Separate `/api/v1/ai-guardian/device/*` & `/telemetry/*` & `/policy/*` device-authenticated routes cleanly from `authenticateTenant` human JWT gate (`server.ts:158-197,392-398`); fix `ActivationLockGuard.assertUnlocked(TenantScope)` type mismatch (`deviceRoutes.ts:51`); update `extension/lib/{telemetry,policy}/client.ts` to send `DPoP` + body digest to configured allowlisted endpoint (`wxt.config.ts`). | `server.ts`, `server/routes/{device,telemetry,policy}Routes.ts`, `extension/lib/{telemetry,policy}/client.ts`, `extension/wxt.config.ts` | E2E route isolation tests verifying device routes accept device DPoP only (reject human session JWT) and human routes reject device DPoP; extension client->gateway handshake test. | `git revert`; keep `egressDisabled` kill switch ON. |
| **`WP-R1-08`** | `AIG-FND-008` (`P0-04`) | Author **`ADR-AIG-005`**: add server-side `requirePermission()` (`admin.aig_devices.*` least-privilege permissions following `permissions.ts` convention) to all `deviceRoutes.ts` admin endpoints; strip raw `user_id` attribution by default in telemetry/registry listings in favour of salted `actor_pseudonym`; gate any re-identification via `EMPLOYEE_MONITORING` lock + dual-custody time-bound workflow (`WorkflowService`) + `DurableAuditLedger`. | `server/routes/deviceRoutes.ts`, `server/rbac/permissions.ts`, `server/services/aiGuardian/activationLock.ts`, `src/services/canonical/WorkflowService.ts` | **Needs `PRQ-06` (DPO rules):** Endpoint RBAC tests (`7 roles × endpoints`), `EMPLOYEE_MONITORING` locked API rejection (`423`), SoD requester != approver break-glass test, existing RBAC suite green. | `git revert`; lock `EMPLOYEE_MONITORING` and `EXTERNAL_INTEGRATIONS`. |
| **`WP-R1-10`** | `AIG-FND-010` (`P0-05`) | Connect `extension/entrypoints/content.ts` deterministic evaluator directly to verified JWS bundle in `ExtensionPolicyStore` (with immutable credential block fallback only when offline/degraded); wire `background.ts` to `ExtensionPolicyClient` & `ExtensionTelemetryClient` with egress **OFF by default** (explicit build flag + server flag + per-tenant kill switch). | `extension/entrypoints/{background,content}.ts`, `extension/lib/policy/{store,lifecycle}.ts` | Verified JWS bundle sync, anti-rollback version test (older policy rejected), `WARN -> BLOCK` live evaluation switch, honest degraded-UI state when not enrolled/egress disabled. | `git revert`; toggle build-time + server egress kill switches OFF. |
| **`WP-R1-11`** | `AIG-FND-011` (`P0-05`) | Port shared Verhoeff Aadhaar validation (spaced & unspaced with context), strict card IIN/length/Luhn + `<= first-6/last-4` masking, bank+IFSC/IBAN mod-97, PAN, secrets/entropy, and source-code heuristics; fix `redactText()` to cover every category; validate on versioned synthetic **dev vs held-out** corpus (`PRQ-06`) against human-approved thresholds (`PRQ-07`). | `extension/lib/detectors.ts`, `server/services/ai/gateway/OutboundDataProtection.ts` *(shared detector helper)* | **Needs `PRQ-06` & `PRQ-07`:** Held-out synthetic corpus metrics per data class (`Precision`, `Recall`, `FPR`, `FNR`), `100%` redaction test per class, latency test. | `git revert`; keep stricter fail-safe block rule for private keys/secrets. |

---

## 3. Programme-Level Rollback Strategy (§5 & §3.4)

1. **Main Workspace Invariant (`[FACT]`):** During `R0`–`R5`, the primary user workspace (`c:\Users\karthikeyan.j\Downloads\Skandha`) is **never edited** outside `docs/ai-guardian/remediation/exec-002/`. If needed, raw `R0` snapshots (`working-tree.patch`, `staged.patch`, `untracked_aig_snapshot.zip`) preserve exact pre-EXEC-002 bytes with verified SHA-256 digests (`evidence/r0/r0_snapshot_hashes.json`).
2. **Worktree Commit & Tag Isolation (`scratch/skanda-aig-exec002`):**
   - Every work package produces one atomic logical commit on `aig-exec-002-integration`, allowing surgical `git revert <sha>` without rewriting shared history (`git reset --hard`, `git clean`, `git stash` remain strictly prohibited).
   - Release candidates (`aig-exec002-r1-rc1`, etc.) are local tags only; zero pushes or merges occur without explicit written authorisation.
3. **Database & Capability Fail-Safe Backstops:**
   - Every PostgreSQL migration includes an audited rollback script and preflight lock/backfill validation.
   - All `8` `ActivationLockGuard` capabilities remain `LOCKED` (`HTTP 423`), and extension egress stays `OFF` by default until `R3`/`R5` security gates pass.
