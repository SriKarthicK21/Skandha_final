// ============================================================================
// SKANDA UCME: FRAMEWORK & REQUIREMENT REPOSITORY
// Path: server/services/controlMapping/frameworkRequirementRepository.ts
//
// Manages Canonical GRC Framework Versions and Requirements / Controls.
// Supports Licence Classification and Paraphrase Licensing Safeguards.
// ============================================================================

import { sqliteManager } from '../../db/sqliteManager.js';
import type { LicenseClass } from './context/RequestContext.js';

export interface FrameworkVersionRecord {
  id: string;
  frameworkId: string;
  versionLabel: string;
  editionDate?: string;
  contentKind: string;
  status: 'DRAFT' | 'ACTIVE' | 'RETIRED';
  expectedRequirementCount?: number;
  expectedCountSource?: string;
  licenceClass: LicenseClass;
  activatedBy?: string;
  activatedAt?: string;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export interface RequirementRecord {
  id: string;
  frameworkVersionId: string;
  requirementCode: string;
  requirementType: string;
  parentRequirementId?: string;
  hierarchyPath: string;
  shortTitle: string;
  officialText?: string;
  skandaSummary: string;
  domain?: string;
  category?: string;
  licenceClass: LicenseClass;
  citationUrl?: string;
  countsTowardIntegrity: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export class FrameworkRequirementRepository {
  private getDb(): any {
    return sqliteManager.getDb();
  }

  public constructor() {
    this.seedCanonicalFrameworksIfEmpty();
  }

  public seedCanonicalFrameworksIfEmpty(): void {
    const db = this.getDb();
    const countRow = db.prepare('SELECT COUNT(*) as cnt FROM cm_framework_versions').get();
    if (countRow && countRow.cnt > 0) return;

    const now = new Date().toISOString();

    const seeds = [
      {
        id: 'fw-iso27001-2022',
        frameworkId: 'iso-27001',
        versionLabel: '2022',
        editionDate: '2022-10-25',
        contentKind: 'CERTIFIABLE_STANDARD',
        status: 'ACTIVE' as const,
        expectedRequirementCount: 93,
        licenceClass: 'RESTRICTED_COMMERCIAL' as LicenseClass,
        requirements: [
          {
            code: 'A.5.1',
            title: 'Policies for information security',
            summary: 'Information security policy and topic-specific policies shall be defined, approved by management, published, communicated to and acknowledged by relevant personnel and relevant interested parties, and reviewed at planned intervals.',
            domain: 'Organizational controls',
            category: 'GOVERNANCE_AND_OVERSIGHT',
          },
          {
            code: 'A.5.15',
            title: 'Access control',
            summary: 'Rules to control physical and logical access to information and other associated assets shall be established and implemented based on business and information security requirements.',
            domain: 'Organizational controls',
            category: 'IDENTITY_AND_ACCESS',
          },
          {
            code: 'A.8.2',
            title: 'Privileged access rights',
            summary: 'The allocation and use of privileged access rights shall be restricted and managed.',
            domain: 'Technological controls',
            category: 'IDENTITY_AND_ACCESS',
          },
          {
            code: 'A.8.8',
            title: 'Management of technical vulnerabilities',
            summary: 'Information about technical vulnerabilities of information systems in use shall be obtained, evaluated, and addressed with timely remediation.',
            domain: 'Technological controls',
            category: 'VULNERABILITY_MANAGEMENT',
          },
          {
            code: 'A.8.20',
            title: 'Network security',
            summary: 'Networks and network devices shall be secured, managed, and controlled to protect information in systems and applications.',
            domain: 'Technological controls',
            category: 'NETWORK_SECURITY',
          },
        ],
      },
      {
        id: 'fw-soc2-2017',
        frameworkId: 'soc-2',
        versionLabel: '2017-rev2022',
        editionDate: '2022-01-01',
        contentKind: 'CRITERIA',
        status: 'ACTIVE' as const,
        expectedRequirementCount: 64,
        licenceClass: 'RESTRICTED_COMMERCIAL' as LicenseClass,
        requirements: [
          {
            code: 'CC6.1',
            title: 'Logical Access Security Controls',
            summary: 'The entity implements logical access security software, infrastructure, and architectures over protected information assets.',
            domain: 'Common Criteria',
            category: 'IDENTITY_AND_ACCESS',
          },
          {
            code: 'CC7.1',
            title: 'Vulnerability Identification and Management',
            summary: 'To meet its objectives, the entity uses detection and monitoring procedures to identify changes to configurations and new vulnerabilities.',
            domain: 'Common Criteria',
            category: 'VULNERABILITY_MANAGEMENT',
          },
        ],
      },
      {
        id: 'fw-iso42001-2023',
        frameworkId: 'iso-42001',
        versionLabel: '2023',
        editionDate: '2023-12-15',
        contentKind: 'CERTIFIABLE_STANDARD',
        status: 'ACTIVE' as const,
        expectedRequirementCount: 38,
        licenceClass: 'RESTRICTED_COMMERCIAL' as LicenseClass,
        requirements: [
          {
            code: 'A.5.2',
            title: 'AI system impact assessment process',
            summary: 'The organization shall define and implement an AI system impact assessment process considering potential societal and human rights impacts.',
            domain: 'AI Management',
            category: 'AI_GOVERNANCE',
          },
        ],
      },
      {
        id: 'fw-nist-csf-2',
        frameworkId: 'nist-csf',
        versionLabel: '2.0',
        editionDate: '2024-02-26',
        contentKind: 'FRAMEWORK',
        status: 'ACTIVE' as const,
        expectedRequirementCount: 106,
        licenceClass: 'PUBLIC_DOMAIN' as LicenseClass,
        requirements: [
          {
            code: 'PR.AA-01',
            title: 'Identities and credentials management',
            summary: 'Identities and credentials for authorized users, services, and hardware are managed by the organization.',
            domain: 'Protect',
            category: 'IDENTITY_AND_ACCESS',
          },
        ],
      },
    ];

    for (const f of seeds) {
      db.prepare(`
        INSERT INTO cm_framework_versions (
          id, framework_id, version_label, edition_date, content_kind, status,
          expected_requirement_count, expected_count_source, licence_class,
          activated_by, activated_at, created_at, updated_at, row_version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `).run(
        f.id,
        f.frameworkId,
        f.versionLabel,
        f.editionDate,
        f.contentKind,
        f.status,
        f.expectedRequirementCount,
        'Official Publisher Catalogue',
        f.licenceClass,
        'system-seeder',
        now,
        now,
        now
      );

      for (let i = 0; i < f.requirements.length; i++) {
        const r = f.requirements[i];
        const reqId = `req-${f.frameworkId}-${r.code.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
        db.prepare(`
          INSERT INTO cm_requirements (
            id, framework_version_id, requirement_code, requirement_type,
            hierarchy_path, short_title, official_text, skanda_summary,
            domain, category, licence_class, counts_toward_integrity,
            sort_order, created_at, updated_at, row_version
          ) VALUES (?, ?, ?, 'CONTROL', ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 1)
        `).run(
          reqId,
          f.id,
          r.code,
          `${f.frameworkId}/${r.code}`,
          r.title,
          r.summary, // In seeds, summary is stored as official for test demo
          r.summary,
          r.domain,
          r.category,
          f.licenceClass,
          i + 1,
          now,
          now
        );
      }
    }
  }

  public listFrameworkVersions(filter?: { status?: string }): FrameworkVersionRecord[] {
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_framework_versions WHERE 1=1';
    const params: any[] = [];

    if (filter?.status) {
      sql += ' AND status = ?';
      params.push(filter.status);
    }

    sql += ' ORDER BY framework_id ASC, version_label DESC';
    const rows = db.prepare(sql).all(...params);
    return rows.map((r: any) => this.mapRowToFrameworkVersion(r));
  }

  public getFrameworkVersion(id: string): FrameworkVersionRecord | null {
    const db = this.getDb();
    const row = db.prepare('SELECT * FROM cm_framework_versions WHERE id = ?').get(id);
    if (!row) return null;
    return this.mapRowToFrameworkVersion(row);
  }

  public createFrameworkVersion(data: {
    frameworkId: string;
    versionLabel: string;
    editionDate?: string;
    contentKind: string;
    status?: 'DRAFT' | 'ACTIVE' | 'RETIRED';
    expectedRequirementCount?: number;
    expectedCountSource?: string;
    licenceClass: LicenseClass;
    activatedBy?: string;
  }): FrameworkVersionRecord {
    const id = `fw-${data.frameworkId.toLowerCase()}-${data.versionLabel.toLowerCase()}`;
    const now = new Date().toISOString();
    const status = data.status || 'DRAFT';

    const db = this.getDb();
    db.prepare(`
      INSERT INTO cm_framework_versions (
        id, framework_id, version_label, edition_date, content_kind, status,
        expected_requirement_count, expected_count_source, licence_class,
        activated_by, activated_at, created_at, updated_at, row_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      id,
      data.frameworkId,
      data.versionLabel,
      data.editionDate || null,
      data.contentKind,
      status,
      data.expectedRequirementCount || null,
      data.expectedCountSource || null,
      data.licenceClass,
      data.activatedBy || null,
      status === 'ACTIVE' ? now : null,
      now,
      now
    );

    return {
      id,
      frameworkId: data.frameworkId,
      versionLabel: data.versionLabel,
      editionDate: data.editionDate,
      contentKind: data.contentKind,
      status,
      expectedRequirementCount: data.expectedRequirementCount,
      expectedCountSource: data.expectedCountSource,
      licenceClass: data.licenceClass,
      activatedBy: data.activatedBy,
      activatedAt: status === 'ACTIVE' ? now : undefined,
      createdAt: now,
      updatedAt: now,
      rowVersion: 1,
    };
  }

  public listRequirements(
    frameworkVersionId?: string,
    filter?: { category?: string; domain?: string }
  ): RequirementRecord[] {
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_requirements WHERE 1=1';
    const params: any[] = [];

    if (frameworkVersionId) {
      sql += ' AND framework_version_id = ?';
      params.push(frameworkVersionId);
    }
    if (filter?.category) {
      sql += ' AND category = ?';
      params.push(filter.category);
    }
    if (filter?.domain) {
      sql += ' AND domain = ?';
      params.push(filter.domain);
    }

    sql += ' ORDER BY sort_order ASC, requirement_code ASC';
    const rows = db.prepare(sql).all(...params);
    return rows.map((r: any) => this.mapRowToRequirement(r));
  }

  public getRequirement(id: string): RequirementRecord | null {
    const db = this.getDb();
    const row = db.prepare('SELECT * FROM cm_requirements WHERE id = ?').get(id);
    if (!row) return null;
    return this.mapRowToRequirement(row);
  }

  public createRequirement(data: {
    frameworkVersionId: string;
    requirementCode: string;
    requirementType?: string;
    parentRequirementId?: string;
    hierarchyPath: string;
    shortTitle: string;
    officialText?: string;
    skandaSummary: string;
    domain?: string;
    category?: string;
    licenceClass?: LicenseClass;
    citationUrl?: string;
    sortOrder?: number;
  }): RequirementRecord {
    const fv = this.getFrameworkVersion(data.frameworkVersionId);
    if (!fv) {
      throw new Error(`FRAMEWORK_VERSION_NOT_FOUND: Framework version ${data.frameworkVersionId} does not exist.`);
    }

    const id = `req-${fv.frameworkId}-${data.requirementCode.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    const now = new Date().toISOString();
    const licenceClass = data.licenceClass || fv.licenceClass;

    const db = this.getDb();
    db.prepare(`
      INSERT INTO cm_requirements (
        id, framework_version_id, requirement_code, requirement_type,
        parent_requirement_id, hierarchy_path, short_title, official_text,
        skanda_summary, domain, category, licence_class, citation_url,
        counts_toward_integrity, sort_order, created_at, updated_at, row_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 1)
    `).run(
      id,
      data.frameworkVersionId,
      data.requirementCode,
      data.requirementType || 'CONTROL',
      data.parentRequirementId || null,
      data.hierarchyPath,
      data.shortTitle,
      data.officialText || null,
      data.skandaSummary,
      data.domain || null,
      data.category || null,
      licenceClass,
      data.citationUrl || null,
      data.sortOrder || 0,
      now,
      now
    );

    return {
      id,
      frameworkVersionId: data.frameworkVersionId,
      requirementCode: data.requirementCode,
      requirementType: data.requirementType || 'CONTROL',
      parentRequirementId: data.parentRequirementId,
      hierarchyPath: data.hierarchyPath,
      shortTitle: data.shortTitle,
      officialText: data.officialText,
      skandaSummary: data.skandaSummary,
      domain: data.domain,
      category: data.category,
      licenceClass,
      citationUrl: data.citationUrl,
      countsTowardIntegrity: true,
      sortOrder: data.sortOrder || 0,
      createdAt: now,
      updatedAt: now,
      rowVersion: 1,
    };
  }

  private mapRowToFrameworkVersion(row: any): FrameworkVersionRecord {
    return {
      id: row.id,
      frameworkId: row.framework_id,
      versionLabel: row.version_label,
      editionDate: row.edition_date,
      contentKind: row.content_kind,
      status: row.status,
      expectedRequirementCount: row.expected_requirement_count,
      expectedCountSource: row.expected_count_source,
      licenceClass: row.licence_class as LicenseClass,
      activatedBy: row.activated_by,
      activatedAt: row.activated_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      rowVersion: Number(row.row_version || 1),
    };
  }

  private mapRowToRequirement(row: any): RequirementRecord {
    return {
      id: row.id,
      frameworkVersionId: row.framework_version_id,
      requirementCode: row.requirement_code,
      requirementType: row.requirement_type,
      parentRequirementId: row.parent_requirement_id,
      hierarchyPath: row.hierarchy_path,
      shortTitle: row.short_title,
      officialText: row.official_text,
      skandaSummary: row.skanda_summary,
      domain: row.domain,
      category: row.category,
      licenceClass: row.licence_class as LicenseClass,
      citationUrl: row.citation_url,
      countsTowardIntegrity: Boolean(row.counts_toward_integrity),
      sortOrder: Number(row.sort_order || 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      rowVersion: Number(row.row_version || 1),
    };
  }
}

export const frameworkRequirementRepository = new FrameworkRequirementRepository();
