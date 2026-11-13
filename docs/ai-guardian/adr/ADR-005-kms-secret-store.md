# ADR-005 — KMS and secret store

| Field | Value |
|---|---|
| Status | **Proposed — blocked pending provider confirmation (D9)** |
| Date | 2026-11-13 |
| Decision owner | KarthicK |
| Implements | D7 (superseded by D9), G-09 (finding), ADR-004 (custody of signing keys) |
| Affects | `05-data-model.md` §3.11; Gate 3c |

## Context

Every secret AI Guardian depends on — integration signing keys, tenant data keys, and any future connector credential — needs real custody. Today it does not have it.

Evidence in `server/services/EnterpriseSecretsManager.ts`:

- `:58` — the "master key" is `sha256('skanda-hsm-master-kms-cmk-2026')`: a literal string in the repository.
- `:204` and `:235` — the same literal is used again inside `encryptEnvelope` / `decryptEnvelope`, so changing the provider does not change which key actually encrypts.
- `:94`, `:129` — KMS ARN falls back to a literal `arn:aws:kms:ap-southeast-1:566728183327:key/skanda-prod-envelope-cmk`.
- `:143` — the default provider is `LOCAL_DEVELOPMENT`, including in production if the env var is absent.
- `:99-107` — `AwsKmsCloudProvider.wrapKey` returns `kms-cloud:${dek.toString('hex')}`, i.e. the data key in plaintext, and `unwrapKey` simply splits it back out. No KMS call is made.
- Positives worth keeping: AES-256-GCM with auth-tag verification (`:196-229`), a provider interface `IKmsProvider` (`:40-47`), secret rotation metadata and audit (`:239-277`), log sanitisation (`:280-287`), dual-custody break-glass (`:292-330`).

The interface already exists. The problem is that the implementations are simulated and the key material is in the source tree.

## Options

### (a) Cloud KMS of the hosting provider — **AWS KMS (`ap-southeast-1`)** — **candidate only, not confirmed (D9)**

Pros: the code already assumes AWS KMS (`:94`, `:129`, `:56`) so no new vendor is introduced, only a real client; managed rotation and IAM-scoped access; envelope encryption is the native pattern.

Cons: requires the hosting environment to actually be AWS. **The hosting provider is not recorded in the repository** — no IaC, no deployment manifest was found — so this is the open item **O-3** to confirm before Gate 3c.

### (b) HashiCorp Vault

Pros: cloud-agnostic; strong transit engine; good for multi-cloud.

Cons: a new service to deploy, operate, back up and monitor, with no existing footprint anywhere in the repository. Rejected for now; the interface keeps the door open.

### (c) Defer and block connectors

Pros: zero risk.

Cons: leaves G-09 open and blocks Gate 3c entirely. Rejected as a decision, retained as the honest fallback if O-3 cannot be confirmed.

## Decision

> **Blocked by D9 (2026-11-13).** The Gate 1 approval did not name a provider; the D7 row carried the option template unfilled. No provider is selected. Option (a) is the candidate of record because the repository already assumes it, but nothing below may be implemented until the decision owner names the provider in writing (open item **O-3**). The design is provider-neutral on purpose, so this block costs no rework. Until then: `aig_integrations.status` stays `DISABLED`, no credential row exists, and no wrapped key is written anywhere.

1. Keep and complete `IKmsProvider` as the seam, extended to `encrypt`, `decrypt`, `wrapKey`, `unwrapKey`, `rotate`, `isHealthy`, as the Gate 3c brief requires.
2. **Envelope encryption, per tenant:** a tenant data key (DEK) per tenant, wrapped by the CMK; integration signing secrets wrapped by the tenant DEK. `aig_integration_keys.wrapped_key_ref` stores only the wrapped material plus `kms_key_id` / `kms_key_version`.
3. **Production fails closed:** if `NODE_ENV=production` and no KMS is configured (or health check fails), startup throws. There is no fallback to `LOCAL_DEVELOPMENT`.
4. **Local development** uses an explicit key from an environment variable with a loud warning at startup. No default literal. `'skanda-hsm-master-kms-cmk-2026'` is removed from every production path.
5. The literal ARN fallbacks at `:94` and `:129` are removed; a missing key id is a configuration error, not a default.
6. The existing AES-256-GCM + auth-tag behaviour (`:196-229`) is retained; only the DEK-wrapping step changes from "derive from a literal" to "call the KMS".
7. Rotation is audited and records `key_version` per wrapped row (T-47). Two active signing keys may overlap (ADR-004).

## Consequences

- Positive: no key material in the repository; a leaked database dump does not yield plaintext secrets; rotation becomes operational rather than theoretical.
- Negative: Gate 3c cannot start until O-3 is confirmed; local development needs one extra environment variable; CI needs a KMS stub (an in-memory `IKmsProvider` used **only** under `NODE_ENV=test`).
- Neutral: the `LOCAL_DEVELOPMENT` provider class remains for tests, renamed and gated so it cannot be selected in production.

## New dependencies

| Dependency | Licence | Justification | Status |
|---|---|---|---|
| `@aws-sdk/client-kms` | Apache-2.0 | Real `Encrypt`/`Decrypt`/`GenerateDataKey`/`DescribeKey` calls; official SDK; no transitive service component | **Proposed — only if O-3 confirms AWS KMS** |
| *(alternative)* `node-vault` or Vault HTTP API | MPL-2.0 / none | Only if option (b) is chosen later | Not proposed |

No dependency is added by this ADR until O-3 is confirmed.

## Verification

`07-test-plan.md` SEC-12 (secrets scan), SEC-13 (envelope tampering), SEC-14 (KMS unavailable → fail closed), SEC-15 (rotation); plus a startup test asserting a hard failure in `NODE_ENV=production` without KMS.
