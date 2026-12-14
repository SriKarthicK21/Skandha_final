# DEPENDENCY-BASED IMPLEMENTATION ROADMAP

```
================================================================================
RECORD IDENTIFIER   : SKD-AIG-P0.2-DOC-012
PROGRAMME           : Skanda AI Guardian (Enterprise DLP / Increment 4)
DOCUMENT VERSION    : 0.1
CREATION DATE       : 2026-11-24
CLASSIFICATION      : RESTRICTED – INTERNAL GOVERNANCE ONLY
RESPONSIBLE ROLE    : Programme Architecture & Engineering Management
APPROVAL STATUS     : NOT_APPROVED – PENDING HUMAN GOVERNANCE AUTHORIZATION
EVIDENCE REFERENCES : SKD-AIG-P0.2-DOC-002; SKD-AIG-P0.2-DOC-006;
                      SKD-AIG-P0.2-DOC-007; SKD-AIG-P0.2-DOC-008;
                      SKD-AIG-P0.2-DOC-009; SKD-AIG-P0.2-DOC-010;
                      SKD-AIG-P0.2-DOC-011; INC4-006 Baseline Assessment
CHANGE HISTORY      : 2026-11-24 v0.1 Master Dependency Roadmap under Directive P0.2
================================================================================
```

---

## 1. ROADMAP METHODOLOGY & GOVERNANCE RULES

Per Directive P0.2 Section 11, this roadmap models engineering execution strictly through **structural dependency relationships**. 

> [!IMPORTANT]
> **Zero Fabricated Schedules or Effort Estimates:**
> In compliance with Section 11.2, this roadmap contains **no fabricated calendar dates, durations, sprint numbers, or person-hour estimates**. Progression is determined solely by the fulfillment of technical prerequisites, verified artifact hashes, and human governance decisions.

### 1.1 Readiness State Definition
- **NOT_READY:** One or more entry criteria, dependent gates, stakeholder decisions, or residual risks remain open or unmitigated. *(Currently: 14 of 14 phases).*
- **READY_FOR_HUMAN_REVIEW:** All technical and governance entry criteria are verified by primary evidence; awaiting human decision to authorize initiation. *(Currently: 0 phases).*
- **IN_PROGRESS:** Phase active under an authorized engineering directive. *(Currently: 0 phases).*
- **COMPLETED:** All exit criteria verified; sign-off recorded in authoritative baseline. *(Currently: 0 phases).*

---

## 2. RECONCILIATION WITH PREDECESSOR INCREMENTS (STAGE G & RTM)

A structural audit of predecessor records (`Stage G`, `INC4-001` through `INC4-007`, and `RTM-001/002`) identified material sequencing discrepancies between database migration numbering and technical dependency order:

### 2.1 The Migration Numbering Inversion Discrepancy
- **Predecessor Inversion:** Earlier branches attempted to execute Real-Time Monitoring database migrations (`RTM-001`, telemetry events) and customer tenant provisioning before platform-wide RBAC containment (`INC-RBAC-LMR-002`) and cryptographic trust infrastructure were established.
- **Dependency Correction:** In strict architectural dependency order, platform authorization integrity (`AIG-PH-03`) and root cryptographic signing (`AIG-PH-04`) must precede device enrollment (`AIG-PH-10`) and telemetry ingestion (`AIG-PH-09`). Database migrations must be re-sequenced to align with this dependency order once the formal Migration Owner is designated.

---

## 3. DEPENDENCY GRAPH & CRITICAL PATH ANALYSIS

The dependency graph below depicts the complete 14-phase workflow. The **Dependency-Only Critical Path** represents the longest unbroken sequence of blocking prerequisites from programme inception to production release.

