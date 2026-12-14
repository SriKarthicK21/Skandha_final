# SKANDA ENTERPRISE AI GUARDIAN – EXTENSION POLICY LIFECYCLE & OFFLINE SECURITY ASSURANCE
## Staged-Then-Atomic Activation, Threat Boundary Analysis, Clock Manipulation Defenses, and Offline Fallbacks

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-8)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:38:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. 10-Step Verification Pipeline & Atomic Activation

The browser extension background service worker enforces a strict sequential verification pipeline before updating local storage:

```
[ Raw Inbound JWS ]
       |
       v
[ 1. Segment Split (Exactly 3 segments) ] -----------------------------> Reject on malformed
       |
       v
[ 2. Header Validation (alg === 'ES256', kid present) ] ---------------> Reject on unsupported alg
       |
       v
[ 3. Manifest Lookup (kid in authorized_keys, kid NOT revoked) ] ------> Reject if unapproved/revoked
       |
       v
[ 4. WebCrypto ES256 Signature Verification over exact octets ] -------> Reject on signature failure
       |
       v
[ 5. JSON Deserialization of Payload ] --------------------------------> Reject on invalid JSON
       |
       v
[ 6. Tenant Identity Binding (payload.tenant_id === enrolledDevice) ] -> Reject on tenant mismatch
       |
       v
[ 7. Monotonic Anti-Rollback (sequence_number > active_sequence) ] ----> Reject on rollback/freeze
       |
       v
[ 8. Time Validity Check (valid_from <= now <= valid_until + grace) ] --> Reject if expired
       |
       v
[ 9. Staged IndexedDB Write (staged_policies store) ] ------------------> Discard on quota error
       |
       v
[ 10. Atomic Activation Transaction (pointer swap in single tx) ] -----> Fail-safe rollback on crash
```

### 1.1 Crash Safety & Transaction Isolation
Activation executes in a single read-write IndexedDB transaction encompassing:
- Moving the verified record from `staged_policies` to `active_policies`.
- Archiving the previous active record to `historical_policies`.
- Flipping `active_pointer` to the new `package_id`.

If the service worker terminates or crashes at any point prior to transaction commit, IndexedDB rolls back automatically. The extension remains on the previous known-good active policy, guaranteeing **zero intermediate or corrupted policy states**.

---

## 2. Embedded Baseline Security Boundary Analysis

The Increment 3 specifications refer to the Embedded Baseline Policy (`baselinePolicy.ts`) as an immutable fail-safe. In accordance with Directive Section 6.5, the actual threat boundaries are documented below:

| Threat Actor / Vector | Threat Capability | Extension Protection & Boundary |
|:---|:---|:---|
| **Malicious Web Page (e.g. prompt injection site)** | Can manipulate DOM, inject scripts in page context. | **BLOCKED:** Content script runs in isolated world. Page cannot read or modify extension memory or IndexedDB. |
| **Malicious Chrome Extension** | Runs in separate extension origin. | **BLOCKED:** Chrome extension storage (`chrome.storage.local`, extension-origin IndexedDB) is origin-isolated. |
| **Network Man-in-the-Middle / Compromised Proxy** | Can intercept, alter, or inject HTTP responses. | **BLOCKED:** JWS ES256 signature verification over exact payload bytes fails. Baseline policy preserved. |
| **Local Unprivileged User** | Can open DevTools on extension pages if enabled. | **RESTRICTED:** Service worker background context is protected. Private keys are `extractable: false`. |
| **Privileged Local Administrator / Malware with Root Access** | Can inspect/modify local disk files, browser profile, or memory. | **LIMITATION:** An attacker with root OS access can modify bundled JavaScript on disk or patch browser binaries. **Bundled JavaScript is NOT cryptographically immutable against a privileged local administrator.** |

---

## 3. Clock Manipulation & Time Integrity Defenses

Adversaries or malicious users may roll back the local system clock to prevent policy expiration:
1. **Server Date Header Anchoring:**
   - Every response from the Skanda backend records the HTTP `Date` header as `lastKnownServerTime`.
   - The extension simultaneously captures the monotonic performance counter `anchorPerfNow = performance.now()`.
2. **Clock Rollback Detection:**
   - On each policy evaluation, the extension verifies:
     $$\text{ElapsedWallTime} = \text{Date.now()} - \text{lastKnownServerTime}$$
   - If $\text{ElapsedWallTime} < -300{,}000\text{ ms}$ (clock rolled backward by more than 5 minutes), the monitor raises `SYSTEM_CLOCK_ROLLBACK_DETECTED`.
   - Rollback alerts trigger diagnostic telemetry and prevent policy re-activation.
3. **Residual Exposure Windows:**
   - Nominal Validity: 7 Days.
   - Offline Grace Window: 7 Days past nominal expiration (total 14 days).
   - Hard Cutoff: Beyond 14 days offline, policy expires and extension reverts to Embedded Baseline Policy.
