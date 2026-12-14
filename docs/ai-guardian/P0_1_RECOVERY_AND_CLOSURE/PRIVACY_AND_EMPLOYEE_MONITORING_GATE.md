# SKANDA AI GUARDIAN — INCREMENT 4
## P0.1 EXECUTION INTEGRITY RECOVERY & GOVERNANCE CLOSURE
### PRIVACY & EMPLOYEE MONITORING GOVERNANCE GATE

**Document Reference:** `SKANDA-AIG-P0.1-DOC-011`  
**Execution Reference:** `SKANDA-AIG-P0.1`  
**Parent Directive:** `SKANDA-AIG-P0` | **Grandparent:** `Increment 4 – Enterprise DLP`  
**Operating Mode:** MODE D – Controlled Governance Assurance & Security Containment  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING HUMAN GOVERNANCE RATIFICATION`

---

## 1. TWO-LAYER GOVERNANCE ARCHITECTURE

In strict adherence to Section 8.3, privacy assurance is evaluated across two distinct, un-mergeable layers:
1. **Layer 1 (Product-Release Governance):** Skanda platform engineering approvals, DPIA clearance, privacy-by-design architectural validation, and statutory compliance across EU GDPR, Indian DPDP Act, and Singapore PDPA.
2. **Layer 2 (Per-Tenant Enablement Prerequisites):** Operational prerequisites that must be satisfied by a specific customer organization prior to sensor activation within their tenant (e.g. employee notices, works council consultations, policy acknowledgments).

---

## 2. PRIVACY & SENSOR CAPABILITY EVALUATION

| Monitoring Subsystem | Technical Mechanism | Data Categories Captured | Content Leaves Endpoint? | User Identifiability | Mandatory Design Principle Alignment | Governance Status |
|---|---|---|---|---|---|---|
| **AI Platform Discovery** | Process name and browser URL inspection (e.g. `chatgpt.com`, `anthropic.com`) | Destination domain, timestamp, application name | Metadata only (No prompt body) | Pseudonymized Device ID | Detection $\neq$ Violation | **DESIGN_ONLY** (Layer 1 NOT_MET) |
| **Local Prompt Inspection** | Regex & regex-token scanning of prompt input areas | Pattern match score, rule identifier, category | **NO** (Evaluated client-side locally in memory) | Pseudonymized Tenant User ID | Blocked attempt $\neq$ Exposure | **DESIGN_ONLY** (Layer 1 NOT_MET) |
| **Sensitive Data Detection** | High-entropy & regex pattern matcher (PII, credentials, API keys) | Match type (e.g. `CREDENTIAL_SECRET`), classification tag | **NO** (Only match metadata is stored) | Pseudonymized User ID | Potential exposure $\neq$ Confirmed incident | **DESIGN_ONLY** (Layer 1 NOT_MET) |
| **Attachment & File Inspection** | Local MIME verification and client-side hash matching | File hash, MIME type, byte size | **NO** (Files never exfiltrated to central server) | Device ID | Device not reporting $\neq$ Protected | **DESIGN_ONLY** (Layer 1 NOT_MET) |
| **Clipboard Inspection** | OS clipboard text change event interceptor | Content type, match class | **NO** (Scanned in local buffer only) | User ID | No employee surveillance | **DESIGN_ONLY** (Layer 1 NOT_MET) |
| **User-Level Productivity Scoring** | Aggregated keystroke timing, active/idle time tracking, user rank | Keystroke rates, idle durations, application usage | **YES** (Aggregated telemetry) | Direct User Attribution | **VIOLATES NO-PROFILING PRINCIPLE** | **CONFLICT_WITH_DESIGN_PRINCIPLE (REJECTED)** |
| **Device Surveillance & Screen Capture**| Periodic desktop screen capture or keystroke logging | Raw bitmaps, keystroke logs | **YES** (Raw content) | Direct Identity | **VIOLATES PRIVACY STANDARD** | **PROHIBITED / EXCLUDED** |

---

## 3. CORE DESIGN PRINCIPLES ENFORCEMENT

Under `docs/ai-guardian/EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`:
1. **A Detection is Not a Violation:** An unverified pattern match (e.g. random number resembling a credit card) is cataloged as an event indicator, not a confirmed compliance breach.
2. **A Blocked Attempt is Not an Exposure:** When the client-side sensor intercepts a secret before transmission, zero data has left the perimeter. Public dashboards must never label blocked attempts as exposures.
3. **A Potential Exposure is Not a Confirmed Incident:** Formal security incident classification requires human compliance triage.
4. **A Device Not Reporting is Never Described as Protected:** If an endpoint stops sending heartbeats, it is marked `OFFLINE_UNVERIFIED`.
5. **Strict Prohibition of Employee Profiling:** Individual employee behavioral scoring, productivity metrics, and user ranking are permanently **`PROHIBITED`**.

---

## 4. GATE CONCLUSION

- **Layer 1 Status:** **NOT_MET** (Awaiting formal DPO, Legal, and Security approvals).
- **Layer 2 Status:** **DESIGN_ONLY** (Customer workforce enablement prerequisites defined but unactivated).
- **Employee Monitoring State:** **STRICTLY DISABLED & LOCKED**.
