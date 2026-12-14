# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING: VERIFICATION SPECIFICATION
## Comprehensive Test Conditions, Verification Environments, Mutation Matrix, and Cryptographic Seal

- **Feature Reference:** `AIG-DLP-RTM-001` (Section 3.6, Section 5)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `DESIGN FOR REVIEW, STATUS PROPOSED (SEALED AT CREATION)`
- **Assessor Personas:** Principal Security Assurance Architect & Quality Engineering Lead *(Working personas only; non-authorizing per Section 0.6)*
- **Execution Mode:** `MODE D (Design and Analysis Only)` `[GOVERNANCE_AUDIT]`
- **Repository Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Authoritative Database:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact & Untouched**) `[CODE_VERIFIED]`

---

## 1. Verification Environments & Execution Boundaries

In strict accordance with Section 5.1, testing is restricted to four verified local environments. Staging and production testing are explicitly not authorized:

| Environment ID | Environment Label | Infrastructure Boundary | Execution Capability |
|:---|:---|:---|:---|
| **ENV-1** | **`UNIT`** | In-memory Node.js process | Fast, deterministic schema validation, AST parsers, metric reducers, and error contracts. |
| **ENV-2** | **`INTEGRATION`** | Node.js + disposable SQLite databases (`:memory:` or temporary disk) | Express route handlers, DPoP crypto verification, transactions, and tenant containment. |
| **ENV-3** | **`BROWSER_FIXTURE`** | Headless Chromium instance with isolated temporary profile | Content script DOM interception, two-path timing, typed redaction, and IndexedDB outbox. |
| **ENV-4** | **`LOCAL_E2E`** | Integrated local process stack (Extension fixture + Backend server + Disposable DB) | Full hop-by-hop verification of the complete endpoint-to-dashboard chain using synthetic data. |
| **ENV-5** | **`STAGING`** | Cloud staging deployment | **`NOT_VERIFIED`** (Out of scope; requires human operational credentials). |
| **ENV-6** | **`HUMAN_MANUAL`** | Live commercial AI platforms (ChatGPT, Claude) | **`NOT_VERIFIED`** (Out of scope; human-only testing activity per Permission Matrix Row 12). |

---

## 2. Comprehensive Test Condition Matrix

The following 25 test conditions govern the implementation of `AIG-DLP-RTM-001`. Each test defines an exact expected outcome and failure condition:

