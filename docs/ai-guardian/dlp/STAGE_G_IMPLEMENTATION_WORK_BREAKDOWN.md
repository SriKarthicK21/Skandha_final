# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# TELEMETRY SCHEMA V2: IMPLEMENTATION WORK BREAKDOWN STRUCTURE (SG-0 TO SG-9)

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-001` (Sections 14, 16.7)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T11:25:00.000Z`
- **Assessor Working Personas:** Principal Enterprise Security Architect, Technical Project Lead, Quality Assurance Architect *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Implementation Status:** `DESIGN ONLY – NO IMPLEMENTATION AUTHORIZED`

---

## 1. Execution Dependency Graph

The execution sequence is dictated by architectural dependencies between contracts, validation, persistence, and reliability mechanisms.

```
       [SG-0: Architecture, Assessment & Gated Specification] (COMPLETE)
                                 |
                                 v
          [SG-1: Schema v2 TypeScript Types & Interface Contracts]
                                 |
                 +---------------+---------------+
                 |                               |
                 v                               v
    [SG-2: Runtime Validation &     [SG-5: Database DDL Migration &
      Positive Privacy Allowlist]     Persistence Optimization]
                 |                               |
                 +---------------+---------------+
                                 |
                                 v
        [SG-4: Cryptographic Device & Tenant Attribution Enforcement]
                                 |
                                 v
        [SG-6: Idempotency Key Engine, Replay & Conflict Detection]
                                 |
                                 v
        [SG-3: Ingestion Pipeline & Express Route Integration]
                                 |
                 +---------------+---------------+
                 |                               |
                 v                               v
    [SG-7: Security & Privacy Red-Team]  [SG-8: Backward Compatibility &
      Canary Verification Suite]           Regression Verification]
                 |                               |
                 +---------------+---------------+
                                 |
                                 v
        [SG-9: Technical Acceptance Evidence & Dossier Assembly]
                                 |
                                 v
                 (HUMAN EXECUTIVE APPROVAL GATE)
```

---

## 2. Detailed Work Package Specifications

### SG-0: Architecture, Preflight & Gated Specification
- **Scope:** Repository preflight, existing telemetry inventory, performance budgets, 15-step validation sequence, migration DDL design, test planning, authorization register.
- **Status:** **`COMPLETE (MODE D)`**
- **Artifacts:** Deliverables 1 through 8 in `docs/ai-guardian/dlp/`.
- **Files Modified:** Documentation and scratch only. Zero application source modifications.

---

### SG-1: Schema v2 TypeScript Types & Interface Contracts
- **Scope:** Define strongly typed interfaces for Schema v2 wire envelopes, enforcement decisions, closed enums (`PlatformId`, `DecisionType`, `VerifiedOutcomeType`), and batch result contracts.
- **Dependencies:** SG-0.
- **Files to Extend:** `server/services/aiGuardian/telemetry/types.ts`.
- **New Files Required:** None.
- **Target Test Coverage:** `SG-UNIT-01`, `SG-UNIT-02`, `SG-UNIT-04`.
- **Security & Privacy Controls:** Enforce closed enums; strictly prohibit free-text string fields.
- **Required Stage G Permissions:** `SG-P-02` (Shared telemetry contract).
- **Parent INC4 Dependency:** INC4-Gate-G, INC4-P-08.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE` (Pending human approval of `SG-P-02`).

---

### SG-2: Runtime Validation & Positive Privacy Allowlist
- **Scope:** Implement positive allowlist filtering, closed enum validation, payload size bounding, and unknown-property suppression in `privacyGuard.ts`.
- **Dependencies:** SG-1.
- **Files to Extend:** `server/services/aiGuardian/telemetry/privacyGuard.ts`, `server/middleware/telemetryValidationMiddleware.ts`.
- **New Files Required:** None.
- **Target Test Coverage:** `SG-UNIT-03`, `SG-UNIT-05`, `SG-SEC-02`, `SG-PRV-02`.
- **Security & Privacy Controls:** Class A denylist filtering; anti-reflection rule for unknown properties.
- **Required Stage G Permissions:** `SG-P-01` (Server source).
- **Parent INC4 Dependency:** INC4-Gate-G, INC4-P-08.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE`.

