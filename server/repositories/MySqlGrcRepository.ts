// ============================================================================
// SKANDA ENTERPRISE GRC: MYSQL REPOSITORY IMPLEMENTATION
// File: server/repositories/MySqlGrcRepository.ts
//
// Relational MySQL database provider implementing IGrcDataStore using mysql2.
// Provides ACID transactional reliability, enterprise-grade scalability,
// and full MySQL feature set compatibility.
// ============================================================================

import mysql from 'mysql2/promise';
import {
  IGrcDataStore,
  ITenantRepository,
  IOrganizationRepository,
  IAssetRepository,
  IRiskRepository,
  IControlRepository,
  IEvidenceRepository,
  IFindingRepository,
  IExceptionRepository,
  IConnectorRepository,
  IAuditLogRepository,
} from './types.js';

// MySQL connection pool configuration interface
interface MySqlConnectionConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  connectionLimit: number;
  queueLimit: number;
  enableKeepAlive: boolean;
  keepAliveInitialDelay: number;
}

// Base repository class with common MySQL utility methods
abstract class MySqlBaseRepository {
  protected pool: mysql.Pool;
  private connectionConfig: MySqlConnectionConfig;

  constructor(config: MySqlConnectionConfig) {
    this.connectionConfig = config;
    this.pool = mysql.createPool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      connectionLimit: config.connectionLimit || 10,
      queueLimit: config.queueLimit || 0,
      enableKeepAlive: config.enableKeepAlive !== false,
      keepAliveInitialDelay: config.keepAliveInitialDelay || 30000,
    });

    // Validate connection on creation
    this.pool.getConnection().catch(err => {
      console.error('[MySqlBaseRepository] Failed to create initial MySQL connection:', err.message);
    });
  }

  protected async execute<T = any>(sql: string, params: unknown[] = []): Promise<{ rows: T[]; rowCount: number }> {
    const [rows, fieldData] = await this.pool.execute<T[]>(sql, params);
    return { rows, rowCount: Array.isArray(rows) ? rows.length : 0 };
  }

  protected async executeSingle(sql: string, params: unknown[] = []): Promise<[any, mysql.FieldPacket?]> {
    const [rows] = await this.pool.execute(sql, params);
    return [rows, undefined];
  }

  protected async executeMany(sql: string, paramsList: unknown[][]): Promise<{ changes: number; affectedRows: number }[]> {
    const results: { changes: number; affectedRows: number }[] = [];
    for (const params of paramsList) {
      const [[row]] = await this.pool.execute(sql, params);
      results.push({
        changes: row?.changes || 0,
        affectedRows: row?.affectedRows || 0,
      });
    }
    return results;
  }

  protected async queryOne<T = any>(sql: string, params: unknown[] = []): Promise<T | null> {
    const [{ }] = await this.pool.execute<T[]>(sql, params);
    return {} as T || null;
  }

  protected async queryFirstRow<T = any>(sql: string, params: unknown[] = []): Promise<T | null> {
    const [rows] = await this.pool.execute<T[]>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  protected async close(): Promise<void> {
    await this.pool.end();
  }
}

// MySQL GRC Repository implementing IGrcDataStore
export class MySqlGrcRepository extends MySqlBaseRepository {
  constructor(config: MySqlConnectionConfig) {
    super(config);
  }

