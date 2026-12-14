# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# TELEMETRY SCHEMA V2: AUTHORIZATION REGISTER & GOVERNANCE BLOCKER MATRIX

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-001` (Sections 15, 16.8)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T11:30:00.000Z`
- **Assessor Working Personas:** Principal Enterprise Security Architect, Programme Governance Lead, Technical Assurance Specialist *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Implementation Authorization:** `STRICTLY NOT GRANTED` (All Stage G permissions evaluate to `NO (DEFAULT)`)

---

## 1. Parent Governance Lineage & Cryptographic Register Baseline

In strict accordance with Section 1.2 and Section 15, this authorization register is tied directly to the governing Increment 4 and Real-Time Monitoring (RTM) registers. **An RTM permission never authorizes an Increment 4 source code or schema modification.**

| Governing Register File | Relative Repository Path | Authoritative Cryptographic Digest (SHA-256) | Verified Gate Status |
|:---|:---|:---|:---|
| **INC4 Decisions Register** | `docs/ai-guardian/dlp/INC4_DECISIONS.md` | `0edbbeef817b1f6b041c22093c030c055aa4aa763daac9aca1a4f6a486597327` | `PROVISIONAL_PENDING_HUMAN` |
| **INC4 Human Approval Register**| `docs/ai-guardian/dlp/INC4_HUMAN_APPROVAL_REGISTER.md` | `e38d14b730a3deef87f78231781f64f10142a6f72d14f939630651540fc64cce` | `GATE_NOT_MET` |
| **INC4 Implementation Permissions**| `docs/ai-guardian/dlp/INC4_IMPLEMENTATION_PERMISSION_MATRIX.md` | `e8b396dd9ca1e719fcd6e748312ecb74338d70db288352e6f80cb59e882f06b1` | `ALL_PERMISSIONS_NO` |
| **INC4 Owner Actions Register** | `docs/ai-guardian/dlp/INC4_OWNER_ACTIONS.md` | `1fe69bcfaf849ec9e3bec38b34e662ead1c967b66fa43e8372a70188ce770cd9` | `ACTIONS_OUTSTANDING` |
| **RTM Decisions & Permissions** | `docs/ai-guardian/rtm/RTM_DECISIONS_AND_PERMISSIONS.md` | `a9353c43b4a6782eb6929dfff42e3aadbb51e3ee0a64d5934a9cb2405ed9465a` | `RTM_PERMISSIONS_NO` |
| **Stage G Sealed Test Plan** | `docs/ai-guardian/dlp/STAGE_G_TEST_AND_ASSURANCE_PLAN.md`| `5de0b559d73c62aeac06060f3002f8aa9c3ff393598acad248645e80215b8c19` | `SEAL_INTACT (TESTS_NOT_EXECUTED)` |

---

## 2. Stage G Permissions Matrix (`SG-P-01` to `SG-P-10`)

All implementation permissions evaluate to **`NO (DEFAULT)`**. An executor recommendation never confers authorization.

