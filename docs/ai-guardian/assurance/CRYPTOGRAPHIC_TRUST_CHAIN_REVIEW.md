# SKANDA ENTERPRISE AI GUARDIAN – CRYPTOGRAPHIC TRUST CHAIN REVIEW
## Root Anchor Architecture, Key Separation, Monotonic Manifests, and Compromise Recovery

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:33:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Cryptographic Trust Chain Architecture

The Skanda AI Guardian security model relies on an asymmetric cryptographic trust chain establishing end-to-end integrity from the corporate Policy Authority down to endpoint browser sensors:

```
+-----------------------------------------------------------------------------------------------------+
|                                    CRYPTOGRAPHIC TRUST HIERARCHY                                    |
+-----------------------------------------------------------------------------------------------------+
|                                                                                                     |
|  [ Offline Trust Root Authority ]                                                                   |
|  ├── Root Private Key (P-256, Offline HSM / Cold Storage)                                           |
|  └── Signs Trust Manifests (Monotonic Epochs, Authorized Keys, Revocation Lists)                     |
|            |                                                                                        |
|            v                                                                                        |
|  [ Online Policy Authority ] <=========================================+                            |
|  ├── Receives Signed Trust Manifest                                    |                            |
|  ├── Policy Signing Key (P-256, Online KMS / KeyProvider)               |                            |
|  └── Compiles and signs Policy Packages (RFC 7515 JWS ES256 Compact)    |                            |
|            |                                                           |                            |
|            v (HTTPS / TLS 1.3)                                         | (Out-of-Band Extension     |
|                                                                        |  Store Distribution)       |
|  [ Endpoint Browser Extension ]                                        |                            |
|  ├── Pinned Root Public Key (Hardcoded in Extension Binary) <==========+                            |
|  ├── Verifies Inbound Trust Manifest against Pinned Root Key                                        |
|  ├── Verifies Policy JWS against Authorized Key from Verified Manifest                              |
|  └── Atomically activates policy rules in local IndexedDB                                           |
|                                                                                                     |
+-----------------------------------------------------------------------------------------------------+
```

---

## 2. Key Separation Matrix

To ensure that a compromise of one cryptographic boundary does not compromise other domains, five distinct key tiers are enforced:

| Key Tier | Algorithm | Key Storage Location | Private Key Holder | Extractability | Rotation Cadence |
|:---|:---|:---|:---|:---|:---|
| **1. Root Trust Key** | ECDSA NIST P-256 | Offline / Cold KMS | Corporate Trust Officer | Non-extractable | 3–5 Years |
| **2. Policy Signing Key** | ECDSA NIST P-256 | Backend KeyProvider | Skanda Policy Authority | Non-exportable HSM | 30–90 Days |
| **3. Device Token Signing** | ECDSA NIST P-256 | Backend Token Service | Skanda Auth Gateway | Server memory / KMS | 30 Days |
| **4. Device Identity Key** | ECDSA NIST P-256 | Browser WebCrypto DB | Browser Service Worker | `extractable: false`| Device Lifetime |
| **5. DPoP Proof Keys** | ECDSA NIST P-256 | Browser WebCrypto DB | Browser Service Worker | `extractable: false`| Ephemeral / Session |

**Key Separation Assurance:**
- Private keys never cross runtime boundaries.
- Extension bundle contains **zero private keys** (confirmed by static entropy and string scans).
- The delivery channel for policy packages cannot inject or replace the pinned root trust key.

---

## 3. Cryptographic Signature & Header Verification

The extension verifier (`signatureVerifier.ts`) and backend verifier (`signingService.ts`) enforce strict RFC 7515 JWS ES256 Compact verification:

1. **Algorithm Lockdown:** Only `alg: "ES256"` is permitted. Any other algorithm (including `"none"`, `"RS256"`, `"HS256"`) is rejected with `ERR_UNSUPPORTED_ALGORITHM`.
2. **Signature Layout (IEEE P1363):** Signatures MUST be formatted as 64 raw bytes (32 bytes $r \parallel$ 32 bytes $s$). Variable-length DER ASN.1 encodings are rejected.
3. **Signed-Bytes Philosophy:** The verifier reconstructs signed octets directly from the transmitted base64url strings:
   $$\text{SignedOctets} = \text{ASCII}(\text{header\_b64} \parallel \text{"."} \parallel \text{payload\_b64})$$
   Payload parsing occurs **only after** `crypto.subtle.verify()` returns `true`.
4. **Header Cleanliness:** Inline untrusted key injection (`jwk`, `jku`, `x5u`) is ignored and rejected; keys must resolve through the verified Trust Manifest.

---

## 4. State Loss, Rollback Defenses, and Compromise Recovery

### 4.1 State-Loss Fallback
If the browser extension's local IndexedDB is corrupted, cleared by user action, or wiped during browser reset:
- The active sequence number resets to `0`.
- The extension automatically reverts to the **Embedded Baseline Policy** (`EMBEDDED_BASELINE_POLICY`).
- Protection does NOT fail open; known generative AI domains remain strictly governed.

### 4.2 Compromise Recovery Playbook
1. **Policy Signing Key Compromise:**
   - The Trust Authority publishes a new **Trust Manifest** with an incremented epoch (`epoch + 1`).
   - The compromised key ID is added to `revoked_keys`.
   - A newly generated signing key is added to `authorized_keys`.
   - When extensions poll `/policy/manifest`, they verify the manifest against the pinned root, store the new epoch, and immediately refuse any policy signed by the revoked key.
2. **Root Key Compromise:**
   - An emergency extension update is deployed via the Chrome Web Store / Enterprise Management containing the rotated **Pinned Root Trust Key**.
   - Because the root key is embedded in the binary, it cannot be rotated over the wire.
