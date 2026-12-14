# SKANDA AI GUARDIAN – EXTENSION POLICY LIFECYCLE SPECIFICATION
## Extension Verification Pipeline, Staged Storage, Atomic Activation, and Fleet Notification

- **Directive Reference:** `SKANDA-AIG-EXT-INC3-001` (WS-7)
- **Classification:** Extension Cryptographic Engine & Runtime Architecture
- **Security Scope:** Chromium MV3 Service Worker & Content Script Policy Synchronization
- **Target Audience:** Extension Developers, Security Reviewers, Cryptographic Engineers

---

## 1. Extension Verification Pipeline Architecture

When a new policy package is retrieved by the extension background service worker, it MUST pass through an exhaustive 10-step verification pipeline before any rule is staged or evaluated.

```
+---------------------------------------------------------------------------------------------------------+
|                               EXTENSION POLICY VERIFICATION PIPELINE                                    |
+---------------------------------------------------------------------------------------------------------+
|                                                                                                         |
|  [ Inbound JWS Compact ]                                                                                |
|            |                                                                                            |
|            v                                                                                            |
|  [ Step 1: Format Parsing ] ------------------------> [ Malformed JWS ] ---------> REJECT (ERR_FORMAT)  |
|            | Valid JWS (3 segments)                                                                     |
|            v                                                                                            |
|  [ Step 2: Header Validation ] ---------------------> [ Unsupported Alg/Crit ] --> REJECT (ERR_HEADER)  |
|            | alg=ES256, kid present                                                                     |
|            v                                                                                            |
|  [ Step 3: Manifest & Epoch Check ] ----------------> [ Downgrade / Revoked ] ---> REJECT (ERR_EPOCH)   |
|            | Manifest epoch valid, kid authorized                                                       |
|            v                                                                                            |
|  [ Step 4: Cryptographic Signature ] ---------------> [ Invalid Sig ] ------------> REJECT (ERR_SIG)     |
|            | WebCrypto ES256 IEEE P1363 (Exact Octets)                                                  |
|            v                                                                                            |
|  [ Step 5: Tenant Identity Binding ] ---------------> [ Tenant Mismatch ] -------> REJECT (ERR_TENANT)  |
|            | payload.tenant_id === device.tenant_id                                                     |
|            v                                                                                            |
|  [ Step 6: Monotonic Anti-Rollback Check ] ---------> [ Sequence <= Active ] ----> REJECT (ERR_ROLLBACK)|
|            | payload.sequence_number > local.sequence                                                    |
|            v                                                                                            |
|  [ Step 7: Time Integrity & Expiration ] -----------> [ Expired / Bad Clock ] ----> REJECT (ERR_EXPIRED) |
|            | valid_from <= now <= valid_until                                                           |
|            v                                                                                            |
|  [ Step 8: Semantic Safety Validation ] -----------> [ Bad Rule / ReDoS ] -------> REJECT (ERR_SEMANTIC)|
|            | Bounded rules, safe regexes, allowed actions                                               |
|            v                                                                                            |
|  [ Step 9: Staged IndexedDB Storage ] --------------> [ DB Quota / Write Fail ] --> REJECT (ERR_STORAGE) |
|            | Written to staged_policies store                                                           |
|            v                                                                                            |
|  [ Step 10: Atomic Activation ] --------------------> [ Transaction Fail ] ------> ROLLBACK            |
|            | Pointer flipped to new package_id in single tx                                             |
|            v                                                                                            |
|  [ Broadcast to Content Scripts & Ack Backend ]                                                         |
|                                                                                                         |
+---------------------------------------------------------------------------------------------------------+
```

---

## 2. Step-by-Step Verification Protocol

### Step 1: JWS Format and Segment Extraction
- The raw inbound text string is split by ASCII period `.` into exactly three segments: `header_b64`, `payload_b64`, `signature_b64`.
- If `segments.length !== 3`, parsing halts immediately with `ERR_JWS_FORMAT`.
- Size limits: Raw package text must not exceed 2,097,152 bytes (2 MB).

### Step 2: Header and Algorithm Validation
- Base64URL-decode `header_b64` and parse as JSON.
- Verify `header.alg === "ES256"`. Any other algorithm (including `"none"`, `"RS256"`, `"HS256"`) is unconditionally rejected.
- Verify `header.kid` is a non-empty string.
- If `header.crit` is present, every extension name in `crit` must be recognized by this client version.