```mermaid
flowchart TD
    classDef blocked fill:#fee2e2,stroke:#ef4444,stroke-width:2px;
    classDef critPath fill:#fef3c7,stroke:#f59e0b,stroke-width:3px;

    PH01["AIG-PH-01<br/>Governance Charter"]:::critPath
    PH02["AIG-PH-02<br/>Privacy & Legal"]:::blocked
    PH03["AIG-PH-03<br/>Platform RBAC Fix"]:::critPath
    PH04["AIG-PH-04<br/>Cryptographic Trust"]:::critPath
    PH05["AIG-PH-05<br/>Core DLP Engine"]:::critPath
    PH06["AIG-PH-06<br/>Browser Adapters"]:::critPath
    PH07["AIG-PH-07<br/>Attachment & Clip"]:::blocked
    PH08["AIG-PH-08<br/>Policy Enforcement"]:::critPath
    PH09["AIG-PH-09<br/>Telemetry Pipeline"]:::blocked
    PH10["AIG-PH-10<br/>Device Enrollment"]:::critPath
    PH11["AIG-PH-11<br/>RTM Integration"]:::blocked
    PH12["AIG-PH-12<br/>GRC Platform Sync"]:::blocked
    PH13["AIG-PH-13<br/>Enterprise Pilot"]:::critPath
    PH14["AIG-PH-14<br/>Production Release"]:::critPath

    PH01 --> PH02
    PH01 --> PH03
    PH03 --> PH04
    PH04 --> PH05
    PH05 --> PH06
    PH06 --> PH07
    PH05 --> PH08
    PH06 --> PH08
    PH07 --> PH08
    PH02 --> PH09
    PH08 --> PH09
    PH04 --> PH10
    PH08 --> PH10
    PH09 --> PH11
    PH10 --> PH11
    PH11 --> PH12
    PH08 --> PH13
    PH10 --> PH13
    PH11 --> PH13
    PH13 --> PH14
```

### 3.1 The Dependency-Only Critical Path (9 Consecutive Phases)
$$\mathbf{PH\text{-}01} \longrightarrow \mathbf{PH\text{-}03} \longrightarrow \mathbf{PH\text{-}04} \longrightarrow \mathbf{PH\text{-}05} \longrightarrow \mathbf{PH\text{-}06} \longrightarrow \mathbf{PH\text{-}08} \longrightarrow \mathbf{PH\text{-}10} \longrightarrow \mathbf{PH\text{-}13} \longrightarrow \mathbf{PH\text{-}14}$$
Any delay or unfulfilled gate along this 9-phase spine directly delays enterprise production readiness.

---

## 4. DETAILED PHASE SPECIFICATIONS (14 MASTER PHASES)

---

### AIG-PH-01: Governance & Programme Charter Authorization
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-GATE-01`, `AIG-DEC-008`).
- **Entry Criteria:** Receipt of completed INC4-005 invocation template signed by Executive Sponsor.
- **Required Authorization:** `AIG-GATE-01`, Decision `AIG-DEC-008`.
- **Technical Dependencies:** None (Root governance phase).
- **Deliverables:** Ratified Increment 4 Programme Charter; formal designation of authority holders.
- **Security Acceptance:** Verification of criteria `HA-1` through `HA-8` on sponsor signature.
- **Exit Criteria:** Programme transitioned from Mode D to Mode C; write sets established.
- **Residual Risks Addressed:** `AIG-RR-003`.

---

### AIG-PH-02: Privacy & Workplace Legal Governance
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-01`, `AIG-GATE-02`, `AIG-DEC-001`, `AIG-DEC-002`, `AIG-DEC-003`).
- **Entry Criteria:** Completion of `AIG-PH-01`; DPO and Legal review initiated.
- **Required Authorization:** `AIG-GATE-02`, Decisions `AIG-DEC-001`, `AIG-DEC-002`, `AIG-DEC-003`.
- **Technical Dependencies:** `AIG-PH-01`.
- **Deliverables:** Formal Data Protection Impact Assessment (DPIA); Transfer Impact Assessment (TIA); Layer 1 Privacy Charter.
- **Security Acceptance:** Signed confirmation that `AIG-CAP-19` (Employee Monitoring) remains permanently disabled.
- **Exit Criteria:** DPO and General Counsel sign-off on Telemetry Schema v2 scope.
- **Residual Risks Addressed:** `AIG-RR-011`, `AIG-RR-012`, `AIG-RR-013`, `AIG-RR-014`.

---

