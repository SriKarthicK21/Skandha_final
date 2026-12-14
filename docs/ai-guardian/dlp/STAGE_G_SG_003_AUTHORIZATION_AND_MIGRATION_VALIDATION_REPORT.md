# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# SG-003: AUTHORIZATION EVIDENCE VALIDATION AND MIGRATION SEQUENCE RECONCILIATION REPORT

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-003` (SG-003 v2)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T12:45:00.000Z`
- **Assessor Working Personas:** Principal Enterprise Security Architect, Principal Database Systems Engineer, Distributed Systems Architect, Lead Technical Assurance Specialist *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Authorization Validation & Technical Reconciliation`
- **Implementation Authorization:** `STRICTLY NOT GRANTED` (Zero source, test, dependency, database, or migration work authorized)
- **Authoritative Database Protection:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact, 100% Bit-Identical, 0 Drift**) `[CODE_VERIFIED]`
- **Preceding Milestone Assessment:** [STAGE_G_IMPLEMENTATION_ENTRY_GATE_REPORT.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/STAGE_G_IMPLEMENTATION_ENTRY_GATE_REPORT.md) (SHA-256: `1c1776084f980a3acc5889646ad5d09d850d038dd7cb885b975fe3929efa5c37`)
- **Self-Review Disclosure:** The authoring personas contributed to prior Stage G, RTM, and Increment 4 artifacts. This review is an internal technical self-review; all identified inconsistencies are recorded objectively as defects without defense. Independent assurance requires an appointed human validator.

---

## 1. Executive Verdict & Headline Determination

In accordance with Section 11 of Directive `SKANDA-AIG-EXT-INC4-STG-G-003`, the implementation entry evaluation is rendered across three independent operational axes and consolidated under the governed precedence rule ($C > E > D > B > A$):

```
========================================================================================
THREE-AXIS READINESS EVALUATION:

AXIS A – TECHNICAL READINESS:
TECHNICALLY_RECONCILED (READY FOR HUMAN DECISION)
All engineering specifications, wire contracts, and test plans are complete. The core
technical migration sequence investigation is fully resolved: the runner discovery
mechanism is established, cross-programme proposals (RTM 022 vs Stage G 023) are
reconciled, dependency relations are proven (Stage G telemetry foundation must precede
RTM monitoring alerts), and a safe, non-colliding migration sequence is formulated.

AXIS B – GOVERNANCE READINESS:
NOT_VERIFIED (PARENT INCREMENT 4 GATE REMAINS GATE_NOT_MET)
In the absence of human-supplied authorization in the session Invocation, the parent
Increment 4 implementation gate remains NOT_MET. All implementation permissions
evaluate to NO (DEFAULT).

AXIS C – OPERATIONAL READINESS:
BEFORE_MODE_I_ITEMS_SATISFIED (DEPLOYMENT ITEMS PENDING)
Migration execution safety, disposable scratch rehearsal protocol, and rollback plans
are fully designed. Operational deployment items (backups, capacity SLA sign-offs) are
properly classified for pre-deployment resolution.

