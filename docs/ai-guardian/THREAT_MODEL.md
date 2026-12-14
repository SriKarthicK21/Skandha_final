# SKANDA AI GUARDIAN — Comprehensive Threat Model & Security Architecture

| Field | Value |
|---|---|
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Status | Approved Architectural Design Baseline |
| Scope | Ingestion, Classification, Policy Decision (PDP), Enforcement (PEP), Event Store, Investigator Console, Response Caching, KMS, and Telemetry Connectors |
| Baseline Coverage | Threats T-01 through T-54 (incorporating historical baseline T-01…T-47 plus DLP extensions T-48…T-54) |

---

## 1. Threat Modeling Methodology

Skanda AI Guardian applies the **STRIDE** methodology (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege) evaluated across **trust boundaries (TB)** rather than isolated microservices.

### Severity & Impact Scale
* **Critical:** Cross-tenant data leakage or inference; undetected bulk content capture without consent; fabricated enforcement claims reported to audit/compliance ledgers; key material compromise.
* **High:** Policy evaluation bypass; silent enforcement failure; audit trail forgery; denial of inline gateway decision path.
* **Medium:** Degradation of background classification throughput; misleading monitoring coverage figures; unauthorized access to pseudonymised query metadata.
* **Low:** Cosmetic UI defects; self-limiting client errors without privacy or tenant-isolation impact.

---

## 2. Trust Boundaries Architecture

```
TB-1: Employee Device / Managed Tool ──> [ Authorised Ingestion Gateway ]
                                           │
TB-2: External Integration Webhook ─────> [ Signed Ingestion Receiver ] (HMAC per-tenant)
                                           │
TB-3: Ingestion Pipeline ───────────────> [ Normalisation & In-Memory Classifier ]
                                           │
TB-4: Classification Engine ────────────> [ Policy Decision Point (PDP) ]
                                           │
TB-5: Policy Decision Point ────────────> [ Policy Enforcement Point (PEP) ] (Inline <100ms)
                                           │
TB-6: Enforcement Point ────────────────> [ Minimised Event Store (aig_events) ]
                                           │
TB-7: Minimised Event Store ────────────> [ Investigator Console & UI ] (Purpose-bound)
                                           │
TB-8: Investigator Console ─────────────> [ Unmasking / Reveal / Evidence Export ] (Dual SoD)

Cross-Cutting Boundaries:
TB-X: AI Response Cache & LLM Context Layer (Multi-tenant partition)
TB-K: Enterprise KMS & Secret Management Layer (Zero hardcoded secrets)
```

---

## 3. Comprehensive STRIDE Threat Register (T-01 to T-54)

### 3.1 TB-1: Employee Device / Managed Tool $\rightarrow$ Ingestion Gateway

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-01** | Spoofing | Unmanaged client sends requests claiming an `integrationId` without credentials. | High until built | Critical | Strict per-integration credential verification before body parsing; tenant derived solely from authenticated credential (ADR-004). | `ISO-01`, `SEC-01` |
| **T-02** | Spoofing | Client presents another tenant's valid credential obtained from leaked configuration. | Med | Critical | Credentials strictly scoped to `(tenant_id, integration_id)`. Mismatch between credential tenant and payload claims triggers immediate `403 TENANT_MISMATCH` and audit event. | `ISO-02`, `SEC-02` |
| **T-03** | Tampering | Client manipulates `x-tenant-id` header or body `tenantId` to pollute another tenant's store. | High | Critical | Tenant resolved strictly from verified cryptographic session/JWT (`requestIdentity.ts`). Client-supplied tenant overrides unconditionally rejected. | `ISO-03` |
| **T-04** | Info Disc | User coaching message echoes the detected secret or sensitive PII back to the employee. | Med | High | Coaching messages return rule name, classification category, match count, and masked snippets only. Raw matched text never reflected. | `PRIV-04`, `ENF-06` |
| **T-05** | Elevation | Standard corporate user calls administrative APIs (`policy.manage`, `integration.manage`). | Med | High | RBAC permission enforcement (`ai_guardian.*`) via verified JWT claims; default-deny authorization on all management routes. | `ISO-04` |

