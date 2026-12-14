# L9 JWT Production Security: ASA-02 (Workstream C)

**Status:** ASA-02 is **P1, REPRODUCED_UNRESOLVED / BLOCKED_BY_EXTERNAL_OWNERSHIP** (platform authentication).

| Item | Result |
|:--|:--|
| Bundle scan | **No signing secret in the frontend bundle** |
| Rotation owner action | Pending owner confirmation of where the development secret was used |
| Independence | AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION |

No secret value is printed, stored or hashed in this record.

## 1. Code and ownership

- **File:** `server/middleware/authMiddleware.ts`, **platform authentication** (modified in the working tree by another team; not ZTNA).
- **Secret resolution (lines 58–101):**
  1. `JWT_SECRET` with at least 32 characters → used.
  2. Otherwise, if `NODE_ENV === 'production'` → throw FATAL (refuse boot).
  3. Otherwise, a short `JWT_SECRET` → used, with a warning.
  4. Otherwise `persistDevSecret()`: read or generate 48 random bytes in `data/.dev-jwt-secret` (mode 0600). If the filesystem is unusable, a process-local random value.
- **Verification:** HS256 only (line 201); issuer and audience checked (209–215); `nbf` checked; **`exp` optional** (line 219; ASA-01).
- **Key identifiers:** none. **Rotation:** no multi-key support.
- **Other secret literals** (location and type only):
  - `server/trustCenterRoutes.ts:26`: NDA HMAC secret `TRUST_CENTER_NDA_SECRET ‖ JWT_SECRET ‖ <hard-coded literal>`.
  - `src/services/saas/enterpriseSaaSService.ts:283`: demo-fixture webhook secret in front-end mock data.

## 2. Production-build evidence (executed; working-tree copy `7a9a901f…`)

- **Bundle:** `dist/server.cjs` built with the repository's own esbuild command (`npm run build`'s server step; 5,693,837 bytes).
- **How it was started:** exactly as `npm start` does, with a disposable database, port 3919 and no `.env`.

| Case | Configuration | Server listening | FATAL refusal | Dev secret generated |
|:--|:--|:-:|:-:|:-:|
| `npm_start_default` | `node dist/server.cjs` with **no `NODE_ENV`**, no `JWT_SECRET` (what `npm start` does) | **yes** | no | **yes** |
| `prod_missing` | `NODE_ENV=production`, no secret | no | yes | no |
| `prod_empty` | `NODE_ENV=production`, empty secret | no | yes | no |
| `prod_short_dev_style` | `NODE_ENV=production`, 16-character secret | no | yes | no |
| `prod_devfile_only` | `NODE_ENV=production`, only `data/.dev-jwt-secret` present | no | yes | no |

**Evidence:** `docs/ztna/evidence/l9/jwt/results.jsonl` and `run_jwt.sh`. The "file present afterwards" column is not reliable across cases and is not used.

**Root cause (ASA-02, REPRODUCED by execution):**

- The production serving decision (`server.ts:7298–7299`: bundle name, `dist/`, `ELECTRON_APP`) and the secret-strictness decision (`NODE_ENV` only) differ.
- `npm start` sets no `NODE_ENV`, so the production bundle runs with **development trust**: a generated, file-stored, non-rotated signing secret.
- The desktop build sets `NODE_ENV=production` (`electron/main.ts:102`) and is not affected.

**Severity reasoning:**

- **P1, confirmed.** A development signing secret is usable by the production start configuration.
- Not classed as P0, because the value is random per installation, not fixed in source and not in any bundle (scan below). **The owner may classify it as P0.**
- **L9-C-01 (P1, separate):** in the `npm start` configuration, `JWT_SECRET` is not in the environment, so `trustCenterRoutes.ts:26` uses its **hard-coded literal** to sign NDA tokens. That is a known secret, reachable in a production start. It also reuses the JWT key for a second purpose when `JWT_SECRET` is set.

## 3. Frontend bundle scan (production build; executed)

- **Build:** `vite build` (the repository's own build step), in the scratch copy: 101 files, 20 MB.
- **Scanner:** `docs/ztna/evidence/l9/jwt/bundle_scan.cjs` (presence counts only).

| Check | Files containing it |
|:--|:-:|
| `JWT_SECRET` | 0 |
| `.dev-jwt-secret` | 0 |
| `TRUST_CENTER_NDA_SECRET` | 0 |
| Trust-center NDA fallback literal | 0 |
| PEM private key / AWS access key / Slack token / Stripe live key / JWT-shaped token | 0 / 0 / 0 / 0 / 0 |
| Demo SaaS fixture webhook secret | **1:** shipped to every browser (L9-C-02, P3; if it was ever a real value, rotate it) |

**Result:** no JWT signing secret or fallback in the client bundle, so the P0 criterion for bundle exposure is **not met**.

## 4. Rotation and invalidation (owner action)

- **Hard-coded literals in source** (`trustCenterRoutes.ts:26`, `enterpriseSaaSService.ts:283`) are compromised by being in the repository and its history.
- **If either was used beyond local development, or if any deployment ran `npm start` without `JWT_SECRET`:** rotate the secrets and invalidate the issued tokens and NDA links.
- **Whether that happened is unknown.** The Invocation field "confirmation of whether the development secret was ever used beyond local development" is blank. **Owner action, pending.**

## 5. Remediation (change request to the platform-authentication owner; not implemented here)

The code is platform-owned, so no patch is applied. The proposed controls:

1. Secret strictness keyed to **any** production indicator: `NODE_ENV=production` **or** bundle / `dist` serving **or** `ELECTRON_APP`. Refuse start-up without an operator secret.
2. The development fallback only behind an explicit `SKANDA_ALLOW_DEV_JWT_SECRET=1` that a production indicator cannot enable.
3. `exp` mandatory, with a maximum lifetime.
4. A `kid` header and a key ring (current plus previous) for rotation with overlap.
5. Remove the trust-center literal and use a distinct `TRUST_CENTER_NDA_SECRET`, required in production.
6. Algorithm allowlist stays HS256 (no `none`, no asymmetric/symmetric confusion; already enforced).
7. Refresh-token review (no refresh tokens found in this middleware: NOT_VERIFIED elsewhere).
8. **Azure Key Vault (design):** load the key ring from Key Vault at start-up through managed identity, with rotation by versioned secrets and a cache with a TTL. Infrastructure NOT_VERIFIABLE.

## 6. Negative tests (executed earlier, re-run in final validation: `ztna-decision-adversarial`)

These pass (401):

- `alg:none`;
- HS512 header;
- tampered payload;
- wrong secret;
- expired;
- not yet valid;
- wrong issuer;
- wrong audience.

The token **without `exp`** is accepted (ASA-01, P3).

**Not testable** (feature absent): unknown key identifier, rotation, asymmetric/symmetric confusion beyond the header check.

**ASA-02 closes only with:** the platform owner's merge of the controls above, plus the production-configuration evidence re-run (`run_jwt.sh`), where `npm_start_default` must refuse to boot.
