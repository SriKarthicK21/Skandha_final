# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### ORGANIZATIONAL CONTEXT ENGINE & DATA EGRESS REPORT (WS-B)

**Document Reference:** SKANDA-PPG-CTX-002  
**Parent Execution:** SKANDA-PPG-001  
**Workstream:** WS-B (Organizational Context Engine & Data Protection)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Evaluation Status:** **MET** (Context Ingestion, Redaction & Egress Allowlist Verified)

---

## 1. ORGANIZATIONAL CONTEXT DIMENSIONS & DATA MODEL

To prevent the generation of generic, hallucinated, or ungrounded policies, the Skanda platform integrates four discrete organizational context dimensions derived from authoritative platform registers:

```mermaid
graph TD
    A["Verified Tenant Context (JWT Claims)"] --> B["Organizational Discovery Context (PolicyAiGeneratorService.ts)"]
    
    B --> C["1. Organization Profile<br/>• Legal Name & Jurisdictions<br/>• Operating Geography<br/>• Data Classifications"]
    B --> D["2. Technology Environment<br/>• Cloud Providers (AWS/Azure/GCP)<br/>• Identity Providers (Entra/Okta)<br/>• MDM & Endpoint Tooling"]
    B --> E["3. GRC Environment<br/>• Target Frameworks (ISO 27001/SOC 2)<br/>• Applicability Baseline<br/>• Registered Control Objectives"]
    B --> F["4. Operational Environment<br/>• Departments & Business Units<br/>• Executive Stakeholders (CISO/DPO)<br/>• ITSM & Change Platforms"]
    
    C --> G["Data Egress Filter & Redaction Engine"]
    D --> G
    E --> G
    F --> G
    
    G -->|Allowlisted Fields Only| H["AI Provider Prompt (buildPrompt)"]
    G -->|Disallowed / Unsupplied Context| I["[NEEDS_CLIENT_INPUT: &lt;field&gt;] Placeholders"]
```

### 1.1 Context Dimensions Specification
1. **Organization Profile:** Legal company name, primary operating country, statutory jurisdictions (`US`, `EU`, `SG`, `IN`), employee headcount scale, and formal data classification tiers (`PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED_PII`).
2. **Technology Environment:** Cloud infrastructure hosting providers (`AWS`, `Azure`, `GCP`), identity and access management directories (`Microsoft Entra ID`, `Okta`), MDM platforms (`Microsoft Intune`, `Jamf`), source code management (`GitHub Enterprise`), and vulnerability scanning platforms (`Snyk`, `Trivy`).
3. **GRC Environment:** Pinned framework versions (`ISO_27001_2022`, `ISO_27701_2019`, `SOC_2_TYPE_2`), linked canonical control codes (`A.5.15`, `A.5.18`, `A.8.5`, `A.8.8`), and risk register references (`RSK-IAM-001`).
4. **Operational Environment:** Key departmental stakeholders (`Engineering`, `Security`, `Operations`), designated policy owner (`CISO`), formal review cadence (`QUARTERLY`, `ANNUAL`), and change management workflows (`ServiceNow`).

---

## 2. PROVIDER DATA EGRESS CONTROL & ALLOWLIST

A primary security boundary in enterprise AI architecture is preventing sensitive, confidential, or private tenant data from leaving the corporate trust perimeter.

### 2.1 Egress Allowlist (Permitted Context Fields)
Only the following structural fields may be serialized into prompt templates sent to third-party AI frontier providers:
- `companyName` (Legal entity name for document binding)
- `industry` (Sector classification for regulatory posture, e.g., FinTech, Healthcare)
- `country` / `jurisdictions` (Geographic regulatory applicability)
- `targetFrameworkCodes` (Authoritative framework standard identifiers)
- `cloudProvider` / `identityProvider` / `mdmProvider` (System category identifiers)
- `departments` (High-level organizational unit names)
- `dataClassifications` (Categorical sensitivity labels)
- `cisoName` / `ceoName` (Executive titles / formal role designations)
- `policyType` / `isoClause` (Governance topic and standard clause reference)

### 2.2 Prohibited Data Categories (Strictly Filtered & Blocked)
The following categories are **NEVER** transmitted to AI providers under any circumstances:
- **Credentials & Secrets:** Passwords, API keys, private certificates, JWT tokens, connection strings, or cloud access keys.
- **Evidence Files & Logs:** Real security event payloads, raw system audit logs, employee workstation telemetry, or sensitive database records.
- **Individual Personal Identifiable Information (PII):** Employee national IDs, home addresses, phone numbers, salary records, or performance reviews.
- **Cross-Tenant Data:** Context, policies, procedures, or metadata belonging to any tenant other than the authenticated request tenant.

---

## 3. DETERMINISTIC PLACEHOLDER MANAGEMENT (`NEEDS_CLIENT_INPUT`)

When required context dimensions are omitted or unconfigured by the tenant, the generation engine is strictly forbidden from hallucinating or inventing missing details. Instead, machine-detectable placeholders are deterministically inserted.

### 3.1 Placeholder Syntax & Taxonomy
Every placeholder conforms to the canonical syntax:
`[NEEDS_CLIENT_INPUT: <PARAMETER_NAME>]` (or shorthand token `NEEDS_CLIENT_INPUT_<FIELD>`).

Standard placeholder taxonomy in generated policy drafts:
- `NEEDS_CLIENT_INPUT_CLOUD_PROVIDER`: Inserted when cloud infrastructure is unsupplied.
- `NEEDS_CLIENT_INPUT_IDENTITY_PROVIDER`: Inserted when identity directory is unsupplied.
- `NEEDS_CLIENT_INPUT_MDM_PLATFORM`: Inserted when mobile device management platform is unsupplied.
- `NEEDS_CLIENT_INPUT_VULNERABILITY_TOOL`: Inserted when vulnerability scanner is unsupplied.
- `NEEDS_CLIENT_INPUT_MFA_TOOL`: Inserted when second-factor authentication mechanism is unsupplied.

### 3.2 Publication Gate Enforcement on Placeholders
Unresolved placeholders are treated as hard blockers for publication:
1. When `policyGovernanceEngine.validatePublicationQualityGate(doc)` executes:
   - Scans full document markdown and structured fields using regex `/\bNEEDS_CLIENT_INPUT[A-Z0-9_]*\b/g`.
   - If any matches are found, the gate evaluation immediately returns `passed: false`.
   - Registers explicit blocker:  
     `"Document contains unresolved NEEDS_CLIENT_INPUT placeholders. All client input items must be resolved prior to publication."`
2. **Verification Test:** Test 4 in `tests/policy-procedure-generation.test.ts` and Test 3 in `tests/policy-procedure-reproduction.test.ts` certify that a document with even a single unresolved placeholder cannot be published.
