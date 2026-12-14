# CAPABILITY AUTHORIZATION FREEZE MATRIX

```
================================================================================
RECORD IDENTIFIER   : SKD-AIG-P0.2-DOC-011
PROGRAMME           : Skanda AI Guardian (Enterprise DLP / Increment 4)
DOCUMENT VERSION    : 0.1
CREATION DATE       : 2026-11-24
CLASSIFICATION      : RESTRICTED – INTERNAL GOVERNANCE ONLY
RESPONSIBLE ROLE    : Programme Governance & Executive Authorization
APPROVAL STATUS     : NOT_APPROVED – PENDING HUMAN GOVERNANCE RATIFICATION
EVIDENCE REFERENCES : SKD-AIG-P0.2-DOC-002; SKD-AIG-P0.2-DOC-006;
                      SKD-AIG-P0.2-DOC-007; SKD-AIG-P0.2-DOC-008;
                      SKD-AIG-P0.2-DOC-009; SKD-AIG-P0.2-DOC-010;
                      EMPLOYEE_MONITORING_PRIVACY_STANDARD.md
CHANGE HISTORY      : 2026-11-24 v0.1 Master Capability Freeze under Directive P0.2
================================================================================
```

---

## 1. GOVERNANCE PRINCIPLES & INTERPRETATION RULES

This matrix constitutes the authoritative master data repository for all functional, architectural, and security capabilities of the Skanda AI Guardian programme. 

> [!CAUTION]
> **Zero Implementation Authority Conferred:**
> Per Directive P0.2 Section 10, this matrix **reads authority evidence and grants nothing**. No technical report, passing unit test, or predecessor document substitutes for explicit human executive authorization. Because zero human authorizations meeting criteria `HA-1` through `HA-8` have been submitted (`NO_NEW_AUTHORIZATION_EVIDENCE_RECEIVED`), the **effective permission across all capabilities remains strictly `NO`**.

### 1.1 Capability Classification Definitions
- **AUTHORIZED:** Explicit, verified human approval satisfying all criteria `HA-1` through `HA-8` exists, and all dependent approval gates are verified `MET`. *(Currently: 0 capabilities).*
- **CONDITIONALLY_AUTHORIZED:** Verified human approval exists containing explicit operational prerequisites recorded verbatim. *(Currently: 0 capabilities).*
- **DESIGN_ONLY:** Functional design specifications exist in baseline documentation, but human authorization is incomplete or pending. *(Currently: 17 capabilities).*
- **BLOCKED:** Substantive architectural, platform, or regulatory prerequisites prevent implementation regardless of human approval. *(Currently: 6 capabilities).*
  - `AIG-CAP-19` (Employee Monitoring) is permanently **BLOCKED** by the platform privacy boundary.
  - Core inspection capabilities are **BLOCKED** by Critical Platform Vulnerability `AIG-RR-001` (Permissive Unknown-Role Fallback) until `AIG-DEC-007` is resolved.

---

## 2. MASTER CAPABILITY AUTHORIZATION MATRIX

Every AI Guardian capability is defined as master data below, cross-referencing dependent gates, stakeholder decisions, residual risks, and effective permissions:

