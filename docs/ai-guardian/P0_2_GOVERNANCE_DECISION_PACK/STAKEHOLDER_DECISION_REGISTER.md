# STAKEHOLDER DECISION REGISTER & IMPACT MAP

```
================================================================================
RECORD IDENTIFIER   : SKD-AIG-P0.2-DOC-008
PROGRAMME           : Skanda AI Guardian (Enterprise DLP / Increment 4)
DOCUMENT VERSION    : 0.1
CREATION DATE       : 2026-11-24
CLASSIFICATION      : RESTRICTED – INTERNAL GOVERNANCE ONLY
RESPONSIBLE ROLE    : Programme Governance & Product Management
APPROVAL STATUS     : NOT_APPROVED – PENDING HUMAN STAKEHOLDER DECISIONS
EVIDENCE REFERENCES : SKD-AIG-P0.2-DOC-002; SKD-AIG-P0.2-DOC-006;
                      SKD-AIG-P0.2-DOC-007; INC4-006 Baseline Assessment;
                      EMPLOYEE_MONITORING_PRIVACY_STANDARD.md
CHANGE HISTORY      : 2026-11-24 v0.1 Initial consolidation under Directive P0.2
================================================================================
```

---

## 1. EXECUTIVE OVERVIEW & OPERATING RULES

This register compiles the definitive, closed-form governance decisions required from enterprise stakeholder functions before any implementation, cryptographic activation, or capability unlock can be authorized.

> [!WARNING]
> **Not a Parallel Authorization Channel:**
> Per Directive P0.2 Section 7.3, this register serves strictly as the structured questionnaire and decision catalog. It does **not** constitute an authorization channel and carries no signature or approval blocks. Valid human responses must be formally submitted through the canonical **INC4-005 Human Invocation Route** (Section 0.3) with explicit authority credentials satisfying criteria `HA-1` through `HA-8`.

---

## 2. DECISION IMPACT MAP & CRITICAL PATH UNBLOCKING

The map below illustrates how individual stakeholder decisions unblock downstream implementation phases, capabilities, and approval gates. Stakeholder functions can clearly identify which decisions release the greatest volume of engineering work.

```mermaid
flowchart TD
    subgraph S1["Foundational Programme Ratification"]
        D08["AIG-DEC-008<br/>Executive Sponsor<br/>Increment 4 Charter"]
        D07["AIG-DEC-007<br/>Platform Owner<br/>RBAC Fail-Closed Fix"]
    end

    subgraph S2["Governance & Trust Framework"]
        D01["AIG-DEC-001<br/>DPO<br/>DPIA & Charter"]
        D02["AIG-DEC-002<br/>DPO / Privacy<br/>Telemetry Scope"]
        D03["AIG-DEC-003<br/>Legal Counsel<br/>Cross-Border TIA"]
        D04["AIG-DEC-004<br/>CISO<br/>KMS Trust Architecture"]
        D06["AIG-DEC-006<br/>Works Council / HR<br/>Notice Standard"]
    end

    subgraph S3["Implementation Phases"]
        PH01["AIG-PH-01<br/>Governance Baseline"]
        PH02["AIG-PH-02<br/>Privacy Controls"]
        PH03["AIG-PH-03<br/>Platform RBAC"]
        PH04["AIG-PH-04<br/>Cryptographic Trust"]
        PH05["AIG-PH-05 to 08<br/>Core DLP & Interception"]
        PH09["AIG-PH-09 to 11<br/>Telemetry & RTM"]
        PH13["AIG-PH-13<br/>Enterprise Pilot"]
    end

    subgraph S4["Production Release Gate"]
        D05["AIG-DEC-005<br/>CISO / DPO<br/>Activation Lock Release"]
        PH14["AIG-PH-14<br/>Production Release"]
    end

    D08 --> PH01
    D07 --> PH03
    PH03 --> PH05
    D01 & D02 & D03 --> PH02
    PH02 --> PH09
    D04 --> PH04
    PH04 --> PH05
    PH05 & PH09 --> PH13
    D06 --> PH13
    PH13 --> D05
    D05 --> PH14
```

### 2.1 Work-Release Ranking (Decisions That Unblock the Most Work)

1. **AIG-DEC-007 (Platform Owner – RBAC Remediation):**
   - **Impact Score:** 10/10. Unblocks `AIG-PH-03` and resolves Critical vulnerability `AIG-RR-001`. Because every AI Guardian route relies on platform authentication integrity, this single decision clears the foundation for all 18 AI Guardian capabilities.