### 3.2 TB-2: External Integration $\rightarrow$ Signed Ingestion Pipeline

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-06** | Spoofing | Attacker learns shared webhook secret and forges synthetic telemetry for all tenants (G-08). | Med until built | Critical | Decommission global webhook secrets. Deploy per-tenant, per-integration HMAC signing keys wrapped in KMS (`aig_integration_keys`). | `SEC-03` |
| **T-07** | Spoofing | Signature generated with Tenant B's key presented on request claiming Tenant A. | Med | Critical | Ingestion engine resolves credential record first, verifies HMAC using Tenant A's active keys only. Discrepancy yields `403 TENANT_MISMATCH`. | `SEC-04`, `ISO-05` |
| **T-08** | Repudiation | Integration sends security event, later denies transmission; or operator deletes receipt. | Low | High | Cryptographic idempotency key validation with `UNIQUE(tenant_id, idempotency_key)` and append-only audit ledger entry with payload digest. | `SEC-05` |
| **T-09** | Replay | Attacker intercepts and replays valid signed telemetry to falsify exposure metrics. | High | High | Timestamp validation window ($\pm 300\text{ seconds}$) enforced; HMAC covers `${timestamp}.${idempotencyKey}.${body}`. Replays rejected with `duplicate: true`. | `SEC-06` |
| **T-10** | DoS | High-volume ingestion flood exhausts classification worker queues, starving inline gateway. | Med | High | Strict rate limiting per integration; 256 KB payload cap; segregated queue worker pools for inline vs background events. | `PERF-04` |
| **T-11** | Elevation | Malicious telemetry payload contains prototype pollution or unmapped JSON properties. | Med | High | Strict Zod runtime schema validation; unmapped properties discarded; payload spread operators strictly prohibited. | `SEC-07` |

### 3.3 TB-3: Ingestion Pipeline $\rightarrow$ Normalisation & Classifier

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-12** | Info Disc | Classifier retains full prompt payload "for debugging", leaking secrets into database/logs (G-13). | High until built | Critical | `aig_events` schema contains zero raw payload columns. Content resides in volatile memory only during inspection and is scrubbed immediately. | `PRIV-01`, `PRIV-02` |
| **T-13** | Tampering | Adversary obfuscates sensitive data (Unicode confusables, zero-width chars, base64) to evade detection. | Med | High | Deterministic normalisation pipeline (NFKC canonicalization, zero-width stripping, recursive base64 decoding). | `ACC-07` |
| **T-14** | Repudiation | Classifier rules updated without versioning, rendering historical decisions unexplainable. | Med | Med | Strict versioning of detector sets (`aig_detectors.version`). Every event record persists the exact `detector_set_version` utilized. | `ACC-08` |
| **T-15** | DoS | Regex catastrophic backtracking (ReDoS) locks Node.js event loop across all tenants. | Med | High | ReDoS-safe regex engine (linear time bounds, atomic grouping, timeout budgets of 15ms per pattern execution). | `PERF-05` |
| **T-16** | Elevation | Indirect prompt injection against LLM classifier alters verdict from VIOLATION to BENIGN. | High | High | Deterministic pattern engines are authoritative. LLM classifier is strictly advisory; LLM cannot overturn a deterministic rule match. | `ACC-09`, `SEC-08` |
| **T-17** | Info Disc | Advisory LLM classifier transmits tenant prompt content to unauthorized external AI provider. | High | Critical | LLM inspection default-OFF per tenant; requires explicit DPA agreement and enterprise-controlled endpoint with zero data retention. | `PRIV-05`, `ISO-06` |
| **T-18** | Spoofing | Telemetry attributes traffic to unauthorized `application_id`, corrupting shadow AI registry. | Med | Med | Application IDs validated against tenant's approved/discovered catalog; unknown entities automatically placed in `DISCOVERED_UNCLASSIFIED`. | `ISO-07` |