| Condition ID | Verification Scope | Target Subsystem | Expected Pass Criterion |
|:---|:---|:---|:---|
| **RTM-TC-01** | **Canary & Sensitive Data Leakage** | Egress Choke Point & APIs | Zero synthetic canaries appear in network payloads, database tables, logs, error responses, or dashboard DOM. |
| **RTM-TC-02** | **Cross-Tenant API Isolation** | Ingestion & Query APIs | Requests with forged tenant context in headers, bodies, or URL params return HTTP 403; cross-tenant data bleed is zero. |
| **RTM-TC-03** | **Employee Attribution Authorization** | Query APIs | Operators lacking `aig:monitoring:identity:reveal` receive pseudonymous IDs only; direct user details are omitted. |
| **RTM-TC-04** | **Audited Identity Reveal** | Reveal Endpoint | Revealing an identity requires mandatory justification and emits an immutable entry to the WORM audit ledger. |
| **RTM-TC-05** | **Platform Operator Access Rejection** | Query APIs | Global platform administrator tokens without an active customer-signed support grant are rejected with HTTP 403. |
| **RTM-TC-06** | **Forged Device Identity & Tampered DPoP**| Device Auth Middleware | Telemetry batches with modified DPoP headers, invalid signatures, or expired nonces are rejected with HTTP 401. |
| **RTM-TC-07** | **Batch Deduplication & Idempotency** | Ingestion Pipeline | Duplicate submission of an identical batch returns `DUPLICATE` acknowledgments; database records are not duplicated. |
| **RTM-TC-08** | **Negative Testing: Unknown Schema Fields**| Telemetry Validation | Ingestion payloads containing unrecognized JSON properties fail validation immediately and are rejected with HTTP 400. |
| **RTM-TC-09** | **Negative Testing: Class A Denylist** | Privacy Guard | Ingestion payloads containing substrings matching Class A patterns (e.g. `password=`, `BEGIN PRIVATE KEY`) return HTTP 400. |
| **RTM-TC-10** | **Extension Offline Outbox Buffering** | Extension Sensor | Simulated backend outage causes extension to buffer up to 1,000 events in IndexedDB; delivers cleanly upon recovery. |
| **RTM-TC-11** | **Late & Out-of-Order Delivery** | Ingestion & Query | Telemetry arriving out of sequence is persisted cleanly; query API orders by `ingested_at` and flags clock skew. |
| **RTM-TC-12** | **Device Clock Skew Handling** | Query Service | Events with device `timestamp` skewed by $> 60\text{ s}$ from server time carry `clock_skew_flag = true` in query responses. |
| **RTM-TC-13** | **Strict Offline Coverage Rule** | Device Health Query | Devices with heartbeat $> 15\text{ mins}$ old are classified as `not reporting since <time>`, never `protected`. |
| **RTM-TC-14** | **Empty State Truthfulness** | Dashboard Query | When zero violations exist, query returns count 0; UI displays no misleading "100% Secure" claims. |
| **RTM-TC-15** | **Alert Threshold Triggering (RTM-ALR-02)**| Alert Engine | 3 consecutive blocked events for Device $D$ within 10 minutes creates exactly one `HIGH` alert with count 3. |
| **RTM-TC-16** | **Alert Deduplication & Coalescing** | Alert Engine | Subsequent blocks for the same device within the active window increment `incident_count` without creating duplicate alerts. |
| **RTM-TC-17** | **Tenant Alert Rate Cap** | Alert Engine | Synthetic flood of 100 alert-triggering events in 10 minutes caps generated alerts at 50 per hour per tenant. |
| **RTM-TC-18** | **Manual GRC Incident Escalation** | Alert Router | Calling `escalate-to-incident` creates a linked GRC incident; automated background escalation is strictly impossible. |
| **RTM-TC-19** | **Keyset Pagination Invariant** | Events Query API | Iterating across 10,000 synthetic events using `next_cursor` returns exactly 10,000 unique records without gaps or loops. |
| **RTM-TC-20** | **Parameterized Filter Injection Defense**| Events Query API | Malicious SQL fragments in filter parameters (e.g., `' OR '1'='1`) are escaped safely; SQL injection is completely defeated. |
| **RTM-TC-21** | **XSS & Output Encoding Defense** | Events Query API | Malicious script payloads in rule names or policy tags (e.g., `<script>alert(1)</script>`) are HTML-entity encoded. |
| **RTM-TC-22** | **Capability Lock Enforcement** | Activation Lock Guard | Calling `POST /telemetry/events/batch` while `LIVE_TELEMETRY_INGESTION` is locked fails closed with HTTP 423 Locked. |
| **RTM-TC-23** | **Employee Monitoring Lock Enforcement**| Activation Lock Guard | Calling `reveal-identity` while `EMPLOYEE_MONITORING` is locked fails closed with HTTP 423 Locked. |
| **RTM-TC-24** | **External Integrations Lock Enforcement**| Alert Dispatcher | Attempting external webhook dispatch while `EXTERNAL_INTEGRATIONS` is locked halts dispatch and logs suppressed action. |
| **RTM-TC-25** | **Zero Employee Profiling Invariant** | Data Store & APIs | Database schema and API payloads contain zero fields for user risk scores, user rankings, or user productivity metrics. |

---

## 3. Independent Metric Correctness Oracle (Section 5.3)

To mathematically verify metric calculations, test suites execute against an independent programmatic oracle:
1. **Seed Generation:** A deterministic pseudo-random generator seeds 1,000 synthetic events across 10 devices, 4 platforms, and 5 sensitivity levels into a disposable SQLite database.
2. **Oracle Computation:** An independent, single-pass mathematical reducer calculates the exact expected values for all 8 KPIs.
3. **API Query Execution:** The test suite queries `GET /api/v1/ai-guardian/monitoring/kpis` across multiple time windows.
4. **Assertion:** The API response values must match the independent oracle values exactly ($100\%$ identity). Any discrepancy $> 0$ fails the test suite.

---

## 4. End-to-End Hop-by-Hop Verification Chain (LOCAL_E2E)

Integration between the browser extension and the executive dashboard is proven across 9 sequential hops:

