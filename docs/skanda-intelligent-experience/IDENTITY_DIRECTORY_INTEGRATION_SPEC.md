# SKANDA GUIDED GRC EXPERIENCE (AGX) — Identity & Directory Integration Requirements

| Field | Value |
|---|---|
| Document ID | `AGX-4-ID-001` |
| Title | SCIM 2.0 & Microsoft Entra ID Provisioning Architecture Specification |
| Phase | `[AGX-4]` Security Architecture (Documentation Only) |
| Governing Directive | `AGX-MASTER-EXEC-001` (Section 8.7) |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Status | Complete — Requirements & Threat Model Approved |

---

## 1. Executive Summary & Operating Boundary

To enable enterprise-wide employee policy acknowledgement campaigns without manual user management, Skanda requires integration with authoritative corporate identity providers (IdPs).

### Non-Negotiable Boundary (Section 8.7):
* **Documentation Only:** This specification defines architectural requirements, schemas, and security controls.
* **No Live Connections:** Zero live IdP connections, zero account sign-ups, and zero real credentials are used or configured.
* **No Third-Party Client Libraries:** Zero unvetted dependencies added to `package.json`.
* **Automated Acknowledgements Remain Paused:** Automated employee campaigns remain strictly paused until this architecture is authorized, implemented, and verified in an authorized phase.

---

## 2. Standards Compliance & Protocol Baseline

1. **SCIM 2.0 Core Schema:** RFC 7643 (System for Cross-domain Identity Management: Core Schema).
2. **SCIM 2.0 Protocol:** RFC 7644 (System for Cross-domain Identity Management: Protocol).
3. **Target Identity Providers:**
   - Microsoft Entra ID (formerly Azure Active Directory) SCIM provisioning connector.
   - Okta SCIM 2.0 application provisioning.
   - Google Workspace directory sync.

---

## 3. Architecture & Functional Requirements

### 3.1 Tenant Mapping & Scoping
* Every SCIM request must be explicitly scoped to an authenticated tenant.
* Authentication via tenant-specific bearer tokens issued by Skanda Tenant Administration (`Bearer <tenant-scim-token>`).
* URL Structure: `/api/v1/scim/v2/tenants/:tenantId/Users` and `/api/v1/scim/v2/tenants/:tenantId/Groups`.
* The tenant context in the URL must match the cryptographic claims in the bearer token; mismatches fail immediately with HTTP 403 Forbidden.

### 3.2 User Lifecycle & Deprovisioning
* **Provisioning (`POST /Users`):** Creates employee profile in Skanda with corporate email, full name, employee ID, and department metadata.
* **Profile Updates (`PUT/PATCH /Users/:id`):** Synchronizes job title, role, or departmental transfers.
* **Deprovisioning (`PATCH /Users/:id` with `active: false` or `DELETE`):**
  - Deprovisioned users have active sessions revoked immediately.
  - Crucially: **Historical policy acknowledgement records are never deleted.** Acknowledgement audit trails remain cryptographically sealed under the employee's original user UUID and timestamp.

### 3.3 Group Assignment & Campaign Targeting
* SCIM Groups (`/Groups`) map corporate security groups (e.g., `All-Employees`, `Engineering-Core`, `DevOps-Admins`) to Skanda Policy Audience segments.
* Membership changes in the IdP automatically update audience eligibility for pending policy campaigns.

### 3.4 Identity-Bound Cryptographic Acknowledgement
* An acknowledgement signature is strictly bound to the individual's verified identity:
  - User UUID (mastered via SCIM).
  - Corporate Email address.
  - Corporate Role / Department.
* An administrator cannot acknowledge a policy on behalf of an employee. Proof of personal review is mandatory.

---

## 4. Privacy, Lawful Basis & Data Retention

1. **Lawful Basis (GDPR / Statutory Compliance):**
   - Processing is necessary for compliance with a legal obligation (GDPR Article 6(1)(c)) and legitimate business interests (Article 6(1)(f)) to substantiate reasonable security safeguards (ISO/IEC 27001:2022 Clause 5.2).
2. **Data Minimization:**
   - SCIM ingestion captures strictly necessary workforce attributes: First Name, Last Name, Work Email, Employee ID, Department, and Active Status.
   - Prohibited from ingestion: Personal phone numbers, home addresses, national identity numbers, or biometric data.
3. **Retention & Legal Hold:**
   - Active acknowledgement receipts are retained for 7 years to satisfy statutory audit limitations.
   - Upon tenant termination, employee data is purged in accordance with Data Processing Agreements, preserving anonymized cryptographic hashes for non-repudiation.

---

## 5. Security Threat Modeling & Failure Modes

| Threat Vector | Attack Scenario | Required Defense |
|---|---|---|
| **Cross-Tenant Provisioning Leakage** | IdP for Tenant A attempts to push users to Tenant B's SCIM endpoint. | Token contains salted SHA-256 tenant hash; middleware rejects cross-tenant writes with HTTP 403 and triggers an immutable security alert. |
| **Orphaned User Acknowledgement** | Employee leaves company; unacknowledged policy campaign marks tenant non-compliant. | Deprovisioning removes user from active campaign denominators automatically. |
| **Replay / Spoofing of SCIM Payload** | Adversary replays provisioning payload to re-enable deactivated user. | IdP requests require TLS 1.3, valid replay-protection timestamps, and nonces. |
| **Service Outage Fail-Closed** | IdP directory sync fails or rate-limits. | Skanda fails closed: existing local permissions remain unchanged; sync failures trigger administrative warning without breaking authentication. |

---

## 6. Vendor Capability Statements & Citations

* Microsoft Entra ID SCIM Implementation: Documented under Microsoft Learn, *"Understand how provision in Microsoft Entra ID works"* (Official Documentation, cited 2026-01).
* RFC 7643 / RFC 7644: IETF Standards Track (Public Domain).
* All other external vendor connector claims remain designated as `UNVERIFIED` until tested on physical sandbox instances.
