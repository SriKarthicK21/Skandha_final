// ============================================================================
// SKANDA UCME: BUSINESS ACTIVITY REPOSITORY
// Path: server/services/controlMapping/businessActivityRepository.ts
//
// Manages the 20 Canonical Business Operational Categories (UCME-D08).
// Net-new entity `cm_business_activities` bridging operational business
// processes to Unified Controls (Common Control Objectives).
// Dual-stack: SQLite (Desktop) & PostgreSQL (Enterprise SaaS).
// ============================================================================

import { sqliteManager } from '../../db/sqliteManager.js';
import type { BusinessActivity, BusinessActivityCategory } from './types.js';

export const VALID_BUSINESS_ACTIVITY_CATEGORIES: readonly BusinessActivityCategory[] = [
  'IDENTITY_AND_ACCESS',
  'EMPLOYEE_SECURITY',
  'ASSET_MANAGEMENT',
  'GOVERNANCE_AND_OVERSIGHT',
  'DATA_PROTECTION',
  'PRIVACY_MANAGEMENT',
  'NETWORK_SECURITY',
  'ENDPOINT_SECURITY',
  'CLOUD_SECURITY',
  'VULNERABILITY_MANAGEMENT',
  'INCIDENT_RESPONSE',
  'BUSINESS_CONTINUITY',
  'VENDOR_RISK_MANAGEMENT',
  'RISK_ASSESSMENT',
  'SECURITY_AWARENESS',
  'PHYSICAL_SECURITY',
  'CHANGE_MANAGEMENT',
  'AI_GOVERNANCE',
  'AI_OPERATIONS',
  'DATA_GOVERNANCE',
] as const;

export class BusinessActivityRepository {
  private getDb(): any {
    return sqliteManager.getDb();
  }

  public validateCategory(category: string): category is BusinessActivityCategory {
    return VALID_BUSINESS_ACTIVITY_CATEGORIES.includes(category as BusinessActivityCategory);
  }

