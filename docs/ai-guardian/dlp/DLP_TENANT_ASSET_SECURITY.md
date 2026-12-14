# SKANDA ENTERPRISE AI GUARDIAN – TENANT ASSET SECURITY SPECIFICATION
## Endpoint Threat Model, Asset Non-Confidentiality, Storage Hygiene, and Quota Governance

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-3 clause 6, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Endpoint Threat Landscape for Tenant Assets

Enterprise administrators often customize Data Loss Prevention policies by uploading proprietary term lists (e.g., internal project codenames, client names, proprietary hardware part numbers) and custom regex patterns.

### 1.1 The Endpoint Reality: Policies are Client-Readable
- Once a signed policy package is distributed to an enrolled employee workstation, its contents are cached in local browser storage (`IndexedDB` / `chrome.storage.local`) and instantiated in extension process memory.
- Any employee with local administrative privileges, Chromium DevTools inspection capability, or endpoint malware can extract, decompile, and inspect the active policy JSON.
- **Architectural Principle:** **Tenant assets stored on the endpoint are NOT confidential from device holders.**

### 1.2 Hygiene vs Cryptographic Secrecy
- **Local Hashing:** Storing keyword terms as cryptographic SHA-256 hashes within the extension provides storage hygiene against incidental plaintext file searches.
- **The Limit of Hashing:** For low-entropy terms (such as dictionary words or project codenames like "Falcon" or "Titan"), an adversary on the endpoint can execute billions of SHA-256 evaluations per second offline, completely recovering the terms.
- **Explicit Tenant Notice:** Enterprise tenants **must never place passwords, cryptographic private keys, or highly sensitive confidential data into custom pattern dictionaries**. Tenant assets are detection indicators, not key vaults.

---

## 2. Tenant Asset Lifecycle & Immutability

```
+----------------------------------------------------------------------------------------------------+
|                                      ASSET LIFECYCLE PIPELINE                                      |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  [Admin UI / API]                                                                                  |
|         | Uploads Dictionary JSON or Regex Pattern                                                 |
|         v                                                                                          |
|  [Backend Authoring Validator]                                                                     |
|         | - Enforces Term Cap (<= 5,000 terms) & Size Cap (<= 256 KB)                              |
|         | - Static AST Regex Validation (Denies nested quantifiers, backreferences)                |
|         | - Computes Canonical SHA-256 Content Digest                                              |
|         v                                                                                          |
|  [Policy Compiler]                                                                                 |
|         | Embeds Asset Hash and References into Signed Policy Package v2                           |
|         | Signs Package via JWS ES256 (Detached Signature)                                         |
|         v                                                                                          |
|  [Extension Ingestion & Activation]                                                                |
|         | Verifies JWS Signature & Verifies Asset SHA-256 Content Hash                             |
|         | Caches Immutable Asset in Local IndexedDB Store                                          |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

### 2.1 Immutability by Design
Once a policy package is published and signed, its referenced tenant assets are mathematically immutable:
- Any modification to a dictionary or custom pattern generates a new SHA-256 digest, requiring an incremented policy `sequence_number` and formal re-signing.
- If an endpoint detects that an asset payload does not match its declared SHA-256 hash in the policy manifest, the asset is rejected, and the extension falls back to the previous known-good policy.

---

## 3. Quota Governance & Isolation Bounds

To prevent accidental browser slowdowns, memory bloat, or intentional Denial of Service (DoS) by rogue policy authors:

| Resource Parameter | Maximum Allowed Limit | Enforcement Layer | Failure Action |
|:---|:---|:---|:---|
| **Dictionaries per Tenant** | 10 | Backend Authoring API | HTTP 400 Bad Request |
| **Terms per Dictionary** | 5,000 terms | Backend Authoring API | HTTP 400 Bad Request |
| **Aggregate Asset Size** | 256 KB (raw JSON) | Policy Compiler | Compilation Aborted |
| **Custom Patterns per Policy**| 50 | Policy Compiler | Compilation Aborted |
| **Regex Pattern Length** | 256 characters | Regex AST Validator | Validation Error |
| **Worker Execution Timeout** | 20 ms per evaluation | Extension Worker | Worker Terminated, `TIMEOUT` |

---

## 4. Supply Chain & Namespace Collision Prevention

Tenant-defined assets operate within a strictly isolated namespace:
- **ID Prefixing:** All tenant asset IDs are prefixed with `tenant_` followed by the tenant UUID and asset name (e.g., `tenant_a1b2_proj_apollo`).
- **Core Namespace Immunity:** Tenant assets can never overwrite or shadow built-in core detector IDs (such as `fin_payment_card` or `cred_private_key`).
- **Safe Parsing Primitives:** Dictionaries are loaded exclusively as pure string arrays into memory-safe Aho-Corasick tries without `eval()` or dynamic script execution.
