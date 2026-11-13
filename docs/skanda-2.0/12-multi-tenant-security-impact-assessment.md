# 12 — Multi-Tenant Security Impact Assessment

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Scope | Current platform + SKANDA 2.0 additions (modes, discovery, roadmap, Copilot, departments) |
| Severity scale | Critical: cross-tenant compromise or auth bypass reachable in a production configuration · High: material control failure, exploitable with low effort or in default dev/desktop config · Medium: defence-in-depth or integrity weakness · Low: latent/hygiene |

## 1. Trust boundaries

```mermaid
flowchart LR
  subgraph Internet
    U["Tenant users"]
    A["External auditors"]
    P["Public (Trust Centre visitors)"]
    W["Integration senders / Stripe"]
  end
  subgraph Edge["TLS edge (not in repo)"]
  end
  subgraph App["SKANDA app process"]
    G["Auth gate + ABAC"]
    S["Services"]
    AI["AI gateway"]
  end
  subgraph Data
    DB[("DB (tenant rows)")]
    OBJ[("Evidence objects")]
    IDX[("Search/vector index")]
    LED[("Audit ledger")]
  end
  LLM["LLM provider"]
  U --> Edge --> G
  A --> Edge
  P --> Edge
  W --> Edge
  G --> S --> DB
  S --> OBJ
  AI --> IDX
  AI --> LLM
  S --> LED
```

## 2. STRIDE threat model

| STRIDE | Threat | Current state | Severity | Mitigation (target) |
|---|---|---|---|---|
| **S**poofing | Attacker signs in without valid credentials | Server login sound; **client sandbox personas accept any ≥4-char password when no admin is provisioned**; MFA simulated (fixed/any code); SSO accepts `mockUserEmail` (`identityGatewayService.ts:183-194, 379, 394, 494, 677-684`) | Critical | Server-side MFA (TOTP/WebAuthn) and OIDC/SAML; strip sandbox/demo auth from production bundles; build-time flag + runtime assertion |
| S | Integration sender spoofing | Webhook accepts unsigned; secret supplied by caller (`server.ts:1520-1545`) | Critical | Per-connector server-held secret, reject unsigned, timestamp tolerance, replay store persisted |
| S | Actor spoofing in approvals | `x-user-name` header / body `approvedBy` used as identity (`implementationRoutes.ts:17-19`; enterpriseRisk 3, policy 1) | High | Actor always from token |
| S | Stripe event spoofing | No signature check (`billingRoutes.ts:20-31`) | High | Verify `Stripe-Signature` |
| **T**ampering | Overwrite another tenant's state | Global blob save (`server.ts:680-710`) | Critical | Remove; entity APIs |
| T | File write outside tenant area | Path traversal via body `tenantId` (`SecureEvidenceService.ts:199`) | Critical | Context tenant; strict ID regex; object storage keys generated server-side |
| T | Inject fabricated monitoring evidence | Webhook events flagged `autoEvidenceGenerated` (`server.ts:1555-1567`) | Critical | As above + events are signals, never evidence until reviewed |
| T | Forge "immutable" ledger | In-memory ledger, literal HMAC secret labelled ED25519 (`server.ts:404-433`) | Medium | Use durable ledger; remove misleading labels |
| T | Ledger tampering at file level | SQLite triggers prevent SQL updates but not file edits | Medium | Periodic external anchoring (e.g. signed checkpoints stored off-host / RFC 3161 timestamping) |
| **R**epudiation | Unattributed AI actions, overrides | No AI logging; overrides not modelled | High | `ai_interactions`, override records in durable ledger |
| **I**nformation disclosure | Read all tenants' state | `/api/persistence/load` returns the blob (`server.ts:712-729`) | Critical | Remove/scope |
| I | Cross-tenant live events | SSE broadcast to all; `/api/webhooks/events` includes `tenant-acme` events for every filter (`server.ts:1592-1594`) | High | Per-tenant channels |
| I | Cross-tenant workflow tasks | `getAllTasks()` unscoped (`canonicalGrcRoutes.ts:200-203`) | High | Scope |
| I | Shared default tenant buckets | Absent header → `tenant_skanda` / `tenant-acme` (15 routers) | Critical | Context-only tenant; fail closed when missing |
| I | AI answer cache reuse across tenants | Cache key excludes tenant (`server.ts:4657`) | Medium | Tenant-scoped keys |
| I | Secrets in fallback literals | 6 services (doc 01 F-12) | High | Fail closed in production when secret missing; secrets manager |
| I | Evidence URL forgery | Fallback HMAC secret `skanda-evidence-vault-hmac-2026` | High | Mandatory secret / object-store pre-signed URLs |
| I | Browser storage of regulated data | Tenants/users/risks/evidence in `localStorage` | High | Server system of record; browser cache only, cleared on sign-out |
| I | Clickjacking | `X-Frame-Options` skipped; `frame-ancestors` includes `*.google.com` (`server.ts:96-106`) | Medium | `frame-ancestors 'self'` in production |
| **D**enial of service | Large bodies | 50 MB JSON/urlencoded limit globally | Medium | Per-route limits; streaming uploads |
| D | Brute force | Login throttling in-memory per instance only | Medium | Distributed rate limiting (per IP, per account, per tenant) |
| D | AI cost exhaustion | No per-tenant quota | Medium | Quotas via entitlements |
| **E**levation of privilege | Unauthenticated API in non-prod | Gate off unless `NODE_ENV=production` (`server.ts:147-165`) | High | Gate on by default; explicit dev opt-out only on localhost |
| E | Missing authorisation | AuthZ on ~6/31 routers | High | Deny-by-default route registry |
| E | Frontend-only checks | `canUserAccessModule` in `App.tsx:613`; `PermissionGate` orphaned | High (if relied upon) | Server enforcement; UI mirrors |
| E | Platform-admin cross-tenant | `isPlatformAdmin` derived from role claim (`authMiddleware.ts:473`); RLS `is_platform_admin()` bypass in SQL design | Medium | Separate staff identity plane, JIT elevation, ledgered access |

