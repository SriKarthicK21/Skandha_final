# SKANDA ENTERPRISE AI GUARDIAN – DECISION APPROVAL REGISTER
## Section 3 Decision Ledger, Human Dispositions, and Architectural Analysis

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-003` (Sections 3, 8)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Audit Timestamp:** `2026-11-20T08:35:00.000Z`
- **Standing Rule:** In accordance with Section 3, all fields not explicitly supplied in the Invocation block default to **PROVISIONAL**. Executor analysis fields are labeled *"executor analysis, not an approval"*.

---

## 1. Decision Status Summary Table

| Decision ID | Label / Scope | Decision Class | Human Invocation Input | Governing Status | Dependency Impact |
|:---|:---|:---|:---|:---|:---|
| **DEC-INC4-01** | Shared DLP Engine Architecture | **GATING** | Blank `[ ]` | **PROVISIONAL** | Blocks WS-1 implementation until resolved |
| **DEC-INC4-02** | Tenant Custom Pattern Mechanism | **GATING** | Blank `[ ]` | **PROVISIONAL** | Blocks custom pattern compiler until resolved |
| **DEC-INC4-03** | National Country Pack Scope | Provisional Allowed | Blank `[ ]` | **PROVISIONAL** | Defaults to 8 packs (checksums active) |
| **DEC-INC4-04** | Attachment Formats & Limits | Provisional Allowed | Blank `[ ]` | **PROVISIONAL** | Defaults to INC4-002 limits (10MB/30s/64MB/10x) |
| **DEC-INC4-05** | Uninspectable / Encrypted Files | **GATING** | Blank `[ ]` | **PROVISIONAL** | Blocks attachment policy compilation |
| **DEC-INC4-06** | Personal Name Detection Boundary | Provisional Allowed | Blank `[ ]` | **PROVISIONAL** | Defaults to contextual cues & tenant dicts only |
| **DEC-INC4-07** | In-Page Match Highlighting | Provisional Allowed | Blank `[ ]` | **PROVISIONAL (OFF)**| Default OFF; enabling requires scope amendment |
| **DEC-INC4-08** | WARN User Override Workflow | Provisional Allowed | Blank `[ ]` | **PROVISIONAL** | Defaults to trusted user gesture (`isTrusted`) |
| **DEC-INC4-09** | Confidence & Sensitivity Scoring | Provisional Allowed | Blank `[ ]` | **PROVISIONAL** | Defaults to integer formula & caps |
| **DEC-INC4-10** | Tenant vs Group Audience Targeting| Provisional Allowed | Blank `[ ]` | **PROVISIONAL (DEFERRED)**| Tenant-wide only; group targeting deferred |
| **DEC-INC4-11** | Content-Script Budget Resolution | **GATING** | Blank `[ ]` | **PROVISIONAL** | Blocks Stage S1 in Mode I |
| **DEC-INC4-12** | Parser / Offscreen Budget Resolution| **GATING** | Blank `[ ]` | **PROVISIONAL** | Blocks attachment work in Stage S1 |
| **DEC-INC4-13** | Truncation Action Above Cap | Provisional Allowed | Blank `[ ]` | **PROVISIONAL** | Defaults to WARN on truncation |
| **DEC-INC4-14** | Destination-Domain Telemetry | **GATING** | Blank `[ ]` | **PROVISIONAL (NONE)**| Blocks domain telemetry; platform IDs only |
| **DEC-INC4-15** | Copilot Surfaces in Scope | **GATING (Copilot)**| Blank `[ ]` | **PROVISIONAL** | Restricts Copilot adapter to generic fallback |

---

## 2. Detailed Decision Records

### DEC-INC4-01: Shared DLP Engine Mechanism
- **Human Input Fields:**
  - Decision: `Not supplied (Default: PROVISIONAL)`
  - Human Rationale: `Not supplied`
  - Approver Name & Date: `Unassigned` | `Unrecorded`
  - Approval Reference: `None`
  - Effective Baseline Version: `SKANDA-AIG-EXT-INC4-001 (Commit eaa2b34d...)`
- **Executor Analysis (Not an Approval):**
  - *Technical Implication:* Implemented as `packages/dlp-engine` workspace package. Single source of detection truth compiled into extension and consumed by backend CI/authoring.
  - *Security & Privacy Boundary:* No server-side dlpEngine or prompt scanning orchestrator. Zero Class A data transmitted to backend.

### DEC-INC4-02: Tenant Custom Pattern Matching Mechanism
- **Human Input Fields:**
  - Decision: `Not supplied (Default: PROVISIONAL)`
  - Human Rationale: `Not supplied`
  - Approver Name & Date: `Unassigned` | `Unrecorded`
- **Executor Analysis (Not an Approval):**
  - *Technical Implication:* Declarative Matchers (Aho-Corasick linear-time dictionary search) serve as primary mechanism. Custom regexes restricted to AST-validated subset without nested quantifiers.
  - *Security Boundary:* Prevents Catastrophic Backtracking (ReDoS). Terminable worker execution timeout capped at 20 ms.

### DEC-INC4-05: Treatment of Uninspectable & Encrypted Attachments
- **Human Input Fields:**
  - Decision: `Not supplied (Default: PROVISIONAL)`
  - Human Rationale: `Not supplied`
  - Approver Name & Date: `Unassigned` | `Unrecorded`
- **Executor Analysis (Not an Approval):**
  - *Technical Implication:* The enterprise default stance is `BLOCK` with user notification. Tenant policies may configure `WARN` requiring employee override.
  - *Security Boundary:* Silent pass-through is strictly prohibited as a catastrophic DLP bypass.

### DEC-INC4-11: Content-Script Budget Conflict Resolution
- **Human Input Fields:**
  - Decision: `Not supplied (Default: PROVISIONAL)`
  - Options Available: (A) Raise content-script budget; (B) Compact core in content script + full engine in offscreen worker; (C) Reduced synchronous set; (D) Decide after S1 measurement.
- **Executor Analysis (Not an Approval):**
  - *Technical Implication:* Option B (compact core in content script with full offscreen fallback on complex inputs) preserves the 35 KB bundle limit without skipping full detection.

### DEC-INC4-14: Destination-Domain Telemetry Standard
- **Human Input Fields:**
  - Decision: `Not supplied (Default: PROVISIONAL)`
- **Executor Analysis (Not an Approval):**
  - *Technical Implication:* In the absence of an approved human decision, destination-domain telemetry is completely disabled. Only registered platform IDs (`chatgpt`, `claude`, etc.) and an enumerated `UNAPPROVED_AI_TOOL` tag are transmitted.
  - *Privacy Boundary:* Hashing hostnames is pseudonymous, not anonymous. Omitting domain telemetry eliminates dictionary recovery attacks.
