# SKANDA ENTERPRISE PRODUCT ASSURANCE — Immediate Escalations Log (§3.5)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-ESC` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`) |
| **Version** | `1.0` *(Phase 0 Initial Escalations — updated as phases proceed)* |
| **Date (IST)** | `2026-12-02T16:40:00+05:30` |
| **Assessment Snapshot ID** | `SNAP-S2-20261202-1629` |
| **Status** | **`ESCALATED — CRITICAL P0 BLOCKERS OPEN IN BOTH MODULES`** |
| **Policy Reference** | Directive §3.5: *"Escalate likely P0s immediately in ESCALATIONS.md with evidence and containment advice, then continue unless told otherwise. Never fix anything."* |

> **Label Legend:** **`[FACT]`** Verified from code, schema, or test execution | **`[RECOMMENDATION]`** Immediate containment guidance.

---

## 1. AI Guardian — Carried EXEC-001 Critical / P0 Escalations (Verified `STILL_OPEN` in Phase 0)

Every critical escalation cluster from `docs/ai-guardian/production-readiness/00-governance/ESCALATIONS.md` was spot-verified unchanged in `SNAP-S2-20261202-1629`:

| Escalation | Underlying EXEC-001 IDs | Phase 0 Spot-Check Status | Immediate Containment (`[RECOMMENDATION]`) |
|---|---|---|---|
| **`ESC-P0-01`** | `AIG-FND-001`, `AIG-FND-002` | **`STILL_OPEN`** (`HEAD` omits AIG runtime; proposed `018`–`021` outside `server/db/migrations/`, zero FORCE RLS; `(global).activeDatabase` unassigned) | Keep all `8` `ActivationLockGuard` gates **`LOCKED`**; forbid PostgreSQL deployment until rewritten with `FORCE ROW LEVEL SECURITY`. |
| **`ESC-P0-02`** | `AIG-FND-003`, `AIG-FND-004` | **`STILL_OPEN`** (`KeyProvider.ts:216` still emits `akv-wrap:<hex>`; `LocalKeyProvider` in `tokenService.ts:32-64` uses RAM keys & blocks prod) | Prohibit instantiation of `AzureKeyVaultCandidateProvider` outside unit mocks; enforce `PRODUCTION_KEY_PROVISIONING_LOCKED`. |
| **`ESC-P0-03`** | `AIG-FND-005`, `AIG-FND-006`, `AIG-FND-007` | **`STILL_OPEN`** (`deviceAuthMiddleware.ts:263-272` still fails open on revocation if `db` absent; `tokenService.ts:349` optional `ath`; extension `Bearer`/`localhost:3000` mismatch) | Keep telemetry & policy distribution **`LOCKED`** (`HTTP 423`); return `503` fail-closed on missing DB before enabling routes. |
| **`ESC-P0-04`** | `AIG-FND-008`, `AIG-FND-009` | **`STILL_OPEN`** (`deviceRoutes.ts:251-370` has zero RBAC/privacy lock on `user_id` & revoke; `tests/rbac-authorization.test.ts` STILL fails `46/47` at `EVD-003`) | Keep `EXTERNAL_INTEGRATIONS` & `EMPLOYEE_MONITORING` locked; remediate `src/utils/rbacFrontend.ts:426` regression before any release. |
| **`ESC-P0-05`** | `AIG-FND-010`, `AIG-FND-011` | **`STILL_OPEN`** (`background.ts:164` sets `egressDisabledInIncrement1: true`; `content.ts:50` ignores signed store; `detectors.ts:8,45-54` lacks Verhoeff & full redaction) | Keep AI Guardian status **`IN_DEVELOPMENT` / `NOT_READY`**; withhold commercial GA claims. |

---

## 2. New Likely P0 Escalations Discovered in Phase 0 (`ISO/IEC 42001` & `Data Integrity`)

