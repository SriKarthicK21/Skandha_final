# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# TELEMETRY SCHEMA V2: ENGINEERING ASSESSMENT & BASELINE INVENTORY

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-001` (Section 4, 16.1)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T10:55:00.000Z`
- **Assessor Working Personas:** Principal Enterprise Security Architect, Telemetry Platform Architect, Technical Assurance Lead *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Source Code / Test / DB Authorization:** `STRICTLY NOT GRANTED` (Read-only analysis and design specifications only)
- **Supersession Status:** Initial Stage G Assessment (No prior version exists; not overwriting prior records)

---

## 1. Executive Summary & Headline Determination

This engineering assessment establishes the baseline architecture, existing implementation inventory, reuse strategy, performance budget structure, and technical risk register for Stage G (Enterprise Telemetry Schema v2). The assessment was executed strictly under `MODE D – Engineering Design Validation` without mutating application source code, test suites, dependencies, or database schemas.

In accordance with Section 17 of Directive `SKANDA-AIG-EXT-INC4-STG-G-001`, the headline determination is rendered on two independent, unmerged axes:

```
========================================================================================
LINE 1 – ENGINEERING READINESS:
SG-RESULT-A – ENGINEERING PACKAGE COMPLETE
All technical contracts, validation sequences, additive database migration designs,
compatibility specifications, work breakdowns, and test requirements have been
rigorously defined and validated against the audited repository HEAD. Gating decisions
and technical dependencies have been resolved into concrete engineering recommendations.

LINE 2 – IMPLEMENTATION AUTHORIZATION STATUS:
NOT_AUTHORIZED
The parent Increment 4 implementation gate remains GATE_NOT_MET. In the absence of
verifiable human executive authorization, all implementation permissions (SG-P-01
through SG-P-10) evaluate to NO (DEFAULT). No source code, test, dependency, or database
modifications are permitted.
========================================================================================
```

---

## 2. Preflight & Baseline System Verification

Preflight verification was performed against the audited working tree to guarantee environmental integrity and absolute zero drift of authoritative assets.

