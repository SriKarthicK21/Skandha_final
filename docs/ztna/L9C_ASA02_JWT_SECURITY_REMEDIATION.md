# L9C Workstream A: ASA-02 JWT Security Remediation

**Status:** `ASA02_JWT: P1 / REMEDIATION_PROPOSED` (validated in the integration worktree). **BLOCKED_ON_OWNER:** platform authentication, contested file.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Inventory (VERIFIED_BY_INSPECTION)

| Item | Finding |
|:--|:--|
| Signing | `signJwtToken` (`authMiddleware.ts:123`), HS256 |
| Verification | `verifyJwtToken` (`:174`): constant-time signature check, `alg === 'HS256' && typ === 'JWT'`, `iss` and `aud` checked, `nbf` checked, **`exp` optional**, header fields other than `alg`/`typ` ignored (not rejected) |
| Secret resolution | `JWT_SECRET` (≥ 32) → else refuse if `NODE_ENV=production` → else short secret with a warning → else `data/.dev-jwt-secret` (generated, 0600) → else a process-local random value |
| `npm start` | `node dist/server.cjs`, sets no `NODE_ENV`, so it uses the development path (L9 run: boots with the generated development key) |
| Container / CI injection | No Dockerfile or CI configuration in the repository (NOT_VERIFIABLE) |
| Refresh, rotation, revocation | No refresh tokens or key ring in this module. Revocation exists only as session revocation through `AuthSessionService` (not re-tested here). **No `kid`.** |
| Secret in client bundle | No (L9 scan of the production bundle; carried forward, built on Node 26; no Node 22 front-end build in L9C) |
| Secret in git history | `data/.dev-jwt-secret`: **never committed**; ignored by `.gitignore:18` (`data/.*secret*`) |

**Severity:** **P1.** The development key is generated per installation, is neither known nor committed, and is not in the bundle. Insecure production behaviour (`npm start` with development trust) is shown, but not use in an actual production deployment. Rotation and invalidation (§7 of the directive) are triggered only if the key was used beyond local development: **owner confirmation pending.**

## 2. Tests (`tests/l9c-jwt-production.test.ts`; Node 22.23.5)

| Test | Base (current code) | With patch L9C-A |
|:--|:-:|:-:|
| J1 `npm start`-equivalent refuses to start; no development fallback | **FAIL** | PASS |
| J2 `SKANDA_ENV=production`, no key → refuse | **FAIL** | PASS |
| J3 `SKANDA_ENV=staging`, short key → refuse | **FAIL** | PASS |
| J4 Production key equal to `data/.dev-jwt-secret` → refuse | **FAIL** | PASS |
| J5 `NODE_ENV=production` cannot be relaxed by `SKANDA_ENV=development` | PASS | PASS |
| J6 Unknown `SKANDA_ENV` treated as production | **FAIL** | PASS |
| J7 Positive: explicit development without a key starts with the development key | PASS | PASS |
| J8 Positive: production with a valid fresh key starts | PASS | PASS |
| J9 Reject `alg:none`, RS256-header HMAC confusion, `nbf` in the future, expired, wrong issuer, wrong audience, token signed with the development key | PASS (7) | PASS (7) |
| J10 Reject header key material `jku` / `x5u` / `jwk` | **FAIL** (3) | PASS (3) |
| J11 Reject a token without `exp` | **FAIL** | PASS |
| J12 Errors and logs contain neither the token nor the secret | PASS | PASS |

**Result:** 9 failing tests become passing; no passing test regresses. The full 213-test baseline is per-test identical with the patch applied.

**Not testable** (feature absent): unknown or missing `kid` against a keyset, rotation overlap.

## 3. Patch proposal L9C-A

`evidence/l9c/patches/L9C-A_jwt_authMiddleware.patch`, SHA-256 prefix `cda0d8df98e4bd8c`. It checks clean against the real tree; **not applied.**

- `resolveSkandaEnv()`: `SKANDA_ENV ∈ {development, test, staging, production}`; missing or unknown → production; `NODE_ENV=production` can never be relaxed.
- Production and staging: refuse when the key is missing, shorter than 32 characters, or equal to the local `data/.dev-jwt-secret`. No fallback.
- The development key only for explicit development or test.
- Verification: reject `jku`, `x5u`, `jwk` and `x5c` headers; `exp` mandatory.

**Impact (owner decision):** every environment must set `SKANDA_ENV` explicitly. Development workstations and CI without it will refuse to start, by design. The test runner in this assessment sets `SKANDA_ENV=test`.

## 4. Design decisions for the owner (not implemented)

| Decision | Options | Proposal |
|:--|:--|:--|
| Algorithm | HS256 (symmetric) vs RS256 / EdDSA (asymmetric) | Asymmetric when verifiers other than the API exist; otherwise HS256 with a keyset |
| Keyset | JSON keyset `{kid, key, notAfter}`: one active signing key plus verify-only previous keys with an expiry | `kid` required in the header, looked up in the keyset; an unknown `kid` is rejected |
| Production secrets | Azure Key Vault with managed identity, versioned secrets, cached with a TTL | Design only; local development unchanged (no new infrastructure) |
| Clock skew | Bounded allowance (for example ≤ 60 s) for `exp` and `nbf` | Current behaviour is strict (no allowance), which is safe |

## 5. Blockers

| Blocker | Who |
|:--|:--|
| Approve the `SKANDA_ENV` rule and patch L9C-A | Platform-authentication owner (contested file; another team's unstaged changes) |
| Confirm whether any deployment ran `npm start` without `JWT_SECRET` | Owner; if yes, operations rotates and invalidates tokens |
