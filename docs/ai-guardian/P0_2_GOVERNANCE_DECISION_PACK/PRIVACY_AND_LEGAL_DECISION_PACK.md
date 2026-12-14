# PRIVACY AND LEGAL DECISION PACK

```
================================================================================
RECORD IDENTIFIER   : SKD-AIG-P0.2-DOC-009
PROGRAMME           : Skanda AI Guardian (Enterprise DLP / Increment 4)
DOCUMENT VERSION    : 0.1
CREATION DATE       : 2026-11-24
CLASSIFICATION      : RESTRICTED – INTERNAL GOVERNANCE ONLY
RESPONSIBLE ROLE    : Data Protection Officer & Privacy Legal Counsel
APPROVAL STATUS     : NOT_APPROVED – PENDING HUMAN LEGAL & DPO SIGN-OFF
EVIDENCE REFERENCES : EMPLOYEE_MONITORING_PRIVACY_STANDARD.md (CD893AB2A06E...);
                      SKD-AIG-P0.2-DOC-002; SKD-AIG-P0.2-DOC-007;
                      SKD-AIG-P0.2-DOC-008; GDPR Art. 5, 6, 9, 35, 88;
                      BetrVG §87(1) Nr. 6; India DPDP Act 2023 Sec. 4-8.
CHANGE HISTORY      : 2026-11-24 v0.1 Initial consolidation under Directive P0.2
================================================================================
```

---

## 1. PLATFORM PRIVACY BOUNDARY (PRIMARY SOURCE VERIFICATION)

Per Directive P0.2 Section 8.1, the authoritative platform privacy boundary was located, inspected, and verified from primary evidence in `docs/ai-guardian/EMPLOYEE_MONITORING_PRIVACY_STANDARD.md` (Document Reference `SKD-AIG-DLP-0-PRIV-001`, SHA-256: `CD893AB2A06EBDE5675F403FA7708C39F29CA9707CA5C2CD2FF31D124409BC1F`).

### 1.1 Verbatim Platform Boundary Statement
The platform establishes the following five non-negotiable architectural pillars:
> 1. **The Monitoring Charter Product Gate:** User-level monitoring cannot be enabled for any tenant until an authorized Monitoring Charter is recorded and cryptographically signed.
> 2. **Pseudonymisation by Default:** All employee identities are pseudonymised across analytics, logs, exports, and dashboards.
> 3. **Strict Purpose Limitation:** Monitoring data is restricted exclusively to cybersecurity and data leakage prevention. It is architecturally barred from performance management, disciplinary tracking, or employee productivity metrics.
> 4. **No Covert Monitoring:** Covert monitoring features are strictly prohibited. Transparent employee notices are integrated into the product.
> 5. **No Full Conversation Storage:** Complete multi-turn conversations and raw prompts are never captured or retained.

### 1.2 Invocation Default Binding
Under Directive P0.2 Invocation Default (Section 0.3), user-level events and employee-level reporting are formally **classed as employee monitoring and prohibited**. Consequently, any capability or activity classified as `EMPLOYEE_MONITORING` or `PRODUCTIVITY_PROFILING` is maintained in a status of **PERMANENTLY DISABLED AND PROHIBITED**. Changing this boundary would require a formal corporate design-principle amendment, which is recorded as an open governance item without endorsement.

---

## 2. PRIVACY CLASSIFICATION METHODOLOGY (FOUR-TIER MODEL)

To establish mathematical and legal precision, all current and proposed AI Guardian activities are evaluated against five structural criteria:
1. **Content Inspection Location:** Where text or payloads are analyzed (client-side in-memory DOM vs. cloud server).
2. **Content Egress:** Whether raw prompts, snippets, or content-derived text leave the endpoint.
3. **Attribution Target:** Whether an event is bound to an ephemeral/pseudonymized device (`deviceId`) or a person (`userId`, email, SSO GUID).
4. **User History Tracking:** Whether sequential interactions are aggregated to construct an individual employee audit trail.
5. **Evaluation Purpose:** Whether data is utilized to assess employee performance, conduct, or working speed.