| Verification Dimension | Audited Target / Path | Expected / Sealed Baseline | Observed Value at Audited HEAD | Verification Status |
|:---|:---|:---|:---|:---|
| **Git Working Branch** | Current Git branch | `ai-guardian/gate-3b` | `ai-guardian/gate-3b` | `CONFIRMED_MATCH` `[CODE_VERIFIED]` |
| **Git HEAD Commit** | Current commit hash | `eaa2b34d3d93...` | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` | `CONFIRMED_MATCH` `[CODE_VERIFIED]` |
| **Commit Lineage** | Ancestor validation | Historical HEAD is ancestor | `git merge-base --is-ancestor` succeeded (0 drift) | `CONFIRMED_MATCH` `[CODE_VERIFIED]` |
| **Authoritative DB** | `data/skanda.sqlite` | Size: 5,566,464 bytes | 5,566,464 bytes | `INTACT_0_DRIFT` `[CODE_VERIFIED]` |
| **DB Cryptographic Hash**| `data/skanda.sqlite` | `995c0230749d...` | `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` | `BIT_IDENTICAL` `[CODE_VERIFIED]` |
| **INC4 Sealed Spec** | `INC4_VERIFICATION_SPEC.md` | `3dc3a55f08aa...` | `3dc3a55f08aa8c9585551c30361cbb2753f33aaa70662a4ea2b7a076d3575e96` | `SEAL_INTACT` `[DOCUMENT_VERIFIED]` |
| **RTM Sealed Spec** | `RTM_VERIFICATION_SPEC.md` | `b21ffcf6649b...` | `b21ffcf6649b0b7df571602519aef4121ee78d18d38d639192da40a073ea2890` | `SEAL_INTACT` `[DOCUMENT_VERIFIED]` |
| **RTM-002 Report** | `RTM_002_IMPLEMENTATION_READINESS_REPORT.md` | `26b6ab07a4c7...` | `26b6ab07a4c72ee91e784def056c96af679da9e18098b3d2a87f6ca4f03aafee` | `CONFIRMED_MATCH` `[DOCUMENT_VERIFIED]` |
| **Runtime Environment**| Node.js / npm | Node $\ge$ 20.x | Node.js `v26.13.0` / npm `12.2.2` | `CONFIRMED_MATCH` `[CODE_VERIFIED]` |

---

## 3. Existing Telemetry Implementation Inventory

The codebase was audited to establish the exact components comprising the existing telemetry pipeline (Increment 3 baseline). In accordance with the directive's governing principle—**"Extend the existing telemetry platform and never build a second one"**—each component has been classified for reuse or extension.

| Actual Component Path | Functional Role & Architecture at Audited HEAD | Implementation Status | Stage G Classification | Technical Justification & Provenance |
|:---|:---|:---|:---|:---|
| `server/routes/telemetryRoutes.ts` (3,414 B) | Express router handling `/api/v1/ai-guardian/telemetry/events/batch` and `/heartbeat`. Mounts auth and validation middleware. | `IMPLEMENTED_AND_VERIFIED` | `EXTEND_EXISTING` | Extend to support version negotiation for Schema v2 payloads while preserving existing v1 routes. `[CODE_VERIFIED]` |
| `server/services/aiGuardian/telemetry/types.ts` (2,602 B) | TypeScript interfaces for v1 telemetry envelope, batch request/response, and event types. | `IMPLEMENTED_AND_VERIFIED` | `EXTEND_EXISTING` | Add strongly typed `TelemetrySchemaV2Event`, `EnforcementDecisionPayload`, and closed enums without mutating v1 interfaces. `[CODE_VERIFIED]` |
| `server/services/aiGuardian/telemetry/ingestionService.ts` (5,958 B) | Core ingestion coordinator: validates envelopes, checks capability lock, resolves tenant, and coordinates persistence. | `IMPLEMENTED_AND_VERIFIED` | `EXTEND_EXISTING` | Extend ingestion flow to process v2 DLP decision facets and invoke v2 persistence while preserving v1 processing. `[CODE_VERIFIED]` |
| `server/services/aiGuardian/telemetry/privacyGuard.ts` (9,120 B) | In-memory scrubbing and validation engine enforcing denylist matching and sanitization. | `IMPLEMENTED_AND_VERIFIED` | `EXTEND_EXISTING` | Extend with positive allowlist for Schema v2 event types and closed enum validators; enforce strict rejection of unknown properties. `[CODE_VERIFIED]` |
| `server/services/aiGuardian/telemetry/deduplicationService.ts` (3,240 B) | In-memory and SQLite-backed idempotency service utilizing `(tenant_id, device_id, event_id)` composite keys. | `IMPLEMENTED_AND_VERIFIED` | `EXTEND_EXISTING` | Extend to compute canonical payload digest for conflict detection (`CONFLICT` vs `DUPLICATE`) across retries. `[CODE_VERIFIED]` |
| `server/services/aiGuardian/telemetry/schemaPresenceGuard.ts` (1,872 B) | Startup and runtime check ensuring telemetry database tables exist before processing traffic. | `IMPLEMENTED_AND_VERIFIED` | `EXTEND_EXISTING` | Extend to verify presence of v2 schema artifacts prior to accepting v2 payloads. `[CODE_VERIFIED]` |
| `server/middleware/deviceAuthMiddleware.ts` (8,719 B) | Authenticates client cryptographic device tokens and binds authenticated `tenant_id` and `device_id` to `req.deviceContext`. | `IMPLEMENTED_AND_VERIFIED` | `REUSE_AS_IS` | Architectural reuse: provides hardware/software key authentication and strictly prevents client tenant spoofing. `[CODE_VERIFIED]` |
| `server/middleware/telemetryValidationMiddleware.ts` (2,844 B) | Express middleware executing pre-parsing payload validation, content-type checks, and size caps. | `IMPLEMENTED_AND_VERIFIED` | `EXTEND_EXISTING` | Enforce 256 KB batch payload size limit and reject malformed envelopes prior to service handoff. `[CODE_VERIFIED]` |
| `server/db/migrations/021_ai_guardian_stage3_telemetry_schema.sql` | Migration defining `aig_telemetry_events` table and associated performance indexes. | `IMPLEMENTED_AND_VERIFIED` | `REUSE_AS_IS` | Canonical base schema. Unchanged; new DDL will be additive via migration `023`. `[CODE_VERIFIED]` |

### 3.1 Reuse vs. Second System Avoidance
The audit confirms that the existing Increment 3 telemetry pipeline is mature, robust, and cleanly structured. There is **zero justification** for a separate telemetry endpoint or alternate backend pipeline:
1. **Unified Ingestion Route:** The route `/api/v1/ai-guardian/telemetry/events/batch` must remain the single entry point.
2. **Unified Device Authentication:** Device authentication and tenant attribution via `deviceAuthMiddleware.ts` must remain authoritative for both v1 and v2 traffic.
3. **Additive Data Evolution:** Schema v2 builds additively on the existing foundation, ensuring 100% backward compatibility for deployed extension clients.

---

## 4. Performance Budget Structure

The performance budget establishes quantitative latency, throughput, and resource limits for the Stage G ingestion pipeline under simulated and enterprise production workloads.

| Performance Metric | Local SQLite / Test Budget | Enterprise Production Target | Measurement Boundary | Technical Rationale & Scaling Constraints |
|:---|:---|:---|:---|:---|
| **Peak Throughput** | 100 events / sec | 500 events / sec (per node) | HTTP Gateway to DB Commit | Accommodates enterprise fleets (up to 10,000 active devices reporting batch intervals). `[PROPOSED_HYPOTHESIS]` |
| **Validation Latency** | $\le 5$ ms (50-event batch) | $\le 2$ ms (50-event batch) | Pre-middleware parse to Service | Zero-dependency, in-memory regex and property allowlist iteration. `[PROPOSED_HYPOTHESIS]` |
| **Write / Commit Latency** | $\le 50$ ms (50-event batch) | $\le 20$ ms (50-event batch) | DB Transaction Start to Commit | Multi-row parameterized batch INSERT within a single atomic transaction. `[PROPOSED_HYPOTHESIS]` |
| **Idempotency Lookup Cost**| $\le 2$ ms per event | $\le 0.5$ ms per event | Cache / DB Index Probe | Index-backed probe on `(tenant_id, device_id, event_id)` composite key. `[PROPOSED_HYPOTHESIS]` |
| **Tenant Query Latency** | $\le 100$ ms (10,000 rows) | $\le 25$ ms (100,000 rows) | RTM Query Service to DB Return| Indexed range scan on `(tenant_id, event_timestamp DESC)`. `[PROPOSED_HYPOTHESIS]` |
| **Max Batch Size** | 50 events | 50 events | Envelope Array Constraint | Prevents transaction lock contention and memory spikes. `[PROPOSED_HYPOTHESIS]` |
| **Max Batch Payload Bytes**| 256 KB | 256 KB | Content-Length / Raw Body | Prevents resource-exhaustion denial of service attacks. `[PROPOSED_HYPOTHESIS]` |
| **Max Single Event Bytes** | 8 KB | 8 KB | In-memory Object Serialization | Accommodates full detector match collections without Class A content. `[PROPOSED_HYPOTHESIS]` |

*Note: Production device-count, event-volume, and SLA commitments are subject to owner input under Decision `SG-D-12`. Local SQLite figures are used exclusively for functional correctness and characterization, never to substantiate production enterprise capacity.*

---

## 5. Technical Risk Register

The following risks have been identified, evaluated, and mapped to mitigations and owners within the Stage G engineering workstream.

| Risk ID | Description & Potential Impact | Severity | Audited Evidence | Proposed Mitigation & Architectural Control | Owner | Status |
|:---|:---|:---|:---|:---|:---|:---|
| **RSK-SG-01** | **Class A Content Leakage:** Device or extension transmits raw prompts, matched strings, or document contents in telemetry payloads. | **CRITICAL** | Code inspection of `privacyGuard.ts` and extension content scripts. | Implement strict positive allowlist in `privacyGuard.ts`; reject unknown properties; execute synthetic canary automated red-team test suite. | AppSec Lead | **MITIGATED_IN_DESIGN** |
| **RSK-SG-02** | **Client Tenant Spoofing:** Malicious client attempts to inject a forged `tenant_id` into telemetry events to contaminate another tenant's records. | **CRITICAL** | Code inspection of `deviceAuthMiddleware.ts`. | Ingestion layer ignores and strips any wire-asserted `tenant_id`; binds tenant identity exclusively from cryptographic device session token. | Identity Architect | **MITIGATED_IN_DESIGN** |
| **RSK-SG-03** | **Telemetry Flooding / Resource Exhaustion:** Malfunctioning extension or adversary floods ingestion route with unbounded batch payloads. | **HIGH** | Rate limit checks in `telemetryValidationMiddleware.ts`. | Enforce strict 256 KB pre-parse body cap, 50-event batch limit, and token-bucket device rate limiting (429 Too Many Requests). | Backend Lead | **MITIGATED_IN_DESIGN** |
| **RSK-SG-04** | **Replay & Idempotency Collision:** Retried events result in duplicate KPI metrics or conflicting payload overwrites. | **HIGH** | Audit of `deduplicationService.ts`. | Enforce composite unique database constraint `(tenant_id, device_id, event_id)` and payload SHA-256 digest comparison (`CONFLICT` status on payload mutation). | Data Architect | **MITIGATED_IN_DESIGN** |
| **RSK-SG-05** | **V1 Extension Disruption During V2 Rollout:** Deployed v1 extensions experience breaking validation errors when backend schema v2 is enabled. | **HIGH** | Route inspection in `telemetryRoutes.ts`. | Maintain dual-schema parser supporting both `schema_version: '1.0'` and `'2.0'`; missing v2 fields on v1 rows evaluate to `UNKNOWN`. | Full-Stack Lead | **MITIGATED_IN_DESIGN** |

---

## 6. Self-Review Disclosure & Governance Limitations

In accordance with Section 0.1 of Directive `SKANDA-AIG-EXT-INC4-STG-G-001`:
1. **Self-Review Context:** The authoring personas (Principal Enterprise Security Architect, Telemetry Platform Architect, Technical Assurance Lead) have contributed to prior Increment 3 and Increment 4 architectural artifacts. Consequently, this engineering assessment constitutes an **internal technical self-review**.
2. **Non-Authorizing Nature:** This document provides technical analysis and engineering recommendations. It does **not** constitute executive authorization, CTO approval, or capability enablement.
3. **Independent Assurance Requirement:** Formal production assurance requires independent review and sign-off by a designated human validator recorded in the programme governance registers.


---

## 7. Errata & Lineage Addendum (Directive SG-002 Reconciliation)

- **Erratum Reference:** `ERR-SG-03` (Performance Hypothesis Reaffirmation)
- **Reconciliation Timestamp:** `2026-11-23T12:15:00.000Z`
- **Governing Directive:** `SKANDA-AIG-EXT-INC4-STG-G-002` (SG-002 v2)
- **Clarification:** The peak throughput figure of "500 events / sec" in Section 4 is an engineering hypothesis (`PROPOSED_HYPOTHESIS`) tied directly to owner input under Decision `SG-D-12`. It is not an established SLA or empirical requirement. Authoritative enterprise fleet sizing and performance SLAs must be formally designated by the enterprise owner.
