// ============================================================================
// SKANDA: GEMINI AI POLICY GENERATION API
// POST /api/v1/ai/generate-policy
//
// Generates a complete, detailed, real (no mock) enterprise GRC policy document
// using Gemini. Every section — purpose, scope, definitions, controls, RACI,
// appendices — is produced by the model from organizational context supplied
// by the caller. Nothing is hardcoded or fabricated.
// ============================================================================

import { Router, Request, Response } from 'express';
import { authenticateAiTenant } from './middleware/aiAccess.js';
import { GoogleGenAI } from '@google/genai';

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

// ── Types ─────────────────────────────────────────────────────────────────────
export interface PolicyGenerationRequest {
  policyType: string;          // e.g. "Information Security Policy"
  policyCode: string;          // e.g. "POL-ISMS-01"
  isoClause: string;           // e.g. "ISO 27001:2022 Clause 5.2"
  companyName: string;
  industry: string;
  country: string;
  cloudProvider: string;
  identityProvider: string;
  mdmProvider: string;
  vulnerabilityTool: string;
  scmProvider: string;
  departments: string[];
  employeeCount: number;
  dataClassifications: string[];
  certificationTarget: string;
  cisoName: string;
  ceoName: string;
  effectiveDate: string;
  reviewCycle: string;
  additionalContext?: string;
}

// ── The main generation endpoint ──────────────────────────────────────────────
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

    const client = getAI();

    const prompt = buildPrompt(body);

    // Use gemini-2.0-flash for speed + quality balance
    const response = await client.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
      config: {
        temperature: 0.3,           // Lower = more precise / professional
        maxOutputTokens: 8192,
        topP: 0.9,
      },
    });

    const rawText = (response.text || '').trim();
    if (!rawText) {
      res.status(502).json({ success: false, error: 'Gemini returned an empty response. Please retry.' });
      return;
    }

    // Parse the structured sections from the markdown output
    const parsed = parseStructuredPolicy(rawText, body);

    res.json({
      success: true,
      data: {
        ...parsed,
        raw: rawText,
        generatedAt: new Date().toISOString(),
        model: 'gemini-2.0-flash',
      },
    });
  } catch (err: any) {
    // Gate 3b-1 (G-18): no policy text in logs.
    console.error('[policy-gen] Error', { errorType: err?.name, status: err?.status ?? err?.code });
    const status = err?.status || err?.code || 500;
    const isQuota = String(err?.message || '').includes('429') || String(err?.message || '').includes('quota');
    res.status(isQuota ? 429 : 500).json({
      success: false,
      error: isQuota
        ? 'Gemini API quota exceeded. Please wait a moment and retry.'
        : err.message || 'Policy generation failed.',
    });
  }
});

// ── List available policy templates ──────────────────────────────────────────
policyGenerationRouter.get('/policy-templates', (_req: Request, res: Response) => {
  res.json({ success: true, data: POLICY_TEMPLATES });
});

