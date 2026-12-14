// ============================================================================
// SKANDA ENTERPRISE GRC: HIPAA SECURITY, PRIVACY & BREACH NOTIFICATION ENGINE
// Statutory Scope: 45 CFR Parts 160 & 164 (Admin, Physical, Technical, BAA, Privacy, Breach)
// Path: server/services/hipaa/HipaaComplianceService.ts
//
// Security & Compliance Invariants:
// - Strictly tenant-scoped: every DB query and fallback store keys by `tenantId`.
// - Rejects suspected raw PHI (SSN, MRN clinical identifiers) with HTTP 422.
// - Enforces 45 CFR § 164.306(d)(3): REQUIRED specs cannot be marked NOT_APPLICABLE;
//   ADDRESSABLE_EQUIVALENT requires written rationale.
// - Computes real readiness scores strictly from persisted safeguard posture.
// ============================================================================

import crypto from 'crypto';
import { sqliteManager, isSqliteBackendAvailable } from '../../db/sqliteManager.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import {
  HIPAA_SPECIFICATIONS,
  HIPAA_RULE_CATEGORIES,
  HipaaRuleCategory,
  HipaaSpecification
} from '../../../src/data/hipaaMasterData.js';

export type SafeguardStatus =
  | 'NOT_ASSESSED'
  | 'IMPLEMENTED'
  | 'ADDRESSABLE_EQUIVALENT'
  | 'PARTIAL'
  | 'GAP'
  | 'NOT_APPLICABLE';

export interface HipaaSafeguardAssessment extends HipaaSpecification {
  status: SafeguardStatus;
  addressableRationale: string;
  ownerName: string;
  evidenceRef: string;
  lastReviewedBy: string | null;
  updatedAt: string | null;
}

export interface HipaaRiskAnalysisRecord {
  id: string;
  tenantId: string;
  assetSystem: string;
  ephiRepository: string;
  threatVulnerability: string;
  existingControls: string;
  likelihood: number; // 1-5
  impact: number;     // 1-5
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  mitigationPlan: string;
  owner: string;
  targetDate: string;
  status: 'OPEN' | 'IN_MITIGATION' | 'ACCEPTED' | 'MITIGATED';
  createdAt: string;
  updatedAt: string;
}

export interface HipaaBaaRecord {
  id: string;
  tenantId: string;
  vendorName: string;
  serviceScope: string;
  subcontractorEphi: boolean;
  agreementStatus: 'DRAFT' | 'UNDER_REVIEW' | 'EXECUTED' | 'EXPIRED' | 'TERMINATED';
  executedDate: string | null;
  renewalDate: string | null;
  securityAddendumVerified: boolean;
  encryptionAtRestVerified: boolean;
  breachSlaHours: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type LowProbabilityOutcome =
  | 'PENDING_ASSESSMENT'
  | 'PRESUMED_BREACH'
  | 'LOW_PROBABILITY_DOCUMENTED';

export interface HipaaBreachIncidentRecord {
  id: string;
  tenantId: string;
  incidentTitle: string;
  discoveryDate: string;
  affectedIndividualsCount: number;
  ephiInvolvedCategories: string;
  factor1NatureProbability: string;
  factor2UnauthorizedRecipient: string;
  factor3ActuallyViewed: string;
  factor4MitigationExtent: string;
  lowProbabilityDetermination: LowProbabilityOutcome;
  notificationDeadline60d: string;
  hhsOcrTier: 'IMMEDIATE_60D_GE_500' | 'ANNUAL_LOG_LT_500';
  mediaNoticeRequired: boolean;
  status: 'TRIAGE' | 'RISK_ASSESSED' | 'NOTIFIED' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
}

export interface HipaaCategorySummary {
  category: HipaaRuleCategory;
  label: string;
  cfrSubpart: string;
  totalSpecs: number;
  completedSpecs: number;
  partialSpecs: number;
  gapSpecs: number;
  notAssessedSpecs: number;
  readinessPercent: number;
}

export interface HipaaOverviewSummary {
  tenantId: string;
  statutoryScope: string;
  totalSpecifications: number;
  requiredCount: number;
  addressableCount: number;
  completedCount: number;
  partialCount: number;
  gapCount: number;
  notAssessedCount: number;
  overallReadinessPercent: number;
  categoryBreakdown: HipaaCategorySummary[];
  openHighOrCriticalRisks: number;
  totalRiskAnalyses: number;
  executedBaaCount: number;
  totalBaaCount: number;
  activeBreachCount: number;
  pendingImmediateHhsNotices: number;
  evaluatedAt: string;
}

export class HipaaValidationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'HipaaValidationError';
  }
}