| Capability ID | Capability Name & Description | Inc 4 Scope | Governance Classification | Evidence & Authority Status | Dependent Gates | Dependent Decisions | Dependent Risks | Effective Permission |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| **AIG-CAP-01** | **Local DLP Engine:** Client-side regex & keyword matching | `IN_SCOPE_INC4` | `BLOCKED` | Approval `OPEN`; Blocked by `AIG-RR-001` | `GATE-01`, `04`, `05` | `DEC-001`, `DEC-007` | `RR-001`, `RR-008` | **NO** |
| **AIG-CAP-02** | **Sensitive-Data Classification:** PII/PCI pattern evaluation | `IN_SCOPE_INC4` | `BLOCKED` | Approval `OPEN`; Blocked by `AIG-RR-001` | `GATE-01`, `04`, `05` | `DEC-001`, `DEC-007` | `RR-001`, `RR-008` | **NO** |
| **AIG-CAP-03** | **Browser AI Adapters:** DOM hooks for ChatGPT, Claude, etc. | `IN_SCOPE_INC4` | `BLOCKED` | Approval `OPEN`; Blocked by `AIG-RR-001` | `GATE-01`, `04`, `05` | `DEC-007`, `DEC-008` | `RR-001`, `RR-007` | **NO** |
| **AIG-CAP-04** | **Submission Interception:** Synchronous form event halts | `IN_SCOPE_INC4` | `BLOCKED` | Approval `OPEN`; Blocked by `AIG-RR-001` | `GATE-01`, `04`, `05` | `DEC-007`, `DEC-008` | `RR-001`, `RR-008` | **NO** |
| **AIG-CAP-05** | **Attachment Inspection:** WebWorker parsing of PDF/DOCX | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Spec in INC4-003 | `GATE-01`, `04` | `DEC-001`, `DEC-008` | `RR-009` | **NO** |
| **AIG-CAP-06** | **Clipboard Inspection:** Synchronous paste event intercept | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Spec in INC4-003 | `GATE-01`, `04` | `DEC-001`, `DEC-008` | `RR-010` | **NO** |
| **AIG-CAP-07** | **Policy Enforcement Engine:** Framework orchestrating actions | `IN_SCOPE_INC4` | `BLOCKED` | Approval `OPEN`; Blocked by `AIG-RR-001` | `GATE-01`, `04`, `05` | `DEC-005`, `DEC-007` | `RR-001`, `RR-018` | **NO** |
| **AIG-CAP-08** | **Enforcement Action: ALLOW:** Transparent pass-through | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Sub-action of CAP-07 | `GATE-01`, `04` | `DEC-008` | `RR-008` | **NO** |
| **AIG-CAP-09** | **Enforcement Action: WARN:** User prompt warning dialogue | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Sub-action of CAP-07 | `GATE-01`, `04` | `DEC-006`, `DEC-008` | `RR-019` | **NO** |
| **AIG-CAP-10** | **Enforcement Action: BLOCK:** Hard cancellation of submit/paste | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Sub-action of CAP-07 | `GATE-01`, `04` | `DEC-001`, `DEC-008` | `RR-008`, `RR-010` | **NO** |
| **AIG-CAP-11** | **Enforcement Action: REDACT:** Client in-memory text scrubbing | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Sub-action of CAP-07 | `GATE-01`, `04` | `DEC-001`, `DEC-008` | `RR-008` | **NO** |
| **AIG-CAP-12** | **Enforcement Action: UNAVAILABLE:** Fail-closed safety fallback | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Sub-action of CAP-07 | `GATE-01`, `04` | `DEC-005`, `DEC-008` | `RR-009` | **NO** |
| **AIG-CAP-13** | **Privacy-Safe Telemetry:** Aggregated device-level security metrics | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Spec in INC4-006 | `GATE-01`, `02`, `06` | `DEC-001`, `DEC-002` | `RR-006`, `RR-012` | **NO** |
| **AIG-CAP-14** | **Device Management & Enrollment:** Hardware device registration | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Spec in INC2-001 | `GATE-01`, `05` | `DEC-004`, `DEC-007` | `RR-002`, `RR-005` | **NO** |
| **AIG-CAP-15** | **Signed Policy Distribution:** Monotonic JWS bundle delivery | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Spec in INC3-001 | `GATE-01`, `03`, `04` | `DEC-004`, `DEC-008` | `RR-004`, `RR-017` | **NO** |
| **AIG-CAP-16** | **Telemetry Schema v2:** JSON schema for pseudonymous events | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Draft schema in repo | `GATE-01`, `02`, `06` | `DEC-002`, `DEC-003` | `RR-012`, `RR-016` | **NO** |
| **AIG-CAP-17** | **Real-Time Monitoring (RTM):** Live SOC dashboard aggregation | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Spec in RTM-001 | `GATE-01`, `06` | `DEC-001`, `DEC-008` | `RR-016` | **NO** |
| **AIG-CAP-18** | **Alerting & Incident Management:** SOC alert queues & webhooks | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Spec in RTM-002 | `GATE-01`, `06` | `DEC-008` | `RR-019` | **NO** |
| **AIG-CAP-19** | **Employee Monitoring:** User-attributed surveillance / keystrokes | `OUT_OF_SCOPE` | **`BLOCKED`** | **Barred by Platform Privacy Boundary** | `GATE-02` | `DEC-001`, `DEC-006` | `RR-011` | **NO** |
| **AIG-CAP-20** | **GRC Platform Integration:** Binding alerts to risk registry | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Core GRC schema | `GATE-01`, `07` | `DEC-007`, `DEC-008` | `RR-015` | **NO** |
| **AIG-CAP-21** | **Enterprise Deployment:** Intune/GPO extension distribution | `IN_SCOPE_INC4` | `DESIGN_ONLY` | Approval `OPEN`; Deployment guides | `GATE-01`, `07`, `08` | `DEC-006`, `DEC-008` | `RR-007`, `RR-021` | **NO** |
| **AIG-CAP-22** | **Production Cryptographic Key Activation:** KMS root unlock | `IN_SCOPE_INC4` | `BLOCKED` | **Blocked by Missing Key Ceremony** | `GATE-01`, `03`, `08` | `DEC-004`, `DEC-005` | `RR-004`, `RR-020` | **NO** |
| **AIG-CAP-23** | **Browser Extension Store Publication:** Chrome Web Store pack | `OUT_OF_SCOPE` | `DESIGN_ONLY` | Approval `OPEN`; Deferred to Pilot exit | `GATE-01`, `08` | `DEC-008` | `RR-007`, `RR-021` | **NO** |

