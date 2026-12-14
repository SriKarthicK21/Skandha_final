# SKANDA ENTERPRISE AI GUARDIAN – POLICY CANONICALIZATION ASSURANCE
## Deterministic Compilation, Canonical Byte Binding, and Platform Reproducibility

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-7)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:37:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Cryptographic Binding Chain

To guarantee that what was approved by human security officers is exactly what is signed, transmitted, and executed on endpoint devices, the Policy Authority enforces a strict three-link cryptographic binding chain:

$$\text{Approved Draft Source} \xrightarrow[\text{Lexicographical Compiler}]{\text{Deterministic}} \text{Canonical Payload Octets} \xrightarrow[\text{P-256 ECDSA}]{\text{RFC 7515 JWS}} \text{Transmitted Signed Package}$$

```
+----------------------------------------------------------------------------------------------------+
|                                    CRYPTOGRAPHIC BINDING CHAIN                                     |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  [ Step 1: Draft Approval ]                                                                        |
|    - Author creates draft rules. Approver reviews and signs off.                                   |
|    - Deterministic compiler produces canonical JSON.                                               |
|    - Approval Hash = SHA-256(CanonicalJson) recorded on database row.                             |
|                                                                                                    |
|  [ Step 2: Publication & Pre-Sign Assertion ]                                                      |
|    - Publication reads approved draft rules.                                                       |
|    - Recompiles canonical JSON.                                                                    |
|    - Assertion: Current SHA-256 === approval_hash. (Fails closed if rules tampered).               |
|                                                                                                    |
|  [ Step 3: RFC 7515 JWS ES256 Compact Signing ]                                                    |
|    - Payload octets: Base64UrlEncode(CanonicalJson).                                               |
|    - Header octets: Base64UrlEncode({"alg":"ES256","kid":"...","ten":"..."}).                     |
|    - Signing Input: `${header_b64}.${payload_b64}`.                                                |
|    - Signature: Raw 64-byte IEEE P1363 ECDSA signature over exact ASCII octets.                    |
|                                                                                                    |
|  [ Step 4: Endpoint Verification & Execution ]                                                     |
|    - Extension receives raw JWS string.                                                            |
|    - Verifies raw bytes via WebCrypto before any deserialization.                                  |
|    - Only after cryptographic verification passes is JSON parsed.                                  |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Deterministic Lexicographical Compilation Rules

The `PolicyCompiler` guarantees byte-for-byte reproducible serialization:
1. **Recursive Key Sorting:** All object properties across payload and rule objects are sorted lexicographically prior to JSON stringification.
2. **Rule Normalization & Ordering:**
   - Priority Sorting: Ascending order (priority `1` precedes priority `100`).
   - Tie-Breaker: When priorities match, sorted lexicographically by `rule_id`.
   - Pattern Normalization: `destination_patterns` strings are trimmed, lowercased, and sorted lexicographically.
   - Category Normalization: `pattern_categories` strings are trimmed, uppercased, and sorted lexicographically.
3. **Immutability of Signed Payloads:**
   - Mutable server operational metadata (e.g. database `created_at`, `approved_by`, `status`) is deliberately **excluded** from the signed payload.
   - The signed payload contains only immutable operational rules and cryptographic versioning parameters (`package_id`, `tenant_id`, `version`, `sequence_number`, `manifest_epoch`, `issued_at`, `valid_until`, `rules`, `default_action`).

---

## 3. Adversarial Determinism Testing

Empirical tests confirmed:
- Compiling rules supplied with inverted property keys (e.g. `{ action, rule_id, name }` vs `{ name, priority, action, rule_id }`) produces byte-identical strings:
  `c1.canonicalJson === c2.canonicalJson`
- SHA-256 digests match bit-for-bit across different process environments, Node runtime contexts, and time zones.
- Cross-implementation verification: packages signed by Node `crypto.createSign` verify without error in browser Chromium WebCrypto `crypto.subtle.verify`.
