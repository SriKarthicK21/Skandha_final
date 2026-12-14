# SKANDA ZTNA — Defect Register (Enhancement Programme v2, P0 verification)

| Field | Value |
|:--|:--|
| Document ID | ZTNA-DEF-2026-002 |
| Date | 2026-11-12 |
| Baseline commit | `43a5893` (working tree changes not yet committed — see progress.md) |
| Scope | ZTNA module: `server/ztnaRoutes.ts`, `server/repositories/ZtnaRepository.ts`, `server/services/ztna/**`, `src/components/ztna/**`, `src/types/ztnaTypes.ts` |
| Method | Line-by-line code review against the claims in `03-verification-report.md` and `production-readiness.md`, then a regression test per fix and mutation checks (re-introducing a defect must make its test fail) |

## 1. Summary

`03-verification-report.md` and `09-defect-register.md` stated there were **no open Critical or High defects** and that every adapter was a `VERIFIED_API` integration. Code review found that statement to be incorrect. Sixteen Critical/High defects were found in the ZTNA module; fourteen are now fixed with regression tests. **Update (CTO decisions, same day):** ZTNA-017 closed for the pilot by ADR-007 (single-host topology, stable `better-sqlite3` driver, production fail-closed; PostgreSQL moved to GA gate G1); ZTNA-018 closed by ADR-008 (durable append-only audit ledger). The only open High item is ZTNA-011's operational dependency on the pilot IdP.

| Severity | Found | Fixed (with regression test) | Open |
|:--|:-:|:-:|:-:|
| Critical | 7 | 7 | 0 |
| High | 11 | 10 | 1 (ZTNA-011, operational dependency on pilot IdP) |
| Medium | 7 | 5 | 2 |
| Low | 1 | 0 | 1 |

## 2. Critical and High defects

