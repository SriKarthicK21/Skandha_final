# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING: IMPLEMENTATION PLAN
## Stage-by-Stage Engineering Roadmap, Dependency Crosswalk, Affected Files, and Exit Criteria

- **Feature Reference:** `AIG-DLP-RTM-001` (Section 3.7, Section 6)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `DESIGN FOR REVIEW, STATUS PROPOSED`
- **Assessor Personas:** Principal Full-Stack Engineer & DevSecOps Lead *(Working personas only; non-authorizing per Section 0.6)*
- **Execution Mode:** `MODE D (Design and Analysis Only)` `[GOVERNANCE_AUDIT]`
- **Repository Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Authoritative Database:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact & Untouched**) `[CODE_VERIFIED]`

---

## 1. Governance & Execution Precedence

In strict accordance with Directive `AIG-DLP-RTM-001` Sections 2.3 and 6:
1. **Mode D Default:** Implementation (Mode I) is **strictly prohibited** until all Entry Conditions in Section 2.3 are satisfied by recorded human authorization in the Invocation block.
2. **Blocked-Activity Protocol:** Missing human authorization or technical dependencies blocks only the specific dependent stage. Other independent design or verification workstreams may continue in Mode D.
3. **Critical Defect Halt:** Any critical security failure (e.g., cross-tenant leakage, Class A canary exposure, or unauthenticated reveal) immediately halts dependent work until remediated.

---

## 2. Stage-by-Stage Implementation Roadmap (Mode I Only)

The implementation is structured into nine sequential stages (R0 through R8), mapped to prerequisites in the parent Increment 4 programme:

| Stage ID | Stage Label & Scope | Governing Prerequisites | Affected File Set (Proposed) | Explicit Exit Criteria |
|:---|:---|:---|:---|:---|
| **Stage R0** | **Baseline, Reuse Verification & Preflight** | Section 2.3 Gate; Human approval of `CR-RTM-001` | `scratch/` verification harnesses | Authoritative DB 100% bit-identical; 101/101 baseline tests passing; reuse boundaries verified. |
| **Stage R1** | **Event Model & Ingestion Extensions** | INC4 Telemetry Schema v2 (Stage G); `RTM-D-03`, `RTM-D-07`, `RTM-D-09`; `RTM-P-01`, `RTM-P-05` | `server/routes/telemetryRoutes.ts`<br>`server/services/aiGuardian/telemetry/`<br>`server/middleware/telemetryValidationMiddleware.ts` | Ingestion accepts Schema v2 fields (severity, non-detection counters, health); rejects unknown fields; 0 Class A leaks. |
| **Stage R2** | **Query APIs, Metrics & Access Control** | Stage R1 complete; `RTM-D-02`; `RTM-P-01` | `server/routes/monitoringRoutes.ts`<br>`server/services/aiGuardian/monitoringService.ts`<br>`server/lib/apiAuthPolicy.ts` | Keyset pagination functional; 8 KPIs match oracle 100%; pseudonymous attribution default; audited reveal functional. |
| **Stage R3** | **Real-Time Delivery Broker** | Stage R2 complete; `RTM-D-04`; `RTM-P-03`, `RTM-P-04` | `server/services/aiGuardian/realtime/`<br>`server/routes/monitoringRoutes.ts` | Bounded short polling or SSE functional; per-tenant isolation verified; freshness $\le 5.0\text{ s}$ measured. |
| **Stage R4** | **Enterprise Dashboard UI** | Stages R2, R3 complete; `RTM-P-02` | `src/components/ai-guardian/LiveDlpMonitoringDashboard.tsx`<br>`src/navigation/navConfig.ts`<br>`src/components/layout/Sidebar.tsx` | Dashboard renders real persisted events; responsive; keyboard accessible; offline devices explicitly flagged. |
| **Stage R5** | **Alerting & Triage Workflow** | Stage R2 complete; `RTM-D-05`, `RTM-D-06`; `RTM-P-01`, `RTM-P-06` | `server/services/aiGuardian/alertEngine.ts`<br>`server/routes/alertRoutes.ts`<br>`src/components/ai-guardian/AlertDrawer.tsx` | Sliding-window threshold rules fire; aggregation coalesces repetitive blocks; manual escalation to GRC functional. |
| **Stage R6** | **Operational Health Monitoring** | Stage R1 complete; `RTM-D-07` | `server/services/aiGuardian/healthService.ts`<br>`src/components/ai-guardian/DeviceHealthList.tsx` | Device health codes processed; offline devices shown as "not reporting since <time>"; coverage warning banner works. |
| **Stage R7** | **GRC Links & Control Mapping Evidence** | Stage R5 complete; `RTM-D-11`; `RTM-P-06` | `server/services/aiGuardian/grcIntegrationService.ts` | Telemetry events emit compliance evidence to WORM ledger; links to ISO 27001 controls without claiming compliance. |
| **Stage R8** | **Full Verification & Acceptance Package** | All stages (R0–R7) complete; `RTM-P-09` | `tests/ai-guardian/rtm-*.test.ts`<br>`docs/ai-guardian/rtm/RTM_VERIFICATION_REPORT.md` | 25/25 verification conditions pass; 9/9 mutations fail; performance budgets verified; LOCAL_E2E chain verified. |

