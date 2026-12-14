# SKANDA ENTERPRISE AI GUARDIAN – CHANGE REQUEST REGISTER
## Controlled Scope Amendments, Impact Analysis, and Approval Ledger

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-007` (Sections 3, 11)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Register Status:** `ACTIVE (Proposed Change Requests)`
- **Standing Rule:** Directive text is not a scope amendment. Items extending beyond Directive `SKANDA-AIG-EXT-INC4-002`'s sealed scope or recorded decisions reside in status `PROPOSED`. They are implemented only after explicit human approval in the Invocation block.

---

## 1. Change Request Summary Table

| Change Request ID | Title / Scope Extension | Requester | Governing Status | Affected Baseline | Approval Owner Role |
|:---|:---|:---|:---|:---|:---|
| **CR-INC4-01** | Enterprise Administration Dashboard & UIs | INC4-007 Brief | `PROPOSED` | `INC4_ARCHITECTURE.md` | Role not established in records (CPO/CISO) |
| **CR-INC4-02** | Stage 9 Enterprise Administration Build | INC4-007 Brief | `PROPOSED` | `INC4_EXECUTION_PLAN.md` | Role not established in records (VP Eng) |
| **CR-INC4-03** | Perplexity & Non-Standard AI Adapters | INC4-007 Brief | `PROPOSED` | `ENFORCEMENT_TIMING_AND_RESUMPTION.md` | Lead Browser Security Specialist |
| **CR-INC4-04** | Healthcare & Extended Data Detectors | INC4-007 Brief | `PROPOSED` | `DETECTOR_CATALOG.md` | Designated Compliance Reviewer |
| **CR-INC4-05** | User, Group & Department Policy Assignment | INC4-007 Brief | `PROPOSED` | `POLICY_SCHEMA_V2_SPECIFICATION.md` | Corporate Privacy Officer / Works Council |
| **CR-INC4-06** | Configurable Telemetry Retention Feature | INC4-007 Brief | `PROPOSED` | `DLP_TELEMETRY_SPECIFICATION.md` | Data Protection Officer (DPO) |
| **CR-INC4-07** | New Relational Domain Entities Scaffold | INC4-007 Brief | `PROPOSED` | `DLP_DOMAIN_MODEL.md` | Lead Database Architect |
| **CR-INC4-08** | Production PostgreSQL RLS & Partitioning | INC4-007 Brief | `PROPOSED` | `INC4_ARCHITECTURE.md` | Lead Database Administrator |
| **CR-INC4-09** | Event-Driven GRC & Risk Traceability Bus | INC4-007 Brief | `PROPOSED` | `INC4_ARCHITECTURE.md` | Enterprise Integration Architect |
| **CR-INC4-10** | New RBAC/ABAC & Middleware Framework | INC4-007 Brief | `PROPOSED` | `INC4_ARCHITECTURE.md` | Application Security Lead |
| **CR-INC4-11** | CI/CD, Signing & Production Deployment | INC4-007 Brief | `PROPOSED` | `INC4_EXECUTION_PLAN.md` | DevSecOps Lead |
| **CR-INC4-12** | User-Facing Disclosures & Employee Notices | INC4-007 Brief | `PROPOSED` | `DLP_PRIVACY_MODEL.md` | Corporate Legal & Works Council |

---

## 2. Granular Change Request Records

### CR-INC4-01: Enterprise Administration Dashboard & Policy Management UIs
- **Scope Extension:** Authoring web overview dashboards, policy authoring UIs, device management consoles, and compliance audit screens.
- **INC4-002 Stance:** Strictly unauthorized. Increment 4 is an endpoint engine milestone. A frontend administration console is an Increment 5 feature. The backend policy lifecycle (draft, approve, sign, revoke) exists from Increment 3 and is tested via API.
- **Impact Analysis:** High development effort; introduces new React/frontend dependencies and violates the endpoint DLP scope boundary.
- **Approval Owner:** Role not established in the records (requires Chief Product Officer & CISO).
- **Implementation Prerequisite:** Formal scope amendment and human approval in Invocation.

### CR-INC4-02: Stage 9 Enterprise Administration Execution
- **Scope Extension:** Executing a dedicated build stage for administrative web dashboards.
- **INC4-002 Stance:** Not executed. Out of scope.
- **Approval Owner:** Role not established in the records (requires VP Engineering).

### CR-INC4-03: Perplexity and Other Non-Standard AI Platform Adapters
- **Scope Extension:** Authoring dedicated DOM interception adapters for Perplexity, Poe, Mistral, and other emerging AI tools.
- **INC4-002 Stance:** In-scope named adapters are ChatGPT, Claude, Gemini, and the Copilot surfaces defined by DEC-INC4-15. All other platforms fall back to the generic capture-phase adapter.
- **Impact Analysis:** New platform adapters require ongoing DOM drift maintenance and separate fixture suites.
- **Approval Owner:** Lead Browser Security Specialist.

### CR-INC4-04: Healthcare, Extended Employee & Customer Information Detectors
- **Scope Extension:** Adding HIPAA medical record identifiers (MRN, ICD-10, NDC) and general HR employee records to core engine.
- **INC4-002 Stance:** In-scope detector catalog is sealed in `DETECTOR_CATALOG.md`. New categories must follow formal catalog amendment.
- **Approval Owner:** Designated Compliance Reviewer.

### CR-INC4-05: User, Group, and Department Assignment; Policy Exceptions
- **Scope Extension:** Delivering targeted policies based on employee Active Directory groups or departments.
- **INC4-002 Stance:** Formally deferred under `DEC-INC4-10`. Requires backend SCIM directory synchronization and triggers `EMPLOYEE_MONITORING` privacy lock.
- **Approval Owner:** Corporate Privacy Officer / Works Council Representative.

### CR-INC4-06: Configurable Telemetry Retention Feature
- **Scope Extension:** Implementing administrative TTL and automatic purge rules for DLP audit events.
- **INC4-002 Stance:** Telemetry table schema reuses existing tables without custom client retention engines.
- **Approval Owner:** Data Protection Officer (DPO).

### CR-INC4-07: New Relational Domain Entities Scaffold
- **Scope Extension:** Introducing new SQLite/PostgreSQL tables for device, policy version, approval, assignment, and detector entities.
- **INC4-002 Stance:** Reuse existing schema from migrations 018-020 first. Additive schema proposals only if strictly necessary.
- **Approval Owner:** Lead Database Architect.

### CR-INC4-08: PostgreSQL Row-Level Security (RLS) & Partitioning Execution
- **Scope Extension:** Applying and testing PostgreSQL RLS policies and table partitioning.
- **INC4-002 Stance:** SQLite is the active local environment. PostgreSQL RLS is documented as `NOT_VERIFIED` and cannot be verified without disposable PG instances.
- **Approval Owner:** Lead Database Administrator.

### CR-INC4-09: Event-Driven GRC & Risk Traceability Bus
- **Scope Extension:** Deploying a message broker or automated risk creation pipeline.
- **INC4-002 Stance:** Out of scope. Telemetry uses the canonical HTTP port `/api/v1/ai-guardian/telemetry/events`. No automatic risks or incidents are created.
- **Approval Owner:** Enterprise Integration Architect.

### CR-INC4-10: New RBAC/ABAC & Middleware Framework
- **Scope Extension:** Rebuilding authentication and authorization middleware.
- **INC4-002 Stance:** Reuse existing `server/middleware/deviceAuthMiddleware.ts` and `tenantGuard.ts`.
- **Approval Owner:** Application Security Lead.

### CR-INC4-11: Deployment Architecture, CI/CD & Key Provisioning
- **Scope Extension:** Modifying deployment pipelines, provisioning HSM root keys, or deploying to cloud.
- **INC4-002 Stance:** Zero deployment, zero publication, zero remote push.
- **Approval Owner:** DevSecOps Lead.

### CR-INC4-12: User-Facing Disclosures and Employee Notices
- **Scope Extension:** Enforcing legal notice banners on employee workstations.
- **INC4-002 Stance:** Draft wording carries `UNREVIEWED` status. Cannot be deployed without separate legal sign-off.
- **Approval Owner:** Corporate Legal & Works Council.

---

## 3. Consolidating Parent Change Request: AIG-DLP-RTM-001

### CR-RTM-001 (Feature AIG-DLP-RTM-001): Real-Time AI DLP Monitoring Architecture & Implementation
- **Change Request ID:** `CR-RTM-001` (Parent Feature: `AIG-DLP-RTM-001`)
- **Requester:** Directive `AIG-DLP-RTM-001` (In-session user prompt)
- **Governing Status:** `PROPOSED` (Registration is not approval; human disposition required)
- **Consolidated Prior Scope Requests:**
  - `CR-INC4-01` (Enterprise Administration Dashboard & UIs) $\rightarrow$ Consolidated into Part B Dashboard & Alerting
  - `CR-INC4-02` (Stage 9 Enterprise Administration Build) $\rightarrow$ Consolidated into Part B Stages R4–R6
  - `CR-INC4-03` (Perplexity & Non-Standard AI Adapters) $\rightarrow$ Sub-scope proposal under RTM-D-12
  - `CR-INC4-04` (Healthcare & Extended Data Detectors) $\rightarrow$ Sub-scope proposal under RTM-D-12
  - `CR-INC4-05` (User, Group & Department Policy Assignment) $\rightarrow$ Sub-scope proposal under RTM-D-10 (Server-Side Audience Targeting)
  - `CR-INC4-06` (Configurable Telemetry Retention) $\rightarrow$ Sub-scope proposal under RTM-D-08
  - `CR-INC4-09` (Event-Driven GRC & Risk Traceability Bus) $\rightarrow$ Sub-scope proposal under Part B GRC Integration (Additive HTTP port only)
- **Rationale:** Deliver enterprise real-time operational visibility, live DLP monitoring, pseudonymous employee attribution, health and heartbeat monitoring, and GRC compliance evidence without violating the Zero Trust local content boundary or bypassing Increment 4 sealed baselines.
- **Affected Sealed Documents:**
  - `docs/ai-guardian/dlp/DLP_TELEMETRY_SPECIFICATION.md` (Telemetry Schema v2 deltas: severity mapping, non-detection counters, heartbeat schema)
  - `docs/ai-guardian/dlp/POLICY_SCHEMA_V2_SPECIFICATION.md` (Server-side policy assignment to device audiences)
  - `docs/ai-guardian/dlp/DLP_PRIVACY_MODEL.md` (Pseudonymous attribution, audited reveal, zero employee profiling)
  - `docs/ai-guardian/dlp/INC4_THREAT_MODEL.md` (Threat boundaries for live query APIs, streaming/polling, and alert flooding)
- **Dependencies on Increment 4:**
  - Requires Increment 4 Telemetry Schema v2 foundation (Stage G)
  - Requires Increment 3/4 Policy Distribution and Cryptographic Signing (ECDSA P-256)
  - Requires Increment 2 Cryptographic Device Identity and DPoP Authentication
  - Requires Server-side Activation Lock infrastructure (`LIVE_TELEMETRY_INGESTION`, `EMPLOYEE_MONITORING`)
- **Impact Analysis:**
  - *Security Impact:* Introduces new backend query endpoints and dashboard UI; must enforce strict tenant isolation, RBAC, parameterized filters, rate limiting, and output encoding to prevent IDOR and XSS.
  - *Privacy Impact:* High sensitivity regarding employee monitoring. Strictly enforces pseudonymous default view, audits every reveal action, prohibits employee productivity profiling/scoring, and keeps `EMPLOYEE_MONITORING` capability locked.
  - *Operational Impact:* Incremental server query load and storage growth; mitigated by keyset pagination, short polling / bounded streaming, and bounded retention policies.
- **Approval Owner:** Role not established in the records (Requires joint sign-off from Chief Product Officer, CISO, Data Protection Officer, and Legal/Works Council).
- **Placement Recommendation:** Decision `RTM-D-01` (Amendment to Increment 4 vs. Separate Product Increment; left open for human decision). Must never be started as Increment 5 work under this directive.
