# SKANDA AI GUARDIAN — Employee Monitoring Privacy & Legal Governance Assessment (PRV-01 to PRV-16)

| Field | Value |
|---|---|
| Document ID | AIG-DLP-0-DOC-11 |
| Title | Employee Monitoring Privacy Architecture, Monitoring Charter Standard & Legal Questions Register |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Author Role | Privacy Architect, Data Protection Counsel Liaison |
| Status | Submitted for review |
| Classification | Enterprise Confidential / Privacy & Compliance Specification |
| Sources of Truth | Official Legislative Gazettes: GDPR (EU 2016/679), India DPDP Act 2023, Singapore PDPA, Philippines DPA RA 10173 |

---

## Executive Summary
Monitoring employee interactions with generative AI applications presents severe workplace surveillance liabilities and regulatory scrutiny across global jurisdictions. To ensure enterprise compliance and prevent unlawful covert monitoring, Skanda implements the **Employee Monitoring Charter as a mandatory, fail-closed software gate**. Under this control, user-level telemetry ingestion is cryptographically blocked until an authorized Charter is signed by the tenant's Data Protection Officer (DPO). All employee identifiers are pseudonymised at ingestion (`HMAC-SHA256`), and re-identification is governed by a time-bounded, dual-custody workflow. A register of 16 privacy and legal questions (`PRV-01` to `PRV-16`) identifies key statutory provisions across the EU, India, Singapore, and the Philippines, framing architectural hypotheses strictly for formal external counsel confirmation without asserting legal conclusions.

---

## 1. The Employee Monitoring Charter as a Fail-Closed Software Control

The Monitoring Charter is a first-class platform entity governing whether, where, and how employee AI usage telemetry may be collected:

```mermaid
stateDiagram-v2
    [*] --> NOT_CONFIGURED
    NOT_CONFIGURED --> DRAFT : Security Admin Initiates
    DRAFT --> PENDING_LEGAL_REVIEW : Covered Units & Purpose Specified
    PENDING_LEGAL_REVIEW --> ACTIVE : Designated DPO Signs & Attests (Dual-Custody)
    PENDING_LEGAL_REVIEW --> REJECTED : Insufficient Legal Basis / Scope
    ACTIVE --> SUSPENDED : Annual Review Expired / Works Council Revocation
    SUSPENDED --> ACTIVE : Re-Certified by DPO
    ACTIVE --> [*]

    note right of ACTIVE
        Ingestion Gate Status: UNLOCKED
        Telemetry Pseudonymised at Ingestion
    end note

    note left of NOT_CONFIGURED
        Ingestion Gate Status: LOCKED (Fail-Closed)
        Incoming Telemetry Dropped with 403
    end note
```

### Charter Technical Invariants:
1. **Gate Invariant:** If `tenant_charter.status !== 'ACTIVE'`, the ingestion pipeline rejects all user-attributed telemetry with `403 MONITORING_CHARTER_REQUIRED`.
2. **Designated Sign-Off:** The Charter can only be activated by a user holding the `DPO` / `LEGAL_OFFICER` enterprise role (`ai_guardian.reveal.approve`). Security administrators cannot self-approve.
3. **Audit Immutability:** Activating, modifying, or suspending a Charter generates an immutable block entry in `DurableAuditLedger`.

---

## 2. Register of Privacy & Legal Questions (PRV-01 to PRV-16)

*Note: All items in this register are hypotheses for formal external legal counsel review and do not constitute legal advice or compliance determinations.*