| ID | Sev. | Defect (evidence at baseline `43a5893`) | Fix | Regression test | Status |
|:--|:-:|:--|:--|:--|:-:|
| ZTNA-001 | Critical | PDP **allowed by default**: `finalDecision` started as `ALLOW`; with no published policy or no matching rule the result was `ALLOW` (`ZtnaPolicyEngine.ts` L64). | Permit only when a published rule with a permit effect matches; otherwise `DENY`. | `ztna-policy-engine.test.ts` "ZTNA-001 …" (2 tests) | FIXED |
| ZTNA-002 | Critical | PDP **downgraded DENY**: later checks overwrote earlier ones (suspended + HIGH risk ⇒ `STEP_UP`; unknown identity + stale device ⇒ `REMEDIATION`). | Monotonic most-restrictive combination (`mostRestrictive`). | "ZTNA-002 …" (2 tests); mutation check fails 5 tests when reverted | FIXED |
| ZTNA-003 | Critical | Adapters **fabricated enforcement**: no provider API call anywhere, yet `revokeSession` returned `ENFORCEMENT_CONFIRMED` for any vault key other than three magic strings; `testConnection` always succeeded; `syncApplicationInventory` returned an invented app; `pushPolicy` returned confirmed. Manifests claimed `VERIFIED_API` with every capability `true`. | `UnimplementedProviderAdapter` base: `NOT_IMPLEMENTED`, all capabilities off, no scopes, enforcement `ENFORCEMENT_UNSUPPORTED`, reads throw `PROVIDER_NOT_IMPLEMENTED`. | `ztna-cae-pipeline.test.ts` "ZTNA-003 …" (2 tests) | FIXED |
| ZTNA-004 | Critical | CAE **marked sessions REVOKED/RESTRICTED regardless of outcome**, ignored `caeEnabled`, and an event without a subject fanned out to **every session in the tenant**. Session service passed a hard-coded connection (`vault:ztna`), so the fake adapter "confirmed". | CAE routes through `ZtnaEnforcementService`; state changes only on confirmation; flag honoured; subject mandatory. | "ZTNA-004 …" (3 tests) | FIXED |
| ZTNA-005 | Critical | Webhook accepted **unsigned events** (signature and timestamp optional), used a **hard-coded fallback secret** (`skanda_ztna_webhook_signing_key_2026`) and required **no permission** — any authenticated user could disable accounts or revoke sessions. | Secret mandatory (≥32 chars, no fallback); signature, timestamp and idempotency key mandatory; route requires `ztna.integration_admin`. | "ZTNA-005 …" (3 tests) + HTTP webhook test | FIXED |
| ZTNA-006 | Critical | **Cross-tenant write**: `/evaluate` and `/simulate` spread `req.body` after `tenantId`, so a body `tenantId` overrode the authenticated tenant (decisions written into another tenant). | Explicit field mapping; tenant only from claims. | `ztna-security-verification.test.ts` "ZTNA-006 …"; mutation check fails it | FIXED |
| ZTNA-016 | Critical | **Deprovisioned users regained access**: `TERMINATED` was stored as `is_suspended = 0` and read back as `ACTIVE`. | Canonical record persisted (`record_json`); any non-ACTIVE status is non-zero. | "ZTNA-016 …" | FIXED |
| ZTNA-007 | High | Session termination defaulted to `ENFORCEMENT_CONFIRMED` when no adapter existed; emergency disconnect always returned `ENFORCEMENT_CONFIRMED`; MFA challenge set `ENFORCEMENT_CONFIRMED` without any call; identity lifecycle set sessions `REVOKED`. | All paths use `ZtnaEnforcementService`; bulk results report per-session status. | "ZTNA-007 …" (2 tests) + item-4 tests | FIXED |
| ZTNA-008 | High | **Authored policy rules were discarded**: `createPolicy` stored hard-coded conditions; `mapPolicyRow` returned fabricated rules; hash constant `sha256-verified-policy`; version always 1. | Rules validated and persisted verbatim, canonical SHA-256, immutable version snapshot on publish; legacy rows never evaluated. | "ZTNA-008 …" (2 tests) | FIXED |
| ZTNA-009 | High | **JIT separation of duties bypassable**: security approval allowed without sponsor stage; status unchecked; applicant identity taken from the request body; no permission on submit; 8-hour ceiling unenforced; expiry from request time. | Enforced state machine; applicant = authenticated actor; designated sponsor; 1–8 h; expiry from approval; no false `PROVISIONED`. | "ZTNA-009 …" (3 tests) + HTTP test | FIXED |
| ZTNA-010 | High | **Sample and fabricated data**: every GET called `seedDefaultTenantData` (fictitious apps, sessions, users); KPIs hard-coded (`policyViolations24h: 1`, `p95: 4.8`); mappers invented values (patch age 2, CPU 12.5 %, "Singapore"); GRC service returned **100 % compliant** for ISO 27001, SOC 2, PCI DSS, NIST; connectors created `ONLINE`; app health `HEALTHY 14.2 ms`; UI initial KPIs fabricated. | Seeding removed; KPIs computed or `null`; mappers return unknown/unverified; GRC reports observed counts only, no percentages; connectors `PENDING_ENROLLMENT`; health `NOT_CONNECTED`. | "ZTNA-010 …" (3 tests) | FIXED |
| ZTNA-011 | High | **No step-up MFA** anywhere (ADR-005 claimed it). | `requireStepUp` on publish, JIT approvals, terminate, MFA challenge, emergency disconnect, identity lifecycle, flag changes, connector credential issuance. Requires OIDC `amr` + `auth_time` ≤ 300 s; fails closed. | HTTP "Step-up MFA …" (9 routes × 3 cases) | FIXED (operationally BLOCKED — see 4.1) |
| ZTNA-012 | High | Actor fallback `authenticated-user@skanda-ops.com` attributed writes and SoD checks to a placeholder identity. | `getActor` fails closed (401). | "ZTNA-012 …" | FIXED |
| ZTNA-013 | High | DB fallback (`node:sqlite` unavailable, e.g. Electron 31 / Node 20) **silently discarded writes** while reporting success. | `isSqliteBackendAvailable()`; every ZTNA write throws `PERSISTENCE_UNAVAILABLE` (503); overview reports `persistence`. Other modules unchanged. | Code-level only — this runtime always has `node:sqlite` | FIXED (UNVERIFIED at runtime) |
| ZTNA-014 | High | Feature flags **defaulted ON**, in-memory only (reset on restart), accepted arbitrary keys/types, unaudited. | Default OFF, persisted (`ztna_feature_flags`), validated, audited, step-up + `ztna.integration_admin`. | "ZTNA-014 …" + HTTP flag test | FIXED |
| ZTNA-015 | High | **Replay**: HMAC covered only the body, so a captured event could be replayed with a fresh timestamp and a new idempotency key; de-dup was global (cross-tenant suppression) and unbounded. | HMAC over `timestamp.idempotencyKey.body`; durable tenant-scoped de-dup + bounded cache. | "ZTNA-015 …" (2 tests) + durable dedup test | FIXED |
| ZTNA-017 | High | **ZTNA has no PostgreSQL implementation**: `ZtnaRepository` uses `sqliteManager` only; `012_ztna_foundation.sql` is never used by the code, so the documented "use Postgres in production" path does not exist; runtime relies on experimental `node:sqlite`. | ADR-007: single-host pilot topology; `better-sqlite3` preferred driver (optional dependency); production writes refused on experimental/no driver unless explicitly accepted; flag-cache TTL for multi-process consistency. PostgreSQL = GA gate G1. | `ztna-storage-policy.test.ts` (5); full `npm test` green on **both** drivers | FIXED for pilot (GA gate G1 open) |
| ZTNA-018 | High | **Audit trail is in memory** (`EnterpriseAuditService.auditLogStore` array) — lost on restart; ZTNA also called it with wrong field names (`entityType`, `details`), so entity and details were silently dropped. | ADR-008: `platform_audit_ledger` — append-only triggers, transactional hash chain, payload digest recomputed on verify; injected at server start-up; ZTNA call sites corrected. | `platform-audit-ledger.test.ts` (5) | FIXED |
| ZTNA-019 | High | Previous documentation (`03-verification-report.md`, `production-readiness.md`, `02-threat-model.md`) claimed verified integrations, 100 % compliance and negligible residual risk. | Superseded notices added; readiness rewritten with evidence. | — | FIXED |

