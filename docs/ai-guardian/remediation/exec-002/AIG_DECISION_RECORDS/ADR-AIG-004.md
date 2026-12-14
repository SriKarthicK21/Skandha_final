# ADR-AIG-004: WebCrypto Non-Extractable Device Identity, RFC 9449 DPoP & Raw-Body Digest Integrity

| Control Field | Value |
|---|---|
| **Document ID** | `ADR-AIG-004` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:14:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Release / Finding** | `R0 Plan -> R1 P0-03 (AIG-FND-005, AIG-FND-006, AIG-FND-007)` |
| **Status** | `PROPOSED (Awaiting R0 Human Acceptance)` |

## 1. Context (`[FACT]`)
- `deviceAuthMiddleware.ts:263-272` skips revocation checks when `db` is falsy, `tokenService.ts:349-354` leaves DPoP `ath` optional, replay protection falls back to non-atomic RAM cache, `telemetryRoutes` omits payload integrity binding (`CLM-03` gap), and `server.ts:185` intercepts device traffic with human `authenticateTenant` while extension clients send `Bearer` to `localhost:3000`.

## 2. Decision (`[RECOMMENDATION]`)
1. **Asymmetric Sender-Constrained Device Identity (No Shared Symmetric Secret on Endpoints):** Retain and enforce non-extractable browser WebCrypto `ECDSA P-256` (`extractable: false`) keys stored in IndexedDB (`deviceKey.ts`), bound via `cnf.jkt` (RFC 7638 JWK thumbprint) inside short-lived Key-Vault-signed `at+jwt` tokens and RFC 9449 `DPoP` proofs. Reserve `HMAC-SHA-256` over raw bytes strictly for server-to-server webhooks (`ZtnaWebhookVerificationService`) using Key-Vault-wrapped per-integration secrets.
2. **Mandatory Raw-Body Request Integrity:** Capture raw body bytes before JSON body parsing on `/api/v1/ai-guardian/telemetry/*` and enforce SHA-256 body digest binding inside the device's asymmetric `dpop+jwt` `bdy` claim (or RFC 9421 Content-Digest signature), alongside `htm`, `htu`, `iat` skew window, mandatory `ath`, single-use `jti` (atomic PG `INSERT ... ON CONFLICT DO NOTHING`), `claims.scope`, and verified device-credential-derived `tenant_id`.
3. **Fail-Closed Gate & Route Segregation:** If DB or replay storage is unavailable, `authenticateDevice()` returns `HTTP 503` unconditionally. Mount device-auth routes in dedicated gateway middleware isolated from human `authenticateTenant` session auth.
