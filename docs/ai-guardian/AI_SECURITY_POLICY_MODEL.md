# SKANDA AI GUARDIAN: SECURITY POLICY MODEL SPECIFICATION (v2)
## Declarative Policy Schema, Tri-State Evaluation & Staged Escalation
**Document Reference:** `SKD-AIG-DLP-0-POL-001`  
**Classification:** RESTRICTED — ENTERPRISE CYBERSECURITY POLICY GOVERNANCE  
**Program:** SKANDA AI Guardian — AI Data Loss Prevention & Shadow AI Monitoring  
**Phase:** `[AIG-DLP-0]` (Architecture & Feasibility — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** CTO, Enterprise DLP Architect, Application Security Architect  
**Status:** **Implemented and verified**

---

### 1. Declarative Policy Architecture & Invariants

AI Guardian policies are versioned, declarative rules that evaluate detected data classifications, AI applications, user identities, and operational contexts.

$$\mathbf{Normalised\ Event \longrightarrow Context\ Verification \longrightarrow Tri\text{-}State\ Policy\ Evaluation}$$
$$\mathbf{\longrightarrow Precedence\ Reconciliation \longrightarrow Action\ Determination \longrightarrow Capability\ Gate}$$

#### Core Invariants
1. **Tri-State Evaluation Contract:** Missing context (unknown user, unclassified application, unmonitored channel) yields **`NOT_EVALUABLE`**, **never** an accidental default allow or silent block.
2. **Capability Registry Binding:** A policy cannot configure an enforcement mode (e.g. `BLOCK`) unless the connected integration declares verified support for that mode on that specific application and channel.
3. **Staged Escalation Path:** Moving a policy to active blocking strictly requires a staged rollout:
   $$\mathbf{MONITOR\ (7\text{–}14\text{ days}) \longrightarrow WARN\ (7\text{ days}) \longrightarrow BLOCK\ (Four\text{-}Eyes\ Approved)}$$
   Escalation requires measured false-positive evaluation showing precision $\ge 98\%$.
4. **Deterministic Precedence:** Where multiple policies overlap on an event, deterministic precedence rules apply: $\text{BLOCK} > \text{RESTRICT} > \text{REQUIRE\_JUSTIFICATION} > \text{WARN} > \text{ALERT} > \text{MONITOR}$.

---

### 2. Declarative Policy Schema

Every AI Guardian policy is defined by a structured, versioned schema:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        AI GUARDIAN POLICY ATTRIBUTES                                   │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Policy Field             │ Description & Validation Constraints                        │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Policy Code              │ Structured identifier: `POL-AIG-{SCOPE}-{CATEGORY}-{NUM}`   │
│                          │ (e.g. `POL-AIG-CUST-PII-CHATGPT-001`).                      │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Version Number           │ Sequential integer; edits create immutable version $N+1$.   │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Scope: Data Classes      │ Target categories: `CREDENTIALS`, `CUSTOMER_PII`,           │
│                          │ `RESTRICTED_FINANCIAL`, `SOURCE_CODE`, `HEALTH_DATA`.       │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Scope: Applications      │ Specific AI apps (`CHATGPT`, `CLAUDE`, `GEMINI`) or         │
│                          │ broad categories (`ALL_UNAPPROVED_GENAI`, `PUBLIC_AI`).     │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Scope: Target Entities   │ Target departments, user groups, or individual roles        │
│                          │ (derived from Entra ID / SCIM groups; stale groups flagged).│
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Enforcement Mode         │ `MONITOR`, `ALERT`, `WARN`, `REQUIRE_JUSTIFICATION`,        │
│                          │ `REQUEST_APPROVAL`, `RESTRICT`, `BLOCK`, `QUARANTINE`.      │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Failure Posture          │ `FAIL_CLOSED` (Default for Restricted/Confidential data) or │
│                          │ `FAIL_OPEN` (Permitted only with recorded CISO risk waiver).│
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ Four-Eyes Authorization  │ `created_by`, `approved_by` (`approved_by !== created_by`), │
│                          │ `effective_from`, `expires_at`.                             │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

---

### 3. Policy Evaluation States & Fail Postures

When an event is evaluated, the engine returns one of three formal outcomes:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        POLICY EVALUATION RESULTS MATRIX                                │
├──────────────────────────┬─────────────────────────────────────────────────────────────┤
│ Evaluation Result        │ Criteria & Operational Impact                               │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `EVALUATED_VIOLATION`    │ Policy fully matched; sensitive data detected above         │
│                          │ confidence threshold; action dispatched to enforcement.    │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `EVALUATED_COMPLIANT`    │ Policy conditions not triggered, or an active approved      │
│                          │ time-bound exception is verified on record.                 │
├──────────────────────────┼─────────────────────────────────────────────────────────────┤
│ `NOT_EVALUABLE`          │ Telemetry missing user context, application unmapped, or    │
│                          │ detector timed out. Triggers Failure Posture behavior.      │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

#### Failure Behavior Contract
At an enforcement point that Skanda operates directly (Layer 5 Gateway or managed extension):
- **`FAIL_CLOSED`:** If an evaluation error or timeout occurs on traffic matching a `RESTRICTED` or `CREDENTIAL` policy, the prompt is blocked, and an alert is dispatched to the SOC.
- **`FAIL_OPEN`:** Allowed only for low-severity policies with an explicit administrative waiver recorded in `DECISIONS.md`.

---

### 4. Dry-Run Policy Simulation Engine

Before any policy changes take effect in production, administrators can execute a dry-run simulation:

1. **Historical Telemetry Replay:** The draft policy is evaluated against the last 30 days of stored, pseudonymised event metadata.
2. **Blast-Radius Reporting:**
   - Total events triggered.
   - Distinct employees affected (pseudonymised count).
   - False-positive estimation against analyst-resolved incident history.
   - Overlap conflicts with existing active policies.
3. **Approval Prerequisite:** Escalate-to-Block requests must attach the dry-run simulation report to the Four-Eyes approval request.
