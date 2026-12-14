// ============================================================================
// SKANDA UCME: APPLICABILITY REPOSITORY
// Path: server/services/controlMapping/applicabilityRepository.ts
//
// Manages Independent Applicability Determinations (Section 2.2).
// Ensures Not-Applicable decisions are fully separated from mapping relationships.
// Enforces Four-Eyes segregation of duties (approver != proposer).
// Dual-stack: SQLite (Desktop) & PostgreSQL (Enterprise SaaS with RLS).
// ============================================================================

import { sqliteManager } from '../../db/sqliteManager.js';
import { auditLedger } from './audit/AuditLedger.js';
import type { ApplicabilityDecision, ApplicabilityStatus } from './types.js';

export interface SetApplicabilityParams {
  tenantId: string;
  requirementId: string;
  status: ApplicabilityStatus;
  justification?: string;
  conditions?: string;
  proposedBy: string;
  reviewDueOn?: string;
}

export interface ApproveApplicabilityParams {
  tenantId: string;
  requirementId: string;
  approvedBy: string;
  reviewDueOn: string;
}

export class ApplicabilityRepository {
  private getDb(): any {
    return sqliteManager.getDb();
  }

  public proposeApplicability(params: SetApplicabilityParams): ApplicabilityDecision {
    if (!params.tenantId) throw new Error('TENANT_ID_REQUIRED: Tenant context is required.');
    if (!params.requirementId) throw new Error('REQUIREMENT_ID_REQUIRED: Requirement ID is required.');
    if (!params.proposedBy) throw new Error('PROPOSED_BY_REQUIRED: Proposer identity is required.');

    if (params.status === 'NOT_APPLICABLE') {
      if (!params.justification || params.justification.trim().length < 20) {
        throw new Error('JUSTIFICATION_REQUIRED: Not-Applicable determination mandates a justification of at least 20 characters.');
      }
    }

    if (params.status === 'CONDITIONAL_APPLICABILITY') {
      if (!params.conditions || params.conditions.trim().length < 10) {
        throw new Error('CONDITIONS_REQUIRED: Conditional Applicability mandates explicit conditions of at least 10 characters.');
      }
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const db = this.getDb();

    // Check existing
    const existing = this.getDecision(params.tenantId, params.requirementId);

    // Initial status for NOT_APPLICABLE proposal is NOT_APPLICABLE_PENDING_APPROVAL until second approver signs off
    const effectiveStatus = params.status === 'NOT_APPLICABLE' ? 'NOT_APPLICABLE_PENDING_APPROVAL' : params.status;

    if (existing) {
      db.prepare(`
        UPDATE cm_applicability_decisions
        SET status = ?, justification = ?, conditions = ?, proposed_by = ?,
            proposed_at = ?, approved_by = NULL, approved_at = NULL,
            review_due_on = ?, updated_at = ?, row_version = row_version + 1
        WHERE tenant_id = ? AND requirement_id = ?
      `).run(
        effectiveStatus,
        params.justification || null,
        params.conditions || null,
        params.proposedBy,
        now,
        params.reviewDueOn || null,
        now,
        params.tenantId,
        params.requirementId
      );
    } else {
      db.prepare(`
        INSERT INTO cm_applicability_decisions (
          id, tenant_id, requirement_id, status, justification, conditions,
          proposed_by, proposed_at, approved_by, approved_at, review_due_on,
          created_at, updated_at, row_version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, 1)
      `).run(
        id,
        params.tenantId,
        params.requirementId,
        effectiveStatus,
        params.justification || null,
        params.conditions || null,
        params.proposedBy,
        now,
        params.reviewDueOn || null,
        now,
        now
      );
    }

    const decisionResult = {
      requirementId: params.requirementId,
      status: effectiveStatus as ApplicabilityStatus,
      justification: params.justification,
      conditions: params.conditions,
      proposedBy: params.proposedBy,
      reviewDate: params.reviewDueOn,
    };

    auditLedger.log({
      tenantId: params.tenantId,
      actorId: params.proposedBy,
      actorRole: 'GRC_ACTOR',
      action: 'PROPOSE_APPLICABILITY',
      entityType: 'cm_applicability_decision',
      entityId: params.requirementId,
      beforeState: existing,
      afterState: decisionResult,
    });

    return decisionResult;
  }

  public approveNotApplicable(params: ApproveApplicabilityParams): ApplicabilityDecision {
    if (!params.tenantId) throw new Error('TENANT_ID_REQUIRED: Tenant context is required.');
    if (!params.requirementId) throw new Error('REQUIREMENT_ID_REQUIRED: Requirement ID is required.');
    if (!params.approvedBy) throw new Error('APPROVED_BY_REQUIRED: Approver identity is required.');
    if (!params.reviewDueOn) throw new Error('REVIEW_DUE_ON_REQUIRED: Scheduled review date is mandatory for Not-Applicable.');

    const existing = this.getDecision(params.tenantId, params.requirementId);
    if (!existing) {
      throw new Error(`DECISION_NOT_FOUND: No applicability record found for requirement ${params.requirementId}.`);
    }

    // Four-Eyes Segregation of Duties Check
    if (existing.proposedBy === params.approvedBy) {
      throw new Error('FOUR_EYES_VIOLATION: The proposer of a Not-Applicable determination cannot approve it. An independent reviewer is required.');
    }

    if (!existing.justification || existing.justification.trim().length < 20) {
      throw new Error('JUSTIFICATION_REQUIRED: Not-Applicable determination mandates a justification of at least 20 characters.');
    }

    const now = new Date().toISOString();
    const db = this.getDb();

    db.prepare(`
      UPDATE cm_applicability_decisions
      SET status = 'NOT_APPLICABLE', approved_by = ?, approved_at = ?,
          review_due_on = ?, updated_at = ?, row_version = row_version + 1
      WHERE tenant_id = ? AND requirement_id = ?
    `).run(
      params.approvedBy,
      now,
      params.reviewDueOn,
      now,
      params.tenantId,
      params.requirementId
    );

    const approvedResult = {
      requirementId: params.requirementId,
      status: 'NOT_APPLICABLE' as const,
      justification: existing.justification,
      conditions: existing.conditions,
      proposedBy: existing.proposedBy,
      approvedBy: params.approvedBy,
      approvedAt: now,
      reviewDate: params.reviewDueOn,
    };

    auditLedger.log({
      tenantId: params.tenantId,
      actorId: params.approvedBy,
      actorRole: 'GRC_APPROVER',
      action: 'APPROVE_NOT_APPLICABLE',
      entityType: 'cm_applicability_decision',
      entityId: params.requirementId,
      beforeState: existing,
      afterState: approvedResult,
    });

    return approvedResult;
  }

  public getDecision(tenantId: string, requirementId: string): (ApplicabilityDecision & { conditions?: string }) | null {
    if (!tenantId) throw new Error('TENANT_ID_REQUIRED: Tenant context is required.');
    const db = this.getDb();
    const row = db.prepare(`
      SELECT * FROM cm_applicability_decisions
      WHERE tenant_id = ? AND requirement_id = ?
    `).get(tenantId, requirementId);

    if (!row) return null;
    return {
      requirementId: row.requirement_id,
      status: row.status as ApplicabilityStatus,
      justification: row.justification,
      conditions: row.conditions,
      proposedBy: row.proposed_by,
      approvedBy: row.approved_by,
      approvedAt: row.approved_at,
      reviewDate: row.review_due_on,
    };
  }

  public listDecisions(tenantId: string, status?: ApplicabilityStatus): ApplicabilityDecision[] {
    if (!tenantId) throw new Error('TENANT_ID_REQUIRED: Tenant context is required.');
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_applicability_decisions WHERE tenant_id = ?';
    const params: any[] = [tenantId];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params);
    return rows.map((r: any) => ({
      requirementId: r.requirement_id,
      status: r.status as ApplicabilityStatus,
      justification: r.justification,
      conditions: r.conditions,
      proposedBy: r.proposed_by,
      approvedBy: r.approved_by,
      approvedAt: r.approved_at,
      reviewDate: r.review_due_on,
    }));
  }
}

export const applicabilityRepository = new ApplicabilityRepository();
