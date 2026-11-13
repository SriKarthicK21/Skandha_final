# SKANDA 2.0 – Continuous Compliance Customer Journey (Mode C)
**Document Reference:** `docs/skanda-2.0/07-journey-certified.md`  
**Execution Gate:** Gate 2 – Deliverable 07  
**Timestamp:** 2026-11-13T10:30:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Architect the operating experience for already-certified organizations and enterprises operating in "Day-2" compliance maintenance (Mode C: Continuous Compliance). Define the 3-year ISO recertification lifecycle, annual surveillance audit tracking, Continuous Control Monitoring (CCM), automated configuration drift detection, evidence expiration schedules, periodic vendor reviews, and the transition bridge from initial implementation to continuous assurance.
- **Sources Inspected:**
  - `src/components/monitoring/LiveMonitoringWorkspace.tsx:1-480`
  - `src/components/compliance/ControlDriftWorkspace.tsx:1-410`
  - `server/complianceMonitoringRoutes.ts:1-120`, `server/continuousComplianceRoutes.ts:1-240`
  - `docs/skanda-2.0/01-architecture-assessment.md` & `02-feature-inventory.md`
  - ISO/IEC 27006:2021 (Requirements for bodies providing audit and certification of ISMS)
- **Key Findings:**
  1. The greatest risk for certified organizations is "compliance rot" – controls silently drifting between annual audits, leading to embarrassing surprise non-conformities during Year-1/Year-2 surveillance audits.
  2. Legacy GRC platforms treat compliance as a static annual event rather than an active, telemetry-backed operational state.
  3. Certified enterprises require continuous evidence harvesting and automated alerts when expiring artifacts threaten certification standing.
- **Open Questions:**
  1. *Drift Remediation Authorization:* Can the platform execute automated server-side remediation (e.g. re-enabling AWS S3 encryption) without manual approval? (*Decision: No. Mode C detects drift automatically, but requires a human security engineer to click "Authorize Remediation" to prevent unintended infrastructure disruptions*).

---

## 1. The 3-Year Certification Lifecycle Architecture

Under ISO/IEC 17021 and ISO/IEC 27006, accredited certifications follow a strict **36-Month Triennial Audit Cycle**:

```mermaid
timeline
    title ISO/IEC 27001 & ISO/IEC 42001 3-Year Certification Lifecycle
    Year 0 : Initial Certification Audit : Stage 1 Readiness & Scope : Stage 2 Effectiveness : Certificate Issued (Month 0)
    Year 1 : Continuous Surveillance : Automated CCM Monitoring : Evidence Freshness Desk : Year-1 Surveillance Audit (Month 12)
    Year 2 : Scope & Expansion : New Products & AI Systems : Vendor Re-Assessments : Year-2 Surveillance Audit (Month 24)
    Year 3 : Triennial Recertification : Complete System Re-Audit : Major Risk Re-Baseline : Recertification Audit (Month 36)
```

---

## 2. Transition from Implementation to Continuous Compliance

When an organization completes Step 18 of Mode A (or directly registers as an already-certified enterprise in Mode B), the platform executes the **Continuous Transition Protocol**:

1. **Certification Baseline Registration:**
   - User uploads existing accredited ISO/IEC certificates, SOC 2 reports, or attestation letters.
   - Metadata recorded: Certificate Authority (e.g. BSI, DNV, TÜV), Certificate Number, Accrediting Body (UKAS, ANAB), Issue Date, Expiration Date (3-year horizon), and Surveillance Audit Windows (Months 10–12 and 22–24).
2. **Automated Scheduler Activation:**
   - The platform switches the background job engine into **Surveillance Mode**:
     - Daily: Automated CCM test polling (Cloud, Identity, Repositories).
     - Weekly: Stale and expiring evidence scan (flags artifacts < 30 days from expiration).
     - Monthly: Automated vendor security signal aggregation and 4th-party concentration scan.
     - Quarterly: User access reviews and privilege revocation reconciliations.
     - Annual: Automated generation of the Clause 9.3 Management Review binder.
3. **Dashboard Shell Transformation:**
   - The primary `/home` cockpit transitions from "Roadmap Progress" to **"Surveillance Health & Audit Countdown"**:
     - Prominent widget: *Days Until Surveillance Audit 1 (e.g. 142 Days)*.
     - Drift health monitor: *100% of Automated Controls Passing (0 Drifts)*.
     - Freshness ledger: *94% Evidence Fresh; 6 Items Expiring within 30 Days*.

---

## 3. Core Modules of Mode C Continuous Assurance

---