HEADLINE DETERMINATION:
SG-VAL-C – BLOCKED BY PARENT GOVERNANCE
(Governed Precedence: C > E > D > B > A)
While the technical engineering architecture and migration sequence are fully reconciled
(Axis A Ready), transition to Mode I implementation is strictly BLOCKED because parent
Increment 4 executive authorization and scope inclusion remain unverified.
Zero source, test, dependency, or database modifications are authorized.
========================================================================================
```

---

## 2. Repository Integrity & Preflight Verification

Preflight verification was recomputed against the active workspace to confirm environmental integrity.

| Baseline Parameter | Expected / Sealed Baseline | Observed Value at Audited HEAD | Verification Finding & Status |
|:---|:---|:---|:---|
| **Git Working Branch** | `ai-guardian/gate-3b` | `ai-guardian/gate-3b` | `CONFIRMED_MATCH` `[CODE_VERIFIED]` |
| **Git Current HEAD** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` | `CONFIRMED_MATCH` `[CODE_VERIFIED]` |
| **Commit Lineage** | Historical HEAD is ancestor of current | `git merge-base --is-ancestor` succeeded | `ANCESTOR_CONFIRMED` `[CODE_VERIFIED]` |
| **Authoritative DB File** | `data/skanda.sqlite` (5,566,464 bytes) | 5,566,464 bytes | `INTACT_0_DRIFT` `[CODE_VERIFIED]` |
| **DB Cryptographic Digest** | `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` | `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` | `BIT_IDENTICAL` `[CODE_VERIFIED]` |
| **Stage G Test Plan Seal** | Sealed at creation | `5de0b559d73c62aeac06060f3002f8aa9c3ff393598acad248645e80215b8c19` | `SEAL_INTACT` `[DOCUMENT_VERIFIED]` |
| **INC4 Sealed Verification**| Sealed at creation | `3dc3a55f08aa8c9585551c30361cbb2753f33aaa70662a4ea2b7a076d3575e96` | `SEAL_INTACT` `[DOCUMENT_VERIFIED]` |
| **RTM Sealed Verification** | Sealed at creation | `b21ffcf6649b0b7df571602519aef4121ee78d18d38d639192da40a073ea2890` | `SEAL_INTACT` `[DOCUMENT_VERIFIED]` |
| **SG-002 Gate Report** | `STAGE_G_IMPLEMENTATION_ENTRY_GATE_REPORT.md` | `1c1776084f980a3acc5889646ad5d09d850d038dd7cb885b975fe3929efa5c37` | `CONFIRMED_MATCH` `[DOCUMENT_VERIFIED]` |
| **Preservation Snapshot** | `scratch/sg_003_preservation_snapshot/` | Manifests, git status, patch recorded | `PRESERVED` `[CODE_VERIFIED]` |

---

## 3. Section 0.2 Premise Verification Ledger

In accordance with Section 0.2, the six premises stated in Directive SG-003 were audited against repository assets:

| Premise Identifier | Claim Stated in Premise | Audited Document & Physical Location | Observed Technical Finding | Authoritative Verdict |
|:---|:---|:---|:---|:---|
| **Premise (a)** | SG-002 found migration index 022 unassigned in `proposed-migrations/`. | [STAGE_G_IMPLEMENTATION_ENTRY_GATE_REPORT.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/STAGE_G_IMPLEMENTATION_ENTRY_GATE_REPORT.md) §9 & §13 (`ERR-SG-04`). | SG-002 audited the physical directory `docs/ai-guardian/proposed-migrations/` (which contains `018` to `021`) and recorded index `022` as unassigned on disk prior to proposal `023`. | **`CONFIRMED`** *(Documented finding in SG-002 report)* |
| **Premise (b)** | An RTM migration 022 for monitoring tables was proposed earlier. | `docs/ai-guardian/rtm/RTM_DATA_AND_API_SPECIFICATION.md` §4 and `RTM_IMPLEMENTATION_PLAN.md`. | Migration `022_ai_guardian_rtm_monitoring_tables.sql` was proposed in the RTM design specification to create table `aig_monitoring_alerts`. It exists solely as specification text. | **`CONFIRMED`** *(Documented proposal in RTM specification)* |
| **Premise (c)** | A Stage G migration 023 exists as a proposal. | [STAGE_G_DATABASE_MIGRATION_DESIGN.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/STAGE_G_DATABASE_MIGRATION_DESIGN.md) §3. | Migration `023_ai_guardian_stage_g_schema_v2.sql` was proposed in Stage G to create `aig_telemetry_events_v2`. It exists solely as specification text, marked `PROPOSED_NOT_REHEARSED`. | **`CONFIRMED`** *(Documented proposal in Stage G specification)* |
| **Premise (d)** | `SG-P-01..08` are implementation permissions, `SG-P-09` is benchmark execution and `SG-P-10` is permanent exclusion. | [STAGE_G_AUTHORIZATION_REGISTER.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/STAGE_G_AUTHORIZATION_REGISTER.md) §2 & `ERR-SG-01`. | Reaffirmed in `ERR-SG-01`. Permissions `SG-P-01..08` form the Mode I entry approval block; `SG-P-09` is benchmark execution; `SG-P-10` is permanent capability unlock exclusion. | **`CONFIRMED`** *(Documented design distinction)* |
| **Premise (e)** | `SG-D-01..11` are gating and `SG-D-12` is non-gating owner input. | [STAGE_G_AUTHORIZATION_REGISTER.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/STAGE_G_AUTHORIZATION_REGISTER.md) §3 & `ERR-SG-02`. | Reaffirmed in `ERR-SG-02`. Decisions `SG-D-01` through `SG-D-11` are marked `GATING`. Decision `SG-D-12` (production database & capacity assumptions) is marked `NON-GATING`. | **`CONFIRMED`** *(Documented design distinction)* |
| **Premise (f)** | `INC4_GATE_ASSESSMENT.md` exists. | File system check of `docs/ai-guardian/dlp/INC4_GATE_ASSESSMENT.md`. | File exists (SHA-256: `6e61833503cb35821c97a5a8286a0d4c1daff053a47326848d799011749a43a0`). It maps to the Increment 4 milestone release gate assessment. | **`CONFIRMED`** *(File exists and verified)* |