### 2.1 The Four Mutually Exclusive Categories
```
+---------------------------------------------------------------------------------------------------+
|                                   PRIVACY CATEGORY TAXONOMY                                       |
+------------------------------+--------------------------------------------------------------------+
| LOCAL_SECURITY_ENFORCEMENT   | Client-side in-memory regex/AST inspection; zero data egress;     |
|                              | immediate ALLOW/BLOCK action; zero user tracking.                  |
+------------------------------+--------------------------------------------------------------------+
| SECURITY_TELEMETRY           | Aggregated or pseudonymized device-level counts (e.g. Rule X fired |
|                              | on Device Y); zero user identities; zero prompt text egress.       |
+------------------------------+--------------------------------------------------------------------+
| EMPLOYEE_MONITORING          | Observation attributed to an identifiable person; user history;    |
|                              | PROHIBITED without Layer 2 Monitoring Charter & Co-Determination.  |
+------------------------------+--------------------------------------------------------------------+
| PRODUCTIVITY_PROFILING       | Quantitative scoring of employee output, speed, or AI reliance;    |
|                              | ARCHITECTURALLY BARRED & PERMANENTLY PROHIBITED.                   |
+------------------------------+--------------------------------------------------------------------+
```

---

## 3. ACTIVITY CLASSIFICATION MATRIX (10 MASTER ACTIVITIES)

Each of the ten AI Guardian operational activities is classified and mapped against the privacy boundary below:

| # | Operational Activity | Content Location | Egress from Endpoint? | Attribution | User History? | Purpose Evaluation? | Assigned Category | Platform Status |
| :-: | :--- | :--- | :--- | :--- | :-: | :-: | :--- | :--- |
| **1** | **AI Platform Discovery** | URL bar / DOM | Domain only (e.g. `chatgpt.com`) | Device GUID | No | No | `SECURITY_TELEMETRY` | **Conditionally Permitted** |
| **2** | **Local Prompt Inspection** | Client in-memory | **Zero Egress** (Local DOM only) | None | No | No | `LOCAL_SECURITY_ENFORCEMENT` | **Permitted** |
| **3** | **Sensitive Data Classification**| Client in-memory | **Zero Egress** (Local regex/AST) | None | No | No | `LOCAL_SECURITY_ENFORCEMENT` | **Permitted** |
| **4** | **Attachment Inspection** | Client WebWorker| **Zero Egress** (In-memory parse) | None | No | No | `LOCAL_SECURITY_ENFORCEMENT` | **Permitted** |
| **5** | **Clipboard Inspection** | Client in-memory | **Zero Egress** (In-memory paste) | None | No | No | `LOCAL_SECURITY_ENFORCEMENT` | **Permitted** |
| **6** | **Device-Level Monitoring** | Local OS/Browser| Pseudonymized Device GUID | Device GUID | No | No | `SECURITY_TELEMETRY` | **Conditionally Permitted** |
| **7** | **User-Level Security Events** | Server Ingest | Timestamp, User ID, Rule ID | Identifiable User | **Yes** | **Yes** | `EMPLOYEE_MONITORING` | **DISABLED & PROHIBITED** |
| **8** | **Administrative Dashboards** | Web UI / DB | Anonymized Aggregates | Tenant / Device | No | No | `SECURITY_TELEMETRY` | **Conditionally Permitted** |
| **9** | **Data Retention & Purging** | Central Database| N/A (Server lifecycle) | Database record | N/A | N/A | `SECURITY_TELEMETRY` | **Conditionally Permitted** |
| **10**| **Cross-Border Processing** | Cloud Gateway | Cross-border JSON payload | Device GUID | No | No | `SECURITY_TELEMETRY` | **Conditionally Permitted** |

---

## 4. DETAILED ACTIVITY ASSESSMENTS & GOVERNANCE GATES

### Activity 1: AI Platform Discovery (Shadow AI Detection)
- **Category:** `SECURITY_TELEMETRY`
- **Platform Status:** `Conditionally Permitted` (Permitted under aggregate mode only).
- **Data Categories & Fields:** Visited AI domain name (`chatgpt.com`, `claude.ai`), timestamp, pseudonymized `deviceId`. Zero URL path parameters or query strings retained.
- **Retention:** Default 90 days; purge job automated.
- **Jurisdictional Considerations:** `LEGAL_REVIEW_REQUIRED`. In Germany, domain tracking requires Works Council notification under BetrVG §87(1) Nr. 6.
- **Approvals Required:** Layer 1: Corporate DPO; Layer 2: Customer IT Security Authority.
- **Pre-Enablement Conditions:** Verification that URL parameters containing session tokens or PII are stripped client-side prior to transmission.

