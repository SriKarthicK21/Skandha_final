# SKANDA GUIDED GRC EXPERIENCE (AGX) — Governed Document Generation Design

| Field | Value |
|---|---|
| Document ID | `AGX-2-DOCGEN-001` |
| Title | Governed Deterministic Document Generation Engine & AI Drafting Architecture |
| Phase | `[AGX-0]` Design / Target Delivery `[AGX-2]` & `[AGX-3]` |
| Status | Approved Design Specification |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Sections 6 & 8 |

---

## 1. Executive Summary & Architectural Invariants

Manual policy creation in early-stage organizations frequently results in unread, generic boilerplate that fails audit scrutiny. Conversely, uncontrolled generative AI produces hallucinated commitments, non-standard clause numbering, and legally binding promises that engineering teams cannot uphold.

Skanda solves this through a **two-stage hybrid architecture**:
1. **Deterministic Core Engine (AGX-2):** A mathematical, pure function that combines governed, audited policy templates with self-reported tenant profile variables and onboarding responses. It produces an auditable, fully-formed draft with zero nondeterminism and zero AI hallucinations.
2. **AI-Assisted Contextual Drafting (AGX-3):** A strictly governed enrichment layer routed exclusively through the Shared AI Gateway (`server/services/ai/gateway/`). During Gateway Mode P, this layer returns graceful mock previews or unavailable notices. Direct provider SDK imports (such as direct `@google/genai` calls) are strictly prohibited.

### Core Architectural Invariants
* **Determinism First:** If identical inputs (template version, questionnaire answers, tenant profile) are supplied, the generator must produce byte-for-byte identical output.
* **Explicit Gap Transparency:** The engine never guesses or invents missing data. Missing mandatory or optional inputs render as `[TO BE CONFIRMED – <field description> not provided]` and are indexed in an `unresolvedPlaceholders` register.
* **Segregation of Duties (SoD):** A generated policy draft cannot be approved by the user who generated or edited it. Approval requires an independent authenticated user holding `ROLE_COMPLIANCE_OFFICER` or `ROLE_TENANT_ADMIN`.
* **Zero Direct Provider Calls:** All AI generation requests pass through the centralized AI Gateway with strict rate limits, tenant isolation, and audit logging.

---

## 2. Deterministic Generation Engine (AGX-2)

### 2.1 Pure Function Signature

```typescript
export interface TenantProfile {
  tenantId: string;
  legalEntityName: string;
  tradingName?: string;
  jurisdiction: string;
  headquartersAddress: string;
  chiefInformationSecurityOfficer: {
    name: string;
    email: string;
    title: string;
  };
  cloudInfrastructureProviders: string[]; // e.g. ['AWS', 'GCP', 'Azure']
  saasTools: string[];
  workforceClassification: {
    fullTimeEmployees: number;
    contractors: number;
    remotePercentage: number;
  };
  dataClassificationTiers: Array<{
    tierId: string;
    label: string;
    description: string;
  }>;
}

export interface QuestionnaireAnswers {
  [questionKey: string]: {
    answerValue: string | number | boolean | string[];
    isUncertain: boolean; // True if user selected "Not sure / UNKNOWN"
    capturedAt: string;
    capturedBy: string;
  };
}

export interface TemplateVersion {
  templateId: string;
  version: string; // e.g. '1.0.0'
  title: string;
  frameworkReferences: Array<{ standard: string; clause: string }>;
  rawTemplateContent: string;
  requiredVariables: string[];
  optionalVariables: string[];
  schemaVersion: number;
}

export interface GeneratedDraftResult {
  draftId: string;
  tenantId: string;
  sourceTemplateId: string;
  sourceTemplateVersion: string;
  engineVersion: string;
  inputDigestSha256: string;
  generatedAt: string; // ISO 8601 UTC
  generatedByUserId: string;
  
  /** Rendered Markdown document content */
  contentMarkdown: string;
  
  /** Metadata and gap registry */
  unresolvedPlaceholders: Array<{
    placeholderKey: string;
    label: string;
    sectionTitle: string;
    impact: 'MANDATORY_LEGAL' | 'RECOMMENDED_OPERATIONAL' | 'OPTIONAL';
  }>;
  
  /** Audit log of assumptions applied during evaluation */
  assumptionsApplied: Array<{
    ruleId: string;
    description: string;
  }>;
}

/** Pure deterministic generator function */
export function generateDraft(
  templateVersion: TemplateVersion,
  answers: QuestionnaireAnswers,
  tenantProfile: TenantProfile,
  operatorUserId: string
): GeneratedDraftResult;
```

### 2.2 Template Syntax & Grammar
Templates use a deterministic, sandboxed interpolation syntax:
1. **Simple Variable Interpolation:** `{{tenant.legalEntityName}}`, `{{answers.mfa_enforced}}`.
2. **Conditional Sections:**
   ```markdown
   {{#if answers.uses_byod}}
   ### 4.2 Bring Your Own Device (BYOD) Requirements
   All personal devices accessing {{tenant.legalEntityName}} systems must enroll in Mobile Device Management (MDM).
   {{/if}}
   ```
3. **Array Enumeration:**
   ```markdown
   {{#each tenant.cloudInfrastructureProviders}}
   * **Production Environment:** Managed within {{this}} cloud infrastructure.
   {{/each}}
   ```
