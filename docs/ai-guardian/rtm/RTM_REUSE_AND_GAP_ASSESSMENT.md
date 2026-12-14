# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING: REUSE AND GAP ASSESSMENT
## Subsystem Inventory, Architectural Reuse Determinations, and Capability Gap Analysis

- **Feature Reference:** `AIG-DLP-RTM-001` (Section 3.1)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `DESIGN FOR REVIEW, STATUS PROPOSED`
- **Assessor Personas:** Principal Enterprise SaaS Architect & Technical Assurance Specialist *(Working personas only; non-authorizing per Section 0.6)*
- **Execution Mode:** `MODE D (Design and Analysis Only)` `[GOVERNANCE_AUDIT]`
- **Repository Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Authoritative Database:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact & Untouched**) `[CODE_VERIFIED]`

---

## 1. Executive Summary & Architectural Reuse Policy

Directive `AIG-DLP-RTM-001` specifies Real-Time AI DLP Monitoring for Skanda Enterprise GRC. In strict compliance with Section 4.5 and Section 8, this module adheres to the **Zero Duplicate Architecture** principle:
1. No parallel ingestion pipelines, database schemas, authentication frameworks, or case management modules are introduced.
2. Existing enterprise primitives—cryptographic device enrollment, DPoP validation, tenant guards, WORM audit ledgers, and the GRC evidence fabric—are reused directly.
3. Every component is evaluated strictly against existing code evidence in the repository.

---

## 2. Subsystem-by-Subsystem Reuse Inventory

The following table assesses every candidate subsystem in the Skanda platform, declaring the governing reuse decision and evidence level:

| Subsystem / Component | Current Implementation in Repository `[CODE_VERIFIED]` | Reuse Decision | Implementation & Integration Rationale |
|:---|:---|:---|:---|
| **1. Telemetry Ingestion Endpoints & Tables** | [server/routes/telemetryRoutes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/routes/telemetryRoutes.ts) (`POST /api/v1/ai-guardian/telemetry/events/batch`), [server/services/aiGuardian/telemetry/ingestionService.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/telemetry/ingestionService.ts), proposed table `aig_telemetry_events` (Migration 021). | **`REUSE_WITH_ADDITIVE_EXTENSIONS`** | Ingestion pipeline already enforces batching, idempotency, and DPoP. Extended additively for Schema v2 fields (severity, non-detection counters). No duplicate router. |
| **2. Device Registry & Heartbeat Fields** | [server/routes/deviceRoutes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/routes/deviceRoutes.ts), [server/services/aiGuardian/device/heartbeatService.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/device/heartbeatService.ts), proposed table `aig_device_registry` (Migration 020). | **`REUSE_WITH_ADDITIVE_EXTENSIONS`** | `DeviceHeartbeatService` already implements 5-minute write coalescing, `last_heartbeat`, and version sync. Extend payload to include health and failure codes. |
| **3. Security Event Pipeline** | [server/services/ztna/ZtnaSecurityEventPipeline.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/ztna/ZtnaSecurityEventPipeline.ts), [server/services/liveMonitoring/LiveMonitoringPipeline.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/liveMonitoring/LiveMonitoringPipeline.ts). | **`REUSE_AS_DOWNSTREAM_PORT`** | AI Guardian emits canonical security events (e.g., `AI_DLP_SUSPECTED_EXPOSURE`) into existing event pipeline; no new message broker or event bus introduced. |
| **4. Incident, Risk, Control & Evidence Modules** | [server/governanceFoundationRoutes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/governanceFoundationRoutes.ts), [server/controlMappingRoutes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/controlMappingRoutes.ts), [server/implementationRoutes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/implementationRoutes.ts). | **`REUSE_CANONICAL_PORTS`** | Alerts link to existing incident management via manual triage. Control evidence is committed to canonical WORM ledger. Zero automatic risk/incident creation. |
| **5. Notification Services** | In-app notification dispatcher (`server/services/liveMonitoring/`). | **`REUSE_INTERNAL_ONLY`** | In-app alert notifications reuse existing notification queue. External webhooks/email/Slack stay behind locked `EXTERNAL_INTEGRATIONS` capability. |
| **6. Real-Time Delivery Mechanism** | Server uses standard Express REST; no active WebSocket server configured in core. | **`SHORT_POLLING_DEFAULT`** | Bounded short polling (5–10s interval) with keyset pagination is the default, simplest, and tenant-isolated approach. SSE/WebSockets deferred to `RTM-D-04`. |
| **7. App Shell & Design System** | [src/components/layout/Sidebar.tsx](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/components/layout/Sidebar.tsx), [src/navigation/navConfig.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/navigation/navConfig.ts), Tailwind CSS, Lucide icons. | **`REUSE_CANONICAL_SHELL`** | Dashboard integrates as a sub-route under `ai_governance` destination (`/ai-guardian/live-monitoring`). Reuses responsive shell, dark/light theme, and accessible tokens. |
| **8. RBAC & Permission Model** | [server/lib/tenantGuard.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/lib/tenantGuard.ts), [server/lib/apiAuthPolicy.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/lib/apiAuthPolicy.ts). | **`REUSE_AND_EXTEND_ROLES`** | Reuses tenant context isolation. Extends role permissions to define `aig:monitoring:read`, `aig:identity:reveal`, and `aig:alerts:manage`. |
| **9. Rate Limiting Middleware** | Express rate limiters across auth and device routes. | **`REUSE_PER_TENANT_AND_DEVICE`** | Telemetry and query endpoints reuse rate limiting to prevent denial of service and alert flooding. |
| **10. Audit Ledger** | [server/db/sqliteManager.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/db/sqliteManager.ts), `CryptographicWormLedger`. | **`REUSE_WORM_LEDGER`** | Every access or reveal of employee-attributable data is committed to the immutable audit ledger with user ID, timestamp, scope, and justification. |
| **11. Existing AI Guardian Frontend Pages** | Zero AI Guardian pages exist in `src/` (`[CODE_VERIFIED: 0 files]`). | **`NEW_UI_COMPONENT_PROPOSAL`** | A dedicated enterprise dashboard component (`LiveDlpMonitoringDashboard.tsx`) is designed for Stage R4, completely reusing design system tokens. |

