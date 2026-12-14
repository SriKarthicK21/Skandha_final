# SKANDA AI GUARDIAN — Target Enterprise Architecture

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D18` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Deliverable | `#18 — AIG_TARGET_ENTERPRISE_ARCHITECTURE.md` (§10) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Core Design Principle: Reuse First, Extend Second, Build New Only With ADR (§10)
Per Directive §10, AI Guardian MUST NOT create parallel ad-hoc databases, incident trackers, workflow engines, or secrets vaults:
- **REUSE DIRECTLY (`VERIFIED PATH`):**
  - `server/lib/tenantGuard.ts` (`withTenantScope`, PostgreSQL `SET LOCAL app.current_tenant_id`) & `server/services/PostgresConnectionManager.ts`
  - `server/rbac/permissions.ts` (`7` canonical roles + `authorize()`) & `server/middleware/authMiddleware.ts`
  - `server/services/CapaLifecycleEngine.ts` (findings & remediation SLA lifecycle) & `src/services/canonical/WorkflowService.ts`
  - `server/services/EnterpriseAuditService.ts` + `DurableAuditLedger.ts` + `CryptographicWormLedger.ts`
  - `server/services/OutboxBrokerService.ts` (durable async job & webhook/SIEM retry outbox)
  - `server/services/ai/gateway/{ProviderRouter,OutboundDataProtection,ModelRegistry}.ts` & `server/services/ai/secrets/RedactionScrubber.ts`
  - `src/services/brandguard/brandguardNotificationService.ts` & `server/services/ztna/ZtnaDeviceTrustService.ts`
- **EXTEND / FIX:**
  - `extension/` (wire background sync -> signed DPoP -> unified IndexedDB outbox -> verified policy evaluator -> shared Verhoeff/Luhn DLP engine)
  - `server/services/aiGuardian/crypto/KeyProvider.ts` (replace plaintext `akv-wrap:hex` stub with real Vault/KMS wrapping + asymmetric signing)
  - `server/routes/{deviceRoutes,telemetryRoutes,policyRoutes}.ts` (PostgreSQL `withTenantScope`, fail-closed auth, RBAC, rate limits, admin policy CRUD)
- **NEW WITH ADR:**
  - `PrivacyIdentityVaultService` + Dual-Custody Break-Glass Workflow (`ADR-AIG-010`: strict separation of pseudonymous `actor_pseudonym` telemetry from `user_id`)
  - Partitioned PostgreSQL `018`–`021` Production Migration (`ADR-AIG-011`: `FORCE ROW LEVEL SECURITY` on every AIG tenant table).

---

## 2. C4 System Context & Container Architecture Diagrams

```mermaid
flowchart TB
  subgraph Endpoint["Enterprise Managed Endpoint (MDM / Intune)"]
    EMP["Employee Browser (Chrome / Edge Enterprise)"]
    EXT["MV3 Extension Sensor (content.ts + Closed Shadow DOM + WebCrypto ECDSA Identity + IndexedDB Policy & Outbox)"]
    EMP <-->|"DOM Interception (<15ms DLP)"| EXT
  end

  subgraph Edge["Skanda SaaS Ingress & Auth Boundary"]
    LB["TLS Reverse Proxy / WAF"]
    DEV_AUTH["Device Auth Gateway (DPoP + Mandatory ath + Body SHA-256 + Fail-Closed PG Check)"]
    USR_AUTH["Admin Human Auth Gateway (JWT + RBAC authorize() + TenantScope)"]
    LB -->|"/api/v1/ai-guardian/{device/heartbeat,telemetry,policy/current}"| DEV_AUTH
    LB -->|"/api/v1/ai-guardian/admin/** & GRC UI"| USR_AUTH
  end

  subgraph Core["Skanda Control Plane & Shared Engines"]
    TEL["Telemetry Ingestion Service (PrivacyGuard + Rate Limit + Dedup)"]
    POL["Policy Service (WorkflowService SoD + Deterministic Compiler + KMS Signer)"]
    DLP_P["Privacy Vault & Break-Glass Gate (K>=5 Cohort + Pseudonyms)"]
    CORR["Correlation Engine -> CapaLifecycleEngine (VERIFIED REUSE)"]
    OBX["OutboxBrokerService -> SIEM / Sentinel / Jira / Slack"]
    AUDIT["DurableAuditLedger + WORM Merkle Anchor"]
    AIGW["ProviderRouter / OutboundDataProtection (Opt-In Redacted Triage Only)"]
  end

  subgraph Store["Production Multi-Tenant Data Plane"]
    PG[("PostgreSQL 15+ (Partitioned AIG Tables + FORCE ROW LEVEL SECURITY)")]
    KMS["Cloud KMS / Azure Key Vault (Signing Keys & Envelope KEK)"]
  end

  EXT -->|"HTTPS DPoP JSON Class B"| LB
  DEV_AUTH --> TEL & POL
  USR_AUTH --> POL & DLP_P & CORR
  TEL --> PG
  TEL --> CORR --> PG
  CORR --> OBX
  TEL & POL & DLP_P --> AUDIT --> PG
  POL & DLP_P --> KMS
  CORR -. "Opt-In Redacted Only" .-> AIGW
```

---

## 3. Core Sub-Architecture Designs

1. **Key Custody & Sender-Constrained Transport (`D3`):**
   - Browser generates non-exportable WebCrypto P-256 key (`extractable: false`), bound per device at 3-phase admin/Entra enrolment.
   - Server `KeyProvider` removes `akv-wrap:hex` stub cleanly (`AIG-FND-003`) and delegates both DEK wrapping and `at+jwt` / policy JWS ES256 signing to KMS/Key Vault SDKs (`G7`).
   - `authenticateDevice()` fails closed (`HTTP 503`) if PG pool is unavailable (`AIG-FND-005`), requires `ath` matching `SHA-256(accessToken)`, enforces endpoint scopes, executes atomic PostgreSQL `INSERT INTO aig_device_dpop_replays ON CONFLICT DO NOTHING`, and verifies `bdy` raw-body SHA-256 digest (reconciling `CLM-03` wording).
2. **Deterministic DLP & Policy Pipeline (`D4` + `D6`):**
   - Shared TypeScript `@skanda/aig-detectors` (compiled into both extension and server) implementing: `NFKC Normalise -> Luhn + Verhoeff + IBAN/SSN/PAN + Shannon Entropy + Keyword/AST Code -> Complete Redaction -> Compiled JWS Rule Evaluator (Most Specific Scope -> Most Restrictive Action)`.
   - `content.ts` fetches compiled rules via Chrome IPC from `ExtensionPolicyStore` (`AIG-FND-010`) and fails closed on high-risk credentials when offline.
3. **Privacy-First Pseudonym Vault & Activation Lock (`D5` + `D10`):**
   - Telemetry records never contain email, employee ID, or Class A prompt snippets. Incidents store tenant-salted `actor_pseudonym`.
   - Re-identification calls `PrivacyBreakGlassService` requiring `EMPLOYEE_MONITORING` gate unlock in PostgreSQL `aig_activation_gates`, ticket ref, SecOps request + Privacy Officer approval (`SoD`), `4h` TTL, and immutable `DurableAuditLedger` entry.
4. **Database & Observability (`D10` + `D11`):**
   - Unified PostgreSQL migrations `018`–`021` consolidated cleanly in `server/db/migrations/` with `FORCE ROW LEVEL SECURITY`, composite tenant foreign keys, weekly/monthly range partitions on `aig_telemetry_events`, automated 90-day partition drop, Prometheus counters/histograms (`/metrics`), and `OutboxBrokerService` retry/DLQ workers.
