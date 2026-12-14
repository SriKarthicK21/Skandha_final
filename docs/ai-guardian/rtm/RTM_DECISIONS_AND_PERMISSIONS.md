# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING: DECISIONS & PERMISSIONS
## Architectural Decisions Ledger, Permission Matrix Evaluation, and Owner Action Timing Classes

- **Feature Reference:** `AIG-DLP-RTM-001` (Section 3.8, Section 9)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `DESIGN FOR REVIEW, STATUS PROPOSED`
- **Assessor Personas:** Principal Governance Architect & Technical Assurance Specialist *(Working personas only; non-authorizing per Section 0.6)*
- **Execution Mode:** `MODE D (Design and Analysis Only)` `[GOVERNANCE_AUDIT]`
- **Repository Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Authoritative Database:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact & Untouched**) `[CODE_VERIFIED]`

---

## 1. Architectural Decisions Ledger (`RTM-D-01` through `RTM-D-12`)

In accordance with Section 0.2 and Section 9, all decision fields unpopulated in the Invocation block default to **`PROVISIONAL`**. Executor analysis represents technical evaluation only and carries zero governance authority:

| Decision ID | Label / Scope | Evaluated Human Input | Governing Status | Executor Analysis (Not an Approval) |
|:---|:---|:---|:---|:---|
| **RTM-D-01** | **Placement of RTM Work** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Part B is an increment-sized body of work. Recommend treating as a distinct follow-on increment or formal major amendment to Increment 4. Must never be started as Increment 5 work under this directive. |
| **RTM-D-02** | **Employee Attribution Model** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Enforce pseudonymous default view (`EMP-HASH-xxxx`). Identity reveal restricted to authorized roles with mandatory written justification and WORM audit logging. Identified-by-default requires formal Works Council / Legal sign-off. |
| **RTM-D-03** | **Clean-Interaction Telemetry** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Option (b) aggregate device-side counters per interval. Option (c) per-event clean logging creates an excessive workforce surveillance footprint and requires separate employee monitoring approval. |
| **RTM-D-04** | **Real-Time Delivery Mechanism** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Bounded short polling (5–10s) is simplest, tenant-isolated, and uses existing HTTP infrastructure. SSE streaming may be introduced additively in Stage R3 if freshness $< 2\text{ s}$ is mandated. |
| **RTM-D-05** | **Alert Rules & Thresholds** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Adopt the 6 sliding-window threshold rules in `RTM_ALERTING_AND_HEALTH_DESIGN.md`. Aggregation coalesces identical conditions. In-platform notification only. |
| **RTM-D-06** | **Alert & Case Management Workflow** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Maintain a minimal alert entity (`aig_monitoring_alerts`) for triage; link to the platform's canonical incident module exclusively via explicit human action. Zero duplicate case management. |
| **RTM-D-07** | **Heartbeat & Sensor Health Schema** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* 5-minute write-coalesced heartbeat interval; coarse health codes (`HEALTHY`, `DEGRADED_STORAGE`, `OUTBOX_BACKLOG`, `INSPECTION_TIMEOUT`); 14-day rolling retention. |
| **RTM-D-08** | **Data Retention & Deletion Periods** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* 90-day retention for detailed DLP events; 365-day retention for aggregate hourly counters; 14 days for heartbeats; automated partition pruning. |
| **RTM-D-09** | **Severity Calculation Model** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Deterministic 4-level mapping (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) computed device-side and verified server-side based on sensitivity level, tags, confidence, and enforcement decision. |
| **RTM-D-10** | **Audience Targeting Architecture** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Server-side policy assignment to device audiences at distribution time. Extension never evaluates user/group Active Directory attributes; evaluates only signed packages received. |
| **RTM-D-11** | **GRC Control Mapping Baseline** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Use existing framework mapping data for ISO/IEC 27001:2022 (A.5.8, A.8.11, A.8.12). Telemetry provides supporting evidence of control operation; never claims compliance or control effectiveness. |
| **RTM-D-12** | **Platforms & Detectors Beyond INC4** | Blank `[ ]` | **`PROVISIONAL`** | *Recommendation:* Implement only the sealed catalog (`DETECTOR_CATALOG.md`) and named adapters (ChatGPT, Claude, Gemini, Copilot). Healthcare and Perplexity proposals remain deferred under `CR-RTM-001`. |

---

## 2. Implementation Permission Matrix (`RTM-P-01` through `RTM-P-09`)

In accordance with Section 0.2 and Section 9, unpopulated permission fields evaluate to **`NO (DEFAULT)`**. A value of YES authorizes only the stated activity within the canonical scope. INC4 matrix rows P-01 to P-19 continue to apply unchanged:

| # | Permission Scope | Governing Constraint | Human Input | Evaluated Status | Operational & Workstream Effect |
|:---|:---|:---|:---|:---|:---|
| **RTM-P-01** | **Modify backend source for monitoring** | Required for Stages R1, R2, R5 | Blank `[ ]` | **`NO (DEFAULT)`** | **MANDATES MODE D**. Zero backend source files may be created or edited. |
| **RTM-P-02** | **Modify frontend source for Live DLP UI** | Required for Stage R4 | Blank `[ ]` | **`NO (DEFAULT)`** | Frontend UI authoring blocked; design specifications only. |
| **RTM-P-03** | **Add real-time delivery mechanism** | Required for Stage R3 | Blank `[ ]` | **`NO (DEFAULT)`** | Real-time streaming integration blocked; short polling fallback active. |
| **RTM-P-04** | **Add/remove dependencies & lockfiles** | Required for external libs | Blank `[ ]` | **`NO (DEFAULT)`** | Package dependencies and lockfiles remain 100% frozen. |
| **RTM-P-05** | **Additive migration rehearsal on test DB** | Required for Stage R1 | Blank `[ ]` | **`NO (DEFAULT)`** | Migration rehearsals on disposable test databases blocked. |
| **RTM-P-06** | **Integrate with GRC incident/control modules** | Required for Stages R5, R7 | Blank `[ ]` | **`NO (DEFAULT)`** | Integration with canonical GRC modules blocked. |
| **RTM-P-07** | **External notification & escalation channels** | Expected `NO` | Blank `[ ]` | **`NO (DEFAULT)`** | External alert dispatch prohibited; in-platform notification only. |
| **RTM-P-08** | **Identity-attributed views in fixtures only** | Test fixtures only | Blank `[ ]` | **`NO (DEFAULT)`** | Test fixtures must not seed identified employee names. |
| **RTM-P-09** | **Dynamic browser fixture & local E2E tests** | Required for Stage R8 | Blank `[ ]` | **`NO (DEFAULT)`** | Dynamic browser fixture tests blocked; static tests only. |

*Governance Finding: Because `RTM-P-01` and `RTM-P-02` evaluate to `NO`, implementation is strictly locked. The project remains in MODE D.*

---

## 3. Owner Actions Register by Timing Class

The following owner actions must be resolved by named human authorities before advancing past specific milestones:

### 3.1 Timing Class: `BEFORE_MODE_I` (Blocks Engineering Implementation)
- **ACT-RTM-01 (Change Request Disposition):** Executive Sponsor / Platform Owner must formally dispose Change Request `CR-RTM-001` (`APPROVE` or `APPROVE_WITH_CONDITIONS`) in the Invocation block.
- **ACT-RTM-02 (Permission Authorization):** Platform Owner must explicitly authorize `RTM-P-01`, `RTM-P-02`, and `RTM-P-05` with `YES`.
- **ACT-RTM-03 (Increment 4 Prerequisite Dependency):** Technical Assurance Lead must confirm Increment 4 Telemetry Schema v2 (Stage G) is completed and verified before Stage R1 commences.

### 3.2 Timing Class: `BEFORE_MERGE` (Blocks Merging to Main Branch)
- **ACT-RTM-04 (Security Architecture Review):** Application Security Lead must audit the query API authorization, tenant isolation checks, and XSS output encoding.
- **ACT-RTM-05 (Mutation Sensitivity Attestation):** Quality Engineering Lead must attest that 9/9 security mutation checks failed cleanly outside the repository.

### 3.3 Timing Class: `BEFORE_DEPLOYMENT` (Blocks Staging / Production Deployment)
- **ACT-RTM-06 (PostgreSQL RLS Verification):** Database Administrator must verify row-level security and table partitioning on a dedicated PostgreSQL test instance (`NOT_VERIFIED` in SQLite).
- **ACT-RTM-07 (Infrastructure Capacity Sizing):** Cloud Infrastructure Lead must review telemetry storage projections and establish database partition retention jobs.

### 3.4 Timing Class: `BEFORE_ACTIVATION` (Blocks Capability Unlock & Live Operation)
- **ACT-RTM-08 (Works Council / Legal Privacy Approval):** Corporate Privacy Officer and Works Council Representative must execute formal written agreements authorizing endpoint monitoring and approving the DPIA.
- **ACT-RTM-09 (Employee Notification Clearance):** HR / Corporate Communications must confirm that mandatory employee notice disclosures have been delivered to workforce personnel.
- **ACT-RTM-10 (Capability Unlock Governance):** Executive Risk Committee must formally vote to unlock `LIVE_TELEMETRY_INGESTION` and `EMPLOYEE_MONITORING` capabilities.