### Activity 2: Local Prompt Inspection (In-Flight Interception)
- **Category:** `LOCAL_SECURITY_ENFORCEMENT`
- **Platform Status:** `Permitted` (Core security capability).
- **Data Categories & Fields:** In-memory textarea string; parsed AST nodes.
- **Retention:** **Zero Retention.** Text resides exclusively in volatile browser RAM and is garbage collected upon evaluation.
- **Jurisdictional Considerations:** Exempt from surveillance regulations when performed strictly client-side without remote transmission.
- **Approvals Required:** Layer 1: CISO and DPO (Architecture approval).
- **Pre-Enablement Conditions:** Formal cryptographic audit confirming that intercepted text strings are never logged to `console`, `localStorage`, or remote telemetry.

### Activity 3: Sensitive Data Classification (Pattern Matching Engine)
- **Category:** `LOCAL_SECURITY_ENFORCEMENT`
- **Platform Status:** `Permitted`.
- **Data Categories & Fields:** In-memory regex matches (e.g. credit card Luhn check, API key entropy).
- **Retention:** **Zero Retention.** Boolean match flags only (`matchedRule: "RULE_PCI_001"`).
- **Jurisdictional Considerations:** Conforms to Data Minimization (GDPR Art. 5(1)(c)).
- **Approvals Required:** Layer 1: DPO & Security Lead.
- **Pre-Enablement Conditions:** Validation of regex library against ReDoS (Regular Expression Denial of Service).

### Activity 4: Attachment Inspection (Client-Side Document Parsing)
- **Category:** `LOCAL_SECURITY_ENFORCEMENT`
- **Platform Status:** `Permitted`.
- **Data Categories & Fields:** In-memory binary buffer (PDF, DOCX, XLSX).
- **Retention:** **Zero Retention.** Buffer destroyed immediately after extraction.
- **Jurisdictional Considerations:** Document content never leaves endpoint RAM.
- **Approvals Required:** Layer 1: Engineering Lead & CISO.
- **Pre-Enablement Conditions:** Hard memory ceiling (10MB maximum file size) with automatic timeout to prevent browser freeze.

### Activity 5: Clipboard Inspection (Paste Monitoring)
- **Category:** `LOCAL_SECURITY_ENFORCEMENT`
- **Platform Status:** `Permitted`.
- **Data Categories & Fields:** In-memory clipboard text transferred via paste event.
- **Retention:** **Zero Retention.** Destroyed upon paste completion or block.
- **Jurisdictional Considerations:** Clipboard access must strictly occur upon explicit user-initiated paste actions; passive background polling prohibited.
- **Approvals Required:** Layer 1: CISO & DPO.
- **Pre-Enablement Conditions:** Enforcement of synchronous DOM event interception to eliminate data race conditions.

### Activity 6: Device-Level Monitoring (Health & Policy Synchronization)
- **Category:** `SECURITY_TELEMETRY`
- **Platform Status:** `Conditionally Permitted`.
- **Data Categories & Fields:** `deviceId` (SHA-256 hash of hardware UUID + tenant salt), extension version, policy version, OS platform.
- **Retention:** 30 days rolling window.
- **Jurisdictional Considerations:** Device identifiers are pseudonymous data under GDPR; requires documented Legitimate Interest Assessment (LIA).
- **Approvals Required:** Layer 1: DPO; Layer 2: Customer System Administrator.
- **Pre-Enablement Conditions:** Implementation of client-side key salting preventing cross-tenant device tracking.

### Activity 7: User-Level Security Events (Employee Surveillance)
- **Category:** `EMPLOYEE_MONITORING`
- **Platform Status:** **DISABLED AND PROHIBITED.**
- **Data Categories & Fields:** Corporate email, employee name, user SSO GUID, full prompt history, timestamped violation records.
- **Retention:** `UNDEFINED` (Prohibited from collection).
- **Jurisdictional Considerations:** `LEGAL_REVIEW_REQUIRED`. Severe liability under BetrVG §87(1) Nr. 6, GDPR Art. 88, and India DPDP Section 6.
- **Approvals Required:** Full Layer 1 and Layer 2 governance: Works Council Co-Determination Agreement, DPO DPIA sign-off, Individual Employee Notice, and CISO Four-Eyes Authorization.
- **Pre-Enablement Conditions:** **Cannot be enabled.** Capability is hard-locked in codebase and barred by product architecture.

