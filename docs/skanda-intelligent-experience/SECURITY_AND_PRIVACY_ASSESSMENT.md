# SKANDA GUIDED GRC EXPERIENCE (AGX) — Security & Privacy Assessment

| Field | Value |
|---|---|
| Document ID | `AGX-0-SEC-001` |
| Title | Threat Modeling (STRIDE), Tenant Isolation & Personal Data Privacy Assessment |
| Phase | `[AGX-0]` Design Gate |
| Status | Complete — Validated against Enterprise Security Controls |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 10 |

---

## 1. Executive Summary & Assessment Scope

The Guided GRC Experience introduces dynamic document generation, user terminology preferences, and employee policy acknowledgements. Because policy documents encapsulate critical business secrets, security safeguards, and employee personal information, this architecture was evaluated under the **STRIDE Threat Modeling Framework**, tenant boundary isolation rules, and global privacy regulations (GDPR, India DPDP Act).

---

## 2. STRIDE Threat Analysis

| Threat Category | Potential Attack Vector | Impact Level | Architectural Mitigation & Security Control | Verification Status |
|---|---|:---:|---|:---:|
| **Spoofing (Identity)** | Unauthorized user claims identity of CISO/Legal Officer to approve policy drafts. | **CRITICAL** | `PolicyGovernanceEngine.ts` validates session JWT and mandates cryptographic role `ROLE_COMPLIANCE_OFFICER` or `ROLE_TENANT_ADMIN`. | `VERIFIED_IN_CORE` |
| **Tampering (Data Integrity)** | Adversary alters published policy Markdown or modifies template versions in database. | **HIGH** | `agx_template_versions` and `policies` publish with SHA-256 integrity digests; rows are set immutable (`PUBLISHED`); modifications trigger hash mismatch in verification. | `DESIGNED` |
| **Repudiation** | Employee denies signing policy acknowledgement; CISO denies authoring policy draft. | **HIGH** | Non-repudiation enforced via HMAC-SHA256 digital signature capturing user ID, policy content hash, UTC timestamp, and salted IP hash (`AGX-4`). | `DESIGNED` (Gated on Directory Sync) |
| **Information Disclosure** | Tenant A accesses Tenant B's proprietary security policies or questionnaire answers. | **CRITICAL** | Multi-layer tenant isolation (`TenantDbGuard`, `apiAuthPolicy.ts`). All queries enforce `tenantId` match. Cross-tenant reads return HTTP 403. | `VERIFIED_IN_CORE` |
| **Denial of Service** | Malicious tenant floods AI Gateway with unbounded policy drafting requests; ReDoS in Claims Scanner. | **MEDIUM** | Rate limiting at Gateway level; strict input length bounds (max 50,000 chars); regex patterns in Claims Scanner are anchored and linear-time (zero backtracking). | `DESIGNED` |
| **Elevation of Privilege** | Policy author bypasses Segregation of Duties (SoD) to approve their own policy draft. | **HIGH** | `PolicyGovernanceEngine.ts` asserts `policy.createdBy !== approvingUserId`. API rejects self-approval with HTTP 403 Forbidden. | `VERIFIED_IN_CORE` |

---

## 3. Tenant Boundary & Data Isolation Analysis

1. **Storage Isolation:** 
   - All generated drafts (`agx_generated_drafts`) and canonical policies (`policies`) store the authoritative `tenant_id`.
   - SQLite queries in the repository execute through parameterized queries explicitly scoped to the authenticated session tenant.
2. **Consultant Switching Isolation (`NAV-C` / `AGX-D04`):**
   - The current single-tenant user model (`UserRecord.tenantId`) strictly prevents cross-tenant access. 
   - Until the platform implements a dedicated multi-tenant delegation model, cross-tenant consultant access remains **disabled and blocked**.
3. **Demo Environment Quarantine (`AGX-D08`):**
   - The demo workspace operates within a segregated tenant ID (`tenant-demo`).
   - Demo tenant data is excluded from all cross-tenant reporting, metrics aggregation, and billing telemetry.

---

## 4. Personal Data Privacy & Compliance (GDPR / DPDP)

### 4.1 Personal Data Ingestion in Policy Acknowledgement
Employee acknowledgements record:
* Employee Full Name and Corporate Email Address
* Timestamp of Attestation
* Network Provenance: Salted SHA-256 hash of IP address and User-Agent string (preventing raw IP retention).

**Legal Basis & Transparency:**
* Under GDPR Article 6(1)(f) (Legitimate Interest) and legal compliance obligations (ISO 27001 Clause 5.2 / 7.3), organizations have a lawful basis to record employee policy acknowledgements.
* In accordance with `AGX-D07`, because Skanda currently lacks external directory sync (SCIM/Entra ID), Phase AGX-4 is paused until directory integration and privacy impact assessments are approved.

---

## 5. AI Gateway Privacy & Prompt Safety

1. **Mode P Enforcement:** While Decision `SI-D01` remains pending executive approval, no live customer data or policy drafts are transmitted to external LLM providers (Google Gemini, Anthropic, OpenAI).
2. **Prompt Data Scrubbing:** In future live mode (AGX-3), the AI Gateway executes a local Data Loss Prevention (DLP) sanitization pass to strip sensitive customer credentials, API keys, and personal identifiers before dispatching drafting prompts.
3. **Model Training Exemption:** Enterprise agreements with AI providers must strictly guarantee that tenant prompt data is never retained or utilized for foundation model training.