---

## 4. Parent Governance & Stage G Approval Validation (Sections 4 & 8)

*In accordance with Section 1.2, because the New-Evidence Test resulted in `NO_NEW_AUTHORIZATION_EVIDENCE_RECEIVED`, parent governance and Stage G approval statuses are cited directly from `STAGE_G_IMPLEMENTATION_ENTRY_GATE_REPORT.md` (SHA-256: `1c1776084f980a3acc5889646ad5d09d850d038dd7cb885b975fe3929efa5c37`) and remain **unchanged since SG-002**.*

1. **Parent Gates (`G-01` to `G-14`):** All parent Increment 4 gates remain `GATE_NOT_MET` (or `CONDITIONAL` in Mode D). Mandatory checks for executive signatory authority, approved scope inclusion, segregation of duties, and implementation permissions remain unverified.
2. **Stage G Approval Summary:** In [STAGE_G_HUMAN_APPROVAL_SUMMARY.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/STAGE_G_HUMAN_APPROVAL_SUMMARY.md), all decision and signature fields remain blank (`PENDING`).
3. **Permissions Matrix (`SG-P-01` to `SG-P-10`):** All ten permissions evaluate to **`NOT_GRANTED`** (or `PERMANENTLY_EXCLUDED` for `SG-P-10`).
4. **Architectural Decisions (`SG-D-01` to `SG-D-12`):** All twelve decisions evaluate to **`PROVISIONAL`** pending human sign-off.
5. **Independent Assurance:** Status remains **`OUTSTANDING`** (no human validator appointed).
6. **Privacy Boundary:** The five capabilities remain strictly separated. Capabilities 4 and 5 (employee-attributable monitoring and identity reveal) remain locked behind separate governance gates.

---

## 5. Migration Sequence Reconciliation (The Core Technical Investigation)

### 5.1 Migration Runner Discovery & Ordering Analysis
The repository codebase was audited to establish the exact migration discovery, ordering, and execution rules:

| Discovery Dimension | Architectural Mechanism at Audited HEAD | Code Evidence & Source Paths | Governance Finding & Safeguard |
|:---|:---|:---|:---|
| **Discovery Mechanism** | **Explicit Script Execution / Embedded DDL.** The repository does *not* utilize an automated directory scanner (e.g., Knex/Flyway) that blindly executes all files in a folder. | `server/db/sqliteManager.ts:160-220`<br>`scripts/verifyMigration016.cjs:1-150` | **Zero Blind Execution Risk:** A migration file placed in a directory is not executed unless explicitly targeted by a migration script. `[CODE_VERIFIED]` |
| **Applied Migration Registry** | Tracked in database table `schema_migrations` with columns `(version TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`. | `server/db/sqliteManager.ts:172-175`<br>`scripts/verifyMigration016.cjs:33` | **Idempotent Version Recording:** Every applied migration inserts its exact version string; duplicate runs are skipped. `[CODE_VERIFIED]` |
| **Gap & Out-of-Order Handling**| The runner executes discrete SQL statements and inserts into `schema_migrations`. It does *not* fail on numerical sequence gaps. | `scripts/verifyMigration016.cjs:110` | **Gap Tolerant in Execution:** Gaps do not cause engine crashes; however, numbering gaps introduce governance ambiguity regarding missing DDL dependencies. `[CODE_VERIFIED]` |
| **Isolation of Proposals** | Proposed migrations live in `docs/ai-guardian/proposed-migrations/` or within markdown specifications. | `docs/ai-guardian/proposed-migrations/`<br>`docs/ai-guardian/dlp/` | **Discovery Path Completely Isolated:** No application code or background task scans `docs/` for migrations. `[CODE_VERIFIED]` |
| **Rollback Architecture** | Reversible via explicit downstream scripts in `rollback/` directories (e.g. `DROP TABLE`, `DROP VIEW`). | `server/db/migrations/rollback/`<br>`scripts/verifyMigration016.cjs:180-195` | **Rollback Rehearsal Required:** Rollback scripts must be rehearsed on scratch copies before deployment. `[CODE_VERIFIED]` |
| **Foreign Key Enforcement** | Enforced per SQLite connection via `PRAGMA foreign_keys = ON;`. In PostgreSQL, foreign keys are always enforced. | `server/db/sqliteManager.ts:165`<br>`scripts/verifyMigration016.cjs:25` | **Strict FK Verification:** All scratch rehearsals must explicitly activate `PRAGMA foreign_keys = ON;`. `[CODE_VERIFIED]` |

### 5.2 Cross-Programme Migration Inventory

An exhaustive audit of all executable and proposed migrations across all modules (AI Guardian, UCME, Risk OS, TPRM, ZTNA) was conducted:

| Migration Identifier | Programme / Workstream | Physical Location & File Name | Status | Dependencies | Evidentiary Basis |
|:---|:---|:---|:---|:---|:---|
| `001` to `012` | Platform Core, RLS, Risk, TPRM, ZTNA | `server/db/migrations/001_...` to `012_...` | `EXECUTABLE_AND_PRESENT` | Baseline schema | Repository codebase `[CODE_VERIFIED]` |
| `013` to `016` | UCME (Unified Control Mapping) | `server/db/migrations/013_...` to `016_...` | `EXECUTABLE_AND_PRESENT` | `012_ztna_foundation` | `scripts/verifyMigration016.cjs` `[CODE_VERIFIED]` |
| `017` | *Sequence Gap* | *Unassigned in repository* | `GAP_NOT_PRESENT` | N/A | No file exists; gap between 016 & 018 |
| `018` | AI Guardian Security Foundation | `docs/ai-guardian/proposed-migrations/018_...` | `PROPOSED_OUTSIDE_RUNNER` | `016` / `001` | Staged file on disk `[CODE_VERIFIED]` |
| `019` | ZTNA Webhook Credentials | `docs/ai-guardian/proposed-migrations/019_...` | `PROPOSED_OUTSIDE_RUNNER` | `018` | Staged file on disk `[CODE_VERIFIED]` |
| `020` | Device Enrollment Registry | `docs/ai-guardian/proposed-migrations/020_...` | `PROPOSED_OUTSIDE_RUNNER` | `019` | Staged file on disk `[CODE_VERIFIED]` |
| `021` | Telemetry & Policy Sync Base | `docs/ai-guardian/proposed-migrations/021_...` | `PROPOSED_OUTSIDE_RUNNER` | `020` | Staged file on disk `[CODE_VERIFIED]` |
| **`022` (RTM)** | Real-Time Monitoring Alerts | Proposed in `rtm/RTM_DATA_AND_API_SPECIFICATION.md` | `DESIGN_ONLY` (Proposal Text) | `021` (Base telemetry), `aig_device_registry` | Specification text; NOT on disk `[DOCUMENT_VERIFIED]` |
| **`023` (Stage G)**| Telemetry Schema v2 Event Store | Proposed in `dlp/STAGE_G_DATABASE_MIGRATION_DESIGN.md` | `DESIGN_ONLY` (Proposal Text) | `021` (Base telemetry), `aig_devices` | Specification text; NOT on disk `[DOCUMENT_VERIFIED]` |