| PRV ID | Regulatory Instrument & Exact Provision | Statutory Subject Matter | Technical & Design Implication (Architectural Hypothesis) | Requires Counsel Confirmation? |
|---|---|---|---|:---:|
| **PRV-01** | **EU GDPR (Regulation 2016/679)**<br>Article 6(1)(f) | Lawful basis: Legitimate Interests vs fundamental rights of employees | Employers cannot rely on employee "consent" due to power imbalance; must document Legitimate Interests Assessment (LIA) for DLP monitoring. | **YES (Mandatory)** |
| **PRV-02** | **EU GDPR**<br>Article 13 & 14 | Employee transparency and mandatory notice of monitoring | Skanda must store proof of employee notification prior to enabling telemetry collection. Covert monitoring prohibited. | **YES (Mandatory)** |
| **PRV-03** | **EU GDPR**<br>Article 25 & 32 | Data Protection by Design & Default; Pseudonymisation | Employee UPNs/emails must be hashed at ingestion boundary using tenant-salted `HMAC-SHA256`; unmasking requires dual-custody. | **YES (Mandatory)** |
| **PRV-04** | **EU GDPR**<br>Article 35 | Data Protection Impact Assessment (DPIA) | Systematic automated monitoring of employee AI usage likely triggers mandatory prior DPIA and DPO sign-off. | **YES (Mandatory)** |
| **PRV-05** | **German Works Constitution Act**<br>BetrVG §87(1) Nr. 6 | Co-determination rights for employee monitoring technical devices | Any technical device capable of monitoring employee performance/behavior requires prior formal agreement (*Betriebsvereinbarung*). | **YES (Mandatory)** |
| **PRV-06** | **India DPDP Act 2023**<br>Section 7(i) | Processing for employment purposes / legitimate uses | Employers may process personal data for employment purposes; scope of AI prompt monitoring requires statutory rule clarification. | **YES (Mandatory)** |
| **PRV-07** | **India DPDP Act 2023**<br>Enactment Status | In-force status of Digital Personal Data Protection Act | **UNVERIFIED.** Sections 1(2) & 1(3) provide for phased commencement by Central Government gazette; core provisions awaiting rules. | **YES (Mandatory)** |
| **PRV-08** | **India Aadhaar Act 2016**<br>Section 29(4) | Prohibition on publishing or unencrypted storage of Aadhaar numbers | Skanda must never store unmasked 12-digit Aadhaar numbers in any database, event log, or cache under criminal liability. | **YES (Mandatory)** |
| **PRV-09** | **Singapore PDPA 2012**<br>Section 13 & 18 | Reasonable purpose and notification of collection | Employers must notify employees of workplace monitoring purposes; collection must be reasonable to protect confidential IP. | **YES (Mandatory)** |
| **PRV-10** | **Singapore PDPA Advisory**<br>Advisory Guidelines on NRIC (2019) | Restriction on collection and retention of NRIC numbers | Physical collection/storage of full NRIC is prohibited unless required by law; Skanda must mask NRIC to last 4 characters. | **YES (Mandatory)** |
| **PRV-11** | **Philippines Data Privacy Act 2012**<br>RA 10173 Section 12(f) | Criteria for lawful processing of personal information | Legitimate interests of personal information controller; requires balancing test against rights of data subjects. | **YES (Mandatory)** |
| **PRV-12** | **Philippines NPC Circular**<br>NPC Advisory Opinion No. 2018-084 | Workplace monitoring and computer monitoring software | Monitoring must be proportionate, transparent, and non-continuous where reasonable expectations of privacy exist. | **YES (Mandatory)** |
| **PRV-13** | **US Electronic Communications Privacy Act**<br>18 U.S.C. § 2511 (ECPA) | Interception of electronic communications | Employer exception requires clear business extension justification or prior written employee policy consent. | **YES (Mandatory)** |
| **PRV-14** | **US State Workplace Privacy Laws**<br>e.g. New York Civil Rights Law § 52-c | Mandatory prior written notice of electronic monitoring | Requires advance notice to all new hires and visible annual postings warning of internet/email inspection. | **YES (Mandatory)** |
| **PRV-15** | **Japan Act on Protection of Personal Info**<br>APPI Article 18 | Notification of purpose of use for employee data | Monitoring tools require detailed purpose specification (e.g. trade secret protection) communicated in workplace employment rules. | **YES (Mandatory)** |
| **PRV-16** | **Nigeria Data Protection Act 2023**<br>NDPA Section 25 | Lawful basis for processing and legitimate interest assessments | Mandates balancing test and privacy impact assessment before deploying workplace monitoring telemetry. | **YES (Mandatory)** |

---

## 3. Cryptographic Pseudonymisation & Controlled Unmasking Protocol

To satisfy GDPR Article 25 and global workplace privacy standards, Skanda operates under strict identity pseudonymisation:

```
[ Ingested User UPN: alice@enterprise.com ]
                      │
                      ▼
[ HMAC-SHA256(alice@enterprise.com, TenantKmsSalt) ]
                      │
                      ▼
[ aig_events.user_pseudo_id: 'usr_8f1b2c4e9d0a' ]  <── Investigator Console View
```

### Unmasking Workflow & Dual-Custody Safeguards:
1. **Purpose Specification Required:** An investigator must submit a formal case reference (e.g. `SEC-INC-2026-992`) and legitimate justification (`SECURITY_BREACH_INVESTIGATION`).
2. **Separation of Duties (SoD):** The investigator cannot self-approve (`req.user.id !== reveal.requested_by`).
3. **DPO Approval:** Unmasking is granted exclusively by the tenant's designated DPO.
4. **Time-Bounded Access:** The cleartext mapping is decrypted in memory and presented in a secure session window for 15 minutes, after which it automatically expires.
5. **Audited Operation:** Every reveal operation is committed to `DurableAuditLedger` with the actor, justification, and timestamp.
