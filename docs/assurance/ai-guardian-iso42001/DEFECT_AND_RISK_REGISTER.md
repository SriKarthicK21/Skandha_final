# SKANDA ENTERPRISE PRODUCT ASSURANCE — Master Defect & Risk Register (Phase 11)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P11-REG` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §16) |
| **Machine-Readable Companion** | [DEFECT_AND_RISK_REGISTER.csv](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/DEFECT_AND_RISK_REGISTER.csv) |
| **Baseline Snapshot** | `SNAP-S2-20261202-1629` |
| **Date (IST)** | `2026-12-02T17:20:00+05:30` |

> **Label Legend:** **`[FACT]`** Verified against `docs/ai-guardian/production-readiness/AIG_FINDINGS_REGISTER.xlsx` (`EXEC-001`) and direct Phase 0–10 execution results.

---

## 1. Unified Summary (`38` Total Findings Reconciled, `[FACT]`)

| Finding Source | Total Count | `P0 Critical` | `P1 High` | `P2 Medium` | Closed / Verified Mitigated |
|---|---|---|---|---|---|
| **Carried `EXEC-001` AI Guardian (`AIG-FND-001`..`024`)** | **`24`** | `9` | `10` | `5` | **`0` Closed** (`AIG-FND-015` verified demo-gated in SSR; `23/24` remain **`STILL_OPEN`**) |
| **New `SKANDA-AI-ASSURANCE-001` (`AIA-FND-001`..`014`)** | **`14`** | `6` | `5` | `3` | `0` Closed |
| **CONSOLIDATED ASSURANCE REGISTER** | **`38`** | **`15`** | **`15`** | **`8`** | **`1` SSR-mitigated (`AIG-FND-015` still lacks backend live data); `37` Open** |

*(Note: Severity classification harmonised between EXEC-001 `Critical/High/Medium` and Assurance `P0/P1/P2` priorities: e.g., `AIG-FND-009` RBAC regression failing `46/47` is carried at `P0` parity per `ESC-P0-04`.)*

---

## 2. Critical `P0` Findings Ledger (`15` P0 Blockers Must Close Before Controlled Pilot / GA, `[FACT]`)

| ID | Origin | Module | Failure Summary & Verified Impact |
|---|---|---|---|
| `AIG-FND-001` | `EXEC-001` | AI Guardian | Runtime extension & backend AI Guardian source tree omitted from committed `HEAD eaa2b34d` (`dirty WT only`). |
| `AIG-FND-002` | `EXEC-001` | AI Guardian / DB | Proposed `018`–`021` outside `server/db/migrations/`, zero executable PostgreSQL `FORCE RLS`, `global.activeDatabase` unassigned. |
| `AIG-FND-003` | `EXEC-001` | AI Guardian Crypto | `AzureKeyVaultCandidateProvider` stores plaintext DEK hex (`akv-wrap:<hex>`). |
| `AIG-FND-004` | `EXEC-001` | AI Guardian Crypto | `LocalKeyProvider` uses ephemeral RAM keys & rejects `NODE_ENV=production`. |
| `AIG-FND-005` | `EXEC-001` | AI Guardian Auth | `deviceAuthMiddleware.ts:263` fails **open** (`HTTP 200 bypassed=true`) on revocation when DB is `null` (`SEC-AUTH-09`). |
| `AIG-FND-007` | `EXEC-001` | AI Guardian Contract | Extension clients send `Bearer` instead of `DPoP` to localhost URLs; transport/origin mismatch (`INT-05`). |
| `AIG-FND-008` | `EXEC-001` | AI Guardian RBAC | `deviceRoutes.ts:251-370` has zero `requirePermission()` and zero `EMPLOYEE_MONITORING` privacy lock on `user_id` & revoke. |
| `AIG-FND-009` | `EXEC-001` | Platform RBAC | `tests/rbac-authorization.test.ts` fails `46/47` in `src/utils/rbacFrontend.ts:426` (`getEffectivePermissions`). |
| `AIG-FND-010` | `EXEC-001` | AI Guardian Ext | `background.ts:164` sets `egressDisabledInIncrement1: true`; `content.ts` ignores `ExtensionPolicyStore`. |
| `AIG-FND-011` | `EXEC-001` | AI Guardian DLP | Held-out corpus precision `80.00%`, **recall `59.26%`, FPR `50.00%`**, redaction accuracy `51.85%`; lacks Verhoeff & card redaction. |
| `AIA-FND-001` | **NEW (`ESC-AIA-P0-01`)** | **ISO 42001** | `0` DB tables (`7` volatile RAM `Map`s in `iso42001Routes.ts`), browser `localStorage` unscoped leak across tenants, static global `GET /suppliers`. |
| `AIA-FND-002` | **NEW (`ESC-AIA-P0-02`)** | **ISO 42001** | `POST /api/v1/iso42001/ai-sia` allows self-approval (`HTTP 201`) whenever `approvedBy` is omitted (`L741/L767`). |
| `AIA-FND-003` | **NEW (`ESC-AIA-P0-02`)** | **Platform WORM** | `CryptographicWormLedger` writes solely to RAM `blocks[]` array (`0` disk/DB persistence, wipes on process restart). |
| `AIA-FND-007` | **NEW (`ESC-AIA-P0-03`)** | **AI Guardian API** | `policyRoutes.ts` (`4`) & `telemetryRoutes.ts` (`1`) pass uninvoked `authenticateDevice` factory, causing **100% infinite hang (`599`)**. |
| `AIA-FND-008` | **NEW (`ESC-AIA-P0-03`)** | **AI Guardian API** | `deviceRoutes.ts:51` passes string `tenantId` to `ActivationLockGuard.assertUnlocked(scope, ...)`, permanently locking `11/11` endpoints (`423`). |
| `AIA-FND-009` | **NEW (`ESC-AIA-P0-04`)** | **Skanda AI Gateway** | `server/geminiAiChatRoutes.ts` (`/api/ai/multi-turn-chat`) bypasses `ProviderRouter` and `OutboundDataProtection` (`SEC-AI-04`). |

*(Note: Full `38`-item inventory including all `P1 High` and `P2 Medium` entries is published in [DEFECT_AND_RISK_REGISTER.csv](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/DEFECT_AND_RISK_REGISTER.csv).)*

---

## 3. Top Enterprise Risks & Regulatory/Audit Exposure (`[FACT]`)

1. **Multi-Tenant Confidentiality Risk (`AIA-FND-001`, `AIG-FND-002`):** Zero PostgreSQL `FORCE ROW LEVEL SECURITY` on both modules + browser `localStorage` key sharing expose cross-tenant records and compliance states.
2. **Audit Integrity & Falsification Risk (`AIA-FND-002`, `AIA-FND-003`, `AIA-FND-011`):** An AI-SIA self-approval bypass, RAM-only WORM ledger, and UI presenting hardcoded `'Grade A+ (Audit Ready)'` / `92.4%` with `38/38` SoA controls pre-marked `'Implemented'` create material risk of misleading internal/external auditors.
3. **Zero Operational Availability Risk (`AIA-FND-007`, `AIA-FND-008`):** 100% of AI Guardian's `16` HTTP routes either hang indefinitely (`599`) or unconditionally fail closed (`423`), preventing enrollment, policy updates, and telemetry collection.
