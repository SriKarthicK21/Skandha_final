# SKANDA AI GUARDIAN — Dependency-Ordered Production Readiness Roadmap

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D17` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Deliverable | `#17 — AIG_PRODUCTION_READINESS_ROADMAP.md` (§10) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

---

## 1. Re-Ordering Principle (§10)
Rather than executing generic linear feature phases (Phases 0–10), this roadmap re-orders execution **strictly by dependency graph and verified P0 blocker elimination**:
1. **P0 Blockers Come First (`Phases 0–3`):** Baseline commit & claim freeze -> PostgreSQL `FORCE RLS` & Real KMS -> Fail-Closed Auth/RBAC & Privacy Break-Glass -> Deterministic DLP & Extension Policy Sync Wiring.
2. **P1 Production Must-Haves Next (`Phases 4–5`):** Incident Lifecycle / `CapaLifecycleEngine` + Admin UI + Extension Hardening + SRE Reliability/Monitoring.
3. **P2 & Independent Gate Validation Last (`Phases 6–7`):** SIEM/Entra/Opt-In AI + External Pentest, DPIA Sign-Off & `G17` Human Authority Intake.

---

## 2. Sequenced Phases (P0-First Remediation to Production Release)

### Phase 0 — Emergency Governance Containment, Claim Alignment & Clean Baseline (P0)
- **Objectives:** Keep unsafe capabilities locked; correct overclaiming marketing copy (`CLM-01`–`06`); fix RBAC regression (`46/47 -> 47/47`); commit clean baseline.
- **Dependencies:** None (immediate entry).
- **Work Packages & Gaps:** `AIG-GAP-021`, `AIG-GAP-022` (partial: `getEffectivePermissions`), Landing copy review (`#3`), `FEATGenAIRiskSentinel` mock labelling (`AIG-FND-015`).
- **Acceptance Criteria:** `tests/rbac-authorization.test.ts` returns `47/47 PASS`; `CLM-01..06` wording revised; `WT_ONLY` AIG codebase audited & cleanly merged to integration branch with CI build green (`tsc`, extension Vite/WXT build).
- **Security Gates:** `G0`, `G1`, `G16` (claims).
- **Feature Flag / Rollback:** `ActivationLockGuard` remains `LOCKED` for all 8 capabilities (`HTTP 423`); revert branch merge commit cleanly.

### Phase 1 — PostgreSQL Multi-Tenant Schema (`FORCE RLS`) & Real Cloud KMS Foundation (P0)
- **Objectives:** Eliminate SQLite production dependency and plaintext DEK wrapping (`akv-wrap:hex`).
- **Dependencies:** Phase 0 (`G1`).
- **Work Packages & Gaps:** `AIG-GAP-020` (`018`–`021` rewritten into `server/db/migrations/` with `FORCE RLS`, FKs, partitioned telemetry, `withTenantScope`), `AIG-GAP-007` (real AWS KMS / Azure Key Vault `KeyProvider` + KMS-backed ES256 token signer; delete `akv-wrap:hex`).
- **Acceptance Criteria:** Migrations apply cleanly & rollback cleanly on PostgreSQL 15+; `SchemaPresenceGuard` queries `pg_tables`; zero cross-tenant reads by non-superuser role; KMS encrypt/unwrap/sign verified against Vault emulator/test KMS.
- **Security Gates:** `G2`, `G7`.
- **Feature Flag / Rollback:** Feature-flagged DB migration down-scripts (`rollback/*.sql`); `PRODUCTION_KEY_PROVISIONING_LOCKED` remains locked until `G7` passes.

### Phase 2 — Fail-Closed Device Auth, RBAC, Admin Route Isolation & Privacy Break-Glass (P0)
- **Objectives:** Close all authentication bypasses (`deviceAuthMiddleware` DB fallback, optional `ath`), server gate collision (`server.ts:185`), unguarded `deviceRoutes.ts` (`AIG-FND-008`), and implement pseudonym vault + break-glass workflow.
- **Dependencies:** Phase 1 (`G2`, `G7`).
- **Work Packages & Gaps:** `AIG-GAP-006`, `AIG-GAP-010`, `AIG-GAP-011`, `AIG-GAP-022` (route RBAC).
- **Acceptance Criteria:** `authenticateDevice()` fails `503` without DB & validates mandatory `ath` + scopes + atomic PG `jti` replay + raw-body digest; every `deviceRoutes` endpoint enforces RBAC; `GET /device` & telemetry return `actor_pseudonym` only; dual-custody Privacy Officer break-glass verified with `DurableAuditLedger`.
- **Security Gates:** `G3`, `G4`, `G5`, `G6`, `G8`, `G10`.
- **Feature Flag / Rollback:** `EXTERNAL_INTEGRATIONS` & `EMPLOYEE_MONITORING` stay `LOCKED` until all `Roles × Endpoints × Cross-Tenant` automated tests pass.

