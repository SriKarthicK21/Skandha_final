# SKANDA-PPG-004A: DOCUMENT LIFECYCLE & GOVERNANCE VERIFICATION
**Module:** Policy and Procedure Generation  
**Directive:** SKANDA-PPG-004A – Live Operational Verification and Critical Acceptance Closure  
**Scope:** Document Lifecycle State Machine, Segregation of Duties (SoD), Publication Gate, Version Immutability  
**Evaluation Status:** **`PASSED`**  

---

## 1. Governance Lifecycle State Machine

The SKANDA platform implements a formal finite-state machine governing the lifecycle of all policies and procedures. In accordance with Premise `P4A-PR-05`, the canonical model consists of **nine distinct states**:

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Initial Generation
    DRAFT --> IN_REVIEW: Submit for Review
    IN_REVIEW --> PENDING_APPROVAL: Escalated / Routing
    IN_REVIEW --> APPROVED: CISO / Peer Approval
    PENDING_APPROVAL --> APPROVED: Final Sign-off
    IN_REVIEW --> DRAFT: Rejected / Rework
    APPROVED --> PUBLISHED: Publication Gate Passed
    PUBLISHED --> SUPERSEDED: Version Advanced
    PUBLISHED --> IMPACTED_BY_CHANGE: Regulatory Trigger
    PUBLISHED --> WITHDRAWN: Policy Retired
    SUPERSEDED --> ARCHIVED: Retention Expiry
```

### Supported State Transitions & Invariant Rules
1. **`DRAFT`:** Document is created via AI or template. Editable by author. Cannot be published directly.
2. **`IN_REVIEW`:** Formal peer review underway. Content locked against unversioned overwrites.
3. **`PENDING_APPROVAL`:** Optional staging state for multi-stage approval workflows.
4. **`APPROVED`:** Formally signed off by authorized non-author stakeholder (e.g., CISO).
5. **`PUBLISHED`:** Distributed organization-wide. Triggers mandatory acknowledgement campaigns and evidence collection.
6. **`SUPERSEDED`:** Replaced by newer published version. Historical record retained for audit defense.
7. **`ARCHIVED`:** End of legal retention period. Stored read-only.
8. **`WITHDRAWN`:** De-authorized or retired by executive action.
9. **`IMPACTED_BY_CHANGE`:** Automated flag triggered when upstream regulations (e.g., ISO, NIST, GDPR) change.

---

## 2. Segregation of Duties (SoD) Enforcement

To prevent governance fraud, compliance conflict of interest, and regulatory non-conformities, SKANDA enforces strict server-side Segregation of Duties:

### Empirical Test Execution (Harness Journey 3)
1. **Negative Test 1 — Author Self-Approval Blocked:**
   - *Scenario:* User `author@canarycorp.io` generated policy `POL-CANARY-01` and subsequently attempted to approve it via `POST /api/v1/policy-governance/documents/:id/approve`.
   - *System Response:* **HTTP 400 Bad Request**.
   - *Error Body:* `{"success": false, "error": "SEGREGATION_OF_DUTIES_VIOLATION: Document author (author@canarycorp.io) cannot approve their own document. Independent review required."}`
   - *Result:* **PASSED (Self-approval strictly prevented)**.

2. **Negative Test 2 — AI Agent Approval Blocked:**
   - *Scenario:* Service account `usr-ai-bot` (Role: `AI_AGENT`) attempted to approve the document.
   - *System Response:* **HTTP 400 Bad Request**.
   - *Error Body:* `{"success": false, "error": "UNAUTHORIZED_APPROVAL: Automated AI agents are strictly prohibited from approving governance policies. Human sign-off is required."}`
   - *Result:* **PASSED (Human-in-the-loop enforced)**.

3. **Positive Test — Independent CISO Approval Succeeded:**
   - *Scenario:* Authorized CISO `ciso@canarycorp.io` (Role: `CISO`) submitted approval with formal sign-off notes.
   - *System Response:* **HTTP 200 OK**.
   - *Document State:* Transitioned cleanly from `IN_REVIEW` to `APPROVED`.
   - *Result:* **PASSED**.

---

## 3. Publication Quality Gate Verification

Before an approved policy can become legally binding on employees (`PUBLISHED`), it must pass the automated **Publication Quality Gate** (`validatePublicationQualityGate`):

- **Gate Criteria Evaluated:**
  1. Document must be in `APPROVED` status.
  2. Accountable owner email and role must be assigned.
  3. Purpose statement must be $\ge 20$ characters.
  4. Scope statement must be $\ge 20$ characters.
  5. RACI roles and responsibilities must be populated.
  6. Must be bound to at least one canonical GRC control code.
  7. **Zero Open Client Input Placeholders:** Document must contain **zero** `NEEDS_CLIENT_INPUT` tags.

### Quality Gate Execution Evidence
- **Negative Execution:** Attempting to publish policy `POL-CANARY-01` while open placeholders remained was rejected with HTTP 400:  
  `PUBLICATION_BLOCKED: Quality gate failed: Document contains unresolved NEEDS_CLIENT_INPUT placeholders. All client input items must be resolved prior to publication.`
- **Positive Execution:** Once the organizational team resolved all placeholders and assigned ownership, publication succeeded with HTTP 200, advancing the status to `PUBLISHED` and generating the initial cryptographic version hash.

---

## 4. WORM Version Immutability & Digest Integrity

In accordance with Write Once, Read Many (WORM) audit standards:
- Published versions cannot be altered in place.
- Any revision creates a new version record (`2.0.0-DRAFT`) in the `versions` array.
- Each version record maintains an independent SHA-256 digest computed across title, effective date, framework codes, and normalized content sections.

---

## 5. Summary Conclusion

The Document Lifecycle and Governance workflows operate with complete integrity, enforcing SoD, human accountability, publication gates, and immutable audit trails without exception.
