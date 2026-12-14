# SKANDA GUIDED GRC EXPERIENCE (AGX) — Phase Dependency Graph

| Field | Value |
|---|---|
| Document ID | `AGX-DEP-GRAPH-001` |
| Governing Directive | `AGX-MASTER-EXEC-001` (Section 4) |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Last Updated | 2026-11-19T06:28:00Z |
| Status | Active Dependency Register |

---

## 1. Master Phase Dependency Matrix

| Phase ID | Phase Name | Primary Owning Subsystem | Prerequisites & Dependencies | Eligibility Condition | Current Eligibility Status |
|---|---|:---:|---|---|:---:|
| **AGX-0** | Programme Reconciliation & Discovery | **AGX** | None | Start | **COMPLETED & VERIFIED (PASS)** |
| **AGX-1** | Terminology, Claims & Copy Governance | **AGX** | AGX-0 | Baseline Reconciliation complete | **ELIGIBLE (ACTIVE)** |
| **AGX-2** | AI Gateway Governance & Direct Route Migration | **AGX / SI** | Gateway foundation (SI-3A/3B), LIRA-1B-1 containment | Start (BRANCH-ONLY code change) | **ELIGIBLE** |
| **AGX-3** | AI Context, Approved Guidance & Secure Retrieval | **Navigator / AGX** | AGX-2 passed, approved guidance, NAV-4 & NAV-6 | AGX-2 Passed | *BLOCKED on AGX-2* |
| **AGX-4** | Policy Acknowledgement Security Architecture | **AGX / Platform** | Secrets provider (FIND-004 tracked) | Start | **ELIGIBLE (Security Priority)** |
| **AGX-5** | Guided Customer Onboarding | **UCME-1E / NAV-1/2**| UCME-1E question bank, NAV-1 & NAV-2 tours | Owners delivered | *BLOCKED_BY_DEPENDENCY (Owners)* |
| **AGX-6** | Intelligent Implementation Roadmap | **UCME-1E / NAV-3**| UCME-1E DAG engine, verified framework workflow | Owners delivered | *BLOCKED_BY_DEPENDENCY (Owners)* |
| **AGX-7** | Guidance & Guided Task Workspaces | **NAV-3 / NAV-4**| NAV-3 workspace, NAV-4 tooltips, AGX-3 Copilot | Owners delivered | *BLOCKED_BY_DEPENDENCY (Owners)* |
| **AGX-8** | Next Best Action Recommendation Engine | **NAV-5** | NAV-5 engine, platform telemetry events | Owners delivered | *BLOCKED_BY_DEPENDENCY (Owners)* |
| **AGX-9** | Governed & AI-Assisted Document Generation | **AGX** | AGX-2 passed, policy lifecycle, template approvals | AGX-2 passed & template decisions | *BLOCKED on AGX-2* |
| **AGX-10**| Unified Experience & Objective Dashboard | **NAV-3 / Metrics**| NAV-3, Metric Definition Register, AGX-5..8 | Owners delivered | *BLOCKED_BY_DEPENDENCY (Owners)* |
| **AGX-11**| Enterprise Security, Regression & Rollout | **AGX** | All preceding eligible phases closed | All above closed | *BLOCKED on all above* |
| **AGX-C** | Membership & Consultant Authorization Model | **AGX (Design)** | None (Design & Threat Model documentation) | Any time | **ELIGIBLE (Design-Only)** |

---

## 2. Visual Dependency Flowchart

```mermaid
flowchart TD
    AGX0["AGX-0: Discovery & Reconciliation (DONE)"] --> AGX1["AGX-1: Terminology, Claims & Copy (START)"]
    AGX0 --> AGX2["AGX-2: AI Gateway Governance (START)"]
    AGX0 --> AGX4["AGX-4: Policy Ack Security Architecture (START)"]
    AGX0 --> AGXC["AGX-C: Consultant Model Architecture (DESIGN)"]

    AGX2 --> AGX3["AGX-3: AI Context & Secure Retrieval"]
    AGX2 --> AGX9["AGX-9: Governed Document Generation"]

    subgraph ExternalOwnerWorkstreams ["Upstream Owning Subsystems (UCME-1E & Navigator)"]
        UCME["UCME-1E: Profiling & Roadmaps"]
        NAV["Navigator: NAV-1 to NAV-7"]
    end

    UCME --> AGX5["AGX-5: Guided Onboarding"]
    NAV --> AGX5
    UCME --> AGX6["AGX-6: Intelligent Roadmap"]
    NAV --> AGX6
    NAV --> AGX7["AGX-7: Guidance & Workspaces"]
    AGX3 --> AGX7
    NAV --> AGX8["AGX-8: Next Best Action"]

    AGX5 --> AGX10["AGX-10: Unified Experience & Dashboard"]
    AGX6 --> AGX10
    AGX7 --> AGX10
    AGX8 --> AGX10

    AGX1 --> AGX11["AGX-11: Enterprise Security, Full Regression & Readiness"]
    AGX3 --> AGX11
    AGX4 --> AGX11
    AGX9 --> AGX11
    AGX10 --> AGX11
```

---

## 3. Scheduling & Auto-Advance Policy

In accordance with Section 0.3.2 and Section 4 of the Directive:
1. **Single-Phase Sequential Execution:** Exactly one phase executes at a time through its 10-step lifecycle and tagged commit/checkpoint.
2. **Security Remediation Priority:** When multiple phases are eligible concurrently, security remediations whose dependencies are met (AGX-4, AGX-2) take scheduling priority over feature phases.
3. **Auto-Advance Boundary:** Automatic advancement across phases is bounded strictly by:
   - Dependency satisfaction evidenced by test results.
   - Zero pending approval gates.
   - Unchanged authoritative database hash (`data/skanda.sqlite`).
