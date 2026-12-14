# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# TELEMETRY SCHEMA V2: SECURITY & PRIVACY-BY-DESIGN ARCHITECTURE ASSESSMENT

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-001` (Sections 6, 11, 16.5)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T11:15:00.000Z`
- **Assessor Working Personas:** Principal Application Security Architect, Data Privacy Officer (DPO) Advisor, Enterprise Cryptographer *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Core Design Principles:** Zero Trust Architecture, Privacy-by-Design, Secure-by-Design, Fail-Closed Ingestion

---

## 1. Threat Model & Trust Boundaries

The telemetry architecture operates across five distinct security domains separated by explicit trust boundaries. Each boundary enforces verification and assumes potential compromise of preceding stages.

```
[ Domain 1: Untrusted Web DOM / AI Interface ]
                     |
       === TRUST BOUNDARY 1: Content Script Isolation ===
                     |
[ Domain 2: Local Extension Sandbox (Background SW) ]
                     |
       === TRUST BOUNDARY 2: Network Transport (TLS 1.3 + Sig) ===
                     |
[ Domain 3: Enterprise Telemetry Gateway & Middleware ]
                     |
       === TRUST BOUNDARY 3: Process / Isolation Boundary ===
                     |
[ Domain 4: Ingestion Pipeline & Persistence Engine ]
                     |
       === TRUST BOUNDARY 4: Storage & Data Encryption Boundary ===
                     |
[ Domain 5: Read-Only RTM Analytics & Dashboard Services ]
```

### 1.1 Detailed Trust Boundary Enforcements

| Boundary | Interfacing Components | Threat Vector Addressed | Mandatory Security Enforcement |
|:---|:---|:---|:---|
| **Boundary 1** | Web DOM $\rightarrow$ Content Script | Malicious web scripts attempting to tamper with extension DOM listeners or inspect DLP regexes. | Isolated world execution, immutable shadow DOM injection, zero DOM access to extension private memory. |
| **Boundary 2** | Extension SW $\rightarrow$ Backend Gateway | Adversary sniffing or injecting forged telemetry batches over network. | Mutual TLS / TLS 1.3 transport, ECDSA request signing (`X-Device-Signature`), monotonic timestamps. |
| **Boundary 3** | Gateway $\rightarrow$ Ingestion Pipeline | Spoofed tenant identities, oversized payloads, malformed JSON fuzzing. | Server-side tenant derivation from token, 256 KB hard stream cap, strict schema validation. |
| **Boundary 4** | Ingestion $\rightarrow$ Persistence DB | SQL injection, cross-tenant data contamination, schema corruption. | Parameterized prepared statements only, foreign key integrity, row-level tenant partitioning. |
| **Boundary 5** | Stored Telemetry $\rightarrow$ RTM Queries | Unauthorized tenant data access, analytical data leakage. | Tenant-scoped database queries (`tenantScope.ts`), exclusion of employee-attributable identity fields. |

---

## 2. Privacy-by-Design Boundary: Exclusion of Class A Data

Under the Skanda AI Guardian Privacy Charter, **Class A Data is strictly forbidden from escaping the local browser boundary**. Class A content must never enter telemetry persistence, memory queues, debug logs, error responses, or audit trails.

### 2.1 Complete Class A Exclusion Audit

| Prohibited Data Class | Definition & Examples | Boundary Enforcement Mechanism | Residual Risk & Attestation |
|:---|:---|:---|:---|
| **User Prompts / Inputs** | Raw text entered into ChatGPT, Claude, Gemini, Copilot. | Sanitized locally; replaced with detector match counts and policy IDs. | **ZERO EXPOSURE** `[CODE_VERIFIED]` |
| **AI Responses / Outputs** | Generated text, code completions, analysis from LLMs. | Inspected in local browser memory; discarded immediately after rule evaluation. | **ZERO EXPOSURE** `[CODE_VERIFIED]` |
| **Matched DLP Substrings** | Credit card numbers, SSNs, API keys, patient names. | Only the detector class (e.g. `CREDIT_CARD`) and integer match count are transmitted. | **ZERO EXPOSURE** `[CODE_VERIFIED]` |
| **Document / File Contents** | Text extracted from PDF, DOCX, CSV attachments. | Local in-browser parsing only; content never serialized into telemetry JSON. | **ZERO EXPOSURE** `[CODE_VERIFIED]` |
| **File Names / Paths** | `payroll_2026.xlsx`, `customer_ssn_export.csv`. | Omitted from wire contract. Only generic file type and size buckets allowed. | **ZERO EXPOSURE** `[CODE_VERIFIED]` |
| **Text Offsets & Excerpts** | Character start/end positions, surrounding sentence context. | Prohibited on wire. No offset or excerpt fields exist in Schema v2. | **ZERO EXPOSURE** `[CODE_VERIFIED]` |
| **Employee Identity** | Username, email, employee ID, workstation hostname. | **Omitted from wire contract.** Ingestion uses anonymous `device_id` only. | **ZERO EXPOSURE** `[CODE_VERIFIED]` |