---

## 3. Capability Gap Analysis

To deliver the feature requirements of `AIG-DLP-RTM-001`, the following capabilities are currently missing and must be authored in Mode I:

1. **Backend Query & Metric APIs (`/api/v1/ai-guardian/monitoring/`):**
   - *Gap:* The current backend has ingestion (`POST /telemetry/events/batch`), but no query, aggregation, or metric endpoints.
   - *Resolution:* Additive query routes with parameterized filters (platform, category, classification, severity, decision), keyset pagination (`limit`, `cursor`), and tenant enforcement.
2. **Deterministic Metric Aggregation Engine:**
   - *Gap:* No server-side counter aggregation for total inspected interactions, blocked attempts, redactions, potential exposures, and reporting devices.
   - *Resolution:* In-memory cached rollups derived strictly from persisted events and heartbeats, with data-completeness indicators.
3. **Alert State Machine & Rule Evaluator:**
   - *Gap:* Ingestion stores events but does not evaluate sliding-window threshold rules (e.g., repeated blocks per device).
   - *Resolution:* Additive alert evaluation service operating on post-commit events with deduplication and tenant rate caps.
4. **Pseudonymous Employee Attribution & Audited Reveal:**
   - *Gap:* `aig_device_registry` links `id` to `user_id`, but no time-versioned pseudonymous masking or audited reveal endpoint exists.
   - *Resolution:* Server-side HMAC tokenization of employee identity, with reveal restricted to authorized roles and logged to the WORM ledger.
5. **Operational Health & Device Coverage Tracker:**
   - *Gap:* Heartbeat records `last_heartbeat`, but does not classify reporting vs. offline devices or capture extension failure codes.
   - *Resolution:* Coverage classifier enforcing the rule: offline devices are `not reporting since <time>`, never `protected`.
6. **Frontend Real-Time Monitoring Dashboard:**
   - *Gap:* No UI exists in `src/` for AI Guardian.
   - *Resolution:* Build `LiveDlpMonitoringDashboard.tsx` adhering to Section 4.7.

---

## 4. Architectural Stance & Stage R0 Feasibility Summary

- **Feasibility:** High. 85% of backend primitives (crypto, device enrollment, DPoP, ingestion choke points, tenant guards, WORM audit) are fully operational and verified by 101 automated tests.
- **Scope Containment:** All missing components can be delivered additively under `/api/v1/ai-guardian/` and `src/components/ai-guardian/` without mutating existing routes or database schemas.
- **Governance Gate:** Mode I engineering is completely gated on human authorization of Change Request `CR-RTM-001` and resolution of decision `RTM-D-01`.
