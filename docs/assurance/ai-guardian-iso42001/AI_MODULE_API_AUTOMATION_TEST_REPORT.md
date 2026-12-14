# SKANDA ENTERPRISE PRODUCT ASSURANCE — API & Test Automation Assessment Report (Phase 6)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P6-API` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §11) |
| **Candidate Tests Directory** | `docs/assurance/ai-guardian-iso42001/test-cases/automation-candidates/` |
| **Phase 2 & 3 Run Artifacts** | [p2_security_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p2-security/p2_security_results.json) · [p3_iso42001_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p3-iso42001/p3_iso42001_results.json) |
| **Baseline Snapshot** | `SNAP-S2-20261202-1629` |
| **Date (IST)** | `2026-12-02T17:13:00+05:30` |

> **Label Legend:** **`[FACT]`** Verified from executed Express tests & test suite runs | **`[RECOMMENDATION]`** Automation engineering action.

---

## 1. Consolidated `33`-Endpoint API Inventory & Live Test Verdict (`[FACT]`)

All **`33` API endpoints** across both modules (`16` AI Guardian + `17` ISO/IEC 42001) were extracted directly from Express `router.stack` and tested in-process via `dispatchExpress`:

### 1.1 AI Guardian Router Group (`16` Endpoints — `0/16` Working Over Live HTTP)

| Group | Method & Path (`prefix + route`) | Auth Guard | RBAC Perm | Schema/Lock Behavior Tested | Live Verdict (`[FACT]`) |
|---|---|---|---|---|---|
| `device` (`11`) | `POST /enroll/initiate`, `POST /enroll/claim`, `POST /enroll/begin`, `POST /enroll/complete`, `POST /token/renew`, `POST /heartbeat`, `GET /`, `GET /:id`, `POST /:id/suspend`, `POST /:id/reinstate`, `POST /:id/revoke` | `/token/renew` & `/heartbeat` invoke `authenticateDevice(getActiveDb)`; admin routes rely on upstream `authenticateTenant` | **`0` `requirePermission()`** guards on admin routes (`AIG-FND-008`) | Passes `string` `tenantId` instead of `TenantScope` to `ActivationLockGuard.assertUnlocked` -> **returns `HTTP 423 CAPABILITY_ACTIVATION_LOCKED` on 11/11 endpoints** | **`FAIL_BROKEN_HTTP (423)`** |
| `telemetry` (`1`) | `POST /events/batch` | Uninvoked `authenticateDevice` factory | Device scoped | Requests **hang permanently (`599`)** inside `authenticateDevice` before reaching lock/schema/service | **`FAIL_HANGS_INDEFINITELY`** |
| `policy` (`4`) | `GET /current`, `GET /status`, `GET /manifest`, `POST /acknowledge` | Uninvoked `authenticateDevice` factory | Device scoped | Requests **hang permanently (`599`)** inside `authenticateDevice` before reaching lock/schema/service | **`FAIL_HANGS_INDEFINITELY`** |

### 1.2 ISO/IEC 42001 Router Group (`17` Endpoints — HTTP Responds Cleanly, Persistence/Security Broken)

| Group | Method & Path | Auth & RBAC (`[FACT]`) | Data Store & Integrity Verdict (`[FACT]`) |
|---|---|---|---|
| `iso42001Router` (`15`) | `GET /overview`, `GET/POST /ai-systems`, `PUT /ai-systems/:id`, `GET/POST /ai-sia`, `GET /soa`, `POST /soa/update`, `GET /suppliers`, `GET /audit`, `POST /audit/action`, `GET /telemetry`, `GET /iso42001-telemetry`, `POST /redteam`, `POST /iso42001-redteam` | `authenticateTenant` (`401` enforced) + `requirePermission` (`119/119` cells enforced accurately) | **`0` DB tables (RAM `Map`s)**; `POST /ai-sia` **SoD bypass (`201`)** when `approvedBy` omitted; `PUT /ai-systems/:id` **`id` overwrite (`200`)**; `GET /suppliers` static global JSON |
| `iso42001AiRouter` (`2`) | `GET /api/v1/ai/iso42001-telemetry`, `POST /api/v1/ai/iso42001-redteam` *(plus legacy `/api/iso42001` & `/api/ai` mounts)* | Enforces `authenticateTenant` & `requirePermission` (`ai_governance.manage`) | `telemetry` returns seeded static metrics; `redteam` returns `simulated: true` synthetic run records |

*(Note: Unrelated `server/geminiAiChatRoutes.ts` `POST /api/ai/multi-turn-chat` enforces `authenticateTenant` `401` cleanly, but bypasses `ProviderRouter` and `OutboundDataProtection` (`SEC-AI-04`).)*

---

## 2. Existing Test Suite Reliability & Authored Automation Candidates (`[FACT]`)

### 2.1 Audit of Existing Repository Tests (Phase 0 Findings)
- **Passing isolated suites (`P0` baseline):** `vitest run` (`14` files, `29/29`), `extension` (`9/9` suites), `tenant-db-guard` (`28/28`), `auth-security-hardening` (`14/14`), `validateOnboarding.ts` (`PASS` `exit 0`).
- **Failing / Defect-Revealing Suites (`P0` baseline):** `tests/rbac-authorization.test.ts` fails `46/47` (`src/utils/rbacFrontend.ts:426`); `2` integrity tests fail on stale hardcoded `EXPECTED_AUTH_DB_HASH`; `4` HTTP suites failed on sandbox loopback (`EACCES`).
- **Mock-Inflated Validation Scripts:** `scripts/validatePhase10EnterpriseLaunch.ts` contains literal `assert(true, ...)` placeholder assertions at lines `213-215`, `276-278`, `614-618`, and `652-654`; `Phase 12/14` scripts write directly to shared repo `data/*.json` stores (§3.3 excluded).

### 2.2 Authored Candidate Regression Specs (`docs/assurance/ai-guardian-iso42001/test-cases/automation-candidates/`)
Created three standalone, non-invasive candidate regression modules reflecting verified failure modes for future CI adoption (kept outside `tests/` per write-scope rules):
1. [ai-guardian-middleware-and-dpop.candidate.ts](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/test-cases/automation-candidates/ai-guardian-middleware-and-dpop.candidate.ts) — catches uninvoked `authenticateDevice` factories, missing DB revocation fail-closed behaviour, and missing mandatory DPoP `ath` claims.
2. [ai-guardian-dlp-heldout.candidate.ts](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/test-cases/automation-candidates/ai-guardian-dlp-heldout.candidate.ts) — evaluates synthetic `SKANDA-TEST-` held-out DLP corpus (`N = 35`) against `>=90%` recall and `<=10%` FPR release thresholds.
3. [iso42001-sod-and-persistence.candidate.ts](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/test-cases/automation-candidates/iso42001-sod-and-persistence.candidate.ts) — regression guard preventing self-approved AI-SIA creation when `approvedBy` is omitted.

---

## 3. Recommendations (`[RECOMMENDATION]`)
1. Integrate the 3 candidate regression checks into the repository `tests/` suite as part of EXEC-002 R1/R2 and ISO/IEC 42001 remediation.
2. Replace `http://localhost` loopback binding in existing Vitest integration suites with fast in-process Express dispatcher helpers (zero ephemeral port flakiness) alongside a dedicated CI integration job.
3. Remove `assert(true, ...)` metric-padding lines from `scripts/validatePhase10EnterpriseLaunch.ts`.
