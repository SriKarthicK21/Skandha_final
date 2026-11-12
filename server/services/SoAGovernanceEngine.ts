// ============================================================================
// SKANDA ENTERPRISE GRC: STATEMENT OF APPLICABILITY (SoA) GOVERNANCE ENGINE
// Path: server/services/SoAGovernanceEngine.ts
//
// Governed by ISO/IEC 27001:2022 Clause 6.1.3 & ISO 19011:2018
// Features:
// 1. Deterministic canonical JSON serialization & server-side SHA-256 hashing
// 2. Publish & Freeze baseline lifecycle with cryptographic immutability
// 3. Dynamic delta calculation (diff engine) between published baselines
// 4. Dual-custody exclusion authorization workflow (CISO + Legal/DPO)
// 5. Baseline integrity self-verification
// ============================================================================

import crypto from 'crypto';
import { SqliteManager } from '../db/sqliteManager.js';

export interface SoAControlPayload {
  controlCode: string;
  title: string;
  theme: 'Organizational' | 'People' | 'Physical' | 'Technological';
  applicable: boolean;
  justification: string;
  implementationStatus: string;
  linkedRiskIds?: string[];
  linkedEvidenceIds?: string[];
  exclusionRationaleType?: string;
}

export interface PublishBaselineRequest {
  versionLabel: string; // e.g. 'v1.0', 'v1.1'
  title: string;
  changeSummary?: string;
  publishedBy: string;
  approverCiso?: string;
  approverLegal?: string;
  controls: SoAControlPayload[];
}

export interface SoABaselineRecord {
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
  metadata?: any;
  frozenAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SoADiffItem {
  controlCode: string;
  title: string;
  theme: string;
  changeType: 'STATUS_CHANGED' | 'JUSTIFICATION_CHANGED' | 'RISK_MAPPING_CHANGED' | 'EVIDENCE_MAPPING_CHANGED' | 'ADDED' | 'REMOVED' | 'UNCHANGED';
  baseStatus?: string;
  targetStatus?: string;
  baseApplicable?: boolean;
  targetApplicable?: boolean;
  baseJustification?: string;
  targetJustification?: string;
  differences: string[];
}

export class SoAGovernanceEngine {
  private static instance: SoAGovernanceEngine | null = null;
  private sqlite = SqliteManager.getInstance();

  private static inMemoryBaselines = new Map<string, SoABaselineRecord>();
  private static inMemoryControls = new Map<string, SoAControlPayload[]>();
  private static inMemoryExclusions = new Map<string, any>();

  public static getInstance(): SoAGovernanceEngine {
    if (!SoAGovernanceEngine.instance) {
      SoAGovernanceEngine.instance = new SoAGovernanceEngine();
    }
    return SoAGovernanceEngine.instance;
  }

  /**
   * Deterministic Canonical JSON Serializer for SoA Controls.
   * Ensures sort-order invariance and field normalization prior to cryptographic hashing.
   */
  public generateCanonicalRepresentation(tenantId: string, versionLabel: string, controls: SoAControlPayload[]): string {
    const sortedControls = [...controls].sort((a, b) => a.controlCode.localeCompare(b.controlCode));

    const canonicalEntries = sortedControls.map(c => ({
      code: c.controlCode.trim().toUpperCase(),
      theme: c.theme.trim(),
      applicable: Boolean(c.applicable),
      justification: (c.justification || '').trim(),
      status: (c.implementationStatus || 'Implemented').trim(),
      risks: [...(c.linkedRiskIds || [])].sort(),
      evidence: [...(c.linkedEvidenceIds || [])].sort(),
      exclusionType: c.applicable ? null : (c.exclusionRationaleType || 'OTHER').trim()
    }));

    return JSON.stringify({
      schema: 'SKANDA_CANONICAL_SOA_V1',
      tenantId: tenantId.trim(),
      versionLabel: versionLabel.trim(),
      controlCount: canonicalEntries.length,
      controls: canonicalEntries
    });
  }

  /**
   * Computes the authoritative SHA-256 integrity hash from the canonical string.
   */
  public computeCanonicalHash(canonicalString: string): string {
    return crypto.createHash('sha256').update(canonicalString, 'utf8').digest('hex');
  }

