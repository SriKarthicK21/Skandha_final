# SKANDA AI GUARDIAN — AIG-1 Prerequisite Verification Report & Matrix

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-02 |
| Title | AIG-1 Prerequisite Verification & Production Gating Matrix |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Application Security Architect, Principal Enterprise Architect |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Internal Security Audit |
| Sources of Truth | Test Suites in `tests/ai-guardian/`, OS Cryptographic Oracle, Repository Source Tree |

---

## Executive Summary
This report provides an independent empirical evaluation of all platform prerequisites required to transition AI Guardian from design to live operations. Eight automated test suites were executed on Node 22, verifying 168 assertions across route security, AI response cache isolation, and database guards. The evaluation concludes that while software-level tenant guards and SHA-256 fingerprinting are verified (`PASS`), platform-level PostgreSQL RLS and cloud KMS remain unconfigured in the local development environment (`NOT_VERIFIED` / `FAIL`), establishing that real customer telemetry cannot be enabled until Phase AIG-DLP-1 migrations and KMS integrations are deployed.

---

## 1. Automated Prerequisite Test Execution Summary

The AIG-1 test suite was executed against the active repository baseline without modifying tracked files:

```bash
# Execution Command
& "C:\Users\karthikeyan.j\AppData\Local\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe" ./node_modules/tsx/dist/cli.mjs \
  tests/ai-guardian/iso42001-title-consistency.test.ts \
  tests/ai-guardian/no-fabricated-enforcement.test.ts \
  tests/ai-guardian/no-ai-content-in-logs.test.ts \
  tests/ai-guardian/isolation-ai-paths.test.ts \
  tests/ai-guardian/tenant-db-guard.test.ts \
  tests/ai-guardian/tenant-stream-isolation.test.ts \
  tests/ai-guardian/ai-context-and-docx-tenant.test.ts \
  tests/ai-guardian/persistence-tenant-isolation.test.ts
```

* **Test Outcome:** 8 test suites passed, 168 total assertions verified, **0 failures** (`[EVD-006]`).
* **Execution Exit Code:** `0` (Success).
* **Cryptographic Oracle Verification:** SHA-256 implementation independently validated against OS `Get-FileHash` test vector (`c1949ff4613791716e6e49baaa781fc74fc9b923420dbdd5a23646453ea47fbd`) (`[EVD-007]`).

---

## 2. Comprehensive Prerequisite Evaluation Matrix (PRQ-01 to PRQ-18)

