# SKANDA ENTERPRISE GRC PLATFORM
## LIVE MONITORING & CONTINUOUS COMPLIANCE
### LMR-003: REMEDIATION REGISTER & VULNERABILITY LOG

**Document Reference:** SKANDA-LMR-003-REM-001  
**Execution Reference:** SKANDA-LMR-003 (Stage LMR-003G)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Scope Boundary:** Scoped Security Hardening & Remediation  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. REMEDIATION REGISTER SUMMARY

| Finding ID | Title / Vulnerability Description | Severity | Component | Introduced By | Exploitability | Remediation Status |
|---|---|---|---|---|---|---|
| **LMR-003-F-01** | Development Bootstrap Route Unconditional Fail-Open | **HIGH** | `liveMonitoringRoutes.ts` | PRE_EXISTING | Unauthenticated callers could mint tokens if `NODE_ENV` was unset or misspelled. | **RESOLVED** |
| **LMR-003-F-02** | Absence of Explicit Class A Data Rejection in Inbound Ingestion | **HIGH** | `signalNormalization.ts` | PRE_EXISTING | Raw prompts or card data could be ingested into monitoring signals. | **RESOLVED** |
| **LMR-003-F-03** | Natural Idempotency Key Omitting Tamper/Conflict Verification | **MEDIUM**| `LiveMonitoringPipeline.ts`| PRE_EXISTING | Conflicting payloads with same natural key could overwrite or misattribute state. | **RESOLVED** |
| **LMR-003-F-04** | Unhandled Disconnect Error Resulting in Raw HTML 500 | **LOW** | `liveMonitoringRoutes.ts` | PRE_EXISTING | Express default error handler leaked stack trace on cross-tenant resource lookup. | **RESOLVED** |

---

## 2. DETAILED FINDING SHEETS

### Finding LMR-003-F-01
- **Severity:** HIGH
- **Component:** `server/liveMonitoringRoutes.ts` (`POST /dev/session-token`)
- **Introduced By:** PRE_EXISTING (Early rapid-prototyping scaffold)
- **Demonstrated Exploitability:** When `NODE_ENV` was unset or set to `staging`, callers could POST `{ role: 'CISO', tenantId: 'victim-corp' }` and receive a valid cryptographic Bearer token without credentials.
- **Remediation:** Changed check to require both `NODE_ENV !== 'production'` AND an explicit operator opt-in flag `SKANDA_DEV_AUTH_BYPASS === '1'`. Added lockout preventing platform/super admin role minting.
- **Regression Test:** `tests/live-monitoring-security.test.ts` (Group 3B: Tests 1–3).
- **Status:** **REMEDIATED & VERIFIED**

### Finding LMR-003-F-02
- **Severity:** HIGH
- **Component:** `server/services/liveMonitoring/signalNormalization.ts`
- **Introduced By:** PRE_EXISTING
- **Demonstrated Exploitability:** Payloads carrying `raw_prompt`, `document_content`, or `matched_value` passed normalization and were persisted in `monitoring_signals`.
- **Remediation:** Added `CLASS_A_DATA_PATTERN` regex check in `normalizeInboundSignal`. Inbound observations containing raw content are rejected immediately with `REJECTED_MALFORMED`.
- **Regression Test:** `tests/live-monitoring-data-integrity.test.ts` (Group 1: Tests 1–3).
- **Status:** **REMEDIATED & VERIFIED**

### Finding LMR-003-F-03
- **Severity:** MEDIUM
- **Component:** `server/services/liveMonitoring/LiveMonitoringPipeline.ts` & `signalNormalization.ts`
- **Introduced By:** PRE_EXISTING
- **Demonstrated Exploitability:** When two observations had identical event metadata but differing payload hashes, the system either created disjoint events or failed to detect payload tampering.
- **Remediation:** Re-anchored `computeSignalIdempotencyKey` to the natural event occurrence and added payload hash comparison in `LiveMonitoringPipeline.ingestSignal`. Identical payloads are suppressed; conflicting payloads are rejected with `REJECTED_MALFORMED`.
- **Regression Test:** `tests/live-monitoring-data-integrity.test.ts` (Group 2: Test 2).
- **Status:** **REMEDIATED & VERIFIED**

### Finding LMR-003-F-04
- **Severity:** LOW
- **Component:** `server/liveMonitoringRoutes.ts`
- **Introduced By:** PRE_EXISTING
- **Demonstrated Exploitability:** Cross-tenant IDOR lookups on `/integrations/:id/disconnect` threw an unhandled exception, causing Express to render raw HTML with stack traces.
- **Remediation:** Mounted safe JSON error boundary middleware mapping "not found" exceptions cleanly to HTTP `404 Not Found` with `{ success: false, error: 'NOT_FOUND', message: ... }`.
- **Regression Test:** `tests/live-monitoring-data-integrity.test.ts` (Group 3: Test 3).
- **Status:** **REMEDIATED & VERIFIED**
