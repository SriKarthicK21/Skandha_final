# SKANDA AI GUARDIAN — Capability Registry Design & Verification Schema

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-05 |
| Title | AI Guardian Capability Registry Schema, Truth Verification & Consumption Model |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Principal Software Architect, Frontend Architecture Lead |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Data Schema & API Contract |
| Sources of Truth | ISO 42001 Master Data, Truth Model Specifications, UI Design System |

---

## Executive Summary
This specification defines the schema, storage, and consumption contracts for the **Skanda Capability Registry** (`aig_capabilities`). The registry serves as the authoritative single source of truth regarding the operational maturity, testing status, and verification evidence of all 24 AI Guardian capabilities (`CAP-01` to `CAP-24`). Designed to completely eliminate fabricated UI claims, the registry enforces strict status vocabularies, links every active capability to verifiable automated test IDs, and exposes authenticated API endpoints that dynamically dictate frontend workspace states (disabling mock controls and displaying verified badges only when backed by cryptographic evidence).

---

## 1. Capability Registry Relational Schema Design

```sql
CREATE TABLE IF NOT EXISTS aig_capabilities (
    capability_id VARCHAR(64) PRIMARY KEY, -- e.g. 'CAP-01', 'CAP-08'
    canonical_name VARCHAR(255) NOT NULL,
    category VARCHAR(64) NOT NULL, -- 'DISCOVERY' | 'DETECTION' | 'POLICY' | 'ENFORCEMENT' | 'GOVERNANCE'
    description TEXT NOT NULL,
    implementation_status VARCHAR(64) NOT NULL,
    -- 'Implemented and verified' | 'Implemented, not fully verified' | 'Partially implemented' | 'Not implemented' | 'Blocked by external dependency'
    live_tested BOOLEAN NOT NULL DEFAULT FALSE,
    verification_evidence_type VARCHAR(64) NOT NULL, -- 'UNIT_TEST' | 'INTEGRATION_TEST' | 'VENDOR_DOC_ONLY' | 'MANUAL_AUDIT'
    verification_evidence_ref TEXT NOT NULL, -- File path, test ID, or commit hash
    last_verified_at TIMESTAMP WITH TIME ZONE,
    verified_by_role VARCHAR(128) NOT NULL,
    is_customer_visible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

---

## 2. API Contract & Consumption Model

### 2.1 Capability Status API
* **Endpoint:** `GET /api/v1/ai-guardian/capabilities`
* **Access Control:** Authenticated tenant session (`ai_guardian.read`)
* **Response Schema:**
```json
{
  "capabilities": [
    {
      "capabilityId": "CAP-08",
      "canonicalName": "In-Memory Sensitive Classifier",
      "category": "DETECTION",
      "implementationStatus": "Not implemented",
      "liveTested": false,
      "verificationEvidenceType": "UNIT_TEST",
      "verificationEvidenceRef": "tests/ai-guardian/fixtures/corpus/",
      "lastVerifiedAt": null,
      "verifiedByRole": "Principal Enterprise Architect",
      "isAvailableInTenant": false,
      "unavailabilityReason": "Gated by Phase AIG-DLP-2 Implementation"
    }
  ],
  "evaluatedAt": "2026-11-18T14:40:00Z"
}
```

---

## 3. UI Consumption & State Control Invariants

1. **Zero Mock Presentation:** The UI shell (`src/components/`) inspects `implementationStatus` for every capability before rendering action buttons or metrics.
2. **Dynamic Badging:**
   * `Implemented and verified` $\rightarrow$ Displays green `VERIFIED` pill with clickable link to test evidence.
   * `Implemented, not fully verified` $\rightarrow$ Displays yellow `PARTIAL` badge with disclaimer.
   * `Not implemented` $\rightarrow$ Grayed-out workspace card with `PENDING PHASE IMPLEMENTATION` notice; all action toggles disabled.
3. **Suppression of Synthetic Counters:** If `liveTested === false`, all real-time counter widgets display `--` or `No Telemetry Active` rather than simulated integers.
