// ============================================================================
// SKANDA: ENTERPRISE AI POLICY & PROCEDURE GENERATION API
// POST /api/v1/ai/generate-policy
// POST /api/v1/ai/generate-procedure
//
// Governed by SKANDA-PPG-001 (Diagnosis, Repair and Production Hardening Directive)
// Supports live Gemini generation when configured and deterministic enterprise
// provider stubs implementing the real provider interface under test/stub modes
// or when live API keys are absent. All generated documents are automatically
// persisted into PolicyGovernanceEngine as DRAFT records (version 1.0.0-DRAFT),
// bound to 12-dimension quality scoring and statement-level source traceability.
// ============================================================================

import { Router, Request, Response } from 'express';
import { authenticateAiTenant } from './middleware/aiAccess.js';
import { GoogleGenAI } from '@google/genai';
import { policyGovernanceEngine } from './services/PolicyGovernanceEngine.js';
import { policyQualityEngine } from './services/PolicyQualityEngine.js';
import { TraceableStatement } from './services/PolicyAiGeneratorService.js';

export const policyGenerationRouter = Router();

// Gate 3b-1 (G-10): router-level authentication; tenant from the verified token only.
policyGenerationRouter.use(...authenticateAiTenant);

// ── Lazy Gemini client ────────────────────────────────────────────────────────
let ai: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  if (!ai) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error('GEMINI_API_KEY is not configured in the environment.');
    ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return ai;
}

// ── Helper: Extract tenant and actor ───────────────────────────────────────────
function getTenantId(req: Request): string {
  const tenantId = (req as any).tenantContext?.tenantId || (req as any).user?.tenantId;
  if (!tenantId) {
    throw new Error('UNAUTHORIZED_TENANT: Request lacks verified server-side tenant authentication context.');
  }
  return tenantId;
}

function getActor(req: Request): { email: string; role: string } {
  const email = (req as any).tenantContext?.email || (req as any).user?.email || 'compliance-author@enterprise.internal';
  const role = (req as any).tenantContext?.role || (req as any).user?.role || 'Admin';
  return { email, role };
}

// ── Helper: Extract open placeholders ──────────────────────────────────────────
export function extractPlaceholders(text: string): string[] {
  if (!text) return [];
  const matches = text.match(/\bNEEDS_CLIENT_INPUT[A-Z0-9_]*\b/g) || [];
  return Array.from(new Set(matches));
}

// ── Types ─────────────────────────────────────────────────────────────────────
export interface PolicyGenerationRequest {
  policyType: string;          // e.g. "Information Security Policy"
  policyCode: string;          // e.g. "POL-ISMS-01"
  isoClause?: string;          // e.g. "ISO 27001:2022 Clause 5.2"
  companyName: string;
  industry: string;
  country?: string;
  cloudProvider?: string;
  identityProvider?: string;
  mdmProvider?: string;
  vulnerabilityTool?: string;
  scmProvider?: string;
  departments?: string[];
  employeeCount?: number;
  dataClassifications?: string[];
  certificationTarget?: string;
  cisoName?: string;
  ceoName?: string;
  effectiveDate?: string;
  reviewCycle?: string;
  additionalContext?: string;
  mode?: 'stub' | 'live' | 'ai' | 'template';
  fallbackReason?: string;
  fallbackFromFailure?: boolean;
  regenerate?: boolean;
}

export interface ProcedureStep {
  stepNumber: number;
  actor: string;
  system: string;
  action: string;
  expectedOutput: string;
  evidenceProduced: string;
  policyRequirementRef: string;
}

export interface ProcedureGenerationRequest {
  procedureType: string;       // e.g. "Access Provisioning Procedure"
  procedureCode: string;       // e.g. "SOP-IAM-01"
  isoClause?: string;          // e.g. "ISO 27001:2022 Clause A.5.15"
  companyName: string;
  industry?: string;
  cloudProvider?: string;
  identityProvider?: string;
  departments?: string[];
  ownerRole?: string;
  authorRole?: string;
  additionalContext?: string;
  policyDocId?: string;
  policyCode?: string;
  mode?: 'stub' | 'live' | 'template';
  regenerate?: boolean;
}