| Permission ID | Proposed Implementation Scope | Parent Dependency | Required Approving Authority | Current Status | Required Verification Evidence | Blocking Effect |
|:---|:---|:---|:---|:---|:---|:---|
| **`SG-P-01`** | Server source modifications (`ingestionService.ts`, `privacyGuard.ts`, `deviceAuthMiddleware.ts`). | INC4-Gate-G, INC4-P-08 | Lead Enterprise Security Architect & CTO | **`NO (DEFAULT)`** | Signed Invocation citing completed INC4-005 template. | Blocks `SG-2`, `SG-3`, `SG-4`, `SG-6`. |
| **`SG-P-02`** | Shared telemetry contract modification (`types.ts`). | INC4-Gate-G, INC4-P-08 | Principal Telemetry Platform Architect | **`NO (DEFAULT)`** | Signed Invocation with verified hash. | Blocks `SG-1`. |
| **`SG-P-03`** | Extension-side event emission and queue changes. | INC4-Gate-G, INC4-P-03 | Lead Browser Extension Architect | **`NO (DEFAULT)`** | Cross-increment architectural review. | Blocks extension client v2 emission. |
| **`SG-P-04`** | Dependency additions (e.g. validator libraries). | INC4-Gate-G, INC4-P-06 | Security Architect & DevSecOps Lead | **`NO (DEFAULT)`** | Package security risk assessment. | Enforces zero new runtime dependencies. |
| **`SG-P-05`** | Creation of additive migration source `023`. | INC4-Gate-G, INC4-P-05 | Principal Database Architect | **`NO (DEFAULT)`** | Formal schema change review. | Blocks migration file creation in `server/`. |
| **`SG-P-06`** | Disposable scratch database migration rehearsal. | INC4-Gate-G, INC4-P-05 | Quality Assurance Lead | **`NO (DEFAULT)`** | Scratch rehearsal harness approval. | Blocks disposable DB rehearsal. |
| **`SG-P-07`** | Creation of new test files in repository. | INC4-Gate-G, INC4-P-11 | Lead Quality Engineer | **`NO (DEFAULT)`** | Test harness review. | Blocks committing test files. |
| **`SG-P-08`** | Execution of existing tests in scratch environment. | Section 2 Invocation | Principal Assurance Lead | **`NO (DEFAULT)`** | Explicit "yes" in session Invocation block. | Tests remain `NOT_EXECUTED`. |
| **`SG-P-09`** | Local telemetry benchmark execution. | INC4-Gate-G | Performance Engineering Lead | **`NO (DEFAULT)`** | Benchmark harness approval. | Benchmarks remain unexecuted. |
| **`SG-P-10`** | Live telemetry enablement / Capability Unlock. | Parent Master Directive | **NEVER HONORED BY THIS CHAIN** | **`STRICTLY NEVER_HONORED`** | Production release gate signature. | Ingestion capability remains locked. |

---

## 3. Stage G Architectural Decisions Register (`SG-D-01` to `SG-D-12`)

Every technical decision contains concrete options, evaluated consequences, and a formal recommendation labelled `PROPOSED`. In the absence of signed human input, all decisions evaluate to **`PROVISIONAL`**.

