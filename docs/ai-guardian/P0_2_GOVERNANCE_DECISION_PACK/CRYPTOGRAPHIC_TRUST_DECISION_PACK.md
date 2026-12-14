# CRYPTOGRAPHIC TRUST DECISION PACK

```
================================================================================
RECORD IDENTIFIER   : SKD-AIG-P0.2-DOC-010
PROGRAMME           : Skanda AI Guardian (Enterprise DLP / Increment 4)
DOCUMENT VERSION    : 0.1
CREATION DATE       : 2026-11-24
CLASSIFICATION      : RESTRICTED – INTERNAL GOVERNANCE ONLY
RESPONSIBLE ROLE    : Chief Information Security Officer & Cryptographic Lead
APPROVAL STATUS     : NOT_APPROVED – PENDING HUMAN CISO SIGN-OFF & CEREMONY
EVIDENCE REFERENCES : server/services/aiGuardian/activationLock.ts;
                      server/services/aiGuardian/policy/signingService.ts;
                      server/services/aiGuardian/policy/trustManifestService.ts;
                      server/services/aiGuardian/device/cryptoUtils.ts;
                      server/services/aiGuardian/telemetryContainment.ts;
                      ADR-004-signed-ingestion-keys.md; RFC 7515 (JWS); RFC 9449 (DPoP)
CHANGE HISTORY      : 2026-11-24 v0.1 Initial consolidation under Directive P0.2
================================================================================
```

---

## 1. EXECUTIVE SUMMARY & TRUST POSTURE

This Cryptographic Trust Decision Pack establishes the baseline state of all cryptographic components, trust anchors, key management lifecycles, and fail-closed interlocks across the AI Guardian programme.

> [!IMPORTANT]
> **Production Trust Status: NOT_ACTIVE**
> In accordance with Directive P0.2 Section 9, production cryptographic trust remains **strictly NOT_ACTIVE**. Key material generation, injection, and production signing are prohibited in Mode D. Ceremony, custody, and HSM evidence cannot be inferred from repository code and require formal organizational execution.

### 1.1 Development Key Containment Audit Result
A comprehensive source code inspection of the cryptographic and activation subsystems was conducted to determine whether development trust keys or mock credentials could inadvertently be selected in a production environment:

1. **Environment Classification Guard (`server/services/aiGuardian/telemetryContainment.ts`):**
   - The platform executes `getEnvironmentClassification()`, which explicitly dictates: *"Any missing, unknown, or ambiguous environment defaults strictly to 'production' (fail-closed)."*
   - In `production` mode, synthetic fixture generators and dev tokens are rejected at the service boundary.
2. **Activation Lock Choke Point (`server/services/aiGuardian/activationLock.ts`):**
   - Both `PRODUCTION_KEY_PROVISIONING` and `POLICY_DISTRIBUTION_AND_SYNC` are registered as governed capabilities within `ALL_GOVERNED_CAPABILITIES`.
   - The `ActivationLockGuard` defaults strictly to `LOCKED` (HTTP 423), preventing runtime execution of policy distribution or key provisioning without verified dual-custody authorization.
3. **Key Isolation in Signing Service (`server/services/aiGuardian/policy/signingService.ts`):**
   - Development keys exist solely as ephemeral in-memory objects generated during isolated test runs. Zero production paths bind to or reference hard-coded development keys.
4. **Audit Conclusion:**
   - **CONFIRMED:** Development trust keys and test credentials **cannot** be selected or utilized in production execution paths.

---

## 2. CRYPTOGRAPHIC SUBSYSTEM MASTER INVENTORY

Every cryptographic asset and protocol is itemized below with its current implementation state, source evidence, missing prerequisites, responsible owner, and dependency relations:

```
State Categories:
- NOT_DESIGNED                   : Architectural specification absent.
- DESIGN_ONLY                    : Architectural specification documented; code unwritten.
- IMPLEMENTED_DEV_ONLY           : Code implemented for local mock/dev; production keys barred.
- IMPLEMENTED_EVIDENCE_PENDING   : Code implemented; operational/organizational evidence missing.
- EVIDENCE_PROVIDED              : Complete code and verified organizational evidence.
- NOT_VERIFIABLE                 : Cannot be verified from repository artifacts.
```

