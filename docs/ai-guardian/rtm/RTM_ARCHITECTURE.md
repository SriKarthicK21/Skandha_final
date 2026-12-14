# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING: ARCHITECTURE SPECIFICATION
## End-to-End System Topology, Data Flow Pipelines, Trust Boundaries, and Capability Map

- **Feature Reference:** `AIG-DLP-RTM-001` (Section 3.2, 4.11)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `DESIGN FOR REVIEW, STATUS PROPOSED`
- **Assessor Personas:** Principal Enterprise Security Architect & SaaS Platform Architect *(Working personas only; non-authorizing per Section 0.6)*
- **Execution Mode:** `MODE D (Design and Analysis Only)` `[GOVERNANCE_AUDIT]`
- **Repository Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Authoritative Database:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact & Untouched**) `[CODE_VERIFIED]`

---

## 1. System Topology & Architectural Components

The Real-Time AI DLP Monitoring system (`AIG-DLP-RTM-001`) delivers continuous visibility into enterprise Generative AI usage while strictly enforcing Zero Trust and Privacy-by-Design boundaries. The architecture comprises seven primary tiers:

```
+----------------------------------------------------------------------------------------------------+
| 1. BROWSER EXTENSION LOCAL ENFORCEMENT CONTEXT (UNTRUSTED ENDPOINT SENSOR)                         |
| - Content Script: Captures DOM input on approved AI platforms (ChatGPT, Claude, Gemini, Copilot)    |
| - Local DLP Engine (`packages/dlp-engine`): Deterministic regex, check-digits, Unicode normalizer  |
| - Enforcement & Redaction: Two-path submission interceptor, typed redaction with re-inspection     |
| - Egress Choke Point: Strict positive schema allowlist (zero Class A content leaves endpoint)      |
| - Cryptographic Outbox: Encrypted IndexedDB queue, ECDSA P-256 DPoP signature per batch           |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  | HTTPS / REST (DPoP Proof-of-Possession)
                                                  v
+----------------------------------------------------------------------------------------------------+
| 2. INGESTION & VALIDATION GATEWAY (`/api/v1/ai-guardian/telemetry/events/batch`)                   |
| - Device Authentication: Verifies ECDSA device key against `aig_device_registry` via DPoP header   |
| - Tenant Isolation Guard: Binds request strictly to device's registered tenant (rejects headers)   |
| - Choke Point Activation Lock: Evaluates `LIVE_TELEMETRY_INGESTION` capability                     |
| - Schema Presence Guard: Fails closed (HTTP 503) if telemetry tables are unmigrated                |
| - Privacy Guard: Server-side Class A substring denylist rejection filter                          |
| - Deduplication Service: Idempotent commit based on `(tenant_id, device_id, event_id)`            |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
| 3. PERSISTENCE & DATA PIPELINE                                                                     |
| - Database Tables: `aig_telemetry_events`, `aig_telemetry_deduplication`, `aig_device_registry`    |
| - Additive Proposed Tables: `aig_monitoring_alerts`, `aig_device_health_history`                   |
| - Data Minimization: Closed platform IDs, coarse size bins, zero destination domain hashing        |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  +-----------------------+
                                                  |                       |
                                                  v                       v
+---------------------------------------------------------+ +----------------------------------------+
| 4. ALERT ENGINE & THRESHOLD EVALUATOR                   | | 5. QUERY & ATTRIBUTION SERVICE         |
| - Sliding-Window Counts (e.g. >= 3 blocks in 10 mins)   | | - Keyset Pagination (limit/cursor)     |
| - Credential Category Severity Alerts                   | | - Parameterized Filters (tenant safe)  |
| - State Machine: NEW -> ACK -> INVESTIGATING -> RESOLVED| | - Pseudonymous Employee Attribution    |
| - Zero profiling: No personal risk scores or rankings   | | - Audited Identity Reveal (WORM Log)   |
+---------------------------------------------------------+ +----------------------------------------+
                                                  |                       |
                                                  +-----------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
| 6. REAL-TIME DELIVERY BROKER                                                                       |
| - Default Delivery: Bounded short polling (5–10s intervals) with last-event-id cursor              |
| - Optional Streaming: Server-Sent Events (SSE) with per-tenant fan-out and token re-auth           |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
| 7. ENTERPRISE DASHBOARD UI (`LiveDlpMonitoringDashboard.tsx`)                                      |
| - Real-time KPI summary (Interactions, Detections, Blocks, Redactions, Reporting Devices)          |
| - Live Event Stream with device clock-skew indicators and pseudonymous employee references         |
| - Slide-Over Investigation Drawer (metadata only; zero raw prompts)                                |
| - Alert Triage Workflow & Human Escalation to GRC Incident Module                                  |
| - Device Coverage Display: Offline devices explicitly shown as "Not reporting since <time>"        |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. End-to-End Data Flow Pipelines

### 2.1 Ingestion Pipeline (Extension to Storage)
1. **Local Detection:** User submits text or attachment in web AI surface. Content script intercepts submit event, runs local detection via `packages/dlp-engine`, applies policy (ALLOW, WARN, REDACT, BLOCK).
2. **Telemetry Generation:** Content script generates an enumerated telemetry record. Strictly excludes raw prompt text, matched strings, document contents, and file names (Class A data).
3. **Outbox Queuing:** Event queued in IndexedDB. Service worker bundles events into a `TelemetryBatchRequest` (max 50 events).
4. **DPoP Signing:** Service worker signs batch payload using the device's private key (`crypto.subtle.sign`), generating a DPoP JWT proof.
5. **Gateway Ingestion:** Endpoint posts to `POST /api/v1/ai-guardian/telemetry/events/batch`.
6. **Authentication & Isolation:** `deviceAuthMiddleware` verifies DPoP signature, looks up `tenant_id` from registry, and blocks any client-asserted tenant headers.
7. **Privacy Audit:** `privacyGuard` scans JSON payload keys and values against Class A patterns; drops connection if sensitive data is detected.
8. **Durable Persistence:** Events written inside a transaction to `aig_telemetry_events` and deduplication keys updated. Per-event ACK returned.

### 2.2 Monitoring & Query Pipeline (Storage to Dashboard)
1. **Authenticated Query:** Administrator accesses Live DLP Monitoring dashboard. Browser sends query to `GET /api/v1/ai-guardian/monitoring/events` with filter parameters.
2. **RBAC & Tenant Guard:** Gateway verifies admin user's JWT, binds tenant context, and verifies `aig:monitoring:read` permission.
3. **Query Execution:** Keyset-paginated SQL query executes on `aig_telemetry_events` with upper-bounded time window (max 30 days) and indexed filters.
4. **Attribution Resolution:** Backend joins `aig_device_registry` to retrieve employee association valid at event timestamp. Returns pseudonymous reference (e.g., `EMP-HASH-7F3A`) by default.
5. **Client Presentation:** Dashboard renders aggregated KPIs and live event stream. If short polling is active, client polls with `cursor=last_ingested_at`.

---

## 3. Trust Boundaries and Security Controls

| Boundary | Interfacing Components | Threat Vectors | Mitigating Controls |
|:---|:---|:---|:---|
| **Boundary 1: Web DOM to Extension** | Web Page DOM $\leftrightarrow$ Extension Content Script | Malicious page scripts, DOM tampering, prototype pollution, selector spoofing. | Content script runs in isolated execution world; event listeners use capture phase; DOM values copied to ephemeral memory; selectors versioned. |
| **Boundary 2: Extension to Ingestion API** | Browser Extension $\leftrightarrow$ Backend API Gateway | Man-in-the-middle, replay attacks, spoofed devices, stolen tokens, credential stuffing. | Strict TLS 1.3; device-bound DPoP proofs (ECDSA P-256); nonces with 300s window; device registry lookup; client tenant headers rejected. |
| **Boundary 3: Ingestion to Database** | Ingestion Router $\leftrightarrow$ SQLite / PostgreSQL | SQL injection, cross-tenant data bleed, unauthorized schema mutations, unindexed table scans. | Parameterized queries only; tenant context derived exclusively from verified device record; foreign keys enabled; transactions with rollback. |
| **Boundary 4: Query API to Dashboard** | Backend Query API $\leftrightarrow$ Admin Web Console | Broken object-level authorization (IDOR), session hijacking, XSS, unauthorized data export. | Tenant guard on all routes; fine-grained RBAC permissions; output encoding on all user-defined strings; zero sensitive content returned; no bulk export endpoint. |
| **Boundary 5: Attribution to Identity Reveal** | Masked Dashboard $\leftrightarrow$ Privileged Admin Action | Unauthorized surveillance, employee profiling, privacy violation, unlogged surveillance. | `EMPLOYEE_MONITORING` capability locked; reveal requires `aig:identity:reveal` permission + written justification; action written to immutable WORM ledger. |

---

## 4. Failure Modes and Resilience Strategy

1. **Extension Offline / Network Disruption:**
   - *Behavior:* Extension buffers telemetry in IndexedDB outbox (up to 1,000 events or 5 MB cap).
   - *Resumption:* Backoff retry (5s, 15s, 60s, max 300s). Outbox delivers late events once connectivity is restored.
   - *Server Handling:* Server accepts late and out-of-order events; orders dashboard by `ingested_at` while displaying device `timestamp` with a clock-skew flag if skew $> \pm 60\text{ s}$.
2. **Backend Ingestion Service Unavailable (HTTP 503 / Schema Absent):**
   - *Behavior:* Extension outbox holds events; user prompts are NOT blocked unless tenant policy explicitly enforces `FAIL_CLOSED` for unavailable telemetry.
3. **Telemetry Flooding / Denial-of-Service Attack:**
   - *Behavior:* Compromised or malfunctioning device transmits high-frequency telemetry.
   - *Mitigation:* Rate limiting enforced at gateway (max 10 batch requests per minute per device; max 500 requests per minute per tenant). Exceeding requests rejected with HTTP 429. Plausibility bounds reject impossible counters.
4. **Alert Storming / Notification Flooding:**
   - *Behavior:* High-volume repetitive violations trigger thousands of alerts.
   - *Mitigation:* Sliding-window alert evaluator aggregates identical violation signatures per device into a single alert entity with an incrementing counter (`incident_count`). Tenant alert cap limits new alerts to 50 per hour.
5. **Database Storage Exhaustion:**
   - *Behavior:* High-volume telemetry fills disk storage.
   - *Mitigation:* Coarse data minimization (no raw text, no URLs); automated retention and partition pruning (decision `RTM-D-08`).

---

## 5. Capability Map (Activation Lock Governance)

In accordance with Directive `AIG-DLP-RTM-001` Section 4.11, the feature is mapped to the centralized `ActivationLockGuard` in [server/services/aiGuardian/activationLock.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/activationLock.ts):

| Capability Key | Protected Component / Endpoint | Default State | Unlock Prerequisite | Enforcement Behavior |
|:---|:---|:---|:---|:---|
| **`LIVE_TELEMETRY_INGESTION`** | `POST /telemetry/events/batch`<br>`GET /monitoring/stream` | **`LOCKED`** | Executive Risk Committee approval + production deployment sign-off | Gateway rejects incoming batches and live streams with HTTP 423 Locked. |
| **`LIVE_DETECTION_ON_CUSTOMER_DATA`** | Extension local detector execution on customer inputs | **`LOCKED`** | Compliance & Legal review of detector catalog | Detectors operate in synthetic test mode only; live customer inspection disabled. |
| **`ENFORCEMENT_AND_BLOCKING`** | Extension BLOCK and REDACT policy execution | **`LOCKED`** | Operational Readiness sign-off + Employee notice clearance | Extension restricts enforcement to AUDIT / WARN only; active blocking suppressed. |
| **`EMPLOYEE_MONITORING`** | Identity reveal endpoint (`POST /monitoring/reveal-identity`) | **`STRICTLY LOCKED`** | Works Council, Legal, and DPO explicit formal authorization | Identity reveal endpoint returns HTTP 423. Dashboard shows pseudonymous hashes only. |
| **`EXTERNAL_INTEGRATIONS`** | Outbound webhooks, Slack, Teams, email alert dispatch | **`STRICTLY LOCKED`** | Security architecture approval for external egress | Outbound dispatch suppressed; alerts visible only within in-platform GRC console. |

*Standing Rule: The executor never unlocks any capability. All capabilities remain in their default LOCKED state during Mode D and Mode I.*