2. **AIG-DEC-008 (Executive Sponsor – Increment 4 Scope & Charter):**
   - **Impact Score:** 9/10. Ratifies `AIG-GATE-01`, releasing the overall programme from Mode D lockdown into controlled implementation.
3. **AIG-DEC-004 (CISO – Cryptographic Trust Architecture):**
   - **Impact Score:** 8/10. Unblocks `AIG-PH-04`, releasing policy signing (`AIG-CAP-15`) and production key activation (`AIG-CAP-22`).
4. **AIG-DEC-001 & AIG-DEC-002 (DPO – DPIA & Telemetry Scoping):**
   - **Impact Score:** 8/10. Unblocks `AIG-PH-02` and `AIG-PH-09`, releasing privacy-safe telemetry (`AIG-CAP-13`), Schema v2 (`AIG-CAP-16`), and RTM (`AIG-CAP-17`).
5. **AIG-DEC-006 (Works Council / HR – Employee Notice & Transparency):**
   - **Impact Score:** 7/10. Prerequisite for customer enterprise pilot deployment (`AIG-PH-13`) and `AIG-GATE-07`.
6. **AIG-DEC-005 (CISO – Activation Lock Disengagement Criteria):**
   - **Impact Score:** 6/10. Final gatekeeper unblocking production gating (`AIG-PH-14`).

---

## 3. CLOSED-FORM STAKEHOLDER DECISION CATALOG

---

### AIG-DEC-001: Formal DPIA & Monitoring Charter Ratification
- **Stakeholder Function:** Data Protection Officer (DPO) / Privacy Lead
- **Decision Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Corporate DPO)
- **Status:** `PENDING_HUMAN_DECISION`
- **Context & Evidence:** Under GDPR Art. 35 and DPDP Act, automated inspection of employee communications on enterprise browsers requires a formal Data Protection Impact Assessment (DPIA). Predecessor evidence shows no DPIA completed.
- **Closed-Form Question:**
  > "Does the Data Protection Officer approve the formal Data Protection Impact Assessment (DPIA) and ratify the AI Guardian Monitoring Charter establishing that local prompt inspection does not constitute covert surveillance?"
- **Options & Trade-offs:**
  - **Option A (Approve):** DPIA approved with strict adherence to local processing. *Unblocks:* `AIG-PH-02`, `AIG-GATE-02`, `AIG-CAP-01`.
  - **Option B (Approve with Conditions):** Approved subject to specific redaction patterns and mandatory works council notice. *Conditionally unblocks:* `AIG-PH-02`.
  - **Option C (Reject / Defer):** DPIA rejected or deferred pending further risk reduction. *Blocks:* All DLP inspection capabilities remain `BLOCKED`.
- **Assurance Recommendation:** *(Assurance recommendation for consideration; not legal advice)* **Option B**. Recommend conditional approval requiring strict local-only regex classification with zero keystroke logging.
- **Consequence of No Decision:** `AIG-CAP-01` through `AIG-CAP-06` remain classified as `BLOCKED`.
- **INC4-005 Mapping Field:** `privacy_dpia_ratification_status`
- **Required Evidence:** Formally signed DPIA document (PDF/SHA-256) referencing `EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`.

---

### AIG-DEC-002: Endpoint Telemetry Scoping (Device-Level vs User-Attributed)
- **Stakeholder Function:** Privacy Counsel & DPO
- **Decision Owner:** `AUTHORITY_NOT_DEFINED` (Designated: DPO & Privacy Counsel)
- **Status:** `PENDING_HUMAN_DECISION`
- **Context & Evidence:** Directive P0.2 Invocation Default explicitly mandates: *"user-level events and employee-level reporting classed as employee monitoring and prohibited"*. Current Telemetry Schema v2 draft supports both device GUIDs and user metadata.
- **Closed-Form Question:**
  > "Shall AI Guardian endpoint telemetry be strictly confined to pseudonymized device identifiers (`deviceId`) and aggregate security rule metrics, with individual user attribution (`userId`, email, SSO GUID) permanently excised and prohibited?"
