# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING: PRIVACY & EMPLOYEE MONITORING MODEL
## Privacy-by-Design Architecture, Attribution Standard, Anti-Profiling Controls, and DPIA Input Register

- **Feature Reference:** `AIG-DLP-RTM-001` (Section 3.3, 4.1)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `DESIGN FOR REVIEW, STATUS PROPOSED`
- **Assessor Personas:** Principal Privacy Architect & Corporate Data Protection Specialist *(Working personas only; non-authorizing per Section 0.6)*
- **Execution Mode:** `MODE D (Design and Analysis Only)` `[GOVERNANCE_AUDIT]`
- **Repository Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Authoritative Database:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact & Untouched**) `[CODE_VERIFIED]`

---

## 1. Core Privacy Architecture & Local Content Boundary

The Real-Time AI DLP Monitoring module is built upon the foundational rule that **employee communications and sensitive data belong to the data subject and the tenant, and must never enter the SaaS monitoring pipeline**:

1. **Zero Class A Egress:**
   - Raw user prompts, pasted text, matched substrings, document contents, file names, clipboard text, and character offsets (Class A Content) are processed exclusively in the local browser extension execution context.
   - Ephemeral memory containing inspected strings is wiped immediately upon completion of the interception event.
   - The backend server has zero content detection capabilities; it possesses no scanning engine, no machine learning classifiers, and no third-party AI call paths.
2. **Device-Reported Observation Standard:**
   - All telemetry events received by the backend are software-bound observations reported by an endpoint sensor.
   - Telemetry indicates only that a device-side rule matched an input pattern. It is **not proof** of what a specific human user did, not evidence of compliance, and not proof of actual data exfiltration.

---

## 2. Attribution Model & Time-Versioned Device Resolution

Attribution in endpoint monitoring involves inherent technical limitations that must be transparently disclosed to all operators and auditors:

1. **Endpoint Identity Boundary:**
   - The browser extension identifies a cryptographic keypair bound to a browser profile and workstation (`device_id`). It does **not** possess native biometric or user authentication capabilities.
   - Shared workstations, multi-profile browsers, and endpoint reassignments create unavoidable attribution ambiguity.
   - *Binding Disclosure:* The following limitation statement is embedded in the dashboard UI help drawer and all generated compliance reports:
     > *"Notice: Telemetry represents device-reported sensor events. Identity attribution is derived from administrative device-user associations valid at the time of ingestion. Shared endpoints or multi-user profiles may introduce attribution skew."*
2. **Time-Versioned Association:**
   - Telemetry payloads transmit only the tenant-scoped `device_id`.
   - When resolving employee identity, the backend queries the historical device assignment registry (`aig_device_registry`) using the event's `ingested_at` timestamp.
   - Reassigning a laptop to a new employee does not retroactively alter the attribution of historical events.

---

## 3. Pseudonymous Default Presentation & Audited Reveal Workflow

To minimize workplace surveillance and comply with GDPR Art. 25/32 and national labor standards (e.g., German BetrVG):

1. **Pseudonymous by Default:**
   - The Live DLP Monitoring dashboard presents employee references strictly as tenant-scoped pseudonyms:
     $$\text{Pseudonym} = \text{HMAC-SHA256}(\text{TenantSalt}, \text{user\_id}) \rightarrow \text{EMP-xxxx-xxxx}$$
   - Direct personal identifiers (name, corporate email, employee ID) are never rendered in aggregate dashboards, live streams, or alert overviews.
2. **Identity Reveal as a Controlled Exception:**
   - Revealing the true identity behind an event is a restricted, multi-step privileged action.
   - **Prerequisites for Identity Reveal:**
     - Operator holds the `aig:monitoring:identity:reveal` permission (distinct from standard monitoring read).
     - Feature capability `EMPLOYEE_MONITORING` is unlocked (by default **`STRICTLY LOCKED`**).
     - Operator must enter a mandatory written justification (case reference, incident ID, or investigation rationale).
3. **Immutable WORM Read Auditing:**
   - Every execution of an identity reveal action is recorded in the platform's Cryptographic WORM Audit Ledger:
     - Timestamp (ISO 8601 UTC)
     - Operator User ID & Tenant ID
     - Targeted Event ID & Pseudonym
     - Stated Investigation Justification
     - *Note: The revealed personal data itself is never written to the audit log.*
4. **Data Export Prohibition:**
   - Bulk CSV, JSON, or Excel export endpoints for employee telemetry are explicitly prohibited and not implemented.

---

## 4. Fine-Grained Access Control (RBAC & ABAC)

Access to AI Guardian monitoring is partitioned into five distinct, segregated permissions:

| Permission Key | Functional Scope | Permitted User Personas | Audit Requirement |
|:---|:---|:---|:---|
| **`aig:monitoring:aggregate:read`** | View high-level aggregate KPI cards, trend counters, and system health status. | SOC Analyst, Security Auditor, Compliance Officer | Standard session log |
| **`aig:monitoring:events:read`** | View the live DLP event stream with pseudonymous employee IDs and event metadata. | Security Analyst, Incident Responder | Standard session log |
| **`aig:monitoring:identity:reveal`** | Execute an audited reveal to map a pseudonymous ID to a natural person. | Data Protection Officer, HR Legal Lead (Joint grant) | Mandatory WORM audit log entry |
| **`aig:alerts:rules:manage`** | Author, activate, modify, or delete alert rules and threshold policies. | Lead Security Engineer, GRC Administrator | Policy audit log |
| **`aig:alerts:triage`** | Update alert status (ACKNOWLEDGE, INVESTIGATE, RESOLVE, ESCALATE). | Incident Response Team | Alert state transition audit |

- **Multi-Tenant Isolation:** Tenant context is derived strictly from trusted authentication tokens (JWT). Cross-tenant queries are blocked at the database manager level.
- **Platform Operator Access:** Cloud platform operators and super-administrators have zero access to customer monitoring telemetry without a tenant-approved, time-bound, audited support grant.

---

## 5. Absolute Prohibition of Employee Profiling & Productivity Scoring

In accordance with Section 4.1.5, the system prohibits using DLP monitoring for workforce performance evaluation:

1. **No Behavioral Profiling:**
   - No individual employee risk scores, employee rankings, leaderboards, or productivity metrics are computed, stored, or displayed.
   - No trend baselines (e.g., "User X uses AI 30% more than peers") are calculated.
2. **Objective Alert Thresholds:**
   - Alert rules operate exclusively on device-level counters within a sliding time window (e.g., $\ge 3$ blocked attempts on Device $D$ within 10 minutes).
   - An alert is an objective threshold condition, **never a rating of an employee's trustworthiness or performance**.
3. **Purpose Limitation Statement:**
   - The monitoring feature is designed and authorized solely for:
     1. Protecting enterprise intellectual property and confidential data from accidental transmission to public GenAI.
     2. Verifying the operational health and policy synchronization of the AI Guardian endpoint extension.
   - Use of this telemetry for workforce disciplinary action, productivity tracking, or employee performance appraisal is strictly prohibited by platform policy.

---

## 6. Retention, Deletion, and Minimization Standards

1. **Retention Periods (Governed by Decision `RTM-D-08`):**
   - Telemetry Events: Recommended default of 90 days, with automated partition purging.
   - Aggregate Hourly Counters: Recommended retention of 365 days.
   - Device Heartbeats: Rolling 14-day window (write-coalesced to 5-minute intervals).
   - Alert Records: Retained according to the tenant's GRC incident retention policy.
2. **Data Minimization:**
   - **Destination Domains:** Raw URLs, full domains, and hashed domains are excluded. Telemetry carries only closed, enumerated platform IDs (`chatgpt`, `claude`, `gemini`, `copilot`, `generic_fallback`).
   - **File Payloads:** File names are stripped; only coarse category (`DOCUMENT`, `SPREADSHEET`) and size band (`0-1MB`, `1-5MB`, `5-10MB`) are reported.
3. **Data Subject Rights (GDPR Art. 15–17 / CCPA):**
   - Data subject access and erasure requests are executed using the tenant-scoped pseudonym identifier. When a deletion request is processed, associated historical device association records are unlinked.

---

## 7. Data Protection Impact Assessment (DPIA) Input Register

The following register provides the structured factual inputs required for the enterprise Data Protection Officer (DPO) and Legal Counsel to conduct a formal DPIA under GDPR Article 35. *(The formal legal assessment and approval belong to the customer/owner and are not established here)*:

| DPIA Section | Architectural Fact / System Behavior | Built-In Mitigating Control |
|:---|:---|:---|
| **1. Nature & Scope of Processing** | Processing of endpoint telemetry indicating policy matches on Generative AI web platforms. | Restricted to corporate devices visiting designated AI platforms. Zero monitoring of unrelated browsing or general network traffic. |
| **2. Categories of Personal Data** | Device identifier, timestamp, platform identifier, detection categories, and derived employee reference. | Zero raw prompt text, zero sensitive payloads, zero document contents, and zero destination URLs. Class A data stays local. |
| **3. Proportionality & Necessity** | Necessary to prevent intellectual property leakage and regulatory non-compliance on AI tools. | Local client-side evaluation minimizes data egress to the absolute minimum necessary to demonstrate control effectiveness. |
| **4. Risk to Employee Rights** | Potential surveillance feeling, misattribution, unauthorized access to work habits. | Pseudonymous default presentation; strict RBAC; immutable audit logging of reveals; absolute prohibition of employee profiling. |
| **5. Data Transfers & Cloud Storage** | Telemetry ingested to customer-selected tenant region. | Data encrypted in transit (TLS 1.3 + DPoP) and at rest (AES-256). Zero third-party analytics or external AI processing. |
| **6. Employee Notification & Transparency** | Clear notification that corporate endpoints utilize DLP policy enforcement. | Extension icon displays active monitoring state; policy rules and categories are visible in the options panel. |

*Standing Rule: Any live identity-attributed monitoring view remains strictly locked behind `EMPLOYEE_MONITORING` pending formal completion of the customer's DPIA, Legal Sign-off, and Works Council Agreement.*
