# SKANDA GUIDED GRC EXPERIENCE (AGX) — Phase Status & Gate Register

| Field | Value |
|---|---|
| Program | SKANDA Guided GRC Experience, Terminology & Claims Governance (AGX) |
| Active Phase | `[AGX-0]` (Reconciliation, Discovery & Governance Design) |
| Last Updated | 2026-11-19 |
| Program Status | In Progress — AGX-0 Documentation & Readiness Gate |
| Governing Document | Programme Charter (v2) |

---

## 1. Multi-Phase Program Status Register (AGX-0 to AGX-5)

| Phase ID | Phase Name | Scope Summary | Status | Gate Result | Verification Deliverable |
|---|---|---|---|---|---|
| **AGX-0** | **Reconciliation & Discovery** | Forensic ground truth audit (10 items), 14 inconsistency resolutions, Programme Reconciliation, Entity Reuse Matrix, Schema Fit Assessment, Claims Policy & Copy Inventory, Terminology & Document Generation Design, Security & Privacy Assessment, Decision Request Pack (Decisions 1..18). Read-only documentation gate. | **Implemented and verified** | **PASSED** (Documentation Complete) | `docs/skanda-intelligent-experience/AGX_0_PHASE_REPORT.md` |
| **AGX-1** | **Terminology, Claims & Copy Governance** | Governed dual-terminology layer (Professional vs Beginner), user preference setting, search integration, claims scan engine, copy register remediation. | **Implemented and verified** | **PASS_WITH_CONDITIONS** | `docs/skanda-intelligent-experience/AGX_1_PHASE_REPORT.md` |
| **AGX-2** | **Guided Document Generation Foundation** | Governed template lifecycle (four-eyes review, versioning), deterministic generation engine, integration with existing policy governance lifecycle, provenance, editable drafts. | Not implemented | *Pending* | Blocked awaiting AGX-1 + Content Governance Decisions |
| **AGX-3** | **AI-Assisted Drafting (Shared Gateway)** | AI-assisted drafting through shared AI Gateway, strict Mode P unavailable state handling, mock provider labelled not live. Live model calls blocked on SI-D01. | Not implemented | *Pending* | Blocked awaiting AGX-2 + Shared AI Gateway. Live calls blocked on SI-D01 |
| **AGX-4** | **Policy Acknowledgement Security Architecture** | Policy acknowledgement cryptographic signing engine, HKDF per-tenant keys, canonical serialization, key versioning, SCIM/Entra requirements. Campaigns paused on directory source. | **Implemented and verified** | **PASS_WITH_CONDITIONS** | `docs/skanda-intelligent-experience/AGX_4_PHASE_REPORT.md` |
| **AGX-5** | **Cross-Programme Journey Acceptance & Rollout** | 7 core customer journeys + negative journeys executed with synthetic data, full regression, accessibility audit (WCAG 2.2 AA), rollout readiness. | Not implemented | *Pending* | Blocked awaiting all preceding phases and owning programmes |

---

## 2. Gate Criteria Flow

```
[AGX-0: Discovery & Reconciliation] ──► [Executive Authorization & Decision Pack Sign-Off]
                 │
                 ▼
         [AGX-1: Terminology & Claims Governance]
                 │
                 ▼
         [AGX-2: Guided Document Generation Foundation]
                 │
                 ├──► [AGX-3: AI-Assisted Drafting (Mode P)] ──► [SI-D01 Live Approval]
                 │
                 ├──► [AGX-4: Employee Acknowledgement] (BLOCKED on Directory Source)
                 │
                 ▼
         [AGX-5: Journey Acceptance, Full Regression & Rollout Readiness]
```

---

## 3. Invariants & Governance Summary

* **Read-Only Invariant:** Verified. Zero product code, zero database mutations, zero schema migrations committed.
* **Authoritative Database Protection:** Verified. `data/skanda.sqlite` checksum (`995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`) and size (5,566,464 bytes) preserved identically.
* **Ownership Invariant:** Single owner per capability strictly enforced across UCME-1E, Navigator, and AGX.
* **Truth Model Invariant:** No fabricated compliance claims, no synthetic readiness percentages, and no consequential acts performed by AI or automation.
* **Stop Condition:** Reached at Gate AGX-0 boundary. Halting execution immediately; awaiting explicit executive approval before initiating Phase AGX-1.


---

## 4. Master Directive (v2) Phase Crosswalk & Execution Register

* **Governing Directive:** `AGX-MASTER-EXEC-001` (Section 1.5)
* **Date Appended:** 2026-11-19T06:32:00Z
* **Resolution Status:** Adopted Master Directive's 11-phase sequence as execution plan; all earlier AGX-0 identifiers preserved as historical aliases.

| Directive Phase ID | Earlier AGX-0 Alias | Phase Scope Summary | Owning Programme | Upstream Dependencies | Current Status |
|---|---|---|:---:|---|:---:|
| **AGX-0** | `AGX-0` | Programme Reconciliation, Discovery & Architecture Design | **AGX** | None | **Implemented & Verified (PASS)** |
| **AGX-1** | `AGX-1` | Terminology, Claims and Copy Governance | **AGX** | Baseline Reconciliation | **PASS_WITH_CONDITIONS** |
| **AGX-2** | Sub-part of `AGX-3` | AI Gateway Governance & Direct Provider Route Migration | **AGX / SI** | Gateway Foundation (SI-3A/3B), LIRA-1B-1 | **Eligible (Ready)** |
| **AGX-3** | Sub-part of `AGX-3` | AI Context, Approved Guidance & Secure Retrieval | **NAV-4/6 / AGX**| AGX-2 Passed, NAV-4/6 Gates | *Blocked on AGX-2* |
| **AGX-4** | Earlier `AGX-4` | Policy Acknowledgement Security Architecture (HMAC/HKDF) | **AGX / Platform**| Secrets Provider (FIND-004) | **PASS_WITH_CONDITIONS** |
| **AGX-5** | Upstream Journey A | Guided Customer Onboarding Integration & Plain Language | **UCME-1E / NAV-1/2** | UCME-1E & NAV-1/2 Gates | *Blocked on Owners* |
| **AGX-6** | Upstream Journey B/C | Intelligent Implementation Roadmap Workflow Integration | **UCME-1E / NAV-3** | UCME-1E & Framework Content | *Blocked on Owners* |
| **AGX-7** | Upstream Guidance | Guidance and Guided Task Workspaces Integration | **NAV-3 / NAV-4** | NAV-3, NAV-4, AGX-3 | *Blocked on Owners* |
| **AGX-8** | Upstream NBA | Next Best Action Rule Reconciliation & State Lifecycle | **NAV-5** | NAV-5 Engine & Event Stream | *Blocked on Owners* |
| **AGX-9** | Earlier `AGX-2` + `AGX-3`| Governed Deterministic & AI-Assisted Document Generation | **AGX** | AGX-2, Policy Engine, Templates | *Blocked on AGX-2* |
| **AGX-10** | Upstream Journey G | Unified Experience, Objective Metrics & Dashboard | **NAV-3 / Metrics**| NAV-3, Metric Register, AGX-5..8 | *Blocked on Owners* |
| **AGX-11** | Earlier `AGX-5` | Enterprise Security, Full Regression, Rollout Readiness | **AGX** | All preceding phases closed | *Blocked on all above* |
| **AGX-C** | Architecture Design | Multi-Tenant Membership & Consultant Switching Model | **AGX (Design)**| None (Design documentation) | **Eligible (Design-Only)** |
