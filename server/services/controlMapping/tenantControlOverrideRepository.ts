// ============================================================================
// SKANDA UCME: TENANT CONTROL OVERRIDE REPOSITORY
// Path: server/services/controlMapping/tenantControlOverrideRepository.ts
//
// Manages Tenant Control Inheritance, Version Pinning & Divergence Tracking (UCME-D09).
// Prevents silent master overwrites and preserves tenant customisations.
// Dual-stack: SQLite (Desktop) & PostgreSQL (Enterprise SaaS with RLS).
// ============================================================================

import { sqliteManager } from '../../db/sqliteManager.js';
import { unifiedControlRepository } from './unifiedControlRepository.js';
import { auditLedger } from './audit/AuditLedger.js';
import type { TenantControlOverride, TenantControlVersionHistory, ImplementationStatus } from './types.js';

export interface VersionDiffResult {
  hasUpdate: boolean;
  masterVersion: number;
  pinnedVersion: number;
  isDivergent: boolean;
  fieldDiffs: Record<string, { master: any; local: any }>;
}

export class TenantControlOverrideRepository {
  private getDb(): any {
    return sqliteManager.getDb();
  }

  public adoptMasterControl(
    tenantId: string,
    masterControlId: string,
    options?: {
      department?: string;
      controlOwnerId?: string;
      localFrequency?: string;
    }
  ): TenantControlOverride {
    if (!tenantId) throw new Error('TENANT_ID_REQUIRED: Tenant context is required.');
    if (!masterControlId) throw new Error('MASTER_CONTROL_ID_REQUIRED: Master control ID is required.');

    const master = unifiedControlRepository.getControlById(masterControlId);
    if (!master) {
      throw new Error(`MASTER_CONTROL_NOT_FOUND: Master control ${masterControlId} does not exist.`);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const db = this.getDb();

    // Check if override already exists for this tenant and master control
    const existing = this.getOverride(tenantId, masterControlId);
    if (existing) {
      return existing;
    }

    const stmt = db.prepare(`
      INSERT INTO cm_tenant_control_overrides (
        id, tenant_id, master_control_id, pinned_version, divergence_flag,
        divergence_details, local_title, local_description, local_frequency,
        implementation_status, control_owner_id, department, adoption_status,
        last_reviewed_at, created_at, updated_at, row_version
      ) VALUES (?, ?, ?, ?, 0, '{}', NULL, NULL, ?, 'NOT_STARTED', ?, ?, 'ADOPTED', ?, ?, ?, 1)
    `);

    stmt.run(
      id,
      tenantId,
      masterControlId,
      master.contentVersion,
      options?.localFrequency || null,
      options?.controlOwnerId || null,
      options?.department || null,
      now,
      now,
      now
    );

    const adopted: TenantControlOverride = {
      id,
      tenantId,
      masterControlId,
      pinnedVersion: master.contentVersion,
      divergenceFlag: false,
      divergenceDetails: {},
      localFrequency: options?.localFrequency,
      implementationStatus: 'NOT_STARTED',
      controlOwnerId: options?.controlOwnerId,
      department: options?.department,
      adoptionStatus: 'ADOPTED',
      lastReviewedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    auditLedger.log({
      tenantId,
      actorId: options?.controlOwnerId || 'system',
      actorRole: 'TENANT_ACTOR',
      action: 'ADOPT_MASTER_CONTROL',
      entityType: 'cm_tenant_control_override',
      entityId: id,
      afterState: adopted,
    });

    return adopted;
  }

  public getOverride(tenantId: string, masterControlId: string): TenantControlOverride | null {
    if (!tenantId) throw new Error('TENANT_ID_REQUIRED: Tenant context is required.');
    const db = this.getDb();
    const row = db.prepare(`
      SELECT * FROM cm_tenant_control_overrides
      WHERE tenant_id = ? AND master_control_id = ?
    `).get(tenantId, masterControlId);

    if (!row) return null;
    return this.mapRowToOverride(row);
  }

  public listOverrides(tenantId: string, filter?: { divergenceOnly?: boolean; department?: string }): TenantControlOverride[] {
    if (!tenantId) throw new Error('TENANT_ID_REQUIRED: Tenant context is required.');
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_tenant_control_overrides WHERE tenant_id = ?';
    const params: any[] = [tenantId];

    if (filter?.divergenceOnly) {
      sql += ' AND divergence_flag = 1';
    }
    if (filter?.department) {
      sql += ' AND department = ?';
      params.push(filter.department);
    }

    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params);
    return rows.map((r: any) => this.mapRowToOverride(r));
  }

  public setOverrideCustomization(
    tenantId: string,
    masterControlId: string,
    customizations: {
      localTitle?: string;
      localDescription?: string;
      localFrequency?: string;
      implementationStatus?: ImplementationStatus;
      controlOwnerId?: string;
      department?: string;
    }
  ): TenantControlOverride {
    const override = this.getOverride(tenantId, masterControlId);
    if (!override) {
      throw new Error(`OVERRIDE_NOT_FOUND: Tenant has not adopted master control ${masterControlId}.`);
    }

    const master = unifiedControlRepository.getControlById(masterControlId);
    if (!master) {
      throw new Error(`MASTER_CONTROL_NOT_FOUND: Master control ${masterControlId} does not exist.`);
    }

    const divergenceDetails: Record<string, any> = { ...override.divergenceDetails };
    let isDivergent = override.divergenceFlag;

    if (customizations.localTitle && customizations.localTitle !== master.title) {
      divergenceDetails.localTitle = { master: master.title, custom: customizations.localTitle };
      isDivergent = true;
    }
    if (customizations.localDescription && customizations.localDescription !== master.objective) {
      divergenceDetails.localDescription = { master: master.objective, custom: customizations.localDescription };
      isDivergent = true;
    }
    if (customizations.localFrequency && customizations.localFrequency !== master.frequency) {
      divergenceDetails.localFrequency = { master: master.frequency, custom: customizations.localFrequency };
      isDivergent = true;
    }

    const now = new Date().toISOString();
    const db = this.getDb();

    db.prepare(`
      UPDATE cm_tenant_control_overrides
      SET local_title = ?, local_description = ?, local_frequency = ?,
          implementation_status = COALESCE(?, implementation_status),
          control_owner_id = COALESCE(?, control_owner_id),
          department = COALESCE(?, department),
          divergence_flag = ?, divergence_details = ?,
          adoption_status = CASE WHEN ? THEN 'OVERRIDDEN' ELSE adoption_status END,
          updated_at = ?, row_version = row_version + 1
      WHERE id = ? AND tenant_id = ?
    `).run(
      customizations.localTitle || override.localTitle || null,
      customizations.localDescription || override.localDescription || null,
      customizations.localFrequency || override.localFrequency || null,
      customizations.implementationStatus || null,
      customizations.controlOwnerId || null,
      customizations.department || null,
      isDivergent ? 1 : 0,
      JSON.stringify(divergenceDetails),
      isDivergent ? 1 : 0,
      now,
      override.id,
      tenantId
    );

    const updated: TenantControlOverride = {
      ...override,
      ...customizations,
      divergenceFlag: isDivergent,
      divergenceDetails,
      adoptionStatus: isDivergent ? 'OVERRIDDEN' : override.adoptionStatus,
      updatedAt: now,
    };

    auditLedger.log({
      tenantId,
      actorId: customizations.controlOwnerId || override.controlOwnerId || 'system',
      actorRole: 'TENANT_ACTOR',
      action: 'CUSTOMIZE_TENANT_CONTROL',
      entityType: 'cm_tenant_control_override',
      entityId: override.id,
      beforeState: override,
      afterState: updated,
    });

    return updated;
  }

  public checkVersionDiff(tenantId: string, masterControlId: string): VersionDiffResult {
    const override = this.getOverride(tenantId, masterControlId);
    if (!override) {
      throw new Error(`OVERRIDE_NOT_FOUND: Tenant has not adopted master control ${masterControlId}.`);
    }

    const master = unifiedControlRepository.getControlById(masterControlId);
    if (!master) {
      throw new Error(`MASTER_CONTROL_NOT_FOUND: Master control ${masterControlId} does not exist.`);
    }

    const hasUpdate = master.contentVersion > override.pinnedVersion;
    const fieldDiffs: Record<string, { master: any; local: any }> = {};

    if (hasUpdate) {
      fieldDiffs.title = { master: master.title, local: override.localTitle || master.title };
      fieldDiffs.objective = { master: master.objective, local: override.localDescription || master.objective };
      fieldDiffs.frequency = { master: master.frequency, local: override.localFrequency || master.frequency };
    }

    return {
      hasUpdate,
      masterVersion: master.contentVersion,
      pinnedVersion: override.pinnedVersion,
      isDivergent: override.divergenceFlag,
      fieldDiffs,
    };
  }

  public applyUpgradeDecision(
    tenantId: string,
    masterControlId: string,
    decision: 'ADOPTED' | 'REJECTED' | 'DEFERRED',
    decidedBy: string,
    notes?: string
  ): TenantControlOverride {
    const override = this.getOverride(tenantId, masterControlId);
    if (!override) {
      throw new Error(`OVERRIDE_NOT_FOUND: Tenant has not adopted master control ${masterControlId}.`);
    }

    const master = unifiedControlRepository.getControlById(masterControlId);
    if (!master) {
      throw new Error(`MASTER_CONTROL_NOT_FOUND: Master control ${masterControlId} does not exist.`);
    }

    const diff = this.checkVersionDiff(tenantId, masterControlId);
    const now = new Date().toISOString();
    const historyId = crypto.randomUUID();
    const db = this.getDb();

    // 1. Record immutable upgrade history
    db.prepare(`
      INSERT INTO cm_tenant_control_version_history (
        id, tenant_id, override_id, master_control_id, previous_version,
        new_version, diff_summary, decision, decided_by, decided_at, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      historyId,
      tenantId,
      override.id,
      masterControlId,
      override.pinnedVersion,
      master.contentVersion,
      JSON.stringify(diff.fieldDiffs),
      decision,
      decidedBy,
      now,
      notes || null
    );

    // 2. If adopted, advance pinnedVersion
    let result = override;
    if (decision === 'ADOPTED') {
      db.prepare(`
        UPDATE cm_tenant_control_overrides
        SET pinned_version = ?, adoption_status = 'ADOPTED', last_reviewed_at = ?, updated_at = ?,
            row_version = row_version + 1
        WHERE id = ? AND tenant_id = ?
      `).run(master.contentVersion, now, now, override.id, tenantId);

      result = {
        ...override,
        pinnedVersion: master.contentVersion,
        adoptionStatus: 'ADOPTED',
        lastReviewedAt: now,
        updatedAt: now,
      };
    }

    auditLedger.log({
      tenantId,
      actorId: decidedBy,
      actorRole: 'TENANT_APPROVER',
      action: `APPLY_UPGRADE_DECISION_${decision}`,
      entityType: 'cm_tenant_control_override',
      entityId: override.id,
      beforeState: override,
      afterState: result,
    });

    return result;
  }

  private mapRowToOverride(row: any): TenantControlOverride {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      masterControlId: row.master_control_id,
      pinnedVersion: Number(row.pinned_version || 1),
      divergenceFlag: Boolean(row.divergence_flag),
      divergenceDetails: typeof row.divergence_details === 'string' ? JSON.parse(row.divergence_details) : row.divergence_details || {},
      localTitle: row.local_title,
      localDescription: row.local_description,
      localFrequency: row.local_frequency,
      implementationStatus: row.implementation_status as ImplementationStatus,
      controlOwnerId: row.control_owner_id,
      department: row.department,
      adoptionStatus: row.adoption_status,
      lastReviewedAt: row.last_reviewed_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

export const tenantControlOverrideRepository = new TenantControlOverrideRepository();
