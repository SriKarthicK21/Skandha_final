// ============================================================================
// SKANDA ENTERPRISE GRC: SQLITE REPOSITORY IMPLEMENTATION
// File: server/repositories/SqliteGrcRepository.ts
//
// Relational SQLite database provider implementing IGrcDataStore using node:sqlite.
// Provides ACID transactional reliability, zero setup, WAL concurrency,
// and instant in-process execution.
// ============================================================================

import crypto from 'crypto';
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
  ISO27001ControlsBreakdown
} from './types.js';
import {
  TenantEntity,
  OrganizationEntity,
  AssetEntity,
  RiskEntity,
  ControlEntity,
  EvidenceEntity,
  FindingEntity,
  SecurityExceptionEntity,
  ConnectorEntity,
  AuditLogEntity,
  ConnectorStatus
} from '../../src/db/enterpriseSchema.js';
import { sqliteManager } from '../db/sqliteManager.js';
import { Iso27001PostgresService } from '../services/iso27001PostgresService.js';

export class SqliteGrcRepository implements IGrcDataStore {
  public tenants: ITenantRepository;
  public organizations: IOrganizationRepository;
  public assets: IAssetRepository;
  public risks: IRiskRepository;
  public controls: IControlRepository;
  public evidence: IEvidenceRepository;
  public findings: IFindingRepository;
  public exceptions: IExceptionRepository;
  public connectors: IConnectorRepository;
  public auditLogs: IAuditLogRepository;

  constructor() {
    const db = sqliteManager.getDb();

    // 1. Tenants
    this.tenants = {
      getTenants: async (includeDemo = false): Promise<TenantEntity[]> => {
        const rows = sqliteManager.query<any>('SELECT * FROM tenants ORDER BY created_at DESC').rows;
        return rows.map(r => {
          const parsed = r.settings ? JSON.parse(r.settings) : {};
          return {
            id: r.id,
            tenantCode: r.tenant_code,
            name: r.name,
            slug: r.slug,
            contactEmail: r.contact_email,
            industry: r.industry_type,
            country: r.country,
            tier: r.subscription_tier,
            isActive: r.is_active === 1,
            selectedFrameworks: r.selected_frameworks ? JSON.parse(r.selected_frameworks) : parsed.selectedFrameworks || [],
            selectedFrameworkRequirements: r.selected_framework_requirements ? JSON.parse(r.selected_framework_requirements) : parsed.selectedFrameworkRequirements || [],
            ...parsed,
            createdAt: r.created_at,
            updatedAt: r.updated_at
          };
        });
      },
      getTenantById: async (id: string): Promise<TenantEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM tenants WHERE id = ? OR tenant_code = ? LIMIT 1', [id, id]).rows[0];
        if (!row) return null;
        const parsed = row.settings ? JSON.parse(row.settings) : {};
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
          ...parsed,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
      },
      createTenant: async (t: Partial<TenantEntity>): Promise<TenantEntity> => {
        const id = t.id || `tenant_${Date.now()}`;
        const code = (t as any).tenantCode || id;
        const name = t.name || 'New Enterprise';
        const now = new Date().toISOString();
        sqliteManager.execute(`
          INSERT INTO tenants (
            id, tenant_code, name, slug, contact_email, industry_type, country, subscription_tier, is_active, settings, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          code,
          name,
          (name).toLowerCase().replace(/[^a-z0-9]/g, '-'),
          t.contactEmail || 'admin@tenant.enterprise',
          (t as any).industry || t.industryType || 'Technology',
          (t as any).country || 'Global',
          (t as any).tier || t.subscriptionTier || 'ENTERPRISE',
          (t as any).isActive !== false ? 1 : 0,
          JSON.stringify(t),
          now,
          now
        ]);
        return (await this.tenants.getTenantById(id))!;
      },
      updateTenant: async (id: string, updates: Partial<TenantEntity>): Promise<TenantEntity> => {
        const existing = await this.tenants.getTenantById(id);
        const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
        sqliteManager.execute(`
          UPDATE tenants SET
            name = COALESCE(?, name),
            industry_type = COALESCE(?, industry_type),
            country = COALESCE(?, country),
            contact_email = COALESCE(?, contact_email),
            settings = ?,
            updated_at = ?
          WHERE id = ? OR tenant_code = ?
        `, [
          updates.name || null,
          (updates as any).industry || updates.industryType || null,
          updates.country || null,
          updates.contactEmail || null,
          JSON.stringify(merged),
          merged.updatedAt,
          id,
          id
        ]);
        return (await this.tenants.getTenantById(id))!;
      }
    };

    // 2. Organizations
    this.organizations = {
      getOrganizations: async (tenantId?: string): Promise<OrganizationEntity[]> => {
        const sql = tenantId
          ? 'SELECT * FROM organizations WHERE tenant_id = ? ORDER BY created_at DESC'
          : 'SELECT * FROM organizations ORDER BY created_at DESC';
        const rows = sqliteManager.query<any>(sql, tenantId ? [tenantId] : []).rows;
        return rows.map(r => ({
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
          updatedAt: r.updated_at
        }));
      },
      getOrganizationById: async (id: string): Promise<OrganizationEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM organizations WHERE id = ? LIMIT 1', [id]).rows[0];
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
          updatedAt: row.updated_at
        };
      },
      createOrganization: async (org: Partial<OrganizationEntity>): Promise<OrganizationEntity> => {
        const id = org.id || `org_${Date.now()}`;
        const now = new Date().toISOString();
        sqliteManager.execute(`
          INSERT INTO organizations (
            id, tenant_id, org_code, legal_name, display_name, country, industry, scope_statement, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          org.tenantId || 'tenant_skanda',
          (org as any).orgCode || id,
          org.legalName || 'Organization',
          org.displayName || 'Organization',
          org.country || 'Global',
          org.industry || 'Technology',
          org.scopeStatement || '',
          org.status || 'ACTIVE',
          now,
          now
        ]);
        return (await this.organizations.getOrganizationById(id))!;
      },
      updateOrganization: async (id: string, updates: Partial<OrganizationEntity>): Promise<OrganizationEntity> => {
        const now = new Date().toISOString();
        sqliteManager.execute(`
          UPDATE organizations SET
            legal_name = COALESCE(?, legal_name),
            display_name = COALESCE(?, display_name),
            scope_statement = COALESCE(?, scope_statement),
            status = COALESCE(?, status),
            updated_at = ?
          WHERE id = ?
        `, [
          updates.legalName || null,
          updates.displayName || null,
          updates.scopeStatement || null,
          updates.status || null,
          now,
          id
        ]);
        return (await this.organizations.getOrganizationById(id))!;
      }
    };