  // 1. Tenants
  public async getTenants(includeDemo: boolean = false): Promise<any[]> {
    const sql = `SELECT * FROM tenants ${includeDemo ? '' : 'WHERE is_active = 1'} ORDER BY created_at DESC`;
    const { rows } = await this.execute(sql);
    return rows.map((r: any) => ({
      id: r.id,
      tenantCode: r.tenant_code,
      name: r.name,
      slug: r.slug,
      contactEmail: r.contact_email,
      industry: r.industry_type,
      country: r.country,
      tier: r.subscription_tier,
      isActive: r.is_active === 1,
      selectedFrameworks: r.selected_frameworks ? JSON.parse(r.selected_frameworks) : [],
      selectedFrameworkRequirements: r.selected_framework_requirements ? JSON.parse(r.selected_framework_requirements) : [],
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public async getTenantById(id: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM tenants WHERE id = ? OR tenant_code = ? LIMIT 1',
      [id, id]
    );
    if (!row) return null;
    // Handle both row object and array formats
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    return {
      id: row.id,
      tenantCode: row.tenant_code,
      name: row.name,
      slug: row.slug,
      contactEmail: row.contact_email,
      industry: row.industry_type,
      country: row.country,
      tier: row.subscription_tier,
      isActive: row.is_active === 1,
      ...(row.settings ? JSON.parse(row.settings) : {}),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async createTenant(t: any): Promise<any> {
    const id = t.id || `tenant_${Date.now()}`;
    const code = t.tenantCode || id;
    const name = t.name || 'New Enterprise';
    const now = new Date().toISOString();
    const settingsJson = t.settings ? JSON.stringify(t.settings) : '{}';

    const [{ changes }] = await this.executeSingle(
      `INSERT INTO tenants (
        id, tenant_code, name, slug, contact_email, industry_type, country,
        subscription_tier, is_active, settings, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, code, name, (name || '').toLowerCase().replace(/[^a-z0-9]/g, '-'),
        t.contactEmail || 'admin@tenant.enterprise',
        t.industry || 'Technology', t.country || 'Global',
        t.tier || 'ENTERPRISE', t.isActive !== false ? 1 : 0, settingsJson, now, now]
    );

    return this.getTenantById(id);
  }

  public async updateTenant(id: string, updates: any): Promise<any> {
    const existing = await this.getTenantById(id);
    const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };

    const settingsJson = merged.settings ? JSON.stringify(merged.settings) : '{}';

    await this.execute(
      `UPDATE tenants SET
        name = COALESCE(?, name),
        industry_type = COALESCE(?, industry_type),
        country = COALESCE(?, country),
        contact_email = COALESCE(?, contact_email),
        settings = ?,
        updated_at = ?
       WHERE id = ? OR tenant_code = ?`,
      [
        updates.name || merged.name,
        (updates as any).industry || merged.industry || null,
        updates.country || merged.country || null,
        updates.contactEmail || merged.contactEmail || null,
        settingsJson,
        merged.updatedAt,
        id,
        id
      ]
    );

    return this.getTenantById(id);
  }

  // 2. Organizations
  public async getOrganizations(tenantId?: string): Promise<any[]> {
    const sql = tenantId
      ? 'SELECT * FROM organizations WHERE tenant_id = ? ORDER BY created_at DESC'
      : 'SELECT * FROM organizations ORDER BY created_at DESC';
    const { rows } = await this.execute(sql, tenantId ? [tenantId] : []);
    return rows.map((r: any) => ({
      id: r.id,
      tenantId: r.tenant_id,
      legalName: r.legal_name || 'Organization',
      displayName: r.display_name || r.legal_name || 'Organization',
      country: r.country || 'Global',
      industry: r.industry || 'Technology',
      headquartersAddress: r.headquarters_address ? JSON.parse(r.headquarters_address) : {},
      scopeStatement: r.scope_statement || '',
      status: (r.status as 'ACTIVE' | 'ARCHIVED') || 'ACTIVE',
      configurationStatus: r.configuration_status || 'CONFIGURED',
      isDemo: Boolean(r.is_demo),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public async getOrganizationById(id: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM organizations WHERE id = ? LIMIT 1',
      [id]
    );
    if (!row) return null;
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    return {
      id: row.id,
      tenantId: row.tenant_id,
      legalName: row.legal_name || 'Organization',
      displayName: row.display_name || row.legal_name || 'Organization',
      country: row.country || 'Global',
      industry: row.industry || 'Technology',
      headquartersAddress: row.headquarters_address ? JSON.parse(row.headquarters_address) : {},
      scopeStatement: row.scope_statement || '',
      status: (row.status as 'ACTIVE' | 'ARCHIVED') || 'ACTIVE',
      configurationStatus: row.configuration_status || 'CONFIGURED',
      isDemo: Boolean(row.is_demo),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async createOrganization(org: any): Promise<any> {
    const id = org.id || `org_${Date.now()}`;
    const now = new Date().toISOString();

    await this.execute(
      `INSERT INTO organizations (
        id, tenant_id, org_code, legal_name, display_name, country, industry,
        scope_statement, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, org.tenantId || 'tenant_skanda', (org as any).orgCode || id,
        org.legalName || 'Organization', org.displayName || 'Organization',
        org.country || 'Global', org.industry || 'Technology',
        org.scopeStatement || '', org.status || 'ACTIVE', now, now]
    );

    return this.getOrganizationById(id);
  }

  public async updateOrganization(id: string, updates: any): Promise<any> {
    const now = new Date().toISOString();

    await this.execute(
      `UPDATE organizations SET
        legal_name = COALESCE(?, legal_name),
        display_name = COALESCE(?, display_name),
        scope_statement = COALESCE(?, scope_statement),
        status = COALESCE(?, status),
        updated_at = ?
       WHERE id = ?`,
      [
        updates.legalName || null,
        updates.displayName || null,
        updates.scopeStatement || null,
        updates.status || null,
        now,
        id
      ]
    );

    return this.getOrganizationById(id);
  }

  // 3. Assets
  public async getAssets(tenantId: string): Promise<any[]> {
    const { rows } = await this.execute(
      'SELECT * FROM assets WHERE tenant_id = ? ORDER BY created_at DESC',
      [tenantId]
    );
    return rows.map((r: any) => {
      const parsed = r.data ? JSON.parse(r.data) : {};
      return {
        id: r.id,
        tenantId: r.tenant_id,
        organizationId: r.organization_id,
        assetTag: r.asset_tag,
        name: r.name,
        category: r.category,
        criticality: r.criticality,
        owner: r.owner,
        classification: r.classification,
        status: r.status,
        ...parsed,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
  }

  public async getAssetById(tenantId: string, id: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM assets WHERE tenant_id = ? AND id = ? LIMIT 1',
      [tenantId, id]
    );
    if (!row) return null;
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    const parsed = row.data ? JSON.parse(row.data) : {};
    return {
      id: row.id,
      tenantId: row.tenant_id,
      organizationId: row.organization_id,
      assetTag: row.asset_tag,
      name: row.name,
      category: row.category,
      criticality: row.criticality,
      owner: row.owner,
      classification: row.classification,
      status: row.status,
      ...parsed,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async createAsset(asset: any): Promise<any> {
    const id = asset.id || `ast_${Date.now()}`;
    const now = new Date().toISOString();
    const tenantId = asset.tenantId || 'tenant_skanda';

    await this.execute(
      `INSERT INTO assets (
        id, tenant_id, organization_id, asset_tag, name, category, criticality,
        owner, classification, status, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, tenantId, (asset as any).organizationId || null,
        (asset as any).assetTag || (asset as any).code || id,
        asset.name || 'Untitled Asset',
        (asset as any).category || (asset as any).type || 'Infrastructure',
        asset.criticality || 'Medium',
        (asset as any).owner || (asset as any).ownerUserId || 'SecOps',
        asset.classification || 'Internal',
        asset.status || 'Active',
        JSON.stringify(asset), now, now]
    );

    return this.getAssetById(tenantId, id);
  }

  public async updateAsset(tenantId: string, id: string, updates: any): Promise<any> {
    const existing = await this.getAssetById(tenantId, id);
    const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };

    await this.execute(
      `UPDATE assets SET
        name = COALESCE(?, name),
        criticality = COALESCE(?, criticality),
        status = COALESCE(?, status),
        data = ?,
        updated_at = ?
       WHERE tenant_id = ? AND id = ?`,
      [
        updates.name || merged.name,
        updates.criticality || merged.criticality || null,
        updates.status || merged.status || null,
        JSON.stringify(merged),
        merged.updatedAt,
        tenantId,
        id
      ]
    );

    return this.getAssetById(tenantId, id);
  }

  // 4. Risks
  public async getRisks(tenantId: string): Promise<any[]> {
    const { rows } = await this.execute(
      'SELECT * FROM risks WHERE tenant_id = ? ORDER BY inherent_score DESC',
      [tenantId]
    );
    return rows.map((r: any) => {
      const parsed = r.data ? JSON.parse(r.data) : {};
      return {
        id: r.id,
        tenantId: r.tenant_id,
        riskCode: r.risk_code,
        title: r.title,
        category: r.category,
        description: r.description,
        likelihood: r.likelihood,
        impact: r.impact,
        score: r.inherent_score,
        residualScore: r.residual_score,
        status: r.status,
        treatment: r.treatment,
        treatmentPlan: r.treatment_plan,
        owner: r.owner,
        ...parsed,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
  }

  public async getRiskById(tenantId: string, id: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM risks WHERE tenant_id = ? AND (id = ? OR risk_code = ?) LIMIT 1',
      [tenantId, id, id]
    );
    if (!row) return null;
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    const parsed = row.data ? JSON.parse(row.data) : {};
    return {
      id: row.id,
      tenantId: row.tenant_id,
      riskCode: row.risk_code,
      title: row.title,
      category: row.category,
      description: row.description,
      likelihood: row.likelihood,
      impact: row.impact,
      score: row.inherent_score,
      residualScore: row.residual_score,
      status: row.status,
      treatment: row.treatment,
      treatmentPlan: row.treatment_plan,
      owner: row.owner,
      ...parsed,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async createRisk(risk: any): Promise<any> {
    const id = risk.id || `rsk_${Date.now()}`;
    const now = new Date().toISOString();
    const tenantId = risk.tenantId || 'tenant_skanda';
    const likelihood = (risk as any).likelihood || 3;
    const impact = (risk as any).impact || 3;
    const score = (risk as any).score || (risk as any).inherentScore || likelihood * impact;

    await this.execute(
      `INSERT INTO risks (
        id, tenant_id, organization_id, risk_code, title, category, description,
        likelihood, impact, inherent_score, residual_score, status, treatment,
        treatment_plan, owner, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, tenantId, (risk as any).organizationId || null,
        (risk as any).riskCode || (risk as any).code || id,
        risk.title || 'Untitled Risk',
        (risk as any).category || 'Operational',
        (risk as any).description || '',
        likelihood, impact, score,
        (risk as any).residualScore || Math.floor(score * 0.5),
        risk.status || 'Open',
        (risk as any).treatment || 'Mitigate',
        (risk as any).treatmentPlan || '',
        (risk as any).owner || 'Risk Owner',
        JSON.stringify(risk), now, now]
    );

    return this.getRiskById(tenantId, id);
  }

  public async updateRisk(tenantId: string, id: string, updates: any): Promise<any> {
    const existing = await this.getRiskById(tenantId, id);
    const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };

    await this.execute(
      `UPDATE risks SET
        organization_id = COALESCE(?, organization_id),
        risk_code = COALESCE(?, risk_code),
        title = COALESCE(?, title),
        category = COALESCE(?, category),
        description = COALESCE(?, description),
        likelihood = COALESCE(?, likelihood),
        impact = COALESCE(?, impact),
        inherent_score = COALESCE(?, inherent_score),
        residual_score = COALESCE(?, residual_score),
        status = COALESCE(?, status),
        treatment = COALESCE(?, treatment),
        treatment_plan = COALESCE(?, treatment_plan),
        owner = COALESCE(?, owner),
        data = ?,
        updated_at = ?
       WHERE tenant_id = ? AND (id = ? OR risk_code = ?)`,
      [
        merged.organizationId || null,
        (updates as any).riskCode || merged.riskCode || null,
        merged.title,
        (updates as any).category || merged.category || null,
        merged.description,
        (updates as any).likelihood || merged.likelihood || null,
        (updates as any).impact || merged.impact || null,
        merged.score || merged.inherentScore || null,
        merged.residualScore || null,
        merged.status,
        merged.treatment,
        merged.treatmentPlan || null,
        merged.owner,
        JSON.stringify(merged),
        merged.updatedAt,
        tenantId,
        id,
        id
      ]
    );

    return this.getRiskById(tenantId, id);
  }

  // 5. Controls
  public async getControls(tenantId: string): Promise<any[]> {
    const { rows } = await this.execute(
      'SELECT * FROM controls WHERE tenant_id = ? ORDER BY created_at DESC',
      [tenantId]
    );
    return rows.map((r: any) => ({
      id: r.id,
      tenantId: r.tenant_id,
      controlCode: r.control_code,
      standard: r.standard,
      title: r.title,
      category: r.category,
      description: r.description,
      status: r.status,
      effectiveness: r.effectiveness,
      implementationStatus: r.implementation_status,
      owner: r.owner,
      data: r.data ? JSON.parse(r.data) : {},
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public async getControlByCode(tenantId: string, code: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM controls WHERE tenant_id = ? AND control_code = ? LIMIT 1',
      [tenantId, code]
    );
    if (!row) return null;
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    return {
      id: row.id,
      tenantId: row.tenant_id,
      controlCode: row.control_code,
      standard: row.standard,
      title: row.title,
      category: row.category,
      description: row.description,
      status: row.status,
      effectiveness: row.effectiveness,
      implementationStatus: row.implementation_status,
      owner: row.owner,
      data: row.data ? JSON.parse(row.data) : {},
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async updateControl(tenantId: string, code: string, updates: any): Promise<any> {
    const existing = await this.getControlByCode(tenantId, code);
    const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };

    await this.execute(
      `UPDATE controls SET
        title = COALESCE(?, title),
        category = COALESCE(?, category),
        description = COALESCE(?, description),
        status = COALESCE(?, status),
        effectiveness = COALESCE(?, effectiveness),
        implementation_status = COALESCE(?, implementation_status),
        owner = COALESCE(?, owner),
        data = ?,
        updated_at = ?
       WHERE tenant_id = ? AND control_code = ?`,
      [
        merged.title,
        merged.category,
        merged.description,
        merged.status,
        merged.effectiveness,
        merged.implementationStatus || merged.implementation_status || null,
        merged.owner,
        JSON.stringify(merged),
        merged.updatedAt,
        tenantId,
        code
      ]
    );

    return this.getControlByCode(tenantId, code);
  }

  // 6. Evidence
  public async getEvidence(tenantId: string): Promise<any[]> {
    const { rows } = await this.execute(
      'SELECT * FROM evidence WHERE tenant_id = ? ORDER BY created_at DESC',
      [tenantId]
    );
    return rows.map((r: any) => ({
      id: r.id,
      tenantId: r.tenant_id,
      controlId: r.control_id,
      controlCode: r.control_code,
      title: r.title,
      fileName: r.file_name,
      filePath: r.file_path,
      sha256Hash: r.sha256_hash || r.hash || '',
      status: r.status,
      reviewedBy: r.reviewed_by,
      reviewerNotes: r.reviewer_notes || '',
      data: r.data ? JSON.parse(r.data) : {},
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public async getEvidenceById(tenantId: string, id: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM evidence WHERE tenant_id = ? AND id = ? LIMIT 1',
      [tenantId, id]
    );
    if (!row) return null;
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    const parsed = row.data ? JSON.parse(row.data) : {};
    return {
      id: row.id,
      tenantId: row.tenant_id,
      controlId: row.control_id,
      controlCode: row.control_code,
      title: row.title,
      fileName: row.file_name,
      filePath: row.file_path,
      sha256Hash: row.sha256_hash || row.hash || '',
      status: row.status,
      reviewedBy: row.reviewed_by,
      reviewerNotes: row.reviewer_notes || '',
      ...parsed,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async createEvidence(evidence: any): Promise<any> {
    const id = evidence.id || `evd_${Date.now()}`;
    const now = new Date().toISOString();
    const tenantId = evidence.tenantId || 'tenant_skanda';

    await this.execute(
      `INSERT INTO evidence (
        id, tenant_id, control_id, control_code, title, file_name, file_path,
        sha256_hash, status, reviewed_by, reviewer_notes, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, tenantId, evidence.controlId || '', evidence.controlCode || '',
        evidence.title, evidence.fileName || '', evidence.filePath || '',
        evidence.sha256Hash || evidence.hash || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        evidence.status || 'Verified', evidence.reviewedBy || 'Lead Auditor',
        evidence.reviewerNotes || evidence.reviewNotes || '',
        JSON.stringify(evidence), now, now]
    );

    return this.getEvidenceById(tenantId, id);
  }

  public async updateEvidence(tenantId: string, id: string, updates: any): Promise<any> {
    const existing = await this.getEvidenceById(tenantId, id);
    const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };

    await this.execute(
      `UPDATE evidence SET
        title = COALESCE(?, title),
        control_id = COALESCE(?, control_id),
        control_code = COALESCE(?, control_code),
        file_name = COALESCE(?, file_name),
        file_path = COALESCE(?, file_path),
        sha256_hash = COALESCE(?, sha256_hash),
        status = COALESCE(?, status),
        reviewed_by = COALESCE(?, reviewed_by),
        reviewer_notes = COALESCE(?, reviewer_notes),
        data = ?,
        updated_at = ?
       WHERE tenant_id = ? AND id = ?`,
      [
        merged.title,
        merged.controlId || null,
        merged.controlCode || null,
        merged.fileName || null,
        merged.filePath || null,
        merged.sha256Hash || null,
        merged.status,
        merged.reviewedBy || null,
        merged.reviewerNotes || null,
        JSON.stringify(merged),
        merged.updatedAt,
        tenantId,
        id
      ]
    );

    return this.getEvidenceById(tenantId, id);
  }

  // 7. Findings
  public async getFindings(tenantId: string): Promise<any[]> {
    const { rows } = await this.execute(
      'SELECT * FROM findings WHERE tenant_id = ? ORDER BY created_at DESC',
      [tenantId]
    );
    return rows.map((r: any) => ({
      id: r.id,
      tenantId: r.tenant_id,
      findingCode: r.finding_code,
      title: r.title,
      severity: r.severity,
      category: r.category,
      status: r.status,
      rootCause: r.root_cause,
      remediationPlan: r.remediation_plan,
      dueDate: r.due_date,
      data: r.data ? JSON.parse(r.data) : {},
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public async getFindingById(tenantId: string, id: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM findings WHERE tenant_id = ? AND (id = ? OR finding_code = ?) LIMIT 1',
      [tenantId, id, id]
    );
    if (!row) return null;
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    const parsed = row.data ? JSON.parse(row.data) : {};
    return {
      id: row.id,
      tenantId: row.tenant_id,
      findingCode: row.finding_code,
      title: row.title,
      severity: row.severity,
      category: row.category,
      status: row.status,
      rootCause: row.root_cause,
      remediationPlan: row.remediation_plan,
      dueDate: row.due_date,
      ...parsed,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async createFinding(finding: any): Promise<any> {
    const id = finding.id || `find_${Date.now()}`;
    const now = new Date().toISOString();
    const tenantId = finding.tenantId || 'tenant_skanda';

    await this.execute(
      `INSERT INTO findings (
        id, tenant_id, finding_code, title, severity, category, status,
        root_cause, remediation_plan, due_date, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, tenantId, finding.findingCode || finding.id || '',
        finding.title || 'Untitled Finding',
        finding.severity || 'Medium',
        finding.category || 'ISMS',
        finding.status || 'Open',
        finding.rootCause || '',
        finding.remediationPlan || '',
        finding.dueDate || finding.dueDate || '',
        JSON.stringify(finding), now, now]
    );

    return this.getFindingById(tenantId, id);
  }

  public async updateFinding(tenantId: string, id: string, updates: any): Promise<any> {
    const existing = await this.getFindingById(tenantId, id);
    const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };

    await this.execute(
      `UPDATE findings SET
        title = COALESCE(?, title),
        severity = COALESCE(?, severity),
        category = COALESCE(?, category),
        status = COALESCE(?, status),
        root_cause = COALESCE(?, root_cause),
        remediation_plan = COALESCE(?, remediation_plan),
        due_date = COALESCE(?, due_date),
        data = ?,
        updated_at = ?
       WHERE tenant_id = ? AND (id = ? OR finding_code = ?)`,
      [
        merged.title,
        merged.severity,
        merged.category,
        merged.status,
        merged.rootCause || null,
        merged.remediationPlan || null,
        merged.dueDate || null,
        JSON.stringify(merged),
        merged.updatedAt,
        tenantId,
        id,
        id
      ]
    );

    return this.getFindingById(tenantId, id);
  }

  // 8. Security Exceptions
  public async getExceptions(tenantId: string): Promise<any[]> {
    const { rows } = await this.execute(
      'SELECT * FROM security_exceptions WHERE tenant_id = ? ORDER BY created_at DESC',
      [tenantId]
    );
    return rows.map((r: any) => ({
      id: r.id,
      tenantId: r.tenant_id,
      exceptionCode: r.exception_code,
      title: r.title,
      reason: r.reason,
      compensatingControls: r.compensating_controls,
      approvedBy: r.approved_by,
      expiryDate: r.expiry_date,
      status: r.status,
      data: r.data ? JSON.parse(r.data) : {},
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public async getExceptionById(tenantId: string, id: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM security_exceptions WHERE tenant_id = ? AND (id = ? OR exception_code = ?) LIMIT 1',
      [tenantId, id, id]
    );
    if (!row) return null;
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    const parsed = row.data ? JSON.parse(row.data) : {};
    return {
      id: row.id,
      tenantId: row.tenant_id,
      exceptionCode: row.exception_code,
      title: row.title,
      reason: row.reason,
      compensatingControls: row.compensating_controls,
      approvedBy: row.approved_by,
      expiryDate: row.expiry_date,
      status: row.status,
      ...parsed,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async createException(exception: any): Promise<any> {
    const id = exception.id || `exc_${Date.now()}`;
    const now = new Date().toISOString();
    const tenantId = exception.tenantId || 'tenant_skanda';

    await this.execute(
      `INSERT INTO security_exceptions (
        id, tenant_id, exception_code, title, reason, compensating_controls,
        approved_by, expiry_date, status, data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, tenantId, exception.exceptionCode || exception.code || '',
        exception.title || 'Unknown Exception',
        exception.reason || '',
        exception.compensatingControls || '',
        exception.approvedBy || 'CISO',
        exception.expiryDate || '',
        exception.status || 'Active',
        JSON.stringify(exception), now, now]
    );

    return this.getExceptionById(tenantId, id);
  }

  public async updateException(tenantId: string, id: string, updates: any): Promise<any> {
    const existing = await this.getExceptionById(tenantId, id);
    const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };

    await this.execute(
      `UPDATE security_exceptions SET
        title = COALESCE(?, title),
        reason = COALESCE(?, reason),
        compensating_controls = COALESCE(?, compensating_controls),
        approved_by = COALESCE(?, approved_by),
        expiry_date = COALESCE(?, expiry_date),
        status = COALESCE(?, status),
        data = ?,
        updated_at = ?
       WHERE tenant_id = ? AND (id = ? OR exception_code = ?)`,
      [
        merged.title,
        merged.reason,
        merged.compensatingControls || null,
        merged.approvedBy || null,
        merged.expiryDate || null,
        merged.status,
        JSON.stringify(merged),
        merged.updatedAt,
        tenantId,
        id,
        id
      ]
    );

    return this.getExceptionById(tenantId, id);
  }

  // 9. Connectors
  public async getConnectors(tenantId: string): Promise<any[]> {
    const { rows } = await this.execute(
      'SELECT * FROM connectors WHERE tenant_id = ? ORDER BY created_at DESC',
      [tenantId]
    );
    return rows.map((r: any) => ({
      id: r.id,
      tenantId: r.tenant_id,
      provider: r.provider,
      status: r.status,
      healthScore: r.health_score,
      lastSyncAt: r.last_sync_at,
      errorMessage: r.error_message,
      config: r.config ? JSON.parse(r.config) : {},
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }

  public async getConnector(tenantId: string, provider: string): Promise<any | null> {
    const [{ }] = await this.executeSingle(
      'SELECT * FROM connectors WHERE tenant_id = ? AND provider = ? LIMIT 1',
      [tenantId, provider]
    );
    if (!row) return null;
    const row = typeof row === 'object' && !Array.isArray(row) ? row : [];
    if (!row) return null;
    return {
      id: row.id,
      tenantId: row.tenant_id,
      provider: row.provider,
      status: row.status,
      healthScore: row.health_score,
      lastSyncAt: row.last_sync_at,
      errorMessage: row.error_message,
      config: row.config ? JSON.parse(row.config) : {},
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public async updateConnectorStatus(tenantId: string, provider: string, status: string, score: number, err?: string): Promise<any> {
    await this.execute(
      `UPDATE connectors SET
        status = ?,
        health_score = ?,
        error_message = ?,
        updated_at = NOW()
       WHERE tenant_id = ? AND provider = ?`,
      [status, score, err || null, tenantId, provider]
    );

    return this.getConnector(tenantId, provider);
  }

  // 10. Audit Logs
  public async recordEvent(event: any): Promise<any> {
    const id = event.id || `audit_${Date.now()}`;
    const now = new Date().toISOString();
    const tenantId = event.tenantId || 'tenant_skanda';

    await this.execute(
      `INSERT INTO audit_logs (
        id, tenant_id, action, entity_type, entity_id, actor, details, timestamp, integrity_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, tenantId, event.action || '', event.entityType || '',
        event.entityId || '', event.actor || '', event.details || '',
        now, event.integrityHash || '']
    );

    return { id, success: true };
  }

  public async getAuditLogs(tenantId: string, limit: number = 100): Promise<any[]> {
    const { rows } = await this.execute(
      `SELECT * FROM audit_logs WHERE tenant_id = ? ORDER BY timestamp DESC LIMIT ?`,
      [tenantId, limit]
    );
    return rows.map((r: any) => ({
      id: r.id,
      tenantId: r.tenant_id,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      actor: r.actor,
      details: r.details,
      timestamp: r.timestamp,
      integrityHash: r.integrity_hash,
    }));
  }
}