| Decision ID | Decision Title & Scope | Evaluated Options | Engineering Recommendation | Gating Status | Cross-Decision Dependencies | Current Human Disposition |
|:---|:---|:---|:---|:---|:---|:---|
| **`SG-D-01`** | **Storage Architecture:** In-place `ALTER TABLE` vs. dedicated v2 table. | (A) In-place `ALTER TABLE aig_telemetry_events`; (B) Dedicated `aig_telemetry_events_v2` with unified view. | **PROPOSED: Option B (Dedicated table).** Guarantees zero locking on live v1 tables and clean index structures. | **GATING** | SG-P-05, SG-5 | **`PROVISIONAL`** |
| **`SG-D-02`** | **API Versioning:** Versioned payload vs. versioned endpoint. | (A) Versioned payload on `/api/v1/.../events/batch`; (B) New endpoint `/v2/events/batch`. | **PROPOSED: Option A (Versioned payload).** Preserves single hardened gateway URL; zero breaking changes. | **GATING** | SG-P-01, SG-3 | **`PROVISIONAL`** |
| **`SG-D-03`** | **Taxonomy & Clean-Interactions:** Child collection vs standalone events. | (A) Embedded collection on `ENFORCEMENT_DECISION`; (B) Separate `DLP_DETECTION` events; (C) `INTERACTION_INSPECTED`. | **PROPOSED: Option A.** Prevents event explosion. Clean interaction events (`INTERACTION_INSPECTED`) flagged `DEFERRED`. | **GATING** | `RTM-D-03`, SG-1 | **`PROVISIONAL`** |
| **`SG-D-04`** | **Unknown-Field Handling:** Rejection vs. silent discard. | (A) Reject individual event with error code; (B) Strip unknown fields silently. | **PROPOSED: Option A.** Enforces strict contract; prohibits reflecting field names in errors (anti-leak). | **GATING** | RSK-SG-01, SG-2 | **`PROVISIONAL`** |
| **`SG-D-05`** | **Batch, Event & Request Limits:** Sizing caps. | (A) 50 events / 256 KB batch / 8 KB event; (B) 100 events / 1 MB batch. | **PROPOSED: Option A.** Bounded memory footprint prevents DoS across enterprise multi-tenant fleet. | **GATING** | RSK-SG-03, SG-2 | **`PROVISIONAL`** |
| **`SG-D-06`** | **Telemetry Retention & Deletion Schedule:** Storage lifecycle. | (A) 90 days operational / 365 days compliance; (B) 30 days operational; (C) Indefinite. | **PROPOSED: Option A.** Satisfies enterprise audit compliance while limiting linkable identifier storage. | NON-GATING | `RTM-D-08`, GDPR | **`PROVISIONAL`** |
| **`SG-D-07`** | **Severity Calculation Ownership:** Server-derived vs client-asserted. | (A) Server-derived pure function of `(classification, decision)`; (B) Device-reported severity. | **PROPOSED: Option A.** Eliminates subjective or compromised device severity inflation. | **GATING** | `RTM-D-09`, SG-1 | **`PROVISIONAL`** |
| **`SG-D-08`** | **Timestamp Skew & Max Event Age:** Clock drift bounds. | (A) $\pm 300$ s skew, 86,400 s max age; (B) $\pm 60$ s skew; (C) Unbounded. | **PROPOSED: Option A.** Tolerates corporate mobile clock drift while defeating delayed replay attacks. | **GATING** | SG-SEC-01, SG-2 | **`PROVISIONAL`** |
| **`SG-D-09`** | **Deduplication Retention Window:** Idempotency window. | (A) 7 days (604,800 s); (B) 24 hours; (C) 30 days. | **PROPOSED: Option A.** Guarantees deduplication cache substantially exceeds max accepted event age (24 h). | **GATING** | RSK-SG-04, SG-6 | **`PROVISIONAL`** |
| **`SG-D-10`** | **Shared-Contract Placement:** Module location. | (A) `server/services/aiGuardian/telemetry/types.ts` with extension build export; (B) Separate monorepo package. | **PROPOSED: Option A.** Avoids monorepo refactoring and dependency build complexity. | **GATING** | SG-P-02, SG-1 | **`PROVISIONAL`** |
| **`SG-D-11`** | **V1/V2 Coexistence & Rollout:** Dual-version parsing. | (A) Dual parser in existing gateway; (B) Hard cutover requiring simultaneous extension upgrade. | **PROPOSED: Option A.** Supports seamless enterprise fleet phased rollout without service interruption. | **GATING** | RSK-SG-05, SG-3 | **`PROVISIONAL`** |
| **`SG-D-12`** | **Production DB Engine & Capacity Assumptions:** Sizing inputs. | (A) PostgreSQL 15+ Enterprise (500 EPS peak fleet); (B) Local SQLite scale hypothesis. | **PROPOSED: Option A.** Explicitly documents that SQLite is development-only; requires owner capacity inputs. | NON-GATING | Performance Budget | **`PROVISIONAL`** |

---

## 4. Stage G Owner Actions Register (`SG-ACT-01` to `SG-ACT-08`)

Owner actions define the mandatory human governance approvals categorized by execution timing classes.