    // 3. Assets
    this.assets = {
      getAssets: async (tenantId: string): Promise<AssetEntity[]> => {
        const rows = sqliteManager.query<any>('SELECT * FROM assets WHERE tenant_id = ? ORDER BY created_at DESC', [tenantId]).rows;
        return rows.map(r => {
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
            updatedAt: r.updated_at
          };
        });
      },
      getAssetById: async (tenantId: string, id: string): Promise<AssetEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM assets WHERE tenant_id = ? AND id = ? LIMIT 1', [tenantId, id]).rows[0];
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
          updatedAt: row.updated_at
        };
      },
      createAsset: async (asset: Partial<AssetEntity>): Promise<AssetEntity> => {
        const id = asset.id || `ast_${Date.now()}`;
        const now = new Date().toISOString();
        const tenantId = asset.tenantId || 'tenant_skanda';
        sqliteManager.execute(`
          INSERT INTO assets (
            id, tenant_id, organization_id, asset_tag, name, category, criticality, owner, classification, status, data, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          tenantId,
          (asset as any).organizationId || null,
          (asset as any).assetTag || (asset as any).code || id,
          asset.name || 'Untitled Asset',
          (asset as any).category || (asset as any).type || 'Infrastructure',
          asset.criticality || 'Medium',
          (asset as any).owner || (asset as any).ownerUserId || 'SecOps',
          asset.classification || 'Internal',
          asset.status || 'Active',
          JSON.stringify(asset),
          now,
          now
        ]);
        return (await this.assets.getAssetById(tenantId, id))!;
      },
      updateAsset: async (tenantId: string, id: string, updates: Partial<AssetEntity>): Promise<AssetEntity> => {
        const existing = await this.assets.getAssetById(tenantId, id);
        const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
        sqliteManager.execute(`
          UPDATE assets SET
            name = COALESCE(?, name),
            criticality = COALESCE(?, criticality),
            status = COALESCE(?, status),
            data = ?,
            updated_at = ?
          WHERE tenant_id = ? AND id = ?
        `, [
          updates.name || null,
          updates.criticality || null,
          updates.status || null,
          JSON.stringify(merged),
          merged.updatedAt,
          tenantId,
          id
        ]);
        return (await this.assets.getAssetById(tenantId, id))!;
      }
    };

    // 4. Risks
    this.risks = {
      getRisks: async (tenantId: string): Promise<RiskEntity[]> => {
        const rows = sqliteManager.query<any>('SELECT * FROM risks WHERE tenant_id = ? ORDER BY inherent_score DESC', [tenantId]).rows;
        return rows.map(r => {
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
            updatedAt: r.updated_at
          };
        });
      },
      getRiskById: async (tenantId: string, id: string): Promise<RiskEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM risks WHERE tenant_id = ? AND (id = ? OR risk_code = ?) LIMIT 1', [tenantId, id, id]).rows[0];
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
          updatedAt: row.updated_at
        };
      },
      createRisk: async (risk: Partial<RiskEntity>): Promise<RiskEntity> => {
        const id = risk.id || `rsk_${Date.now()}`;
        const now = new Date().toISOString();
        const tenantId = risk.tenantId || 'tenant_skanda';
        const likelihood = (risk as any).likelihood || 3;
        const impact = (risk as any).impact || 3;
        const score = (risk as any).score || (risk as any).inherentScore || likelihood * impact;
        sqliteManager.execute(`
          INSERT INTO risks (
            id, tenant_id, organization_id, risk_code, title, category, description, likelihood, impact, inherent_score, residual_score, status, treatment, treatment_plan, owner, data, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          tenantId,
          (risk as any).organizationId || null,
          (risk as any).riskCode || (risk as any).code || id,
          risk.title || 'Untitled Risk',
          (risk as any).category || 'Operational',
          (risk as any).description || '',
          likelihood,
          impact,
          score,
          (risk as any).residualScore || Math.floor(score * 0.5),
          risk.status || 'Open',
          (risk as any).treatment || 'Mitigate',
          (risk as any).treatmentPlan || '',
          (risk as any).owner || 'Risk Owner',
          JSON.stringify(risk),
          now,
          now
        ]);
        return (await this.risks.getRiskById(tenantId, id))!;
      },
      updateRisk: async (tenantId: string, id: string, updates: Partial<RiskEntity>): Promise<RiskEntity> => {
        const existing = await this.risks.getRiskById(tenantId, id);
        const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
        sqliteManager.execute(`
          UPDATE risks SET
            title = COALESCE(?, title),
            status = COALESCE(?, status),
            treatment = COALESCE(?, treatment),
            treatment_plan = COALESCE(?, treatment_plan),
            likelihood = COALESCE(?, likelihood),
            impact = COALESCE(?, impact),
            inherent_score = COALESCE(?, inherent_score),
            residual_score = COALESCE(?, residual_score),
            data = ?,
            updated_at = ?
          WHERE tenant_id = ? AND (id = ? OR risk_code = ?)
        `, [
          updates.title || null,
          updates.status || null,
          (updates as any).treatment || null,
          (updates as any).treatmentPlan || null,
          updates.likelihood || null,
          updates.impact || null,
          (updates as any).score || (updates as any).inherentScore || null,
          updates.residualScore || null,
          JSON.stringify(merged),
          merged.updatedAt,
          tenantId,
          id,
          id
        ]);
        return (await this.risks.getRiskById(tenantId, id))!;
      },
      deleteRisk: async (tenantId: string, id: string): Promise<boolean> => {
        const res = sqliteManager.execute('DELETE FROM risks WHERE tenant_id = ? AND (id = ? OR risk_code = ?)', [tenantId, id, id]);
        return res.changes > 0;
      }
    };

    // 5. Controls
    this.controls = {
      getControls: async (tenantId: string): Promise<ControlEntity[]> => {
        const rows = sqliteManager.query<any>('SELECT * FROM controls WHERE tenant_id = ? ORDER BY control_code ASC', [tenantId]).rows;
        return rows.map(r => {
          const parsed = r.data ? JSON.parse(r.data) : {};
          return {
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
            ...parsed,
            createdAt: r.created_at,
            updatedAt: r.updated_at
          };
        });
      },
      getControlByCode: async (tenantId: string, code: string): Promise<ControlEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM controls WHERE tenant_id = ? AND control_code = ? LIMIT 1', [tenantId, code]).rows[0];
        if (!row) return null;
        const parsed = row.data ? JSON.parse(row.data) : {};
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
          ...parsed,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
      },
      updateControl: async (tenantId: string, code: string, updates: Partial<ControlEntity>): Promise<ControlEntity> => {
        const existing = await this.controls.getControlByCode(tenantId, code);
        const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
        sqliteManager.execute(`
          UPDATE controls SET
            status = COALESCE(?, status),
            effectiveness = COALESCE(?, effectiveness),
            implementation_status = COALESCE(?, implementation_status),
            data = ?,
            updated_at = ?
          WHERE tenant_id = ? AND control_code = ?
        `, [
          (updates as any).status || null,
          updates.effectiveness || null,
          updates.implementationStatus || null,
          JSON.stringify(merged),
          merged.updatedAt,
          tenantId,
          code
        ]);
        return (await this.controls.getControlByCode(tenantId, code))!;
      },
      getISO27001Breakdown: async (tenantId: string): Promise<ISO27001ControlsBreakdown> => {
        return Iso27001PostgresService.getControlsBreakdown(tenantId);
      }
    };

    // 6. Evidence
    this.evidence = {
      getEvidence: async (tenantId: string): Promise<EvidenceEntity[]> => {
        const rows = sqliteManager.query<any>('SELECT * FROM evidence WHERE tenant_id = ? ORDER BY created_at DESC', [tenantId]).rows;
        return rows.map(r => {
          const parsed = r.data ? JSON.parse(r.data) : {};
          return {
            id: r.id,
            tenantId: r.tenant_id,
            controlId: r.control_id,
            controlCode: r.control_code,
            title: r.title,
            fileName: r.file_name,
            filePath: r.file_path,
            sha256Hash: r.sha256_hash,
            status: r.status,
            reviewedBy: r.reviewed_by,
            reviewerNotes: r.reviewer_notes,
            ...parsed,
            createdAt: r.created_at,
            updatedAt: r.updated_at
          };
        });
      },
      getEvidenceById: async (tenantId: string, id: string): Promise<EvidenceEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM evidence WHERE tenant_id = ? AND id = ? LIMIT 1', [tenantId, id]).rows[0];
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
          sha256Hash: row.sha256_hash,
          status: row.status,
          reviewedBy: row.reviewed_by,
          reviewerNotes: row.reviewer_notes,
          ...parsed,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
      },
      createEvidence: async (ev: Partial<EvidenceEntity>): Promise<EvidenceEntity> => {
        const id = ev.id || `ev_${Date.now()}`;
        const now = new Date().toISOString();
        const tenantId = ev.tenantId || 'tenant_skanda';
        sqliteManager.execute(`
          INSERT INTO evidence (
            id, tenant_id, control_id, control_code, title, file_name, file_path, sha256_hash, status, reviewed_by, reviewer_notes, data, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          tenantId,
          ev.controlId || null,
          ev.controlCode || null,
          ev.title || 'Untitled Evidence',
          ev.fileName || '',
          (ev as any).filePath || '',
          ev.sha256Hash || crypto.createHash('sha256').update(id).digest('hex'),
          ev.status || 'Verified',
          (ev as any).reviewedBy || 'Lead Auditor',
          (ev as any).reviewerNotes || '',
          JSON.stringify(ev),
          now,
          now
        ]);
        return (await this.evidence.getEvidenceById(tenantId, id))!;
      },
      verifyEvidence: async (tenantId: string, id: string, reviewedBy: string, notes?: string): Promise<EvidenceEntity> => {
        const now = new Date().toISOString();
        sqliteManager.execute(`
          UPDATE evidence SET
            status = 'Verified',
            reviewed_by = ?,
            reviewer_notes = ?,
            updated_at = ?
          WHERE tenant_id = ? AND id = ?
        `, [reviewedBy, notes || 'Verified conforming by auditor', now, tenantId, id]);
        return (await this.evidence.getEvidenceById(tenantId, id))!;
      }
    };

    // 7. Findings
    this.findings = {
      getFindings: async (tenantId: string): Promise<FindingEntity[]> => {
        const rows = sqliteManager.query<any>('SELECT * FROM findings WHERE tenant_id = ? ORDER BY created_at DESC', [tenantId]).rows;
        return rows.map(r => {
          const parsed = r.data ? JSON.parse(r.data) : {};
          return {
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
            ...parsed,
            createdAt: r.created_at,
            updatedAt: r.updated_at
          };
        });
      },
      getFindingById: async (tenantId: string, id: string): Promise<FindingEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM findings WHERE tenant_id = ? AND (id = ? OR finding_code = ?) LIMIT 1', [tenantId, id, id]).rows[0];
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
          updatedAt: row.updated_at
        };
      },
      createFinding: async (f: Partial<FindingEntity>): Promise<FindingEntity> => {
        const id = f.id || `fnd_${Date.now()}`;
        const now = new Date().toISOString();
        const tenantId = f.tenantId || 'tenant_skanda';
        sqliteManager.execute(`
          INSERT INTO findings (
            id, tenant_id, finding_code, title, severity, category, status, root_cause, remediation_plan, due_date, data, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          tenantId,
          f.findingCode || id,
          f.title || 'Untitled Finding',
          f.severity || 'Minor NC',
          (f as any).category || 'ISMS',
          f.status || 'Open',
          f.rootCause || '',
          f.remediationPlan || '',
          (f as any).dueDate || '',
          JSON.stringify(f),
          now,
          now
        ]);
        return (await this.findings.getFindingById(tenantId, id))!;
      },
      updateFinding: async (tenantId: string, id: string, updates: Partial<FindingEntity>): Promise<FindingEntity> => {
        const existing = await this.findings.getFindingById(tenantId, id);
        const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
        sqliteManager.execute(`
          UPDATE findings SET
            status = COALESCE(?, status),
            root_cause = COALESCE(?, root_cause),
            remediation_plan = COALESCE(?, remediation_plan),
            due_date = COALESCE(?, due_date),
            data = ?,
            updated_at = ?
          WHERE tenant_id = ? AND (id = ? OR finding_code = ?)
        `, [
          updates.status || null,
          updates.rootCause || null,
          updates.remediationPlan || null,
          (updates as any).dueDate || null,
          JSON.stringify(merged),
          merged.updatedAt,
          tenantId,
          id,
          id
        ]);
        return (await this.findings.getFindingById(tenantId, id))!;
      }
    };

    // 8. Exceptions
    this.exceptions = {
      getExceptions: async (tenantId: string): Promise<SecurityExceptionEntity[]> => {
        const rows = sqliteManager.query<any>('SELECT * FROM security_exceptions WHERE tenant_id = ? ORDER BY created_at DESC', [tenantId]).rows;
        return rows.map(r => {
          const parsed = r.data ? JSON.parse(r.data) : {};
          return {
            id: r.id,
            tenantId: r.tenant_id,
            exceptionCode: r.exception_code,
            title: r.title,
            reason: r.reason,
            compensatingControls: r.compensating_controls,
            approvedBy: r.approved_by,
            expiryDate: r.expiry_date,
            status: r.status,
            ...parsed,
            createdAt: r.created_at,
            updatedAt: r.updated_at
          };
        });
      },
      getExceptionById: async (tenantId: string, id: string): Promise<SecurityExceptionEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM security_exceptions WHERE tenant_id = ? AND id = ? LIMIT 1', [tenantId, id]).rows[0];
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
          updatedAt: row.updated_at
        };
      },
      createException: async (ex: Partial<SecurityExceptionEntity>): Promise<SecurityExceptionEntity> => {
        const id = ex.id || `exc_${Date.now()}`;
        const now = new Date().toISOString();
        const tenantId = ex.tenantId || 'tenant_skanda';
        sqliteManager.execute(`
          INSERT INTO security_exceptions (
            id, tenant_id, exception_code, title, reason, compensating_controls, approved_by, expiry_date, status, data, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          tenantId,
          ex.exceptionCode || id,
          ex.title || 'Security Exception',
          (ex as any).reason || 'Operational necessity',
          ex.compensatingControls || '',
          (ex as any).approvedBy || 'CISO',
          (ex as any).expiryDate || '',
          (ex as any).status || 'Pending Approval',
          JSON.stringify(ex),
          now,
          now
        ]);
        return (await this.exceptions.getExceptionById(tenantId, id))!;
      }
    };

    // 9. Connectors
    this.connectors = {
      getConnectors: async (tenantId: string): Promise<ConnectorEntity[]> => {
        const rows = sqliteManager.query<any>('SELECT * FROM connectors WHERE tenant_id = ? ORDER BY provider ASC', [tenantId]).rows;
        return rows.map(r => {
          const parsed = r.config ? JSON.parse(r.config) : {};
          return {
            id: r.id,
            tenantId: r.tenant_id,
            provider: r.provider,
            status: r.status as ConnectorStatus,
            healthScore: r.health_score,
            lastSyncAt: r.last_sync_at,
            errorMessage: r.error_message,
            ...parsed,
            createdAt: r.created_at,
            updatedAt: r.updated_at
          };
        });
      },
      getConnector: async (tenantId: string, provider: string): Promise<ConnectorEntity | null> => {
        const row = sqliteManager.query<any>('SELECT * FROM connectors WHERE tenant_id = ? AND provider = ? LIMIT 1', [tenantId, provider]).rows[0];
        if (!row) return null;
        const parsed = row.config ? JSON.parse(row.config) : {};
        return {
          id: row.id,
          tenantId: row.tenant_id,
          provider: row.provider,
          status: row.status as ConnectorStatus,
          healthScore: row.health_score,
          lastSyncAt: row.last_sync_at,
          errorMessage: row.error_message,
          ...parsed,
          createdAt: row.created_at,
          updatedAt: row.updated_at
        };
      },
      updateConnectorStatus: async (
        tenantId: string,
        provider: string,
        status: ConnectorStatus,
        healthScore: number,
        errorMessage?: string
      ): Promise<ConnectorEntity> => {
        const now = new Date().toISOString();
        const id = `conn_${provider.toLowerCase()}`;
        sqliteManager.execute(`
          INSERT INTO connectors (
            id, tenant_id, provider, status, health_score, last_sync_at, error_message, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(tenant_id, provider) DO UPDATE SET
            status = excluded.status,
            health_score = excluded.health_score,
            last_sync_at = excluded.last_sync_at,
            error_message = excluded.error_message,
            updated_at = excluded.updated_at
        `, [
          id,
          tenantId,
          provider,
          status,
          healthScore,
          now,
          errorMessage || null,
          now,
          now
        ]);
        return (await this.connectors.getConnector(tenantId, provider))!;
      }
    };

    // 10. Audit Logs
    this.auditLogs = {
      recordEvent: async (event: Omit<AuditLogEntity, 'id' | 'timestamp' | 'integrityHash'>): Promise<AuditLogEntity> => {
        const id = `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
        const now = new Date().toISOString();
        const hash = crypto.createHash('sha256').update(`${id}:${event.tenantId}:${event.action}:${now}`).digest('hex');
        sqliteManager.execute(`
          INSERT INTO audit_logs (
            id, tenant_id, action, entity_type, entity_id, actor, details, timestamp, integrity_hash
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          id,
          event.tenantId,
          event.action,
          event.entityType,
          event.entityId,
          event.actor,
          event.details || '',
          now,
          hash
        ]);
        return {
          id,
          ...event,
          timestamp: now,
          integrityHash: hash
        };
      },
      getAuditLogs: async (tenantId: string, limit = 100): Promise<AuditLogEntity[]> => {
        const rows = sqliteManager.query<any>(
          'SELECT * FROM audit_logs WHERE tenant_id = ? ORDER BY timestamp DESC LIMIT ?',
          [tenantId, limit]
        ).rows;
        return rows.map(r => ({
          id: r.id,
          tenantId: r.tenant_id,
          action: r.action,
          entityType: r.entity_type,
          entityId: r.entity_id,
          actor: r.actor,
          details: r.details,
          ipAddress: r.ip_address || '127.0.0.1',
          timestamp: r.timestamp,
          integrityHash: r.integrity_hash
        }));
      }
    };
  }

  public getStorageType(): any {
    return 'SQLITE_RELATIONAL';
  }

  public async getStats() {
    const health = sqliteManager.healthCheck();
    return {
      tenantCount: health.tableStats.tenants || 0,
      riskCount: health.tableStats.risks || 0,
      evidenceCount: health.tableStats.evidence || 0,
      controlCount: health.tableStats.controls || 0,
      findingCount: health.tableStats.findings || 0,
      auditLogCount: health.tableStats.audit_logs || 0,
      lastSyncedAt: health.timestamp,
      checksum: `sqlite-${health.fileSizeBytes}-${health.tablesCount}`
    };
  }
}
