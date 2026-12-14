// ============================================================================
// SKANDA UCME: UNIFIED CONTROL REPOSITORY
// Path: server/services/controlMapping/unifiedControlRepository.ts
//
// Manages Harmonized Common Control Objectives / Unified Controls ("Implement Once").
// Enforces structured Control ID format: SK-{CATEGORY}-{SEQUENCE} (UCME-D07).
// Dual-stack: SQLite (Desktop) & PostgreSQL (Enterprise SaaS).
// ============================================================================

import { sqliteManager } from '../../db/sqliteManager.js';
import type { UnifiedControl, ControlFrequency } from './types.js';

const CONTROL_ID_REGEX = /^SK-[A-Z0-9]{2,5}-\d{3,4}$/;

export class UnifiedControlRepository {
  private getDb(): any {
    return sqliteManager.getDb();
  }

  public validateControlId(controlId: string): boolean {
    return CONTROL_ID_REGEX.test(controlId);
  }

  public createUnifiedControl(control: Omit<UnifiedControl, 'id' | 'createdAt' | 'updatedAt' | 'contentVersion'> & { id?: string; contentVersion?: number }): UnifiedControl {
    if (control.controlId && !this.validateControlId(control.controlId)) {
      throw new Error(`INVALID_CONTROL_ID: '${control.controlId}' does not match required format SK-{CATEGORY}-{SEQUENCE} (e.g. SK-IAM-001).`);
    }

    if (!control.ccoCode || control.ccoCode.trim().length === 0) {
      throw new Error('CCO_CODE_REQUIRED: A unique CCO code is required.');
    }

    if (!control.title || control.title.trim().length === 0) {
      throw new Error('TITLE_REQUIRED: Control title is required.');
    }

    if (!control.objective || control.objective.trim().length < 10) {
      throw new Error('OBJECTIVE_REQUIRED: A substantive control objective is required.');
    }

    const id = control.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const contentVersion = control.contentVersion || 1;

    const db = this.getDb();
    const stmt = db.prepare(`
      INSERT INTO cm_common_control_objectives (
        id, cco_code, control_id, activity_id, title, objective,
        category, domain, frequency, baseline_guidance, suggested_evidence_type,
        implementation_method, status, is_retired, superseded_by_control_id,
        content_version, created_at, updated_at, row_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    stmt.run(
      id,
      control.ccoCode.trim(),
      control.controlId ? control.controlId.trim() : null,
      control.activityId || null,
      control.title.trim(),
      control.objective.trim(),
      control.category,
      control.domain || null,
      control.frequency || null,
      control.baselineGuidance || null,
      control.suggestedEvidenceType || null,
      control.implementationMethod || null,
      control.status || 'DRAFT',
      control.isRetired ? 1 : 0,
      control.supersededByControlId || null,
      contentVersion,
      now,
      now
    );

    return {
      ...control,
      id,
      contentVersion,
      createdAt: now,
      updatedAt: now,
    };
  }

  public getControlById(id: string): UnifiedControl | null {
    const db = this.getDb();
    const row = db.prepare('SELECT * FROM cm_common_control_objectives WHERE id = ?').get(id);
    if (!row) return null;
    return this.mapRowToControl(row);
  }

  public getControlByControlId(controlId: string): UnifiedControl | null {
    const db = this.getDb();
    const row = db.prepare('SELECT * FROM cm_common_control_objectives WHERE control_id = ?').get(controlId);
    if (!row) return null;
    return this.mapRowToControl(row);
  }

  public getControlByCcoCode(ccoCode: string): UnifiedControl | null {
    const db = this.getDb();
    const row = db.prepare('SELECT * FROM cm_common_control_objectives WHERE cco_code = ?').get(ccoCode);
    if (!row) return null;
    return this.mapRowToControl(row);
  }

  public listControls(filter?: { category?: string; activityId?: string; status?: string }): UnifiedControl[] {
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_common_control_objectives WHERE 1=1';
    const params: any[] = [];

    if (filter?.category) {
      sql += ' AND category = ?';
      params.push(filter.category);
    }
    if (filter?.activityId) {
      sql += ' AND activity_id = ?';
      params.push(filter.activityId);
    }
    if (filter?.status) {
      sql += ' AND status = ?';
      params.push(filter.status);
    }

    sql += ' ORDER BY cco_code ASC';
    const rows = db.prepare(sql).all(...params);
    return rows.map((r: any) => this.mapRowToControl(r));
  }

  public allocateNextControlId(category: string): string {
    const categoryPrefixMap: Record<string, string> = {
      IDENTITY_AND_ACCESS: 'IAM',
      EMPLOYEE_SECURITY: 'EMP',
      ASSET_MANAGEMENT: 'AST',
      GOVERNANCE_AND_OVERSIGHT: 'GOV',
      DATA_PROTECTION: 'DAT',
      PRIVACY_MANAGEMENT: 'PRV',
      NETWORK_SECURITY: 'NET',
      ENDPOINT_SECURITY: 'END',
      CLOUD_SECURITY: 'CLD',
      VULNERABILITY_MANAGEMENT: 'VUL',
      INCIDENT_RESPONSE: 'INC',
      BUSINESS_CONTINUITY: 'BCP',
      VENDOR_RISK_MANAGEMENT: 'VRM',
      RISK_ASSESSMENT: 'RSK',
      SECURITY_AWARENESS: 'AWR',
      PHYSICAL_SECURITY: 'PHY',
      CHANGE_MANAGEMENT: 'CHG',
      AI_GOVERNANCE: 'AIG',
      AI_OPERATIONS: 'AIO',
      DATA_GOVERNANCE: 'DGO',
    };

    const prefix = categoryPrefixMap[category] || category.substring(0, 3).toUpperCase();
    const db = this.getDb();
    const rows = db.prepare(`
      SELECT control_id FROM cm_common_control_objectives
      WHERE control_id LIKE ?
    `).all(`SK-${prefix}-%`);

    let maxSeq = 0;
    for (const r of rows) {
      const match = r.control_id?.match(/SK-[A-Z0-9]+-(\d+)/);
      if (match) {
        const seq = parseInt(match[1], 10);
        if (seq > maxSeq) maxSeq = seq;
      }
    }

    const nextSeq = maxSeq + 1;
    return `SK-${prefix}-${String(nextSeq).padStart(3, '0')}`;
  }

  public retireControl(id: string, supersededByControlId?: string): UnifiedControl {
    const existing = this.getControlById(id);
    if (!existing) {
      throw new Error(`CONTROL_NOT_FOUND: Control ${id} does not exist.`);
    }

    const now = new Date().toISOString();
    const db = this.getDb();

    db.prepare(`
      UPDATE cm_common_control_objectives
      SET is_retired = 1, status = 'RETIRED', superseded_by_control_id = ?,
          updated_at = ?, row_version = row_version + 1
      WHERE id = ?
    `).run(supersededByControlId || null, now, id);

    return {
      ...existing,
      isRetired: true,
      status: 'RETIRED',
      supersededByControlId,
      updatedAt: now,
    };
  }

  public incrementVersion(
    id: string,
    updates: Partial<UnifiedControl>,
    expectedRowVersion?: number
  ): UnifiedControl {
    const existing = this.getControlById(id);
    if (!existing) {
      throw new Error(`CONTROL_NOT_FOUND: Control ${id} does not exist.`);
    }

    const db = this.getDb();
    if (expectedRowVersion !== undefined) {
      const current = db.prepare('SELECT row_version FROM cm_common_control_objectives WHERE id = ?').get(id);
      if (current && current.row_version !== expectedRowVersion) {
        const err: any = new Error(`CONFLICT: Resource was modified by another transaction. Expected version ${expectedRowVersion}, but found ${current.row_version}.`);
        err.statusCode = 409;
        err.code = 'OPTIMISTIC_LOCK_CONFLICT';
        throw err;
      }
    }

    const newVersion = existing.contentVersion + 1;
    const now = new Date().toISOString();

    const title = updates.title || existing.title;
    const objective = updates.objective || existing.objective;
    const baselineGuidance = updates.baselineGuidance !== undefined ? updates.baselineGuidance : existing.baselineGuidance;
    const frequency = updates.frequency || existing.frequency;

    db.prepare(`
      UPDATE cm_common_control_objectives
      SET title = ?, objective = ?, baseline_guidance = ?, frequency = ?,
          content_version = ?, updated_at = ?, row_version = row_version + 1
      WHERE id = ?
    `).run(title, objective, baselineGuidance, frequency, newVersion, now, id);

    return {
      ...existing,
      ...updates,
      contentVersion: newVersion,
      updatedAt: now,
    };
  }

  private mapRowToControl(row: any): UnifiedControl {
    return {
      id: row.id,
      ccoCode: row.cco_code,
      controlId: row.control_id,
      activityId: row.activity_id,
      title: row.title,
      objective: row.objective,
      category: row.category,
      domain: row.domain,
      frequency: row.frequency as ControlFrequency,
      baselineGuidance: row.baseline_guidance,
      suggestedEvidenceType: row.suggested_evidence_type,
      implementationMethod: row.implementation_method,
      status: row.status,
      isRetired: Boolean(row.is_retired),
      supersededByControlId: row.superseded_by_control_id,
      contentVersion: Number(row.content_version || 1),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

export const unifiedControlRepository = new UnifiedControlRepository();