- **Options & Trade-offs:**
  - **Option A (Strict Device-Only):** Telemetry contains only `tenantId`, `deviceId`, `ruleId`, and timestamp. User metadata permanently excluded. *Complies with:* Privacy boundary. *Unblocks:* `AIG-CAP-13`, `AIG-CAP-16`.
  - **Option B (User-Attributed with Co-Determination):** User metadata included only upon formal works council agreement in specific jurisdictions. *High statutory risk;* requires Layer 2 customer opt-in.
  - **Option C (No Telemetry):** Disable all central telemetry; endpoints operate fully disconnected. *Blocks:* `AIG-CAP-17` (RTM) and `AIG-CAP-18` (Alerting).
- **Assurance Recommendation:** *(Assurance recommendation for consideration; not legal advice)* **Option A**. Conforms strictly to the established platform privacy boundary and prevents statutory labor liability.
- **Consequence of No Decision:** Telemetry Schema v2 remains `DESIGN_ONLY`; central telemetry remains disabled.
- **INC4-005 Mapping Field:** `telemetry_user_attribution_scope`
- **Required Evidence:** Ratified Telemetry Policy Specification with schema validation tests.

---

### AIG-DEC-003: Cross-Border AI Telemetry & Jurisdictional Compliance
- **Stakeholder Function:** Legal Counsel (International Trade & Privacy)
- **Decision Owner:** `AUTHORITY_NOT_DEFINED` (Designated: General Counsel)
- **Status:** `PENDING_HUMAN_DECISION`
- **Context & Evidence:** Telemetry emitted by global endpoints may be ingested into AWS/GCP regions outside the country of origin, implicating EU GDPR Chapter V (Schrems II) and India DPDP Section 16.
- **Closed-Form Question:**
  > "Does Legal Counsel approve the cross-border data transfer framework (EU Standard Contractual Clauses with supplementary encryption measures) for multi-tenant telemetry ingestion?"
- **Options & Trade-offs:**
  - **Option A (Approve Multi-Region Ingestion):** Centralized ingestion permitted with EU SCCs and local endpoint hashing. *Enables:* Global SaaS operations.
  - **Option B (Strict Regional Data Residency):** Telemetry must remain strictly within sovereign boundaries (EU data in EU, India data in India). *Increases:* Cloud infrastructure cost; *Unblocks:* European enterprise contracts.
  - **Option C (Defer):** Prohibit cross-border telemetry ingestion. *Limits:* Operations to single-region pilot tenants.
- **Assurance Recommendation:** *(Assurance recommendation for consideration; not legal advice)* **Option B**. Recommend strict regional data residency endpoints for EU and India tenants.
- **Consequence of No Decision:** Multi-region tenant onboarding remains `BLOCKED`.
- **INC4-005 Mapping Field:** `cross_border_transfer_mechanism`
- **Required Evidence:** Executed Standard Contractual Clauses (SCC) and Transfer Impact Assessment (TIA).

---

### AIG-DEC-004: Cryptographic Trust Architecture (Cloud KMS vs Hardware HSM)
- **Stakeholder Function:** Chief Information Security Officer (CISO)
- **Decision Owner:** `AUTHORITY_NOT_DEFINED` (Designated: CISO)
- **Status:** `PENDING_HUMAN_DECISION`
- **Context & Evidence:** INC4-006 documents design-only trust specifications. Production root signing keys currently have no HSM partition, KMS key ID, or dual-custody access policy defined.
- **Closed-Form Question:**
  > "Which cryptographic architecture shall serve as the authoritative root trust anchor for signing AI Guardian DLP policy bundles and browser extension releases: Dedicated Hardware Security Module (HSM) or Cloud-Managed KMS (AWS KMS / Google Cloud KMS)?"
- **Options & Trade-offs:**
  - **Option A (Cloud KMS - FIPS 140-2 Level 3):** AWS KMS / Google Cloud KMS with multi-party IAM policies and CloudTrail audit logging. *Faster deployment; lower cost; unblocks:* `AIG-PH-04`.
  - **Option B (Dedicated Cloud HSM - FIPS 140-2 Level 3):** Dedicated CloudHSM partition with physical ceremony. *Highest assurance; higher operational complexity.*
  - **Option C (Defer Architecture):** Keep trust infrastructure in design-only state. *Blocks:* `AIG-CAP-15`, `AIG-CAP-22`.
- **Assurance Recommendation:** *(Assurance recommendation for consideration; not security advice)* **Option A**. Cloud KMS provides requisite FIPS 140-2 Level 3 protection with automated audit trails suitable for enterprise SaaS.
- **Consequence of No Decision:** Production trust remains `NOT_ACTIVE`; `AIG-GATE-03` remains `OPEN`.
- **INC4-005 Mapping Field:** `cryptographic_trust_architecture_choice`
- **Required Evidence:** Formally signed Cryptographic Architecture Decision Record (ADR) with KMS Key ARN.

