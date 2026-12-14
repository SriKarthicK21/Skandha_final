# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# SIGNED POLICY PACKAGE SPECIFICATION (RFC 7515 JWS ES256)

**Document ID:** `SKANDA-AIG-EXT-INC3-POL-SPEC-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `CRYPTOGRAPHIC SPECIFICATION & POLICY SCHEMA`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Security Architecture & Cryptography Group  
**Date:** 2026-11-20  

---

## 1. OVERVIEW & SIGNED-BYTES PHILOSOPHY

To eliminate JSON canonicalization divergence between Node.js backend compilers and browser runtime verifiers, Skanda signed policy packages adhere to the **Signed-Bytes Principle**:

> **The Signed-Bytes Principle:** The digital signature is computed over the exact transmitted UTF-8 payload octets encapsulated within an RFC 7515 JSON Web Signature (JWS) structure. The extension verifier validates the signature over `headerB64.payloadB64` using WebCrypto prior to parsing.

Furthermore, JWS ES256 uses the **IEEE P1363 raw signature layout** ($64\text{ bytes} = r_{32} \parallel s_{32}$), which WebCrypto produces and verifies natively, eliminating the ASN.1 DER encoding and padding pitfalls common in browser environments.

---

## 2. JWS ENVELOPE FORMAT

A distributed policy package is transmitted as a compact three-segment JWS token:

$$\text{JWS} = \text{Base64Url}(\text{Header}) \mathbin{\Vert} \text{"."} \mathbin{\Vert} \text{Base64Url}(\text{PayloadBytes}) \mathbin{\Vert} \text{"."} \mathbin{\Vert} \text{Base64Url}(\text{Signature})$$

### 2.1 JWS Header Specification
```json
{
  "typ": "aig-policy+jws",
  "alg": "ES256",
  "kid": "skanda-policy-signer-2026a"
}
```

* **`typ` (Type):** Fixed literal `"aig-policy+jws"`. Prevents type confusion attacks with device tokens (`at+jwt`) or DPoP proofs (`dpop+jwt`).
* **`alg` (Algorithm):** Strictly `"ES256"` (ECDSA over P-256 with SHA-256). Any other algorithm (including `"none"` or `"HS256"`) is rejected.
* **`kid` (Key Identifier):** Identifies the active signing key. Must match an active key declared in the verified Trust Manifest.
* **Prohibited Headers:** The header MUST NOT contain `jwk`, `jku`, `x5u`, `x5c`, or any embedded key parameter. Any embedded key header causes instant rejection.

---

## 3. POLICY PACKAGE JSON PAYLOAD SCHEMA

The decoded payload of the JWS is a deterministic JSON document conforming to the following specification:

```json
{
  "packageId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "tenantId": "tenant_enterprise_corp",
  "sequence": 42,
  "schemaVersion": "1.0.0",
  "minimumExtensionVersion": "0.1.0",
  "detectorVersion": "1.0.0",
  "issueTime": "2026-11-20T00:00:00.000Z",
  "activationTime": "2026-11-20T00:00:00.000Z",
  "expiryTime": "2026-12-20T00:00:00.000Z",
  "maxOfflineAgeSeconds": 604800,
  "previousPackageId": "a1b2c3d4-e5f6-7890-1234-56789abcdef0",
  "previousDigest": "995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea",
  "platformSettings": {
    "openai": { "enabled": true, "maxPromptLength": 32000, "allowAttachments": false },
    "anthropic": { "enabled": true, "maxPromptLength": 32000, "allowAttachments": false },
    "google_gemini": { "enabled": true, "maxPromptLength": 32000, "allowAttachments": false }
  },
  "detectionCategories": {
    "API_KEY": { "action": "BLOCK", "threshold": 80, "redact": false },
    "PRIVATE_KEY": { "action": "BLOCK", "threshold": 85, "redact": false },
    "PASSWORD": { "action": "BLOCK", "threshold": 75, "redact": false },
    "PII": { "action": "WARN", "threshold": 60, "redact": true },
    "PCI": { "action": "BLOCK", "threshold": 85, "redact": true },
    "CONFIDENTIAL_DOC": { "action": "WARN", "threshold": 65, "redact": false },
    "SOURCE_CODE": { "action": "ALLOW", "threshold": 50, "redact": false }
  },
  "telemetrySettings": {
    "enabledEventTypes": [
      "PROMPT_SUBMISSION_ATTEMPTED",
      "PROMPT_ALLOWED",
      "PROMPT_WARNED",
      "PROMPT_BLOCKED",
      "PROMPT_REDACTED",
      "POLICY_VIOLATION_DETECTED",
      "SENSITIVE_DATA_DETECTED",
      "EXTENSION_HEALTH_CHANGED",
      "POLICY_UPDATED",
      "POLICY_EXPIRED"
    ],
    "sessionEventsEnabled": false,
    "sampleRate": 1.0
  },
  "offlineMode": "RESTRICTED_BASELINE",
  "contentDigest": "38e101dcfc1e3768ae29f4e1a7db8b328adc9d56e856c30d1f1c610c767b9598"
}
```

---

## 4. DETERMINISTIC COMPILATION RULES

To ensure that the compilation process is byte-reproducible across test and build runners:
1. **Sorted Keys:** All JSON object keys are sorted lexicographically at every level of the object hierarchy.
2. **Stable Array Ordering:** Arrays of primitive strings (such as `enabledEventTypes`) are sorted in standard ascending order.
3. **No Implicit Timestamps:** Compilation does NOT inject `new Date()`. The compilation timestamp is explicitly supplied as `issueTime`.
4. **Normalized Whitespace:** Standard compact JSON (`JSON.stringify(obj)`) without pretty-printing indentation or trailing whitespace.
5. **Digest Binding:** `contentDigest` is the SHA-256 hex digest of the canonical JSON bytes computed with `contentDigest` set to empty string `""`.

---

## 5. CAPABILITY & SAFETY CONSTRAINTS

1. **Declarative Grammar Only:** Rule configurations specify actions, thresholds, and flags over built-in detectors. Executable JavaScript strings, eval hooks, and arbitrary regex are rejected during compilation.
2. **Cannot Expand Capabilities:** A policy can only toggle features built into the extension. Setting `allowAttachments: true` for an adapter that lacks attachment inspection returns `NOT_ENFORCEABLE_ON_PATH`.
3. **Platform Registry Pinned:** `platformSettings` may only configure platforms present in `PLATFORM_REGISTRY`. Attempting to add an unlisted origin or domain is rejected at compile time.
4. **Resource Bounds:**
   * Maximum policy package JSON size: 64 KB.
   * Maximum detection categories: 32.
   * Maximum rule IDs: 256.