## 3. Isolation across data paths

| Path | Current | Target control | Test |
|---|---|---|---|
| DB queries | Mixed; some unscoped; Postgres RLS inactive | Request-scoped repository + RLS | Two-tenant API & SQL tests |
| Caches | AI cache unscoped; in-memory Maps keyed inconsistently | Tenant-prefixed keys; no global singletons holding tenant data | Static scan + tests |
| Background jobs | `setInterval` schedulers; TPRM reminders loop tenants (stated, Inferred) | Jobs carry tenant context explicitly; one tenant per job execution | Job tests with two tenants |
| File storage | `data/evidence_vault/<tenantId>/` with traversal risk | Object storage, server-generated keys, per-tenant prefix + bucket policy | Traversal & cross-tenant fetch tests |
| Search/vector index | None | Tenant-partitioned, pre-filtered | Canary leakage suite |
| Analytics/metrics | Hard-coded | Per-tenant computation | Formula tests |
| Logs | Console logs include tenant IDs/emails (Inferred from code) | Structured logs, PII minimisation, tenant field, retention | Log review |
| AI context | Client-supplied fields | Server-assembled, permission-filtered | AI isolation suite |
| SSE/realtime | Broadcast to all | Per-tenant channels | Two-client test |
| Exports (PDF/PPTX) | Generated client-side from browser state | Server-generated from scoped data or client from scoped API only | Export content test |

## 4. Identity and session hardening (target)

| Control | Requirement |
|---|---|
| Protocols | OIDC (Entra ID, Okta, Google) and SAML 2.0 per tenant; SCIM 2.0 provisioning bound to tenant token |
| MFA | Mandatory for admin, CISO, GRC Manager, auditors; TOTP + WebAuthn; recovery codes |
| Sessions | Short-lived access token (≤ 15 min) + rotating refresh token (HttpOnly, Secure, SameSite=Strict cookie); server-side revocation (exists: `AuthSessionService`) |
| Signing | Move from HS256 shared secret to asymmetric keys (RS256/EdDSA) with key rotation (`kid`) when multiple services verify tokens **[A — decision]** |
| Auditor access | Engagement-bound tokens with `nbf/exp`; revocation on engagement close |

## 5. Secrets, encryption, resilience

| Area | Current | Target |
|---|---|---|
| Secrets | `.env` + fallback literals; `EnterpriseSecretsManager` derives master key from literal (`:58`) | Cloud secrets manager/KMS; boot fails if missing in production |
| Encryption at rest | Not implemented for JSON/SQLite files (label claims otherwise) | Managed DB encryption; object storage SSE-KMS; optional per-tenant keys for Enterprise tier |
| Encryption in transit | Edge not in repo | TLS 1.2+ at edge; HSTS (header already set by `ProductionReadinessService`) |
| Malware scanning | EICAR substring only | ClamAV/ICAP or cloud scanning service; quarantine bucket; file-type sniffing |
| Backup/DR | `DisasterRecoveryService.ts` present (not verified operationally) | Automated backups, PITR, tested restore, RPO/RTO defined per tier **[A]** |
| Retention | Not found as enforced policy | Per-tenant retention configuration; purge jobs cascade to objects & index |

## 6. Findings register (security subset)

| ID | Severity | Title | Phase to fix |
|---|---|---|---|
| F-01 | Critical | Global cross-tenant persistence blob | 1.5 |
| F-02 | Critical | Unauthenticated, unsigned webhook ingestion into any tenant | 1.5 |
| F-03 | Critical | Evidence upload tenant spoofing / path traversal | 1.5 |
| F-04 | Critical | Client-simulated MFA/SSO and sandbox personas | 1.5 |
| F-05 | Critical | Shared default tenant buckets when tenant header absent | 1.5 |
| F-06 | High | Auth gate off by default outside production | 1.5 |
| F-07 | High | Missing authorisation; header-supplied actor identity | 1.5 / 9 |
| F-11 | High | SSE broadcast, unscoped workflow tasks, global appetite, AI cache | 1.5 |
| F-12 | High | Fallback secrets; simulated KMS | 1.5 |
| F-13 | High | No real malware scanning | 6 |
| F-14 | High | Unsigned Stripe webhook; no entitlement enforcement | 11 |
| F-19 | Medium | CSP/framing/body-size | 11 |
| F-16 | Medium | Misleading cryptographic/encryption labels | 1.5 |
| F-22/23 | Low | Latent static context; unscoped `getOrganizationById` | 1.5 |

## 7. Security acceptance gates

1. Automated two-tenant suite (doc 14 §4) passes against every router, with the global gate **on** and the dev bypass **off**.
2. No route without a declared permission (registry test).
3. Zero literal secrets in `server/` (secret-scan test).
4. Pen-test of Phase 1.5 fixes by an independent tester before any external customer onboarding **[A — recommended]**.
