# SKANDA ZTNA — Pilot Readiness Assessment

| Field | Value |
|:--|:--|
| Document ID | ZTNA-PROD-READINESS-002 (supersedes ZTNA-PROD-READINESS-001) |
| Date | 2026-11-12 |
| Verdict | **NOT PILOT-READY.** No Critical defect is open, but 2 High defects (ZTNA-017, ZTNA-018) are open, 3 criteria FAIL and 4 are BLOCKED on pilot provider selection. |
| Evidence | `docs/ztna/04-defect-register.md`, `docs/ztna/slo-report.md`, `docs/ztna/progress.md`, test suites `tests/ztna-*.test.ts` |

> **Correction notice.** Version 001 of this document stated "PASS — certified ready for production deployment", "COMPLIANT (100%)" against NIST SP 800-207, ISO/IEC 27001, SOC 2, PCI DSS and DPDP, and that all five provider adapters were verified API integrations. Those statements were not supported by the code: no adapter called a provider API, the PDP allowed by default, and webhooks accepted unsigned events. See `04-defect-register.md`. SKANDA ZTNA does not make compliance claims; it produces evidence for assessors.

## 1. What SKANDA ZTNA is (and is not) today

- **Is:** a tenant-isolated policy decision, governance and orchestration layer — deterministic deny-by-default PDP with decision trace, versioned policies with separation of duties, signed event ingestion, CAE, verified-enforcement state machine with reconciliation, JIT approvals, measured SLOs.
- **Is not (yet):** connected to any real IdP, device source or ZTNA provider. Every enforcement request is recorded as `ENFORCEMENT_UNSUPPORTED` and the session stays `ACTIVE` until a provider adapter is implemented and verified (P0 item 3, blocked on pilot configuration).

## 2. Pilot acceptance criteria

| # | Criterion | Status | Evidence |
|:--|:--|:-:|:--|
| C1 | Tenant scoping & isolation on every query and route | PASS | `ztna-security-verification.test.ts`: every `:id` route with another tenant's IDs → 404 and no state change; list endpoints never return other-tenant IDs; body `tenantId` ignored (ZTNA-006) |
| C2 | Authentication & RBAC on every route | PASS | Route inventory test (39 routes, matrix enforced); 401 without/forged token on all; 403 `PERMISSION_DENIED` on all for a token holding every other ZTNA permission |
| C3 | Feature-flag control, deny by default | PASS | Flags default OFF, persisted, validated, audited; every route except `/flags` returns `ZTNA_FEATURE_DISABLED` for a disabled tenant |
| C4 | Separation of duties — JIT access | PASS | State machine; applicant from token; designated sponsor; sponsor ≠ security approver; HTTP self-approval → 403 |
| C5 | Separation of duties — policy publication | PASS | Author cannot publish (service + HTTP tests); immutable version snapshot with SHA-256 content hash |
| C6 | Webhook authenticity, freshness and replay protection | PASS | Mandatory secret/signature/timestamp/idempotency key; HMAC covers timestamp and key; durable tenant-scoped de-dup (service + HTTP tests). Medium follow-up ZTNA-020 (raw-body signing) |
| C7 | Deterministic deny by default | PASS | `ztna-policy-engine.test.ts` (18 tests, incl. mutation check) |
| C8 | Enforcement state truthfulness | PASS | ADR-006; confirmed / follow-up / never-confirmed / timeout / error / unsupported paths tested; no session marked terminated without confirmation |
| C9 | Command Center shows only real data with not-connected / empty / error states | FAIL | Fabricated initial KPIs, false success toasts and "100% compliant" badge removed; module-disabled and error banners added. Not yet done: full audit of all 14 tabs (P1 item 12) and visual verification at 1366–2560 px |
| C10 | Durable, supported database runtime | FAIL | ZTNA-017: ZTNA persists only to SQLite (`node:sqlite`, experimental in Node 22); no PostgreSQL repository. Writes fail closed when SQLite is unavailable (ZTNA-013) |
| C11 | Provider credentials held in a vault/KMS, never plaintext | BLOCKED | Connections store vault-key references only, but no vault/KMS integration or connection-management API exists; depends on P0 item 3 |
| C12 | Regression suite and build health | PASS | `npm test` exit 0 (8 existing suites + 3 ZTNA suites / 64 tests); `npm run build` exit 0; ZTNA TypeScript errors 76 → 0 (repository-wide tsc still reports 152 errors in non-ZTNA modules, down from 236) |
| C13 | Step-up MFA on high-impact actions | BLOCKED | Gate implemented and tested on 9 routes (missing/stale/fresh `amr` + `auth_time`); SKANDA login does not issue these claims — requires the pilot IdP |
| C14 | One real end-to-end IdP + device + ZTNA provider integration | BLOCKED | P0 item 3: `PILOT_IDP`, `PILOT_ZTNA_PROVIDER`, `PILOT_DEVICE_SOURCE` not selected |
| C15 | Durable, tamper-evident audit trail | FAIL | ZTNA-018: `EnterpriseAuditService` keeps records in process memory |
| C16 | Measured latency SLOs per tenant and provider | BLOCKED | Instrumentation, API and UI done (`slo-report.md`); real-provider confirmation latency needs P0 item 3; PDP-with-ledger-write p95 35 ms exceeds the proposed 25 ms target |

## 3. Operating constraints until the open items are closed

1. Do not enable ZTNA for a production tenant: enforcement is not connected, so ZTNA decisions are advisory.
2. Single process only (SQLite); no clustering.
3. Set `ZTNA_WEBHOOK_SECRET` (≥ 32 random bytes) before any event source is connected; without it webhook ingestion returns 503.
4. `SKANDA_ZTNA_STEP_UP_MODE=disabled` is for local development only and is ignored when `NODE_ENV=production`.

## 4. Runbooks

Operational runbooks (provider outage, failed revocation, IdP outage, compromised admin, mass device non-compliance) are Tier P2 item 18 and have not been written. The previous runbook text (connector `docker run`, kill switch "dispatches simultaneous revocation across Entra, Cloudflare, Zscaler, Prisma, Twingate") described capabilities that do not exist and has been removed.
