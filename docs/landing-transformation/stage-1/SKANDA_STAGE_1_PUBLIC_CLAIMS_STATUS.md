# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION (STAGE 1)
### PUBLIC COMMERCIAL CLAIMS STATUS & COPY RECONCILIATION

**Document Identifier:** `SKANDA-S1-DOC-009`  
**Execution Reference:** `SKANDA-LPT-STAGE-1`  
**Parent Directive:** `SKANDA – STAGE 1 DIRECTIVE (v2)` Section 5 & Section 12  
**Parent Register:** `docs/landing-transformation/SKANDA_Public_Claims_Register.md`  
**Security Classification:** Commercial Statements & Legal Review  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (IMMUTABLE)  
**Human Approver Field:** `PENDING – AWAITING OWNER, LEGAL AND SECURITY REVIEW`

---

## 1. CLAIMS GOVERNANCE SYSTEM & CROSSWALK

In adherence to Section 5 of Directive v2:
- **Default Mode (`PUBLICATION`):** Only claims with recorded Owner and Legal approvals render in the default production build. Because no approvals were granted in the session Invocation, the default build functions as a **Structural Preview** with non-approved copy omitted or controlled.
- **Review Mode (`REVIEW`):** Active when `VITE_LANDING_CLAIMS_MODE === 'REVIEW'`. Renders pending statements with visible review markers.
- **Prohibited / Excluded:** Claims categorized as `EXCLUDED` are permanently prohibited and never rendered under any mode.

---

## 2. EXHAUSTIVE 24-CLAIM REGISTER RECONCILIATION