  public createActivity(activity: Omit<BusinessActivity, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): BusinessActivity {
    if (!this.validateCategory(activity.primaryCategory)) {
      throw new Error(`INVALID_CATEGORY: '${activity.primaryCategory}' is not one of the 20 canonical business categories.`);
    }

    if (!activity.activityCode || activity.activityCode.trim().length === 0) {
      throw new Error('ACTIVITY_CODE_REQUIRED: An activity code (e.g. ACT-IAM-01) is required.');
    }

    if (!activity.name || activity.name.trim().length === 0) {
      throw new Error('NAME_REQUIRED: Business activity name is required.');
    }

    if (!activity.businessObjective || activity.businessObjective.trim().length < 10) {
      throw new Error('OBJECTIVE_REQUIRED: A substantive business objective (min 10 chars) is required.');
    }

    const id = activity.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const secondaryTags = JSON.stringify(activity.secondaryTags || []);
    const relatedRisks = JSON.stringify(activity.relatedRisks || []);

    const db = this.getDb();
    const stmt = db.prepare(`
      INSERT INTO cm_business_activities (
        id, activity_code, primary_category, secondary_tags, name,
        business_description, business_objective, suggested_department,
        suggested_owner_role, related_risks, suggested_implementation_actions,
        suggested_evidence, status, created_at, updated_at, row_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    stmt.run(
      id,
      activity.activityCode.trim(),
      activity.primaryCategory,
      secondaryTags,
      activity.name.trim(),
      activity.businessDescription || '',
      activity.businessObjective.trim(),
      activity.suggestedDepartment || null,
      activity.suggestedOwnerRole || null,
      relatedRisks,
      activity.suggestedImplementationActions || null,
      activity.suggestedEvidence || null,
      activity.status || 'ACTIVE',
      now,
      now
    );

    return {
      ...activity,
      id,
      createdAt: now,
      updatedAt: now,
    };
  }

  public getActivityById(id: string): BusinessActivity | null {
    const db = this.getDb();
    const row = db.prepare('SELECT * FROM cm_business_activities WHERE id = ?').get(id);
    if (!row) return null;
    return this.mapRowToActivity(row);
  }

  public getActivityByCode(code: string): BusinessActivity | null {
    const db = this.getDb();
    const row = db.prepare('SELECT * FROM cm_business_activities WHERE activity_code = ?').get(code);
    if (!row) return null;
    return this.mapRowToActivity(row);
  }

  public listActivities(filter?: { category?: BusinessActivityCategory; status?: string }): BusinessActivity[] {
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_business_activities WHERE 1=1';
    const params: any[] = [];

    if (filter?.category) {
      sql += ' AND primary_category = ?';
      params.push(filter.category);
    }
    if (filter?.status) {
      sql += ' AND status = ?';
      params.push(filter.status);
    }

    sql += ' ORDER BY activity_code ASC';
    const rows = db.prepare(sql).all(...params);
    return rows.map((r: any) => this.mapRowToActivity(r));
  }

  public updateActivity(
    id: string,
    updates: Partial<Omit<BusinessActivity, 'id' | 'createdAt' | 'updatedAt'>>,
    expectedRowVersion?: number
  ): BusinessActivity {
    const existing = this.getActivityById(id);
    if (!existing) {
      throw new Error(`ACTIVITY_NOT_FOUND: Business activity ${id} does not exist.`);
    }

    if (updates.primaryCategory && !this.validateCategory(updates.primaryCategory)) {
      throw new Error(`INVALID_CATEGORY: '${updates.primaryCategory}' is not one of the 20 canonical business categories.`);
    }

    const db = this.getDb();
    const now = new Date().toISOString();

    if (expectedRowVersion !== undefined) {
      const current = db.prepare('SELECT row_version FROM cm_business_activities WHERE id = ?').get(id);
      if (current && current.row_version !== expectedRowVersion) {
        const err: any = new Error(`CONFLICT: Resource was modified by another transaction. Expected version ${expectedRowVersion}, but found ${current.row_version}.`);
        err.statusCode = 409;
        err.code = 'OPTIMISTIC_LOCK_CONFLICT';
        throw err;
      }
    }

    const name = updates.name !== undefined ? updates.name.trim() : existing.name;
    const businessObjective = updates.businessObjective !== undefined ? updates.businessObjective.trim() : existing.businessObjective;
    const businessDescription = updates.businessDescription !== undefined ? updates.businessDescription : existing.businessDescription;
    const primaryCategory = updates.primaryCategory || existing.primaryCategory;
    const suggestedDepartment = updates.suggestedDepartment !== undefined ? updates.suggestedDepartment : existing.suggestedDepartment;
    const suggestedOwnerRole = updates.suggestedOwnerRole !== undefined ? updates.suggestedOwnerRole : existing.suggestedOwnerRole;
    const secondaryTags = JSON.stringify(updates.secondaryTags || existing.secondaryTags || []);
    const relatedRisks = JSON.stringify(updates.relatedRisks || existing.relatedRisks || []);
    const status = updates.status || existing.status;

    db.prepare(`
      UPDATE cm_business_activities
      SET name = ?, business_objective = ?, business_description = ?, primary_category = ?,
          suggested_department = ?, suggested_owner_role = ?, secondary_tags = ?,
          related_risks = ?, status = ?, updated_at = ?, row_version = row_version + 1
      WHERE id = ?
    `).run(
      name,
      businessObjective,
      businessDescription,
      primaryCategory,
      suggestedDepartment,
      suggestedOwnerRole,
      secondaryTags,
      relatedRisks,
      status,
      now,
      id
    );

    return {
      ...existing,
      ...updates,
      name,
      businessObjective,
      businessDescription,
      primaryCategory,
      suggestedDepartment,
      suggestedOwnerRole,
      status,
      updatedAt: now,
    };
  }

  private mapRowToActivity(row: any): BusinessActivity {
    return {
      id: row.id,
      activityCode: row.activity_code,
      primaryCategory: row.primary_category as BusinessActivityCategory,
      secondaryTags: typeof row.secondary_tags === 'string' ? JSON.parse(row.secondary_tags) : row.secondary_tags || [],
      name: row.name,
      businessDescription: row.business_description,
      businessObjective: row.business_objective,
      suggestedDepartment: row.suggested_department,
      suggestedOwnerRole: row.suggested_owner_role,
      relatedRisks: typeof row.related_risks === 'string' ? JSON.parse(row.related_risks) : row.related_risks || [],
      suggestedImplementationActions: row.suggested_implementation_actions,
      suggestedEvidence: row.suggested_evidence,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

export const businessActivityRepository = new BusinessActivityRepository();