### 3.4 TB-4: Classification Engine $\rightarrow$ Policy Decision Point (PDP)

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-19** | Tampering | Admin updates active policy rules in-place without versioning, altering live evaluation silently. | Med | High | Immutable policy versions (`aig_policy_versions`). Published versions are frozen. Modifications require new draft and published version ID. | `ENF-08`, `ISO-08` |
| **T-20** | Elevation | Security officer approves their own policy changes, exceptions, or reveal requests. | Med | High | Separation of duties (SoD) enforced in software: approver user ID must differ from requester user ID (`SECOND_PERSON_REQUIRED`). | `ISO-09`, `ENF-09` |
| **T-21** | Info Disc | Attacker uses policy simulation mode as an oracle to probe what secrets trigger detection. | Low | Med | Simulation mode runs strictly against historical stored events, never against arbitrary live input payloads; permission-gated and audited. | `ENF-10` |
| **T-22** | DoS | Identity directory or device attribute lookup fails or hangs during inline policy evaluation. | Med | High | Identity attributes cached with TTL in Redis/memory; policy defines explicit fail-closed behavior on attribute timeout. | `PERF-06` |
| **T-23** | Tampering | Stale employee department or clearance attributes result in incorrect policy evaluation. | Med | Med | Attribute freshness timestamps evaluated; attributes older than configured threshold force evaluation of conservative fallback rules. | `ISO-10` |

### 3.5 TB-5: Policy Decision Point $\rightarrow$ Enforcement Point (Inline Gateway)

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-24** | Spoofing | PEP or client claims enforcement was executed (`CONFIRMED_BLOCKED`) without actual drop. | High | Critical | Enforcement state reported as `CONFIRMED_BLOCKED` only when verified by the controlling PEP's own response status or socket abort. | `ENF-01`, `ENF-02` |
| **T-25** | DoS | Inline decision latency exceeds 150ms budget, degrading user experience and prompting bypass. | Med | High | Latency SLA enforced by hard circuit breaker (100ms timeout); deterministic rules run in memory without network hops. | `PERF-01`, `PERF-02` |
| **T-26** | Tampering | Decision response mutated in transit between PDP and gateway PEP. | Low | High | In-process execution for native gateway; mutual TLS and cryptographically signed decision tokens for remote PEPs. | `SEC-09` |
| **T-27** | Repudiation | Enforcement action executed at gateway but unrecorded in audit ledger. | Med | High | Atomic unit of work writes decision and enforcement state simultaneously; reconciliation worker detects dangling decisions. | `ENF-03` |

### 3.6 TB-X: AI Response Cache & Multi-Tenant Isolation

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-28** | Info Disc | Cross-tenant cache poisoning: Tenant B's prompt matches Tenant A's cached response (G-10, F-11). | High until built | Critical | Cache keys strictly prefixed with `tenant_id`: `hash(tenant_id || policy_version || model || prompt_digest)`. Cross-tenant lookup impossible. | `ISO-11` |
| **T-29** | Tampering | Attacker injects malicious response into cache to influence subsequent queries within tenant. | Med | Critical | Cached entries carry cryptographic integrity HMAC; cache entries evicted on policy change or manual cache purge. | `ISO-12` |
| **T-30** | Info Disc | Cache keys contain plaintext prompt fragments revealing sensitive query topics. | Med | Med | Keys generated from salted SHA-256 hashes of normalised tokens; plaintext prompt text never used in key composition. | `PRIV-06` |
| **T-31** | DoS | Rapid policy version increments invalidate entire cache, causing cache stampede on upstream LLM. | Med | Med | Graceful stale-while-revalidate cache strategy with bounded concurrency per tenant. | `PERF-03` |