### `ESC-AIA-P0-01` — Complete Absence of Persistent Database Storage & PostgreSQL RLS Across ISO/IEC 42001 Backend and Un-Tenant-Keyed Frontend `localStorage` (`[FACT]`)
- **Related Scope:** ISO/IEC 42001 AIMS Module (`AIA-FND-001` candidate)
- **Evidence:**
  1. `server/db/migrations/001..017` contain **`0` ISO/IEC 42001 tables** (`EVD-001`).
  2. `server/iso42001Routes.ts:235-241` stores all 7 core AIMS collections (`tenantAISystems`, `tenantTelemetry`, `tenantRedTeamRuns`, `tenantAuditRecords`, `tenantAISIARecords`, `tenantSoARecords`, `tenantClauseRecords`) solely inside **in-memory Node `Map`s**. Every server restart permanently destroys all customer AIMS, SoA, AI-SIA, and audit records.
  3. Furthermore, `GET /api/v1/iso42001/suppliers` (`server/iso42001Routes.ts:899-958`) extracts `tenantId` then returns a **static global array** ignoring `tenantId`.
  4. Meanwhile, the live mounted frontend UI (`ComplianceWorkspace.tsx:510` -> `ISO42001EnterpriseHub.tsx`) **never calls `/api/v1/iso42001/*`**; instead `src/services/iso42001Service.ts:146-164` stores systems, risks, SoA, AI-SIA, audits, and CAPAs in browser **`localStorage` keyed `'skanda_iso42001_*'` with zero `tenantId` scoping**, causing immediate cross-tenant leakage in shared browser sessions (`localStorage` persists Tenant A records into Tenant B views!).
- **Immediate Containment (`[RECOMMENDATION]`):** Do **not** position ISO/IEC 42001 as enterprise-persistent or GA-ready (supersedes prior unverified `docs/iso42001/03-readiness.md` claim); provision PostgreSQL migrations with `FORCE ROW LEVEL SECURITY` and wire the mounted React hub exclusively to tenant-scoped PostgreSQL APIs.

### `ESC-AIA-P0-02` — Segregation of Duties (SoD) Self-Approval Bypass in ISO/IEC 42001 AI-SIA Endpoint & In-Memory-Only `CryptographicWormLedger` (`[FACT]`)
- **Related Scope:** ISO/IEC 42001 AI-SIA & Platform WORM Ledger (`AIA-FND-002`, `AIA-FND-003` candidates)
- **Evidence:**
  1. `server/iso42001Routes.ts:722,741,767`: On `POST /api/v1/iso42001/ai-sia`, `assessorName` defaults to `user.name`. The self-approval guard at line `741` executes `if (approvedBy && assessorName && approvedBy.trim().toLowerCase() === assessorName.trim().toLowerCase())`. If an authenticated user holding `ai_sia.approve` (or `admin.all`) submits `{ approvalStatus: 'APPROVED' }` **while omitting `approvedBy`**, the guard at line `741` is **skipped** and line `767` sets `approvedBy = user.name`, recording a self-approved AI-SIA (`assessorId === approverId === user.userId`).
  2. `server/services/CryptographicWormLedger.ts:28,32-62` stores all evidence blocks purely inside **`private blocks: WormBlock[] = []`** in RAM (`0` disk or database persistence), resetting cleanly to Genesis Block `0` on process restart (§10 mandatory red-flag).
- **Immediate Containment (`[RECOMMENDATION]`):** Enforce strict `userId`-based SoD (`req.tenantContext.userId !== assessorId` and disallow self-approval before fallback naming) in `POST /ai-sia`; document `CryptographicWormLedger` explicitly as volatile in-memory only and require PostgreSQL/WORM object-lock persistence before enterprise audit reliance.

---

## 3. New Critical / P0 Escalations Discovered in Phase 2 (`AI Guardian API & AI Gateway`)