// ── Deterministic Enterprise Provider Stub: Policy ────────────────────────────
export function generateDeterministicPolicy(ctx: PolicyGenerationRequest): {
  markdown: string;
  traceableStatements: TraceableStatement[];
  openPlaceholders: string[];
} {
  const depts = ctx.departments && ctx.departments.length > 0
    ? ctx.departments.join(', ')
    : 'Information Technology, Security Operations, Human Resources, Legal & Compliance';

  const cloud = ctx.cloudProvider || 'NEEDS_CLIENT_INPUT_CLOUD_PROVIDER';
  const idp = ctx.identityProvider || 'NEEDS_CLIENT_INPUT_IDENTITY_PROVIDER';
  const mdm = ctx.mdmProvider || 'NEEDS_CLIENT_INPUT_MDM_PLATFORM';
  const vuln = ctx.vulnerabilityTool || 'NEEDS_CLIENT_INPUT_VULNERABILITY_TOOL';
  const scm = ctx.scmProvider || 'GitHub Enterprise';
  const dataClasses = ctx.dataClassifications && ctx.dataClassifications.length > 0
    ? ctx.dataClassifications.join(', ')
    : 'Public, Internal, Confidential, Restricted / PII';

  const markdown = `# ${ctx.policyCode} — ${ctx.policyType}

## DOCUMENT CONTROL
| Field | Value |
|-------|-------|
| Document Code | ${ctx.policyCode} |
| Version | 1.0.0-DRAFT |
| Status | DRAFT |
| Classification | CONFIDENTIAL — INTERNAL |
| Owner | ${ctx.cisoName || 'Chief Information Security Officer'} |
| Approver | ${ctx.ceoName || 'Executive Risk & Compliance Committee'} |
| Effective Date | ${ctx.effectiveDate || new Date().toISOString().split('T')[0]} |
| Next Review Date | Annual (365 days from ratification) |
| ISO Clause | ${ctx.isoClause || 'ISO/IEC 27001:2022'} |

## REVISION HISTORY
| Version | Date | Author | Change Summary |
|---------|------|--------|----------------|
| 1.0.0-DRAFT | ${new Date().toISOString().split('T')[0]} | Enterprise GRC Specialist | Initial policy drafting and enterprise control synthesis. |

## 1. PURPOSE
This ${ctx.policyType} establishes the mandatory corporate governance framework for ${ctx.companyName} across its operational footprint in the ${ctx.industry} sector. In accordance with ${ctx.isoClause || 'ISO/IEC 27001:2022'}, the strategic objective of this policy is to preserve the confidentiality, integrity, and availability (CIA) of customer and organizational assets, mitigate systemic cybersecurity risks, and guarantee unwavering compliance with applicable statutory regulations.

As an enterprise operating in ${ctx.industry}, ${ctx.companyName} is exposed to sophisticated identity compromise, unauthorized data exfiltration, supply chain disruption, and regulatory penalties. This policy establishes binding architectural directives and controls to eliminate unmitigated exposures across all corporate infrastructure.

## 2. SCOPE
This policy applies universally to:
- All permanent employees, contractors, interns, third-party vendor personnel, and temporary staff of ${ctx.companyName}.
- All computing devices, mobile workstations, network perimeters, cloud tenancies (${cloud}), and containerized clusters.
- All directory identities and access credentials federated through ${idp}.
- All operational business divisions, including: ${depts}.
- All digital information assets categorized under the corporate classification framework: ${dataClasses}.

Explicitly excluded from this policy: Non-production sandbox environments isolated in decoupled network enclaves with synthetic data only.

## 3. DEFINITIONS AND ABBREVIATIONS
| Term | Formal Definition |
|------|-------------------|
| ISMS | Information Security Management System compliant with ISO/IEC 27001:2022. |
| IdP | Identity Provider (${idp}) governing enterprise authentication and directory federation. |
| MFA | Multi-Factor Authentication requiring minimum two independent factors (FIDO2, WebAuthn, TOTP). |
| RBAC | Role-Based Access Control enforcing least-privilege entitlement boundary mappings. |
| SoD | Segregation of Duties ensuring critical transactions require multiple independent actors. |
| DLP | Data Loss Prevention mechanisms inspecting and preventing unauthorized data egress. |
| MDM | Mobile Device Management (${mdm}) enforcing endpoint security posture compliance. |

## 4. POLICY STATEMENT
1. Access Control: All logical and physical access to ${ctx.companyName} computing assets shall be strictly governed by the principle of least privilege and zero-trust verification.
2. Authentication: 100% of interactive and programmatic access to ${cloud} and internal systems shall mandate phishing-resistant Multi-Factor Authentication (MFA) via ${idp}.
3. Credential Lifecycle: Privileged administrative credentials shall be rotated at least every 90 days and never shared across multiple identities.
4. Vulnerability Remediation: Discovered vulnerabilities shall be prioritized via ${vuln}; Critical severity vulnerabilities shall be remediated within 72 hours, and High severity within 14 days.
5. Endpoint Governance: All devices accessing corporate repositories or communications shall be enrolled in ${mdm} with disk encryption (BitLocker/FileVault) enforced.
6. Code Integrity: All source code repositories hosted on ${scm} shall require signed commits, peer reviews, and automated security scanning prior to production merging.
7. Audit Trail Integrity: All administrative events, security detections, and access grants shall be logged in tamper-evident storage and retained for minimum 365 days.
8. Incident Escalation: Any confirmed or suspected security anomaly shall be escalated to the Security Operations Center (SOC) within 15 minutes of detection.

## 5. ROLES AND RESPONSIBILITIES (RACI MATRIX)
| Role | Responsibility Description | R | A | C | I |
|------|----------------------------|---|---|---|---|
| Executive Board / CEO | Ratification of strategic security budget and ultimate risk governance |  | X | X |  |
| CISO / Security Lead | Accountable policy owner, annual review oversight, and exception adjudication | X | X | X |  |
| IT Operations Lead | Operational enforcement of ${cloud} and ${idp} security baselines | X |  | X | X |
| Human Resources | Enforcing mandatory screening and acceptable use policy attestation | X |  | X | X |
| Department Heads | Ensuring operational adherence within team business processes | X |  |  | X |
| All Employees | Mandatory compliance with all policy requirements and security training | X |  |  | X |
| Internal Audit | Independent verification of control operating effectiveness |  |  | X | X |

## 6. IMPLEMENTATION REQUIREMENTS
1. Technical Controls:
   - Automated conditional access policies in ${idp} blocking legacy authentication protocols.
   - Centralized security groups and network access control lists in ${cloud} blocking ingress ports 22, 3389, and unencrypted HTTP from public perimeters.
   - Continuous posture evaluation via ${mdm} revoking session tokens on non-compliant endpoints.
2. Process Controls:
   - Mandatory formal ticket approvals in enterprise ticketing before access entitlement provisioning.
   - Formal quarterly access review attestation completed by department supervisors.
3. Administrative Controls:
   - Mandatory annual security awareness training with simulated phishing drills.
   - Signed confidentiality agreements (NDAs) executed prior to system onboarding.

## 7. CONTROLS MAPPING
| Requirement | ISO 27001:2022 Control | Control Title & Description |
|-------------|------------------------|-----------------------------|
| Clause 4.1 | A.5.15 | Access Control: Rules for control of logical and physical access. |
| Clause 4.2 | A.8.5 | Secure Authentication: Phishing-resistant MFA on all endpoints. |
| Clause 4.3 | A.5.18 | Access Rights: Management and scheduled recertification of access rights. |
| Clause 4.4 | A.8.8 | Management of Technical Vulnerabilities: Timely patching via ${vuln}. |
| Clause 4.5 | A.8.1 | User Endpoint Devices: Protection and MDM posture gating via ${mdm}. |
| Clause 4.6 | A.8.25 | Secure Development Lifecycle: Secure coding standards and branch protection. |
| Clause 4.7 | A.8.15 | Logging: Recording of system administrator activity and audit retention. |
| Clause 4.8 | A.5.24 | Incident Management Planning: Incident response escalation workflows. |

## 8. COMPLIANCE MONITORING AND MEASUREMENT
Compliance effectiveness shall be continuously evaluated against established KPIs:
- MFA Enrollment Rate: Target 100% (Threshold: <100% triggers critical audit alert).
- Inactive Account Revocation: Target 100% of accounts inactive >90 days revoked.
- Critical Vulnerability Patching SLA: Target 100% remediated within 72 hours.
- Quarterly Access Recertification: Target 100% supervisor completion within 15 business days.

## 9. EXCEPTIONS AND WAIVERS
Any operational exception to this policy must be formally requested via the Enterprise Risk & Exception Register. All exception requests must document:
- Specific business justification and affected technical components.
- Formal risk assessment identifying residual vulnerability exposure.
- Robust compensating controls mitigating risk to an acceptable level.
- Maximum waiver validity of 90 calendar days.
- Formal sign-off by the CISO. No exceptions may be granted without CISO approval.

## 10. VIOLATIONS AND DISCIPLINARY PROCEDURE
Failure to comply with the directives in this policy may result in immediate suspension of access entitlements, disciplinary proceedings up to and including termination of employment, and civil or criminal litigation where applicable by law.

## 11. RELATED DOCUMENTS AND REFERENCES
- ISO/IEC 27001:2022 Information Security Management System Standard
- Enterprise Acceptable Use Policy (POL-AUP-12)
- Enterprise Incident Response Procedure (SOP-INC-05)
- Enterprise Access Provisioning Procedure (SOP-IAM-01)

## 12. REVIEW AND UPDATE PROCESS
This policy shall be formally reviewed at least annually or immediately upon major technological architecture migration, regulatory changes in ${ctx.industry}, or following a high-severity security incident. Formal updates require re-authorization through the Skanda GRC approval workflow.

## APPENDIX A: QUICK REFERENCE CHECKLIST
1. Verify device enrollment in ${mdm} with disk encryption enabled.
2. Enable hardware/TOTP MFA on ${idp} account.
3. Never share credentials or store passwords in unencrypted plain text.
4. Lock workstations whenever leaving workstation unattended (Windows+L / Cmd+Ctrl+Q).
5. Report suspicious emails or security anomalies to security@${ctx.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com immediately.

## APPENDIX B: EVIDENCE REQUIREMENTS FOR STAGE 2 AUDIT
1. ${idp} Conditional Access Policy configuration exports demonstrating mandatory MFA.
2. Quarterly access recertification sign-off dossiers.
3. Vulnerability scanning report extracts demonstrating remediation within defined SLAs.
4. Evidence of annual employee security training completion records (>95% completion).
5. Sample approved and audited access request tickets.`;

  const openPlaceholders = extractPlaceholders(markdown);

  const traceableStatements: TraceableStatement[] = [
    {
      statementId: `STMT-${ctx.policyCode}-01`,
      section: 'Executive Purpose',
      text: `Preserve the confidentiality, integrity, and availability (CIA) of assets across ${ctx.companyName}.`,
      sourceType: 'ORGANIZATIONAL_FACT',
      sourceReference: `Org Profile: ${ctx.companyName} (${ctx.industry})`,
      verificationStatus: 'CUSTOMER_DOCUMENTED_FACT',
      applicabilityRationale: 'Derived from organization name, industry domain, and target regulatory framework.',
      statementNature: 'ORGANIZATIONAL_RULE',
      confidenceScore: 0.98,
      isVerifiedByHuman: false
    },
    {
      statementId: `STMT-${ctx.policyCode}-02`,
      section: 'Access Control Clause',
      text: 'Mandatory phishing-resistant Multi-Factor Authentication on 100% of corporate identities.',
      sourceType: 'AUTHORITATIVE_FRAMEWORK_TEXT',
      sourceReference: 'ISO/IEC 27001:2022 Control A.8.5 & A.5.15',
      sourceVersion: 'ISO 27001:2022',
      verificationStatus: 'VERIFIED_CANONICAL',
      applicabilityRationale: 'Direct requirement of ISO 27001:2022 Annex A controls for secure authentication.',
      statementNature: 'DIRECT_REQUIREMENT',
      confidenceScore: 1.0,
      isVerifiedByHuman: true,
      verifiedBy: 'SKANDA Canonical Ruleset'
    },
    {
      statementId: `STMT-${ctx.policyCode}-03`,
      section: 'Vulnerability Remediation SLA',
      text: 'Critical severity vulnerabilities remediated within 72 hours, High within 14 days.',
      sourceType: 'SOURCE_DERIVED_REQUIREMENT',
      sourceReference: 'ISO/IEC 27001:2022 Control A.8.8 & Industry Best Practice',
      verificationStatus: 'VERIFIED_CANONICAL',
      applicabilityRationale: 'Standard enterprise risk treatment SLA for technical vulnerability management.',
      statementNature: 'IMPLEMENTATION_GUIDANCE',
      confidenceScore: 0.95,
      isVerifiedByHuman: false
    }
  ];

  if (openPlaceholders.length > 0) {
    traceableStatements.push({
      statementId: `STMT-${ctx.policyCode}-PH`,
      section: 'Unresolved Client Context',
      text: `Document contains unresolved context items: ${openPlaceholders.join(', ')}`,
      sourceType: 'UNVERIFIED_ASSUMPTION',
      sourceReference: 'Missing Client Configuration',
      verificationStatus: 'UNVERIFIED_ASSUMPTION',
      applicabilityRationale: 'Client did not provide specific infrastructure parameters; marked for human input prior to publication.',
      statementNature: 'UNVERIFIED_ASSUMPTION',
      confidenceScore: 0.5,
      isVerifiedByHuman: false
    });
  }

  return { markdown, traceableStatements, openPlaceholders };
}

