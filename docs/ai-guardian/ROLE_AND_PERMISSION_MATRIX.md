# SKANDA AI GUARDIAN — Role & Permission Matrix, Least Privilege & Separation of Duties

| Field | Value |
|---|---|
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Status | Approved Authorization Architecture Baseline |
| Scope | Fine-Grained RBAC Permissions, Separation of Duties (SoD) Rules, and Dual-Authorization Controls |
| Security Model | Least Privilege & Fail-Closed Access Control via Platform RBAC Registry |

---

## 1. Executive Summary & Authorization Architecture

AI Guardian operates at the intersection of security enforcement, intellectual property protection, and employee workplace privacy. To prevent insider surveillance, unauthorized policy tampering, and accidental disclosure of sensitive secrets, the platform implements **strict Separation of Duties (SoD)** and fine-grained Role-Based Access Control (RBAC).

No single user—including platform administrators—possesses unilateral authority to draft and publish policies, configure raw content capture, or unmask pseudonymised employee identities.

---

## 2. Fine-Grained Permission Registry

The following nine distinct permissions are registered in `server/rbac/permissions.ts` under the `ai_guardian` domain:

| Permission Name | Operational Description | Purpose & Least-Privilege Scope | Risk Tier |
|---|---|---|---|
| `ai_guardian.read` | View AI Guardian dashboard, aggregated metrics, coverage reports, and application inventory. | Read-only access to anonymised, aggregated data. Granted to auditors, executives, and security analysts. | Tier 1 (Low) |
| `ai_guardian.policy.manage` | Create, edit, and simulate DLP policies in DRAFT or TEST mode. | Configuration of detection rules, thresholds, and actions. Cannot activate rules in production. | Tier 2 (Medium) |
| `ai_guardian.policy.approve` | Formally approve and publish draft policies into ACTIVE production status. | Authorizes production blocking and inline enforcement rules. Subject to SoD checks. | Tier 3 (High) |
| `ai_guardian.investigate` | Search minimised incident logs (`aig_events`) and review triggered alerts. | Requires mandatory case reference and purpose code. Accesses pseudonymised data only. | Tier 2 (Medium) |
| `ai_guardian.reveal` | Submit a formal request to unmask a pseudonymised employee identity or redacted snippet. | Generates a time-bounded reveal request with justification. Cannot self-approve. | Tier 3 (High) |
| `ai_guardian.reveal.approve` | Adjudicate and approve/deny employee unmasking requests. | Held exclusively by Data Protection Officers (DPO) and Legal Counsel. Dual-custody required. | Tier 4 (Critical) |
| `ai_guardian.capture.manage` | Configure or toggle optional raw payload content capture. | Default-OFF feature. Requires dual executive authorization and DPA acknowledgement. | Tier 4 (Critical) |
| `ai_guardian.integration.manage` | Configure connectors, register integrations, and rotate HMAC signing credentials. | Managing Layer 1–4 external feeds and KMS keys. | Tier 3 (High) |
| `ai_guardian.access_log.review` | Audit investigator queries, unmasking requests, and administrative actions. | Independent oversight of investigator behavior to detect misuse or surveillance. | Tier 2 (Medium) |

---

## 3. Standard Enterprise Role-to-Permission Mapping

| Enterprise Role | `read` | `policy.manage` | `policy.approve` | `investigate` | `reveal` | `reveal.approve` | `capture.manage` | `integration.manage` | `access_log.review` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **AI Security Architect** | $\checkmark$ | $\checkmark$ | — | $\checkmark$ | $\checkmark$ | — | — | $\checkmark$ | — |
| **Chief Information Security Officer (CISO)** | $\checkmark$ | — | $\checkmark$ | $\checkmark$ | — | — | $\checkmark$ (Dual) | — | $\checkmark$ |
| **Data Protection Officer (DPO) / Legal** | $\checkmark$ | — | $\checkmark$ | — | — | $\checkmark$ | $\checkmark$ (Dual) | — | $\checkmark$ |
| **Security Operations Analyst (SecOps)** | $\checkmark$ | — | — | $\checkmark$ | $\checkmark$ | — | — | — | — |
| **GRC & Compliance Manager** | $\checkmark$ | $\checkmark$ | — | $\checkmark$ | — | — | — | — | $\checkmark$ |
| **Platform / Integration Engineer** | $\checkmark$ | — | — | — | — | — | — | $\checkmark$ | — |
| **External Compliance Auditor** | $\checkmark$ | — | — | — | — | — | — | — | $\checkmark$ |

---

## 4. Separation of Duties (SoD) & Dual-Authorization Enforcement

```mermaid
sequenceDiagram
    participant Sec as Security Engineer (Author)
    participant CISO as CISO / Lead (Approver)
    participant PDP as Policy Engine (Frozen Version)

    Sec->>Sec: Draft Policy Changes (v2.1-draft)
    Sec->>Sec: Run Policy Simulation on Historic Events
    Sec->>CISO: Submit Policy Version for Approval
    CISO->>CISO: Review Trace, Impact, Simulation Report
    Note over Sec,CISO: Software Check: Author UserID != Approver UserID
    CISO->>PDP: Sign & Publish Version (ai_guardian.policy.approve)
    PDP-->>PDP: Freeze v2.1 as ACTIVE in Production
```

### Mandatory SoD Enforcement Rules (Programmatic)

1. **Policy Publication SoD:**
   * **Rule:** A user who created or modified a draft policy version cannot publish that same version to `ACTIVE`.
   * **Enforcement:** `server/lib/sodGuard.ts` asserts `req.user.id !== policyVersion.created_by_user_id`. Violation returns `403 SECOND_PERSON_REQUIRED`.
2. **Employee Identity Unmasking SoD:**
   * **Rule:** An investigator requesting identity re-identification cannot approve their own reveal request.
   * **Enforcement:** Approval API (`POST /api/ai-guardian/reveal/:id/approve`) verifies `req.user.id !== revealRequest.requested_by_user_id` and requires `ai_guardian.reveal.approve`.
3. **Content Capture Dual-Authorization:**
   * **Rule:** Enabling content capture for any tenant requires concurrent authorization from both the CISO (`ai_guardian.policy.approve`) and DPO (`ai_guardian.reveal.approve`).
   * **Enforcement:** Capture toggle remains inactive until two cryptographic approval signatures are registered.
4. **Independent Audit Log Oversight:**
   * **Rule:** Investigators with `ai_guardian.investigate` permission cannot possess `ai_guardian.access_log.review` to modify or suppress audit records.

---

## 5. Purpose-Bound Investigation Protocol

Every access to granular incident logs or search queries by an investigator must supply metadata defining the legitimate business purpose:

```typescript
interface InvestigationAccessContext {
  investigatorId: string;
  tenantId: string;
  caseReference: string;       // e.g. "SEC-INC-2026-8842"
  purposeCode: InvestigationPurpose; // "SECURITY_INCIDENT" | "REGULATORY_REQUEST" | "DATA_LEAK_INQUIRY"
  timestamp: string;
}
```

* Queries lacking a valid `caseReference` or `purposeCode` are rejected with `400 PURPOSE_SPECIFICATION_REQUIRED`.
* The full search predicate, returned record IDs, and investigator context are committed to `DurableAuditLedger` synchronously.