```
[Hop 1: DOM Capture]       -> Content script captures input event on simulated AI platform DOM
[Hop 2: Local Evaluation]  -> packages/dlp-engine detects restricted credential pattern (API Key)
[Hop 3: Enforcement]       -> Interceptor cancels submission; DOM renders blocked notification
[Hop 4: Outbox Enqueue]     -> Schema v2 telemetry event stored in encrypted IndexedDB outbox
[Hop 5: DPoP Transmission] -> Background worker signs payload with ECDSA key; posts to gateway
[Hop 6: Gateway Ingestion]  -> Server verifies DPoP, enforces tenant guard, commits to SQLite DB
[Hop 7: Query API Read]    -> GET /monitoring/events returns persisted event with pseudonymous ID
[Hop 8: UI Dashboard]      -> React component renders event in live stream; KPIs increment
[Hop 9: Alert Triage]      -> Alert engine fires RTM-ALR-01; analyst claims and escalates to GRC
```
*Requirement: The feature may be described as "operationally integrated" only after all 9 hops succeed in a continuous LOCAL_E2E test run.*

---

## 5. Security & Isolation Mutation Testing Matrix (Section 5.5)

To verify the fault tolerance and negative test robustness of critical security controls, 9 mutation checks are executed on disposable copies outside the repository:

| Mutation ID | Targeted Control / Code File | Mutation Applied | Expected Test Result |
|:---|:---|:---|:---|
| **MUT-RTM-01** | `server/routes/monitoringRoutes.ts` | Remove tenant parameter from SQL WHERE clause | **FAIL** (Cross-tenant leak detected) |
| **MUT-RTM-02** | `server/middleware/deviceAuthMiddleware.ts` | Bypass DPoP cryptographic signature verification | **FAIL** (Forged device accepted) |
| **MUT-RTM-03** | `server/services/aiGuardian/revealService.ts` | Disable WORM ledger audit write during identity reveal | **FAIL** (Unaudited reveal allowed) |
| **MUT-RTM-04** | `server/services/aiGuardian/telemetry/privacyGuard.ts` | Disable Class A substring denylist scanner | **FAIL** (Class A data ingested) |
| **MUT-RTM-05** | `server/middleware/telemetryValidationMiddleware.ts` | Allow unknown properties in JSON schema | **FAIL** (Schema pollution accepted) |
| **MUT-RTM-06** | `server/services/aiGuardian/healthService.ts` | Invert offline rule (label inactive device as "protected") | **FAIL** (Misleading coverage claim) |
| **MUT-RTM-07** | `server/services/aiGuardian/alertEngine.ts` | Remove per-tenant hourly alert rate cap | **FAIL** (Alert flood permitted) |
| **MUT-RTM-08** | `server/routes/monitoringRoutes.ts` | Disable HTML entity output encoding on user strings | **FAIL** (XSS vulnerability detected) |
| **MUT-RTM-09** | `server/services/aiGuardian/activationLock.ts` | Hardcode `assertUnlocked` to always return true | **FAIL** (Locked capability accessible) |

*Rule: 100% of mutation checks must fail cleanly. If any mutated build passes its test suite, the verification gate is BLOCKED.*

---

## 6. Performance & Resource Latency Budgets (Section 5.6)

All performance benchmarks are evaluated on a declared reference environment (Node.js v26.13.0, 8-core CPU, 16 GB RAM, local NVMe SSD):

| Performance Dimension | Exact Metric Evaluated | Target SLA Budget | Rejection Threshold |
|:---|:---|:---|:---|
| **Ingestion Throughput** | Batched telemetry events processed per second | $\ge 500\text{ EPS}$ | $< 250\text{ EPS}$ |
| **Ingestion Commit Latency** | HTTP request arrival to SQLite commit | $\le 50\text{ ms}$ (p95) | $> 100\text{ ms}$ (p95) |
| **Dashboard KPI Latency** | Query execution time for `GET /monitoring/kpis` | $\le 100\text{ ms}$ (p95) on 100k events | $> 250\text{ ms}$ (p95) |
| **Event Stream Query Latency**| Query execution time for `GET /monitoring/events` | $\le 50\text{ ms}$ (p95) with keyset cursor | $> 150\text{ ms}$ (p95) |
| **Real-Time Polling Freshness**| Ingestion commit to appearance in next poll | $\le 5.0\text{ seconds}$ | $> 10.0\text{ seconds}$ |
| **Alert Rule Evaluation Cost**| Post-commit threshold evaluation per batch | $\le 5.0\text{ ms}$ (p95) | $> 15.0\text{ ms}$ (p95) |

---

## 7. Cryptographic Document Seal

This verification specification is cryptographically sealed at creation. In accordance with Section 3.6, subsequent amendments may add or tighten conditions only, and any removal or weakening requires explicit recorded human approval.

- **Authoritative Hash:** Computed via `node scratch/seal_rtm_spec.cjs` upon write.
- **Sealing Rule:** Amendments without an updated hash and logged rationale are null and void.