### AIG-PH-03: Platform RBAC & Identity Hardening
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-01`, `AIG-GATE-05`, `AIG-DEC-007`).
- **Entry Criteria:** Authorized Security Containment Directive for `server/rbac/permissions.ts`.
- **Required Authorization:** `AIG-GATE-05`, Decision `AIG-DEC-007`.
- **Technical Dependencies:** `AIG-PH-01`.
- **Deliverables:** Applied fail-closed patch to `permissions.ts` (per `SKD-AIG-P0.2-DOC-006`); elimination of dev token endpoints.
- **Security Acceptance:** 100% pass on synthetic negative RBAC regression suite (403 Forbidden on unknown roles).
- **Exit Criteria:** Verification by automated test suite on disposable database; authoritative DB unchanged.
- **Residual Risks Addressed:** `AIG-RR-001`, `AIG-RR-002`.

---

### AIG-PH-04: Cryptographic Trust & KMS Infrastructure Setup
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-03`, `AIG-GATE-03`, `AIG-DEC-004`).
- **Entry Criteria:** Completion of `AIG-PH-03`; CISO selection of KMS vs. HSM architecture.
- **Required Authorization:** `AIG-GATE-03`, Decision `AIG-DEC-004`.
- **Technical Dependencies:** `AIG-PH-03`.
- **Deliverables:** Cloud KMS / HSM key provisioning; execution of dual-custody key ceremony; Root Trust Manifest insertion.
- **Security Acceptance:** FIPS 140-2 Level 3 validation receipt; ceremony witness logs cryptographically hashed.
- **Exit Criteria:** Production root public key anchored in `TrustManifestService`.
- **Residual Risks Addressed:** `AIG-RR-004`, `AIG-RR-020`.

---

### AIG-PH-05: Core DLP Engine & Pattern Matching
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-04`, `AIG-GATE-04`).
- **Entry Criteria:** Completion of `AIG-PH-04`; secure local development environment initialized.
- **Required Authorization:** `AIG-GATE-04`.
- **Technical Dependencies:** `AIG-PH-04`.
- **Deliverables:** In-memory regex engine; Luhn / PII / PCI classifiers; ReDoS protection guards.
- **Security Acceptance:** Classification benchmarks under 15ms per 10KB string; zero catastrophic backtracking.
- **Exit Criteria:** 100% pass across 200+ synthetic test cases; zero remote network calls from classifier.
- **Residual Risks Addressed:** `AIG-RR-008`.

---

### AIG-PH-06: Browser Adapters & Submission Interception
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-05`).
- **Entry Criteria:** Completion of `AIG-PH-05`.
- **Required Authorization:** `AIG-GATE-04`.
- **Technical Dependencies:** `AIG-PH-05`.
- **Deliverables:** Manifest V3 content scripts; DOM mutation observers for ChatGPT, Claude, Gemini web interfaces.
- **Security Acceptance:** Interception halts form submission event synchronously before network request dispatched.
- **Exit Criteria:** Automated end-to-end browser tests verifying form halt on prompt trigger.
- **Residual Risks Addressed:** `AIG-RR-007`, `AIG-RR-008`.

---

### AIG-PH-07: Attachment & Clipboard Deep Inspection
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-06`).
- **Entry Criteria:** Completion of `AIG-PH-06`.
- **Required Authorization:** `AIG-GATE-04`.
- **Technical Dependencies:** `AIG-PH-06`.
- **Deliverables:** Isolated WebWorker for PDF/DOCX binary text extraction; synchronous clipboard paste interceptor.
- **Security Acceptance:** 10MB memory ceiling enforced; timeouts default to `UNAVAILABLE` without freezing tab.
- **Exit Criteria:** Zero clipboard race leaks across 1,000 synthetic test cycles.
- **Residual Risks Addressed:** `AIG-RR-009`, `AIG-RR-010`.

---

### AIG-PH-08: Policy Enforcement Engine (ALLOW, WARN, BLOCK, REDACT)
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-05`, `AIG-PH-06`, `AIG-PH-07`).
- **Entry Criteria:** Completion of `AIG-PH-05`, `06`, and `07`.
- **Required Authorization:** `AIG-GATE-04`.
- **Technical Dependencies:** `AIG-PH-05`, `AIG-PH-06`, `AIG-PH-07`.
- **Deliverables:** Central policy arbiter enforcing actions; user dialog modals for `WARN`; client text replacement for `REDACT`.
- **Security Acceptance:** Strict fail-closed fallback to `UNAVAILABLE` if policy bundle corrupted or epoch stale.
- **Exit Criteria:** Enforcement action matrix passing 100% of synthetic test scenarios.
- **Residual Risks Addressed:** `AIG-RR-017`.

---

