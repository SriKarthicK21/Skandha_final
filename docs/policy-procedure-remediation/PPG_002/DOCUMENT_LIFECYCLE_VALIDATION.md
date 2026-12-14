# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### DOCUMENT LIFECYCLE & SEGREGATION OF DUTIES REPORT (WS-G)

**Document Reference:** SKANDA-PPG-LIF-002  
**Parent Execution:** SKANDA-PPG-001  
**Workstream:** WS-G (Document Lifecycle and Segregation of Duties)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Evaluation Status:** **MET** (State Machine, SoD Invariants & Publication Gating Verified)

---

## 1. NINE CANONICAL LIFECYCLE STATES

The Skanda Policy Governance Engine ([server/services/PolicyGovernanceEngine.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/PolicyGovernanceEngine.ts)) enforces a deterministic finite-state machine governing policy progression:

```mermaid
stateDiagram-v2
    [*] --> GENERATING: Generation Triggered
    GENERATING --> DRAFT: Content Synthesized & Persisted
    GENERATING --> FAILED: Provider Error / Timeout
    DRAFT --> IN_REVIEW: submitForReview()
    IN_REVIEW --> REVISION_REQUIRED: rejectDocument()
    REVISION_REQUIRED --> DRAFT: Edit Content
    IN_REVIEW --> APPROVED: approveDocument() [Enforced SoD]
    APPROVED --> PUBLISHED: publishDocument() [Quality Gate Passed]
    PUBLISHED --> UNDER_REVIEW: Scheduled Periodic Review Triggered
    UNDER_REVIEW --> APPROVED: Re-authorized Without Change
    UNDER_REVIEW --> DRAFT: Substantive Amendments Initiated
    PUBLISHED --> SUPERSEDED: New Version Approved & Published
    PUBLISHED --> ARCHIVED: Decommissioned / Withdrawn
    SUPERSEDED --> ARCHIVED: Historical Retention Expired
```

### 1.1 State Definitions
1. `GENERATING`: In-flight synthesis. Document is non-queryable and non-approvable.
2. `DRAFT`: Editable working draft. Version identifier is tagged with `-DRAFT` (e.g. `1.0.0-DRAFT`).
3. `IN_REVIEW`: Formal approval workflow initiated. Document is locked against concurrent edits.
4. `REVISION_REQUIRED`: Reviewer rejected draft with specific requested amendments.
5. `APPROVED`: Formally authorized by an eligible human approver who is not an author or editor. Bound to immutable content hash.
6. `PUBLISHED`: Official organizational policy. Quality gate evaluated, open placeholders zero, active for acknowledgement campaigns.
7. `UNDER_REVIEW`: Published document undergoing scheduled periodic audit (annual or quarterly review).
8. `SUPERSEDED`: Replaced by a newly approved and published version. Retained for audit provenance.
9. `ARCHIVED`: Formally withdrawn or retired with recorded reason code and authorizing actor.

---

## 2. SEGREGATION OF DUTIES (SoD) ENFORCEMENT

Segregation of Duties is enforced strictly on the server side:

### 2.1 The Four SoD Invariants
- **Invariant 1 (Author Prohibition):** The creating author or any recorded editor of a document version is **strictly prohibited** from approving that version:
  ```typescript
  if (doc.authorEmail.toLowerCase() === params.actorEmail.toLowerCase()) {
    throw new Error('SEGREGATION_OF_DUTIES_VIOLATION: Document author cannot approve their own document.');
  }
  ```
- **Invariant 2 (AI Prohibition):** AI agents, synthetic services, and background workers have zero approval authority:
  ```typescript
  if (params.actorRole === 'AI_AGENT' || params.actorEmail.includes('ai-agent')) {
    throw new Error('UNAUTHORIZED_APPROVAL: AI Agents cannot approve governance documents.');
  }
  ```
- **Invariant 3 (Role Authorization):** Only authorized governance roles configured in the tenant Approval Matrix (e.g., `CISO`, `EXECUTIVE`, `LEGAL_COUNSEL`) can approve documents.
- **Invariant 4 (Hash Binding):** Approval cryptographically binds to the exact content hash (`sha256`) of the approved draft. Any subsequent edit invalidates the approval and requires a new revision cycle.

---

## 3. PUBLICATION QUALITY GATE EVALUATION

Before a document can transition to `PUBLISHED`, `validatePublicationQualityGate(doc)` evaluates four mandatory preconditions:

1. **Formal Executive Approval:** Document status must be `APPROVED` with a valid human approver email and timestamp.
2. **Zero Open Placeholders:** The document must contain zero unresolved `NEEDS_CLIENT_INPUT` placeholders.
3. **Quality Evaluation Score:** The document must satisfy a minimum overall quality threshold of `75%` with zero critical dimension failures.
4. **Canonical Control Integrity:** All cited controls must resolve to active records in the Canonical Framework Library.

If any check fails, publication is blocked with an HTTP 400 response detailing the exact blockers.