---

### AIG-DEC-005: Activation Lock Disengagement Criteria & Multi-Party Sign-Off
- **Stakeholder Function:** Chief Information Security Officer (CISO)
- **Decision Owner:** `AUTHORITY_NOT_DEFINED` (Designated: CISO & Executive Sponsor)
- **Status:** `PENDING_HUMAN_DECISION`
- **Context & Evidence:** `server/config/activationLock.ts` enforces `AIG_ACTIVATION_LOCKED = true`. Disengaging the lock enables live endpoint evaluation in the codebase.
- **Closed-Form Question:**
  > "What formal multi-party sign-off criteria must be satisfied and cryptographically attested before the AI Guardian Activation Lock can be transitioned from ENGAGED to DISENGAGED?"
- **Options & Trade-offs:**
  - **Option A (All 8 Gates Complete):** Activation Lock may only be disengaged when gates `AIG-GATE-01` through `AIG-GATE-08` are verified `MET` by independent auditor. *Maximum governance safety; prevents premature activation.*
  - **Option B (Gates 1-5 for Staged Pilot):** Disengage only for sandboxed pilot tenants upon CISO + DPO dual signature. *Permits staged validation.*
  - **Option C (Maintain Permanent Lock):** Indefinite lock pending programme restructure.
- **Assurance Recommendation:** *(Assurance recommendation for consideration; not security advice)* **Option A**. Ensures zero capability unlock occurs prior to comprehensive third-party security assurance.
- **Consequence of No Decision:** Activation Lock remains permanently `ENGAGED`.
- **INC4-005 Mapping Field:** `activation_lock_disengagement_criteria`
- **Required Evidence:** Multi-party cryptographic signing policy document.

---

### AIG-DEC-006: Employee Notice, Co-Determination & Transparency Standard Ratification
- **Stakeholder Function:** HR & Workforce Governance / Works Council Lead
- **Decision Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Head of HR & Works Council Liaison)
- **Status:** `PENDING_HUMAN_DECISION`
- **Context & Evidence:** Enterprise deployment in European and organized labor jurisdictions requires prior notification and co-determination regarding technical tools that observe workflow interactions.
- **Closed-Form Question:**
  > "Does Workforce Governance ratify the Employee Transparency Notice and agree that local browser extension DLP enforcement (with user-visible WARN/BLOCK notifications) satisfies organizational transparency obligations?"
- **Options & Trade-offs:**
  - **Option A (Ratify Notice Standard):** Standard enterprise notice template approved for pilot deployment. *Unblocks:* `AIG-GATE-07`, `AIG-PH-13`.
  - **Option B (Require Per-Tenant Local Agreement):** Mandatory custom works council agreement required for each corporate customer prior to tenant enablement. *Standard enterprise practice; unblocks:* Layer 2 governance.
  - **Option C (Reject):** Refuse deployment on employee endpoints. *Blocks:* Enterprise browser extension rollout.
- **Assurance Recommendation:** *(Assurance recommendation for consideration; not legal advice)* **Option B**. Enforces the two-layer governance model: Skanda delivers standard transparency templates, while each customer tenant executes local labor compliance.
- **Consequence of No Decision:** Customer pilot onboarding (`AIG-PH-13`) remains `BLOCKED`.
- **INC4-005 Mapping Field:** `workforce_transparency_standard_status`
- **Required Evidence:** Ratified Employee Notice Standard and Layer 2 Customer Onboarding Checklist.

---

### AIG-DEC-007: Approval to Remediate Permissive Unknown-Role Fallback in Core RBAC
- **Stakeholder Function:** Platform Engineering Owner
- **Decision Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Platform Engineering Owner)
- **Status:** `PENDING_HUMAN_DECISION`
- **Context & Evidence:** `UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md` (`SKD-AIG-P0.2-DOC-006`) details that `server/rbac/permissions.ts` defaults unrecognized roles to `ROLES.GRC_ANALYST` (23 permissions). A minimal fail-closed patch is proposed but unapplied due to P0.2 Mode D limits.
- **Closed-Form Question:**
  > "Does the Platform Engineering Owner authorize an immediate, dedicated Security Containment Directive to apply the fail-closed remediation patch to `server/rbac/permissions.ts` and verify existing database role distributions via the provided read-only audit query?"