| Action ID | Timing Class | Action Description & Scope | Designated Enterprise Owner | Required Evidentiary Record |
|:---|:---|:---|:---|:---|
| **`SG-ACT-01`** | **`BEFORE_MODE_I`** | Formally approve Stage G implementation permissions `SG-P-01` through `SG-P-08` via completed canonical template. | CTO / Programme Director | Stored Invocation with verified SHA-256 digest. |
| **`SG-ACT-02`** | **`BEFORE_MODE_I`** | Formally confirm architectural recommendations for gating decisions `SG-D-01` through `SG-D-11`. | Enterprise Lead Architect | Documented decision disposition in governance register. |
| **`SG-ACT-03`** | **`BEFORE_MERGE`** | Review and sign off on automated privacy canary red-team test report (`SG-PRV-01` to `SG-PRV-04`). | Data Privacy Officer (DPO) | Executed test logs showing zero Class A canary leakage. |
| **`SG-ACT-04`** | **`BEFORE_MERGE`** | Review and certify disposable-database migration rehearsal logs for `023_ai_guardian_stage_g_schema_v2.sql`. | Principal Database Architect | Scratch rehearsal output with `PRAGMA foreign_keys=ON;`. |
| **`SG-ACT-05`** | **`BEFORE_DEPLOYMENT`** | Configure production PostgreSQL connection pooling, partitioned indexes, and vacuuming schedules. | DevSecOps Platform Lead | Production infrastructure terraform/ansible manifests. |
| **`SG-ACT-06`** | **`BEFORE_DEPLOYMENT`** | Approve and publish enterprise telemetry data retention and automated archival policy (`SG-D-06`). | Corporate Compliance Officer | Published enterprise data governance standard. |
| **`SG-ACT-07`** | **`BEFORE_ACTIVATION`**| Audit and certify cryptographic device enrollment keys and tenant binding registry. | Lead Security Architect | Cryptographic key rotation and attestation log. |
| **`SG-ACT-08`** | **`BEFORE_ACTIVATION`**| Formally execute cryptographic capability unlock for `LIVE_TELEMETRY_INGESTION`. | Executive Security Council | Signed release authorization certificate. |

---

## 5. Governance Blocker Matrix

The following matrix identifies all active governance blockers preventing transition to Mode I implementation.

| Active Blocker | Governing Gate | Blocking Dependency | Designated Owner | Required Resolution Evidence |
|:---|:---|:---|:---|:---|
| **BLK-SG-01** | **Parent Increment 4 Gate** | Increment 4 Gate `G-01` through `G-14` remains `GATE_NOT_MET`. | Programme Director / CTO | Completed and signed canonical INC4-005 template with verified hash. |
| **BLK-SG-02** | **Implementation Permissions**| Permissions `SG-P-01` through `SG-P-10` evaluate to `NO (DEFAULT)`. | Technical Assurance Lead | Formal authorization granting Mode I implementation scope. |
| **BLK-SG-03** | **Clean Interaction Scope** | Ambiguity surrounding clean interaction logging denominator (`SG-D-03` / `RTM-D-03`). | Privacy Architect / Legal | Human policy decision determining whether unflagged prompts emit telemetry. |
| **BLK-SG-04** | **Platform Enumeration Scope**| Copilot surface monitoring and custom enterprise gateway scope (`DEC-INC4-14`, `15`). | Security Architect | Explicit closed enum platform list approved by security council. |
| **BLK-SG-05** | **Independent Assurance Review**| Internal assessment is an executor self-review per Section 0.1. | Named Human Validator | Independent assurance audit conducted by non-authoring engineer. |


---

## 6. Errata & Lineage Addendum (Directive SG-002 Reconciliation)

- **Erratum Reference:** `ERR-SG-01` / `ERR-SG-02`
- **Reconciliation Timestamp:** `2026-11-23T12:15:00.000Z`
- **Governing Directive:** `SKANDA-AIG-EXT-INC4-STG-G-002` (SG-002 v2)
- **Clarification 1 (Permission Count Alignment - `ERR-SG-01`):** Action `SG-ACT-01` references implementation permissions `SG-P-01` through `SG-P-08`. `SG-P-09` (local benchmark execution) is a non-implementation performance activity, and `SG-P-10` (live ingestion capability unlock) is a permanent exclusion that is strictly never honored by this chain. The 01..08 range in `SG-ACT-01` is formally reaffirmed as the exact implementation scope requiring Mode I entry sign-off.
- **Clarification 2 (Decision Count Alignment - `ERR-SG-02`):** Action `SG-ACT-02` references gating decisions `SG-D-01` through `SG-D-11`. Decision `SG-D-12` (production database assumptions and capacity inputs) is explicitly non-gating owner input. The 01..11 range in `SG-ACT-02` is formally reaffirmed as the exact set of gating architectural decisions required prior to Mode I code work.
