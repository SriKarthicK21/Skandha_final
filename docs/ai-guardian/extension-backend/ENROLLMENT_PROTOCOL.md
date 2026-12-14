# SKANDA AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# CRYPTOGRAPHIC DEVICE ENROLLMENT PROTOCOL SPECIFICATION

**Document ID:** `SKANDA-AIG-EXT-ENROLL-SPEC-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Protocol Version:** `AIG-DEV-ENROLL-V1`  
**Cryptographic Profile:** `ECDSA P-256 (FIPS 186-4) / SHA-256 / WebCrypto SubtleCrypto`  
**Status:** `ACTIVE PROTOCOL SPECIFICATION`  
**Author:** AI Guardian Cryptographic & Enterprise Architecture Team  
**Date:** 2026-11-20  

---

## 1. PROTOCOL OVERVIEW & TRUST MODEL

The Skanda AI Guardian Device Enrollment Protocol securely registers browser extension instances with the Skanda platform, binding an untrusted client environment to an enterprise tenant and establishing a non-exportable asymmetric cryptographic device identity.

### 1.1 Core Principles
1. **Skanda as Sole Authority:** Tenant identity, user association, device status, and policy ownership are determined exclusively by the server. The client is an untrusted sensor; any client-asserted tenant or user identifier is rejected.
2. **Proof of Possession (PoP):** Proof of possession proves that the connecting client possesses the private key corresponding to the submitted public key. **It does not prove that the client is running in a genuine browser, a corporate device, or verified hardware.** Trust is anchored in the administrative initiation of the enrollment secret and the authenticated user claim step.
3. **Software-Bound Key Attestation:** The key is held in software within the browser profile's WebCrypto keystore (`attestation_level = 'SOFTWARE_KEY'`). The protocol explicitly makes no claims of hardware TPM backing or device attestation.

---

## 2. THREE-PHASE ENROLLMENT WORKFLOW

The enrollment workflow consists of three distinct phases:
1. **Initiation (Admin / Platform):** An authorized administrator or onboarding pipeline initiates an enrollment request within a verified `TenantScope`. The server generates a 256-bit CSPRNG enrollment secret, stores only its SHA-256 hash, and displays the plaintext secret once.
2. **Begin (Extension Client):** The extension client generates a local non-exportable WebCrypto ECDSA P-256 keypair, exports the SPKI public key, and transmits the enrollment secret and public key to the server. The server verifies the secret, validates the public key, pre-allocates a device record in `PENDING` status, and generates a short-lived 256-bit challenge nonce.
3. **Complete (Extension Client):** The extension signs a canonical domain-separated binary message with its private key and submits the signature. The server verifies the signature, atomically consumes the challenge and enrollment request, transitions the device status to `ACTIVE`, and issues initial scoped access credentials.

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Tenant Administrator
    actor User as Employee (Browser User)
    participant Ext as Extension (Background SW)
    participant Srv as Skanda Backend (Device API)
    participant DB as Platform Database (Tenant Scope)

    Note over Admin,Srv: Phase 1: Initiation
    Admin->>Srv: POST /enroll/initiate (tenantContext, mode: ADMIN_BOUND | USER_CLAIMED)
    Srv->>Srv: Generate CSPRNG 256-bit Secret (rawSecret)<br/>Compute secretHash = SHA256(rawSecret)
    Srv->>DB: INSERT INTO aig_enrollment_requests (status: 'ISSUED', secretHash, expires_at)
    Srv-->>Admin: { enrollmentId, rawSecret, expiresAt } (rawSecret displayed once)

    opt User Claim Step (if USER_CLAIMED)
        Admin->>User: Securely share enrollment code / link
        User->>Srv: Authenticated user visits /claim, confirms device key fingerprint
        Srv->>DB: UPDATE aig_enrollment_requests SET status = 'CLAIMED', user_id = user.id
    end

    Note over Ext,Srv: Phase 2: Begin
    Ext->>Ext: crypto.subtle.generateKey(ECDSA P-256, extractable=false)<br/>spki = exportKey('spki', publicKey)
    Ext->>Srv: POST /enroll/begin { enrollmentSecret, publicKeySpki, metadata }
    Srv->>Srv: Validate secret in constant-time<br/>Validate P-256 point on curve & encoding
    Srv->>DB: INSERT INTO aig_device_registry (status: 'PENDING', spki, keyFingerprint)
    Srv->>DB: INSERT INTO aig_enrollment_challenges (nonce, expires_at: now + 60s)
    Srv-->>Ext: { deviceId, challengeNonce, expiresAt }

    Note over Ext,Srv: Phase 3: Complete
    Ext->>Ext: Construct Canonical Binary Message<br/>signature = crypto.subtle.sign('ECDSA', privateKey, canonicalMsg)
    Ext->>Srv: POST /enroll/complete { enrollmentId, deviceId, signature, encoding: 'P1363' }
    Srv->>Srv: Verify signature over Canonical Message using stored SPKI
    critical Atomic Transaction
        Srv->>DB: UPDATE aig_enrollment_challenges SET consumed = 1
        Srv->>DB: UPDATE aig_enrollment_requests SET status = 'COMPLETED'
        Srv->>DB: UPDATE aig_device_registry SET status = 'ACTIVE'
        Srv->>DB: INSERT INTO audit_logs (action: 'AIG_DEVICE_ENROLLED')
    end
    Srv->>Srv: Issue short-lived Device JWT (at+jwt, ES256) + DPoP confirmation
    Srv-->>Ext: { accessToken, tokenType: 'DPoP', expiresIn: 900 }
```