### AIG-PH-09: Privacy-Safe Telemetry Pipeline & Schema v2
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-02`, `AIG-PH-08`, `AIG-GATE-06`).
- **Entry Criteria:** Completion of `AIG-PH-02` (DPO sign-off) and `AIG-PH-08`.
- **Required Authorization:** `AIG-GATE-06`, Decision `AIG-DEC-002`.
- **Technical Dependencies:** `AIG-PH-02`, `AIG-PH-08`.
- **Deliverables:** Telemetry Schema v2 validator; server ingestion endpoint; Redis replay protection cache (RFC 9449 DPoP).
- **Security Acceptance:** Automated schema validation rejecting any payload containing `userId`, email, or raw text.
- **Exit Criteria:** Ingestion pipeline sustaining 5,000 requests/sec with zero dropped events.
- **Residual Risks Addressed:** `AIG-RR-006`, `AIG-RR-012`, `AIG-RR-016`.

---

### AIG-PH-10: Device Enrollment & Identity Attestation
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-04`, `AIG-PH-08`, `AIG-GATE-05`).
- **Entry Criteria:** Completion of `AIG-PH-04` and `AIG-PH-08`.
- **Required Authorization:** `AIG-GATE-05`.
- **Technical Dependencies:** `AIG-PH-04`, `AIG-PH-08`.
- **Deliverables:** WebCrypto hardware attestation client; device registration API; device status tracking.
- **Security Acceptance:** Non-attested or synthetic device identifiers rejected with 401 Unauthorized.
- **Exit Criteria:** Disconnected devices display `"Not reporting since <timestamp>"` (never described as "protected").
- **Residual Risks Addressed:** `AIG-RR-005`.

---

### AIG-PH-11: Real-Time Monitoring (RTM) Integration
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-09`, `AIG-PH-10`, `AIG-GATE-06`).
- **Entry Criteria:** Completion of `AIG-PH-09` and `AIG-PH-10`.
- **Required Authorization:** `AIG-GATE-06`.
- **Technical Dependencies:** `AIG-PH-09`, `AIG-PH-10`.
- **Deliverables:** SOC administrative dashboard; anonymized aggregated incident views; alert threshold manager.
- **Security Acceptance:** Strict k-anonymity ($k \ge 5$) on all dashboard aggregate views; zero user drill-down.
- **Exit Criteria:** SOC alert dispatch verified via webhook with zero alert fatigue saturation.
- **Residual Risks Addressed:** `AIG-RR-019`.

---

### AIG-PH-12: Enterprise GRC & Risk Platform Integration
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-11`, `AIG-GATE-07`).
- **Entry Criteria:** Completion of `AIG-PH-11`.
- **Required Authorization:** `AIG-GATE-07`.
- **Technical Dependencies:** `AIG-PH-11`.
- **Deliverables:** Risk register linkage; ISO 42001 AI governance control mapping; continuous compliance metrics.
- **Security Acceptance:** Multi-tenant row-level security audit verifying zero cross-tenant metadata leakage.
- **Exit Criteria:** 100% pass on cross-tenant regression tests (12+ test cases).
- **Residual Risks Addressed:** `AIG-RR-015`.

---

### AIG-PH-13: Customer Enterprise Pilot (Layer 2 Governance)
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-08`, `AIG-PH-10`, `AIG-PH-11`, `AIG-GATE-07`, `AIG-DEC-006`).
- **Entry Criteria:** Completion of Phases 01 through 12; customer tenant execution of Layer 2 Monitoring Charter.
- **Required Authorization:** `AIG-GATE-07`, Decision `AIG-DEC-006`.
- **Technical Dependencies:** `AIG-PH-08`, `AIG-PH-10`, `AIG-PH-11`.
- **Deliverables:** Customer-specific pilot bundle; Enterprise GPO / Intune force-install deployment guide.
- **Security Acceptance:** Customer DPO and Works Council formal co-determination sign-off.
- **Exit Criteria:** 30-day sandboxed pilot completed with zero security incidents and verified employee notice delivery.
- **Residual Risks Addressed:** `AIG-RR-007`.

---

### AIG-PH-14: Production Release & Independent Assurance
- **Readiness State:** `NOT_READY` (Blocked by: `AIG-PH-13`, `AIG-GATE-08`, `AIG-DEC-005`).
- **Entry Criteria:** Successful completion of `AIG-PH-13`; commissioning of independent external security audit.
- **Required Authorization:** `AIG-GATE-08`, Decision `AIG-DEC-005`.
- **Technical Dependencies:** `AIG-PH-13`.
- **Deliverables:** Third-Party Security & Privacy Audit Report; Production Activation Lock release token; Chrome Web Store pack.
- **Security Acceptance:** Zero open Critical or High external audit findings; CISO + DPO cryptographic dual sign-off.
- **Exit Criteria:** Activation Lock transitioned from `ENGAGED` to `DISENGAGED` under strict production monitoring.
- **Residual Risks Addressed:** `AIG-RR-018`, `AIG-RR-021`.