4. **Missing Variable Handling:**
   If `{{answers.backup_retention_days}}` is undefined or marked uncertain (`UNKNOWN`), the engine does NOT crash or hallucinate a number. It outputs:
   `[TO BE CONFIRMED – backup retention period not provided]` and logs a mandatory gap.

---

## 3. Integration with Policy Governance Lifecycle

The generated document integrates directly with `server/services/PolicyGovernanceEngine.ts` and `server/db/schema.ts` (`policies` table).

```
   [Deterministic Generator]
             |
             v
         [ DRAFT ] <-------------------+ (Changes Requested)
             |                         |
     (Submit for Review)               |
             v                         |
       [ IN_REVIEW ] ------------------+
             |
      (Approve by SoD Officer - User A != User B)
             v
       [ APPROVED ]
             |
     (Publish & Distribute)
             v
      [ PUBLISHED ] (Immutable Version, Hash Sealed, Campaign Triggered)
             |
      (Superseded by New Version)
             v
      [ ARCHIVED ]
```

### 3.1 Segregation of Duties Enforcement
The `PolicyGovernanceEngine.ts` enforces that:
```typescript
if (policy.createdBy === approvingUserId) {
  throw new GovernanceSecurityError(
    'SEGREGATION_OF_DUTIES_VIOLATION: Policy author cannot approve their own policy draft.'
  );
}
```
In addition, approval creates an immutable audit ledger entry in `audit_logs` storing the full policy text SHA-256 hash, author ID, approver ID, and approval timestamp.

---

## 4. AI-Assisted Contextual Drafting (AGX-3) & Gateway Integration

### 4.1 AI Gateway Seam Architecture
All AI enrichment passes through `server/services/ai/gateway/` (Architecture proven in `SI-3B-2`).

```
+-------------------------------------------------------------+
|                      Skanda UI                              |
|       (Guided Task Workspace / Policy Editor)               |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                Document Generation Service                  |
|                 (Deterministic Base Draft)                  |
+-------------------------------------------------------------+
                              |
                              v (Optional AI Enrichment Request)
+-------------------------------------------------------------+
|                     Shared AI Gateway                       |
|           (server/services/ai/gateway/index.ts)             |
|                                                             |
|  * Tenant Token Quota Check                                 |
|  * Prompt Redaction / DLP Filter                            |
|  * Mode Check (Mode P vs Live Mode)                         |
+-------------------------------------------------------------+
            |                                     |
    (If Mode P Active)                    (If Live & Approved)
            v                                     v
+------------------------+             +----------------------+
| Mock Transport Seam    |             | Live Model Provider  |
| (Deterministic Preview |             | (Gemini / Anthropic) |
| or Offline Notice)     |             +----------------------+
+------------------------+
```

### 4.2 Quarantine of Legacy Direct Provider Code
Forensic audit item 3 identified that `server/policyGenerationRoutes.ts` directly instantiated `@google/genai` (lines 19, 24-37). 

**Remediation Plan for AGX-2/AGX-3:**
1. Quarantine `server/policyGenerationRoutes.ts` by removing direct `@google/genai` imports.
2. Route all policy drafting endpoints (`/api/policies/generate-ai-draft`) through `AiGateway.complete()`.
3. In Mode P (until Decision `SI-D01` executive approval is recorded), the endpoint returns deterministic synthetic enrichment blocks with the banner:
   > *"AI drafting assistance is currently running in Governed Preview Mode (Mode P). Standard template text has been applied."*

---

## 5. Employee Policy Acknowledgement Design (AGX-4)

### 5.1 Acknowledgement Campaign Lifecycle
1. **Targeting:** Administrators select target audience (e.g. "All Employees", "Engineering Department").
2. **Notification:** Employees receive notifications via UI banner and email.
3. **Review:** Employee reads published immutable policy in the portal.
4. **Attestation:** Employee clicks "I have read, understood, and agree to comply with this policy".
5. **Cryptographic Receipt:** System generates an HMAC-SHA256 digital signature seal.

### 5.2 Elimination of Hardcoded Secret Vulnerability
Forensic audit item 2 revealed a hardcoded HMAC key in `server/services/PolicyAcknowledgementSecurityService.ts` (`'skanda-enterprise-ack-hmac-master-key-2026'`).

**Remediation Architecture (AGX-4):**
1. Secret must be injected via environment variable: `SKANDA_POLICY_ACK_HMAC_SECRET`.
2. Per-tenant key derivation: The system derives a tenant-isolated key using HKDF:
   $$\text{TenantKey} = \text{HMAC-SHA256}(\text{MasterSecret}, \text{TenantId})$$
3. Receipt Signature Payload:
   ```typescript
   export interface AcknowledgementSignaturePayload {
     tenantId: string;
     policyId: string;
     policyVersion: string;
     policyContentHash: string; // SHA-256 of published Markdown text
     userId: string;
     userEmail: string;
     signedAt: string; // ISO 8601 UTC
     ipAddressHash: string; // Salted SHA-256 of IP
     userAgent: string;
   }
   ```
4. Verification: The signature can be independently verified at audit time without revealing plaintext IP addresses.

### 5.3 Prerequisite Blocker: Directory Sync
As established in `PROGRAMME_RECONCILIATION.md` (Resolution 9) and `AGX-D07`:
Full employee acknowledgement campaigns require an authoritative employee directory source (SCIM 2.0 / Microsoft Entra ID sync). Because Skanda currently has only local administrative users, AGX-4 implementation is **blocked awaiting directory synchronization infrastructure**.