| Claim ID | Claim Text / Marketing Topic | Stage 0 Permission | Stage 1 Governance Disposition | Permitted Technical Wording | Reviewer Needed / Current Status |
|---|---|---|---|---|---|
| **LP-CL-001** | "Get compliant step by step — even if you have never done it before." | `PERMITTED` | Rendered in Manifest; Pending Legal | "Get compliant step by step — even if you have never done it before." | Legal: PENDING |
| **LP-CL-002** | "SKANDA guides your team from the first question to audit readiness..." | `PERMITTED_WITH_WORDING` | Rendered with technical wording | "SKANDA guides your team from the first question toward audit readiness, and supports continuous compliance monitoring after that." | Legal: PENDING |
| **LP-CL-003** | "Enterprise Role-Based Access Control" | `PERMITTED` | Rendered in Trust Section | "Enterprise Role-Based Access Control (7 Canonical Roles)" | Security: PENDING |
| **LP-CL-004** | "Multi-Tenant Data Isolation" | `PERMITTED` | Rendered in Trust Section | "Multi-Tenant Data Isolation with Database Path Guards" | Security: PENDING |
| **LP-CL-005** | "Continuous Telemetry & Control Evaluation" | `PERMITTED_WITH_WORDING` | Rendered with technical wording | "Continuous Telemetry & Automated Control Evaluation (Seeded Connectors)" | Security: PENDING |
| **LP-CL-006** | "Cryptographic Evidence Chain of Custody" | `PERMITTED` | Rendered in Trust Section | "Cryptographic Evidence Chain of Custody (SHA-256 Digest Chains)" | Security: PENDING |
| **LP-CL-007** | "AI-Assisted Policy & Procedure Generation" | `PERMITTED_WITH_WORDING` | Rendered with technical wording | "AI-Assisted Policy & Procedure Drafting with Mandatory Human Sign-Off" | Legal: PENDING |
| **LP-CL-008** | "Compliance Management: Structured workflows..." | `PERMITTED` | Rendered in Capabilities Grid | Exact copy permitted; accurately describes readiness tracking. | Legal: PENDING |
| **LP-CL-009** | "Risk Management: Risk register maintenance..." | `PERMITTED` | Rendered in Capabilities Grid | Exact copy permitted; reflects qualitative scoring module. | Legal: PENDING |
| **LP-CL-010** | "Internal Audit: Audit program coordination..." | `PERMITTED` | Rendered in Capabilities Grid | Exact copy permitted; describes digital binder export. | Security: PENDING |
| **LP-CL-011** | "Policy Governance: Lifecycle management..." | `PERMITTED_WITH_WORDING` | Rendered with technical wording | "Policy Governance: Lifecycle management, version history, and human-reviewed policy drafting." | Legal: PENDING |
| **LP-CL-012** | "Evidence Vault: Structured artifact upload..." | `PERMITTED` | Rendered in Capabilities Grid | Exact copy permitted; SHA-256 digest chains verified. | Security: PENDING |
| **LP-CL-013** | "Corrective Action Management (CAPA)..." | `PERMITTED` | Rendered in Capabilities Grid | Exact copy permitted; CAPA workflow verified. | Legal: PENDING |
| **LP-CL-014** | "SKANDA AI Copilot: Interactive assistance..." | `PERMITTED_WITH_WORDING` | Controlled Dependency Wording | "SKANDA AI Copilot: Interactive assistance for policy drafting (requires configured LLM provider; human review mandatory)." | Legal: PENDING |
| **LP-CL-015** | "SKANDA AI Guardian: Enterprise AI data loss..." | `REQUIRES_OWNER_APPROVAL` | Omitted from default build | "SKANDA AI Guardian (Roadmap / In Development)." | Owner: PENDING |
| **LP-CL-016** | "Continuous Telemetry & Drift Monitoring..." | `PERMITTED` | Rendered in Capabilities Grid | Exact copy permitted; telemetry pipeline verified by automated test. | Security: PENDING |
| **LP-CL-017** | "Guaranteed audit certification across ISO & SOC." | `EXCLUDED` | **PERMANENTLY EXCLUDED** | Software cannot guarantee certification. Must be conducted by accredited auditors. | Legal: REJECTED |
| **LP-CL-018** | "Military-grade end-to-end encryption." | `EXCLUDED` | **PERMANENTLY EXCLUDED** | Prohibited marketing superlative. Replaced with precise cryptographic description. | Security: REJECTED |
| **LP-CL-019** | "Real-time employee keystroke and screen monitoring." | `EXCLUDED` | **PERMANENTLY EXCLUDED** | Strictly locked and prohibited under the platform privacy standard. | Legal: REJECTED |
| **LP-CL-020** | "Fully automated policy generation with zero human..." | `EXCLUDED` | **PERMANENTLY EXCLUDED** | Prohibited. Segregation of duties mandates human author review and approval. | Legal: REJECTED |
| **LP-CL-021** | "Comprehensive coverage across 14 standards..." | `PERMITTED_WITH_WORDING` | Rendered with status breakdown | "Multi-Standard Framework Catalog supporting 14 standards across active, in-development, and roadmap tracks." | Legal: PENDING |
| **LP-CL-022** | "100% compliant with EU GDPR and DPDP Act." | `EXCLUDED` | **PERMANENTLY EXCLUDED** | Software cannot certify legal compliance. Permitted: "Equipped with mapped obligations and privacy workflows." | Legal: PENDING |
| **LP-CL-023** | "99.99% platform uptime and SLA availability." | `REQUIRES_OWNER_APPROVAL` | Omitted from default build | Requires formal infrastructure SLA contract signed by platform operations owner. | Owner: PENDING |
| **LP-CL-024** | "Trusted by over 500 enterprise customers worldwide." | `EXCLUDED` | **PERMANENTLY EXCLUDED** | Unsupported commercial testimonial claim. | Owner: REJECTED |

---

## 3. NEW STAGE 1 STRUCTURAL CLAIM IDENTIFIERS

In accordance with Section 1.4:
- `LP-CL-NAV-01` to `06`: Navigation anchors and unbuilt destination unavailable state labels. Status: `REQUIRES_OWNER_APPROVAL`.
- `LP-CL-FW-01` to `14`: 14 framework disclosure entries. Status: `REQUIRES_OWNER_APPROVAL` (Available frameworks `PERMITTED`; In Development and Roadmap items `REQUIRES_OWNER_APPROVAL`).
- `LP-CL-FTR-01` to `14`: Footer directory items and unavailable legal links. Status: `REQUIRES_LEGAL_APPROVAL` / `REQUIRES_OWNER_APPROVAL`.
- `LP-CL-SEC-06`: TOTP MFA technical control statement. Status: `REQUIRES_SECURITY_APPROVAL`.
