# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# POLICY AUTHORING, APPROVAL LIFECYCLE & SEGREGATION OF DUTIES

**Document ID:** `SKANDA-AIG-EXT-INC3-POL-AUTH-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `GOVERNANCE & POLICY LIFECYCLE SPECIFICATION`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Governance & Compliance Architecture Team  
**Date:** 2026-11-20  

---

## 1. POLICY LIFECYCLE STATE MACHINE

Enterprise AI Guardian policies progress through seven immutable states:

```
                  +-------------+
                  |    DRAFT    |<-----------------------+
                  +-------------+                        |
                         | (submit_for_review)           | (reject)
                         v                               |
                  +-------------+                        |
                  | UNDER_REVIEW|------------------------+
                  +-------------+
                         | (approve [SoD enforced])
                         v
                  +-------------+
                  |   APPROVED  |
                  +-------------+
                         | (sign & publish [hash-bound])
                         v
                  +-------------+
       +--------->|  PUBLISHED  |---------+
       |          +-------------+         |
       | (new sequence)  | (revoke)       | (expiry)
       v                 v                v
+-------------+   +-------------+   +-------------+
| SUPERSEDED  |   |   REVOKED   |   |   EXPIRED   |
+-------------+   +-------------+   +-------------+
```

---

## 2. STATE TRANSITION TABLE

| From State | Event / Action | Actor Role | Guards & Conditions | To State | Audit Event Emitted |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **None** | `CREATE_DRAFT` | `POLICY_AUTHOR` | Tenant exists; valid initial settings. | `DRAFT` | `AIG_POLICY_DRAFT_CREATED` |
| `DRAFT` | `UPDATE_DRAFT` | `POLICY_AUTHOR` | Actor is draft author; draft editable. | `DRAFT` | `AIG_POLICY_DRAFT_UPDATED` |
| `DRAFT` | `SUBMIT_REVIEW`| `POLICY_AUTHOR` | Valid deterministic compilation; resource bounds pass. | `UNDER_REVIEW`| `AIG_POLICY_SUBMITTED_FOR_REVIEW` |
| `UNDER_REVIEW`| `APPROVE` | `POLICY_APPROVER`| **SoD Guard:** `approverId != authorId`. | `APPROVED` | `AIG_POLICY_APPROVED` |
| `UNDER_REVIEW`| `REJECT` | `POLICY_APPROVER`| Rejection reason documented. | `DRAFT` | `AIG_POLICY_REJECTED` |
| `APPROVED` | `PUBLISH` | `PLATFORM_SYSTEM`| **Hash Guard:** Current content hash matches approved hash. **Lock Guard:** If policy contains `BLOCK`/`REDACT`, `ENFORCEMENT_AND_BLOCKING` must be UNLOCKED. | `PUBLISHED` | `AIG_POLICY_PUBLISHED` |
| `PUBLISHED` | `SUPERSEDE` | `PLATFORM_SYSTEM`| New package published with sequence $N+1$. | `SUPERSEDED` | `AIG_POLICY_SUPERSEDED` |
| `PUBLISHED` | `REVOKE` | `POLICY_APPROVER`| Immediate administrative revocation authorized. | `REVOKED` | `AIG_POLICY_REVOKED` |
| `PUBLISHED` | `EXPIRE` | `PLATFORM_SYSTEM`| Wall-clock time $> \text{expiryTime}$. | `EXPIRED` | `AIG_POLICY_EXPIRED` |

---

## 3. GOVERNANCE CONTROLS & SECURITY SAFEGUARDS

### 3.1 Segregation of Duties (SoD Enforcement)
To prevent a single rogue administrator or compromised account from authoring and deploying arbitrary inspection rules:
* The policy author (`author_user_id`) CANNOT approve the policy (`approver_user_id`).
* `approvePolicyDraft()` checks `author_user_id !== approver_user_id`. Attempted self-approval throws `SegregationOfDutiesError` with HTTP 403.
* If a tenant has only a single administrator account, approval is logged explicitly with warning: `"SINGLE_ACTOR_APPROVAL_NO_INDEPENDENT_REVIEW"`.

### 3.2 Approval-to-Signing Content Hash Binding
A critical vulnerability in code/policy signing systems occurs when content is altered between approval and signing. Skanda prevents this via cryptographic hash-binding:
1. Upon `APPROVE`, the system compiles the policy, computes its SHA-256 digest, and stores the digest in `aig_policy_approvals.content_hash`.
2. When the signing service is triggered (`signAndPublishPolicy`), it compiles the candidate package and recomputes the SHA-256 digest.
3. The signing service asserts: $\text{CurrentDigest} == \text{ApprovedDigest}$.
4. If the digests differ by even one bit, signing is ABORTED with `APPROVAL_HASH_MISMATCH` and an audit security alert is generated.

### 3.3 Activation Lock Choke Point Enforcement
* If a compiled policy package contains one or more `BLOCK` or `REDACT` actions, publishing the policy requires the governing capability `ENFORCEMENT_AND_BLOCKING` to be in state `UNLOCKED`.
* If `ENFORCEMENT_AND_BLOCKING` is `LOCKED` (the system default), the publishing service refuses the operation with HTTP 423 `CAPABILITY_LOCKED`.

### 3.4 Immutability of Published Packages
Once transitioned to `PUBLISHED`:
* Package records in `aig_policy_packages` cannot be updated or overwritten.
* Changes require creating a new draft and publishing a new sequence ($N+1$).
* Database triggers prevent SQL `UPDATE` operations on published package rows.