## 3. Medium and Low

| ID | Sev. | Description | Status |
|:--|:-:|:--|:-:|
| ZTNA-020 | Medium | Webhook HMAC is computed over `JSON.stringify(parsed body)`, not the raw bytes (global `express.json()` in `server.ts` discards the raw body). Senders must sign the compact serialization. Raw-body capture requires a shared `server.ts` change. | OPEN |
| ZTNA-021 | Medium | Connector enrollment issues a one-time token (hash stored) but there is no redemption, heartbeat authentication or mTLS issuance endpoint. Connectors therefore stay `PENDING_ENROLLMENT`. | OPEN |
| ZTNA-022 | Medium | Command Center sent `Bearer dev-token`, which the API always rejects (401) — the module never loaded data in the app. Now uses the real session token, and only falls back to the non-production dev bypass when no token exists. | FIXED |
| ZTNA-023 | Medium | `/providers/test` accepted a caller-supplied `apiEndpoint` (SSRF once adapters make HTTP calls). Now only the tenant's configured connection is used. | FIXED |
| ZTNA-024 | Medium | 76 TypeScript errors in ZTNA files (e.g. `ZtnaAccessRequest` fields, audit call signature) and 6 `'ztna'` navigation type errors. | FIXED (0 ZTNA errors) |
| ZTNA-026 | Medium | Command Center was unreadable in the light theme: global heading / table / slate-panel overrides rendered dark-on-dark text (contrast 1.0–1.4:1) and many badges were always green regardless of status. Fixed with scoped dark-surface rules in `src/index.css` (only elements with both `.dark-surface` and `data-theme-surface="dark"`) and status-driven tones. | FIXED — `tests/ui/ztna-command-center.ui.cjs`: 0 contrast findings, 14 tabs × 4 widths |
| ZTNA-027 | Medium | Command Center still contained fabricated claims ("100% Micro-segmented", "100% MFA Attested", "Tunnel Healthy (14ms)", "Heartbeat: Healthy (10s ago)", "Singapore Primary Edge", hard-coded rule "Mandates…Max Risk Score: 30", JIT target "Production Security Audit Vault", every session posture "COMPLIANT", and buttons that showed success toasts without doing anything). All replaced with data-derived values or explicit not-connected / disabled states. | FIXED |
| ZTNA-028 | Medium | (Session 3) New design-system gradient (`background-image`) on `bg-amber-*` badges made amber status badges unreadable inside the dark ZTNA surface. Scoped `background-image: none` for status tints inside dark surfaces; UI checker now samples background images. | FIXED |
| ZTNA-029 | Low | (Session 4) Test `accepted-never-confirmed … times out` was timing-dependent: with a 0 ms confirmation window the strict `age > window` check fails when reconciliation runs in the same millisecond as the request. Test now waits 5 ms; product semantics (strictly older than the window) unchanged. | FIXED |
| ZTNA-030 | Low | (Session 4) Lifecycle panel used `text-[11px]`, below the 12 px design-token floor; caught by `tests/ui/tokens.test.ts`. Changed to `text-xs`. | FIXED |
| ZTNA-025 | Low | Router mounted twice (`/api/v1/ztna` and `/api/ztna`); identical protections but doubles the surface. | OPEN |

## 4. Open items that need a decision

> Items 2 and 3 below were decided on 2026-11-12 (ADR-007, ADR-008). Kept for history.

1. **ZTNA-011 (operational):** step-up is enforced, but SKANDA's own login does not issue `amr` / `auth_time`. Until the pilot IdP supplies them (P0 item 3), every step-up-protected action returns `403 STEP_UP_REQUIRED` in production. For local development only, `SKANDA_ZTNA_STEP_UP_MODE=disabled` bypasses the gate (ignored when `NODE_ENV=production`, audited on every use).
2. **ZTNA-017:** choose (a) single-instance pilot on SQLite with a documented constraint, or (b) implement a PostgreSQL ZTNA repository before the pilot.
3. **ZTNA-018:** approve a change to the shared `EnterpriseAuditService` to persist audit records (append-only table) — affects every module.
