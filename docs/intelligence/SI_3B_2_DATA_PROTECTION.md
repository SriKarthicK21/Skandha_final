# SKANDA INTELLIGENCE — STAGE SI-3B-2: OUTBOUND DATA PROTECTION SPECIFICATION
**Document Reference:** SKD-INTEL-SI-3B-2-DATA-PROT  
**Classification:** RESTRICTED — DATA SOVEREIGNTY & PRIVACY POLICY  
**Version:** 1.0.0  
**Effective Date:** 2026-11-18  
**Author:** Data Governance Architect, CISO, AI Security Architect  

---

## 1. Executive Summary

This document specifies the technical architecture and enforcement mechanics of the **Skanda Outbound Data Protection Pipeline** (`server/services/ai/gateway/OutboundDataProtection.ts`). Every external model request must execute through an 8-step, fail-closed verification pipeline before transmission.

---

## 2. Immutable Data Classification Hierarchy

Four sensitivity tiers are statically enforced across the platform:
1. **`PUBLIC`:** Regulatory standard requirements, public statutory laws (MAS Notice 644, ISO clause texts), general framework metadata.
2. **`INTERNAL`:** Anonymized control titles, standard policy templates, system status indicators.
3. **`CONFIDENTIAL`:** Organization-specific control descriptions, risk register items, audit non-conformities, CAPA remediation notes.
4. **`RESTRICTED`:** Raw evidence attachments, employee PII, credentials, private keys, privileged legal communications.

### The Fail-Closed Default Deny Rule
Data sensitivity is **never inferred by LLM judgment**. Any record, prompt chunk, or tool result lacking an explicit classification label is classified as **`RESTRICTED` (Fail Closed)**. All `RESTRICTED` content is blocked from leaving the platform.

---

## 3. The 8-Step Pre-Transmission Security Pipeline

```
[1. Verify RequestContext (Tenant/User/Role)]
             │
             ▼
[2. Establish Data Classification (Default: RESTRICTED)]
             │
             ▼
[3. Check Provider & Model Approval for Classification]
             │
             ▼
[4. Apply Field-Level Minimisation Allowlists]
             │
             ▼
[5. Run Mathematical Sensitive Data Detectors]
             │
             ▼
[6. Apply Irreversible Masking ([REDACTED_*])]
             │
             ▼
[7. Pre-Call Cryptographic Audit Write (cm_audit_log)]
             │
             ▼
[8. Authorize Outbound Transmission]
```

### Detailed Pipeline Controls:
1. **Context & Tenant Verification:** Asserts cryptographic token claims. Rejects any attempt to pass unauthenticated or client-spoofed identities.
2. **Classification Enforcement:** Rejects `RESTRICTED` data outright with `403 DATA_CLASSIFICATION_BLOCKED`.
3. **Model Eligibility:** Verifies whether the target model entry in `ModelRegistry` lists the source classification in its `approvedClassifications`.
4. **Minimization Allowlist:** Drops internal record keys, tenant identifiers, and internal surrogate IDs.
5. **Sensitive Data Detection:**
   - **Private Keys:** Hard block (`403 SENSITIVE_DATA_DETECTED`).
   - **Credit / Debit Cards:** Detects 13-19 digit sequences and evaluates the **Luhn Algorithm**. Valid cards are irreversibly masked to `[REDACTED_CARD_NUMBER]`.
   - **Indian Aadhaar:** Detects 12-digit numbers and evaluates the **Verhoeff Checksum Algorithm**. Valid numbers are masked to `[REDACTED_AADHAAR]`.
   - **Indian PAN:** Evaluates format `^[A-Z]{5}[0-9]{4}[A-Z]$` and masks to `[REDACTED_PAN]`.
   - **API Keys & Credentials:** Masks to `[REDACTED_API_KEY]`.
   - **Emails:** Masks to `[REDACTED_EMAIL]`.
6. **Canary Leakage Verification:** Verifies that internal `tenantId` and `userId` do not appear anywhere in the final serialized payload.
7. **Pre-Call Audit Write:** Generates an immutable `TransmissionAuditRecord` (correlation ID, tenant ID, user ID, model, classification, payload hash, detector hit counts, decision) and persists it to the audit ledger. **Fail Closed:** If this database write fails, the outbound call is blocked.
8. **Authorization:** Dispatches payload to transport seam.