---

### SG-3: Ingestion Pipeline & Route Integration
- **Scope:** Integrate the 15-step validation sequence into Express router `/api/v1/ai-guardian/telemetry/events/batch`; handle version negotiation, capability-lock check (`LIVE_TELEMETRY_INGESTION`), and batch multi-status response assembly.
- **Dependencies:** SG-4, SG-5, SG-6.
- **Files to Extend:** `server/routes/telemetryRoutes.ts`, `server/services/aiGuardian/telemetry/ingestionService.ts`.
- **New Files Required:** None.
- **Target Test Coverage:** `SG-INT-01`, `SG-INT-05`, `SG-SEC-04`, `SG-SEC-05`.
- **Security & Privacy Controls:** Stream size cap (256 KB), rate limiting, fail-closed transaction commit.
- **Required Stage G Permissions:** `SG-P-01`.
- **Parent INC4 Dependency:** INC4-Gate-G, INC4-P-08.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE`.

---

### SG-4: Cryptographic Device & Tenant Attribution Enforcement
- **Scope:** Enforce server-side tenant binding from device session tokens; reject client-asserted tenant IDs; verify device lifecycle status (`ACTIVE` vs `REVOKED`); validate tenant policy/rule catalog references.
- **Dependencies:** SG-1.
- **Files to Extend:** `server/middleware/deviceAuthMiddleware.ts`.
- **New Files Required:** None.
- **Target Test Coverage:** `SG-INT-02`, `SG-SEC-03`.
- **Security & Privacy Controls:** Multi-tenant cryptographic containment; zero trust client tenant assertion.
- **Required Stage G Permissions:** `SG-P-01`.
- **Parent INC4 Dependency:** INC4-Gate-G, INC4-P-08.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE`.

---

### SG-5: Database DDL Migration & Persistence Optimization
- **Scope:** Implement additive migration `023_ai_guardian_stage_g_schema_v2.sql` creating table `aig_telemetry_events_v2`, unique constraint `(tenant_id, device_id, event_id)`, performance indexes, and unified view `aig_telemetry_events_unified`.
- **Dependencies:** SG-1.
- **Files to Extend:** None.
- **New Files Required:** `server/db/migrations/023_ai_guardian_stage_g_schema_v2.sql`.
- **Target Test Coverage:** `MIG-TEST-01` through `MIG-TEST-05`.
- **Security & Privacy Controls:** Parameterized execution; foreign key integrity; row-level tenant partitioning.
- **Required Stage G Permissions:** `SG-P-05` (Migration source creation), `SG-P-06` (Disposable rehearsal).
- **Parent INC4 Dependency:** INC4-Gate-G, INC4-P-05.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE`.

---

### SG-6: Idempotency Key Engine, Replay & Conflict Detection
- **Scope:** Extend `deduplicationService.ts` to compute SHA-256 canonical payload digests; return `DUPLICATE` on identical re-delivery; return `CONFLICT` and log audit alert on payload mutations.
- **Dependencies:** SG-5.
- **Files to Extend:** `server/services/aiGuardian/telemetry/deduplicationService.ts`.
- **New Files Required:** None.
- **Target Test Coverage:** `SG-INT-03`, `SG-INT-04`, `SG-SEC-01`.
- **Security & Privacy Controls:** Replay defense; deduplication retention window ($\ge 7$ days).
- **Required Stage G Permissions:** `SG-P-01`.
- **Parent INC4 Dependency:** INC4-Gate-G, INC4-P-08.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE`.

---