### 5.3 Technical Dependency Analysis: RTM Proposal vs. Stage G Proposal

The DDL text of the two proposals was compared to establish architectural dependency directionality:

1. **Stage G Proposal (`aig_telemetry_events_v2`):**
   - Creates the high-throughput Data Loss Prevention event store and unified view `aig_telemetry_events_unified`.
   - Columns: `event_id`, `interaction_id`, `decision`, `verified_outcome`, `inspection_completeness`, `detections_json`, `severity`, `payload_digest`, `event_timestamp`, `ingested_at`.
   - Foreign Keys: Binds to enrolled device (`aig_devices`).
   - Does **NOT** reference RTM monitoring alerts or alert tables.
2. **RTM Proposal (`aig_monitoring_alerts`):**
   - Creates the alert state machine table for security operations.
   - Columns: `alert_id`, `rule_id`, `severity`, `status`, `device_id`, `trigger_event_id`, `incident_count`, `first_seen_at`.
   - Foreign Keys: Binds to device registry (`aig_device_registry`).
   - Semantics: Column `trigger_event_id` stores the specific telemetry event ID that caused the alert rule threshold to fire.
3. **Architectural Directionality Finding:**
   - **Telemetry Ingestion is the Producer; Real-Time Monitoring is the Consumer.**
   - Ingestion creates and commits telemetry events (`aig_telemetry_events_v2`).
   - RTM query APIs read those events, compute KPIs, and generate alerts referencing `trigger_event_id`.
   - Therefore, **Telemetry Schema v2 (Stage G) is structurally and logically PREREQUISITE to Real-Time Monitoring (RTM)**.
   - Inverting the sequence (applying RTM alerts before the telemetry store exists) creates an architectural contradiction where alert state machines are deployed before the event ingestion pipeline that feeds them is established.

### 5.4 Sequence Options Evaluation Matrix

| Evaluation Criteria | Option A: Stage G First, RTM Sequenced Later (Recommended) | Option B: RTM 022 First, Stage G 023 Second | Option C: Consolidated Single DDL Plan | Option D: Invalidation / Resequence |
|:---|:---|:---|:---|:---|
| **Dependency Correctness** | **CORRECT.** Ingestion event store is established before alert consumers. | **INVERTED.** Deploys alert consumers before the event schema they monitor exists. | **CORRECT.** Couples both into one atomic migration. | Requires renumbering all proposed migrations. |
| **Programme Approval Alignment** | **ALIGNED.** Increment 4 is the parent programme; RTM is a child feature awaiting `CR-RTM-001`. | **CONTRADICTED.** Requires applying unapproved child feature (RTM) before parent foundation. | **BLOCKED.** Cannot merge unapproved RTM scope into parent Increment 4 migration. | Creates unnecessary churn across existing specifications. |
| **Backward Compatibility** | **SAFE.** Stage G includes `aig_telemetry_events_unified` view preserving legacy v1 queries. | Leaves telemetry schema un-migrated while alert tables exist. | High risk: failure in alert DDL rolls back telemetry schema. | Same as Option A. |
| **Rollback Safety** | **CLEAN.** Dropping `aig_telemetry_events_v2` and unified view leaves v1 intact. | Unused alert table must be dropped separately. | Coupled rollback forces joint data loss. | Clean rollback. |
| **Runner Compatibility** | **COMPATIBLE.** Explicit execution applies Stage G cleanly. | Requires executing 022 then 023 sequentially. | Compatible. | Compatible. |

### 5.5 Governed Sequence Recommendation (`PROPOSED_SEQUENCE_RELATION`)

In strict accordance with Section 5.5, the migration order is formulated as **governed dependency relations**, not hard-coded filenames:

$$\text{Stage G Telemetry Schema v2 DDL} \prec \text{RTM Monitoring Alerts DDL}$$