### Step 3: Manifest Verification and Key Authorization
- Inspect the local Trust Manifest (stored in IndexedDB `trust_manifest_store`).
- Check if `header.kid` exists in `manifest.authorized_keys`.
- Check if `header.kid` exists in `manifest.revoked_keys`. If revoked, reject with `ERR_SIGNING_KEY_REVOKED`.
- Check key validity timestamps: `key.not_before <= currentTime <= key.not_after`.

### Step 4: Cryptographic WebCrypto Signature Verification
- In Chrome MV3, cryptographic operations execute via the standardized W3C `crypto.subtle` (WebCrypto) API.
- The signed data octets are extracted from the raw transmission:
  ```typescript
  const signedOctets = new TextEncoder().encode(`${header_b64}.${payload_b64}`);
  ```
- The Base64URL-encoded signature is decoded into a 64-byte `Uint8Array` (32 bytes $r$ + 32 bytes $s$, IEEE P1363 raw signature format).
- The public key is imported into WebCrypto:
  ```typescript
  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    signingJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"]
  );
  ```
- Verification call:
  ```typescript
  const isValid = await crypto.subtle.verify(
    { name: "ECDSA", hash: { name: "SHA-256" } },
    cryptoKey,
    signatureBytes,
    signedOctets
  );
  if (!isValid) throw new Error("ERR_SIGNATURE_INVALID");
  ```

### Step 5: Tenant Identity Binding
- The payload is JSON-parsed: `payload = JSON.parse(base64UrlDecode(payload_b64))`.
- The device's local enrolled tenant ID is retrieved from secure storage.
- Assertion: `payload.tenant_id === enrolledDevice.tenant_id`.
- If mismatched, the package belongs to a different organization and is rejected with `ERR_TENANT_MISMATCH`.

### Step 6: Anti-Rollback Sequence Verification
- The local active policy pointer stores `active_sequence_number`.
- Assertion: `payload.sequence_number > localActivePolicy.sequence_number`.
- If `payload.sequence_number <= localActivePolicy.sequence_number`, reject with `ERR_SEQUENCE_ROLLBACK`.
- Note: Emergency rollbacks are executed by publishing a *new* package with an *incremented* sequence number containing the previous rule configuration.

### Step 7: Time Integrity and Expiration Verification
- Validate payload timestamps:
  - `payload.issued_at <= currentTime + CLOCK_SKEW_TOLERANCE` (skew tolerance = 300 s).
  - `payload.valid_until >= currentTime - CLOCK_SKEW_TOLERANCE`.
- If expired, policy is rejected with `ERR_POLICY_EXPIRED`.

### Step 8: Semantic Safety and ReDoS Prevention
- Bounded rule array: `payload.rules.length <= 1000`.
- Rule inspection:
  - Valid actions: `"ALLOW"`, `"BLOCK"`, `"WARN"`, `"REDACT"`, `"AUDIT"`.
  - Destination regex check: All regex patterns are parsed and verified using a strict syntactic checker. Patterns containing nested quantifiers (e.g. `(a+)+`, `(a|aa)+`) that could cause catastrophic backtracking (ReDoS) are rejected with `ERR_UNSAFE_REGEX`.

---

## 3. IndexedDB Storage Architecture and Schema

Policies are stored locally in the extension's dedicated IndexedDB database: `skanda_guardian_policy_db` (Version 1).

```
Database: skanda_guardian_policy_db
├── ObjectStore: active_pointer (keyPath: "key")
│   └── Record: { key: "CURRENT", package_id: "...", sequence_number: 1042, activated_at: "..." }
├── ObjectStore: staged_policies (keyPath: "package_id")
│   └── Record: { package_id: "...", raw_jws: "...", parsed_rules: [...], verified_at: "..." }
├── ObjectStore: active_policies (keyPath: "package_id")
│   └── Record: { package_id: "...", raw_jws: "...", parsed_rules: [...], manifest_epoch: 3 }
├── ObjectStore: historical_policies (keyPath: "package_id")
│   └── Records: [ Archived previous policies, max 5 records ]
└── ObjectStore: trust_manifest (keyPath: "manifest_epoch")
    └── Record: { manifest_epoch: 3, raw_jws: "...", keys: [...] }
```

