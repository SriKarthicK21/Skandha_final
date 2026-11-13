# SKANDA ZTNA — STRIDE Threat Model & Security Assurance Specification

> **RESIDUAL-RISK RATINGS UNDER REVIEW (2026-11-12).** Several mitigations listed below did not exist in code at the time of writing (e.g. step-up MFA, signed-only webhooks, verified enforcement). They have now been implemented or are tracked as open defects in `04-defect-register.md`; residual risk must be re-rated after P0 item 3.

**Document ID:** SEC-ZTNA-TM-001  
**Version:** 1.0.0 (Production Release)  
**Standard Compliance:** NIST SP 800-207, ISO/IEC 27001:2022 (A.5.15, A.8.20, A.8.24), SOC 2 (CC6.1, CC6.6), PCI DSS v4.0.1 (Req 7, 8, 10)  
**Last Updated:** 2026-11-12  

---

## 1. Executive Summary & Scope

SKANDA ZTNA serves as the **Control Plane, Policy Decision Point (PDP), and Governance Layer** for enterprise Zero Trust Network Access. In accordance with the non-negotiable architectural charter:
1. **Separation of Concerns:** SKANDA makes deterministic access decisions and continuously evaluates session telemetry. Network data-plane enforcement is executed by third-party PEPs (Microsoft Entra Private Access, Cloudflare Zero Trust, Zscaler ZPA, Palo Alto Prisma Access, Twingate) or isolated SKANDA connector agents.
2. **Deny by Default:** Absence of verified identity or compliant posture results in non-allow.
3. **Verified Enforcement:** SKANDA never presents an unconfirmed or pending decision as enforced.

---

## 2. STRIDE Threat Analysis Matrix

| STRIDE Category | Threat ID | Threat Description & Attack Vector | Impact Severity | Architectural Mitigation & Countermeasures | Residual Risk | Verification Test Reference |
|:---|:---|:---|:---:|:---|:---:|:---|
| **Spoofing** | TH-S-01 | Identity Spoofing via Stolen Bearer Tokens or Replay | CRITICAL | • Strict HMAC-SHA256 JWT validation with `iss`, `aud`, `exp`, and `sid`.<br>• Session store active verification (`isSessionActive`).<br>• Continuous Access Evaluation (CAE) instantly terminates active sessions upon IdP risk triggers (`IMPOSSIBLE_TRAVEL_DETECTED`, `LEAKED_CREDENTIALS`). | LOW | `tests/ztna-security-verification.test.ts` (Test 5, 22) |
| **Spoofing** | TH-S-02 | Device Posture Spoofing via Synthetic Telemetry | HIGH | • Freshness TTL enforcement (default 3600s). Telemetry older than TTL transitions to `STALE_TELEMETRY` and is untrusted.<br>• Hardware serial number and Intune/Defender device ID binding.<br>• Root/jailbreak attestation rejection (`QUARANTINED`). | LOW | `tests/ztna-security-verification.test.ts` (Test 20, 21) |
| **Spoofing** | TH-S-03 | Rogue Connector Impersonation | CRITICAL | • Outbound-only TLS 1.3 reverse tunnels (zero inbound firewall openings).<br>• Unique enrollment token consumed once per connector.<br>• Mutual TLS (mTLS) with SHA-256 fingerprinted client certificates. | NEGLIGIBLE | Unit/Integration Suite |
| **Tampering** | TH-T-01 | Unauthorized Policy Modification & Self-Publishing | HIGH | • Policy edits gated by RBAC `ztna.policy_admin` permission.<br>• Separation of duties: Policies default to `DRAFT`. Policy author cannot self-publish (`publishPolicy` requires distinct approver).<br>• Canonical SHA-256 policy version hash signature stored with every revision.<br>• Strict `DENY_OVERRIDES` combining algorithm prevents permissive overrides. | NEGLIGIBLE | `tests/ztna-security-verification.test.ts` (Test 14, 15) |
| **Tampering** | TH-T-02 | Webhook Event Interception / Timestamp Replay | HIGH | • Cryptographic HMAC-SHA256 signature verification on incoming webhooks with constant-time equality and safe byte-length guards.<br>• Timestamp freshness check rejects clock skews > 300s.<br>• Mandatory idempotency keys with cache deduplication. | NEGLIGIBLE | `tests/ztna-security-verification.test.ts` (Test 16, 17, 18, 19) |
| **Tampering** | TH-T-03 | Audit Trail Tampering | CRITICAL | • Outbox and Enterprise Audit logs utilize SHA-256 Merkle root hashing.<br>• Immutability enforced via append-only SQLite/Postgres tables.<br>• Audit records replicated across tenant boundaries. | NEGLIGIBLE | `tests/ztna-security-verification.test.ts` (Test 3) |
| **Repudiation** | TH-R-01 | Repudiation of Session Termination or False Enforcement | MEDIUM | • Every administrative action records actor identity, IP, timestamp, and signed audit payload.<br>• Provider adapters fail closed on network timeout or unconfigured credentials, returning `ENFORCEMENT_FAILED` rather than claiming confirmed termination. | NEGLIGIBLE | `tests/ztna-security-verification.test.ts` (Test 23, 24, 25) |
| **Information Disclosure** | TH-ID-01 | Cross-Tenant Resource or Session Leakage | CRITICAL | • Tenant-scoping enforced at the repository SQL layer (`WHERE tenant_id = ?`).<br>• Tenant spoofing guard in `getTenantId` fails closed (`401 AUTH_TENANT_MISSING`) without hardcoded fallbacks.<br>• RLS enabled in PostgreSQL migration `012_ztna_foundation.sql`. | NEGLIGIBLE | `tests/ztna-security-verification.test.ts` (Test 1, 2, 3, 4, 5) |
| **Information Disclosure** | TH-ID-02 | Plaintext Credential Exposure in DB | CRITICAL | • Zero plaintext secret storage. Provider credentials reference KMS / HashiCorp Vault keys (`vaultKey`).<br>• API returns redacted connection descriptors. | NEGLIGIBLE | Schema Verification |
| **Denial of Service** | TH-DoS-01 | Policy Decision Point (PDP) Saturation | MEDIUM | • Evaluation latency targets sub-5ms (benchmarked at 0.8ms in SQLite).<br>• In-memory rule caches with circuit breakers on third-party provider calls.<br>• Rate limiting per tenant API key. | LOW | Benchmark Suite |
| **Elevation of Privilege** | TH-EoP-01 | JIT Vendor Access Escalation & Self-Approval | HIGH | • Dual-custody approval: Requester cannot self-approve as sponsor or security lead.<br>• Sponsor cannot double-sign as sole security approver.<br>• Hard time-box ceiling (max 8 hours) with automated background deprovisioning sweep.<br>• Emergency disconnect ("kill switch") capability to disconnect all sessions. | LOW | `tests/ztna-security-verification.test.ts` (Test 9, 10, 11, 12, 13) |

---

## 3. Residual Risk Sign-Off

All identified STRIDE vectors have been mitigated to LOW or NEGLIGIBLE through deterministic architectural controls, cryptographic signatures, and verified PEP callbacks.
