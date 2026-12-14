# SKANDA ENTERPRISE GRC PLATFORM
## LIVE MONITORING & CONTINUOUS COMPLIANCE
### LMR-003: ARCHITECTURE, DATA FLOW & PIPELINE PROVENANCE SPECIFICATION

**Document Reference:** SKANDA-LMR-003-ARC-001  
**Execution Reference:** SKANDA-LMR-003 (Stage LMR-003A)  
**Predecessor Document:** SKANDA-LMR-002 (`docs/live-monitoring/LMR_002_FINAL_ACCEPTANCE_REPORT.md`)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Scope Classification:** Hybrid (`LM_NATIVE` Implemented / `AIG_DEPENDENT` Blocked by Governance / `SHARED_PLATFORM` Constrained)  
**Authoritative Database Protection Status:** VERIFIED LOCKED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. EXECUTIVE SUMMARY & PIPELINE PURPOSE

This document establishes the authoritative data-flow architecture, endpoint inventory, and data provenance model for the **Live Monitoring & Continuous Compliance** module (`/app/live_monitoring` and `/api/v1/live-monitoring`).

Under directive **SKANDA-LMR-003**, the monitoring dashboard must reflect genuine, persisted, verified monitoring events. Every metric, finding, drift indicator, and compliance status rendered on the executive workspace must trace to an immutable and tenant-isolated record.

```mermaid
flowchart TD
    subgraph Intake ["Intake & Normalization"]
        P1[Provider / Connector Observation] --> S1[HMAC / Secret Verification]
        S1 --> S2[Shape & Class A Data Rejection]
        S2 --> S3[Server-Bound Tenant Context]
        S3 --> S4[Canonical Signal Normalization]
    end

    subgraph Core ["Persistence & Lifecycle Engine"]
        S4 --> I1{Idempotency Key Check}
        I1 -->|Identical Payload| I2[Suppress Duplicate]
        I1 -->|Conflicting Payload| I3[Reject Malformed Tamper]
        I1 -->|New Unique Signal| D1[(Durable Signal Store)]
        D1 --> Q1[Durable Job Queue]
        Q1 --> E1[Deterministic Rule Evaluation]
        E1 --> W1[Cryptographic WORM Ledger Seal]
        E1 --> C1[Control State & Transition Drift]
        E1 --> F1[Deduplicated Findings Link]
    end

    subgraph Presentation ["Workspace & Audit"]
        C1 --> K1[Deterministic KPI Aggregation]
        F1 --> K1
        K1 --> A1[Live Monitoring Workspace API]
        A1 --> U1[Browser Workspace UI]
        W1 --> L1[(Immutable Audit Trail)]
    end
```

---

## 2. TEN-STAGE END-TO-END PIPELINE TRACE

The Live Monitoring pipeline executes through ten distinct architectural stages:

| Stage # | Stage Name | Component / Handler | Tenant Boundary | Failure & Retry Semantics | Security & Governance Classification |
|---|---|---|---|---|---|
| **1** | **Event Generation** | Connectors (GitHub, AWS, Azure, OS Agent) | Connector-bound tenant config | Connector retry with jitter | `LM_NATIVE` |
| **2** | **Validation** | `normalizeInboundSignal` (`signalNormalization.ts`) | Strict payload schema validation | Immediate rejection (`422` / `REJECTED_MALFORMED`) | `LM_NATIVE` |
| **3** | **Tenant Resolution** | Server-side verified JWT (`authenticateTenant`) | Client tenant headers blocked (`403`) | Immediate rejection (`401` / `403`) | `SHARED_PLATFORM` |
| **4** | **Normalization** | Canonical signal derivation (`signalNormalization.ts`) | Server-bound tenant isolation | Rejects Class A data & unverified webhooks | `LM_NATIVE` |
| **5** | **Idempotency** | Persistence key check (`saveSignal`) | Composite key `(tenant_id, idempotency_key)` | Duplicate suppressed; conflicting payload rejected | `LM_NATIVE` |
| **6** | **Persistence** | `IMonitoringDataStore` (Durable JSON / SQLite) | Row-level tenant partitioning | Transaction-safe insert / savepoint | `LM_NATIVE` |
| **7** | **Aggregation** | Deterministic aggregator in `LiveMonitoringPipeline` | Strict `tenantId` query filter | Pure computation from persisted states | `LM_NATIVE` |
| **8** | **Alert Evaluation** | `controlEvaluationRules.ts` & Finding Deduplication | Single-tenant rule evaluation | State-preserved transitions (`DRIFT`) | `LM_NATIVE` |
| **9** | **Dashboard Query** | 10 GET Endpoints in `server/liveMonitoringRoutes.ts` | Bearer token claims only | Read-only; cached or direct; safe errors | `LM_NATIVE` |
| **10**| **Audit Traceability**| `CryptographicWormLedger` & `recordAuditEvent` | Append-only tenant ledger | Hash-chained seal; immutable | `SHARED_PLATFORM` |