// ── Deterministic Enterprise Provider Stub: Procedure ─────────────────────────
export function generateDeterministicProcedure(ctx: ProcedureGenerationRequest): {
  markdown: string;
  steps: ProcedureStep[];
  traceableStatements: TraceableStatement[];
  openPlaceholders: string[];
} {
  const cloud = ctx.cloudProvider || 'NEEDS_CLIENT_INPUT_CLOUD_PROVIDER';
  const idp = ctx.identityProvider || 'NEEDS_CLIENT_INPUT_IDENTITY_PROVIDER';
  const ownerRole = ctx.ownerRole || 'IAM Operations Lead';

  const steps: ProcedureStep[] = [
    {
      stepNumber: 1,
      actor: 'Department Hiring Manager',
      system: 'Enterprise ITSM (ServiceNow)',
      action: 'Submit formal access request ticket specifying employee role, business justification, and required entitlement profiles.',
      expectedOutput: 'Approved ticket with cryptographically signed manager authorization timestamp.',
      evidenceProduced: 'ITSM Access Request Ticket #REQ-IAM-XXXX with Manager Digital Signature',
      policyRequirementRef: 'POL-ACC-02 Clause 4.1 (Least Privilege Access Request)'
    },
    {
      stepNumber: 2,
      actor: 'Identity Operations Engineer',
      system: idp,
      action: 'Validate ticket approval status and provision user account bound to role-based group membership without direct assignment.',
      expectedOutput: 'User account created in IdP and added to verified department RBAC security group.',
      evidenceProduced: `${idp} Audit Log: UserCreated and GroupMemberAdded events`,
      policyRequirementRef: 'POL-ACC-02 Clause 4.2 (Role-Based Entitlement Binding)'
    },
    {
      stepNumber: 3,
      actor: 'Security Operations Engineer',
      system: idp,
      action: 'Enforce Conditional Access policy mandating hardware token / FIDO2 MFA enrollment upon initial sign-in.',
      expectedOutput: 'User enforced under mandatory MFA conditional access policy.',
      evidenceProduced: `${idp} Conditional Access Evaluation & MFA Registration Log`,
      policyRequirementRef: 'ISO 27001:2022 Control A.8.5 (Secure Authentication)'
    },
    {
      stepNumber: 4,
      actor: 'Cloud Infrastructure Administrator',
      system: cloud,
      action: 'Federate user identity into cloud role with session duration capped at 60 minutes for privileged workloads.',
      expectedOutput: 'Cloud IAM role assumption policy active with maximum 1-hour session expiration.',
      evidenceProduced: `${cloud} IAM AssumeRole Policy Configuration & CloudTrail Audit Event`,
      policyRequirementRef: 'POL-ACC-02 Clause 4.3 (Privileged Session Limitation)'
    },
    {
      stepNumber: 5,
      actor: 'Internal Auditor / GRC Lead',
      system: 'Skanda GRC Continuous Assurance',
      action: 'Reconcile directory active user roster against approved HRMS employment records and close access provisioning ticket.',
      expectedOutput: '100% reconciliation match; closed ticket attached to monthly compliance evidence binder.',
      evidenceProduced: 'Monthly Access Reconciliation Report & Completed Ticket Audit Dossier',
      policyRequirementRef: 'ISO 27001:2022 Control A.5.18 (Access Rights Management)'
    }
  ];

  const stepsMarkdown = steps.map(s => `### Step ${s.stepNumber}: ${s.action.slice(0, 50)}...
- **Responsible Actor**: ${s.actor}
- **Target System**: ${s.system}
- **Action**: ${s.action}
- **Expected Output**: ${s.expectedOutput}
- **Evidence Produced**: \`${s.evidenceProduced}\`
- **Policy Reference**: ${s.policyRequirementRef}
`).join('\n');

  const markdown = `# ${ctx.procedureCode} — ${ctx.procedureType}

## DOCUMENT CONTROL
| Field | Value |
|-------|-------|
| Document Code | ${ctx.procedureCode} |
| Version | 1.0.0-DRAFT |
| Status | DRAFT |
| Classification | CONFIDENTIAL — INTERNAL |
| Responsible Role | ${ownerRole} |
| Effective Date | ${new Date().toISOString().split('T')[0]} |
| Target Standard | ${ctx.isoClause || 'ISO/IEC 27001:2022 Clause A.5.15'} |

## 1. OPERATIONAL PURPOSE
This standard operating procedure defines the precise step-by-step workflow for executing ${ctx.procedureType.toLowerCase()} across ${ctx.companyName} infrastructure. It enforces deterministic control execution, objective verification of results, and automatic production of audit evidence for continuous compliance.

## 2. SCOPE & APPLICABILITY
Applies to all identity credentials, system administrative actions, and access changes across ${cloud} and ${idp} environments operated by ${ctx.companyName}.

## 3. PREREQUISITES & ACCESS REQUIREMENTS
- Active administrative session on ${idp} with MFA verification.
- Approved service request ticket in Enterprise ITSM.
- Compliance verification from endpoint security agent.

## 4. STEP-BY-STEP EXECUTION PROCEDURE
${stepsMarkdown}

## 5. EXCEPTION & ESCALATION HANDLING
If any step in this procedure fails verification:
1. Halt provisioning immediately.
2. Log deficiency in Skanda GRC incident portal.
3. Escalate to ${ownerRole} within 2 hours.
4. Under no circumstances shall manual bypass credentials be created.

## 6. AUDIT EVIDENCE & RECORD RETENTION
All evidence artifacts produced during this workflow must be retained in WORM-compliant storage for a minimum of 365 calendar days in accordance with ISO 27001:2022 record-keeping requirements.`;

  const openPlaceholders = extractPlaceholders(markdown);

  const traceableStatements: TraceableStatement[] = [
    {
      statementId: `STMT-${ctx.procedureCode}-01`,
      section: 'Operational Execution',
      text: 'Mandatory manager approval ticket in ITSM prior to access entitlement provisioning.',
      sourceType: 'AUTHORITATIVE_FRAMEWORK_TEXT',
      sourceReference: 'ISO/IEC 27001:2022 Control A.5.15 & A.5.18',
      sourceVersion: 'ISO 27001:2022',
      verificationStatus: 'VERIFIED_CANONICAL',
      applicabilityRationale: 'Annex A.5.15 requires formal authorization prior to granting access to information assets.',
      statementNature: 'DIRECT_REQUIREMENT',
      confidenceScore: 1.0,
      isVerifiedByHuman: true,
      verifiedBy: 'SKANDA Canonical Ruleset'
    },
    {
      statementId: `STMT-${ctx.procedureCode}-02`,
      section: 'Session Duration Limit',
      text: 'Cloud IAM role assumption policy active with maximum 1-hour session expiration.',
      sourceType: 'AI_GENERATED_RECOMMENDATION',
      sourceReference: 'CIS Benchmark & Cloud Least Privilege Best Practice',
      verificationStatus: 'AI_RECOMMENDATION',
      applicabilityRationale: 'Industry standard for temporary privileged session duration.',
      statementNature: 'AI_SYNTHESIZED_RECOMMENDATION',
      confidenceScore: 0.90,
      isVerifiedByHuman: false
    }
  ];

  return { markdown, steps, traceableStatements, openPlaceholders };
}

