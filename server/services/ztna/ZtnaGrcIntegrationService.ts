// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: GRC EVIDENCE INTEGRATION SERVICE
// Path: server/services/ztna/ZtnaGrcIntegrationService.ts
//
// ZTNA-010: the previous implementation returned hard-coded "100% compliant"
// percentages and narrative claims ("100% of connector tunnels use mTLS").
// This version reports ONLY counts observed in tenant data, labels every control
// mapping as an EXAMPLE to be verified against the licensed standard text, and
// never computes a compliance percentage. Control effectiveness is NOT_ASSESSED
// until stated criteria exist (Tier P2 item 14).
// ============================================================================

import crypto from 'crypto';
import { lifecycleStatus } from './ZtnaPolicyEngine.js';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';

export interface ZtnaEvidenceObservation {
  controlCode: string;
  controlTitle: string;
  mappingStatus: 'EXAMPLE_MAPPING_UNVERIFIED';
  observation: string;
  dataPoints: Record<string, number | null>;
  effectivenessStatus: 'NOT_ASSESSED';
}

export interface ZtnaComplianceFrameworkSummary {
  frameworkCode: string;
  frameworkName: string;
  mappedControlsCount: number;
  effectiveControlsCount: null;
  compliancePercentage: null;
  disclaimer: string;
  evidenceItems: ZtnaEvidenceObservation[];
  generatedAt: string;
}

export class ZtnaGrcIntegrationService {
  private static instance: ZtnaGrcIntegrationService;

  private constructor() {}

  public static getInstance(): ZtnaGrcIntegrationService {
    if (!ZtnaGrcIntegrationService.instance) {
      ZtnaGrcIntegrationService.instance = new ZtnaGrcIntegrationService();
    }
    return ZtnaGrcIntegrationService.instance;
  }

  private observe(tenantId: string) {
    const kpis = ztnaRepository.getOverviewKpis(tenantId);
    const policies = ztnaRepository.getPolicies(tenantId);
    const identities = ztnaRepository.getIdentityLinks(tenantId);
    const decisions = ztnaRepository.getDecisions(tenantId, 500);
    const events = ztnaRepository.getSecurityEvents(tenantId, 500);
    const actions = ztnaRepository.getEnforcementActions(tenantId, { limit: 5000 });
    return {
      kpis,
      publishedPolicies: policies.filter(p => !!p.enforcedVersion && lifecycleStatus(p) !== 'RETIRED').length,
      identities: identities.length,
      identitiesWithMfa: identities.filter(i => i.mfaEnrolled).length,
      decisionsRecorded: decisions.length,
      denyDecisions: decisions.filter(d => d.decision === 'DENY').length,
      signedEvents: events.filter(e => e.signatureVerified).length,
      enforcementConfirmed: actions.filter(a => a.status === 'ENFORCEMENT_CONFIRMED').length,
      enforcementFailedOrUnsupported: actions.filter(a => a.status === 'ENFORCEMENT_FAILED' || a.status === 'ENFORCEMENT_UNSUPPORTED').length,
      accessRequests: ztnaRepository.getAccessRequests(tenantId).length,
    };
  }

  public getFrameworkMappings(tenantId: string): ZtnaComplianceFrameworkSummary[] {
    const o = this.observe(tenantId);
    const now = new Date().toISOString();
    const item = (controlCode: string, controlTitle: string, observation: string, dataPoints: Record<string, number | null>): ZtnaEvidenceObservation => ({
      controlCode, controlTitle, mappingStatus: 'EXAMPLE_MAPPING_UNVERIFIED', observation, dataPoints, effectivenessStatus: 'NOT_ASSESSED',
    });
    const iso: ZtnaEvidenceObservation[] = [
      item('A.5.15', 'Access control', 'Published ZTNA policies and recorded PDP decisions.', { publishedPolicies: o.publishedPolicies, decisionsRecorded: o.decisionsRecorded, denyDecisions: o.denyDecisions }),
      item('A.5.16', 'Identity management', 'Identities linked to the ZTNA directory.', { identities: o.identities }),
      item('A.8.5', 'Secure authentication', 'Identities with MFA enrolment recorded (enrolment, not per-session verification).', { identitiesWithMfa: o.identitiesWithMfa, identities: o.identities }),
      item('A.5.18', 'Access rights', 'JIT access requests and revocation enforcement outcomes.', { accessRequests: o.accessRequests, enforcementConfirmed: o.enforcementConfirmed, enforcementFailedOrUnsupported: o.enforcementFailedOrUnsupported }),
      item('A.8.16', 'Monitoring activities', 'Signed security events ingested.', { signedEvents: o.signedEvents }),
    ];
    const disclaimer = 'Control mappings are examples and must be verified against the licensed standard text. ' +
      'No compliance percentage or effectiveness rating is computed: maturity or tool coverage is not compliance.';
    return [{
      frameworkCode: 'ISO_27001_2022',
      frameworkName: 'ISO/IEC 27001:2022 Annex A (example mapping)',
      mappedControlsCount: iso.length,
      effectiveControlsCount: null,
      compliancePercentage: null,
      disclaimer,
      evidenceItems: iso,
      generatedAt: now,
    }];
  }

  public generateComplianceAuditPackage(tenantId: string, framework: string): {
    packageId: string;
    tenantId: string;
    framework: string;
    generatedAt: string;
    integritySha256: string;
    recordCount: number;
    summary: string;
    content: ZtnaComplianceFrameworkSummary;
  } {
    const mappings = this.getFrameworkMappings(tenantId);
    const selected = mappings.find(m => m.frameworkCode === framework);
    if (!selected) {
      throw Object.assign(new Error(`Framework '${framework}' has no ZTNA evidence mapping`), { code: 'NOT_FOUND' });
    }
    const now = new Date().toISOString();
    const hash = crypto.createHash('sha256').update(JSON.stringify({ tenantId, selected, generatedAt: now })).digest('hex');
    return {
      packageId: `ztna-evidence-${crypto.randomUUID()}`,
      tenantId,
      framework: selected.frameworkName,
      generatedAt: now,
      integritySha256: hash,
      recordCount: selected.evidenceItems.length,
      summary: 'SHA-256 digest of the evidence snapshot content. This is an integrity digest, not WORM storage or a compliance attestation.',
      content: selected,
    };
  }
}

export const ztnaGrcIntegrationService = ZtnaGrcIntegrationService.getInstance();
