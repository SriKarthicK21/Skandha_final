# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# POLICY CRYPTOGRAPHIC SIGNING, TRUST MANIFESTS & KEY ROTATION

**Document ID:** `SKANDA-AIG-EXT-INC3-POL-SIGN-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `CRYPTOGRAPHIC ARCHITECTURE & KEY MANAGEMENT SPECIFICATION`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** Principal Security Architect & Cryptographic Systems Group  
**Date:** 2026-11-20  

---

## 1. KEY SEPARATION PRINCIPLES

In accordance with Directive `SKANDA-AIG-EXT-INC3-001` Section 1 and Section 2 (WS-5), cryptographic keys are strictly partitioned across operational roles. Under no circumstances may a key from one role be repurposed for another:

| Key Role | Algorithm & Curve | Generation & Storage Context | Purpose | Lifetime |
| :--- | :--- | :--- | :--- | :--- |
| **Device Identity Key** | ECDSA P-256 | Extension Background Worker (WebCrypto, non-extractable) | Proof of possession, DPoP request signing. | Per installation |
| **Platform Token Key** | ECDSA P-256 | Backend KeyProvider (`LocalKeyProvider` / AWS KMS) | Signing RFC 9068 Device Access Tokens (`at+jwt`). | 90 days |
| **Policy Signing Key** | ECDSA P-256 | Backend KeyProvider (`PolicySigningProvider` / KMS) | Signing RFC 7515 Policy Packages. Listed in Trust Manifest. | 90 days |
| **Trust Root Key** | ECDSA P-256 | Offline Hardware HSM / Key Vault (Pinned Root) | Signing Trust Manifests with monotonic epochs. | 5 years |

---

## 2. TRUST ROOT & TRUST MANIFEST ARCHITECTURE

To avoid hardcoding policy signing keys in the extension (which would necessitate a Chrome Web Store release for every key rotation) while preventing the server from distributing unanchored keys, Skanda implements a **Hierarchical Trust Manifest Architecture**:

```
+-------------------------------------------------------+
|             Offline / HSM Trust Root Key              |
|        (Public Key pinned in extension build)         |
+-------------------------------------------------------+
                           |
                           | Signs (JWS ES256)
                           v
+-------------------------------------------------------+
|                    Trust Manifest                     |
|  - manifestEpoch: 104 (monotonic)                     |
|  - activeKeys: [{ kid, publicKeySpki, notAfter }]     |
|  - revokedKeys: ["skanda-policy-signer-old"]          |
+-------------------------------------------------------+
                           |
                           | Authorizes active kid
                           v
+-------------------------------------------------------+
|             Dedicated Policy Signing Key              |
+-------------------------------------------------------+
                           |
                           | Signs (JWS ES256)
                           v
+-------------------------------------------------------+
|                 Signed Policy Package                 |
+-------------------------------------------------------+
```

### 2.1 Trust Manifest Schema
The trust manifest is a signed JWS token. Its decoded payload structure is:
```json
{
  "manifestEpoch": 104,
  "publishedAt": "2026-11-20T00:00:00.000Z",
  "expiresAt": "2026-12-20T00:00:00.000Z",
  "activeKeys": [
    {
      "kid": "skanda-policy-signer-2026a",
      "publicKeySpkiBase64": "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE...",
      "notBefore": "2026-11-01T00:00:00.000Z",
      "notAfter": "2027-02-01T00:00:00.000Z",
      "scope": "POLICY_SIGNING"
    }
  ],
  "revokedKeys": [
    "skanda-policy-signer-2025d"
  ]
}
```

### 2.2 Extension Verification Sequence
Before accepting a policy package, the extension background worker executes a strict four-step verification sequence:
1. **Verify Manifest Signature:** Validate the JWS signature of the Trust Manifest against the pinned Trust Root public key.
2. **Verify Monotonic Epoch:** Check `manifestEpoch >= storedEpoch`. Reject with `MANIFEST_EPOCH_ROLLBACK_DETECTED` if epoch is lower.
3. **Verify Active Key Authorization:** Inspect the active keys in the verified manifest. Assert that the policy's JWS `kid` is listed with status `ACTIVE`, not expired (`now < notAfter`), and not present in `revokedKeys`.
4. **Verify Policy Signature:** Validate the policy JWS signature using the SPKI public key declared for that `kid` in the manifest.

---

## 3. ROLLBACK & FREEZE PROTECTION

### 3.1 Monotonic Sequence Enforcement
* Every policy package includes a monotonically increasing integer `sequence` per tenant.
* The extension persists the highest accepted sequence number in IndexedDB.
* If a server or network adversary serves an older package with sequence $M \le \text{storedSequence}$, the package is rejected with `SEQUENCE_DOWNGRADE_REJECTED`.

### 3.2 Authoritative Rollback Procedure
If a published policy sequence $N$ causes operational disruption and must be rolled back to the rules of sequence $N-1$:
1. The administrator does NOT serve old package $N-1$.
2. The platform compiles a **new package with sequence $N+1$** whose rules match the restored baseline.
3. The package carries `previousPackageId: package_N.id` and references the rollback action.
4. The new sequence $N+1$ is signed and distributed. The extension accepts it as a valid forward update.

### 3.3 Signed Policy Status Document (Anti-Freeze Protection)
To prevent a malicious or compromised gateway from "freezing" an extension on a stale policy by withholding updates:
* The server issues a short-lived **Signed Policy Status Document** (valid for 24 hours):
  ```json
  {
    "currentSequence": 42,
    "minimumAcceptableSequence": 42,
    "issuedAt": "2026-11-20T00:00:00.000Z",
    "validUntil": "2026-11-21T00:00:00.000Z"
  }
  ```
* If the extension cannot obtain a verified status document within 24 hours, or if the status document indicates that the extension's active sequence is below `minimumAcceptableSequence`, the extension transitions from `VALID_CACHED` to `EXPIRED_CACHED` and enforces the restricted baseline.

---

## 4. KEY ROTATION & EMERGENCY REVOCATION PROCEDURES

### 4.1 Scheduled Key Rotation (90-Day Cadence)
1. Generate new ECDSA P-256 keypair in KeyProvider (`kid: skanda-policy-signer-2026b`).
2. Issue new Trust Manifest with `manifestEpoch = storedEpoch + 1`, listing both old and new keys as active (30-day overlap).
3. Sign new policy packages with the new key.
4. After 30 days, publish new manifest epoch marking the old key as retired.

### 4.2 Emergency Signing Key Revocation
If a policy signing key private key is suspected of compromise:
1. Revoke the key immediately in KeyProvider.
2. Generate a new Trust Manifest with incremented epoch containing the compromised `kid` in `revokedKeys`.
3. Sign the manifest with the Trust Root key.
4. Devices synchronize the manifest on their next scheduled check or heartbeat hint. The compromised key is instantly rejected.
5. Maximum exposure window: Polling interval ($\le 60\text{ minutes}$) or next heartbeat.

### 4.3 Trust Root Key Rotation (Ceremony Owner Action)
Rotating the Trust Root key itself requires updating the public keys pinned in the extension codebase. To facilitate seamless transitions without breaking older clients:
* Extension builds pin **Primary Root Key** and **Secondary Root Key**.
* When Primary Root expires, secondary becomes primary, and an extension update introduces the next secondary key.
