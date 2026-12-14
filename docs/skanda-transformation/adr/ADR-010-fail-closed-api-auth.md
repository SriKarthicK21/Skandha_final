# ADR-010 — Fail-closed API authentication gate

| Field | Value |
|---|---|
| Status | **Accepted** (implemented and verified 2026-11-16) |
| Supersedes | The implicit rule "enforce only when `NODE_ENV === 'production'`" in `server.ts:163-181` (baseline) |
| Related | Prior gate findings G-01/G-02, decision D5 (monitor-only default), D17 (`ai_assistant.use`) |
| Scope | Authentication only. Authorisation (per-route permission checks) is unchanged. |

## Context

The platform protects its API with a global Express middleware that runs `authenticateTenant` for every path that is not on a small public allowlist. During Iteration 0 the gate was observed to be **off**:

```
[auth] Global API authentication gate: OFF (development). Set SKANDA_ENFORCE_AUTH=1 to verify it.
```

with anonymous reads returning tenant data (`GET /api/v1/grc/evidence` → 200 with `tenant_skanda` records; `GET /api/v1/dashboard/executive-metrics` → 200). The decision that produced this was:

```ts
const enforceAuth =
  process.env.SKANDA_ENFORCE_AUTH === '1' ||
  (process.env.NODE_ENV === 'production' && process.env.SKANDA_ENFORCE_AUTH !== '0');
```

This is a **fail-open default**. It grants protection only to a process that happens to carry the exact string `production`. The repository ships no CI, no container, no deployment manifest and no IaC, so nothing in the project establishes that any environment sets `NODE_ENV`. Staging, a container built without the variable, or a developer machine all served every tenant's data to an anonymous caller.

Secondary problems with the same shape existed in the routers themselves: ten of them resolved the tenant from `x-tenant-id`, `?tenantId=` or a body field and fell back to a hard-coded tenant when none was supplied.

## Decision

1. One pure function decides enforcement: `resolveApiAuthPolicy(env)` in `server/lib/apiAuthPolicy.ts`.
2. **Production always enforces.** `SKANDA_ENFORCE_AUTH=0` is refused there and produces a warning in the boot log.
3. **Every other environment enforces by default.** Turning the gate off requires the explicit deliberate act `SKANDA_ENFORCE_AUTH=0`, and it logs a prominent warning.
4. Routers do not rely on the gate: each tenant-data router mounts `authenticateTenant` itself and derives tenant and actor **only** from the verified token. Defence in depth, and correct behaviour when the gate is deliberately disabled for local work.
5. The public allowlist is unchanged: `/health`, `/api/v1/health`, `/api/health`, `/api/v1/auth/login`, `/api/v1/auth/bootstrap-status`, `/api/webhooks/incoming`, `/api/v1/trust`, `/api/trust`. The v1 router, mounted at two prefixes, exempts the probe by suffix so the second mount cannot demand a token.

## Consequences

- **Positive.** The shipped default posture is authenticated. A mislabelled environment no longer leaks data. Tenant authority has exactly one source.
- **Positive.** The decision is testable without booting a server: five pure assertions in `tests/tenant-isolation/api-auth-policy.test.ts`.
- **Negative (accepted).** Local UI work now needs a sign-in, or `SKANDA_ENFORCE_AUTH=0`, or the existing development bypass (`SKANDA_DEV_AUTH_BYPASS=1` **and** header `x-skanda-dev-test: true`, unreachable in production).
- **Neutral.** Requests without a token receive `401 AUTH_TOKEN_MISSING` with no tenant information in the body.
- **Not solved by this ADR.** Authorisation granularity (does *this role* get *this* endpoint) and the shared-blob tenancy problem (P0-05) remain open.

## Alternatives rejected

| Alternative | Why rejected |
|---|---|
| Keep the gate off in development and rely on per-router guards | 21 of 31 routers had no guard at all; the failure mode of a forgotten guard is a data breach |
| Require `NODE_ENV` to be set correctly by every environment | Unverifiable from the repository; the failure mode is silent |
| Remove the opt-out entirely | Would break the documented local workflow (prior decision log D10/O-13 environment constraints) without adding security, since the remaining bypass paths are explicit |
| Implement OIDC/SSO in the same change | Separate decision, external identity provider, and out of scope for a security-posture fix |

## Verification

| Evidence | Result |
|---|---|
| `tsx tests/tenant-isolation/api-auth-policy.test.ts` | 15/15 assertions pass (5 policy, 3 dashboard, 2 router 401s, 5 context/global-state) |
| Live anonymous probes (`/api/v1/grc/evidence`, `/api/v1/dashboard/executive-metrics`, `/api/v1/frameworks`, `/api/v1/canonical/programs`, `/api/v1/context`, `/api/v1/production/incidents`) | all 401 |
| Live public probes (`/health`, `/api/v1/health`, `/api/v1/health/live`, `/api/v1/health/ready`, `/api/v1/auth/login`, `POST /api/webhooks/incoming`) | reachable (200/200/200/200/401-for-bad-credentials/500-for-empty-body) |
| Authenticated probes with a `tenant_skanda` token | 200 with `tenant_skanda` data |
| Authenticated probe with a `tenant_b` token | 200 with `tenantId: "tenant_b"`; `x-tenant-id: tenant_skanda` → 403 `TENANT_SPOOFING_BLOCKED` |
| `npm test` | exit 0 |
| `tsc --noEmit` | 146 errors — unchanged from baseline, none in the touched files |
| `npm run build` | exit 0 |