// ── Parse Gemini's markdown output into structured sections ───────────────────
function parseStructuredPolicy(markdown: string, ctx: PolicyGenerationRequest) {
  const sections: Record<string, string> = {};
  const lines = markdown.split('\n');
  let currentSection = 'intro';
  let buffer: string[] = [];

  for (const line of lines) {
    const h2Match = line.match(/^##\s+(.+)/);
    const h1Match = line.match(/^#\s+(.+)/);

    if (h1Match) {
      if (buffer.length) sections[currentSection] = buffer.join('\n').trim();
      currentSection = 'title';
      buffer = [line];
    } else if (h2Match) {
      if (buffer.length) sections[currentSection] = buffer.join('\n').trim();
      currentSection = h2Match[1].toLowerCase().replace(/[^a-z0-9]+/g, '_');
      buffer = [line];
    } else {
      buffer.push(line);
    }
  }
  if (buffer.length) sections[currentSection] = buffer.join('\n').trim();

  return {
    docCode: ctx.policyCode,
    title: `${ctx.policyCode} — ${ctx.policyType}`,
    policyType: ctx.policyType,
    companyName: ctx.companyName,
    isoClause: ctx.isoClause,
    effectiveDate: ctx.effectiveDate,
    version: '1.0.0-DRAFT',
    status: 'DRAFT',
    content: markdown,
    sections,
    wordCount: markdown.split(/\s+/).length,
    characterCount: markdown.length,
  };
}

// ── Policy Generation Endpoint ────────────────────────────────────────────────
policyGenerationRouter.post('/generate-policy', async (req: Request, res: Response) => {
  try {
    const body: PolicyGenerationRequest = req.body;

    // Basic validation
    const required = ['policyType', 'policyCode', 'companyName', 'industry'];
    for (const field of required) {
      if (!body[field as keyof PolicyGenerationRequest]) {
        res.status(400).json({ success: false, error: `Missing required field: ${field}` });
        return;
      }
    }

    const tenantId = getTenantId(req);
    const actor = getActor(req);

    // Duplicate Generation / Idempotency Check (Section 6.5)
    const existingDocs = policyGovernanceEngine.getDocuments(tenantId);
    const existingDraft = existingDocs.find(
      d => d.code.toUpperCase() === body.policyCode.toUpperCase() && d.status === 'DRAFT'
    );

    if (existingDraft && !body.regenerate) {
      const openPlaceholders = extractPlaceholders(JSON.stringify(existingDraft.content));
      const quality = policyQualityEngine.evaluatePolicy(existingDraft);
      res.json({
        success: true,
        isExistingDraft: true,
        data: {
          documentId: existingDraft.id,
          docCode: existingDraft.code,
          title: existingDraft.title,
          version: existingDraft.currentVersion,
          status: existingDraft.status,
          content: existingDraft.content,
          openPlaceholders,
          qualityEvaluation: quality,
          generatedAt: existingDraft.createdAt || new Date().toISOString()
        }
      });
      return;
    }

    let rawText = '';
    let traceableStatements: TraceableStatement[] = [];
    let openPlaceholders: string[] = [];
    let modelName = 'deterministic-enterprise-stub';
    let generationSource: 'AI_GENERATED' | 'TEMPLATE_GENERATED' = 'TEMPLATE_GENERATED';
    let fallbackTriggered = false;
    let fallbackReason: string | undefined = undefined;

    // Provider execution: Live if explicitly requested and key available; otherwise deterministic template
    const isExplicitLive = body.mode === 'live' || body.mode === 'ai';
    const isTemplateMode = body.mode === 'template' || body.mode === 'stub';
    const hasLiveKey = Boolean(process.env.GEMINI_API_KEY);

    if (isExplicitLive && !hasLiveKey) {
      res.status(503).json({
        success: false,
        error: 'PROVIDER_KEY_UNCONFIGURED',
        message: 'Live AI generation unavailable: GEMINI_API_KEY is not configured in environment.',
        providerStatus: 'UNAVAILABLE',
        templateFallbackAvailable: true
      });
      return;
    }

    if (hasLiveKey && !isTemplateMode) {
      try {
        const client = getAI();
        const prompt = buildPrompt(body);
        const response = await client.models.generateContent({
          model: 'gemini-2.0-flash',
          contents: prompt,
          config: {
            temperature: 0.3,
            maxOutputTokens: 8192,
            topP: 0.9,
          },
        });
        rawText = (response.text || '').trim();
        modelName = 'gemini-2.0-flash';
        generationSource = 'AI_GENERATED';
      } catch (err: any) {
        console.warn('[policy-gen] Live LLM call failed or quota reached:', err?.message);
        // Fail-closed on live call failures: no automatic fallback to template
        res.status(503).json({
          success: false,
          error: err?.status === 429 ? 'PROVIDER_QUOTA_EXHAUSTED' : 'PROVIDER_UNAVAILABLE',
          message: `Live AI generation failed: ${err?.message || 'Upstream provider error'}.`,
          providerStatus: err?.status === 429 ? 'QUOTA_EXHAUSTED' : 'UNAVAILABLE',
          templateFallbackAvailable: true
        });
        return;
      }
    } else {
      // Deterministic template generation (explicit template mode, test stub, or offline baseline)
      const stubResult = generateDeterministicPolicy(body);
      rawText = stubResult.markdown;
      traceableStatements = stubResult.traceableStatements;
      openPlaceholders = stubResult.openPlaceholders;
      generationSource = 'TEMPLATE_GENERATED';
      modelName = 'deterministic-enterprise-template';
      if (body.fallbackReason || body.fallbackFromFailure) {
        fallbackTriggered = true;
        fallbackReason = body.fallbackReason || 'USER_CHOSE_TEMPLATE_AFTER_PROVIDER_UNAVAILABLE';
      }
    }

    if (!rawText) {
      const stubResult = generateDeterministicPolicy(body);
      rawText = stubResult.markdown;
      traceableStatements = stubResult.traceableStatements;
      openPlaceholders = stubResult.openPlaceholders;
      generationSource = 'TEMPLATE_GENERATED';
      modelName = 'deterministic-enterprise-template';
    } else if (openPlaceholders.length === 0) {
      openPlaceholders = extractPlaceholders(rawText);
    }

    const parsed = parseStructuredPolicy(rawText, body);

    // Register into PolicyGovernanceEngine Document Register as DRAFT (Section 6.6 & 8.1)
    const doc = policyGovernanceEngine.createDocument({
      tenantId,
      code: body.policyCode,
      title: `${body.policyCode} — ${body.policyType}`,
      type: 'POLICY',
      departmentId: (body.departments && body.departments[0])
        ? `DEP-${body.departments[0].replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6)}`
        : 'DEP-SEC',
      departmentName: (body.departments && body.departments[0]) || 'Information Security & Compliance',
      processId: 'PROC-GOV-01',
      processName: `${body.policyType} Governance`,
      frameworkCodes: [body.isoClause ? (body.isoClause.includes('ISO') ? 'ISO_27001_2022' : body.isoClause) : 'ISO_27001_2022'],
      ownerEmail: body.cisoName ? 'ciso@enterprise.internal' : actor.email,
      ownerRole: 'CISO',
      authorEmail: actor.email,
      authorRole: actor.role,
      reviewCadence: (body.reviewCycle?.toUpperCase() === 'QUARTERLY' ? 'QUARTERLY' : 'ANNUAL') as any,
      mandatoryAcknowledgement: true,
      linkedControlCodes: ['A.5.15', 'A.5.18', 'A.8.5', 'A.8.8'],
      content: {
        purpose: parsed.sections['1_purpose'] || parsed.sections['purpose'] || 'Purpose statement for ' + body.policyType,
        scope: parsed.sections['2_scope'] || parsed.sections['scope'] || 'Scope statement for ' + body.companyName,
        policyStatement: parsed.sections['4_policy_statement'] || parsed.sections['policy_statement'] || 'Mandatory policy statement',
        definitions: {},
        rolesAndResponsibilities: [
          { role: 'CISO', mandate: 'Governance, review, and approval coordination', r: false, a: true, c: true, i: false },
          { role: 'IT Operations', mandate: 'Control enforcement and automated telemetry integration', r: true, a: false, c: true, i: false },
          { role: 'All Staff', mandate: 'Adherence to policy requirements and acceptable use', r: true, a: false, c: false, i: true }
        ],
        mandatoryRequirements: [
          'All employees and contractors shall complete annual security awareness training.',
          'Privileged access credentials shall be governed by hardware MFA tokens with quarterly review.',
          'Security telemetry and access logs shall be retained with tamper-evident chain of custody.'
        ],
        requirementsOrSteps: [
          {
            stepNumber: 1,
            actor: 'Identity Operations Lead',
            system: body.identityProvider || 'Microsoft Entra ID',
            action: 'Enforce MFA and conditional access policies for all corporate user accounts.',
            expectedOutput: 'MFA Conditional Access Enforced',
            evidenceProduced: 'IdP Conditional Access Log'
          }
        ],
        rawMarkdown: rawText
      } as any
    });

    const qualityEvaluation = policyQualityEngine.evaluatePolicy(doc);

    res.json({
      success: true,
      data: {
        documentId: doc.id,
        docCode: doc.code,
        title: doc.title,
        version: doc.currentVersion,
        status: doc.status,
        generationSource,
        provider: generationSource === 'AI_GENERATED' ? 'google' : 'deterministic-engine',
        model: modelName,
        generationMode: generationSource === 'AI_GENERATED' ? 'AI_GENERATED' : 'TEMPLATE',
        generationStatus: 'COMPLETED',
        fallbackTriggered,
        fallbackReason,
        parsed,
        raw: rawText,
        traceableStatements,
        openPlaceholders,
        qualityEvaluation,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('[policy-gen] Error', { errorType: err?.name, message: err?.message });
    res.status(500).json({
      success: false,
      error: err.message || 'Policy generation failed.',
    });
  }
});

// ── Procedure Generation Endpoint ─────────────────────────────────────────────
policyGenerationRouter.post('/generate-procedure', async (req: Request, res: Response) => {
  try {
    const body: ProcedureGenerationRequest = req.body;

    const required = ['procedureType', 'procedureCode', 'companyName'];
    for (const field of required) {
      if (!body[field as keyof ProcedureGenerationRequest]) {
        res.status(400).json({ success: false, error: `Missing required field: ${field}` });
        return;
      }
    }

    const tenantId = getTenantId(req);
    const actor = getActor(req);

    // Duplicate Generation / Idempotency Check
    const existingDocs = policyGovernanceEngine.getDocuments(tenantId);
    const existingDraft = existingDocs.find(
      d => d.code.toUpperCase() === body.procedureCode.toUpperCase() && d.status === 'DRAFT'
    );

    if (existingDraft && !body.regenerate) {
      const openPlaceholders = extractPlaceholders(JSON.stringify(existingDraft.content));
      const quality = policyQualityEngine.evaluatePolicy(existingDraft);
      res.json({
        success: true,
        isExistingDraft: true,
        data: {
          documentId: existingDraft.id,
          docCode: existingDraft.code,
          title: existingDraft.title,
          version: existingDraft.currentVersion,
          status: existingDraft.status,
          content: existingDraft.content,
          openPlaceholders,
          qualityEvaluation: quality,
          generatedAt: existingDraft.createdAt || new Date().toISOString()
        }
      });
      return;
    }

    const result = generateDeterministicProcedure(body);

    // Register into PolicyGovernanceEngine as DRAFT Procedure
    const doc = policyGovernanceEngine.createDocument({
      tenantId,
      code: body.procedureCode,
      title: `${body.procedureCode} — ${body.procedureType}`,
      type: 'PROCEDURE',
      departmentId: (body.departments && body.departments[0])
        ? `DEP-${body.departments[0].replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6)}`
        : 'DEP-OPS',
      departmentName: (body.departments && body.departments[0]) || 'IT & Security Operations',
      processId: 'PROC-SOP-01',
      processName: `${body.procedureType} Execution`,
      frameworkCodes: [body.isoClause ? (body.isoClause.includes('ISO') ? 'ISO_27001_2022' : body.isoClause) : 'ISO_27001_2022'],
      ownerEmail: actor.email,
      ownerRole: body.ownerRole || 'IAM Operations Lead',
      authorEmail: actor.email,
      authorRole: body.authorRole || actor.role,
      reviewCadence: 'ANNUAL',
      mandatoryAcknowledgement: false,
      linkedControlCodes: ['A.5.15', 'A.5.18', 'A.8.5'],
      content: {
        purpose: `Operational workflow for ${body.procedureType} at ${body.companyName}.`,
        scope: `All production systems, identity directories, and computing infrastructure.`,
        requirementsOrSteps: result.steps as any,
        rawMarkdown: result.markdown
      } as any
    });

    const qualityEvaluation = policyQualityEngine.evaluatePolicy(doc);

    // Link Procedure to Parent Policy if specified (WS-04 / WS-05)
    let linkedPolicyInfo: { policyId: string; policyCode: string; policyVersion: string; policyHash: string } | undefined;
    if (body.policyDocId || body.policyCode) {
      const parentPolicy = body.policyDocId
        ? policyGovernanceEngine.getDocument(body.policyDocId, tenantId)
        : policyGovernanceEngine.getDocuments(tenantId).find(d => d.code.toUpperCase() === String(body.policyCode).toUpperCase());
      if (parentPolicy) {
        linkedPolicyInfo = {
          policyId: parentPolicy.id,
          policyCode: parentPolicy.code,
          policyVersion: parentPolicy.currentVersion,
          policyHash: parentPolicy.sha256Digest
        };
        policyGovernanceEngine.linkProcedureToPolicy({
          tenantId,
          policyId: parentPolicy.id,
          procedureId: doc.id,
          createdBy: actor.email,
          relationshipType: 'IMPLEMENTS_POLICY'
        });
      }
    }

    res.json({
      success: true,
      data: {
        documentId: doc.id,
        docCode: doc.code,
        title: doc.title,
        version: doc.currentVersion,
        status: doc.status,
        steps: result.steps,
        raw: result.markdown,
        traceableStatements: result.traceableStatements,
        openPlaceholders: result.openPlaceholders,
        qualityEvaluation,
        generatedAt: new Date().toISOString(),
        generationSource: 'TEMPLATE_GENERATED',
        provider: 'deterministic-engine',
        model: 'deterministic-enterprise-template',
        generationMode: 'TEMPLATE',
        generationStatus: 'COMPLETED',
        fallbackTriggered: false,
        linkedPolicy: linkedPolicyInfo,
      }
    });
  } catch (err: any) {
    console.error('[procedure-gen] Error', { errorType: err?.name, message: err?.message });
    res.status(500).json({
      success: false,
      error: err.message || 'Procedure generation failed.',
    });
  }
});

// ── List available policy templates ──────────────────────────────────────────
policyGenerationRouter.get('/policy-templates', (_req: Request, res: Response) => {
  res.json({ success: true, data: POLICY_TEMPLATES });
});

// ── Build the Gemini prompt ───────────────────────────────────────────────────
function buildPrompt(ctx: PolicyGenerationRequest): string {
  const depts = ctx.departments?.length
    ? ctx.departments.join(', ')
    : 'Information Technology, Human Resources, Finance, Legal & Compliance, Operations';

  const dataClasses = ctx.dataClassifications?.length
    ? ctx.dataClassifications.join(', ')
    : 'Public, Internal, Confidential, Restricted / PII';

  return `You are a Principal ISO/IEC 27001:2022 Lead Auditor and Enterprise GRC Documentation Specialist. 
Generate a COMPLETE, DETAILED, PRODUCTION-GRADE enterprise policy document based on the organizational context below.

IMPORTANT RULES:
- Every section must contain real, substantive content — no mock text.
- If organizational facts are unknown, insert NEEDS_CLIENT_INPUT_<FIELD> placeholders rather than inventing facts.
- Write as if this document will be submitted to a BSI certification body for Stage 1 audit review.
- Use the exact company name, tools, departments, and context provided.
- Base all controls and requirements on the actual ISO standard cited.

ORGANIZATIONAL CONTEXT:
Company Name:         ${ctx.companyName}
Industry:             ${ctx.industry}
Country/Jurisdiction: ${ctx.country || 'Singapore'}
Employee Count:       ${ctx.employeeCount || 'N/A'}
Certification Target: ${ctx.certificationTarget || 'ISO/IEC 27001:2022'}
Departments:          ${depts}
Data Classifications: ${dataClasses}

TECHNOLOGY STACK:
Cloud Provider:       ${ctx.cloudProvider || 'AWS'}
Identity Provider:    ${ctx.identityProvider || 'Microsoft Entra ID (Azure AD)'}
MDM Platform:         ${ctx.mdmProvider || 'Microsoft Intune'}
Vulnerability Tools:  ${ctx.vulnerabilityTool || 'Snyk & Trivy'}
Source Control:       ${ctx.scmProvider || 'GitHub Enterprise'}

DOCUMENT METADATA:
Policy Code:          ${ctx.policyCode}
Policy Type:          ${ctx.policyType}
ISO/Standard Clause:  ${ctx.isoClause || 'ISO/IEC 27001:2022'}
CISO / Policy Owner:  ${ctx.cisoName || 'Chief Information Security Officer'}
CEO / Approver:       ${ctx.ceoName || 'Chief Executive Officer'}
Effective Date:       ${ctx.effectiveDate || new Date().toISOString().split('T')[0]}
Review Cycle:         ${ctx.reviewCycle || 'Annual'}
${ctx.additionalContext ? `\nAdditional Context:\n${ctx.additionalContext}` : ''}

REQUIRED DOCUMENT STRUCTURE (produce ALL sections):
# ${ctx.policyCode} — ${ctx.policyType}
## DOCUMENT CONTROL
## REVISION HISTORY
## 1. PURPOSE
## 2. SCOPE
## 3. DEFINITIONS AND ABBREVIATIONS
## 4. POLICY STATEMENT
## 5. ROLES AND RESPONSIBILITIES (RACI MATRIX)
## 6. IMPLEMENTATION REQUIREMENTS
## 7. CONTROLS MAPPING
## 8. COMPLIANCE MONITORING AND MEASUREMENT
## 9. EXCEPTIONS AND WAIVERS
## 10. VIOLATIONS AND DISCIPLINARY PROCEDURE
## 11. RELATED DOCUMENTS AND REFERENCES
## 12. REVIEW AND UPDATE PROCESS
## APPENDIX A: QUICK REFERENCE CHECKLIST
## APPENDIX B: EVIDENCE REQUIREMENTS FOR STAGE 2 AUDIT`;
}

// ── Policy template catalogue ─────────────────────────────────────────────────
export const POLICY_TEMPLATES = [
  {
    code: 'POL-ISMS-01',
    title: 'Information Security Policy',
    category: 'Governance',
    isoClause: 'ISO 27001:2022 Clause 5.1 & 5.2',
    level: 'Level 1 — Governance',
    isMandatory: true,
    summary: 'Top-level management directive establishing ISMS scope, objectives, and executive commitment.',
    estimatedPages: 12,
  },
  {
    code: 'POL-ACC-02',
    title: 'Access Control Policy',
    category: 'Identity & Access',
    isoClause: 'ISO 27001:2022 Annex A 5.15, 5.16, 5.17, 5.18',
    level: 'Level 2 — Topic-Specific',
    isMandatory: true,
    summary: 'Governs logical access to systems, data, and networks including identity lifecycle management.',
    estimatedPages: 16,
  },
  {
    code: 'POL-CRY-03',
    title: 'Cryptography & Key Management Policy',
    category: 'Technical Controls',
    isoClause: 'ISO 27001:2022 Annex A 8.24',
    level: 'Level 2 — Topic-Specific',
    isMandatory: true,
    summary: 'Mandates use of approved cryptographic algorithms, key lifecycle, and certificate management.',
    estimatedPages: 14,
  },
  {
    code: 'POL-VUL-04',
    title: 'Vulnerability Management Policy',
    category: 'Technical Controls',
    isoClause: 'ISO 27001:2022 Annex A 8.8',
    level: 'Level 2 — Topic-Specific',
    isMandatory: true,
    summary: 'Scanning schedules, vulnerability assessment, patch management SLAs, and zero-day response.',
    estimatedPages: 15,
  },
  {
    code: 'SOP-INC-05',
    title: 'Incident Management & Response Procedure',
    category: 'Incident Response',
    isoClause: 'ISO 27001:2022 Annex A 5.24 — 5.28',
    level: 'Level 3 — Procedure',
    isMandatory: true,
    summary: 'Triage, containment, eradication, recovery, and post-incident review with SLA obligations.',
    estimatedPages: 20,
  },
  {
    code: 'SOP-BCP-06',
    title: 'Business Continuity & Disaster Recovery Procedure',
    category: 'Operations',
    isoClause: 'ISO 27001:2022 Annex A 5.29, 5.30',
    level: 'Level 3 — Procedure',
    isMandatory: true,
    summary: 'RTO/RPO targets, BIA methodology, DR failover runbooks, and test schedules.',
    estimatedPages: 22,
  },
  {
    code: 'POL-HRM-07',
    title: 'Human Resource Security Policy',
    category: 'People',
    isoClause: 'ISO 27001:2022 Annex A 6.1 — 6.8',
    level: 'Level 2 — Topic-Specific',
    isMandatory: true,
    summary: 'Pre-employment screening, security awareness, disciplinary process, and offboarding procedures.',
    estimatedPages: 14,
  },
  {
    code: 'POL-PHY-08',
    title: 'Physical & Environmental Security Policy',
    category: 'Physical',
    isoClause: 'ISO 27001:2022 Annex A 7.1 — 7.14',
    level: 'Level 2 — Topic-Specific',
    isMandatory: true,
    summary: 'Secure areas, physical access controls, equipment protection, and clear desk/screen requirements.',
    estimatedPages: 13,
  },
  {
    code: 'POL-SUP-09',
    title: 'Supplier & Third-Party Security Policy',
    category: 'Third Party',
    isoClause: 'ISO 27001:2022 Annex A 5.19 — 5.23',
    level: 'Level 2 — Topic-Specific',
    isMandatory: true,
    summary: 'Vendor risk assessment, contractual security requirements, and ongoing supplier monitoring.',
    estimatedPages: 15,
  },
  {
    code: 'POL-DEV-10',
    title: 'Secure Development & SDLC Policy',
    category: 'Technical Controls',
    isoClause: 'ISO 27001:2022 Annex A 8.25 — 8.31',
    level: 'Level 2 — Topic-Specific',
    isMandatory: false,
    summary: 'Secure coding standards, SAST/DAST pipeline gates, code review, and change management.',
    estimatedPages: 18,
  },
  {
    code: 'POL-CLS-11',
    title: 'Data Classification & Handling Policy',
    category: 'Data Protection',
    isoClause: 'ISO 27001:2022 Annex A 5.12 — 5.14',
    level: 'Level 2 — Topic-Specific',
    isMandatory: true,
    summary: 'Four-tier classification schema, labelling, handling requirements, and retention schedule.',
    estimatedPages: 14,
  },
  {
    code: 'POL-AUP-12',
    title: 'Acceptable Use Policy',
    category: 'Governance',
    isoClause: 'ISO 27001:2022 Annex A 5.10',
    level: 'Level 2 — Topic-Specific',
    isMandatory: true,
    summary: 'Permitted and prohibited use of company assets, systems, network, and data by all staff.',
    estimatedPages: 10,
  },
  {
    code: 'SOP-CHG-13',
    title: 'Change Management Procedure',
    category: 'Operations',
    isoClause: 'ISO 27001:2022 Annex A 8.32',
    level: 'Level 3 — Procedure',
    isMandatory: false,
    summary: 'RFC lifecycle, CAB governance, emergency change process, and rollback procedures.',
    estimatedPages: 16,
  },
  {
    code: 'SOP-AUD-14',
    title: 'Internal Audit Procedure',
    category: 'Audit & Assurance',
    isoClause: 'ISO 27001:2022 Clause 9.2',
    level: 'Level 3 — Procedure',
    isMandatory: true,
    summary: 'Annual audit programme, fieldwork methodology, sampling, finding classification, and closure.',
    estimatedPages: 15,
  },
  {
    code: 'REG-RSK-15',
    title: 'Risk Assessment & Treatment Register',
    category: 'Risk Management',
    isoClause: 'ISO 27001:2022 Clause 6.1.2 & 6.1.3',
    level: 'Level 4 — Register',
    isMandatory: true,
    summary: 'Formal risk register with asset-threat-vulnerability-likelihood-impact-treatment records.',
    estimatedPages: 8,
  },
];
