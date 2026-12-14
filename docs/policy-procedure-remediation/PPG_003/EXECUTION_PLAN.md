# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### STAGED INCREMENTAL EXECUTION PLAN (PPG-003)

**Programme Reference:** SKANDA-PPG-003 (Enterprise Functional Completion & Operational Validation)  
**Parent Execution:** SKANDA-PPG-002  
**Evaluation Standard:** Directive Section 3.2 (Staged Increments with Dependency Relations)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database Initial SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`  

---

## 1. INCREMENT DEPENDENCY GRAPH & STAGES

In strict adherence to Section 3.2, implementation proceeds across gated increments:

```
[I-A: Baseline Test Integrity]
       │
       ├──────────────────────────────┬──────────────────────────────┐
       ▼                              ▼                              ▼
[I-B: Live Provider Validation]  [I-C: Context & Generation]    [I-G: Governance & Security Baseline]
                                      │
       ┌──────────────────────────────┼──────────────────────────────┐
       ▼                              ▼                              ▼
[I-D: Relationship Intelligence] [I-E: Quality Engine]         [I-F: Rendering Services]
       │                              │                              │
       └──────────────────────────────┴──────────────────────────────┘
                                      │
                                      ▼
                        [I-H: Frontend Workspace Status]
                                      │
                                      ▼
                [I-I: End-to-End Journeys & Deployment Readiness]
```

---

## 2. DETAILED INCREMENT SPECIFICATIONS & GATES

### Increment I-A: Test Integrity and Baseline Assurance
- **Prerequisites:** None.
- **Objectives:** Execute all claimed regression suites on a disposable SQLite database (`scratch/disposable_test.sqlite`); verify database isolation; verify zero alteration of authoritative database `data/skanda.sqlite`.
- **Target Evidence:** 10/10 tests passing across `policy-procedure-generation.test.ts` and `policy-procedure-reproduction.test.ts`. Pre- and post-hash identical.
- **Handover Gate:** Baseline tests green, database path override confirmed active.

### Increment I-B: Live AI Provider Validation
- **Prerequisites:** Increment I-A.
- **Objectives:** Audit invocation authority for live provider execution. Under default parameters, live generation is `BLOCKED`. Verify local simulated failure handling (timeout, 429 quota exhaustion, 503 unavailable) and response contracts.
- **Remediation:** Remove automatic fallback in implicit mode (`server/policyGenerationRoutes.ts`). Ensure template generation requires explicit user invocation (`mode: 'template'`).
- **Handover Gate:** Zero automatic fallback; simulated 429/503 return HTTP 503 with `templateFallbackAvailable: true`.

### Increment I-C: Context Resolver and Generation Orchestration (WS-02, WS-03, WS-04, WS-06)
- **Prerequisites:** Increment I-A.
- **Objectives:** Validate multi-framework contextual generation (ISO 27001, ISO 27701, ISO 42001, SOC 2, NIST CSF). Ensure procedure generation accepts `policyDocId` and binds to parent policy version.
- **Handover Gate:** Generated policies and procedures reflect context; missing context yields `NEEDS_CLIENT_INPUT` placeholders; zero compliance side-effects.

### Increment I-D: Policy–Procedure Relationship Intelligence (WS-05)
- **Prerequisites:** Increment I-C.
- **Objectives:** Programmatically encapsulate `PolicyProcedureRelationship` in `PolicyGovernanceEngine.ts`. Implement orphan procedure detection, outdated procedure detection (when parent policy version changes), and documented coverage computation.
- **Handover Gate:** Relationship tracking and contradiction detection verified by execution.

### Increment I-E: Quality Assurance Engine Discrimination (WS-07)
- **Prerequisites:** Increment I-C.
- **Objectives:** Validate 12-dimension evaluation across 5 synthetic profiles (Complete Enterprise, High Maturity, Medium SME, Low Maturity, Empty Stub). Verify strictly monotonic score degradation.
- **Handover Gate:** 5 profiles strictly discriminate ($S_1 > S_2 > S_3 > S_4 > S_5$); publication gate blocks unresolved placeholders.

### Increment I-F: Enterprise Document Production & Export (WS-08)
- **Prerequisites:** Increment I-C, Increment I-E.
- **Objectives:** Validate DOCX, Markdown, HTML, and PDF exports. Confirm dynamic draft watermark callouts (`DRAFT — NOT APPROVED`) are unalterable by content edits. Verify Unicode integrity (Indic and accented scripts).
- **Handover Gate:** Valid OpenXML DOCX bytes, valid PDF generation, watermark integrity confirmed.

### Increment I-G: Document Governance, Lifecycle & Security (WS-10, WS-11)
- **Prerequisites:** Increment I-A; repeat after I-C to I-F.
- **Objectives:** Verify lifecycle state transitions and illegal transition rejection. Verify Segregation of Duties (author/AI cannot approve). Verify multi-tenant isolation, IDOR defense, and canary string non-leakage.
- **Handover Gate:** OWASP API Top 10 defenses verified; canary string completely absent from logs and outputs.

### Increment I-H: Frontend Workspace Completion (WS-09)
- **Prerequisites:** Increments I-C through I-G.
- **Objectives:** Audit UI status indicators against backend contracts. Record interactive browser execution status as `NOT_TESTED` per invocation default.
- **Handover Gate:** Frontend contract alignment confirmed; status honesty verified.

### Increment I-I: End-to-End Acceptance & Deployment Readiness (WS-12, Sections 6 & 8)
- **Prerequisites:** All prior increments.
- **Objectives:** Execute the 15 end-to-end user journeys; perform process restart persistence validation; audit database migration status; compile 16 primary records and supporting registers.
- **Handover Gate:** All 15 acceptance criteria evaluated; final outcome determination rendered.