### Activity 8: Administrative Dashboards (Security Reporting)
- **Category:** `SECURITY_TELEMETRY`
- **Platform Status:** `Conditionally Permitted`.
- **Data Categories & Fields:** Tenant-wide aggregate metrics (total scans, total blocks, top triggered rules, anonymized device counts).
- **Retention:** Aggregates retained for 365 days; raw telemetry pruned per retention schedule.
- **Jurisdictional Considerations:** Dashboards must enforce k-anonymity (minimum group threshold $k \ge 5$) to prevent reverse identification of individual users.
- **Approvals Required:** Layer 1: Product Lead & DPO.
- **Pre-Enablement Conditions:** UI verification confirming absence of user drill-down capabilities.

### Activity 9: Data Retention & Purging Schedules
- **Category:** `SECURITY_TELEMETRY`
- **Platform Status:** `Conditionally Permitted`.
- **Data Categories & Fields:** Database tables storing telemetry and audit records.
- **Retention:** Telemetry: 90 days ceiling; Audit logs: 180 days ceiling; Purge execution: Daily cron job.
- **Jurisdictional Considerations:** Enforces Storage Limitation (GDPR Art. 5(1)(e)).
- **Approvals Required:** Layer 1: DPO & Platform Infrastructure Lead.
- **Pre-Enablement Conditions:** Verification of automated TTL deletion triggers in production database schemas.

### Activity 10: Cross-Border Processing (International Telemetry Routing)
- **Category:** `SECURITY_TELEMETRY`
- **Platform Status:** `Conditionally Permitted`.
- **Data Categories & Fields:** Encrypted telemetry payloads transmitted to cloud endpoints.
- **Retention:** Per regional retention policy.
- **Jurisdictional Considerations:** `LEGAL_REVIEW_REQUIRED`. Requires EU Standard Contractual Clauses (2021/914/EU) Module 2 (Controller-to-Processor) or Module 3.
- **Approvals Required:** Layer 1: General Counsel & Corporate DPO.
- **Pre-Enablement Conditions:** Implementation of regional routing gateways ensuring EU tenant telemetry remains within EU AWS/GCP regions.

---

## 5. TWO-LAYER GOVERNANCE ARCHITECTURE

To ensure multi-tenant enterprise compliance, governance is bifurcated into two independent, non-interchangeable layers:

```
┌───────────────────────────────────────────────────────────────────────────────┐
│                     LAYER 1: SKANDA PLATFORM PRODUCT GATES                    │
│                        (Owned by Skanda Engineering & DPO)                    │
├───────────────────────────────────────────────────────────────────────────────┤
│ • Zero raw prompt storage in database or logs.                                │
│ • Hard-coded ban on productivity scoring and keystroke monitoring.            │
│ • Client-side local in-memory processing architecture.                        │
│ • Activation Lock permanently engaged until all 8 Gates met.                  │
└──────────────────────────────────────┬────────────────────────────────────────┘
                                       │
                                       ▼
┌───────────────────────────────────────────────────────────────────────────────┐
│                     LAYER 2: CUSTOMER TENANT ENABLEMENT GATES                 │
│                      (Owned by Customer DPO & Works Council)                  │
├───────────────────────────────────────────────────────────────────────────────┤
│ • Execution of Customer Monitoring Charter.                                  │
│ • Works Council co-determination agreement (where applicable).                │
│ • Publication of Employee Transparency Notice to workforce.                   │
│ • Customer CISO + DPO dual cryptographic key sign-off.                       │
└───────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. MANDATORY VOCABULARY & REPORTING TAXONOMY

In strict adherence to Directive P0.2 Section 8.4, all UI components, administrative documentation, and audit logs must use precise legal taxonomy:
- **Detection $\neq$ Violation:** A pattern match by the local DLP engine is a `Detection`. It does not constitute a `Violation` until verified against enterprise policy.
- **Blocked Attempt $\neq$ Exposure:** An intercepted submission that is halted client-side is a `Blocked Attempt`. It is **never** reported as an `Exposure` or `Data Leak`.
- **Potential Exposure $\neq$ Confirmed Incident:** A telemetry alert indicating unblocked sensitive data flow is a `Potential Exposure`. It becomes an `Incident` only after SOC triage.
- **Device Connectivity Status:** A disconnected or silent endpoint must be displayed as `"Not reporting since <timestamp>"`. It is **strictly prohibited** to describe a silent device as `"Protected"` or `"Secure"`.
