# SKANDA ENTERPRISE PRODUCT ASSURANCE — Prioritised Remediation Roadmap (Phase 12)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P12-RM` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §17) |
| **Baseline Cross-Ref** | `SKD-AIG-EXEC-002` Releases `R1`–`R5` (`docs/ai-guardian/remediation/exec-002/AIG_P0_MAPPING.md`, currently halted at `R0`) |
| **Date (IST)** | `2026-12-02T17:20:00+05:30` |

> **Governance Constraint (`[FACT]` / `§22`):** Calendar timelines, sprint durations, and headcount estimates are **intentionally omitted** rather than invented, because resourcing & approval authority rest with engineering leadership (`PRQ-01..10`). Milestones are sequenced strictly by **risk dependency** and aligned with `EXEC-002` releases `R1`–`R5`.

---

## 1. Unified Sequence (`RM-1` to `RM-4`) Mapped to `EXEC-002` Releases

| Assurance Stage | Core Exit Goal | Linked `EXEC-002` Releases | Target Findings Addressed |
|---|---|---|---|
| **`RM-1` — Foundation, Durability & Security Containment** | Zero volatile RAM/localStorage state; fail-closed auth; executable PG `FORCE RLS`; gateway routes wired cleanly without hangs/locks | **`R1`** *(Foundation, Config, RBAC)* & **`R2`** *(Crypto, Auth, Privacy, Contracts)* | `AIG-FND-001`..`009`, `AIA-FND-001`, `002`, `003`, `007`, `008`, `009`, `010`, `012` |
| **`RM-2` — Core Detection Accuracy & Client-Server Integration** | Working end-to-end Extension <-> Policy/Telemetry sync (`DPoP + ath`), accurate regex/checksum DLP, ISO 42001 API-backed UI | **`R3`** *(DLP & Browser Extension Core)* | `AIG-FND-010`..`014`, `021`, `022`, `AIA-FND-004`, `005`, `006`, `011` |
| **`RM-3` — Governance Workflows, CAPA Linkages & Controlled Pilot** | Live policy CRUD/revocation UI, CAPA/ContinuousCompliance/WORM integration, Responsible AI workflow backing | **`R4`** *(Admin Workflows, CAPA & Telemetry)* | `AIG-FND-016`..`019`, `023`, `AIA-FND-013`, `014` |
| **`RM-4` — Verification, SRE Readiness & Production Gate** | Real PostgreSQL non-superuser RLS suite (`PRQ-01`), Azure KMS (`PRQ-02`), Playwright WCAG tests, CI/CD (`PRQ-10`), SLOs | **`R5`** *(Verification, Operational Readiness & Store)* | `AIG-FND-020`, `024`, all `PRQ-01..10` |

---

## 2. Detailed Action Breakdown (`[RECOMMENDATION]`)

### `RM-1`: Immediate Pre-Integration Blockers (Must Complete First)
1. **Commit clean baseline & resolve DB migration collisions (`AIG-FND-001`, `002`, `AIA-FND-012`):** Consolidate uncommitted AI Guardian work, re-sequence `018` collision with onboarding, rewrite `aig_telemetry_events` PK to `(tenant_id, event_id)`, and convert commented RLS prose to executable `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` on every AI Guardian & new ISO/IEC 42001 table.
2. **Author ISO/IEC 42001 & WORM Persistence Tables (`AIA-FND-001`, `003`):** Replace `iso42001Routes.ts` 7 RAM `Map`s, static `GET /suppliers`, and `CryptographicWormLedger.ts` RAM array with atomic tenant-scoped PostgreSQL/SQLite persistence.
3. **Repair Auth/Middleware Wiring & Fail-Closed Controls (`AIA-FND-002`, `007`, `008`, `009`, `AIG-FND-005`, `006`, `009`):**
   - Invoke `authenticateDevice(getActiveDb)` in `policyRoutes.ts` & `telemetryRoutes.ts`; pass `TenantScope` objects AFTER authentication in `deviceRoutes.ts`; add explicit `requirePermission()` guards (`AIG-FND-008`).
   - Remove DB `null` fail-open `"Memory/mock fallback"` (`deviceAuthMiddleware.ts:263`); mandate RFC 9449 `ath` in `verifyDPoPProof` (`tokenService.ts:349`).
   - Fix `POST /ai-sia` SoD check (`userId` inequality before fallback naming) & `PUT /ai-systems/:id` field whitelist (`AIA-FND-010`).
   - Route `server/geminiAiChatRoutes.ts` through `ProviderRouter` + `OutboundDataProtection` (`AIA-FND-009`), keeping `GEMINI_API_KEY` disabled in unapproved environments.
   - Fix `getEffectivePermissions` in `src/utils/rbacFrontend.ts:426` (`AIG-FND-009`).

### `RM-2`: Functional & Accuracy Remediation (`EXEC-002 R3`)
1. **Extension DLP & DOM Adapters (`AIG-FND-011`, `014`, `AIA-FND-004`, `005`, `006`):** Add Aadhaar Verhoeff checksum + Luhn card redaction + SSN/IBAN/secret coverage to reach agreed recall/FPR targets; guard `InputEvent` before mutating DOM in ChatGPT/Claude/Gemini adapters; register `DeepSeek`; unify `PolicyRule.action` / extension `Decision` and add rule schema guard in `PolicyCompiler`.
2. **Switch Extension Sync to Signed `DPoP + ath` Protocol (`AIG-FND-007`, `010`, `013`):** Retire unauthenticated/Bearer localhost calls, unify IndexedDB outbox, bind `content.ts` to `ExtensionPolicyStore`, and lift `egressDisabledInIncrement1` only after R1–R3 gates pass.
3. **Connect ISO/IEC 42001 UI Exclusively to API (`AIA-FND-011`):** Remove `'skanda_iso42001_*'` `localStorage` store and `'Grade A+ (92.4%)'` fake KPIs; align frontend default Annex A statuses with unassessed backend `'Not Started'`; reconcile orphaned `ISO42001*Module` views and resolve interactive `div`/ARIA accessibility gaps.

### `RM-3`: Cross-Module Integration & Live Workflows (`EXEC-002 R4`)
1. Connect AI Guardian detections -> `DomainEventBus` -> `CapaLifecycleEngine` + ISO/IEC 42001 AI Systems inventory (`AIG-FND-018`).
2. Add admin HTTP CRUD/publishing/revocation routes for AI Guardian policies (`AIG-FND-017`) and replace static/simulated Responsible AI telemetry & red-teaming mocks with real workflow backing (`AIA-FND-013`, `014`).

### `RM-4`: Independent Verification & Production Operations (`EXEC-002 R5`)
1. Provision real PostgreSQL non-superuser test DB (`PRQ-01`), Azure Key Vault KMS (`PRQ-02`), Chrome extension packaging (`PRQ-03`), normative ISO 42001 text check (`PRQ-04`), and CI/CD pipelines (`PRQ-10`).
2. Run live Playwright/extension E2E & WCAG verification, SLO monitoring, retention/TTL purge jobs, and independent pre-GA sign-off (`AIG-FND-020`, `024`).