---

## 3. CANONICAL BINARY SIGNING FORMAT

To eliminate JSON canonicalization ambiguity, whitespace divergence, and property ordering vulnerabilities, the proof-of-possession signature is computed over a **domain-separated, versioned, length-prefixed binary encoding**.

### 3.1 Binary Layout Specification

$$\text{CanonicalMessage} = \text{Prefix} \parallel \text{EnrollmentId} \parallel \text{DeviceId} \parallel \text{ChallengeNonce} \parallel \text{KeyFingerprint} \parallel \text{Audience}$$

| Field Offset | Field Name | Data Type / Encoding | Length | Value / Description |
| :--- | :--- | :--- | :--- | :--- |
| `0x00 - 0x11` | `ProtocolPrefix` | ASCII String | 18 bytes | Fixed literal: `"AIG_DEV_ENROLL_V1:"` |
| `0x12 - 0x13` | `EnrollmentIdLength` | Big-Endian uint16 | 2 bytes | Byte length of `EnrollmentId` ($L_{\text{enr}}$) |
| `0x14 - ...` | `EnrollmentId` | UTF-8 String | $L_{\text{enr}}$ bytes | Canonical UUID v4 enrollment request identifier |
| Next 2 bytes | `DeviceIdLength` | Big-Endian uint16 | 2 bytes | Byte length of `DeviceId` ($L_{\text{dev}}$) |
| Next $L_{\text{dev}}$ | `DeviceId` | UTF-8 String | $L_{\text{dev}}$ bytes | Pre-allocated device identifier (`aig_dev_<uuid>`) |
| Next 32 bytes | `ChallengeNonce` | Raw Binary | 32 bytes | 256-bit server-issued challenge nonce |
| Next 32 bytes | `KeyFingerprint` | Raw Binary | 32 bytes | SHA-256 digest of device public key SPKI buffer |
| Next 2 bytes | `AudienceLength` | Big-Endian uint16 | 2 bytes | Byte length of `Audience` ($L_{\text{aud}}$) |
| Next $L_{\text{aud}}$ | `Audience` | UTF-8 String | $L_{\text{aud}}$ bytes | Pinned server audience: `"https://api.skanda.io/v1/ai-guardian/device"` |

### 3.2 Canonical Construction Utility (TypeScript Reference)
```typescript
export function buildCanonicalEnrollmentMessage(params: {
  enrollmentId: string;
  deviceId: string;
  challengeNonce: Buffer;     // Exactly 32 bytes
  keyFingerprint: Buffer;     // Exactly 32 bytes
  audience: string;
}): Buffer {
  const prefix = Buffer.from('AIG_DEV_ENROLL_V1:', 'ascii');
  const enrBuf = Buffer.from(params.enrollmentId, 'utf8');
  const devBuf = Buffer.from(params.deviceId, 'utf8');
  const audBuf = Buffer.from(params.audience, 'utf8');

  const enrLen = Buffer.alloc(2); enrLen.writeUInt16BE(enrBuf.length);
  const devLen = Buffer.alloc(2); devLen.writeUInt16BE(devBuf.length);
  const audLen = Buffer.alloc(2); audLen.writeUInt16BE(audBuf.length);

  return Buffer.concat([
    prefix,
    enrLen, enrBuf,
    devLen, devBuf,
    params.challengeNonce,
    params.keyFingerprint,
    audLen, audBuf
  ]);
}
```