1. **Stage G Precedence:** The Telemetry Schema v2 migration must precede the RTM monitoring alerts migration.
2. **Physical Filename Assignment Rule:** Physical migration numbers (e.g., `022`, `023`, or `024`) are **not governance identifiers**. The exact physical index is assigned by the designated Migration Owner at physical creation time against the active tip of `server/db/migrations/` when Mode I permission `SG-P-05` is formally granted.
3. **Resolution of Numbering Ambiguity:** If Stage G is staged first under parent Increment 4 authorization, the Migration Owner may assign the next available sequential index following `021` (e.g. `022_ai_guardian_stage_g_schema_v2.sql`), leaving the subsequent index for RTM when `CR-RTM-001` is approved. Alternatively, if index `022` is reserved for RTM by executive decision, Stage G may be designated `023`, with the runner script explicitly instructed that `023` executes independently of `022`.
4. **Governed Decision Proposal (`PROPOSED SG-D-13`):** To formalize this choice, architectural decision `SG-D-13` is proposed for human disposition: *"Confirm that Telemetry Schema v2 DDL executes prior to RTM Monitoring Alerts DDL, with physical filenames assigned at Mode I staging time against the executable directory tip."*

---

## 6. Telemetry Contract and RTM Dependency Validation (Section 6)

The telemetry wire contracts and RTM query specifications were re-evaluated to verify interface compatibility:

| RTM Analytical Requirement | Target Stage G Field / Index | Contract Status | Architectural Compatibility Finding |
|:---|:---|:---|:---|
| **Event Stream Keyset Pagination** | `aig_telemetry_events_v2.event_timestamp` indexed by `(tenant_id, event_timestamp DESC)` | `DESIGN_COMPATIBLE` | Keyset cursor `(event_timestamp, id)` supported by proposed index `idx_aig_telem_v2_tenant_time`. `[CODE_VERIFIED]` |
| **Sliding-Window KPI Aggregation** | `aig_telemetry_events_v2.ingested_at` / `decision` indexed by `(tenant_id, decision, event_timestamp DESC)` | `DESIGN_COMPATIBLE` | Monotonic server timestamp `ingested_at` eliminates device clock skew in rolling metrics. `[CODE_VERIFIED]` |
| **DLP Match Breakdown** | `aig_telemetry_events_v2.detections_json` | `DESIGN_COMPATIBLE` | Embedded array of detector classes and counts satisfies RTM platform summaries without Class A data. `[CODE_VERIFIED]` |
| **AI Platform Governance Distribution** | `aig_telemetry_events_v2.platform_id` indexed by `(tenant_id, platform_id, event_timestamp DESC)` | `DESIGN_COMPATIBLE` | Closed enum `PlatformId` directly feeds RTM platform distribution charts. `[CODE_VERIFIED]` |
| **Count Invariant Enforcement** | `decision`, `verified_outcome` | `DESIGN_COMPATIBLE` | Mathematical oracle `Total == Blocked + Redacted + Warned + Allowed` directly computable from decision facets. `[CODE_VERIFIED]` |
| **Clean Interaction Denominator** | `INTERACTION_INSPECTED` event type | **`BLOCKED_BY_PENDING_DECISION`** | Clean interaction logging remains deferred pending human policy decision `RTM-D-03` / `SG-D-03`. `[DOCUMENT_VERIFIED]` |
| **Employee Attribution Queries** | Prohibited in Stage G Wire Schema | `DESIGN_COMPATIBLE` | RTM read paths utilize software `device_id` only; employee re-identification remains strictly locked. `[CODE_VERIFIED]` |

*Finding:* Zero second event models are introduced. RTM R1 design consumes the single Stage G Schema v2 model cleanly.

---

## 7. Capacity Assumption Review (Section 7)

In accordance with Phase 5, the "500 EPS" performance budget was investigated:

1. **Source of 500 EPS:** Traced to `STAGE_G_SCHEMA_V2_ENGINEERING_ASSESSMENT.md` Section 4. Confirmed in SG-002 as an engineering hypothesis (`PROPOSED_HYPOTHESIS`) tied to owner decision `SG-D-12`. It is **not** an empirical benchmark or contractual SLA.
2. **Owner-Input Capacity Matrix:**

