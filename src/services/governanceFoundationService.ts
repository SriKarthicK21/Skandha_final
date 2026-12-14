// ============================================================================
// SKANDA ENTERPRISE GRC: GOVERNANCE FOUNDATION CLIENT SERVICE
// Path: src/services/governanceFoundationService.ts
//
// Communicates with /api/v1/governance-foundation to provide:
// 1. Authoritative SoA Baseline Publishing, Freezing & Dynamic Diffing
// 2. Dual-Custody Exclusion Requests & Sign-offs
// 3. Clause 10 Closed-Loop CAPA & Root Cause Analysis
// 4. Clause 9.3 Management Review Meeting Lifecycle & Cryptographic Sealing
// ============================================================================

import { ControlItem } from '../types';

export interface SoABaselineSummary {
  id: string;
  tenantId: string;
  versionLabel: string;
  title: string;
  canonicalSha256: string;
  publishedBy: string;
  approverCiso?: string;
  approverLegal?: string;
  approvalStatus: 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'FROZEN' | 'SUPERSEDED';
  totalControls: number;
  includedControlsCount: number;
  excludedControlsCount: number;
  changeSummary?: string;
  frozenAt?: string;
  createdAt: string;
}

export interface SoADiffResult {
  controlCode: string;
  title: string;
  theme: string;
  changeType: 'STATUS_CHANGED' | 'JUSTIFICATION_CHANGED' | 'RISK_MAPPING_CHANGED' | 'EVIDENCE_MAPPING_CHANGED' | 'ADDED' | 'REMOVED' | 'UNCHANGED';
  baseApplicable?: boolean;
  targetApplicable?: boolean;
  baseStatus?: string;
  targetStatus?: string;
  baseJustification?: string;
  targetJustification?: string;
  differences: string[];
}

export interface MRMRecordDTO {
  id: string;
  tenantId: string;
  meetingTitle: string;
  meetingDate: string;
  chairPerson: string;
  status: 'Scheduled' | 'In Session' | 'Minutes Approved' | 'Signed Off';
  attendees: Array<{ name: string; role: string; department: string; attended: boolean }>;
  agendaItems: any[];
  decisionsAndImprovements?: string;
  resourceNeedsAllocated?: string;
  conclusions?: string;
  signoffTimestamp?: string;
  signoffSignatory?: string;
  signoffHash?: string;
  quorumMet: boolean;
  liveMetricsSnapshot: any;
  createdAt: string;
}

const BASE_URL = '/api/v1/governance-foundation';