---

## 4. SIGNATURE ENCODINGS & CROSS-PLATFORM INTEROPERABILITY

A critical technical divergence between browser WebCrypto and backend Node.js runtimes:
- **WebCrypto (`crypto.subtle.sign`)**: Produces **IEEE P1363 format** (raw concatenation of 32-byte $r$ and 32-byte $s$, totaling 64 bytes).
- **Node.js `crypto.verify` default**: Expects **DER / ASN.1 format** (`SEQUENCE { INTEGER r, INTEGER s }`, variable 70–72 bytes).

### 4.1 Verification Encoding Handling
The Skanda backend enrollment verifier explicitly accepts both encodings:
```typescript
import crypto from 'node:crypto';

export function verifyEcdsaP256Signature(params: {
  publicKeySpki: Buffer;
  canonicalMessage: Buffer;
  signature: Buffer;
  encoding?: 'P1363' | 'DER';
}): boolean {
  // Normalize IEEE P1363 to DER if 64-byte raw signature provided
  let derSignature = params.signature;
  if (params.signature.length === 64 && params.encoding !== 'DER') {
    derSignature = p1363ToDer(params.signature);
  }

  const verifier = crypto.createVerify('SHA256');
  verifier.update(params.canonicalMessage);
  verifier.end();

  const keyObject = crypto.createPublicKey({
    key: params.publicKeySpki,
    format: 'der',
    type: 'spki'
  });

  return verifier.verify(keyObject, derSignature);
}

function p1363ToDer(p1363: Buffer): Buffer {
  const r = p1363.subarray(0, 32);
  const s = p1363.subarray(32, 64);
  const encodeInteger = (num: Buffer) => {
    let start = 0;
    while (start < num.length && num[start] === 0) start++;
    let slice = num.subarray(start);
    if (slice.length === 0) slice = Buffer.from([0]);
    if (slice[0] & 0x80) slice = Buffer.concat([Buffer.from([0]), slice]);
    return Buffer.concat([Buffer.from([0x02, slice.length]), slice]);
  };
  const rDer = encodeInteger(r);
  const sDer = encodeInteger(s);
  return Buffer.concat([Buffer.from([0x30, rDer.length + sDer.length]), rDer, sDer]);
}
```

---

## 5. LIFECYCLE STATE MACHINES & TRANSITION TABLES

### 5.1 EnrollmentRequest State Machine
Governs the lifecycle of an administrative enrollment invitation.

```
       [INITIATE]
           │
           ▼
        ISSUED ───────────────[USER CLAIM]───────────────► CLAIMED
           │                                                 │
      [BEGIN]                                            [BEGIN]
           │                                                 │
           ▼                                                 ▼
        BEGUN ◄──────────────────────────────────────────────┘
           │
     ┌─────┴──────────────────┬─────────────────┐
 [COMPLETE]               [EXPIRE]          [MAX FAILS]
     ▼                        ▼                 ▼
 COMPLETED (Terminal)    EXPIRED (Terminal)   LOCKED (Terminal)
```