### `ESC-AIA-P0-03` — 16/16 AI Guardian Endpoints Non-Functional Over HTTP: 5/5 Policy & Telemetry Routes Hang Indefinitely + 11/11 Device Routes Permanently Lock (`423`) (`[FACT]`)
- **Related Scope:** AI Guardian Policy, Telemetry & Device Gateways (`AIA-FND-007`, `AIA-FND-008` candidates; amplifies `AIG-FND-005`/`006`)
- **Evidence:** (`docs/assurance/ai-guardian-iso42001/runs/p2-security/p2_security_results.json` — `SEC-AUTH-00`, `SEC-AUTH-13`, RBAC matrix)
  1. **Uninvoked `authenticateDevice` factory (`5/5` routes hang forever):** `authenticateDevice(dbGetter?)` (`server/middleware/deviceAuthMiddleware.ts:104-107`) is a middleware factory returning `asyncDeviceHandler(...)`. However, `server/routes/policyRoutes.ts` (`/current`, `/status`, `/manifest`, `/acknowledge`) and `server/routes/telemetryRoutes.ts` (`/events/batch`) pass `authenticateDevice` **uninvoked** (without `()`). When Express invokes `authenticateDevice(req, res, next)`, `req` is ignored as `dbGetter` and the returned inner middleware is discarded, causing **100% of HTTP requests (`SEC-AUTH-00`, `35/112` RBAC matrix cells) to hang until timeout**.
  2. **Type mismatch on `ActivationLockGuard.assertUnlocked` (`11/11` device routes fail closed `423`):** `server/routes/deviceRoutes.ts:51` passes a plain `string` (`tenantId`) to `ActivationLockGuard.assertUnlocked(scope, 'EXTERNAL_INTEGRATIONS')`, whereas `ActivationLockGuard.getState` (`activationLock.ts:219-220`) reads `scope.tenantId` (`string.tenantId === undefined`), evaluating `'undefined::EXTERNAL_INTEGRATIONS'` -> permanently **`LOCKED` (`HTTP 423 CAPABILITY_ACTIVATION_LOCKED`)** even when `EXTERNAL_INTEGRATIONS` is legitimately unlocked for the tenant (`SEC-AUTH-13`, `77/112` RBAC matrix cells). Furthermore, `deviceRouter` executes the lock middleware before authentication on device endpoints (`/heartbeat` returns `423` instead of `401` on missing/Bearer/tampered auth).
  3. **Compound Auth & Tenant Defects:** `DeviceTokenService.verifyDPoPProof` (`tokenService.ts:349`) skips mandatory RFC 9449 §4.2 `ath` access-token hash verification when omitted (`SEC-AUTH-07`: `valid: true` with `includeAth=false`); `deviceAuthMiddleware.ts:263-272` still fails open on revocation checks when `db=null` (`SEC-AUTH-09`: `HTTP 200 bypassed: true`); `PolicyService.approveDraft` lacks a `tenantId` parameter (`SEC-TEN-04`).
- **Immediate Containment (`[RECOMMENDATION]`):** Do **not** remove any `ActivationLockGuard` lock or expose `/api/v1/ai-guardian/*` to pilot/production traffic. Fix middleware invocation (`authenticateDevice(getActiveDb)`), pass `TenantScope` rather than bare string IDs, enforce mandatory `ath` in `verifyDPoPProof`, and require active DB connectivity (fail closed `503`) before unlocking any capability gate.

### `ESC-AIA-P0-04` — Unfiltered External AI Egress Path: `geminiAiChatRoutes.ts` Bypasses `ProviderRouter` and `OutboundDataProtection` (`[FACT]`)
- **Related Scope:** Skanda Internal AI Egress Surface (`SEC-AI-04`, `AIA-FND-009` candidate)
- **Evidence:**
  - While `ProviderRouter` + `OutboundDataProtection` + `GeminiProviderAdapter` properly block `RESTRICTED` data (`SEC-AI-01`), scrub keys/cards & fail closed on audit outage (`SEC-AI-02`), and enforce `Mode P` `503` fail-closed + canary leakage checks (`SEC-AI-03`), the live router `server/geminiAiChatRoutes.ts` (`/api/ai/multi-turn-chat`) imports `GoogleGenAI` directly and contains **zero references to `ProviderRouter` or `OutboundDataProtection`** (`SEC-AI-04`). If `GEMINI_API_KEY` is populated in runtime environment variables, authenticated callers transmit unredacted user messages & conversation history directly to Google's SDK without DLP redaction or classification controls.
- **Immediate Containment (`[RECOMMENDATION]`):** Keep `GEMINI_API_KEY` unset/disabled in non-approved environments so `/api/ai/multi-turn-chat` stays fail-closed, and migrate `geminiAiChatRoutes.ts` behind `ProviderRouter` + `OutboundDataProtection` (`Mode P` gate).