| # | Cryptographic Subsystem | Current State | Code & Document Evidence | Missing Prerequisite | Responsible Owner | Required Approval | Implementation Dependencies |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Development Trust Key** | `IMPLEMENTED_DEV_ONLY` | `signingService.ts`, `ws3-cryptographic-architecture.test.ts` | Production replacement | Engineering Lead | None (Dev Only) | Deprecated by Prod Key |
| **2** | **Production Root Signing Key** | `NOT_DESIGNED` | `ADR-004-signed-ingestion-keys.md` | Key ceremony; KMS/HSM binding | `AUTHORITY_NOT_DEFINED` (CISO) | CISO & Sponsor | `AIG-GATE-03`, `AIG-PH-04` |
| **3** | **Dual-Custody Key Ceremony** | `EVIDENCE_PENDING` | Organizational process (Zero repo evidence) | Physical/virtual ceremony runbook; witness log | `AUTHORITY_NOT_DEFINED` (CISO) | CISO & Auditor | `AIG-GATE-03`, `AIG-GATE-08` |
| **4** | **Hardware Security Module / KMS**| `DESIGN_ONLY` | `STAKEHOLDER_DECISION_REGISTER.md` (`AIG-DEC-004`) | Procurement; Cloud KMS / HSM key creation | `AUTHORITY_NOT_DEFINED` (Infra Lead)| CISO | `AIG-DEC-004`, `AIG-PH-04` |
| **5** | **Dual Custody (Software Interlock)**| `IMPLEMENTED_EVIDENCE_PENDING` | `activationLock.ts` (Requires requester $\neq$ approver) | Named organizational custodians | `AUTHORITY_NOT_DEFINED` (CISO) | CISO & DPO | `AIG-GATE-01`, `AIG-GATE-03` |
| **6** | **Device Hardware Identity** | `DESIGN_ONLY` | `cryptoUtils.ts`, `extension/tests/cryptoIdentity.test.ts` | WebCrypto TPM / Enclave binding | `AUTHORITY_NOT_DEFINED` (Sec Lead) | CISO | `AIG-GATE-05`, `AIG-PH-10` |
| **7** | **DPoP & Anti-Replay Tokens** | `DESIGN_ONLY` | `ADR-004-signed-ingestion-keys.md`, RFC 9449 | Distributed nonce cache (Redis 60s TTL) | `AUTHORITY_NOT_DEFINED` (API Lead) | Sec Lead | `AIG-GATE-06`, `AIG-PH-09` |
| **8** | **Activation Lock Interlock** | `IMPLEMENTED_DEV_ONLY` | `activationLock.ts` (HTTP 423 Fail-closed) | Multi-party cryptographic unlock payload | `AUTHORITY_NOT_DEFINED` (CISO) | CISO & DPO | All Gates (`01` to `08`) |
| **9** | **Policy Signing Engine** | `IMPLEMENTED_DEV_ONLY` | `signingService.ts` (RFC 7515 ES256 Compact) | Production KMS signing integration | `AUTHORITY_NOT_DEFINED` (Sec Lead) | CISO | `AIG-PH-04`, `AIG-PH-08` |
| **10**| **Signed Policy Distribution** | `DESIGN_ONLY` | `trustManifestService.ts` | Endpoint sync engine & CDN delivery | `AUTHORITY_NOT_DEFINED` (Infra Lead)| CISO | `AIG-PH-08`, `AIG-PH-13` |
| **11**| **Policy Trust Manifest** | `IMPLEMENTED_DEV_ONLY` | `trustManifestService.ts` (Monotonic epoch logic)| Production Root Anchor insertion | `AUTHORITY_NOT_DEFINED` (Crypto Lead)| CISO | `AIG-PH-04` |
| **12**| **Key Rotation & Revocation** | `DESIGN_ONLY` | `INC4_006_BASELINE_ASSESSMENT.md` | Automated CRL endpoint & Emergency Runbook | `AUTHORITY_NOT_DEFINED` (Sec Ops) | CISO | `AIG-PH-04`, `AIG-PH-14` |

