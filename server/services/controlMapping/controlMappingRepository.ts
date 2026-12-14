// ============================================================================
// SKANDA UCME: CONTROL MAPPING REPOSITORY
// Path: server/services/controlMapping/controlMappingRepository.ts
//
// Manages Requirement-to-CCO and Requirement-to-Requirement Mappings.
// Enforces 6-relationship model, Four-Eyes segregation of duties,
// optimistic locking, and audit review history.
// ============================================================================

import { sqliteManager } from '../../db/sqliteManager.js';
import { validateMappingForActivation } from './readinessEngine.js';
import { auditLedger } from './audit/AuditLedger.js';
import type { RequestContext } from './context/RequestContext.js';
import type { Mapping, MappingRelationship, MappingValidationStatus } from './types.js';

export interface ProposeMappingParams {
  tenantId?: string | null;
  sourceRequirementId: string;
  targetKind: 'CCO' | 'REQUIREMENT';
  targetCcoId?: string;
  targetRequirementId?: string;
  relationship: MappingRelationship;
  rationale: string;
  coverageBand?: number;
  residualGap?: string;
  proposedBy: string;
}

export interface ValidateMappingParams {
  tenantId?: string | null;
  mappingId: string;
  action: 'VALIDATE' | 'REJECT';
  validatedBy: string;
  validatedByRole: string;
  reason?: string;
  expectedRowVersion?: number;
}

export class ControlMappingRepository {
  private getDb(): any {
    return sqliteManager.getDb();
  }

  public getMappingById(id: string, tenantId?: string | null): Mapping | null {
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_requirement_mappings WHERE id = ?';
    const params: any[] = [id];

    if (tenantId) {
      sql += ' AND (tenant_id = ? OR tenant_id IS NULL)';
      params.push(tenantId);
    }

    const row = db.prepare(sql).get(...params);
    if (!row) return null;
    return this.mapRowToMapping(row);
  }