### SG-7: Security & Privacy Red-Team Canary Verification Suite
- **Scope:** Implement and execute automated synthetic canary red-team tests (`SG-PRV-01` to `SG-PRV-04`) asserting zero occurrence of Class A data in databases, WAL, logs, error responses, and audit records.
- **Dependencies:** SG-3.
- **Files to Extend:** None.
- **New Files Required:** `tests/ai-guardian/stage-g-telemetry-security-privacy.test.ts`.
- **Target Test Coverage:** All `SECURITY` and `PRIVACY` tests.
- **Security & Privacy Controls:** Byte-level automated verification of privacy boundaries.
- **Required Stage G Permissions:** `SG-P-07` (Test additions), `SG-P-08` (Scratch execution).
- **Parent INC4 Dependency:** INC4-Gate-G, INC4-P-11.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE`.

---

### SG-8: Backward Compatibility & Regression Verification
- **Scope:** Verify legacy Increment 3 v1 telemetry payload compatibility, rejection of mixed-version batches, and non-regression of `/heartbeat` and policy sync routes.
- **Dependencies:** SG-3.
- **Files to Extend:** None.
- **New Files Required:** `tests/ai-guardian/stage-g-telemetry-v1-compatibility.test.ts`.
- **Target Test Coverage:** `SG-REG-01`, `SG-REG-02`, `SG-REG-03`.
- **Security & Privacy Controls:** Non-disruption of active enterprise client fleets.
- **Required Stage G Permissions:** `SG-P-07`, `SG-P-08`.
- **Parent INC4 Dependency:** INC4-Gate-G, INC4-P-11.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE`.

---

### SG-9: Technical Acceptance Evidence & Verification Dossier
- **Scope:** Assemble cryptographic evidence dossier, test run logs, and verification certificates under the Count Invariant Oracle; present to human executive gate for formal acceptance.
- **Dependencies:** SG-7, SG-8.
- **Files to Extend:** `docs/ai-guardian/dlp/INC4_IMPLEMENTATION_LOG.md`.
- **New Files Required:** `docs/ai-guardian/dlp/STAGE_G_TECHNICAL_ACCEPTANCE_REPORT.md`.
- **Target Test Coverage:** Mathematical Count Invariant Oracle verification.
- **Security & Privacy Controls:** Formal human governance sign-off.
- **Required Stage G Permissions:** Formal Human Executive Gate Approval.
- **Parent INC4 Dependency:** INC4-Gate-G Complete.
- **Readiness State:** `BLOCKED_BY_GOVERNANCE`.

---

## 3. Programme Mapping & Crosswalk

### 3.1 Increment 4 Stage G Scope Boundary
In accordance with `INC4_DIRECTIVE_002.md`, `INC4_DIRECTIVE_006.md` Section 3, and `INC4_DIRECTIVE_007.md` Section 5:
- **Assigned Workstream:** Stage G corresponds to `WS-8` (Privacy-Safe Telemetry Pipeline) and `WS-9` (Security & Attribution Verification).
- **Extension-Side Scope Assignment:** Extension DOM listeners, UI dialogues, and attachment inspectors belong to Increment 4 Stages D & E. Stage G owns the **telemetry wire contract, client serialization utilities, and backend ingestion/persistence architecture**.

### 3.2 Real-Time Monitoring (RTM) Dependency Crosswalk
- **RTM Stage R0 (Foundations):** Depends only on the Increment 3 telemetry baseline and operational heartbeat. **Not blocked by Stage G.**
- **RTM Stage R1 (Telemetry Query APIs):** Requires `ENFORCEMENT_DECISION` fields, detector summaries, and platform breakdowns. **Technically blocked pending code implementation of SG-1 through SG-6.**
- **RTM Stage R2 (Sliding-Window KPIs):** Requires mathematical count invariants and v2 table indexes. **Technically blocked pending Stage G implementation.**
- **RTM Device Health & Offline Alerting:** Reuses Increment 3 heartbeat and health contracts. **Not blocked by Stage G.**
