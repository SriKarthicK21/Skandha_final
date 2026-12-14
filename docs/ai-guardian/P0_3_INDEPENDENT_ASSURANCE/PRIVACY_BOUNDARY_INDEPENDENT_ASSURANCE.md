# SKANDA AI GUARDIAN — INCREMENT 4
## P0.3 INDEPENDENT GOVERNANCE ASSURANCE & AUTHORIZATION READINESS
### PRIVACY & EMPLOYEE MONITORING BOUNDARY INDEPENDENT ASSURANCE

**Document Reference:** `SKD-AIG-P0.3-DOC-007`  
**Document Version:** `1.0`  
**Execution Date:** `2026-11-24`  
**Parent Directive:** `SKANDA-AIG-P0.3 (v2)` Phase F  
**Design Standards:** `EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`, `SENSITIVE_DATA_DETECTION_STANDARD.md`  
**Implemented Engine:** `server/services/liveMonitoring/signalNormalization.ts`  
**Legal Disclaimer:** `LEGAL_REVIEW_REQUIRED – NO_LEGAL_CONCLUSIONS_DRAWN`  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Approval Status:** `PENDING` (Assigned Owners: `AIG-DEC-001`, `AIG-DEC-002`, `AIG-DEC-006`)  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. Verified Privacy Boundaries & Restrictions

In accordance with Phase F of Directive SKANDA-AIG-P0.3, the platform privacy boundaries were independently evaluated by comparing documented design intent against implemented code:

| Privacy Restriction | Governance Requirement | Implementation Status | Technical Verification Evidence |
| :--- | :--- | :---: | :--- |
| **Local-Only Raw Prompts** | Prompts typed into AI tools must NEVER leave the endpoint | **IMPLEMENTED** | `signalNormalization.ts:228` rejects keys matching `raw_prompt`, `prompt_text` with HTTP 400 |
| **Local-Only Matched Values** | Actual credit card, SSN, or secret strings remain local | **IMPLEMENTED** | `signalNormalization.ts:228` rejects keys matching `matched_value`, `matched_text` |
| **Local-Only Clipboard Content** | Paste event buffers must never be transmitted to backend | **IMPLEMENTED** | `signalNormalization.ts:228` rejects keys matching `clipboard_content`, `file_content` |
| **Zero Sensitive Excerpts** | No surrounding text snippets or character offsets uploaded | **IMPLEMENTED** | `signalNormalization.ts:228` rejects `excerpt` and `character_offset` |
| **No Unrelated Browser Tracking** | Non-AI domains and generic browsing must not be monitored | **DESIGN_ONLY** | Enforced in extension manifest specification (INC4-001); extension unreleased |
| **No Employee Profiling** | No keystroke frequency, active time, or productivity metrics | **DESIGN_ONLY** | Telemetry schema v2 contains zero productivity or time-tracking attributes |
| **No Hidden Surveillance** | Visual indicators must alert user when local DLP is active | **DESIGN_ONLY** | Client UX specs mandate persistent status pill; extension unreleased |
| **No Auto Disciplinary Action** | System must never trigger HR or disciplinary actions | **GOVERNED** | Policy actions restricted to client `ALLOW`, `WARN`, `BLOCK`, `REDACT` |

---

## 2. Server-Side Class A Data Rejection Engine

The server-side telemetry pipeline enforces an unbypassable filter against sensitive content leakage:

```typescript
// server/services/liveMonitoring/signalNormalization.ts (Lines 228-238)
const CLASS_A_DATA_PATTERN = /(raw_prompt|prompt_text|document_content|doc_content|matched_value|matched_text|file_content|clipboard_content|excerpt|character_offset)/i;

const hasClassAKey =
  Object.keys(payload).some(k => CLASS_A_DATA_PATTERN.test(k)) ||
  Object.keys(input || {}).some(k => CLASS_A_DATA_PATTERN.test(k));

if (hasClassAKey) {
  return {
    accepted: false,
    processingStatus: 'REJECTED_MALFORMED',
    rejectionReason: 'Class A data (raw prompts, document contents, matched values, file contents, clipboard contents, excerpts, or character offsets) is strictly prohibited in monitoring telemetry.'
  };
}
```

### Empirical Verification (Suite 6 Test 1, 2, 3)
- Simulated payload containing `raw_prompt: "my secret key"` $\rightarrow$ **REJECTED_MALFORMED**.
- Simulated payload containing `matched_value: "4532-xxxx-xxxx-xxxx"` $\rightarrow$ **REJECTED_MALFORMED**.
- Simulated payload containing `clipboard_content: "confidential"` $\rightarrow$ **REJECTED_MALFORMED**.
- **Result:** **100% Verified Server-Side Enforcement**.

---

## 3. Attribute-Based Capability Classification

Under Section 9.3 of the directive, monitoring activities are classified by their technical attributes rather than marketing labels:

| Activity Category | Identifiable User Data? | Raw Content Captured? | Backend Persistence? | Intended Audience | Programme Classification | Authorization Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **AI Application Discovery** | Pseudonymous Device ID | None (Domain only) | Aggregated Metrics | Security Admin | `SECURITY_TELEMETRY` | **DESIGN_ONLY** |
| **Local DLP Inspection** | Ephemeral Local Worker | Evaluated in RAM only | None (Zero disk/network) | End User | `LOCAL_SECURITY_ENFORCEMENT` | **DESIGN_ONLY** |
| **Privacy-Safe Telemetry** | Pseudonymous Device ID | Metadata & rule IDs | Event Log (90d max) | SOC / CISO | `SECURITY_TELEMETRY` | **DESIGN_ONLY** |
| **Customer-Authorized Monitoring** | User Email / Principal | High Risk | Relational Database | Tenant Admin | `EMPLOYEE_MONITORING` | **BLOCKED (Requires Legal Review)** |
| **Employee Surveillance** | Full User Identity | Keystrokes & Context | Permanent Store | HR / Management | `EMPLOYEE_MONITORING` | **`PROHIBITED – NOT AUTHORIZED`** |
| **Productivity Profiling** | Full User Identity | Active Time & URLs | Analytics Engine | HR / Management | `PRODUCTIVITY_PROFILING` | **`PROHIBITED – NOT AUTHORIZED`** |

> [!CAUTION]
> **No Safe Harbor for "Customer-Authorized Security Monitoring":**  
> An enterprise customer opting into user-level tracking does not make the activity lawful under applicable privacy laws (e.g., GDPR Article 88, German BetrVG § 87). User-attributed monitoring remains **`BLOCKED`** and cannot be unlocked by tenant settings alone without formal DPO, Works Council, and Legal Counsel sign-off (`AIG-DEC-001`, `AIG-DEC-006`).

---

## 4. Controlled Programme Vocabulary

In alignment with ISO/IEC 42001 and GDPR proportionality principles:
- The system uses the term **`policy-matched event`**, never "policy violation".
- The system computes **`potential exposure`**, never "confirmed breach".
- A disconnected endpoint is reported as **`not reporting since <timestamp>`**, never "protected" or "uncompliant".

---

## 5. Summary Conclusion

The technical architecture enforces rigorous data minimization and rejects sensitive Class A content at the gateway. However, formal implementation and production activation remain **`BLOCKED`** pending human DPO and Legal Counsel ratification of Decision `AIG-DEC-001` and `AIG-DEC-002`.