---

## 3. CANONICAL GATE MAPPING & DEPENDENCY AUDIT

Every capability row in the master table is bound to the canonical gate register (`AIG-GATE-01` to `AIG-GATE-08`):

1. **AIG-GATE-01 (Executive Authorization):** Blocks all 23 capabilities until `AIG-DEC-008` is ratified.
2. **AIG-GATE-02 (Privacy & Workplace Governance):** Blocks `AIG-CAP-13`, `AIG-CAP-16`, and permanently blocks `AIG-CAP-19`.
3. **AIG-GATE-03 (Cryptographic Trust & KMS):** Blocks `AIG-CAP-15` and `AIG-CAP-22`.
4. **AIG-GATE-04 (Core DLP Architecture):** Blocks client-side engines `AIG-CAP-01` through `AIG-CAP-12`.
5. **AIG-GATE-05 (Platform RBAC Integrity):** Blocks all live routes (`AIG-CAP-01`, `02`, `03`, `04`, `07`, `14`) due to open Critical finding `AIG-RR-001`.
6. **AIG-GATE-06 (Telemetry Pipeline Security):** Blocks ingestion and monitoring `AIG-CAP-13`, `16`, `17`, `18`.
7. **AIG-GATE-07 (Customer Pilot Authorization):** Prerequisite for enterprise deployment `AIG-CAP-20` and `AIG-CAP-21`.
8. **AIG-GATE-08 (Independent Assurance):** Mandatory entry criterion for production release and publication (`AIG-CAP-22`, `AIG-CAP-23`).

---

## 4. ATTESTATION OF ZERO INFERRED AUTHORITY

```
================================================================================
TOTAL CAPABILITIES CATALOGED : 23
CAPABILITIES AUTHORIZED      : 0
CAPABILITIES BLOCKED         : 6 (AIG-CAP-01, 02, 03, 04, 07, 19, 22)
CAPABILITIES DESIGN_ONLY     : 17
EFFECTIVE PERMISSION LEVEL   : NO (100% OF CAPABILITIES STRICTLY PROHIBITED)
================================================================================
```
This freeze matrix remains in effect until superseded by an authorized directive containing verified human governance signatures.