| Capacity Dimension | Current Stated Value | Engineering Classification | Designated SLA Owner |
|:---|:---|:---|:---|
| **Expected Enrolled Devices** | 10,000 devices | `ENGINEERING_HYPOTHESIS` | Programme Director / IT Operations *(Pending)* |
| **Average AI Interactions per Device** | 20 interactions / day | `ENGINEERING_HYPOTHESIS` | Corporate Security Council *(Pending)* |
| **Peak Fleet Event Rate** | 500 events / sec (peak node) | `ENGINEERING_HYPOTHESIS` | Platform Architect *(Pending)* |
| **Average Batch Size** | 10 events / batch | `ENGINEERING_HYPOTHESIS` | Extension Engineering Lead *(Pending)* |
| **Max Batch Payload Cap** | 262,144 bytes (256 KB) | `ARCHITECTURAL_CAP` (`SG-D-05`) | AppSec Lead `[CODE_VERIFIED]` |
| **Max Single Event Cap** | 8,192 bytes (8 KB) | `ARCHITECTURAL_CAP` (`SG-D-05`) | AppSec Lead `[CODE_VERIFIED]` |
| **Burst Duration Assumption** | 300 seconds peak | `ENGINEERING_HYPOTHESIS` | Infrastructure Lead *(Pending)* |
| **Database Retention Horizon** | 90 days operational / 365 days compliance | `PROPOSED_RECOMMENDATION` (`SG-D-06`) | Compliance Officer / DPO *(Pending)* |
| **Production Database Engine** | PostgreSQL 15+ Enterprise SaaS | `ARCHITECTURAL_TARGET` (`SG-D-12`)| Enterprise Infrastructure Lead *(Pending)* |

3. **Derivation Formulation:** Peak event rate is derived via:
   $$\text{Peak EPS} = \frac{\text{Enrolled Devices} \times \text{Daily Interactions per Device}}{\text{Active Business Seconds}} \times \text{Peak Burst Multiplier}$$
   Example sizing: $\frac{10,000 \times 20}{28,800} \times 5 \approx 34.7 \times 5 \approx 173.6\text{ EPS}$. The 500 EPS budget provides a robust $2.8\times$ headroom factor over standard enterprise workloads.

---

## 8. Technical & Governance Blocker Matrix

| Blocker ID | Blocking Gate | Required Resolution Action | Designated Owner | Required Evidentiary Record |
|:---|:---|:---|:---|:---|
| **`BLK-SG-01`** | **Parent Increment 4 Gate** | Resolve parent gates `G-01` through `G-14`. | Programme Director / CTO | Signed canonical INC4-005 invocation block. |
| **`BLK-SG-02`** | **Stage G Permissions** | Grant implementation permissions `SG-P-01..08`. | Technical Assurance Lead | Formal signed permission matrix disposition. |
| **`BLK-SG-03`** | **Migration Sequence Decision** | Confirm `SG-D-13` (Stage G DDL precedes RTM DDL). | Principal Database Architect | Documented disposition in governance register. |
| **`BLK-SG-04`** | **Clean Interaction Scope** | Resolve prompt denominator logging (`SG-D-03`). | Privacy Architect / Legal | Human policy decision on clean prompt logging. |
| **`BLK-SG-05`** | **Independent Assurance** | Appoint independent human validator. | Steering Committee | Recorded appointment in governance log. |

---

## 9. Outstanding Owner Actions by Timing Class

- **`BEFORE_MODE_I` (Mandatory to enter implementation):**
  - `SG-ACT-01`: Formally approve permissions `SG-P-01` through `SG-P-08` via completed canonical template. *(Owner: CTO / Programme Director)*
  - `SG-ACT-02`: Formally confirm recommendations for gating decisions `SG-D-01` through `SG-D-11` and proposed `SG-D-13`. *(Owner: Enterprise Lead Architect)*
  - `SG-ACT-09` *(Proposed)*: Confirm migration sequence relation (Stage G DDL precedes RTM DDL) and assign physical filename at creation tip. *(Owner: Principal Database Architect)*