### 3.7 TB-6: Enforcement Point $\rightarrow$ Minimised Event Store

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-32** | Info Disc | Multi-tenant SQL injection or missing `tenant_id` WHERE clause exposes other tenant events. | Med | Critical | Mandatory `tenant_id` predicate on all repository queries; PostgreSQL Row-Level Security (RLS); automated negative cross-tenant tests. | `ISO-13`…`ISO-24` |
| **T-33** | Info Disc | Cross-tenant inference via global metric counters or descriptive error messages. | Med | Critical | All metrics calculated strictly per tenant; nonexistent IDs return generic 404; zero cross-tenant summary tables. | `ISO-25` |
| **T-34** | Tampering | Automated retention job deletes active investigation evidence or legal hold records. | Med | High | Legal hold flag (`is_legal_hold = true`) blocks deletion; retention jobs execute per-tenant with auditable deletion counts. | `RET-01`, `RET-02` |
| **T-35** | Info Disc | Retention job fails silently, preserving employee AI interaction data beyond lawful retention. | Med | High | Scheduled retention health monitor alerts if job does not complete within 24 hours; records tagged with expiration timestamps. | `RET-03` |
| **T-36** | DoS | Event write amplification from noisy detectors exhausts disk storage and database IOPS. | Low | Med | Event coalescing for rapid repeated violations; strict event size limits; partitioned monthly tables. | `PERF-07` |

### 3.8 TB-7: Minimised Event Store $\rightarrow$ Investigator Console

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-37** | Elevation | Investigator browses employee AI interactions without legitimate investigation justification. | High | High | Purpose-bound access logging: investigator must supply valid case reference and purpose code; all queries logged to tamper-evident ledger. | `PRIV-07`, `ISO-26` |
| **T-38** | Info Disc | Investigator unmasks employee identity or secret snippet without proper authorization. | Med | High | Unmasking requires formal approval workflow (`ai_guardian.reveal.approve`) with dual authorization and automatic expiration. | `ENF-11`, `ISO-27` |
| **T-39** | Tampering | Rogue administrator modifies or deletes past incident records to conceal security breaches. | Low | High | Append-only event store; updates and deletions strictly prohibited via database triggers and application guards. | `SEC-10` |
| **T-40** | Spoofing | Authenticated user alters URL parameter `?tenantId=victim` to access victim's console. | Med | Critical | URL and query tenant parameters ignored. Tenant context derived exclusively from verified session token. | `ISO-28` |

### 3.9 TB-8: Investigator Console $\rightarrow$ Unmasking & Evidence Export

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-41** | Info Disc | Exported CSV/PDF evidence bundle leaks unmasked PII or credentials outside the tenant. | Med | High | Exports enforce identical redaction rules as UI; all export files watermarked with requesting user ID, tenant ID, and timestamp. | `PRIV-08`, `ISO-29` |
| **T-42** | Repudiation | Accused party disputes authenticity of exported evidence bundle in legal proceeding. | Low | Med | Canonical evidence bundles signed with SHA-256 digest and registered in Skanda DurableAuditLedger. | `SEC-11` |
| **T-43** | Info Disc | Publicly accessible or unauthenticated download URL generated for evidence bundle. | Low | High | Temporary signed download URLs with 5-minute TTL, bound to the authenticated user's session IP and tenant. | `ISO-30` |

### 3.10 TB-K: KMS & Enterprise Secrets Management

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-44** | Info Disc | Attacker derives KMS master key from hardcoded source code literals (G-09). | High today | Critical | Elimination of literal fallback keys; integration with genuine cloud KMS (AWS KMS, GCP KMS, Azure Key Vault); envelope encryption. | `SEC-12` |
| **T-45** | Spoofing | Forged encrypted Data Encryption Key (DEK) accepted by secret manager. | Med | High | AES-256-GCM authenticated encryption with authenticated tags; rejection of unauthenticated ciphertext. | `SEC-13` |
| **T-46** | Elevation | Production instance silently falls back to unencrypted local developer key on KMS failure. | Med | Critical | Production environment fails closed immediately on KMS unavailability (`NODE_ENV=production` panic). | `SEC-14` |
| **T-47** | Repudiation | Key rotation occurs without tracking which key version encrypted historical integration secrets. | Med | Med | Key version ID stored alongside wrapped credentials; two concurrent key versions supported during rotation window. | `SEC-15` |

