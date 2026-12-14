# Skanda Enterprise AI Guardian — Cryptographic Key Architecture & Exposure Report
**Document ID:** `AIG-DLP-1-KEY-MGMT-001`  
**Phase:** `AIG-DLP-1` (Security Foundation and Activation Lock)  
**Parent Directive:** `SKANDA-AIG-DLP-1-EXEC-001`  
**Target Workstream:** `WS-3` (Remediation of `FIND-004`)  
**Status:** COMPLETE & VERIFIED  
**Date:** 2026-11-19  

---

> [!CAUTION]
> ## MANDATORY WS-3 EXPOSURE NOTICE & IMMUTABLE HISTORY ASSESSMENT
> The static key literal `skanda-hsm-master-kms-cmk-2026` was previously present in source code and is permanently recorded in the git commit history across commits `4be8d308e`, `2de829533`, and `eaa2b34`.
> 
> As a consequence:
> 1. **Every ciphertext created under this static key literal is readable by anyone who has or obtains access to this repository.**
> 2. **Re-encrypting existing ciphertexts does NOT restore confidentiality of compromised credentials.** Any secret, token, key, or credential encrypted under the exposed key must be treated as compromised and must be **rotated directly at the authoritative external issuers**.
> 3. **Removing the literal from current source code does NOT remove it from git history.** In accordance with git hygiene and safety mandates, rewriting repository history (e.g. `git filter-repo` or force-pushing) was **not performed** and must not be performed without executive change authorization.
> 4. Secrets rotation at external issuers constitutes an owner action that cannot be performed programmatically by this agent.

---

## 1. Technical Root Cause & Exposure Footprint

### 1.1 Insecure Implementation in Baseline
In previous commits, `server/services/EnterpriseSecretsManager.ts` utilized a hardcoded string literal hashed with SHA-256 to serve as the master key:
```typescript
// Exposed literal in EnterpriseSecretsManager.ts (commits 4be8d308e, 2de829533, eaa2b34)
this.masterKey = crypto.createHash('sha256').update('skanda-hsm-master-kms-cmk-2026').digest();
```
Furthermore, Data Encryption Keys (DEKs) were wrapped using unauthenticated `AES-256-CBC` mode without authentication tags and without cryptographic context binding (no AAD). This left wrapped DEKs vulnerable to padding oracle attacks and cross-tenant ciphertext substitution.

### 1.2 Git Commit Trajectory
- `4be8d308e6434bd97b18dc978bd6678737cd3721` (2026-11-12): Static KMS literal introduced in `EnterpriseSecretsManager.ts`.
- `2de829533f20789bc13aef65a64acf3f94d9fcb1` (2026-11-13): Touched in secrets manager updates.
- `eaa2b34d3d93b146103a89ae620033d7f239e9f8`: Present at Phase AIG-DLP-1 baseline HEAD.

---

## 2. Remediated Cryptographic Architecture

```mermaid
graph TD
    A["Caller Plaintext Data"] --> B["Generate Ephemeral DEK (256-bit CSPRNG)"]
    B --> C["Encrypt with AES-256-GCM + 96-bit IV"]
    D["Canonical AAD Binding (Format, KeyVersion, TenantId, Purpose)"] --> C
    C --> E["Ciphertext + 128-bit Auth Tag"]
    B --> F["Wrap DEK via KeyProvider Port"]
    G["KeyProvider (AWS KMS / Azure KV / Dev KMS)"] --> F
    F --> H["Wrapped DEK"]
    E --> I["Construct EncryptedEnvelope Object"]
    H --> I
```