---

## 3. Detailed Stage Definitions & Technical Deliverables

### Stage R0: Baseline Verification & Feasibility Checks
- **Objective:** Establish the clean baseline, verify database immutability, and execute preliminary performance probes.
- **Deliverables:** Rehearsal test harness on disposable SQLite database (`scratch/r0_rehearsal.cjs`).
- **Gate Check:** Path guard verified (`[PATH_GUARD_OK]`). Authoritative DB byte-identical (`995c0230...`).

### Stage R1: Event Model & Ingestion Extensions
- **Objective:** Extend backend ingestion to parse and persist Telemetry Schema v2 fields without breaking Increment 3 contracts.
- **Deliverables:**
  - Update `server/services/aiGuardian/telemetry/types.ts` with `TelemetrySchemaV2Event`.
  - Extend `server/middleware/telemetryValidationMiddleware.ts` to validate severity, platform IDs, and completeness.
  - Rehearse migration 022 on disposable DB; verify `PRAGMA foreign_keys = ON`.
- **Exit Criteria:** Unit tests prove rejection of unlisted properties and Class A denylist strings.

### Stage R2: Query APIs, Metrics & Access Control
- **Objective:** Implement parameterized query routes with keyset pagination and pseudonymous attribution.
- **Deliverables:**
  - Create `server/routes/monitoringRoutes.ts` serving `/api/v1/ai-guardian/monitoring/kpis` and `/events`.
  - Implement time-versioned device-user association resolution.
  - Enforce `aig:monitoring:aggregate:read`, `aig:monitoring:events:read`, and `aig:monitoring:identity:reveal`.
- **Exit Criteria:** Query API returns responses matching independent oracle; cross-tenant query attempts fail with HTTP 403.

### Stage R3: Real-Time Delivery Broker
- **Objective:** Implement delivery mechanism (bounded short polling with cursor, or SSE streaming per `RTM-D-04`).
- **Deliverables:** Ingestion event dispatcher and polling cursor calculator.
- **Exit Criteria:** Measured end-to-end freshness $\le 5.0\text{ seconds}$ from batch ingestion commit to query visibility.

### Stage R4: Live DLP Monitoring Dashboard
- **Objective:** Author the accessible, responsive enterprise monitoring UI.
- **Deliverables:**
  - `src/components/ai-guardian/LiveDlpMonitoringDashboard.tsx` with KPI header, live event feed, and filter drawer.
  - Add navigation item under `ai_governance` destination in `src/navigation/navConfig.ts`.
- **Exit Criteria:** UI renders live synthetic events; zero mock events outside fixtures; offline devices clearly identified.

### Stage R5: Alert Engine & Triage Workflow
- **Objective:** Implement threshold-based alerting and manual GRC incident escalation.
- **Deliverables:**
  - Sliding-window count evaluator (`alertEngine.ts`) with sliding windows (10m, 30m).
  - Alert triage API endpoints (`GET /alerts`, `PATCH /alerts/:id/status`, `POST /alerts/:id/escalate-to-incident`).
- **Exit Criteria:** Threshold rules fire correctly; repetitive violations coalesce; automated incident creation is impossible.

### Stage R6: Continuous Operational Health Monitoring
- **Objective:** Implement sensor and server health monitoring.
- **Deliverables:** Health aggregator computing ingestion EPS, latency p95, error rates, and reporting device ratios.
- **Exit Criteria:** Device offline rule enforced: non-reporting devices displayed as "not reporting since <time>", never "protected".

### Stage R7: GRC Integration & Evidence Generation
- **Objective:** Link AI Guardian telemetry to existing GRC control frameworks.
- **Deliverables:** Domain event listener writing DLP observation evidence to `CryptographicWormLedger`.
- **Exit Criteria:** Evidence records committed to WORM ledger; zero automated risk/incident creation.

### Stage R8: Verification & Acceptance Package Assembly
- **Objective:** Execute comprehensive verification matrix and compile formal acceptance package.
- **Deliverables:**
  - 25 verification condition tests in `tests/ai-guardian/rtm-*.test.ts`.
  - 9 mutation check scripts in `scratch/`.
  - Performance benchmark report.
- **Exit Criteria:** 100% test pass; 9/9 mutations fail cleanly; recommendation issued to human authority.

---

## 4. Engineering Practices & Non-Negotiables

1. **Characterization Tests First:** Before adding additive routes or extending middleware, characterization tests must be run on the existing codebase to ensure zero regression of Increments 1 to 3.1.
2. **Minimal Dependencies:** Zero external npm packages added unless explicitly approved under `RTM-P-04`.
3. **No Database Writes in Mode D:** Rehearsals operate strictly on `:memory:` or temporary databases created in `scratch/`.