---

### 3.11 Advanced DLP-Specific Threats (T-48 to T-54)

| ID | STRIDE | Threat Scenario | L | I | Architectural Mitigation | Test Verification ID |
|---|---|---|---|---|---|---|
| **T-48** | Info Disc / Elevation | **Prompt Injection Data Exfiltration:** Malicious prompt or external tool output tricks LLM into exfiltrating sensitive data via Markdown image tags or URLs. | High | Critical | Pre-flight output inspection on gateway responses; URL/image egress sanitization; detection of canary token leakage. | `DLP-01`, `SEC-16` |
| **T-49** | Info Disc | **Blind-Spot Exploitation:** Employee deliberately switches from managed browser to personal unmonitored browser to paste confidential source code. | High | High | Multi-layer posture correlation: detects gaps between IdP logins and SWG traffic; flags unmonitored sessions in coverage dashboard. | `COV-01`, `COV-02` |
| **T-50** | Tampering | **Worker Queue Tampering / Insider Sabotage:** Malicious administrator purges background Kafka/Redis queue to destroy proof of data exfiltration. | Med | High | Enqueue events logged synchronously to append-only audit ledger before worker processing; queue drop alerts. | `SEC-17` |
| **T-51** | Spoofing | **Falsified Readbacks / PEP Spoofing:** Rogue proxy returns fake HTTP 200/block response to Skanda while allowing data through upstream. | Med | High | End-to-end cryptographic challenge-response validation with controlling PEPs; cross-referencing SWG egress logs. | `ENF-04` |
| **T-52** | DoS / Tampering | **Webhook Ingestion Replay Attack:** Attacker replays valid historical telemetry events to flood queues and trigger false incident investigations. | High | High | Distributed Redis nonce cache; strict 300s timestamp window; database-level uniqueness constraint on idempotency keys. | `SEC-18` |
| **T-53** | Info Disc | **Fragmented Prompt Exfiltration:** Employee splits sensitive document or database dump into 20 small conversational turns to stay under token limits. | High | High | Multi-turn conversational session windowing; rolling semantic and token threshold accumulation across prompt history. | `DLP-02` |
| **T-54** | Repudiation | **Compliance Reporting Fraud:** Operator manipulates employee directory denominators to report 100% monitored coverage when blind spots exist. | Med | Critical | Directory baseline reconciliation: denominator tied immutably to IdP active user count; discrepancies surfaced as audit findings. | `COV-03` |

---

## 4. Threat-to-Test Traceability Matrix

Every threat scenario T-01 through T-54 maps to an automated or architectural verification gate in the AI Guardian test plan:

```
[ T-01..T-05 ] ──> ISO-01..ISO-04, SEC-01..SEC-02, PRIV-04, ENF-06
[ T-06..T-11 ] ──> SEC-03..SEC-07, ISO-05, PERF-04
[ T-12..T-18 ] ──> PRIV-01..PRIV-05, ACC-07..ACC-09, PERF-05, ISO-06..ISO-07, SEC-08
[ T-19..T-23 ] ──> ENF-08..ENF-10, ISO-08..ISO-10, PERF-06
[ T-24..T-27 ] ──> ENF-01..ENF-03, PERF-01..PERF-02, SEC-09
[ T-28..T-31 ] ──> ISO-11..ISO-12, PRIV-06, PERF-03
[ T-32..T-36 ] ──> ISO-13..ISO-25, RET-01..RET-03, PERF-07
[ T-37..T-40 ] ──> PRIV-07, ENF-11, ISO-26..ISO-28, SEC-10
[ T-41..T-43 ] ──> PRIV-08, SEC-11, ISO-29..ISO-30
[ T-44..T-47 ] ──> SEC-12..SEC-15
[ T-48..T-54 ] ──> DLP-01..DLP-02, COV-01..COV-03, SEC-16..SEC-18, ENF-04
```