| Current State | Triggering Event | Authorized Actor | Guard Conditions | Target State | Side Effects & Audit Event |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **NONE** | `INITIATE` | Tenant Admin (`ai_guardian.device.enroll`) | Valid TenantScope, CSPRNG secret generated | **`ISSUED`** | Hash secret; write `AIG_ENROLLMENT_INITIATED` audit event. |
| **`ISSUED`** | `USER_CLAIM` | Tenant Employee | Valid human session, enrollment mode is `USER_CLAIMED` | **`CLAIMED`** | Set `user_id`; audit `AIG_ENROLLMENT_CLAIMED`. |
| **`ISSUED` / `CLAIMED`** | `BEGIN` | Extension Client (Unauthenticated) | Valid secret hash, `expires_at > now`, valid P-256 SPKI | **`BEGUN`** | Pre-allocate device in `PENDING`; issue 256-bit challenge nonce. |
| **`BEGUN`** | `COMPLETE` | Extension Client | Valid signature over canonical message, `challenge.expires_at > now` | **`COMPLETED`** | Atomic transaction: consume challenge, set device `ACTIVE`, issue token, audit `AIG_ENROLLMENT_COMPLETED`. |
| **`ISSUED` / `CLAIMED` / `BEGUN`** | `TIMEOUT` | System Scheduler | `expires_at <= now` | **`EXPIRED`** | Burn challenge; audit `AIG_ENROLLMENT_EXPIRED`. |
| **`ISSUED` / `CLAIMED` / `BEGUN`** | `CANCEL` | Tenant Admin | Admin explicitly cancels code | **`CANCELLED`** | Burn challenge; audit `AIG_ENROLLMENT_CANCELLED`. |
| **`BEGUN`** | `FAILED_ATTEMPT` | System | Attempt counter $\ge \text{MAX\_ATTEMPTS}$ (Default: 3) | **`LOCKED`** | Lock enrollment permanently; audit `AIG_ENROLLMENT_LOCKED`. |

*Invariants:* `COMPLETED`, `EXPIRED`, `CANCELLED`, and `LOCKED` are **terminal states**. A terminal record can never be reactivated or re-evaluated.

---

### 5.2 DeviceRegistry State Machine
Governs the operational lifecycle of a registered browser extension instance.

| Current State | Triggering Event | Authorized Actor | Guard Conditions | Target State | Side Effects & Audit Event |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **NONE** | `PRE_ALLOCATE` (Begin) | System | Valid enrollment in `ISSUED` or `CLAIMED` | **`PENDING`** | Pre-allocate `device_id`, store SPKI and fingerprint. |
| **`PENDING`** | `COMPLETE` | System | Valid signature over canonical message | **`ACTIVE`** | Set `enrolled_at`, issue credentials, audit `AIG_DEVICE_ACTIVATED`. |
| **`PENDING`** | `CHALLENGE_EXPIRE` | System | Challenge expired without completion | **`EXPIRED_PENDING`** | Terminal; uncompleted record retained for audit. |
| **`ACTIVE`** | `SUSPEND` | Tenant Admin | Admin temporary freeze | **`SUSPENDED`** | Invalidate active tokens; return 403; audit `AIG_DEVICE_SUSPENDED`. |
| **`SUSPENDED`** | `REINSTATE` | Tenant Admin | Admin unfreeze | **`ACTIVE`** | Re-enable credentials; audit `AIG_DEVICE_REINSTATED`. |
| **`ACTIVE` / `SUSPENDED`** | `REVOKE` | Tenant Admin / System | Compromise suspected or offboarding | **`REVOKED`** | Terminal; burn public key; key cannot be re-enrolled; audit `AIG_DEVICE_REVOKED`. |
| **`ACTIVE`** | `SUPERSEDE` | System / Admin | Device re-enrolled with new key | **`SUPERSEDED`** | Terminal; predecessor linked to new record; audit `AIG_DEVICE_SUPERSEDED`. |

*Invariants:* `REVOKED`, `SUPERSEDED`, and `EXPIRED_PENDING` are **terminal states**. A revoked device key can never be restored to `ACTIVE`.

---

## 6. RE-ENROLLMENT & SUPERSEDED IDENTITY RULES

When an extension requires re-enrollment (e.g., following key corruption recorded in Increment 1 transition journal, browser profile reset, or administrator suspicion):
1. **Always a New Device Record:** A re-enrollment is **always** processed as a brand-new enrollment request producing a new `device_id` and a newly generated WebCrypto P-256 keypair.
2. **Explicit Linkage:** If an administrator initiates a re-enrollment for an existing device, the predecessor device ID is recorded in the new record's `predecessor_device_id` field.
3. **Predecessor Invalidation:** Upon successful completion of the new enrollment, the predecessor record transitions to `SUPERSEDED` within the same transaction.
4. **Key Revocation Permanence:** A public key that has been `REVOKED` is placed on the tenant's revoked key index. Subsequent `POST /begin` attempts submitting the identical public key are rejected with a generic invalid error.
5. **No Cross-Tenant Migration:** Devices cannot be transferred between tenants. Registering in a new tenant requires a fresh enrollment secret and creates an independent device identity.