### 3.1 Continuous Control Monitoring (CCM) & Automated Verification
- **Operational Need:** Ensure technical controls do not silently lapse after the auditor leaves.
- **Direct Workspace:** `/monitoring/ccm`.
- **Functionality:**
  - 24/7 background sensors connect via read-only APIs to AWS, GCP, Azure, GitHub, Google Workspace, and Okta.
  - Automated tests evaluate operational state against formal control baselines:
    - *Test CCM-01 (MFA Enforced):* Verifies 100% of active identity users have enrolled and enforced hardware/authenticator MFA.
    - *Test CCM-02 (Storage Encryption):* Verifies all cloud object storage buckets and database volumes have AES-256 or KMS encryption active.
    - *Test CCM-03 (Backup Integrity):* Confirms snapshot generation within the required RPO window (< 24h) and successful replication to secondary region.
    - *Test CCM-04 (Endpoint Compliance):* Verifies all enrolled MDM devices have FileVault/BitLocker enabled and OS versions within supported N-1 lifecycle.
- **Backend API:** `GET /api/v1/compliance/continuous/engine/status`, `POST /api/v1/compliance/continuous/engine/poll-now`.

---

### 3.2 Configuration Drift Detection & 1-Click Remediation
- **Operational Need:** Immediate detection when an engineer or system modification opens a security gap.
- **Direct Workspace:** `/monitoring/drift`.
- **Functionality:**
  - When a continuous sensor detects that a previously conforming control has failed (e.g. a public S3 bucket is created, or a developer is granted administrator rights without ticket approval), a **Control Drift Event** is registered.
  - **Drift Alert Workflow:**
    1. Incident logged in `control_drift_events` with timestamp and exact diff.
    2. Immediate webhook alert dispatched to Slack/Teams `#security-alerts` channel.
    3. Remediation task created in the CISO / IT Lead Action Queue with high priority.
    4. **1-Click Remediation Action:** Displays the exact CLI command or cloud API fix (e.g. `aws s3api put-bucket-encryption`), with an *"Execute Verified Remediation"* button for authorized admins.
- **Backend API:** `GET /api/v1/compliance/monitoring/drift`, `POST /api/v1/compliance/monitoring/drift/:driftId/remediate`.

---

### 3.3 Evidence Expiration & Continuous Re-Harvesting
- **Operational Need:** Eliminate "stale evidence" that causes audit failures during surveillance reviews.
- **Direct Workspace:** `/evidence/integrity` (Expiring & Stale Tab).
- **Functionality:**
  - Every evidence record carries a strict statutory lifespan:
    - User Access Reviews: 90 Days.
    - Disaster Recovery & Backup Restoration Test: 180 Days.
    - Third-Party Penetration Test: 365 Days.
    - Employee Policy Acknowledgments: 365 Days.
  - **Automated Re-Harvesting Cycle:**
    - At T-30 Days: System notifies the designated Control Owner that evidence is approaching expiration.
    - At T-15 Days: Task escalated to the CISO Action Queue.
    - At T-0 Days: Evidence status transitions to `EXPIRED`. Linked control operating status automatically downgrades from `EFFECTIVE` to `ATTENTION_REQUIRED`, immediately alerting leadership before an external auditor discovers it.
- **Backend API:** `GET /api/v1/canonical/evidence/assertions`, `PUT /api/v1/api/v1/evidence/:id/verify`.

---

### 3.4 Periodic Risk Reassessment & Trigger-Based Re-Baselines
- **Operational Need:** Maintain an active, living risk register (ISO 27001 Clause 6.1.2 and 8.2).
- **Direct Workspace:** `/risks-controls/risks`.
- **Functionality:**
  - **Annual Comprehensive Reassessment:** Automated annual review workflow requiring risk owners to re-evaluate Likelihood and Impact for all registered risks.
  - **Trigger-Based Event Reassessments:** The platform automatically prompts a risk review when major operational changes occur:
    - *New Major Technology Introduced:* e.g. Connecting a new cloud provider or deploying an AI/LLM model triggers an automated prompt: *"New AI system detected. Would you like to conduct an Algorithmic Impact Assessment?"*
    - *Security Incident Occurred:* Closing a critical security incident requires updating the linked risk scenario with lessons learned.
- **Backend API:** `GET /api/v1/risk/register`, `POST /api/v1/risk/events/trigger`.

---

### 3.5 Surveillance Audit Preparation & Auditor Clean Room
- **Operational Need:** Zero-effort preparation for Year-1 and Year-2 surveillance visits by accredited registrars.
- **Direct Workspace:** `/audits/clean-room`.
- **Functionality:**
  - **Surveillance Audit Pack Auto-Compiler:** Aggregates all continuous evidence generated over the preceding 12 months into an organized, clause-indexed digital dossier.
  - **Auditor Clean Room Portal:**
    - Generates a time-bound, read-only token for the visiting surveillance auditor.
    - Auditor logs in and sees only the Clean Room: Scope, Statement of Applicability, verified evidence files with SHA-256 hashes, internal audit reports, and closed CAPA tickets.
    - No internal user administration or billing settings are visible.
  - **Audit Sampling Verifier:** Auditor can enter their sample requirements (e.g. 10 employee onboarding files), and SKANDA generates the exact verified records in seconds.
- **Backend API:** `POST /api/v1/canonical/audit/binder`, `GET /api/v1/canonical/audit/integrity`.