const HIPAA_DDL = `
  CREATE TABLE IF NOT EXISTS hipaa_safeguard_assessments (
    tenant_id TEXT NOT NULL,
    spec_id TEXT NOT NULL,
    status TEXT NOT NULL,
    addressable_rationale TEXT NOT NULL DEFAULT '',
    owner_name TEXT NOT NULL DEFAULT '',
    evidence_ref TEXT NOT NULL DEFAULT '',
    last_reviewed_by TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, spec_id)
  );

  CREATE TABLE IF NOT EXISTS hipaa_ephi_risk_analyses (
    tenant_id TEXT NOT NULL,
    id TEXT NOT NULL,
    asset_system TEXT NOT NULL,
    ephi_repository TEXT NOT NULL,
    threat_vulnerability TEXT NOT NULL,
    existing_controls TEXT NOT NULL DEFAULT '',
    likelihood INTEGER NOT NULL,
    impact INTEGER NOT NULL,
    risk_score INTEGER NOT NULL,
    risk_level TEXT NOT NULL,
    mitigation_plan TEXT NOT NULL DEFAULT '',
    owner TEXT NOT NULL DEFAULT '',
    target_date TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'OPEN',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, id)
  );

  CREATE TABLE IF NOT EXISTS hipaa_baa_registers (
    tenant_id TEXT NOT NULL,
    id TEXT NOT NULL,
    vendor_name TEXT NOT NULL,
    service_scope TEXT NOT NULL,
    subcontractor_ephi INTEGER NOT NULL DEFAULT 0,
    agreement_status TEXT NOT NULL,
    executed_date TEXT,
    renewal_date TEXT,
    security_addendum_verified INTEGER NOT NULL DEFAULT 0,
    encryption_at_rest_verified INTEGER NOT NULL DEFAULT 0,
    breach_sla_hours INTEGER NOT NULL DEFAULT 72,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, id)
  );

  CREATE TABLE IF NOT EXISTS hipaa_breach_incidents (
    tenant_id TEXT NOT NULL,
    id TEXT NOT NULL,
    incident_title TEXT NOT NULL,
    discovery_date TEXT NOT NULL,
    affected_individuals_count INTEGER NOT NULL DEFAULT 0,
    ephi_involved_categories TEXT NOT NULL DEFAULT '',
    factor1_nature_probability TEXT NOT NULL DEFAULT '',
    factor2_unauthorized_recipient TEXT NOT NULL DEFAULT '',
    factor3_actually_viewed TEXT NOT NULL DEFAULT '',
    factor4_mitigation_extent TEXT NOT NULL DEFAULT '',
    low_probability_determination TEXT NOT NULL DEFAULT 'PENDING_ASSESSMENT',
    notification_deadline_60d TEXT NOT NULL,
    hhs_ocr_tier TEXT NOT NULL,
    media_notice_required INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'TRIAGE',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, id)
  );
`;