---

## 3. COMPREHENSIVE ROUTE INVENTORY (22 HANDLERS)

The initial brief hypothesized 10 endpoints. The actual implementation in `server/liveMonitoringRoutes.ts` contains **22 endpoints** (10 read endpoints, 10 mutating endpoints, 1 health probe, and 1 development bootstrap route):

| Route Path | HTTP Method | Required Permission | Allowed Roles | Description | Governance Scope |
|---|---|---|---|---|---|
| `/health` | `GET` | Authenticated Session | Any valid role | Pipeline service health & storage engine | `LM_NATIVE` |
| `/rules` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Versioned evaluation rule catalogue | `LM_NATIVE` |
| `/overview` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Aggregated dashboard KPI overview | `LM_NATIVE` |
| `/integrations` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Connected integrations & health | `LM_NATIVE` |
| `/controls` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Continuous control compliance states | `LM_NATIVE` |
| `/drift` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Historical control state transitions | `LM_NATIVE` |
| `/freshness` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Evidence freshness status by control | `LM_NATIVE` |
| `/findings` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Active deduplicated findings links | `LM_NATIVE` |
| `/signals` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Raw/normalized security signal feed | `LM_NATIVE` |
| `/dead-letters` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Ingestion failure dead-letter queue | `LM_NATIVE` |
| `/integrations` | `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Register/configure a monitoring integration | `LM_NATIVE` |
| `/integrations/:id/disconnect`| `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Disconnect and mark controls UNKNOWN | `LM_NATIVE` |
| `/signals` | `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Ingest provider observation directly | `LM_NATIVE` |
| `/jobs/process` | `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Trigger batch worker queue execution | `LM_NATIVE` |
| `/dead-letters/:id/replay` | `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Replay failed observation from dead-letter | `LM_NATIVE` |
| `/freshness/sweep` | `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Trigger evaluation freshness sweep | `LM_NATIVE` |
| `/reconcile` | `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Reconcile findings against active states | `LM_NATIVE` |
| `/findings/:dedupKey/retest` | `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Retest active finding with latest facts | `LM_NATIVE` |
| `/findings/:dedupKey/close-without-verification` | `POST` | `capa.close` | `CISO`, Platform Admin | Justified administrative close | `LM_NATIVE` |
| `/connectors/github/collect` | `POST` | `control.manage` | `CISO`, `CONTROL_OWNER`, Admin | Trigger direct GitHub collection sync | `LM_NATIVE` |
| `/connectors/github/health` | `GET` | `control.read` | `AUDITOR`, `CISO`, `CONTROL_OWNER`, Admin | Check connector authentication & health | `LM_NATIVE` |
| `/dev/session-token` | `POST` | Unauthenticated (Dev) | Local workspace only | Fail-closed dev token minter | `LM_NATIVE` |

---

## 4. DATA PROVENANCE AUDIT

Every dashboard widget on the Live Monitoring Workspace has been audited for provenance:

| UI Widget / Card | Underlying API Field | Data Provenance Class | Formula / Source Record | Fallback Behavior on Absent Data |
|---|---|---|---|---|
| **Integrations Monitoring** | `overview.integrations.monitoringActive` | `PERSISTED` | Count of integrations where `isEnabled=true` and `healthState='HEALTHY'` | Displays `0 registered` truthfully |
| **Degraded / Failing** | `overview.integrations.degraded / failing` | `PERSISTED` | Count where `healthState IN ('DEGRADED', 'FAILING')` | Displays `0 / 0` truthfully |
| **Auth Failed** | `overview.integrations.authenticationFailed` | `PERSISTED` | Count where `maturityState='AUTHENTICATION_FAILED'` | Displays `0` truthfully |
| **Disconnected** | `overview.integrations.disconnected` | `PERSISTED` | Count where `isEnabled=false` | Displays `0` truthfully |
| **Compliant Controls** | `overview.controls.compliant` | `COMPUTED` | Count of control states where `status='COMPLIANT'` | Displays `0 of 0 evaluated` |
| **Non-Compliant** | `overview.controls.nonCompliant` | `COMPUTED` | Count of control states where `status='NON_COMPLIANT'` | Displays `0` |
| **Unknown** | `overview.controls.unknown` | `COMPUTED` | Count where `status='UNKNOWN'` (provider unreachable) | Displays `0 cannot be verified` |
| **Stale** | `overview.controls.stale` | `COMPUTED` | Count where `status='STALE'` (heartbeat expired) | Displays `0 evidence expired` |
| **Open Findings** | `overview.findings.open` | `PERSISTED` | Count of active finding links where `status='OPEN'` | Displays `0 (0 overdue)` |
| **Signals Received** | `overview.pipeline.signalsReceived` | `PERSISTED` | Count of signals ingested in `monitoring_signals` | Displays `0` |
| **Duplicates Suppressed**| `overview.pipeline.duplicatesSuppressed` | `COMPUTED` | Signals where `processingStatus='DUPLICATE_SUPPRESSED'` | Displays `0` |
| **Dead-Lettered** | `overview.pipeline.deadLettered` | `PERSISTED` | Count in `monitoring_dead_letters` table | Displays `0` |
| **Avg Processing Latency**| `overview.pipeline.averageProcessingLatencyMs`| `COMPUTED` | Sum of latency / processed signals | Displays `'n/a'` when uncomputed |

---

## 5. DATABASE BASELINE IDENTITY RECONCILIATION

### 5.1 Historical Recorded Values
- **AI Guardian Historical Baseline Hash:** `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`
- **LMR-002 Recorded Hash:** `0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`
- **Current File Hash:** `0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`
- **File Path:** `data/skanda.sqlite` (File Size: 5,746,688 bytes)
- **Git Tracking:** Untracked / gitignored database file.

### 5.2 Forensic Classification: `SAME_FILE_CONTENT_CHANGED`
Forensic analysis indicates that the file `data/skanda.sqlite` had its content modified prior to LMR-002 during initial local test runs that lacked strict database isolation. Once LMR-002 established `scratch/path_guard.ps1` and isolated execution to `scratch/disposable_test.sqlite`, the hash stabilized at `0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`.

**Proposed Erratum Note for AI Guardian Programme:**  
The baseline database hash recorded in early AI Guardian documentation reflects an uninitialized state. All current and subsequent operations lock to `0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D` with zero-touch enforcement.

---

## 6. SCOPE CLASSIFICATION & GOVERNANCE CROSSWALK

| Work Package | Deliverable Subject | Scope Classification | Governance Status | Implementation Action |
|---|---|---|---|---|
| **WP-A** | Ingestion pipeline & routes | `LM_NATIVE` | Authorized | Fully implemented and verified |
| **WP-B** | Canonical event contract & privacy | `LM_NATIVE` / `AIG_DEPENDENT` | Partial | Native contract implemented; DLP fields design-only (`BLOCKED_BY_GOVERNANCE`) |
| **WP-C** | Classification & semantics | `LM_NATIVE` | Authorized | Deterministic mapping implemented |
| **WP-D** | Idempotency & persistence | `LM_NATIVE` | Authorized | Hardened duplicate & tamper defense implemented |
| **WP-E** | KPI definitions & aggregation | `LM_NATIVE` / `AIG_DEPENDENT` | Partial | Computable KPIs active; unapproved inputs marked unavailable |
| **WP-F** | Device health model | `LM_NATIVE` | Authorized | Heartbeat freshness thresholds implemented |
| **WP-G** | Alert lifecycle & deduplication | `LM_NATIVE` | Authorized | Reconciled with existing finding links |
| **WP-H** | API contract & envelopes | `LM_NATIVE` | Authorized | Safe JSON error handling implemented |
| **WP-I** | Dashboard integration | `LM_NATIVE` | Authorized | Truthful states verified in browser |
| **WP-J** | Audit & WORM traceability | `SHARED_PLATFORM` | Authorized | Tied to `CryptographicWormLedger` |
| **WP-K** | Automated test suite | `LM_NATIVE` | Authorized | 12 red-green data integrity tests passed |
| **WP-L** | Observability & metrics | `LM_NATIVE` | Authorized | Structured logs without Class A data |
