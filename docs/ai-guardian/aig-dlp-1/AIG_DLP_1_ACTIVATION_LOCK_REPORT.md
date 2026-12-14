# Skanda Enterprise AI Guardian — Activation Lock Guard Architecture Report
**Document ID:** `AIG-DLP-1-ACTIVATION-LOCK-001`  
**Phase:** `AIG-DLP-1` (Security Foundation and Activation Lock)  
**Parent Directive:** `SKANDA-AIG-DLP-1-EXEC-001`  
**Target Workstream:** `WS-7` (Activation Lock Choke Point)  
**Status:** COMPLETE & VERIFIED  
**Date:** 2026-11-19  

---

## 1. Executive Summary & Design Philosophy

The core architectural invariant of the Skanda Enterprise AI Guardian security foundation is that **all inspection, detection, monitoring, and enforcement capabilities initialize in a `LOCKED` state by default**. No customer data may be intercepted, inspected, or acted upon until an explicit, dual-custody authorization process has been completed.

---

## 2. Governed Capabilities Catalog

Implemented in [`server/services/aiGuardian/activationLock.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/activationLock.ts):

```mermaid
graph TD
    subgraph "7 Governed Capabilities (Default: LOCKED)"
        C1["1. AI_DLP_LIVE_INSPECTION"]
        C2["2. SHADOW_AI_DISCOVERY"]
        C3["3. EMPLOYEE_MONITORING_PIPELINE"]
        C4["4. AI_ENFORCEMENT_ACTIONS"]
        C5["5. EVIDENCE_VAULT_CAPTURE"]
        C6["6. BROWSER_EXTENSION_TELEMETRY"]
        C7["7. PROMPT_INSPECTION_LAYER"]
    end
    C1 --> G{"ActivationLockGuard"}
    C2 --> G
    C3 --> G
    C4 --> G
    C5 --> G
    C6 --> G
    C7 --> G
    G -- "LOCKED" --> Deny["403 Forbidden: CAPABILITY_LOCKED"]
    G -- "ACTIVE" --> Allow["Allow Execution"]
```

1. **`AI_DLP_LIVE_INSPECTION`:** Live evaluation of AI requests against data loss prevention rule sets.
2. **`SHADOW_AI_DISCOVERY`:** Unsanctioned AI tool and web domain usage discovery.
3. **`EMPLOYEE_MONITORING_PIPELINE`:** Monitoring of user prompts, sessions, and interactions.
4. **`AI_ENFORCEMENT_ACTIONS`:** Automated blocking, redacting, routing, or alerting.
5. **`EVIDENCE_VAULT_CAPTURE`:** Storage of compliance incident artifacts and cryptographic proofs.
6. **`BROWSER_EXTENSION_TELEMETRY`:** Client-side extension telemetry and web-session ingest.
7. **`PROMPT_INSPECTION_LAYER`:** Deep inspection of prompt text, system prompts, and tool calls.

---

## 3. Dual-Custody Approval Protocol (Segregation of Duties)

Activation of any governed capability requires two distinct authorized actors:

```mermaid
sequenceDiagram
    autonumber
    actor Requester as Compliance Manager / SecOps (Requester)
    participant Guard as ActivationLockGuard
    actor Approver as CISO / Executive Approver (Approver)
    participant Audit as EnterpriseAuditService

    Note over Guard: Initial State: LOCKED
    Requester->>Guard: requestActivation(tenant, capability, requesterEmail, ticket)
    Guard->>Audit: Record AIG_ACTIVATION_REQUESTED
    Note over Guard: State: PENDING_APPROVAL
    
    rect rgb(255, 230, 230)
    Requester->>Guard: approveActivation(same requester email)
    Guard-->>Requester: 403 Forbidden: SELF_APPROVAL_PROHIBITED (SoD Violation)
    end

    Approver->>Guard: approveActivation(tenant, capability, approverEmail)
    Guard->>Audit: Record AIG_ACTIVATION_APPROVED
    Note over Guard: State: ACTIVE
    Guard-->>Approver: Activation Gate Confirmed Active
```

### 3.1 Segregation of Duties (SoD)
The system programmatically prevents self-approval:
```typescript
if (gate.requestedBy.toLowerCase() === approverEmail.toLowerCase()) {
  throw new ActivationLockError(
    'Dual-custody violation: Requester and Approver cannot be the same principal.',
    403,
    'SELF_APPROVAL_PROHIBITED'
  );
}
```

### 3.2 Automated Expiration & Revocation
- Activations support an optional expiration window (`ttlMs`). When expired, calls to `isCapabilityActive` fail closed back to `LOCKED`.
- Explicit revocation: An authorized administrator can invoke `revokeActivation(tenantId, capability, actorEmail, reason)`.

---

## 4. Global Emergency Kill-Switch

For rapid threat containment or regulatory freeze orders, `ActivationLockGuard` provides a global emergency kill-switch:
- **API:** `triggerGlobalKillSwitch(actorEmail, reason)`.
- **Latency:** Instantaneous (< 1 millisecond).
- **Behavior:** All active gates across all tenants are immediately suspended (`isCapabilityActive` returns `false` globally).
- **Audit:** Emits a high-severity `AIG_GLOBAL_KILL_SWITCH_TRIGGERED` audit event.

---

## 5. Verification Results

Verified via [`tests/ai-guardian/ws7-activation-lock.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/ai-guardian/ws7-activation-lock.test.ts) (6/6 tests passed):
- Default `LOCKED` state for unconfigured tenants verified.
- Rejection of active calls with `403 CAPABILITY_LOCKED` verified.
- Request-to-pending lifecycle transition verified.
- Dual-custody SoD enforcement (rejection of self-approval) verified.
- Successful activation upon distinct approver approval verified.
- Global emergency kill-switch immediate effect verified.