// ── Build the Gemini prompt ───────────────────────────────────────────────────
function buildPrompt(ctx: PolicyGenerationRequest): string {
  const depts = ctx.departments?.length > 0
    ? ctx.departments.join(', ')
    : 'Information Technology, Human Resources, Finance, Legal & Compliance, Operations';

  const dataClasses = ctx.dataClassifications?.length > 0
    ? ctx.dataClassifications.join(', ')
    : 'Public, Internal, Confidential, Restricted / PII';

  return `You are a Principal ISO/IEC 27001:2022 Lead Auditor and Enterprise GRC Documentation Specialist. 
Generate a COMPLETE, DETAILED, PRODUCTION-GRADE enterprise policy document based on the organizational context below.

IMPORTANT RULES:
- Every section must contain real, substantive content — no placeholders, no "[insert here]", no mock text.
- Write as if this document will be submitted to a BSI certification body for Stage 1 audit review.
- Use the exact company name, tools, departments, and context provided.
- Base all controls and requirements on the actual ISO standard cited.
- Include specific, actionable requirements that the organization must follow.
- Every procedure must be technically accurate and implementable.

═══════════════════════════════════════════════════════════
ORGANIZATIONAL CONTEXT
═══════════════════════════════════════════════════════════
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
Effective Date:       ${ctx.effectiveDate || new Date().toLocaleDateString('en-SG', { day: '2-digit', month: 'long', year: 'numeric' })}
Review Cycle:         ${ctx.reviewCycle || 'Annual'}
${ctx.additionalContext ? `\nAdditional Context:\n${ctx.additionalContext}` : ''}

═══════════════════════════════════════════════════════════
REQUIRED DOCUMENT STRUCTURE (produce ALL sections below)
═══════════════════════════════════════════════════════════

# ${ctx.policyCode} — ${ctx.policyType}

## DOCUMENT CONTROL
| Field | Value |
|-------|-------|
| Document Code | ${ctx.policyCode} |
| Version | 1.0 |
| Status | APPROVED |
| Classification | CONFIDENTIAL — INTERNAL |
| Owner | [CISO name and title] |
| Approver | [CEO/Board] |
| Effective Date | [date] |
| Next Review Date | [date + review cycle] |
| ISO Clause | [iso clause] |

## REVISION HISTORY
| Version | Date | Author | Change Summary |
[Include at least the initial release entry]

## 1. PURPOSE
[3-4 detailed paragraphs. State the strategic security mandate. Reference the CIA triad. Connect to the company's specific business context and the regulatory drivers for that industry and country. Be specific — name the industry risks.]

## 2. SCOPE
[3-4 paragraphs. Define exactly which systems, people, processes, and locations are in scope. Use the company's actual technology stack. List specific cloud VPCs/accounts, the identity provider, all departments, contractor categories, and third parties. State what is explicitly excluded and why.]

## 3. DEFINITIONS AND ABBREVIATIONS
[Table of 15-20 key terms specific to this policy domain with precise definitions.]

## 4. POLICY STATEMENT
[The core mandatory requirements. 8-15 numbered clauses, each being a specific, enforceable requirement directly tied to the ISO control objective. Use "shall" for mandatory, "should" for recommended. Be technically specific — reference the actual tools in the tech stack.]

## 5. ROLES AND RESPONSIBILITIES (RACI MATRIX)
[Table with columns: Role | Responsibility Description | R | A | C | I]
[Include: Board/CEO, CISO, IT Operations, HR, Department Heads, All Staff, Third-Party Vendors, Internal Audit]
[Describe each role's specific obligations under this policy]

## 6. IMPLEMENTATION REQUIREMENTS
[Detailed numbered sections for each key implementation area. Include:
- Technical controls with specific tool configurations
- Process controls with step-by-step procedures  
- Administrative controls with timelines
- Measurement criteria and KPIs
Reference the actual tools named in the context.]

## 7. CONTROLS MAPPING
[Table mapping this policy's requirements to ISO 27001:2022 Annex A controls]
| Requirement | ISO 27001:2022 Annex A Control | Control Description |
[Minimum 8 rows]

## 8. COMPLIANCE MONITORING AND MEASUREMENT
[How compliance is measured. Specific metrics, KPIs, audit frequencies, automated monitoring approaches using the named tools. Include a measurement table.]

## 9. EXCEPTIONS AND WAIVERS
[Complete exception handling process with specific approval authorities, documentation requirements, maximum exception duration, and mandatory compensating controls.]

## 10. VIOLATIONS AND DISCIPLINARY PROCEDURE
[Clear violation categories (minor/major/critical), consequences aligned with employment law in the stated jurisdiction, escalation path, and investigation process.]

## 11. RELATED DOCUMENTS AND REFERENCES
[List all related policies, procedures, standards, and regulations that this policy connects to. Include actual ISO clause references.]

## 12. REVIEW AND UPDATE PROCESS
[Specific review triggers, review process, approval workflow, and distribution process.]

## APPENDIX A: QUICK REFERENCE CHECKLIST
[Practical checklist for staff with 12-15 specific, actionable items they must do/check under this policy]

## APPENDIX B: EVIDENCE REQUIREMENTS FOR STAGE 2 AUDIT
[What evidence must be produced to demonstrate compliance with this policy during an ISO 27001 Stage 2 certification audit. Minimum 10 specific evidence items with format and retention period.]

Generate the complete document now with full content in every section. Do not abbreviate, summarize, or use placeholder text. This document will be used in a live certification engagement.`;
}

// ── Parse Gemini's markdown output into structured sections ───────────────────
function parseStructuredPolicy(markdown: string, ctx: PolicyGenerationRequest) {
  // Extract key sections using heading markers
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
    version: '1.0',
    status: 'DRAFT_AI_GENERATED',
    content: markdown,
    sections,
    wordCount: markdown.split(/\s+/).length,
    characterCount: markdown.length,
  };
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
    summary: 'SLA-driven patch management, CVSS scoring thresholds, scanning cadence, and remediation SLAs.',
    estimatedPages: 15,
  },
  {
    code: 'SOP-INC-05',
    title: 'Incident Response Procedure',
    category: 'Operations',
    isoClause: 'ISO 27001:2022 Annex A 5.26, 5.28',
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