### 2.2 Unknown-Field Handling (`SG-D-04`)
In accordance with Decision `SG-D-04`, if an incoming telemetry event contains properties not explicitly enumerated in the Schema v2 positive allowlist:
1. **Rejection Policy:** The individual event is rejected with validation code `ILLEGAL_FIELD_PRESENT`.
2. **Anti-Reflection Rule:** The server **never reflects the unknown property name or its value** in error responses, console logs, or audit records. Because unknown property names can be maliciously chosen to carry exfiltrated Class A data or attack strings, they are completely suppressed.

### 2.3 Linkable Identifiers & GDPR Compliance (`SG-D-06`)
The `device_id` field transmitted in telemetry is a software/hardware-bound pseudonymous identifier. Under GDPR (Recital 26) and privacy regulations, a pseudonymous device identifier remains **linkable personal data** if an enterprise maintains a separate device-to-user asset management registry.
- *Privacy Obligation:* Enterprise administrators must configure telemetry retention periods (`SG-D-06`) in alignment with corporate data privacy notices.
- *Default Retention Recommendation:* 90 days for operational telemetry; 365 days for immutable compliance enforcement summaries.

---

## 3. Cryptographic Device Authentication & Attribution

The ingestion architecture establishes cryptographic provenance for every submitted event without trusting client-side assertions.

```
Client (Extension)                       Server (Ingestion Gateway)
       |                                             |
[1] Signs payload hash with                       |
    private key (ECDSA P-256)                        |
       |                                             |
[2] Submits HTTP POST -----------------------------> |
    Headers: Bearer Token, Signature, Timestamp      |
                                                     |
                                            [3] Validates Bearer Token &
                                                extracts enrolled device_id
                                                     |
                                            [4] Resolves authoritative
                                                tenant_id from aig_devices
                                                     |
                                            [5] Verifies ECDSA signature
                                                using registered public key
                                                     |
                                            [6] Enforces timestamp skew
                                                window (+/- 300 seconds)
                                                     |
                                            [7] Binds context:
                                                req.deviceContext = {
                                                  tenant_id: authoritative_id,
                                                  device_id: authoritative_id
                                                }
```

### 3.1 Attribution Findings & Invariants
1. **Zero Client Tenant Spoofing:** The server completely ignores any `tenant_id` provided in the JSON body or headers. The tenant ID is bound strictly from the authenticated database record associated with the validated device public key `[CODE_VERIFIED]`.
2. **Revocation Enforcement:** If a device record in `aig_devices` is marked `REVOKED` or `SUSPENDED`, or if the associated tenant is inactive, `deviceAuthMiddleware.ts` immediately terminates the request with HTTP `403 Forbidden`.
3. **Attribution Idempotency:** Because tenant and device associations are determined by server-side authoritative lookup, repeated submissions of the same batch yield identical, tamper-proof attribution.

---

## 4. The Two Fundamental Failure Rules

The Skanda AI Guardian architecture enforces two non-negotiable failure rules to guarantee that neither security nor enterprise operations are ever compromised.

### Rule 1: Ingestion Fails Closed
*Under no circumstances is unvalidated, unauthenticated, malformed, or suspicious data committed to persistent telemetry storage.*
- If database locks occur, transactions are rolled back.
- If payload validation fails, the event is rejected.
- If the capability lock (`LIVE_TELEMETRY_INGESTION`) is engaged, incoming telemetry returns HTTP 503 and zero bytes are persisted.

### Rule 2: Telemetry Failure Never Alters Local Enforcement
*A failure in the telemetry pipeline—whether due to network partition, server downtime, gateway 5xx errors, rate limiting, or local queue drops—must NEVER impair, bypass, or alter the browser extension's local DLP inspection and enforcement decisions.*
- If the backend is completely unreachable, the browser extension continues enforcing local `BLOCK`, `REDACT`, and `WARN` rules with 100% fidelity.
- Local enforcement operates autonomously in memory at the browser boundary.
- Telemetry drop events are recorded locally and reported as operational health signals once connectivity is restored.
- **Reporting Invariant:** An offline device is presented in management consoles as **"Not reporting since <timestamp>"**, never as "Protected" or "Compliant".