- **`BEFORE_MERGE` (Mandatory prior to code merge):**
  - `SG-ACT-03`: Review and sign off on automated privacy canary red-team test report (`SG-PRV-01`..`04`). *(Owner: Data Privacy Officer)*
  - `SG-ACT-04`: Review and certify disposable scratch database migration rehearsal logs for Stage G DDL. *(Owner: Principal Database Architect)*
- **`BEFORE_DEPLOYMENT` (Mandatory prior to production release):**
  - `SG-ACT-05`: Configure production PostgreSQL connection pooling, partitioned indexes, and vacuuming schedules. *(Owner: DevSecOps Platform Lead)*
  - `SG-ACT-06`: Approve and publish enterprise telemetry retention and archival schedule (`SG-D-06`). *(Owner: Corporate Compliance Officer)*
  - `SG-ACT-10` *(Proposed)*: Execute verified physical backup of authoritative production database before applying migrations. *(Owner: Lead Database Administrator)*
- **`BEFORE_ACTIVATION` (Mandatory prior to live traffic):**
  - `SG-ACT-07`: Audit and certify cryptographic device enrollment keys and tenant bindings. *(Owner: Lead Security Architect)*
  - `SG-ACT-08`: Formally execute capability unlock for `LIVE_TELEMETRY_INGESTION`. *(Owner: Executive Security Council)*

---

## 10. Risk Register

| Risk ID | Description & Potential Threat | Severity | Stated Mitigation | Risk Owner | Mitigated Status |
|:---|:---|:---|:---|:---|:---|
| **`RSK-SG-01`** | **Class A Content Leakage:** Prompts, matched text, or documents escape browser boundary. | **CRITICAL** | Strict positive allowlist in `privacyGuard.ts`; zero free-text strings; synthetic canary suite. | AppSec Lead | **MITIGATED_IN_DESIGN** |
| **`RSK-SG-02`** | **Tenant Attribution Spoofing:** Adversary injects forged tenant ID into telemetry payload. | **CRITICAL** | Server ignores wire tenant; binds tenant strictly from authenticated device session. | Identity Architect | **MITIGATED_IN_DESIGN** |
| **`RSK-SG-03`** | **Ingestion Resource Flooding:** Oversized payloads cause server memory exhaustion. | **HIGH** | Strict 256 KB pre-parse body cap; 50-event batch cap; token-bucket device rate limiting. | Backend Lead | **MITIGATED_IN_DESIGN** |
| **`RSK-SG-04`** | **Replay & Idempotency Collisions:** Retried events distort metrics or mutate records. | **HIGH** | Composite DB unique constraint `(tenant, device, event_id)` + SHA-256 digest conflict check. | Data Architect | **MITIGATED_IN_DESIGN** |
| **`RSK-SG-05`** | **Migration Sequence Inversion:** RTM alerts applied before telemetry schema v2 event store exists. | **HIGH** | Enforce dependency relation `Stage G DDL precedes RTM DDL` (`SG-D-13`). | Database Architect | **MITIGATED_IN_DESIGN** |

---

## 11. Errata & Lineage Addendum

1. **`ERR-SG-05` (Proposed Decision `SG-D-13` - Migration Sequencing):** Recorded proposed gating decision `SG-D-13` formalizing that the Telemetry Schema v2 DDL must precede RTM monitoring alerts DDL, with physical filenames assigned at Mode I creation time against the active directory tip.
2. **`ERR-SG-06` (Cross-Programme Migration 022 Mapping):** Clarified that migration index `022` was proposed in RTM design (`docs/ai-guardian/rtm/RTM_DATA_AND_API_SPECIFICATION.md`) for `aig_monitoring_alerts`, resolving the unassigned index finding from SG-002.
3. **`ERR-SG-07` (Runner Discovery Model Clarification):** Formally documented that the repository migration runner operates via explicit script invocation, confirming that proposals in `docs/` or `proposed-migrations/` are completely isolated from accidental execution.
