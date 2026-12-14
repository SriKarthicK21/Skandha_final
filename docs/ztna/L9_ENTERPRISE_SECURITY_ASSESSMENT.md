# L9 Enterprise Security Assessment (Workstream G)

**Label:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. Negative API tests only; actual findings only.

**Environment:** LOCAL, Node v26.13.0 + `node:sqlite` (outside `engines`; Node 22 not permitted).

## 1. Executed coverage (final validation, scratch L9b, 3 runs)

| Area | Suites (tests) | Result |
|:--|:--|:--|
| Identity and authentication (platform JWT) | `ztna-security-verification` (16), `ztna-decision-adversarial` (10) | Pass. `alg:none`, HS512 header, tampered payload, wrong secret, expired, `nbf`, wrong issuer and wrong audience → 401. **The token without `exp` is accepted (ASA-01).** |
| Authorization | Route inventory locked to the permission matrix; 403 for every other permission; unknown, malformed or empty principals fail closed on 12 decision routes (`ztna-decision-viewer-privacy` 8) | Pass. Four interim permission mappings remain (G01). Shared RBAC: AIG-DEC-007 pending (G03). |
| Policy | Lifecycle with separation of duties, supersession (replay uses the recorded version), rollback (`ztna-policy-lifecycle` 10, integrity 10) | Pass. **No optimistic concurrency on policy edits (ASA-03).** |
| Decision engine | Equivalence 24 (23 golden cases), intelligence 25, integrity 10, ledger concurrency 5, audit double 4 | Pass |
| Tenant isolation | Cross-tenant `:id` 404 byte-identical to a missing object on 7 routes; lists isolated; body `tenantId` ignored | Pass. Timing measured, not claimed equal: 200 interleaved pairs, Δp50 between −0.017 and +0.009 ms in earlier runs. |
| Database safety | `ztna-schema-guard` (12) | Pass on L9b; **4/12 on the real working tree's code (L8)** |
| Webhook | End-to-end, 20 cases plus W21 | 16/20 unpatched, 20/20 with the isolated patch |

## 2. OWASP API Security Top 10 (2023) and ASVS mapping (actual results)

| Risk | Result | ASVS (v4.0.3) reference |
|:--|:--|:--|
| API1 BOLA | PASS (LOCAL) | V4.2.1 |
| API2 Broken authentication | **FAIL in production start configuration (ASA-02, P1)**; ASA-01 P3 | V3.5.3 (token expiry), V2.10 / V6.4 (secret management) |
| API3 BOPLA | PASS after WS-E (viewer allowlist in the working tree); mass assignment ignored | V4.2.1, V5.1.2 |
| API4 Resource consumption | Partial: caps and rate limits (single process); webhook 50 MB parse before verification without the patch | V11.1.4, V13.1.3 |
| API5 Function-level authorization | PASS | V4.1.1 |
| API6 Sensitive flows | PASS (step-up, idempotency, separation of duties) | V4.1.5 |
| API7 SSRF | PASS by inspection (no outbound HTTP in ZTNA) | V12.6.1 |
| API8 Misconfiguration | **FAIL:** development trust in the production bundle (ASA-02); start-up schema changes on the configured database (**P0 Z7P-F-01**, guard patch only); experimental driver fallback (L9-B-01) | V14.1.1, V14.2 |
| API9 Inventory | PASS (route inventory test); duplicate mount (ZTNA-025, Low) | V14.5 |
| API10 Unsafe consumption | N/A (no providers) | — |

**Identity-provider-dependent checks** (revocation, MFA claims, disabled-user propagation): NOT_VERIFIABLE (no provider integrated; ZTNA-011).

## 3. Findings (L9 scope)

| ID | Sev. | Status | Owner |
|:--|:-:|:--|:--|
| Z7P-F-01: ZTNA start-up and lazy schema changes on the configured database | **P0** | FIXED_NOT_FULLY_VERIFIED (guard patch only; not in the real tree) | ZTNA plus Migration Owner |
| ASA-02: development JWT secret under `npm start` | **P1** | REPRODUCED_UNRESOLVED / BLOCKED_BY_EXTERNAL_OWNERSHIP | Platform authentication |
| L9-C-01: hard-coded NDA HMAC fallback reachable in a production start | **P1** | REPRODUCED by inspection plus configuration evidence | Platform (trust center) |
| L9-B-01: experimental `node:sqlite` fallback in production code | **P1** | REPRODUCED | Platform (`sqliteManager`) |
| L9-F-01: shared audit-service change without canonical owner authorization | **P1** | UNAUTHORIZED_ROUTED_TO_OWNER | Audit-service owner |
| ZTNA-020: webhook verification not integrated | **P1** | BLOCKED_BY_EXTERNAL_OWNERSHIP | WS-1 |
| L9-F-02: phantom `BUILT` / replay under a hook-ignoring audit double | P2 | FIXED_VERIFIED in patch (LOCAL); not in the real tree | ZTNA |
| ASA-01, ASA-03, L9-A-01, L9-A-02, L9-C-02, Z7P-F-17 | P3 | Open | Various |