  /**
   * Publishes and freezes a new SoA Baseline.
   */
  public async publishAndFreezeBaseline(tenantId: string, req: PublishBaselineRequest): Promise<{ baseline: SoABaselineRecord; canonicalHash: string }> {
    const db = this.sqlite.getDb();
    const baselineId = `soa_base_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    // Validate control counts
    const totalControls = req.controls.length;
    const includedControls = req.controls.filter(c => c.applicable).length;
    const excludedControls = totalControls - includedControls;

    // Generate canonical representation and cryptographic SHA-256 hash
    const canonicalString = this.generateCanonicalRepresentation(tenantId, req.versionLabel, req.controls);
    const canonicalSha256 = this.computeCanonicalHash(canonicalString);

    if (db) {
      // 1. Mark any previous FROZEN baselines for this tenant as SUPERSEDED if same version, or supersede older ones
      db.prepare(`
        UPDATE soa_baselines
        SET approval_status = 'SUPERSEDED', updated_at = ?
        WHERE tenant_id = ? AND approval_status = 'FROZEN'
      `).run(now, tenantId);

      // 2. Insert new frozen baseline
      db.prepare(`
        INSERT INTO soa_baselines (
          id, tenant_id, version_label, title, canonical_sha256, published_by,
          approver_ciso, approver_legal, approval_status, total_controls,
          included_controls_count, excluded_controls_count, change_summary,
          metadata, frozen_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'FROZEN', ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        baselineId,
        tenantId,
        req.versionLabel,
        req.title,
        canonicalSha256,
        req.publishedBy,
        req.approverCiso || 'CISO Signatory',
        req.approverLegal || 'Lead Regulatory Counsel',
        totalControls,
        includedControls,
        excludedControls,
        req.changeSummary || 'Formal published and frozen Statement of Applicability baseline.',
        JSON.stringify({ canonicalLength: canonicalString.length }),
        now,
        now,
        now
      );

      // 3. Insert all control records associated with this baseline
      const insertCtrlStmt = db.prepare(`
        INSERT INTO soa_baseline_controls (
          id, baseline_id, tenant_id, control_code, title, theme,
          applicable, justification, implementation_status, linked_risk_ids,
          linked_evidence_ids, exclusion_rationale_type, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const ctrl of req.controls) {
        const ctrlId = `soa_bc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        insertCtrlStmt.run(
          ctrlId,
          baselineId,
          tenantId,
          ctrl.controlCode,
          ctrl.title,
          ctrl.theme,
          ctrl.applicable ? 1 : 0,
          ctrl.justification || '',
          ctrl.implementationStatus || 'Implemented',
          JSON.stringify(ctrl.linkedRiskIds || []),
          JSON.stringify(ctrl.linkedEvidenceIds || []),
          ctrl.applicable ? null : (ctrl.exclusionRationaleType || 'OTHER'),
          now
        );
      }

      // 4. Log immutable audit event
      db.prepare(`
        INSERT INTO audit_logs (id, tenant_id, action, entity_type, entity_id, actor, details, timestamp, integrity_hash)
        VALUES (?, ?, 'FREEZE_SOA_BASELINE', 'Statement of Applicability', ?, ?, ?, ?, ?)
      `).run(
        `aud_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        tenantId,
        baselineId,
        req.publishedBy,
        JSON.stringify({ version: req.versionLabel, canonicalSha256, includedControls, excludedControls }),
        now,
        canonicalSha256
      );
    }

    const baseline: SoABaselineRecord = {
      id: baselineId,
      tenantId,
      versionLabel: req.versionLabel,
      title: req.title,
      canonicalSha256,
      publishedBy: req.publishedBy,
      approverCiso: req.approverCiso,
      approverLegal: req.approverLegal,
      approvalStatus: 'FROZEN',
      totalControls,
      includedControlsCount: includedControls,
      excludedControlsCount: excludedControls,
      changeSummary: req.changeSummary,
      frozenAt: now,
      createdAt: now,
      updatedAt: now
    };

    SoAGovernanceEngine.inMemoryBaselines.set(baselineId, baseline);
    SoAGovernanceEngine.inMemoryControls.set(baselineId, [...req.controls]);

    return { baseline, canonicalHash: canonicalSha256 };
  }

  /**
   * Retrieves all baselines published for a tenant.
   */
  public getBaselines(tenantId: string): SoABaselineRecord[] {
    const db = this.sqlite.getDb();
    if (!db) return [];

    try {
      const rows = db.prepare(`
        SELECT * FROM soa_baselines
        WHERE tenant_id = ?
        ORDER BY created_at DESC
      `).all(tenantId) as any[];

      return rows.map(r => ({
        id: r.id,
        tenantId: r.tenant_id,
        versionLabel: r.version_label,
        title: r.title,
        canonicalSha256: r.canonical_sha256,
        publishedBy: r.published_by,
        approverCiso: r.approver_ciso,
        approverLegal: r.approver_legal,
        approvalStatus: r.approval_status,
        totalControls: r.total_controls,
        includedControlsCount: r.included_controls_count,
        excludedControlsCount: r.excluded_controls_count,
        changeSummary: r.change_summary,
        metadata: r.metadata ? JSON.parse(r.metadata) : {},
        frozenAt: r.frozen_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at
      }));
    } catch (err) {
      console.error('[SoAGovernanceEngine] Error fetching baselines:', err);
      return [];
    }
  }

  /**
   * Retrieves controls for a specific baseline.
   */
  public getBaselineControls(baselineId: string): SoAControlPayload[] {
    const db = this.sqlite.getDb();
    if (db) {
      try {
        const rows = db.prepare(`
          SELECT * FROM soa_baseline_controls
          WHERE baseline_id = ?
          ORDER BY control_code ASC
        `).all(baselineId) as any[];

        if (rows && rows.length > 0) {
          return rows.map(r => ({
            controlCode: r.control_code,
            title: r.title,
            theme: r.theme,
            applicable: Boolean(r.applicable),
            justification: r.justification || '',
            implementationStatus: r.implementation_status,
            linkedRiskIds: r.linked_risk_ids ? JSON.parse(r.linked_risk_ids) : [],
            linkedEvidenceIds: r.linked_evidence_ids ? JSON.parse(r.linked_evidence_ids) : [],
            exclusionRationaleType: r.exclusion_rationale_type
          }));
        }
      } catch (err) {
        console.error('[SoAGovernanceEngine] Error fetching baseline controls from DB:', err);
      }
    }

    const memControls = SoAGovernanceEngine.inMemoryControls.get(baselineId);
    return memControls || [];
  }

  /**
   * Computes dynamic difference between any two published baselines.
   */
  public computeBaselineDiff(baseControls: SoAControlPayload[], targetControls: SoAControlPayload[]): SoADiffItem[] {
    const baseMap = new Map<string, SoAControlPayload>();
    baseControls.forEach(c => baseMap.set(c.controlCode, c));

    const targetMap = new Map<string, SoAControlPayload>();
    targetControls.forEach(c => targetMap.set(c.controlCode, c));

    const allCodes = Array.from(new Set([...baseMap.keys(), ...targetMap.keys()])).sort();
    const diffs: SoADiffItem[] = [];

    for (const code of allCodes) {
      const base = baseMap.get(code);
      const target = targetMap.get(code);

      if (!base && target) {
        diffs.push({
          controlCode: code,
          title: target.title,
          theme: target.theme,
          changeType: 'ADDED',
          targetApplicable: target.applicable,
          targetStatus: target.implementationStatus,
          targetJustification: target.justification,
          differences: ['Control newly added to scope baseline.']
        });
        continue;
      }

      if (base && !target) {
        diffs.push({
          controlCode: code,
          title: base.title,
          theme: base.theme,
          changeType: 'REMOVED',
          baseApplicable: base.applicable,
          baseStatus: base.implementationStatus,
          baseJustification: base.justification,
          differences: ['Control removed from target baseline.']
        });
        continue;
      }

      if (base && target) {
        const changes: string[] = [];

        if (base.applicable !== target.applicable) {
          changes.push(`Applicability modified: ${base.applicable ? 'Included' : 'Excluded'} -> ${target.applicable ? 'Included' : 'Excluded'}`);
        }

        if ((base.justification || '').trim() !== (target.justification || '').trim()) {
          changes.push('Justification text updated.');
        }

        if (base.implementationStatus !== target.implementationStatus) {
          changes.push(`Implementation status updated: "${base.implementationStatus}" -> "${target.implementationStatus}"`);
        }

        const baseRisks = (base.linkedRiskIds || []).sort().join(',');
        const targetRisks = (target.linkedRiskIds || []).sort().join(',');
        if (baseRisks !== targetRisks) {
          changes.push('Linked risk treatments modified.');
        }

        const baseEv = (base.linkedEvidenceIds || []).sort().join(',');
        const targetEv = (target.linkedEvidenceIds || []).sort().join(',');
        if (baseEv !== targetEv) {
          changes.push('Mapped evidence records modified.');
        }

        if (changes.length > 0) {
          let primaryType: SoADiffItem['changeType'] = 'STATUS_CHANGED';
          if (base.applicable !== target.applicable) {
            primaryType = 'STATUS_CHANGED';
          } else if ((base.justification || '').trim() !== (target.justification || '').trim()) {
            primaryType = 'JUSTIFICATION_CHANGED';
          } else if (baseRisks !== targetRisks) {
            primaryType = 'RISK_MAPPING_CHANGED';
          } else if (baseEv !== targetEv) {
            primaryType = 'EVIDENCE_MAPPING_CHANGED';
          }

          diffs.push({
            controlCode: code,
            title: target.title,
            theme: target.theme,
            changeType: primaryType,
            baseApplicable: base.applicable,
            targetApplicable: target.applicable,
            baseStatus: base.implementationStatus,
            targetStatus: target.implementationStatus,
            baseJustification: base.justification,
            targetJustification: target.justification,
            differences: changes
          });
        }
      }
    }

    return diffs;
  }

  /**
   * Dual-Custody Control Exclusion Workflow.
   * Step 1: Request an exclusion.
   */
  public requestControlExclusion(tenantId: string, req: {
    controlCode: string;
    justification: string;
    exclusionRationaleType: string;
    requestedBy: string;
  }): { approvalId: string; status: string } {
    const db = this.sqlite.getDb();
    const id = `excl_app_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    const memRecord = {
      id,
      tenantId,
      controlCode: req.controlCode,
      justification: req.justification,
      exclusionRationaleType: req.exclusionRationaleType,
      requestedBy: req.requestedBy,
      requestedAt: now,
      status: 'PENDING'
    };
    SoAGovernanceEngine.inMemoryExclusions.set(id, memRecord);

    if (db) {
      try {
        db.prepare(`
          INSERT INTO soa_exclusion_approvals (
            id, tenant_id, control_code, justification, exclusion_rationale_type,
            requested_by, requested_at, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)
        `).run(
          id,
          tenantId,
          req.controlCode,
          req.justification,
          req.exclusionRationaleType,
          req.requestedBy,
          now,
          now,
          now
        );
      } catch (err) {
        console.warn('[SoAGovernanceEngine] Notice inserting exclusion to DB:', err);
      }
    }

    return { approvalId: id, status: 'PENDING' };
  }

  /**
   * Dual-Custody Control Exclusion Workflow.
   * Step 2: Sign-off by CISO or Legal Counsel.
   */
  public recordExclusionSignoff(tenantId: string, approvalId: string, signatory: {
    role: 'CISO' | 'LEGAL_DPO';
    name: string;
    signatureNote?: string;
  }): { approvalId: string; status: string; cisoSigned: boolean; legalSigned: boolean } {
    const db = this.sqlite.getDb();
    const now = new Date().toISOString();
    const sigHash = crypto.createHash('sha256').update(`${signatory.name}:${signatory.role}:${now}`).digest('hex');

    let row: any = null;
    if (db) {
      try {
        row = db.prepare(`SELECT * FROM soa_exclusion_approvals WHERE id = ? AND tenant_id = ?`).get(approvalId, tenantId) as any;
      } catch {}
    }
    if (!row) {
      row = SoAGovernanceEngine.inMemoryExclusions.get(approvalId);
    }

    if (!row) {
      throw new Error(`Exclusion approval request not found: ${approvalId}`);
    }

    let cisoApprover = row.ciso_approver || row.cisoApprover;
    let cisoApprovedAt = row.ciso_approved_at || row.cisoApprovedAt;
    let cisoSigHash = row.ciso_signature_hash || row.cisoSigHash;

    let legalApprover = row.legal_approver || row.legalApprover;
    let legalApprovedAt = row.legal_approved_at || row.legalApprovedAt;
    let legalSigHash = row.legal_signature_hash || row.legalSigHash;

    if (signatory.role === 'CISO') {
      cisoApprover = signatory.name;
      cisoApprovedAt = now;
      cisoSigHash = sigHash;
    } else if (signatory.role === 'LEGAL_DPO') {
      legalApprover = signatory.name;
      legalApprovedAt = now;
      legalSigHash = sigHash;
    }

    const isFullyApproved = Boolean(cisoApprover && legalApprover);
    const newStatus = isFullyApproved ? 'APPROVED' : 'PENDING';

    const updatedMem = {
      ...row,
      cisoApprover,
      cisoApprovedAt,
      cisoSigHash,
      legalApprover,
      legalApprovedAt,
      legalSigHash,
      status: newStatus,
      updatedAt: now
    };
    SoAGovernanceEngine.inMemoryExclusions.set(approvalId, updatedMem);

    if (db) {
      try {
        db.prepare(`
          UPDATE soa_exclusion_approvals
          SET ciso_approver = ?, ciso_approved_at = ?, ciso_signature_hash = ?,
              legal_approver = ?, legal_approved_at = ?, legal_signature_hash = ?,
              status = ?, updated_at = ?
          WHERE id = ? AND tenant_id = ?
        `).run(
          cisoApprover,
          cisoApprovedAt,
          cisoSigHash,
          legalApprover,
          legalApprovedAt,
          legalSigHash,
          newStatus,
          now,
          approvalId,
          tenantId
        );
      } catch (err) {
        console.warn('[SoAGovernanceEngine] Notice updating exclusion in DB:', err);
      }
    }

    return {
      approvalId,
      status: newStatus,
      cisoSigned: Boolean(cisoApprover),
      legalSigned: Boolean(legalApprover)
    };
  }

  /**
   * Retrieves pending or approved exclusions.
   */
  public getExclusionApprovals(tenantId: string): any[] {
    const db = this.sqlite.getDb();
    if (!db) return [];

    try {
      return db.prepare(`
        SELECT * FROM soa_exclusion_approvals
        WHERE tenant_id = ?
        ORDER BY requested_at DESC
      `).all(tenantId);
    } catch (err) {
      console.error('[SoAGovernanceEngine] Error fetching exclusion approvals:', err);
      return [];
    }
  }

  /**
   * Verifies the cryptographic integrity of an existing frozen baseline.
   */
  public verifyBaselineIntegrity(tenantId: string, baselineId: string): {
    isValid: boolean;
    storedHash: string;
    computedHash: string;
    controlCount: number;
    verifiedAt: string;
  } {
    const db = this.sqlite.getDb();
    let baseline: any = null;

    if (db) {
      try {
        baseline = db.prepare(`SELECT * FROM soa_baselines WHERE id = ? AND tenant_id = ?`).get(baselineId, tenantId) as any;
      } catch {}
    }
    if (!baseline) {
      baseline = SoAGovernanceEngine.inMemoryBaselines.get(baselineId);
    }

    if (!baseline) {
      throw new Error(`Baseline not found: ${baselineId}`);
    }

    const versionLabel = baseline.version_label || baseline.versionLabel;
    const storedSha = baseline.canonical_sha256 || baseline.canonicalSha256;

    const controls = this.getBaselineControls(baselineId);
    const canonicalString = this.generateCanonicalRepresentation(tenantId, versionLabel, controls);
    const computedHash = this.computeCanonicalHash(canonicalString);
    const isValid = computedHash.toLowerCase() === storedSha.toLowerCase();

    return {
      isValid,
      storedHash: storedSha,
      computedHash,
      controlCount: controls.length,
      verifiedAt: new Date().toISOString()
    };
  }
}

export const soaGovernanceEngine = SoAGovernanceEngine.getInstance();
