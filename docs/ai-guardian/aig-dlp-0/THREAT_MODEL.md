# SKANDA AI GUARDIAN — Comprehensive Threat Model (THR-46 to THR-60)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-12 |
| Title | Threat Model: STRIDE Security & LINDDUN Privacy Threat Register (Extension beyond T-45) |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Application Security Architect, Privacy Engineering Lead |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Threat Intelligence Assessment |
| Sources of Truth | Historical Threats T-01..T-45 (`docs/ai-guardian/04-threat-model.md`), STRIDE & LINDDUN Frameworks |

---

## Executive Summary
This threat model extends Skanda's foundational threat register (T-01 through T-45) with fifteen advanced security and privacy threat scenarios (`THR-46` through `THR-60`, continuing sequentially from T-45 without collisions). Integrating the **STRIDE** security methodology with the **LINDDUN** privacy framework (Linkability, Identifiability, Non-repudiation, Detecting, Data Disclosure, Unawareness, Non-compliance), this register analyses attack vectors across customer-facing AI gateways, multi-tenant caching layers, external telemetry webhooks, and administrative investigation consoles. Every scenario articulates targeted assets, trust boundaries, attacker profiles, potential impacts, existing controls, proposed mitigations, and explicit phase traceability.

---

## 1. Unified Threat Register (THR-46 to THR-60 / T-46 to T-60)

| Threat ID (STRIDE / LINDDUN) | Asset Targeted | Trust Boundary | Attacker Profile | Threat Description & Attack Vector | Impact Level | Existing Controls | Proposed Architectural Mitigation | Target Phase |
|---|---|---|---|---|:---:|---|---|:---:|
| **THR-46** / T-46<br>*(Elevation / Non-compliance)* | Employee Identity / PII | TB-7 (Console) | Malicious Insider (Rogue Investigator) | Investigator abuses unmasking console to track an executive or employee's AI interactions without a legitimate investigation case. | High | Role `ai_guardian.reveal` in RBAC registry | Require mandatory case reference, purpose code, and dual-custody approval from DPO (`SECOND_PERSON_REQUIRED`). | AIG-DLP-5 |
| **THR-47** / T-47<br>*(Spoofing / Linkability)* | Webhook Telemetry & Event Store | TB-2 (Ingestion) | External Adversary / Compromised Vendor | Attacker obtains leaked integration API key and injects forged telemetry claiming another tenant's identity (`[FIND-006]`). | Critical | Global HMAC secret in `ZtnaSecurityEventPipeline.ts` | Decommission shared secret. Deploy per-tenant, per-integration KMS-wrapped keys (`aig_integration_keys`). | AIG-DLP-2 |
| **THR-48** / T-48<br>*(Data Disclosure / Interception)* | AI Responses & Prompt Metadata | TB-X (Cache) | Tenant B Authenticated User | Cross-tenant cache poisoning: Tenant B submits an identical prompt and receives Tenant A's cached response containing confidential data (`[FIND-008]`). | Critical | Cache key hashes prompt text without tenant prefix | Strict multi-tenant cache keys: `hash(tenant_id \|\| policy_version \|\| model \|\| prompt_digest)`. | AIG-DLP-4 |
| **THR-49** / T-49<br>*(Tampering / Non-compliance)* | Compliance Metrics & Posture | TB-2 (Ingestion) | Malicious Operator / Replay Attacker | Attacker intercepts and replays valid signed telemetry events from past months to artificially inflate monitoring or exposure counts. | High | Idempotency key field in migration 007 | Timestamp validation window ($\pm 300\text{ s}$) enforced; distributed Redis nonce cache; `UNIQUE(tenant_id, idempotency_key)`. | AIG-DLP-2 |
| **THR-50** / T-50<br>*(Elevation / Data Disclosure)* | Enterprise Customer Secrets | TB-5 (Gateway PEP) | External Attacker / Prompt Injector | Indirect prompt injection in ingested web content or model output tricks LLM into exfiltrating corporate secrets via markdown images or tool calls. | Critical | Outbound redaction helper in `server.ts` | Pre-flight and post-flight gateway inspection; sanitization of outgoing URLs and markdown images; canary token traps. | AIG-DLP-4 |
| **THR-51** / T-51<br>*(Denial of Service)* | File Inspection Worker Queue | TB-3 (Parser) | Malicious Employee / Insider | Employee uploads a zip bomb or hostile compressed file to an AI prompt, causing parser memory exhaustion or ReDoS. | High | 256 KB general payload cap | 10 MB strict file cap; maximum uncompressed size 50 MB; 10:1 expansion ratio ceiling; 15ms regex timeout. | AIG-DLP-2 |
| **THR-52** / T-52<br>*(Tampering / Repudiation)* | Third-Party Vendor API Feeds | TB-2 (Ingestion) | Man-in-the-Middle / Compromised SaaS | Vendor API endpoint compromised; feeds fabricated DLP verdicts to Skanda to conceal ongoing exfiltration. | High | TLS certificate verification | Dual-layer correlation: cross-reference SaaS alerts with Layer 2 SWG egress bytes and Layer 3 process logs. | AIG-DLP-3 |
| **THR-53** / T-53<br>*(Data Disclosure / Non-repudiation)* | Evidence Vault Artifacts | TB-8 (Evidence Hub) | Privileged Cloud Administrator | Rogue admin attempts to download or tamper with historical policy simulation reports or coverage attestations. | High | `SecureEvidenceService` SHA-256 digests | Canonical evidence artifacts sealed with Merkle root in `DurableAuditLedger`; signed temporary download URLs (5m TTL). | AIG-DLP-1 |
| **THR-54** / T-54<br>*(Unawareness / Detecting)* | Employee Workplace Privacy | TB-7 (Console) | HR / Corporate Management | **Purpose Creep toward HR Surveillance:** Management repurposes AI DLP tooling to measure employee productivity, typing speed, or work hours. | High | Role-based access control | Purpose-bound query protocol; aggregation of activity into broad buckets; strict prohibition of productivity metrics in UI. | AIG-DLP-5 |
| **THR-55** / T-55<br>*(Non-compliance / Harm)* | Employee Professional Reputation | TB-5 (Gateway PEP) | Negligent Classifier Tuning | **False Positive Disruption:** False positive DLP block falsely accuses an employee of corporate espionage, causing disciplinary action or distress. | Medium | Tri-state evaluation engine | High precision quality gates ($\ge 98\%$ on blocking rules); analyst verification required before high-severity disciplinary escalation. | AIG-DLP-2 |
| **THR-56** / T-56<br>*(Denial of Service)* | Inline AI Gateway PEP | TB-5 (Gateway PEP) | High-Volume Telemetry Flood | Massive flood of prompt requests exhausts Node.js event loop, starving inline AI gateway decision path. | High | Single process in development | Hard 100ms p95 decision budget; 200ms circuit breaker timeout; segregated worker pools for inline vs background events. | AIG-DLP-4 |
| **THR-57** / T-57<br>*(Elevation / Data Disclosure)* | Customer-Facing AI Gateway | TB-5 (Gateway PEP) | External Client / API Developer | Customer-facing AI Gateway proxy is abused as an open proxy to access arbitrary internal microservices. | Critical | Route matching in `server.ts` | Strict destination URL allowlist restricted exclusively to registered enterprise LLM endpoints; private IP ranges blocked. | AIG-DLP-4 |
| **THR-58** / T-58<br>*(Data Disclosure / Linkability)* | Pseudonymisation Salt | TB-K (KMS) | Malicious Database Administrator | Database admin steals `aig_events` table and attempts to re-identify employee email addresses via offline dictionary attack. | Critical | Salt in memory | Salts generated per tenant with 256-bit entropy; stored in KMS; never persisted in database tables or logs. | AIG-DLP-2 |
| **THR-59** / T-59<br>*(Tampering / Spoofing)* | PEP Readback Confirmation | TB-5 (Gateway PEP) | Malicious Intermediary Proxy | Rogue network intermediary intercepts block request and replies with fake `CONFIRMED_BLOCKED` while forwarding payload upstream. | High | ZTNA enforcement state machine | Challenge-response cryptographic token verification with controlling PEP; cross-referencing SWG egress logs. | AIG-DLP-4 |
| **THR-60** / T-60<br>*(Data Disclosure / Non-compliance)* | Historical Prompt Payloads | TB-6 (Event Store) | Platform Infrastructure Intruder | Intruder breaches Skanda database and extracts historical employee prompts containing secrets (`[FIND-005]`). | Critical | SQLite rawPayloadPreserved flag | Minimised `aig_events` schema contains **zero raw payload columns**. Content exists in volatile memory only and is wiped immediately. | AIG-DLP-1 |