- **Options & Trade-offs:**
  - **Option A (Authorize Immediate Containment Directive):** Issue directive to patch `permissions.ts` to return `null` / 0 permissions for unknown roles. *Resolves Critical vulnerability `AIG-RR-001`; unblocks:* `AIG-PH-03`, `AIG-GATE-05`.
  - **Option B (Two-Stage Staged Rollout):** Deploy telemetry-only logging first to observe unrecognized role hits, followed by hard enforcement after 14 days. *Lower regression risk for legacy users.*
  - **Option C (Defer):** Maintain existing fallback. *Maintains Critical privilege elevation vulnerability across all platform routes.*
- **Assurance Recommendation:** *(Assurance recommendation for consideration; not security advice)* **Option A**. The vulnerability represents an active privilege elevation risk that should be remediated under strict regression testing.
- **Consequence of No Decision:** `AIG-GATE-05` remains `BLOCKED`; all AI Guardian routes remain exposed to platform authorization flaws.
- **INC4-005 Mapping Field:** `rbac_unknown_role_remediation_approval`
- **Required Evidence:** Authoritative engineering directive authorizing the specific git patch and test run.

---

### AIG-DEC-008: Increment 4 Master Charter, Scope & Budget Ratification
- **Stakeholder Function:** Executive Sponsor & Programme Owner
- **Decision Owner:** `AUTHORITY_NOT_DEFINED` (Designated: Executive Sponsor)
- **Status:** `PENDING_HUMAN_DECISION`
- **Context & Evidence:** Increment 4 was initiated under predecessor baseline INC4-001/003, but no overarching programme charter with defined scope boundaries, budget, and named authority delegations has been formally ratified.
- **Closed-Form Question:**
  > "Does the Executive Sponsor ratify the Skanda AI Guardian Increment 4 Programme Charter, adopting the master capability freeze, designating the named authority holders, and authorizing progression through the dependency roadmap?"
- **Options & Trade-offs:**
  - **Option A (Ratify Charter):** Formally approve Increment 4 scope, name authority holders, and authorize phased execution. *Unblocks:* `AIG-GATE-01`, `AIG-PH-01`.
  - **Option B (Ratify Scope with Bounded Pilot Only):** Authorize only local DLP research (Phases 01-08) without production infrastructure deployment. *Limits financial and operational exposure.*
  - **Option C (Suspend Programme):** Pause Increment 4 pending executive strategy review.
- **Assurance Recommendation:** *(Assurance recommendation for consideration; not business advice)* **Option A**. Necessary to establish unambiguous authority and exit Mode D governance lockdown.
- **Consequence of No Decision:** Entire programme remains locked in Mode D; zero implementation authorized.
- **INC4-005 Mapping Field:** `master_programme_charter_ratification`
- **Required Evidence:** Formally executed Master Programme Charter document signed by Executive Sponsor.

---

## 4. INC4-005 INVOCATION TEMPLATE CROSS-REFERENCE

To respond to the decisions in this register, the authorized human sponsor must submit the completed **INC4-005 Canonical Human Invocation Template** via the directive invocation block:

```json
{
  "invocation_reference": "INC4-005-SUBMISSION",
  "signatory_name": "[Full Name of Authority Holder]",
  "signatory_role": "[Executive Sponsor | CISO | DPO | Legal Counsel | Platform Owner | Works Council]",
  "delegation_authority_source": "[Corporate Resolution / Board Minutes / Job Description]",
  "artifact_hash_verified": "016DE2C6872D29B65E084BBCA1F5830AC169DB1D9F88E2C3749DBF0DE5937BA5",
  "decisions": {
    "AIG-DEC-001": "[Option A | Option B | Option C]",
    "AIG-DEC-002": "[Option A | Option B | Option C]",
    "AIG-DEC-003": "[Option A | Option B | Option C]",
    "AIG-DEC-004": "[Option A | Option B | Option C]",
    "AIG-DEC-005": "[Option A | Option B | Option C]",
    "AIG-DEC-006": "[Option A | Option B | Option C]",
    "AIG-DEC-007": "[Option A | Option B | Option C]",
    "AIG-DEC-008": "[Option A | Option B | Option C]"
  },
  "submission_timestamp": "YYYY-MM-DDTHH:MM:SSZ"
}
```
