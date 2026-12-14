# ADR-AIG-003: Enterprise Key Hierarchy, Remote Asymmetric Signing & Azure Key Vault Integration

| Control Field | Value |
|---|---|
| **Document ID** | `ADR-AIG-003` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:14:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Release / Finding** | `R0 Plan -> R1 P0-02 (AIG-FND-003, AIG-FND-004)` |
| **Status** | `PROPOSED (Awaiting PRQ-02 SDK Approval & PRQ-03 Non-Prod Key Vault)` |

## 1. Context (`[FACT]`)
- `AzureKeyVaultCandidateProvider` (`KeyProvider.ts:216-233`) currently encodes plaintext DEKs (`akv-wrap:<hex>`).
- `LocalKeyProvider` (`tokenService.ts:32-64`) generates ephemeral single-process RAM ES256 keys and throws in `NODE_ENV=production`.

## 2. Decision (`[RECOMMENDATION]`)
1. **Remove plaintext `akv-wrap:hex` stub completely.** Replace with `@azure/keyvault-keys` (`KeyClient` / `CryptographyClient` using Managed/Workload Identity) pending `PRQ-02` & `PRQ-03`.
2. **Envelope Hierarchy:** Per-tenant non-exportable KEK in Azure Key Vault (`HSM` / software-backed per tier); per-scope 256-bit DEKs (`AES-256-GCM`) wrapped remotely via `RSA-OAEP-256` (`never persisted in plaintext`); bounded TTL in-memory unwrap cache with Key Vault backoff retry and fail-closed outage handling.
3. **Asymmetric Signing Keys:** Device access tokens (`at+jwt`) and policy manifests (`JWS`) use Key Vault remote `sign('ES256', digest)` — private key material never leaves Key Vault. Publish tenant/platform JWKS with explicit `kid` rotation overlap windows and emergency revocation.
4. **Algorithm Allowlist & Dev Guard:** Allowlist `ES256`/`RS256 (>=3072)` for signatures, `AES-256-GCM` for DEKs, `HMAC-SHA-256` strictly for server-to-server webhooks. `LocalDevKeyProvider` throws at startup if any production marker is set and is never usable as a silent fallback.