### Phase 3 — End-to-End Extension Transport, Signed Policy Evaluation & Deterministic DLP (P0/P1)
- **Objectives:** Wire extension background SW to DPoP + HTTPS endpoint, unify IndexedDB outbox, feed synced signed JWS policies into `content.ts`, unify Verhoeff/Luhn + full `redactText`, add source-code/SSN/PHI/multilingual detectors.
- **Dependencies:** Phase 2 (`G5`, `G6`, `G10`).
- **Work Packages & Gaps:** `AIG-GAP-004`, `AIG-GAP-008`, `AIG-GAP-013`, `AIG-GAP-002`, `AIG-GAP-009` (Part 1: code/SSN/multilingual; binary server parser in Phase 4).
- **Acceptance Criteria:** End-to-end test: Admin approves/publishes JWS policy -> Extension polls via DPoP -> Chrome blocks/redacts prompt -> Event batches persisted in PostgreSQL `aig_telemetry_events`; 500-item DLP benchmark achieves **`>= 90% F1`, `<= 5% FPR`, 0% unredacted leakage**.
- **Security Gates:** `G6`, `G9`, `G11`.
- **Feature Flag / Rollback:** `LIVE_TELEMETRY_INGESTION`, `POLICY_DISTRIBUTION_AND_SYNC`, and `ENFORCEMENT_AND_BLOCKING` unlocked strictly in staging canary tenant; `engageGlobalKillSwitch` halts extension upload cleanly.

### Phase 4 — Control Plane UI, Incident Correlation (`CapaLifecycleEngine`), Binary Attachment DLP & Browser Hardening (P1)
- **Objectives:** Expose Policy Authoring/SoD/Dry-Run API + GRC Admin Console; link telemetry to `CapaLifecycleEngine` + alerts; support safe binary PDF/DOCX/XLSX inspection + live Playwright Chrome & WCAG 2.2 AA verification + MDM Intune/GPO packages.
- **Dependencies:** Phase 3 (`G9`, `G11`).
- **Work Packages & Gaps:** `AIG-GAP-014`, `AIG-GAP-015`, `AIG-GAP-024`, `AIG-GAP-001`, `AIG-GAP-003`, `AIG-GAP-009` (binary attachment pipeline), `AIG-GAP-023` (Playwright/WCAG).
- **Acceptance Criteria:** Correlated blocked events auto-open deduplicated CAPAs; Admin console WCAG 2.2 AA verified (`axe-core`); live Chromium/Edge Playwright suite passes across all 5 target AI platforms; Intune MDM package verified.
- **Security Gates:** `G12`, `G13`, `G16` (UI & WCAG).
- **Feature Flag / Rollback:** UI workspace hidden behind module entitlement & `ActivationLock` UI status badge; extension v1.x pinned via MDM rollback.

### Phase 5 — Production Reliability, Rate Limiting, Retention TTL, SIEM/Entra & Opt-In AI Triage (P1/P2)
- **Objectives:** Add per-device/tenant rate limits, `OutboxBrokerService` DLQ, Prometheus/SLO alerts, retention TTL partition pruning, backup/DR drills, Entra group scoping, SIEM/Jira/Slack export, and opt-in redacted-first AI alert triage (`ProviderRouter`).
- **Dependencies:** Phase 4 (`G12`, `G13`).
- **Work Packages & Gaps:** `AIG-GAP-005`, `AIG-GAP-012` (TTL purge), `AIG-GAP-016`, `AIG-GAP-017`, `AIG-GAP-018`, `AIG-GAP-019`.
- **Acceptance Criteria:** Load benchmark sustains `>= 1,000 events/sec` at `p95 <= 150 ms`; PG failover/restore drill meets `RPO <= 5m`, `RTO <= 30m`; SIEM connector passes contract + zero-PII tests.
- **Security Gates:** `G14`, `G15`.

### Phase 6 — Independent Security Validation, Legal DPIA & Human Authority Go-Live (`G17`)
- **Objectives:** Commission independent external penetration test (extension, DPoP, API, PG RLS), complete DPIA & employment/works-council legal approvals, promote status `SECURITY_VALIDATION -> RELEASE_CANDIDATE -> PRODUCTION_READY` via signed Human Authority record (`HA`).
- **Dependencies:** Phases 0–5 (`G0`–`G16 ALL PASS`, zero open P0/P1 findings).
- **Security Gates:** `G17` (`PASS`).