### 3.1 Atomic Activation Transaction
To prevent race conditions where a content script reads a half-applied policy or crashes during update, activation occurs in a single read-write IndexedDB transaction across `staged_policies`, `active_policies`, and `active_pointer`:

```typescript
async function activateStagedPolicy(packageId: string): Promise<void> {
  const db = await openPolicyDb();
  const tx = db.transaction(["staged_policies", "active_policies", "active_pointer", "historical_policies"], "readwrite");
  
  const stagedStore = tx.objectStore("staged_policies");
  const activeStore = tx.objectStore("active_policies");
  const pointerStore = tx.objectStore("active_pointer");
  const historyStore = tx.objectStore("historical_policies");
  
  // 1. Read staged policy
  const staged = await stagedStore.get(packageId);
  if (!staged) throw new Error("ERR_STAGED_NOT_FOUND");
  
  // 2. Read existing pointer
  const currentPointer = await pointerStore.get("CURRENT");
  if (currentPointer) {
    const oldActive = await activeStore.get(currentPointer.package_id);
    if (oldActive) {
      await historyStore.put(oldActive);
      await activeStore.delete(currentPointer.package_id);
    }
  }
  
  // 3. Move staged to active
  await activeStore.put(staged);
  await stagedStore.delete(packageId);
  
  // 4. Update pointer atomically
  await pointerStore.put({
    key: "CURRENT",
    package_id: packageId,
    sequence_number: staged.sequence_number,
    version: staged.version,
    activated_at: new Date().toISOString()
  });
  
  await tx.done;
}
```

---

## 4. Runtime Notification and Content Script Coordination

Once activated in IndexedDB, the active policy ruleset MUST be propagated to all running browser tabs and content script injection contexts without requiring a browser restart or full page refresh.

```
+-----------------------------------------------------------------------------------------+
|                                POLICY PROPAGATION FLOW                                  |
+-----------------------------------------------------------------------------------------+
|                                                                                         |
|  [ Background Service Worker ]                                                          |
|            |                                                                            |
|            | 1. Commit IndexedDB Transaction                                            |
|            | 2. Update Memory Cache: activePolicyCache = staged.parsed_rules            |
|            | 3. Query all tabs matching AI domain patterns                              |
|            |                                                                            |
|            |---- chrome.tabs.sendMessage({ type: "POLICY_UPDATED", ... }) ------------+  |
|            |                                                                            |
|            v                                                                            v
|   +--------------------------+                                             +--------------------------+
|   | Content Script (Tab #1)  |                                             | Content Script (Tab #2)  |
|   | Domain: chatgpt.com      |                                             | Domain: claude.ai        |
|   |--------------------------|                                             |--------------------------|
|   | Hot-swap active rules    |                                             | Hot-swap active rules    |
|   | Update DLP pattern cache |                                             | Update DLP pattern cache |
|   | Emit DOM policy change   |                                             | Emit DOM policy change   |
|   +--------------------------+                                             +--------------------------+
|                                                                                         |
+-----------------------------------------------------------------------------------------+
```

### 4.1 Zero-Downtime Rule Hot-Swapping
- The content script maintains a local in-memory compiled rule tree.
- When `POLICY_UPDATED` arrives via Chrome Runtime messaging, the content script replaces its in-memory reference atomically via a pointer swap.
- In-flight text scans complete against the policy active at the start of the scan; subsequent scans immediately use the newly activated rules.

---

## 5. Rollback and Recovery Mechanisms

1. **Storage Failure Recovery:**
   - If writing to IndexedDB fails (e.g. quota exceeded), the staged policy is discarded, the existing active policy is retained, and an error telemetry event is generated.

2. **Content Script Rejection Recovery:**
   - If a critical runtime fault is detected immediately upon activating a policy, the background worker can trigger an automated rollback to the most recent historical policy stored in `historical_policies`.

3. **Backend-Initiated Rollback:**
   - Rollback is executed by issuing a signed package containing previous rules but with a monotonically increasing `sequence_number`. The extension treats this as a standard forward update.