### 2.1 The `KeyProvider` Port
Implemented in [`server/services/aiGuardian/crypto/KeyProvider.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/crypto/KeyProvider.ts):
```typescript
export interface KeyProvider {
  getProviderType(): string;
  getKeyArn(): string;
  wrapDataKey(plaintextDek: Buffer, tenantId: string, context?: Record<string, string>): Promise<{ encryptedDek: string; keyVersion: string; keyArn: string }>;
  unwrapDataKey(encryptedDek: string, tenantId: string, context?: Record<string, string>): Promise<Buffer>;
  isHealthy(): Promise<{ healthy: boolean; latencyMs: number; error?: string }>;
}
```

### 2.2 Providers
1. **`LocalDevelopmentKmsProvider`:**
   - Reads master key strictly from `process.env.SKANDA_DEV_MASTER_KEY` (minimum 32 characters).
   - In automated local tests with no key set, generates an ephemeral 256-bit key in-memory (`crypto.randomBytes(32)`).
   - **Fail-Closed Guard:** Explicitly refuses execution in `production` environments or if `NODE_ENV === 'production'`. Throws `SecurityConfigurationError`.
2. **`AzureKeyVaultCandidateProvider`:**
   - Demonstrates multi-cloud capability without introducing third-party SDK dependencies into the package tree.
3. **`AwsKmsCloudProvider`:**
   - Production cloud provider interface in `EnterpriseSecretsManager.ts`.

### 2.3 Authenticated Envelope Encryption & Canonical AAD
- **Algorithm:** `AES-256-GCM`.
- **Initialization Vector:** 12 bytes (96 bits) sourced from cryptographically secure PRNG.
- **Authentication Tag:** 16 bytes (128 bits).
- **Canonical AAD (Additional Authenticated Data):**
  $$\text{AAD} = \text{SKANDA\_AAD} \mid \text{v:formatVersion} \mid \text{kv:keyVersion} \mid \text{tid:tenantId} \mid \text{pur:purpose}$$
- **Security Guarantees:**
  - Tamper evidence: Any alteration to the ciphertext or auth tag causes decryption failure.
  - Tenant binding: An envelope encrypted for Tenant A cannot be decrypted under Tenant B's context, even if the DEK could be unwrapped.
  - Purpose binding: An envelope encrypted for `ai_guardian_inspection` cannot be reused for `telemetry_export` or any other purpose.

---

## 3. Dual-Read Legacy Compatibility Architecture

To prevent outage during migration of existing development databases while maintaining absolute production truth:

1. **Identification:** Payloads carrying `keyVersion: 'v1-cmk-2026'` or missing `formatVersion` are routed to legacy decryption routines.
2. **Fail-Closed Requirement:** Decrypting legacy ciphertexts requires `process.env.SKANDA_LEGACY_KMS_KEY` to be set.
3. **Error Enforcement:** If `SKANDA_LEGACY_KMS_KEY` is not configured, the system strictly throws:
   ```
   LEGACY_KEY_NOT_CONFIGURED: Payload encrypted with legacy key version v1-cmk-2026 requires SKANDA_LEGACY_KMS_KEY environment variable.
   ```
4. **New Writes:** All new encryptions produce `keyVersion: 'v2-cmk-2026'` (or `v2-dev-cmk`) with full AAD binding.

---

## 4. Owner Credential Rotation Procedures (Required Actions)

System owners and infrastructure administrators must execute the following procedures outside of this codebase:

```mermaid
sequenceDiagram
    autonumber
    actor Owner as System Owner / DevOps
    participant Issuer as External Issuers (AWS, Stripe, DB)
    participant CloudKMS as Cloud KMS (AWS / Azure)
    participant App as Skanda Runtime Environment

    Owner->>Issuer: Rotate database passwords, API tokens, webhook secrets
    Owner->>CloudKMS: Provision Production Customer Managed Key (CMK)
    Owner->>App: Set KMS_PROVIDER=AWS_KMS and KMS_KEY_ARN
    Owner->>App: (Optional) Set SKANDA_LEGACY_KMS_KEY for migration dual-read
    Owner->>App: Ingest newly rotated secrets via rotateSecret() API
    App->>CloudKMS: Wrap new DEKs with Production CMK
    Owner->>Issuer: Revoke old credentials permanently
```

1. **Database Credentials:** Update master user password in PostgreSQL/RDS; configure connection string via environment.
2. **JWT Signing Keys:** Generate new RSA-4096 or Ed25519 keypair; retire old signing keys.
3. **Third-Party API Secrets:** Rotate Stripe webhook secrets, cloud provider IAM credentials, and LLM API keys in their respective provider consoles.
4. **Provision Cloud CMK:** Ensure `KMS_PROVIDER` is set to `AWS_KMS` or `AZURE_KEY_VAULT` with valid IAM roles.

---

## 5. Verification Results

Verified via [`tests/ai-guardian/ws3-cryptographic-architecture.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/ai-guardian/ws3-cryptographic-architecture.test.ts) (12/12 tests passed):
- Zero static literals found in `EnterpriseSecretsManager.ts` or `server/services/aiGuardian/`.
- Fail-closed refusal of `LocalDevelopmentKmsProvider` in production verified.
- Roundtrip AES-256-GCM envelope encryption and decryption verified.
- Ciphertext tampering detection verified.
- Cross-tenant AAD mismatch rejection verified.
- Cross-purpose AAD substitution rejection verified.
- Dual-read `LEGACY_KEY_NOT_CONFIGURED` fail-closed behavior verified.
- Successful legacy decryption when `SKANDA_LEGACY_KMS_KEY` is supplied verified.
