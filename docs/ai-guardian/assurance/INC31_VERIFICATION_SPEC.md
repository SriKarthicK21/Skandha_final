# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 3.1 INDEPENDENT VERIFICATION SPECIFICATION
## Adversarial Testing Matrix, Security Invariants, and Formal Pass Criteria

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (Section 1.2)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Authoring Mode:** Specification-First (Authored independently prior to reading or reconciling Increment 3 tests)
- **Authoring Timestamp:** `2026-11-20T05:28:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Subject to compensating controls: spec-first design, mutation checks, and claims verification against code)

---

## 1. Assurance Methodology & Invariant Framework

This specification defines the rigorous adversarial conditions, expected security boundaries, and objective pass/fail criteria required to verify the browser extension telemetry ingestion gateway, cryptographic policy authority, and runtime enforcement engine.

```
+---------------------------------------------------------------------------------------------------------+
|                                    ASSURANCE SPECIFICATION DOMAINS                                      |
+---------------------------------------------------------------------------------------------------------+
|  [ DOMAIN 1: Cryptographic Trust Chain ]  --> Root Anchor, Manifest Epochs, Signing Key Isolation        |
|  [ DOMAIN 2: JWS Compact Verification ]    --> Strict ES256, Protected Headers, IEEE P1363 Raw Sigs     |
|  [ DOMAIN 3: Replay & Anti-Rollback ]     --> Monotonic Sequences, State-Loss Floors, Tenant Binding     |
|  [ DOMAIN 4: Telemetry Privacy Red Team ] --> Class A Content Rejection, Opaque Key Leak Prevention     |
|  [ DOMAIN 5: Ingestion Data Integrity ]   --> Deduplication Digest, Conflict Rejection, Savepoints      |
|  [ DOMAIN 6: Policy Governance & SoD ]    --> Principal Separation, Approval-Hash Binding, Atomic Flip  |
|  [ DOMAIN 7: Outbox & Storage Quotas ]    --> Priority Eviction, 1,000 / 5 MB Bounds, Clock Guards      |
|  [ DOMAIN 8: Activation Lock Choke Pt ]   --> Fail-Closed 423 Locked, Schema Presence 503 Guard         |
+---------------------------------------------------------------------------------------------------------+
```

---

## 2. Adversarial Test Specification Matrix

### Domain 1: Cryptographic Trust Chain & Root Anchor
| Spec ID | Condition / Adversarial Injection | Target Component | Expected System Behavior | Pass Criterion |
|:---|:---|:---|:---|:---|
| **SPEC-TRUST-01** | Manifest signed by unapproved root key | `manifestManager.ts` | Reject manifest immediately; retain existing epoch. | `ERR_ROOT_SIGNATURE_INVALID` returned; zero storage updates. |
| **SPEC-TRUST-02** | Inbound manifest epoch $\le$ stored active epoch | `manifestManager.ts` | Reject epoch downgrade/replay. | Error thrown; stored epoch remains unchanged. |
| **SPEC-TRUST-03** | Policy signed by key ID (`kid`) in `revoked_keys` | `signatureVerifier.ts` | Reject policy before signature verification. | `ERR_SIGNING_KEY_REVOKED` returned; active policy preserved. |
| **SPEC-TRUST-04** | Pinned root key in production build is a dev key | Extension build bundle | Build must enforce non-development root anchor. | Production build passes root anchor verification guard. |

---

### Domain 2: Protected Header & Signature Verification
| Spec ID | Condition / Adversarial Injection | Target Component | Expected System Behavior | Pass Criterion |
|:---|:---|:---|:---|:---|
| **SPEC-SIG-01** | JWS header specifies `alg: "none"` | `signatureVerifier.ts` | Unconditionally reject algorithm bypass. | `ERR_UNSUPPORTED_ALGORITHM` returned. |
| **SPEC-SIG-02** | JWS header specifies symmetric `alg: "HS256"` | `signatureVerifier.ts` | Unconditionally reject symmetric algorithm confusion. | `ERR_UNSUPPORTED_ALGORITHM` returned. |
| **SPEC-SIG-03** | JWS header contains embedded key (`jwk`, `jku`, `x5u`)| `signatureVerifier.ts` | Reject untrusted inline key injection. | Rejected; only keys in Trust Manifest honoured. |
| **SPEC-SIG-04** | 1 bit flipped in payload or signature segment | `signatureVerifier.ts` | WebCrypto `crypto.subtle.verify` returns `false`. | `ERR_SIGNATURE_INVALID` returned; active policy preserved. |
| **SPEC-SIG-05** | Signature provided in DER ASN.1 format instead of raw | `signatureVerifier.ts` | Reject non-IEEE P1363 (length $\neq 64$ bytes). | `ERR_INVALID_SIGNATURE_LENGTH` returned. |

---

### Domain 3: Monotonic Rollback & Tenant Binding
| Spec ID | Condition / Adversarial Injection | Target Component | Expected System Behavior | Pass Criterion |
|:---|:---|:---|:---|:---|
| **SPEC-ROLL-01** | Inbound policy `sequence_number <= active` | `signatureVerifier.ts` | Anti-rollback rejection; prevent policy freeze/rollback. | `ERR_SEQUENCE_ROLLBACK` returned. |
| **SPEC-ROLL-02** | Validly signed policy belonging to Tenant B sent to Tenant A | `signatureVerifier.ts` | Reject cross-tenant policy contamination. | `ERR_TENANT_MISMATCH` returned. |
| **SPEC-ROLL-03** | Local storage reset/cleared (state-loss event) | `store.ts` | Fall back immediately to immutable Embedded Baseline Policy. | Active rules match `EMBEDDED_BASELINE_POLICY`; no crash. |

---

### Domain 4: Server-Side Telemetry Privacy Guard (Red Team)
| Spec ID | Condition / Adversarial Injection | Target Component | Expected System Behavior | Pass Criterion |
|:---|:---|:---|:---|:---|
| **SPEC-PRIV-01** | Class A prompt text passed in top-level `prompt_text` | `privacyGuard.ts` | Reject event during pre-ingestion validation. | `UNAUTHORIZED_PROPERTY_DETECTED` returned. |
| **SPEC-PRIV-02** | Class A sensitive prompt passed in `metadata` key/value | `privacyGuard.ts` | Reject event; prevent data exfiltration via metadata. | `PRIVACY_VIOLATION_CLASS_A` returned. |
| **SPEC-PRIV-03** | Full URL with path/query passed in `destination_domain` | `privacyGuard.ts` | Reject non-bare FQDN. | `PRIVACY_VIOLATION_CLASS_A` returned. |
| **SPEC-PRIV-04** | Deeply nested objects or prototype pollution in metadata | `privacyGuard.ts` | Reject non-primitive flat metadata. | `INVALID_METADATA_FORMAT` returned. |
| **SPEC-PRIV-05** | Payload containing unknown property name with secret content | Ingestion Logger | Logging must NOT echo unknown property names or values. | Audit log records only length/depth; zero raw keys logged. |

---

### Domain 5: Deduplication, Conflicts & Ingestion Isolation
| Spec ID | Condition / Adversarial Injection | Target Component | Expected System Behavior | Pass Criterion |
|:---|:---|:---|:---|:---|
| **SPEC-DEDUP-01**| Identical event payload retransmitted | `deduplicationService.ts`| Return `DUPLICATE` acknowledgment; do not double-insert. | Status `DUPLICATE`, database row count unchanged. |
| **SPEC-DEDUP-02**| Same `(tenant_id, device_id, event_id)` with altered action | `deduplicationService.ts`| Reject conflicting payload digest replay. | Status `REJECTED` code `IDEMPOTENCY_CONFLICT`. |
| **SPEC-ING-01**  | Mixed batch (1 valid, 1 duplicate, 1 invalid Class A) | `ingestionService.ts` | Savepoints isolate failures; valid event committed. | Batch summary: 1 accepted, 1 duplicate, 1 rejected. |
| **SPEC-ING-02**  | Verify database insertion attributes | `ingestionService.ts` | Records stamped with software-key attestation. | `attestation_level = 'SOFTWARE_KEY'` verified in SQLite. |

---

### Domain 6: Policy Governance & Segregation of Duties
| Spec ID | Condition / Adversarial Injection | Target Component | Expected System Behavior | Pass Criterion |
|:---|:---|:---|:---|:---|
| **SPEC-SOD-01**  | Policy draft author attempts to approve own draft | `policyService.ts` | Block self-approval; enforce Segregation of Duties. | `HTTP 403 ERR_SOD_VIOLATION` thrown. |
| **SPEC-SOD-02**  | Draft modified after approval prior to publication | `policyService.ts` | Re-verify `approval_hash` at publish time; block mismatch. | Publication fails if current compiled hash $\neq$ approval hash. |
| **SPEC-SOD-03**  | Publishing new version supersedes existing active policy | `policyService.ts` | In single transaction, mark old SUPERSEDED, mark new ACTIVE. | Exactly one ACTIVE policy per tenant in DB. |

---

### Domain 7: Outbox Quotas & Extension Runtime
| Spec ID | Condition / Adversarial Injection | Target Component | Expected System Behavior | Pass Criterion |
|:---|:---|:---|:---|:---|
| **SPEC-OUT-01**  | Outbox queue exceeds capacity limit (1,000 records) | `outbox.ts` | Evict lowest priority (heartbeat/audit); retain BLOCK/TAMPER. | Queue length $\le 1000$; drop count incremented. |
| **SPEC-OUT-02**  | Server acknowledges batch with ACCEPTED and DUPLICATE | `outbox.ts` | Remove both ACCEPTED and DUPLICATE; keep RETRYABLE. | Acknowledged events removed from outbox queue. |
| **SPEC-TIME-01** | Local system clock moved backward > 5 minutes | `lifecycle.ts` | Detect clock rollback against monotonic counter. | `SYSTEM_CLOCK_ROLLBACK_DETECTED` alert triggered. |

---

### Domain 8: Choke Points & Activation Lock
| Spec ID | Condition / Adversarial Injection | Target Component | Expected System Behavior | Pass Criterion |
|:---|:---|:---|:---|:---|
| **SPEC-LOCK-01** | Telemetry ingestion requested while capability is LOCKED | `telemetryRoutes.ts` | Choke point asserts capability; refuse entry. | HTTP 423 Locked returned. |
| **SPEC-LOCK-02** | Policy retrieval requested while capability is LOCKED | `policyRoutes.ts` | Choke point asserts capability; refuse entry. | HTTP 423 Locked returned. |
| **SPEC-SCH-01**  | Ingestion or policy retrieval with missing DB tables | `schemaPresenceGuard.ts`| Fail closed with HTTP 503 Service Unavailable. | HTTP 503 returned; zero runtime crashes. |
