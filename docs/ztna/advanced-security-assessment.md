# Advanced Security Assessment: ZTNA Item 7 (Phase 4)

- **Label:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION. This is not a penetration test or independent assurance (G13 requires a named assessor; none was supplied).
- **Method:** negative tests through the API, on disposable databases with synthetic data. The ZTNA router was mounted on an Express app with `express.json()`; the complete `server.ts` was used for the webhook tests.
- **Environment:** LOCAL, `node:sqlite` on Node v26.13.0.

## 1. Coverage

| Suite | Tests | Result (×3 runs, L7 + platform patch) |
|:--|:-:|:--|
| `ztna-security-verification` (pre-existing): route inventory vs permission matrix; 401 without a token and with a forged token on every route; 403 for every other ZTNA permission; feature-flag gate; step-up MFA; cross-tenant 404 on every `:id` route; list isolation; body `tenantId` ignored; actor from token; separation of duties; webhook; no internals in errors | 16 | 16/16 each run |
| `ztna-decision-viewer-privacy` (WS-E): viewer field allowlist; 13 query variants; 9 refused routes; 6 unknown, malformed or empty-permission principals × 12 routes | 8 | 8/8 |
| `ztna-decision-api-hardening` (WS-J): cross-tenant byte-identical 404 on 7 routes; timing; correlation id; evidence audit; rate limit | 7 | 7/7 |
| `ztna-decision-adversarial` (new): token tampering; token without `exp`; mass assignment; concurrent policy edits; resource limits; injection; identifier manipulation; metadata leakage | 10 | 10/10 |
| `ztna-decision-integrity-extended`: replay after supersession, corrupted or tampered inputs, cross-tenant replay | 10 | 10/10 |
| Webhook end to end | 21 | See `webhook-security-assurance.md` |

## 2. Area results

### A. Identity and authentication

**Verified (401):**

- `alg: none`;
- HS512 header;
- payload tampered to tenant B with the original signature;
- wrong secret;
- expired;
- not yet valid;
- wrong issuer;
- wrong audience;
- no token;
- forged token on every route.

**Findings:**

- **ASA-01 (P3):** a validly signed token **without `exp`** is accepted (200). `authMiddleware` checks `claims.exp && claims.exp < now`, so expiry is optional. It requires the signing secret, so this is defence in depth. Owner: platform auth (`server/middleware/authMiddleware.ts`, other team).
- **ASA-02 (P2):** production-mode detection diverges. Refusing to boot without a strong `JWT_SECRET` keys off `NODE_ENV === 'production'`, while static production serving keys off `dist/index.html` existing. A production build run without `NODE_ENV=production` falls back to `data/.dev-jwt-secret`. That is a **development trust configuration in a production build**, which is a release criterion. Owner: platform (`server.ts` / `authMiddleware.ts`).

**NOT_VERIFIABLE (no identity provider integrated):** issuer metadata, revocation at the identity provider, MFA claims (ZTNA-011: `amr` never reaches the PDP), and disabled-user propagation.

### B. Authorization

- Every ZTNA route enforces its own permission; the inventory is test-locked.
- Unknown roles, an empty role, padded or control-character roles, an empty permission claim and look-alike permissions all fail closed on the 12 decision routes.
- The shared RBAC fallback returns `[]` for unrecognised roles in this tree (`getDefaultPermissionsForRole`). The shared finding P03-F-001 / AIG-DEC-007 (`PENDING_HUMAN_DECISION`) covers other roles and other surfaces; it is not remediated here.
- **Interim permission mappings (4)** remain on the release blocker list (G01): read, evidence and compare → `ztna.analyst`; analytics → `ztna.viewer`; replay → `ztna.policy_admin` + step-up; list → `ztna.viewer`.

### C. Policy enforcement

These lifecycle features exist and were tested:

- SIMULATE → MONITOR → ENFORCE;
- separation of duties;
- supersession: replay uses the recorded version;
- rollback (lifecycle suite);
- concurrent modification.

**ASA-03 (P3):** 10 concurrent `PUT /policies/:id` all succeed, last writer wins. Each stored state is internally consistent (no torn write), but there is no optimistic concurrency (no `If-Match` / expected version), so an editor can silently overwrite another's draft. Owner: ZTNA policy service (port code, outside Item 7).

### D. Decision engine

- Equivalence: golden corpus 24/24.
- Replay isolation and NOT_REPLAYABLE handling.
- Explanation never contradicts the record (integrity suite).
- Analytics are aggregate only.

### E. Tenant isolation

- Cross-tenant read, update and delete on every `:id` route returns 404 and changes nothing.
- On the 7 decision routes, the body and stable headers are **byte-identical** to a missing object.
- Timing is measured, not claimed equal: 200 interleaved pairs, Δp50 between −0.017 and +0.009 ms across three runs.
- `/decisions/meta` is identical across tenants.
- Cross-tenant replay → NOT_FOUND.
- Concurrency runs found 0 cross-tenant references.

### F. OWASP API Security Top 10 (2023)

| Risk | Status | Evidence |
|:--|:--|:--|
| API1 BOLA | PASS (LOCAL) | Cross-tenant 404 on every `:id` route |
| API2 Broken authentication | PASS with ASA-01, ASA-02 open | Token tampering suite |
| API3 BOPLA (property-level) | PASS for Item 7 routes after WS-E (viewer allowlist); mass-assignment fields ignored | Privacy and adversarial suites |
| API4 Unrestricted resource consumption | PARTIAL | Page and window caps; route rate limits (module-local, single-process); webhook 50 MB parse before verification (fixed only in the unapplied patch) |
| API5 Broken function-level authorization | PASS | Permission matrix on every route |
| API6 Sensitive business flows | PASS (LOCAL) | Replay requires step-up, an idempotency key and a rate limit; policy promotion requires separation of duties |
| API7 SSRF | PASS by inspection | No outbound HTTP in ZTNA services or routes; `/providers/test` uses only the stored connection and has no caller-supplied endpoint |
| API8 Security misconfiguration | **FAIL (ASA-02)**; global API auth gate is opt-in outside production | `server.ts` |
| API9 Improper inventory | PASS | Route inventory test; duplicate mount `/api/ztna` and `/api/v1/ztna` (ZTNA-025, Low, open) |
| API10 Unsafe consumption of APIs | NOT_APPLICABLE / NOT_VERIFIABLE | No provider integrations |

## 3. Findings summary

| ID | Sev. | Status | Owner | Release impact |
|:--|:-:|:--|:--|:--|
| ASA-02 dev trust secret possible in a production build | P2 | REPRODUCED by inspection | Platform (`server.ts`, `authMiddleware`) | **Release criterion hit:** NOT_RECOMMENDED until resolved or an owner records that `NODE_ENV=production` is enforced by deployment |
| ASA-01 token without `exp` accepted | P3 | REPRODUCED | Platform auth | — |
| ASA-03 no optimistic concurrency on policy edits | P3 | REPRODUCED | ZTNA policy service | — |
| Shared RBAC (P03-F-001) | — | External dependency (AIG-DEC-007 pending) | Platform Engineering Owner | G03 cannot pass |
