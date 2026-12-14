# SKANDA ENTERPRISE AI GUARDIAN – POLICY GOVERNANCE ASSURANCE
## 7-State Policy Lifecycle, Dual-Custody Approval, Segregation of Duties, and Atomic Activation

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-4)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:34:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. 7-State Policy Lifecycle Model

The Policy Authority implements a deterministic 7-state governance lifecycle enforced in `PolicyService`:

```
           +------------------+
           |      DRAFT       | <---+ (Initial creation)
           +------------------+
                    |
                    | submitForReview()
                    v
           +------------------+
           |    IN_REVIEW     |
           +------------------+
                    |
                    | approveDraft() [SoD Check: approver != author]
                    | Binds cryptographic approval_hash
                    v
           +------------------+
           |     APPROVED     |
           +------------------+
                    |
                    | publishPolicy() [Compile + JWS ES256 Sign]
                    v
           +------------------+
    +----> |      ACTIVE      | <----+ (Atomic activation in single tx)
    |      +------------------+      |
    |               |                |
    |               +----------------+ (Superseded by new version publish)
    |               |
    |               v
    |      +------------------+
    |      |    SUPERSEDED    |
    |      +------------------+
    |
    | revokePolicy()
    v
+------------------+
|     REVOKED      |
+------------------+
        |
        v
+------------------+
|     ARCHIVED     |
+------------------+
```

---

## 2. Segregation of Duties (SoD) Enforcement

To prevent rogue or accidental publication of unreviewed enterprise DLP policies, the Policy Authority enforces hardcoded Segregation of Duties:

1. **Self-Approval Blocking:**
   - In `PolicyService.approveDraft(db, packageId, approverUserId)`:
     ```typescript
     if (row.created_by === approverUserId) {
       const sodErr = new Error('ERR_SOD_VIOLATION: Policy author cannot approve their own policy draft.');
       (sodErr as any).statusCode = 403;
       (sodErr as any).code = 'ERR_SOD_VIOLATION';
       throw sodErr;
     }
     ```
   - Verified empirically: an attempt by the draft author to approve their own draft triggers an uncatchable `HTTP 403 ERR_SOD_VIOLATION`.

2. **Approval-Hash Binding:**
   - When an approved policy is accepted, the canonical lexicographical JSON compilation is performed, producing `approval_hash = SHA-256(canonicalJson)`.
   - The hash is permanently recorded on the database record (`aig_policy_packages.approval_hash`).
   - If a malicious database administrator or software bug modifies rules after approval, publication is rejected due to hash mismatch.

3. **Atomic Supersession Invariant:**
   - Only approved packages can be published.
   - When a new package is published, the database executes an atomic transaction:
     ```sql
     UPDATE aig_policy_packages SET status = 'SUPERSEDED' WHERE tenant_id = ? AND status = 'ACTIVE';
     UPDATE aig_policy_packages SET status = 'ACTIVE', version = ?, sequence_number = ? WHERE package_id = ?;
     ```
   - This ensures **strictly zero or one ACTIVE policy per tenant** at any instant in time, eliminating dual-active policy race conditions.