  public listMappings(filter?: {
    tenantId?: string | null;
    sourceRequirementId?: string;
    targetCcoId?: string;
    validationStatus?: MappingValidationStatus;
    relationship?: MappingRelationship;
  }): Mapping[] {
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_requirement_mappings WHERE superseded_by IS NULL';
    const params: any[] = [];

    if (filter?.tenantId !== undefined) {
      if (filter.tenantId === null) {
        sql += ' AND tenant_id IS NULL';
      } else {
        sql += ' AND (tenant_id = ? OR tenant_id IS NULL)';
        params.push(filter.tenantId);
      }
    }

    if (filter?.sourceRequirementId) {
      sql += ' AND source_requirement_id = ?';
      params.push(filter.sourceRequirementId);
    }
    if (filter?.targetCcoId) {
      sql += ' AND target_cco_id = ?';
      params.push(filter.targetCcoId);
    }
    if (filter?.validationStatus) {
      sql += ' AND validation_status = ?';
      params.push(filter.validationStatus);
    }
    if (filter?.relationship) {
      sql += ' AND relationship = ?';
      params.push(filter.relationship);
    }

    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params);
    return rows.map((r: any) => this.mapRowToMapping(r));
  }

  public proposeMapping(params: ProposeMappingParams, ctx: RequestContext): Mapping {
    if (!params.sourceRequirementId) {
      throw new Error('SOURCE_REQUIREMENT_REQUIRED: Source requirement ID is required.');
    }
    if (!params.relationship) {
      throw new Error('RELATIONSHIP_REQUIRED: A valid mapping relationship is required.');
    }
    if (!params.rationale || params.rationale.trim().length < 10) {
      throw new Error('RATIONALE_REQUIRED: A substantive technical rationale (minimum 10 characters) is required.');
    }

    if (params.targetKind === 'CCO' && !params.targetCcoId) {
      throw new Error('TARGET_CCO_REQUIRED: Target CCO ID is required when targetKind is CCO.');
    }
    if (params.targetKind === 'REQUIREMENT' && !params.targetRequirementId) {
      throw new Error('TARGET_REQUIREMENT_REQUIRED: Target requirement ID is required when targetKind is REQUIREMENT.');
    }

    // Semantic validation check (fail-closed if relationship invariants violated)
    const mockMapping: Mapping = {
      id: 'pre-validation',
      requirementId: params.sourceRequirementId,
      implementationId: params.targetCcoId || params.targetRequirementId || '',
      sourceRequirementId: params.sourceRequirementId,
      targetKind: params.targetKind,
      targetCcoId: params.targetCcoId,
      targetRequirementId: params.targetRequirementId,
      relationship: params.relationship,
      coverageBand: params.coverageBand as any,
      residualGap: params.residualGap,
      validationStatus: 'PROPOSED',
      rationale: params.rationale,
      proposerId: params.proposedBy,
      proposedBy: params.proposedBy,
    };

    // Semantic guard
    if (params.relationship === 'PARTIAL_ALIGNMENT' && (!params.residualGap || params.residualGap.trim().length < 10)) {
      throw new Error('PARTIAL_ALIGNMENT_REQUIRES_GAP: Partial alignment must specify a substantive residual gap of at least 10 characters.');
    }
    if ((params.relationship === 'RELATED' || params.relationship === 'NOT_EQUIVALENT') && params.coverageBand && params.coverageBand > 0) {
      throw new Error(`COVERAGE_FORBIDDEN: Relationship '${params.relationship}' cannot carry non-zero coverage.`);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const db = this.getDb();
    const tenantId = ctx.isPlatformAdmin && !params.tenantId ? null : (params.tenantId || ctx.tenantId);

    db.prepare(`
      INSERT INTO cm_requirement_mappings (
        id, tenant_id, source_requirement_id, target_kind, target_cco_id,
        target_requirement_id, relationship, rationale, coverage_band,
        residual_gap, validation_status, source_kind, proposed_by, proposed_at,
        created_at, updated_at, row_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PROPOSED', 'USER', ?, ?, ?, ?, 1)
    `).run(
      id,
      tenantId,
      params.sourceRequirementId,
      params.targetKind,
      params.targetCcoId || null,
      params.targetRequirementId || null,
      params.relationship,
      params.rationale.trim(),
      params.coverageBand || null,
      params.residualGap || null,
      params.proposedBy,
      now,
      now,
      now
    );

    const created = this.getMappingById(id, tenantId)!;

    // Audit log
    auditLedger.log({
      tenantId,
      actorId: ctx.userId,
      actorRole: ctx.role,
      action: 'PROPOSE_MAPPING',
      entityType: 'cm_requirement_mapping',
      entityId: id,
      afterState: created,
      correlationId: ctx.correlationId,
    });

    return created;
  }

  public validateMapping(params: ValidateMappingParams, ctx: RequestContext): Mapping {
    const existing = this.getMappingById(params.mappingId, params.tenantId);
    if (!existing) {
      throw new Error(`MAPPING_NOT_FOUND: Control mapping ${params.mappingId} does not exist.`);
    }

    if (existing.validationStatus !== 'PROPOSED') {
      throw new Error(`INVALID_STATE_TRANSITION: Mapping is in status '${existing.validationStatus}' and cannot be validated.`);
    }

    // Four-Eyes Segregation of Duties Check
    if (existing.proposedBy === params.validatedBy || existing.proposedBy === ctx.email || existing.proposedBy === ctx.userId) {
      throw new Error('FOUR_EYES_VIOLATION: The actor who proposed the control mapping cannot validate or approve it.');
    }

    const db = this.getDb();
    if (params.expectedRowVersion !== undefined) {
      const current = db.prepare('SELECT row_version FROM cm_requirement_mappings WHERE id = ?').get(params.mappingId);
      if (current && current.row_version !== params.expectedRowVersion) {
        const err: any = new Error(`CONFLICT: Resource was modified concurrently. Expected version ${params.expectedRowVersion}, but found ${current.row_version}.`);
        err.statusCode = 409;
        err.code = 'OPTIMISTIC_LOCK_CONFLICT';
        throw err;
      }
    }

    const toStatus: MappingValidationStatus = params.action === 'VALIDATE' ? 'VALIDATED' : 'REJECTED';
    const now = new Date().toISOString();
    const reviewId = crypto.randomUUID();

    // Record review ledger
    db.prepare(`
      INSERT INTO cm_mapping_reviews (
        id, tenant_id, mapping_id, action, from_status, to_status,
        actor_id, actor_role, reason, at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      reviewId,
      params.tenantId || existing.tenantId || null,
      params.mappingId,
      params.action,
      existing.validationStatus,
      toStatus,
      params.validatedBy,
      params.validatedByRole,
      params.reason || null,
      now
    );

    // Update mapping status
    db.prepare(`
      UPDATE cm_requirement_mappings
      SET validation_status = ?, validated_by = ?, validated_at = ?,
          updated_at = ?, row_version = row_version + 1
      WHERE id = ?
    `).run(
      toStatus,
      params.validatedBy,
      now,
      now,
      params.mappingId
    );

    const updated = this.getMappingById(params.mappingId, params.tenantId)!;

    // Audit log
    auditLedger.log({
      tenantId: params.tenantId || existing.tenantId || null,
      actorId: ctx.userId,
      actorRole: ctx.role,
      action: params.action === 'VALIDATE' ? 'VALIDATE_MAPPING' : 'REJECT_MAPPING',
      entityType: 'cm_requirement_mapping',
      entityId: params.mappingId,
      beforeState: existing,
      afterState: updated,
      correlationId: ctx.correlationId,
    });

    return updated;
  }

  public supersedeMapping(mappingId: string, supersededById: string, ctx: RequestContext): void {
    const existing = this.getMappingById(mappingId);
    if (!existing) {
      throw new Error(`MAPPING_NOT_FOUND: Mapping ${mappingId} does not exist.`);
    }

    const now = new Date().toISOString();
    const db = this.getDb();

    db.prepare(`
      UPDATE cm_requirement_mappings
      SET superseded_by = ?, updated_at = ?, row_version = row_version + 1
      WHERE id = ?
    `).run(supersededById, now, mappingId);

    auditLedger.log({
      tenantId: existing.tenantId,
      actorId: ctx.userId,
      actorRole: ctx.role,
      action: 'SUPERSEDE_MAPPING',
      entityType: 'cm_requirement_mapping',
      entityId: mappingId,
      beforeState: existing,
      afterState: { supersededBy: supersededById },
      correlationId: ctx.correlationId,
    });
  }

  private mapRowToMapping(row: any): Mapping {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      requirementId: row.source_requirement_id,
      implementationId: row.target_cco_id || row.target_requirement_id || '',
      sourceRequirementId: row.source_requirement_id,
      targetKind: row.target_kind,
      targetCcoId: row.target_cco_id,
      targetRequirementId: row.target_requirement_id,
      relationship: row.relationship,
      coverageBand: row.coverage_band ? Number(row.coverage_band) : undefined,
      residualGap: row.residual_gap,
      validationStatus: row.validation_status,
      rationale: row.rationale,
      proposerId: row.proposed_by,
      proposedBy: row.proposed_by,
      approverId: row.validated_by,
      approvedAt: row.validated_at,
      validatedBy: row.validated_by,
      validatedAt: row.validated_at,
    } as any;
  }
}

export const controlMappingRepository = new ControlMappingRepository();
