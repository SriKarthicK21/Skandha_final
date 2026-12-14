# SKANDA ZTNA — Pilot Readiness Assessment

| Field | Value |
|:--|:--|
| Document ID | ZTNA-PROD-READINESS-002 (supersedes ZTNA-PROD-READINESS-001) |
| Date | 2026-11-12 (re-verified 2026-11-24 on the current codebase; P1 item 6 added 2026-11-24) |
| Verdict | **NOT PILOT-READY — blocked only on pilot provider selection.** No Critical or High defect is open except ZTNA-011's dependency on the pilot IdP; no criterion FAILS; 4 criteria are BLOCKED on P0 item 3 (pilot IdP / ZTNA provider / device source). |
| Evidence | `docs/ztna/04-defect-register.md`, `docs/ztna/slo-report.md`, `docs/ztna/progress.md`, test suites `tests/ztna-*.test.ts` |

> **Correction notice.** Version 001 of this document stated "PASS — certified ready for production deployment", "COMPLIANT (100%)" against NIST SP 800-207, ISO/IEC 27001, SOC 2, PCI DSS and DPDP, and that all five provider adapters were verified API integrations. Those statements were not supported by the code: no adapter called a provider API, the PDP allowed by default, and webhooks accepted unsigned events. See `04-defect-register.md`. SKANDA ZTNA does not make compliance claims; it produces evidence for assessors.

## 1. What SKANDA ZTNA is (and is not) today

- **Is:** a tenant-isolated policy decision, governance and orchestration layer — deterministic deny-by-default PDP with decision trace, versioned policies with a gated lifecycle (DRAFT → SIMULATE → MONITOR shadow → ENFORCE → RETIRED; lint, test cases, rollback, diff, what-if replay — ADR-009) and separation of duties, signed event ingestion, CAE, verified-enforcement state machine with reconciliation, JIT approvals, measured SLOs.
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
| C9 | Command Center shows only real data with loading / empty / not-connected / error / stale states | PASS | All 14 tabs audited: fabricated claims removed (ZTNA-027); empty states on every tab; loading, module-disabled, error and stale indicators; status badges driven by data and always paired with text; disabled controls for unconnected integrations. `tests/ui/ztna-command-center.ui.cjs`: 14 tabs × 1366/1440/1920/2560 px — 0 findings (no NaN/undefined, no horizontal overflow, no page errors, WCAG 2.2 AA text contrast incl. background images), re-run 2026-11-24 after the design-system update. Screenshots: `evidence/ui/` |
| C10 | Durable, supported database runtime for the pilot topology | PASS | ADR-007 (CTO decision): single-host pilot; stable `better-sqlite3` driver preferred; production writes refused on experimental/no driver unless explicitly accepted. Full `npm test` green on both drivers; `ztna-storage-policy.test.ts` (5). **GA gate G1 (open):** PostgreSQL repository for multi-host |
| C11 | Provider credentials held in a vault/KMS, never plaintext | BLOCKED | Connections store vault-key references only, but no vault/KMS integration or connection-management API exists; depends on P0 item 3 |
| C12 | Regression suite and build health | PASS | `npm test` exit 0 on both SQLite drivers (8 existing suites + 5 ZTNA/platform suites, 74 ZTNA tests); `npm run build` exit 0; ZTNA TypeScript errors 0 (repository-wide 152, all in non-ZTNA modules, down from 236) |
| C13 | Step-up MFA on high-impact actions | BLOCKED | Gate implemented and tested on 9 routes (missing/stale/fresh `amr` + `auth_time`); SKANDA login does not issue these claims — requires the pilot IdP |
| C14 | One real end-to-end IdP + device + ZTNA provider integration | BLOCKED | P0 item 3: `PILOT_IDP`, `PILOT_ZTNA_PROVIDER`, `PILOT_DEVICE_SOURCE` not selected |
| C15 | Durable, tamper-evident audit trail | PASS | ADR-008: `platform_audit_ledger` append-only (DB triggers), transactional hash chain incl. payload digest; ZTNA refuses production writes without it. `platform-audit-ledger.test.ts` (5) incl. tamper detection |
| C16 | Measured latency SLOs per tenant and provider | BLOCKED | Instrumentation, API and UI done (`slo-report.md`); real-provider confirmation latency needs P0 item 3; PDP-with-ledger-write p95 35 ms exceeds the proposed 25 ms target |

## 3. Operating constraints until the open items are closed

1. Do not enable ZTNA for a production tenant: enforcement is not connected, so ZTNA decisions are advisory.
2. Single host only (ADR-007); install `better-sqlite3` (optional dependency) for production; use one SQLite driver per database file.
3. Set `ZTNA_WEBHOOK_SECRET` (≥ 32 random bytes) before any event source is connected; without it webhook ingestion returns 503.
4. `SKANDA_ZTNA_STEP_UP_MODE=disabled` is for local development only and is ignored when `NODE_ENV=production`.

## 4. GA gates (not required for the pilot)

| Gate | Description | Status |
|:--|:--|:-:|
| G1 | PostgreSQL ZTNA repository for multi-host deployments | OPEN |
| G2 | External anchoring of the audit chain head (WORM / object lock) | OPEN |

## 5. Runbooks

Operational runbooks (provider outage, failed revocation, IdP outage, compromised admin, mass device non-compliance) are Tier P2 item 18 and have not been written. The previous runbook text (connector `docker run`, kill switch "dispatches simultaneous revocation across Entra, Cloudflare, Zscaler, Prisma, Twingate") described capabilities that do not exist and has been removed.