export const governanceFoundationService = {
  // --------------------------------------------------------------------------
  // 1. SoA Baselines & Dynamic Diff
  // --------------------------------------------------------------------------
  async publishBaseline(params: {
    tenantId: string;
    versionLabel: string;
    title: string;
    changeSummary?: string;
    publishedBy: string;
    controls: ControlItem[];
  }): Promise<{ success: boolean; data?: SoABaselineSummary; canonicalHash?: string; error?: string }> {
    try {
      const payloadControls = params.controls.map(c => ({
        controlCode: c.controlCode,
        title: c.title,
        theme: c.category as any,
        applicable: c.applicable,
        justification: c.justification || '',
        implementationStatus: c.implementationStatus,
        linkedRiskIds: c.mappedRiskCodes || [],
        linkedEvidenceIds: c.mappedEvidenceIds || [],
        exclusionRationaleType: (c as any).exclusionRationaleType || 'STATUTORY_EXEMPTION'
      }));

      const res = await fetch(`${BASE_URL}/soa/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': params.tenantId
        },
        body: JSON.stringify({
          versionLabel: params.versionLabel,
          title: params.title,
          changeSummary: params.changeSummary,
          publishedBy: params.publishedBy,
          controls: payloadControls
        })
      });

      const json = await res.json();
      return json;
    } catch (err: any) {
      console.error('[GovernanceFoundationService] Error publishing baseline:', err);
      return { success: false, error: err.message };
    }
  },

  async getBaselines(tenantId: string): Promise<SoABaselineSummary[]> {
    try {
      const res = await fetch(`${BASE_URL}/soa/baselines`, {
        headers: { 'x-tenant-id': tenantId }
      });
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.error('[GovernanceFoundationService] Error fetching baselines:', err);
      return [];
    }
  },

  async computeDiff(params: {
    tenantId: string;
    baseBaselineId?: string;
    targetBaselineId?: string;
    baseControls?: any[];
    targetControls?: any[];
  }): Promise<SoADiffResult[]> {
    try {
      const res = await fetch(`${BASE_URL}/soa/diff`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': params.tenantId
        },
        body: JSON.stringify(params)
      });
      const json = await res.json();
      return json.differences || [];
    } catch (err) {
      console.error('[GovernanceFoundationService] Error computing diff:', err);
      return [];
    }
  },

  async verifyBaselineIntegrity(tenantId: string, baselineId: string): Promise<{ isValid: boolean; storedHash: string; computedHash: string } | null> {
    try {
      const res = await fetch(`${BASE_URL}/soa/verify/${baselineId}`, {
        method: 'POST',
        headers: { 'x-tenant-id': tenantId }
      });
      const json = await res.json();
      return json.verification || null;
    } catch (err) {
      console.error('[GovernanceFoundationService] Error verifying baseline:', err);
      return null;
    }
  },

  async requestExclusion(tenantId: string, data: {
    controlCode: string;
    justification: string;
    exclusionRationaleType: string;
    requestedBy: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/soa/exclusions/request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': tenantId
      },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async signoffExclusion(tenantId: string, approvalId: string, signatory: {
    role: 'CISO' | 'LEGAL_DPO';
    name: string;
    signatureNote?: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/soa/exclusions/${approvalId}/signoff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': tenantId
      },
      body: JSON.stringify(signatory)
    });
    return res.json();
  },

  // --------------------------------------------------------------------------
  // 2. CAPA & Root Cause Analysis
  // --------------------------------------------------------------------------
  async recordRCA(tenantId: string, data: {
    findingId: string;
    method: '5_WHYS' | 'ISHIKAWA' | 'HYBRID';
    fiveWhysSteps?: any[];
    ishikawaCategories?: any;
    rootCauseStatement: string;
    contributingFactors?: string;
    preventiveMeasures?: string;
    conductedBy: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/capa/rca`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': tenantId
      },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async evaluateEffectiveness(tenantId: string, data: {
    capaId: string;
    findingId: string;
    evaluatedBy: string;
    isEffective: boolean;
    recurrenceObserved: boolean;
    evaluationNotes: string;
    evidenceId?: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/capa/effectiveness`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': tenantId
      },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // --------------------------------------------------------------------------
  // 3. Management Review Meetings (Clause 9.3)
  // --------------------------------------------------------------------------
  async getMRMReviews(tenantId: string): Promise<MRMRecordDTO[]> {
    try {
      const res = await fetch(`${BASE_URL}/mrm/reviews`, {
        headers: { 'x-tenant-id': tenantId }
      });
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.error('[GovernanceFoundationService] Error fetching reviews:', err);
      return [];
    }
  },

  async createMRMReview(tenantId: string, data: any): Promise<any> {
    const res = await fetch(`${BASE_URL}/mrm/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': tenantId
      },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async signOffMRMReview(tenantId: string, reviewId: string, signatory: {
    name: string;
    role: string;
    conclusions: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/mrm/reviews/${reviewId}/signoff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': tenantId
      },
      body: JSON.stringify(signatory)
    });
    return res.json();
  },

  async addMRMAction(tenantId: string, reviewId: string, action: {
    actionText: string;
    owner: string;
    dueDate: string;
    priority?: string;
  }): Promise<any> {
    const res = await fetch(`${BASE_URL}/mrm/reviews/${reviewId}/actions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': tenantId
      },
      body: JSON.stringify(action)
    });
    return res.json();
  },

  async getLiveMRMMetrics(tenantId: string): Promise<any> {
    try {
      const res = await fetch(`${BASE_URL}/mrm/metrics`, {
        headers: { 'x-tenant-id': tenantId }
      });
      const json = await res.json();
      return json.data || null;
    } catch (err) {
      console.error('[GovernanceFoundationService] Error fetching live metrics:', err);
      return null;
    }
  }
};
