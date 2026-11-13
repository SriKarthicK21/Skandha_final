# ADR-004 — Per-integration, per-tenant signing keys and rotation

| Field | Value |
|---|---|
| Status | **Proposed** |
| Date | 2026-11-13 |
| Decision owner | KarthicK |
| Implements | G-08 (finding), ADR-005 (key custody), D8 (first integration) |
| Affects | `05-data-model.md` §3.10–§3.11; `06-api-contracts.md` §5; Gate 3c |

## Context

Inbound telemetry is accepted on a signature. The mechanism is good; the key scope is not.

What exists:

- `server/services/ztna/ZtnaSecurityEventPipeline.ts:6` — "signing secret is mandatory (`ZTNA_WEBHOOK_SECRET`, >= 32 chars); no fallback".
- `:45-50` — `resolveWebhookSecret()` reads a single process-wide environment variable.
- `:63-65` — HMAC-SHA256 over `` `${timestamp}.${idempotencyKey}.${body}` ``.
- `:23-24` — ±300 s window; `:83-102` — mandatory timestamp + idempotency key, constant-time compare.
- `:11`, `:109-115` — durable de-duplication (`hasSecurityEvent`) plus a bounded in-memory front cache.
- Event identity is the tenant passed by the caller (`ingestSecurityEvent({tenantId, …})`), not derived from the credential.

The gap (G-08): one secret for all integrations and all tenants. A secret leaked from any one integration forges events for every tenant, and the tenant is a caller-supplied argument rather than a property of the credential.

## Options

### (a) Per-integration, per-tenant symmetric keys (HMAC), KMS-wrapped, two active keys — **chosen**

Pros: minimal change to a proven verifier; no PKI to operate; rotation without downtime; the tenant becomes a property of the credential; the secret is never stored in plaintext.

Cons: symmetric keys must reach the sender securely (one-time display at creation, then the tenant's own secret store); no non-repudiation beyond possession of the key.

### (b) mTLS client certificates per integration

Pros: stronger identity; no shared secret.

Cons: certificate lifecycle (issuance, renewal, revocation, CRL/OCSP) is a new operational burden with no existing footprint in the repository; the current verifier, tests and sender tooling would all change. Deferred, not rejected.

### (c) Signed JWT with a per-tenant key pair (asymmetric)

Pros: the sender holds a private key; the server only needs public keys.

Cons: adds JWT parsing/validation and key distribution; the existing HMAC verifier and its tests would be replaced rather than reused, contrary to Standing Rule 3.

## Decision

1. Introduce `aig_integration_keys` (`05-data-model.md` §3.11): `key_ref` (public id presented as `X-AIG-Key-Id`), `wrapped_key_ref` (KMS-wrapped secret, ADR-005), `kms_key_id`, `kms_key_version`, `state` (`ACTIVE` / `PENDING_ACTIVATION` / `RETIRED`), `retires_at`.
2. **The tenant is derived from the credential.** The verifier resolves `key_ref` → key row → `integration_id` → `tenant_id`. A `tenantId` anywhere in the payload or headers is rejected with `403 TENANT_MISMATCH` and audited.
3. The signature construction, ±300 s window and durable de-duplication of `ZtnaSecurityEventPipeline.ts:63-65`, `:23-24`, `:83-102` are **reused unchanged**. The only change is where the secret comes from.
4. At most two `ACTIVE` keys per integration, so a sender can move to a new key with an overlap window; `RETIRED` keys stop verifying immediately.
5. The plaintext secret is returned **exactly once** at creation (`06-api-contracts.md` #34) and never readable again. It is never logged, never in a response body afterwards, never in an audit payload.
6. The same verifier serves ZTNA and AI Guardian ingestion. A second verifier must not be written (Gate 3c §3).
7. ZTNA's existing `ZTNA_WEBHOOK_SECRET` path is retained behind a deprecation flag for existing deployments and removed only after every integration has a per-integration key (Standing Rule 13: deprecate, do not delete).

## Consequences

- Positive: one leaked key affects one integration of one tenant; rotation is a normal operation; the tenant can no longer be spoofed by a payload field.
- Negative: existing ZTNA integrations need a key migration; the deprecation window must be tracked.
- Neutral: `X-ZTNA-*` headers are kept as aliases for one release to avoid breaking senders.

## New dependencies

**None.** `crypto` (Node built-in) and the existing KMS interface (ADR-005, `@aws-sdk/client-kms` — Apache-2.0 — only if D7 is confirmed as AWS KMS).

## Verification

`07-test-plan.md` SEC-01…SEC-07, ISO-05; ZTNA suites must remain green (baseline 69/69, reported in the Gate 3c report).