---

## 2. Threat-to-Phase Implementation Traceability Matrix

| Implementation Phase | Threat IDs Mitigated by Phase Architecture & Tests | Primary Security Controls Delivered |
|---|---|---|
| **Phase AIG-DLP-1**<br>*(Schema & KMS Integration)* | `THR-47`, `THR-53`, `THR-58`, `THR-60` | Schema-isolated tables, zero raw payload schema, cloud KMS envelope encryption, Merkle audit ledger integration. |
| **Phase AIG-DLP-2**<br>*(Classifier & Ingestion Pipeline)* | `THR-47`, `THR-49`, `THR-51`, `THR-55`, `THR-58` | In-memory deterministic detectors, ReDoS-safe regex, 8-country checksum validators, per-tenant HMAC webhooks. |
| **Phase AIG-DLP-3**<br>*(Policy Decision Point & Coverage)* | `THR-52` | Tri-state policy evaluation, deny-by-default, most-restrictive-wins conflict resolution, multi-layer coverage engine. |
| **Phase AIG-DLP-4**<br>*(Gateway PEP & Readback Protocol)* | `THR-48`, `THR-50`, `THR-56`, `THR-57`, `THR-59` | Synchronous pre-flight inspection hook in `server.ts`, multi-tenant cache keys, open proxy prevention, PEP readbacks. |
| **Phase AIG-DLP-5**<br>*(Investigator Console & Privacy)* | `THR-46`, `THR-54` | Dual-custody unmasking workflow, purpose-bound investigation logging, works council compliance controls. |