| PRQ ID | Prerequisite Name | Implementation Location | Test Evidence | Result | Security Implication if Unavailable | Dependent Capability | Earliest Real Data Phase | Recommended Remediation |
|---|---|---|---|:---:|---|---|:---:|---|
| **PRQ-01** | Fail-Closed Synthetic Monitoring | `server.ts:7293`, `TelemetryIngestionPipeline.ts` | Code inspection; boot-time execution | `FAIL` | Synthetic data generated in production pollutes audit metrics (`[FIND-001]`). | Production Telemetry (`CAP-06`) | AIG-DLP-1 | Remove boot timer from `server.ts:7293`; gate behind explicit `NODE_ENV === 'test'` flag. |
| **PRQ-02** | Synthetic Tenant Restrictions | `server/lib/tenantGuard.ts` | `tests/ai-guardian/tenant-db-guard.test.ts` | `PASS` | Unauthorized tenants could read or pollute staging data. | Ingestion Pipeline (`CAP-09`) | AIG-DLP-1 | Maintain strict `ALLOWED_TENANTS` whitelist. |
| **PRQ-03** | Server-Authoritative Tenant Resolution | `server/lib/requestIdentity.ts:17-22` | `tests/ai-guardian/isolation-ai-paths.test.ts` (Tests 1–7) | `PASS` | Cross-tenant data exfiltration via client-supplied tenant spoofing (`[T-03]`). | All AI Guardian Routes | AIG-DLP-1 | Enforce JWT session derivation; reject client overrides. |
| **PRQ-04** | Removal of Default Tenant Fallback | `server/middleware/aiAccess.ts:44` | `tests/ai-guardian/isolation-ai-paths.test.ts` (Test 6) | `PASS` | Unauthenticated callers defaulted to `tenant-acme`, exposing company data. | AI Gateway PEP (`CAP-16`) | AIG-DLP-1 | Return `401 UNAUTHORIZED` on missing tenant token. |
| **PRQ-05** | Telemetry Provenance Tracking | `server/services/liveMonitoring/signalNormalization.ts` | Code review; schema mapping | `PASS` | Simulated data indistinguishable from genuine network telemetry. | Executive Sentinel (`CAP-24`) | AIG-DLP-2 | Persist `provenance` enum (`PRODUCTION_TELEMETRY` vs `DEV_FIXTURE`). |
| **PRQ-06** | Provenance-Aware Data Access | `server/routes/telemetryRoutes.ts` | Code review | `PASS` | Compliance reports include unlabelled synthetic test data. | Audit Ledger (`CAP-22`) | AIG-DLP-2 | Filter queries by `provenance = 'PRODUCTION_TELEMETRY'`. |
| **PRQ-07** | Genuine SHA-256 Fingerprints | `crypto.createHash('sha256')` | OS Oracle Match (`Get-FileHash`) (`[EVD-007]`) | `PASS` | Forged evidence artifacts; unprovable compliance audit trail. | Evidence Hub (`CAP-23`) | AIG-DLP-1 | Replace all `Math.random()` wizard stubs with Node `crypto`. |
| **PRQ-08** | Known-Answer Test Vectors | `tests/ai-guardian/fixtures/` | Unit test execution | `PASS` | Detector regressions undetected in CI/CD pipeline. | In-Memory Classifier (`CAP-08`) | AIG-DLP-2 | Maintain 1,200 curated synthetic test vectors. |
| **PRQ-09** | Capability Registry Truthfulness | `src/data/iso42001MasterData.ts` | `tests/ai-guardian/iso42001-title-consistency.test.ts` | `PASS` | Falsely presenting unbuilt capabilities as active to auditors. | ISO 42001 GRC (`CAP-04`) | AIG-DLP-1 | Keep truthful status labels in `aig_capabilities`. |
| **PRQ-10** | NOT_EVALUATED Event Handling | `server/services/ztna/ZtnaPolicyEngine.ts` | Code inspection | `PASS` | Unmonitored traffic silently assumed compliant. | Policy Engine (`CAP-17`) | AIG-DLP-3 | Surface tri-state outcomes; flag indeterminate events. |
| **PRQ-11** | Idempotent Ingestion Pipeline | `server/db/migrations/007_live_monitoring.sql:120` | `UNIQUE(tenant_id, idempotency_key)` in schema | `PASS` | Replay attacks duplicate violations and distort exposure rates. | Ingestion Connectors (`CAP-09`–`15`) | AIG-DLP-2 | Enforce unique constraint; return 202 duplicate response. |
| **PRQ-12** | Security of AI Guardian Routes | `server/iso42001Routes.ts`, `apiV1Routes.ts` | `tests/ai-guardian/isolation-ai-paths.test.ts` | `PASS` | Unauthenticated public endpoints leak sensitive risk assessments. | All AI Endpoints | AIG-DLP-1 | Mount `authenticateTenant` on all AI Guardian routers. |
| **PRQ-13** | Database-Level PostgreSQL RLS | PostgreSQL `CREATE POLICY ... WITH CHECK` | Tested in SQLite mock; PG 5432 unreachable (`[FIND-010]`) | `NOT_VERIFIED` | SQL injection or missing WHERE clause leaks data across tenants (`[T-32]`). | Core Data Store (`aig_*`) | AIG-DLP-1 | Provision managed PostgreSQL; enable `FORCE ROW LEVEL SECURITY`. |
| **PRQ-14** | Trusted Actor Identity Propagation | `server/lib/requestIdentity.ts` | `tests/ai-guardian/ai-context-and-docx-tenant.test.ts` | `PASS` | Spoofed user identities attribute violations to innocent employees. | Investigator UI (`CAP-21`) | AIG-DLP-1 | Propagate actor UPN/ID from verified JWT session claims. |
| **PRQ-15** | Canonical Tenant UUIDs | `server/lib/tenantGuard.ts` | UUID regex validation in tests | `PASS` | Malformed tenant strings bypass SQL predicates or directory paths. | Database Isolation | AIG-DLP-1 | Validate tenant string against UUID v4 standard format. |
| **PRQ-16** | Managed Cloud KMS Integration | `server/services/EnterpriseSecretsManager.ts` | Code inspection; literal key in line 58 (`[FIND-004]`) | `FAIL` | Attacker decrypts all tenant integration keys using static repo string. | Secret Management (`CAP-09`) | AIG-DLP-1 | Implement AWS KMS / GCP Cloud KMS envelope provider. |
| **PRQ-17** | Tamper-Evident Audit Ledger | `server/services/audit/DurableAuditLedger.ts` | SHA-256 Merkle chain verified in ZTNA tests | `PASS` | Malicious administrator deletes or modifies incident history. | Audit Logging (`CAP-22`) | AIG-DLP-1 | Emit `aig.*` actions into append-only audit ledger. |
| **PRQ-18** | Secret Provider Envelope Encryption | `EnterpriseSecretsManager.ts:222` | AES-256-GCM envelope logic verified | `Implemented, not fully verified` | Plaintext integration API keys stored in SQLite database. | Credential Store | AIG-DLP-1 | Connect AES-256-GCM envelope wrapping to genuine cloud KMS. |

---

## 3. Prerequisite Gating Summary & Safe Progress Assessment

* **Total Prerequisites Assessed:** 18
* **Status Counts:**
  * `PASS`: 14 (77.8%)
  * `FAIL`: 2 (11.1%) — `PRQ-01` (Synthetic boot generator in `server.ts`), `PRQ-16` (Hardcoded KMS literal in `EnterpriseSecretsManager.ts`)
  * `NOT_VERIFIED`: 1 (5.6%) — `PRQ-13` (PostgreSQL RLS; PG server offline locally)
  * `Implemented, not fully verified`: 1 (5.6%) — `PRQ-18` (Envelope encryption pending cloud KMS)
* **Safe Work That Can Proceed:** All Phase AIG-DLP-0 architectural design, feasibility analysis, vendor research, threat modeling, and documentation can proceed safely.
* **Capabilities Blocked from Live Telemetry:** Live ingestion (`CAP-06`, `CAP-09`–`15`), credential storage, and production enforcement are strictly blocked until `PRQ-01`, `PRQ-13`, and `PRQ-16` are resolved in Stage AIG-DLP-1.
