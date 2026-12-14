# SKANDA ENTERPRISE GRC PLATFORM
## LIVE MONITORING & CONTINUOUS COMPLIANCE
### LMR-003: CANONICAL EVENT CONTRACT & THREE-WAY TELEMETRY MAPPING

**Document Reference:** SKANDA-LMR-003-CNT-001  
**Execution Reference:** SKANDA-LMR-003 (Stage LMR-003A)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Scope Boundary:** Hybrid (`LM_NATIVE` active / `AIG_DEPENDENT` design-only)  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. THREE-WAY TELEMETRY MAPPING MATRIX

The table below reconciles the 16 logical telemetry fields specified in the LMR-003 brief against the implemented **Increment 3 v1** contract and the governed **Stage G v2** design (`STAGE_G_EVENT_CONTRACT.md`):

| Brief Logical Field | Live Monitoring / Inc 3 v1 Implemented Field | Stage G v2 Design Field | Wire vs Server-Set | Type & Validation Constraints | Scope Status |
|---|---|---|---|---|---|
| `event_id` | `id` (`monitoringId('SIG')`) | `event_id` | Server-set | UUID v4 / string (max 64) | `LM_NATIVE` |
| `tenant_id` | `tenantId` (from verified JWT / binding) | `tenant_id` | Server-set strictly | String (max 64), client-supplied rejected | `SHARED_PLATFORM` |
| `device_id` | `resourceRef` / `canonicalEntityId` | `device_id` | Server-set / Verified | Bound via enrollment token | `LM_NATIVE` |
| `event_type` | `providerEventType` / `signalType` | `event_type` | Wire input | Validated enum string | `LM_NATIVE` |
| `event_timestamp` | `sourceObservedAt` | `event_timestamp` | Wire input | ISO-8601 UTC timestamp | `LM_NATIVE` |
| `received_timestamp` | `ingestedAt` | `received_timestamp` | Server-set strictly | Current server clock (UTC) | `LM_NATIVE` |
| `platform_id` | `provider` (`GITHUB`, `AWS`, `AZURE`, etc.) | `platform_id` | Wire input | Validated provider enum | `LM_NATIVE` |
| `policy_version` | `sourceRevision` / `ruleVersion` | `policy_version` | Wire input / Server | Semantic version string | `LM_NATIVE` |
| `decision` | `observedState` / `evaluation.passed` | `decision` | Computed / Wire | `ALLOW`, `BLOCK`, `REDACT`, `WARN` | `AIG_DEPENDENT` (BLOCKED) |
| `verified_outcome` | `evaluation.passed ? 'COMPLIANT' : ...` | `verified_outcome` | Server-derived | `APPLIED`, `BYPASSED`, `OVERRIDDEN` | `AIG_DEPENDENT` (BLOCKED) |
| `severity` | `severity` (`INFORMATIONAL`..`CRITICAL`) | `severity` | Normalized enum | Strict 5-level enum | `LM_NATIVE` |
| `detection_categories`| `providerFields.categories` | `detection_categories`| Wire input | Array of strings (no raw values) | `AIG_DEPENDENT` (BLOCKED) |
| `correlation_id` | `correlationId` (`computeCorrelationId`) | `correlation_id` | Server-derived | Deterministic SHA-256 slice | `LM_NATIVE` |
| `idempotency_key` | `idempotencyKey` | `idempotency_key` | Server-derived / Wire | Composite natural event key | `LM_NATIVE` |
| `schema_version` | N/A (implicit v1) | `schema_version` (`2.0.0`)| Wire input | Semantic version string | `AIG_DEPENDENT` (BLOCKED) |
| `processing_status` | `processingStatus` | `processing_status` | Server-set | `RECEIVED`, `QUEUED`, `PROCESSED`, etc. | `LM_NATIVE` |

---

## 2. CLASS A DATA REJECTION & PRIVACY STANDARD

In compliance with Section 5.4 of the LMR-003 directive:

> **Class A data (raw prompts, document contents, matched values, file contents, file names, clipboard contents, excerpts, character offsets) is never transmitted as monitoring telemetry and never persisted or logged.**

### 2.1 Rejection Enforcement Rule (`signalNormalization.ts`)
Any inbound signal containing any of the following keys (or payload values containing canary strings) is rejected immediately at normalization with status `REJECTED_MALFORMED`:

- `raw_prompt`, `prompt_text`, `prompt`
- `document_content`, `doc_content`
- `matched_value`, `matched_text`
- `file_content`
- `clipboard_content`
- `excerpt`
- `character_offset`

### 2.2 Rejection Verification
This boundary is cryptographically and programmatically verified by test cases in `tests/live-monitoring-data-integrity.test.ts` (Group 1: Tests 1–3). Canary secrets injected into payloads are asserted absent from the durable repository, logs, errors, and audit ledgers.

---

## 3. DEVICE IDENTITY ASSURANCE CLASSIFICATION

The brief refers to "cryptographically bound device identities". Forensic review of the current codebase reveals:

1. **Hardware / TPM Binding:** The current repository does NOT implement client-side TPM or hardware-backed private key signing for desktop clients.
2. **Device Enrollment Binding:** Devices enroll via `/api/v1/devices/enroll` and receive a signed Bearer token carrying `deviceId` and `tenantId`.
3. **Truthfulness Requirement:** Devices are classified as **Bearer-Enrolled Devices** rather than "Cryptographically Hardware-Bound Devices". Documenting them as cryptographically hardware-bound would violate the truthfulness rule (Section 0.3).

---

## 4. GOVERNANCE BOUNDARY DISPOSITION

Because human authorization evidence for Stage G v2 and RTM was not supplied in the Invocation:
- The Live Monitoring native signals (`LM_NATIVE`) remain active and authoritative.
- The AI Guardian DLP fields (`decision`, `verified_outcome`, `detection_categories`, `schema_version=2.0.0`) remain **DESIGN-ONLY** and are explicitly marked:
  `STATUS: BLOCKED_BY_GOVERNANCE (PENDING HUMAN GATE APPROVAL)`.
- No competing telemetry model or schema fork is introduced.