---

## 3. ARCHITECTURAL RELATIONSHIP: POLICY SIGNING VS. SIGNED POLICY DISTRIBUTION

Directive P0.2 Section 9 explicitly requires clarifying the conceptual relationship and boundary between **Policy Signing** and **Signed Policy Distribution**:

```mermaid
flowchart LR
    subgraph S1["Policy Authoring & Signing (AIG-CAP-07 & CAP-15)"]
        Raw["Raw JSON Policy<br/>Rules & Classifiers"] --> Canonical["RFC 8785 Canonicalization<br/>(Deterministic JSON)"]
        Canonical --> Signer["RFC 7515 JWS Signer<br/>(ES256 / Cloud KMS)"]
        Signer --> SignedBundle["Signed Policy Bundle<br/>(JWS Compact Serialization)"]
    end

    subgraph S2["Signed Policy Distribution (AIG-CAP-15)"]
        SignedBundle --> EpochMgr["Trust Manifest Service<br/>(Epoch Monotonicity Guard)"]
        EpochMgr --> DistEndpoint["Distribution API Gateway<br/>(Cache-Control & ETag)"]
        DistEndpoint --> Client["Enterprise Browser Endpoints<br/>(Local Signature Verification)"]
    end
```

### 3.1 Distinct Definitions & Overlap
- **Policy Signing (`AIG-CAP-15` / Cryptographic Primitive):**
  - *Definition:* The static cryptographic operation that transforms plain-text enterprise DLP rules into an immutable, authenticated JSON Web Signature (JWS ES256 per RFC 7515).
  - *Boundary:* Operates solely within the secure backend boundary; requires access to the private signing key or KMS signing API. Produces a tamper-evident cryptographic token.
- **Signed Policy Distribution (`AIG-CAP-15` / Transport & Lifecycle Protocol):**
  - *Definition:* The dynamic networking and caching subsystem responsible for publishing, propagating, and synchronizing signed policy bundles to thousands of enterprise browser extensions.
  - *Boundary:* Operates across the network perimeter; enforces monotonic manifest epochs (`manifestEpoch`), validates client attestation tokens, handles bandwidth optimization, and enforces emergency revocation signals.
- **Overlap & Coupling:**
  - Distribution is functionally dependent on signing; the client extension will reject any distributed policy bundle whose JWS signature does not validate against the local Root Trust Anchor.
  - Signing is useless without distribution; an author cannot enforce policies without an epoch-managed synchronization mechanism.

---

## 4. FORMAL KEY CEREMONY & OPERATIONAL PROTOCOLS

Because key ceremony and custody evidence cannot be inferred from repository source code, the following operational protocols are established as mandatory gates:

### 4.1 Production Key Ceremony Requirements (`AIG-GATE-03`)
1. **Physical / Isolated Virtual Enclave:** Execution inside an audited secure room or dedicated cloud enclave with network isolation.
2. **Dual Custodianship:** Minimum two designated custodians representing distinct organizational entities (e.g. CISO delegate + Principal Security Architect).
3. **Hardware Backing:** Generation directly within a FIPS 140-2 Level 3 validated HSM or Cloud KMS partition. Private key exports must be cryptographically prohibited (`exportable: false`).
4. **Ceremony Documentation:** Uncut video recording, cryptographic sha256 checksums of public anchors, and signed witness attestations.

### 4.2 Key Rotation & Emergency Revocation Runbook
1. **Scheduled Rotation:** Intermediate signing keys rotate every 90 days. Root trust anchors maintain a 3-year lifecycle.
2. **Emergency Revocation Protocol:**
   - In the event of intermediate key exposure, administrators increment the `manifestEpoch` by $+1$ in `TrustManifestService`.
   - The compromised Key ID (`kid`) is appended to the `revokedKeys` array in the trust manifest.
   - Upon next poll (or via push notification), client endpoints immediately invalidate policies signed by the revoked `kid` and fall back to the last known valid bundle or fail-closed state (`UNAVAILABLE`).