const SSN_PATTERN = /\b\d{3}-\d{2}-\d{4}\b/;
const MRN_CLINICAL_PATTERN = /\b(mrn|medical\s+record\s*(number|no|#)|patient\s+id)\s*[:=#-]\s*[a-z0-9-]{4,}/i;

function assertNoRawPhi(values: unknown[]): void {
  for (const val of values) {
    if (typeof val !== 'string' || !val) continue;
    if (SSN_PATTERN.test(val) || MRN_CLINICAL_PATTERN.test(val)) {
      throw new HipaaValidationError(
        'RAW_PHI_PROHIBITED',
        'Payload contains suspected raw PHI identifiers (SSN/MRN). Store de-identified control or system metadata only.',
        422
      );
    }
  }
}

function assertTenant(tenantId: string): string {
  if (!tenantId || typeof tenantId !== 'string' || tenantId.trim().length === 0) {
    throw new HipaaValidationError('AUTH_TENANT_MISSING', 'Authenticated tenant context is required.', 401);
  }
  return tenantId.trim();
}

function computeRiskLevel(score: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  if (score >= 16) return 'CRITICAL';
  if (score >= 10) return 'HIGH';
  if (score >= 5) return 'MEDIUM';
  return 'LOW';
}

function compute60DayDeadline(discoveryDate: string): string {
  const parsed = Date.parse(discoveryDate);
  const baseMs = Number.isNaN(parsed) ? Date.now() : parsed;
  return new Date(baseMs + 60 * 86400000).toISOString().split('T')[0];
}

export class HipaaComplianceService {
  private static instance: HipaaComplianceService;
  private initializedDbPaths = new Set<string>();

  // Tenant-keyed fallback memory store (active ONLY when SQLite backend is unavailable)
  private memSafeguards = new Map<string, Map<string, Omit<HipaaSafeguardAssessment, keyof HipaaSpecification>>>();
  private memRisks = new Map<string, HipaaRiskAnalysisRecord[]>();
  private memBaas = new Map<string, HipaaBaaRecord[]>();
  private memBreaches = new Map<string, HipaaBreachIncidentRecord[]>();

  private constructor() {}

  public static getInstance(): HipaaComplianceService {
    if (!HipaaComplianceService.instance) {
      HipaaComplianceService.instance = new HipaaComplianceService();
    }
    return HipaaComplianceService.instance;
  }

  private getDbOrNull(): any | null {
    const isProd = process.env.NODE_ENV === 'production';
    if (!isSqliteBackendAvailable()) {
      if (isProd) {
        throw new HipaaValidationError(
          'PERSISTENCE_UNAVAILABLE',
          'HIPAA persistence is unavailable in production (no durable SQLite driver active).',
          503
        );
      }
      return null;
    }
    const db = sqliteManager.getDb();
    const dbKey = sqliteManager.getDbPath() || 'default';
    if (!this.initializedDbPaths.has(dbKey)) {
      const requiredTables = [
        'hipaa_safeguard_assessments',
        'hipaa_ephi_risk_analyses',
        'hipaa_baa_registers',
        'hipaa_breach_incidents',
      ];
      const existing = new Set(
        (
          db
            .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'hipaa_%'`)
            .all() as Array<{ name: string }>
        ).map((r) => r.name)
      );
      const missing = requiredTables.filter((t) => !existing.has(t));
      if (missing.length > 0) {
        if (isProd) {
          throw new HipaaValidationError(
            'PERSISTENCE_UNAVAILABLE',
            `Production database missing required HIPAA tables (${missing.join(', ')}). Run controlled migration 002/017.`,
            503
          );
        }
        db.exec(HIPAA_DDL);
      }
      this.initializedDbPaths.add(dbKey);
    }
    return db;
  }

  private safeAudit(tenantId: string, actorId: string, action: string, entityId: string, details: Record<string, unknown>): void {
    try {
      enterpriseAuditService.recordAuditLog({
        tenantId,
        action,
        entity: 'HIPAA_COMPLIANCE',
        entityId,
        actor: actorId,
        actorRole: 'HIPAA_OPERATOR',
        newState: details,
        result: 'SUCCESS'
      });
    } catch {
      // Audit degradation must not break HIPAA compliance persistence
    }
  }

  // ── 1. SAFEGUARDS ASSESSMENT ────────────────────────────────────────────────

  public listSafeguards(
    tenantId: string,
    filters?: { category?: string; specType?: string; status?: string; search?: string }
  ): HipaaSafeguardAssessment[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();

    const storedMap = new Map<string, any>();
    if (db) {
      const rows = db.prepare(
        `SELECT spec_id, status, addressable_rationale, owner_name, evidence_ref, last_reviewed_by, updated_at
         FROM hipaa_safeguard_assessments
         WHERE tenant_id = ?`
      ).all(tId) as any[];
      for (const r of rows) {
        storedMap.set(r.spec_id, {
          status: r.status as SafeguardStatus,
          addressableRationale: r.addressable_rationale || '',
          ownerName: r.owner_name || '',
          evidenceRef: r.evidence_ref || '',
          lastReviewedBy: r.last_reviewed_by || null,
          updatedAt: r.updated_at || null
        });
      }
    } else {
      const tMap = this.memSafeguards.get(tId);
      if (tMap) {
        for (const [k, v] of tMap.entries()) storedMap.set(k, v);
      }
    }

    let items: HipaaSafeguardAssessment[] = HIPAA_SPECIFICATIONS.map((spec) => {
      const saved = storedMap.get(spec.id);
      return {
        ...spec,
        status: saved?.status || 'NOT_ASSESSED',
        addressableRationale: saved?.addressableRationale || '',
        ownerName: saved?.ownerName || spec.ownerRole,
        evidenceRef: saved?.evidenceRef || '',
        lastReviewedBy: saved?.lastReviewedBy || null,
        updatedAt: saved?.updatedAt || null
      };
    });

    if (filters?.category && filters.category !== 'ALL') {
      items = items.filter((s) => s.ruleCategory === filters.category);
    }
    if (filters?.specType && filters.specType !== 'ALL') {
      items = items.filter((s) => s.specType === filters.specType);
    }
    if (filters?.status && filters.status !== 'ALL') {
      items = items.filter((s) => s.status === filters.status);
    }
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (s) =>
          s.citation.toLowerCase().includes(q) ||
          s.standardTitle.toLowerCase().includes(q) ||
          s.specTitle.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      );
    }

    return items;
  }

  public updateSafeguard(
    tenantId: string,
    actorId: string,
    specId: string,
    patch: {
      status: SafeguardStatus;
      addressableRationale?: string;
      ownerName?: string;
      evidenceRef?: string;
    }
  ): HipaaSafeguardAssessment {
    const tId = assertTenant(tenantId);
    const spec = HIPAA_SPECIFICATIONS.find((s) => s.id === specId);
    if (!spec) {
      throw new HipaaValidationError('SPEC_NOT_FOUND', `HIPAA specification '${specId}' not found.`, 404);
    }

    const allowedStatuses: SafeguardStatus[] = [
      'NOT_ASSESSED',
      'IMPLEMENTED',
      'ADDRESSABLE_EQUIVALENT',
      'PARTIAL',
      'GAP',
      'NOT_APPLICABLE'
    ];
    if (!allowedStatuses.includes(patch.status)) {
      throw new HipaaValidationError('INVALID_STATUS', `Invalid safeguard status '${patch.status}'.`, 400);
    }

    // 45 CFR § 164.306(d)(2)-(3) statutory enforcement
    if (spec.specType === 'REQUIRED' && (patch.status === 'NOT_APPLICABLE' || patch.status === 'ADDRESSABLE_EQUIVALENT')) {
      throw new HipaaValidationError(
        'REQUIRED_SPEC_CANNOT_BE_NA',
        `${spec.citation} (${spec.specTitle}) is a REQUIRED HIPAA specification and cannot be marked ${patch.status}.`,
        400
      );
    }

    const rationale = (patch.addressableRationale || '').trim();
    if ((patch.status === 'ADDRESSABLE_EQUIVALENT' || patch.status === 'NOT_APPLICABLE') && rationale.length < 10) {
      throw new HipaaValidationError(
        'RATIONALE_REQUIRED',
        `45 CFR § 164.306(d)(3) requires a documented rationale (>= 10 characters) when selecting ${patch.status}.`,
        400
      );
    }

    assertNoRawPhi([rationale, patch.ownerName, patch.evidenceRef]);

    const now = new Date().toISOString();
    const ownerName = (patch.ownerName ?? spec.ownerRole).trim();
    const evidenceRef = (patch.evidenceRef ?? '').trim();

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO hipaa_safeguard_assessments
         (tenant_id, spec_id, status, addressable_rationale, owner_name, evidence_ref, last_reviewed_by, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(tenant_id, spec_id) DO UPDATE SET
           status = excluded.status,
           addressable_rationale = excluded.addressable_rationale,
           owner_name = excluded.owner_name,
           evidence_ref = excluded.evidence_ref,
           last_reviewed_by = excluded.last_reviewed_by,
           updated_at = excluded.updated_at`
      ).run(tId, specId, patch.status, rationale, ownerName, evidenceRef, actorId, now);
    } else {
      if (!this.memSafeguards.has(tId)) this.memSafeguards.set(tId, new Map());
      this.memSafeguards.get(tId)!.set(specId, {
        status: patch.status,
        addressableRationale: rationale,
        ownerName,
        evidenceRef,
        lastReviewedBy: actorId,
        updatedAt: now
      });
    }

    this.safeAudit(tId, actorId, 'HIPAA_SAFEGUARD_UPDATED', specId, {
      citation: spec.citation,
      status: patch.status
    });

    return {
      ...spec,
      status: patch.status,
      addressableRationale: rationale,
      ownerName,
      evidenceRef,
      lastReviewedBy: actorId,
      updatedAt: now
    };
  }

  // ── 2. ePHI RISK ANALYSIS (§ 164.308(a)(1)(ii)(A)) ──────────────────────────

  public listRiskAnalyses(tenantId: string): HipaaRiskAnalysisRecord[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const rows = db.prepare(
        `SELECT * FROM hipaa_ephi_risk_analyses WHERE tenant_id = ? ORDER BY risk_score DESC, updated_at DESC`
      ).all(tId) as any[];
      return rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        assetSystem: r.asset_system,
        ephiRepository: r.ephi_repository,
        threatVulnerability: r.threat_vulnerability,
        existingControls: r.existing_controls,
        likelihood: Number(r.likelihood),
        impact: Number(r.impact),
        riskScore: Number(r.risk_score),
        riskLevel: r.risk_level,
        mitigationPlan: r.mitigation_plan,
        owner: r.owner,
        targetDate: r.target_date,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at
      }));
    }
    return [...(this.memRisks.get(tId) || [])];
  }

  public createRiskAnalysis(
    tenantId: string,
    actorId: string,
    input: {
      assetSystem: string;
      ephiRepository: string;
      threatVulnerability: string;
      existingControls?: string;
      likelihood: number;
      impact: number;
      mitigationPlan?: string;
      owner?: string;
      targetDate?: string;
    }
  ): HipaaRiskAnalysisRecord {
    const tId = assertTenant(tenantId);
    if (!input.assetSystem?.trim() || !input.ephiRepository?.trim() || !input.threatVulnerability?.trim()) {
      throw new HipaaValidationError(
        'VALIDATION_ERROR',
        'assetSystem, ephiRepository, and threatVulnerability are required.',
        400
      );
    }

    const likelihood = Math.min(5, Math.max(1, Math.round(Number(input.likelihood) || 1)));
    const impact = Math.min(5, Math.max(1, Math.round(Number(input.impact) || 1)));
    const riskScore = likelihood * impact;
    const riskLevel = computeRiskLevel(riskScore);

    assertNoRawPhi([
      input.assetSystem,
      input.ephiRepository,
      input.threatVulnerability,
      input.existingControls,
      input.mitigationPlan,
      input.owner
    ]);

    const now = new Date().toISOString();
    const record: HipaaRiskAnalysisRecord = {
      id: `hra_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: tId,
      assetSystem: input.assetSystem.trim(),
      ephiRepository: input.ephiRepository.trim(),
      threatVulnerability: input.threatVulnerability.trim(),
      existingControls: (input.existingControls || '').trim(),
      likelihood,
      impact,
      riskScore,
      riskLevel,
      mitigationPlan: (input.mitigationPlan || '').trim(),
      owner: (input.owner || actorId).trim(),
      targetDate: (input.targetDate || '').trim(),
      status: 'OPEN',
      createdAt: now,
      updatedAt: now
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO hipaa_ephi_risk_analyses
         (tenant_id, id, asset_system, ephi_repository, threat_vulnerability, existing_controls,
          likelihood, impact, risk_score, risk_level, mitigation_plan, owner, target_date, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        record.tenantId, record.id, record.assetSystem, record.ephiRepository,
        record.threatVulnerability, record.existingControls, record.likelihood,
        record.impact, record.riskScore, record.riskLevel, record.mitigationPlan,
        record.owner, record.targetDate, record.status, record.createdAt, record.updatedAt
      );
    } else {
      const list = this.memRisks.get(tId) || [];
      list.unshift(record);
      this.memRisks.set(tId, list);
    }

    this.safeAudit(tId, actorId, 'HIPAA_RISK_CREATED', record.id, { riskScore, riskLevel });
    return record;
  }

  public updateRiskAnalysisStatus(
    tenantId: string,
    actorId: string,
    id: string,
    patch: { status?: HipaaRiskAnalysisRecord['status']; mitigationPlan?: string }
  ): HipaaRiskAnalysisRecord {
    const tId = assertTenant(tenantId);
    assertNoRawPhi([patch.mitigationPlan]);
    const existing = this.listRiskAnalyses(tId).find((r) => r.id === id);
    if (!existing) {
      throw new HipaaValidationError('NOT_FOUND', 'HIPAA Risk Analysis record not found for tenant.', 404);
    }

    const nextStatus = patch.status || existing.status;
    const nextPlan = patch.mitigationPlan !== undefined ? patch.mitigationPlan.trim() : existing.mitigationPlan;
    const now = new Date().toISOString();

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `UPDATE hipaa_ephi_risk_analyses SET status = ?, mitigation_plan = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(nextStatus, nextPlan, now, tId, id);
    } else {
      const list = this.memRisks.get(tId) || [];
      const idx = list.findIndex((r) => r.id === id);
      if (idx >= 0) {
        list[idx] = { ...list[idx], status: nextStatus, mitigationPlan: nextPlan, updatedAt: now };
      }
    }

    this.safeAudit(tId, actorId, 'HIPAA_RISK_UPDATED', id, { status: nextStatus });
    return { ...existing, status: nextStatus, mitigationPlan: nextPlan, updatedAt: now };
  }

  // ── 3. BUSINESS ASSOCIATE AGREEMENTS (BAA § 164.308(b) & § 164.504(e)) ─────

  public listBaas(tenantId: string): HipaaBaaRecord[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const rows = db.prepare(
        `SELECT * FROM hipaa_baa_registers WHERE tenant_id = ? ORDER BY updated_at DESC`
      ).all(tId) as any[];
      return rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        vendorName: r.vendor_name,
        serviceScope: r.service_scope,
        subcontractorEphi: Boolean(r.subcontractor_ephi),
        agreementStatus: r.agreement_status,
        executedDate: r.executed_date || null,
        renewalDate: r.renewal_date || null,
        securityAddendumVerified: Boolean(r.security_addendum_verified),
        encryptionAtRestVerified: Boolean(r.encryption_at_rest_verified),
        breachSlaHours: Number(r.breach_sla_hours),
        notes: r.notes || '',
        createdAt: r.created_at,
        updatedAt: r.updated_at
      }));
    }
    return [...(this.memBaas.get(tId) || [])];
  }

  public createBaa(
    tenantId: string,
    actorId: string,
    input: {
      vendorName: string;
      serviceScope: string;
      subcontractorEphi?: boolean;
      agreementStatus?: HipaaBaaRecord['agreementStatus'];
      executedDate?: string;
      renewalDate?: string;
      securityAddendumVerified?: boolean;
      encryptionAtRestVerified?: boolean;
      breachSlaHours?: number;
      notes?: string;
    }
  ): HipaaBaaRecord {
    const tId = assertTenant(tenantId);
    if (!input.vendorName?.trim() || !input.serviceScope?.trim()) {
      throw new HipaaValidationError('VALIDATION_ERROR', 'vendorName and serviceScope are required.', 400);
    }

    assertNoRawPhi([input.vendorName, input.serviceScope, input.notes]);
    const now = new Date().toISOString();
    const record: HipaaBaaRecord = {
      id: `baa_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: tId,
      vendorName: input.vendorName.trim(),
      serviceScope: input.serviceScope.trim(),
      subcontractorEphi: Boolean(input.subcontractorEphi),
      agreementStatus: input.agreementStatus || 'DRAFT',
      executedDate: input.executedDate || null,
      renewalDate: input.renewalDate || null,
      securityAddendumVerified: Boolean(input.securityAddendumVerified),
      encryptionAtRestVerified: Boolean(input.encryptionAtRestVerified),
      breachSlaHours: Math.max(1, Math.min(1440, Number(input.breachSlaHours) || 72)),
      notes: (input.notes || '').trim(),
      createdAt: now,
      updatedAt: now
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO hipaa_baa_registers
         (tenant_id, id, vendor_name, service_scope, subcontractor_ephi, agreement_status, executed_date,
          renewal_date, security_addendum_verified, encryption_at_rest_verified, breach_sla_hours, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        record.tenantId, record.id, record.vendorName, record.serviceScope,
        record.subcontractorEphi ? 1 : 0, record.agreementStatus, record.executedDate,
        record.renewalDate, record.securityAddendumVerified ? 1 : 0,
        record.encryptionAtRestVerified ? 1 : 0, record.breachSlaHours, record.notes,
        record.createdAt, record.updatedAt
      );
    } else {
      const list = this.memBaas.get(tId) || [];
      list.unshift(record);
      this.memBaas.set(tId, list);
    }

    this.safeAudit(tId, actorId, 'HIPAA_BAA_CREATED', record.id, {
      vendorName: record.vendorName,
      agreementStatus: record.agreementStatus
    });
    return record;
  }

  public updateBaaStatus(
    tenantId: string,
    actorId: string,
    id: string,
    patch: Partial<Pick<HipaaBaaRecord, 'agreementStatus' | 'securityAddendumVerified' | 'encryptionAtRestVerified' | 'executedDate' | 'notes'>>
  ): HipaaBaaRecord {
    const tId = assertTenant(tenantId);
    assertNoRawPhi([patch.notes]);
    const existing = this.listBaas(tId).find((b) => b.id === id);
    if (!existing) {
      throw new HipaaValidationError('NOT_FOUND', 'BAA record not found for tenant.', 404);
    }

    const updated: HipaaBaaRecord = {
      ...existing,
      agreementStatus: patch.agreementStatus || existing.agreementStatus,
      securityAddendumVerified: patch.securityAddendumVerified ?? existing.securityAddendumVerified,
      encryptionAtRestVerified: patch.encryptionAtRestVerified ?? existing.encryptionAtRestVerified,
      executedDate: patch.executedDate !== undefined ? patch.executedDate : existing.executedDate,
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      updatedAt: new Date().toISOString()
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `UPDATE hipaa_baa_registers
         SET agreement_status = ?, security_addendum_verified = ?, encryption_at_rest_verified = ?,
             executed_date = ?, notes = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(
        updated.agreementStatus,
        updated.securityAddendumVerified ? 1 : 0,
        updated.encryptionAtRestVerified ? 1 : 0,
        updated.executedDate,
        updated.notes,
        updated.updatedAt,
        tId,
        id
      );
    } else {
      const list = this.memBaas.get(tId) || [];
      const idx = list.findIndex((b) => b.id === id);
      if (idx >= 0) list[idx] = updated;
    }

    this.safeAudit(tId, actorId, 'HIPAA_BAA_UPDATED', id, { agreementStatus: updated.agreementStatus });
    return updated;
  }

  // ── 4. BREACH NOTIFICATION & 4-FACTOR ASSESSMENT (§§ 164.402–164.408) ───────

  public listBreaches(tenantId: string): HipaaBreachIncidentRecord[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const rows = db.prepare(
        `SELECT * FROM hipaa_breach_incidents WHERE tenant_id = ? ORDER BY discovery_date DESC, created_at DESC`
      ).all(tId) as any[];
      return rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        incidentTitle: r.incident_title,
        discoveryDate: r.discovery_date,
        affectedIndividualsCount: Number(r.affected_individuals_count),
        ephiInvolvedCategories: r.ephi_involved_categories,
        factor1NatureProbability: r.factor1_nature_probability,
        factor2UnauthorizedRecipient: r.factor2_unauthorized_recipient,
        factor3ActuallyViewed: r.factor3_actually_viewed,
        factor4MitigationExtent: r.factor4_mitigation_extent,
        lowProbabilityDetermination: r.low_probability_determination,
        notificationDeadline60d: r.notification_deadline_60d,
        hhsOcrTier: r.hhs_ocr_tier,
        mediaNoticeRequired: Boolean(r.media_notice_required),
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at
      }));
    }
    return [...(this.memBreaches.get(tId) || [])];
  }

  public createBreachIncident(
    tenantId: string,
    actorId: string,
    input: {
      incidentTitle: string;
      discoveryDate: string;
      affectedIndividualsCount: number;
      ephiInvolvedCategories: string;
      factor1NatureProbability?: string;
      factor2UnauthorizedRecipient?: string;
      factor3ActuallyViewed?: string;
      factor4MitigationExtent?: string;
      lowProbabilityDetermination?: LowProbabilityOutcome;
    }
  ): HipaaBreachIncidentRecord {
    const tId = assertTenant(tenantId);
    if (!input.incidentTitle?.trim() || !input.discoveryDate?.trim()) {
      throw new HipaaValidationError('VALIDATION_ERROR', 'incidentTitle and discoveryDate are required.', 400);
    }

    assertNoRawPhi([
      input.incidentTitle,
      input.ephiInvolvedCategories,
      input.factor1NatureProbability,
      input.factor2UnauthorizedRecipient,
      input.factor3ActuallyViewed,
      input.factor4MitigationExtent
    ]);

    const affected = Math.max(0, Math.round(Number(input.affectedIndividualsCount) || 0));
    const hhsOcrTier: HipaaBreachIncidentRecord['hhsOcrTier'] =
      affected >= 500 ? 'IMMEDIATE_60D_GE_500' : 'ANNUAL_LOG_LT_500';
    const notificationDeadline60d = compute60DayDeadline(input.discoveryDate.trim());
    const mediaNoticeRequired = affected >= 500;
    const now = new Date().toISOString();

    const record: HipaaBreachIncidentRecord = {
      id: `hbr_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: tId,
      incidentTitle: input.incidentTitle.trim(),
      discoveryDate: input.discoveryDate.trim(),
      affectedIndividualsCount: affected,
      ephiInvolvedCategories: (input.ephiInvolvedCategories || '').trim(),
      factor1NatureProbability: (input.factor1NatureProbability || '').trim(),
      factor2UnauthorizedRecipient: (input.factor2UnauthorizedRecipient || '').trim(),
      factor3ActuallyViewed: (input.factor3ActuallyViewed || '').trim(),
      factor4MitigationExtent: (input.factor4MitigationExtent || '').trim(),
      lowProbabilityDetermination: input.lowProbabilityDetermination || 'PENDING_ASSESSMENT',
      notificationDeadline60d,
      hhsOcrTier,
      mediaNoticeRequired,
      status: 'TRIAGE',
      createdAt: now,
      updatedAt: now
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO hipaa_breach_incidents
         (tenant_id, id, incident_title, discovery_date, affected_individuals_count, ephi_involved_categories,
          factor1_nature_probability, factor2_unauthorized_recipient, factor3_actually_viewed, factor4_mitigation_extent,
          low_probability_determination, notification_deadline_60d, hhs_ocr_tier, media_notice_required, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        record.tenantId, record.id, record.incidentTitle, record.discoveryDate,
        record.affectedIndividualsCount, record.ephiInvolvedCategories,
        record.factor1NatureProbability, record.factor2UnauthorizedRecipient,
        record.factor3ActuallyViewed, record.factor4MitigationExtent,
        record.lowProbabilityDetermination, record.notificationDeadline60d,
        record.hhsOcrTier, record.mediaNoticeRequired ? 1 : 0, record.status,
        record.createdAt, record.updatedAt
      );
    } else {
      const list = this.memBreaches.get(tId) || [];
      list.unshift(record);
      this.memBreaches.set(tId, list);
    }

    this.safeAudit(tId, actorId, 'HIPAA_BREACH_LOGGED', record.id, {
      affectedIndividualsCount: affected,
      hhsOcrTier,
      notificationDeadline60d
    });
    return record;
  }

  public updateBreachIncident(
    tenantId: string,
    actorId: string,
    id: string,
    patch: Partial<
      Pick<
        HipaaBreachIncidentRecord,
        | 'factor1NatureProbability'
        | 'factor2UnauthorizedRecipient'
        | 'factor3ActuallyViewed'
        | 'factor4MitigationExtent'
        | 'lowProbabilityDetermination'
        | 'status'
      >
    >
  ): HipaaBreachIncidentRecord {
    const tId = assertTenant(tenantId);
    assertNoRawPhi([
      patch.factor1NatureProbability,
      patch.factor2UnauthorizedRecipient,
      patch.factor3ActuallyViewed,
      patch.factor4MitigationExtent
    ]);

    const existing = this.listBreaches(tId).find((b) => b.id === id);
    if (!existing) {
      throw new HipaaValidationError('NOT_FOUND', 'HIPAA Breach incident not found for tenant.', 404);
    }

    const updated: HipaaBreachIncidentRecord = {
      ...existing,
      factor1NatureProbability: patch.factor1NatureProbability ?? existing.factor1NatureProbability,
      factor2UnauthorizedRecipient: patch.factor2UnauthorizedRecipient ?? existing.factor2UnauthorizedRecipient,
      factor3ActuallyViewed: patch.factor3ActuallyViewed ?? existing.factor3ActuallyViewed,
      factor4MitigationExtent: patch.factor4MitigationExtent ?? existing.factor4MitigationExtent,
      lowProbabilityDetermination: patch.lowProbabilityDetermination || existing.lowProbabilityDetermination,
      status: patch.status || existing.status,
      updatedAt: new Date().toISOString()
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `UPDATE hipaa_breach_incidents
         SET factor1_nature_probability = ?, factor2_unauthorized_recipient = ?, factor3_actually_viewed = ?,
             factor4_mitigation_extent = ?, low_probability_determination = ?, status = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(
        updated.factor1NatureProbability,
        updated.factor2UnauthorizedRecipient,
        updated.factor3ActuallyViewed,
        updated.factor4MitigationExtent,
        updated.lowProbabilityDetermination,
        updated.status,
        updated.updatedAt,
        tId,
        id
      );
    } else {
      const list = this.memBreaches.get(tId) || [];
      const idx = list.findIndex((b) => b.id === id);
      if (idx >= 0) list[idx] = updated;
    }

    this.safeAudit(tId, actorId, 'HIPAA_BREACH_UPDATED', id, {
      lowProbabilityDetermination: updated.lowProbabilityDetermination,
      status: updated.status
    });
    return updated;
  }

  // ── 5. LIVE READINESS OVERVIEW (ZERO HARDCODED LIES) ────────────────────────

  public getOverview(tenantId: string): HipaaOverviewSummary {
    const tId = assertTenant(tenantId);
    const safeguards = this.listSafeguards(tId);
    const risks = this.listRiskAnalyses(tId);
    const baas = this.listBaas(tId);
    const breaches = this.listBreaches(tId);

    const isDone = (s: SafeguardStatus) =>
      s === 'IMPLEMENTED' || s === 'ADDRESSABLE_EQUIVALENT' || s === 'NOT_APPLICABLE';

    const categories: HipaaRuleCategory[] = [
      'ADMINISTRATIVE',
      'PHYSICAL',
      'TECHNICAL',
      'ORGANIZATIONAL_DOCS',
      'PRIVACY',
      'BREACH'
    ];

    const categoryBreakdown: HipaaCategorySummary[] = categories.map((cat) => {
      const subset = safeguards.filter((s) => s.ruleCategory === cat);
      const completed = subset.filter((s) => isDone(s.status)).length;
      const partial = subset.filter((s) => s.status === 'PARTIAL').length;
      const gap = subset.filter((s) => s.status === 'GAP').length;
      const notAssessed = subset.filter((s) => s.status === 'NOT_ASSESSED').length;
      const weighted = completed + partial * 0.5;
      const readinessPercent = subset.length > 0 ? Math.round((weighted / subset.length) * 1000) / 10 : 0;
      return {
        category: cat,
        label: HIPAA_RULE_CATEGORIES[cat].label,
        cfrSubpart: HIPAA_RULE_CATEGORIES[cat].cfrSubpart,
        totalSpecs: subset.length,
        completedSpecs: completed,
        partialSpecs: partial,
        gapSpecs: gap,
        notAssessedSpecs: notAssessed,
        readinessPercent
      };
    });

    const completedCount = safeguards.filter((s) => isDone(s.status)).length;
    const partialCount = safeguards.filter((s) => s.status === 'PARTIAL').length;
    const gapCount = safeguards.filter((s) => s.status === 'GAP').length;
    const notAssessedCount = safeguards.filter((s) => s.status === 'NOT_ASSESSED').length;
    const overallWeighted = completedCount + partialCount * 0.5;
    const overallReadinessPercent =
      safeguards.length > 0 ? Math.round((overallWeighted / safeguards.length) * 1000) / 10 : 0;

    return {
      tenantId: tId,
      statutoryScope: '45 CFR Parts 160 & 164 (Security, Privacy & Breach Notification Rules)',
      totalSpecifications: safeguards.length,
      requiredCount: safeguards.filter((s) => s.specType === 'REQUIRED').length,
      addressableCount: safeguards.filter((s) => s.specType === 'ADDRESSABLE').length,
      completedCount,
      partialCount,
      gapCount,
      notAssessedCount,
      overallReadinessPercent,
      categoryBreakdown,
      openHighOrCriticalRisks: risks.filter(
        (r) => r.status !== 'MITIGATED' && (r.riskLevel === 'HIGH' || r.riskLevel === 'CRITICAL')
      ).length,
      totalRiskAnalyses: risks.length,
      executedBaaCount: baas.filter((b) => b.agreementStatus === 'EXECUTED').length,
      totalBaaCount: baas.length,
      activeBreachCount: breaches.filter((b) => b.status !== 'CLOSED').length,
      pendingImmediateHhsNotices: breaches.filter(
        (b) => b.hhsOcrTier === 'IMMEDIATE_60D_GE_500' && b.status !== 'NOTIFIED' && b.status !== 'CLOSED'
      ).length,
      evaluatedAt: new Date().toISOString()
    };
  }
}

export const hipaaComplianceService = HipaaComplianceService.getInstance();
