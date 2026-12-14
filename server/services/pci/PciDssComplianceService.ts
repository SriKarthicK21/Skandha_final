// ============================================================================
// SKANDA ENTERPRISE GRC: PCI DSS v4.0.1 PRODUCTION COMPLIANCE ENGINE
// Standard: Payment Card Industry Data Security Standard v4.0.1 (Reqs 1–12)
// Path: server/services/pci/PciDssComplianceService.ts
//
// Production Invariants:
// - Strictly tenant-scoped: every SQLite query & memory map keys by tenantId.
// - Production Fail-Closed (NODE_ENV === 'production'): refuses silent memory
//   fallback and refuses runtime DDL mutation (VERIFY_ONLY on sqlite_master -> 503).
// - Zero-PAN / Zero-SAD Guard: Luhn-valid 13–19 digit PANs + CVV/CVC/Track
//   patterns rejected across all inputs with HTTP 422 RAW_PAN_PROHIBITED.
// - Complete v4.0.1 Operational Coverage: Reqs 1–12, CDE Scope & 8.4.2 MFA,
//   ASV/Pentest Scans, Targeted Risk Analyses (12.3.1), SAQ/RoC Profile,
//   TPSP Vendors (12.8), Payment Page Script Inventory (6.4.3/11.6.1),
//   8-Gate AoC Readiness Engine, and SHA-256 Checksummed Export.
// ============================================================================

import crypto from 'crypto';
import { sqliteManager, isSqliteBackendAvailable, getSqliteDriverInfo } from '../../db/sqliteManager.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import {
  PCI_REQUIREMENTS,
  PCI_PRINCIPAL_REQUIREMENTS,
  PciGoalCategory,
  PciRequirementSpec,
} from '../../../src/data/pciDssMasterData.js';

export type PciReqStatus =
  | 'NOT_ASSESSED'
  | 'IN_PLACE'
  | 'CUSTOMIZED_APPROACH'
  | 'COMPENSATING_CONTROL'
  | 'IN_PROGRESS'
  | 'NOT_IN_PLACE'
  | 'NOT_APPLICABLE';

export interface PciRequirementAssessment extends PciRequirementSpec {
  status: PciReqStatus;
  customizedRationale: string;
  ownerName: string;
  evidenceRef: string;
  lastReviewedBy: string | null;
  updatedAt: string | null;
}

export interface PciCdeAssetRecord {
  id: string;
  tenantId: string;
  assetName: string;
  environmentZone: 'IN_SCOPE_CDE' | 'CONNECTED_TO_CDE' | 'OUT_OF_SCOPE_SEGMENTED';
  cardDataTreatment: 'TOKENIZED_VAULT' | 'AES256_ENCRYPTED' | 'TRANSIENT_MEMORY_ONLY' | 'NO_CHD';
  networkSegmentVlan: string;
  mfaEnforcedReq842: boolean;
  encryptionAtRestVerified: boolean;
  segmentationVerified: boolean;
  owner: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type PciScanType =
  | 'ASV_EXTERNAL'
  | 'INTERNAL_VULN'
  | 'CDE_PENTEST'
  | 'SEGMENTATION_PENTEST';

export interface PciScanRecord {
  id: string;
  tenantId: string;
  scanType: PciScanType;
  vendorOrQsa: string;
  scanDate: string;
  nextDueDate: string;
  openCvss4PlusVulns: number;
  scanResult: 'PASS' | 'FAIL' | 'REMEDIATING';
  attestationRef: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PciTargetedRiskAnalysisRecord {
  id: string;
  tenantId: string;
  requirementRef: string;
  controlActivity: string;
  definedFrequency: string;
  likelihood: number;
  impact: number;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  justification: string;
  approvedBy: string;
  reviewDate: string;
  status: 'DRAFT' | 'APPROVED' | 'EXPIRED';
  createdAt: string;
  updatedAt: string;
}

export type PciSaqType =
  | 'SAQ_A'
  | 'SAQ_A_EP'
  | 'SAQ_B'
  | 'SAQ_C'
  | 'SAQ_C_VT'
  | 'SAQ_D_MERCHANT'
  | 'SAQ_D_SERVICE_PROVIDER'
  | 'QSA_ROC';

export interface PciSaqProfileRecord {
  tenantId: string;
  entityRole: 'MERCHANT' | 'SERVICE_PROVIDER';
  merchantLevel: 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3' | 'LEVEL_4';
  saqType: PciSaqType;
  acquirerName: string;
  qsaFirm: string;
  annualScopeConfirmedDate: string | null;
  targetAocDate: string | null;
  updatedAt: string;
}

export interface PciTpspVendorRecord {
  id: string;
  tenantId: string;
  vendorName: string;
  serviceScope: string;
  epaymentsHandled: boolean;
  aocStatus: 'CURRENT' | 'PENDING_RENEWAL' | 'EXPIRED' | 'MISSING';
  aocVerifiedDate: string | null;
  aocExpiryDate: string | null;
  req1285MatrixSigned: boolean;
  sharedResponsibilities: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
}

export interface PciPaymentScriptRecord {
  id: string;
  tenantId: string;
  pagePath: string;
  scriptUrl: string;
  providerName: string;
  businessJustification: string;
  integrityMethod: 'SRI_HASH' | 'CSP_HASH_NONCE' | 'SELF_HOSTED' | 'PENDING';
  sriDigestSha384: string;
  tamperAlertActive: boolean;
  approvalStatus: 'AUTHORIZED' | 'PENDING_REVIEW' | 'BLOCKED';
  authorizedBy: string;
  lastVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PciPrincipalReqSummary {
  req: number;
  title: string;
  goal: PciGoalCategory;
  totalReqs: number;
  satisfiedReqs: number;
  inProgressReqs: number;
  gapReqs: number;
  notAssessedReqs: number;
  readinessPercent: number;
}

export interface PciAocGateCheck {
  gateId: string;
  requirementRef: string;
  title: string;
  passed: boolean;
  detail: string;
  remediationAction: string;
}

export interface PciAocReadinessResult {
  tenantId: string;
  readyForAttestation: boolean;
  passedGatesCount: number;
  totalGatesCount: number;
  gates: PciAocGateCheck[];
  evaluatedAt: string;
}

export interface PciOverviewSummary {
  tenantId: string;
  standardVersion: string;
  totalRequirements: number;
  v4MandatoryNewCount: number;
  satisfiedCount: number;
  customizedApproachCount: number;
  inProgressCount: number;
  gapCount: number;
  notAssessedCount: number;
  overallReadinessPercent: number;
  principalBreakdown: PciPrincipalReqSummary[];
  cdeInScopeAssets: number;
  cdeMfaCoveredCount: number;
  latestAsvStatus: 'PASS' | 'FAIL' | 'REMEDIATING' | 'NONE';
  failingScansCount: number;
  approvedTraCount: number;
  totalTraCount: number;
  tpspCurrentCount: number;
  tpspTotalCount: number;
  authorizedScriptsCount: number;
  totalScriptsCount: number;
  aocReady: boolean;
  saqProfile: PciSaqProfileRecord;
  evaluatedAt: string;
}

export class PciValidationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'PciValidationError';
  }
}

const REQUIRED_PCI_TABLES = [
  'pci_requirement_assessments',
  'pci_cde_scope_assets',
  'pci_asv_pentest_scans',
  'pci_targeted_risk_analyses',
  'pci_saq_profiles',
  'pci_tpsp_vendors',
  'pci_payment_scripts',
] as const;

const PCI_DDL = `
  CREATE TABLE IF NOT EXISTS pci_requirement_assessments (
    tenant_id TEXT NOT NULL,
    req_id TEXT NOT NULL,
    status TEXT NOT NULL,
    customized_rationale TEXT NOT NULL DEFAULT '',
    owner_name TEXT NOT NULL DEFAULT '',
    evidence_ref TEXT NOT NULL DEFAULT '',
    last_reviewed_by TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, req_id)
  );

  CREATE TABLE IF NOT EXISTS pci_cde_scope_assets (
    tenant_id TEXT NOT NULL,
    id TEXT NOT NULL,
    asset_name TEXT NOT NULL,
    environment_zone TEXT NOT NULL,
    card_data_treatment TEXT NOT NULL,
    network_segment_vlan TEXT NOT NULL DEFAULT '',
    mfa_enforced_req842 INTEGER NOT NULL DEFAULT 0,
    encryption_at_rest_verified INTEGER NOT NULL DEFAULT 0,
    segmentation_verified INTEGER NOT NULL DEFAULT 0,
    owner TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, id)
  );

  CREATE TABLE IF NOT EXISTS pci_asv_pentest_scans (
    tenant_id TEXT NOT NULL,
    id TEXT NOT NULL,
    scan_type TEXT NOT NULL,
    vendor_or_qsa TEXT NOT NULL,
    scan_date TEXT NOT NULL,
    next_due_date TEXT NOT NULL,
    open_cvss4_plus_vulns INTEGER NOT NULL DEFAULT 0,
    scan_result TEXT NOT NULL,
    attestation_ref TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, id)
  );

  CREATE TABLE IF NOT EXISTS pci_targeted_risk_analyses (
    tenant_id TEXT NOT NULL,
    id TEXT NOT NULL,
    requirement_ref TEXT NOT NULL,
    control_activity TEXT NOT NULL,
    defined_frequency TEXT NOT NULL,
    likelihood INTEGER NOT NULL,
    impact INTEGER NOT NULL,
    risk_score INTEGER NOT NULL,
    risk_level TEXT NOT NULL,
    justification TEXT NOT NULL DEFAULT '',
    approved_by TEXT NOT NULL DEFAULT '',
    review_date TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'DRAFT',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, id)
  );

  CREATE TABLE IF NOT EXISTS pci_saq_profiles (
    tenant_id TEXT PRIMARY KEY,
    entity_role TEXT NOT NULL,
    merchant_level TEXT NOT NULL,
    saq_type TEXT NOT NULL,
    acquirer_name TEXT NOT NULL DEFAULT '',
    qsa_firm TEXT NOT NULL DEFAULT '',
    annual_scope_confirmed_date TEXT,
    target_aoc_date TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pci_tpsp_vendors (
    tenant_id TEXT NOT NULL,
    id TEXT NOT NULL,
    vendor_name TEXT NOT NULL,
    service_scope TEXT NOT NULL,
    epayments_handled INTEGER NOT NULL DEFAULT 1,
    aoc_status TEXT NOT NULL,
    aoc_verified_date TEXT,
    aoc_expiry_date TEXT,
    req1285_matrix_signed INTEGER NOT NULL DEFAULT 0,
    shared_responsibilities TEXT NOT NULL DEFAULT '',
    owner TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, id)
  );

  CREATE TABLE IF NOT EXISTS pci_payment_scripts (
    tenant_id TEXT NOT NULL,
    id TEXT NOT NULL,
    page_path TEXT NOT NULL,
    script_url TEXT NOT NULL,
    provider_name TEXT NOT NULL DEFAULT '',
    business_justification TEXT NOT NULL,
    integrity_method TEXT NOT NULL,
    sri_digest_sha384 TEXT NOT NULL DEFAULT '',
    tamper_alert_active INTEGER NOT NULL DEFAULT 0,
    approval_status TEXT NOT NULL,
    authorized_by TEXT NOT NULL DEFAULT '',
    last_verified_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (tenant_id, id)
  );

  CREATE INDEX IF NOT EXISTS idx_pci_req_tenant ON pci_requirement_assessments(tenant_id, status);
  CREATE INDEX IF NOT EXISTS idx_pci_cde_tenant ON pci_cde_scope_assets(tenant_id, environment_zone);
  CREATE INDEX IF NOT EXISTS idx_pci_scan_tenant ON pci_asv_pentest_scans(tenant_id, scan_type, scan_date);
  CREATE INDEX IF NOT EXISTS idx_pci_tra_tenant ON pci_targeted_risk_analyses(tenant_id, status);
  CREATE INDEX IF NOT EXISTS idx_pci_tpsp_tenant ON pci_tpsp_vendors(tenant_id, aoc_status);
  CREATE INDEX IF NOT EXISTS idx_pci_script_tenant ON pci_payment_scripts(tenant_id, approval_status);
`;

const PAN_CANDIDATE_PATTERN = /\b(?:\d[ -]*?){13,19}\b/g;
const SAD_CVV_TRACK_PATTERN =
  /(?:\b(cvv2?|cvc2?|cid|pin\s*block)\s*[:=#-]\s*\d{3,4}\b|%B\d{13,19}\^|;\d{13,19}=\d{4})/i;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isLuhnValid(digits: string): boolean {
  if (digits.length < 13 || digits.length > 19) return false;
  if (/^0+$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function assertNoRawCardData(values: unknown[]): void {
  for (const val of values) {
    if (typeof val !== 'string' || !val) continue;
    if (SAD_CVV_TRACK_PATTERN.test(val)) {
      throw new PciValidationError(
        'RAW_PAN_PROHIBITED',
        'Payload contains suspected Sensitive Authentication Data (CVV/CVC/Track). Never store SAD or raw card data in GRC metadata.',
        422
      );
    }
    const matches = val.match(PAN_CANDIDATE_PATTERN);
    if (matches) {
      for (const candidate of matches) {
        const digitsOnly = candidate.replace(/\D/g, '');
        if (isLuhnValid(digitsOnly)) {
          throw new PciValidationError(
            'RAW_PAN_PROHIBITED',
            'Payload contains a suspected raw Primary Account Number (PAN). Store masked last-4 or tokenized metadata references only.',
            422
          );
        }
      }
    }
  }
}

function assertTenant(tenantId: string): string {
  if (!tenantId || typeof tenantId !== 'string' || tenantId.trim().length === 0) {
    throw new PciValidationError('AUTH_TENANT_MISSING', 'Authenticated tenant context is required.', 401);
  }
  return tenantId.trim();
}

function assertEnum<T extends string>(val: unknown, allowed: readonly T[], fieldName: string): T {
  if (typeof val !== 'string' || !allowed.includes(val as T)) {
    throw new PciValidationError(
      'INVALID_ENUM',
      `Invalid value '${String(val)}' for ${fieldName}. Allowed: ${allowed.join(', ')}.`,
      400
    );
  }
  return val as T;
}

function assertBoundedString(
  val: unknown,
  fieldName: string,
  maxLen: number,
  required: boolean = false
): string {
  if (val === undefined || val === null) {
    if (required) {
      throw new PciValidationError('VALIDATION_ERROR', `${fieldName} is required.`, 400);
    }
    return '';
  }
  if (typeof val !== 'string') {
    throw new PciValidationError('VALIDATION_ERROR', `${fieldName} must be a string.`, 400);
  }
  const trimmed = val.trim();
  if (required && trimmed.length === 0) {
    throw new PciValidationError('VALIDATION_ERROR', `${fieldName} is required.`, 400);
  }
  if (trimmed.length > maxLen) {
    throw new PciValidationError(
      'VALIDATION_ERROR',
      `${fieldName} exceeds maximum length of ${maxLen} characters.`,
      400
    );
  }
  return trimmed;
}

function assertIsoDate(val: unknown, fieldName: string, required: boolean = false): string | null {
  if (val === undefined || val === null || val === '') {
    if (required) {
      throw new PciValidationError('VALIDATION_ERROR', `${fieldName} (YYYY-MM-DD) is required.`, 400);
    }
    return null;
  }
  if (typeof val !== 'string' || !ISO_DATE_PATTERN.test(val.trim()) || Number.isNaN(Date.parse(val.trim()))) {
    throw new PciValidationError('INVALID_DATE', `${fieldName} must be a valid YYYY-MM-DD date.`, 400);
  }
  return val.trim();
}

function assertSafeScriptUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    throw new PciValidationError(
      'INVALID_SCRIPT_URL',
      'Disallowed script URL scheme. Only https:// origins or relative app paths are permitted.',
      400
    );
  }
  if (!trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
    throw new PciValidationError(
      'INVALID_SCRIPT_URL',
      'Payment page scripts (Req 6.4.3) must load over HTTPS or a self-hosted relative path.',
      400
    );
  }
  return trimmed;
}

function addDays(isoDate: string, days: number): string {
  const parsed = Date.parse(isoDate);
  const baseMs = Number.isNaN(parsed) ? Date.now() : parsed;
  return new Date(baseMs + days * 86400000).toISOString().split('T')[0];
}

function computeRiskLevel(score: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  if (score >= 16) return 'CRITICAL';
  if (score >= 10) return 'HIGH';
  if (score >= 5) return 'MEDIUM';
  return 'LOW';
}

function sanitizeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export class PciDssComplianceService {
  private static instance: PciDssComplianceService;
  private initializedDbPaths = new Set<string>();

  // Tenant-keyed fallback memory store (active ONLY when non-production & SQLite unavailable)
  private memRequirements = new Map<
    string,
    Map<string, Omit<PciRequirementAssessment, keyof PciRequirementSpec>>
  >();
  private memAssets = new Map<string, PciCdeAssetRecord[]>();
  private memScans = new Map<string, PciScanRecord[]>();
  private memTras = new Map<string, PciTargetedRiskAnalysisRecord[]>();
  private memSaqProfiles = new Map<string, PciSaqProfileRecord>();
  private memTpsps = new Map<string, PciTpspVendorRecord[]>();
  private memScripts = new Map<string, PciPaymentScriptRecord[]>();

  private constructor() {}

  public static getInstance(): PciDssComplianceService {
    if (!PciDssComplianceService.instance) {
      PciDssComplianceService.instance = new PciDssComplianceService();
    }
    return PciDssComplianceService.instance;
  }

  private getDbOrNull(): any | null {
    const isProd = process.env.NODE_ENV === 'production';

    if (!isSqliteBackendAvailable()) {
      if (isProd) {
        throw new PciValidationError(
          'PERSISTENCE_UNAVAILABLE',
          'PCI DSS persistence is unavailable in production (no durable SQLite driver active).',
          503
        );
      }
      return null;
    }

    const db = sqliteManager.getDb();
    const dbKey = sqliteManager.getDbPath() || 'default';

    if (!this.initializedDbPaths.has(dbKey)) {
      const existingTables = new Set(
        (
          db
            .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'pci_%'`)
            .all() as Array<{ name: string }>
        ).map((r) => r.name)
      );
      const missingTables = REQUIRED_PCI_TABLES.filter((tbl) => !existingTables.has(tbl));

      if (missingTables.length > 0) {
        if (isProd) {
          throw new PciValidationError(
            'PERSISTENCE_UNAVAILABLE',
            `Production database missing required PCI DSS tables (${missingTables.join(', ')}). Run controlled migration 002/017.`,
            503
          );
        }
        db.exec(PCI_DDL);
      }
      this.initializedDbPaths.add(dbKey);
    }

    return db;
  }

  private safeAudit(
    tenantId: string,
    actorId: string,
    action: string,
    entityId: string,
    details: Record<string, unknown>
  ): void {
    try {
      enterpriseAuditService.recordAuditLog({
        tenantId,
        action,
        entity: 'PCI_DSS_COMPLIANCE',
        entityId,
        actor: actorId,
        actorRole: 'PCI_OPERATOR',
        newState: details,
        result: 'SUCCESS',
      });
    } catch {
      // Audit degradation does not crash synchronous queries after validation
    }
  }

  // ── 1. REQUIREMENTS MATRIX (Reqs 1–12) ──────────────────────────────────────

  public listRequirements(
    tenantId: string,
    filters?: { principalReq?: string; status?: string; search?: string; v4NewOnly?: boolean }
  ): PciRequirementAssessment[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();

    const storedMap = new Map<string, any>();
    if (db) {
      const rows = db
        .prepare(`SELECT * FROM pci_requirement_assessments WHERE tenant_id = ?`)
        .all(tId) as any[];
      for (const row of rows) {
        storedMap.set(row.req_id, row);
      }
    } else {
      const mem = this.memRequirements.get(tId);
      if (mem) {
        for (const [reqId, val] of mem.entries()) {
          storedMap.set(reqId, val);
        }
      }
    }

    let items: PciRequirementAssessment[] = PCI_REQUIREMENTS.map((spec) => {
      const saved = storedMap.get(spec.id);
      return {
        ...spec,
        status: (saved?.status as PciReqStatus) || 'NOT_ASSESSED',
        customizedRationale: saved?.customized_rationale ?? saved?.customizedRationale ?? '',
        ownerName: saved?.owner_name ?? saved?.ownerName ?? spec.ownerRole,
        evidenceRef: saved?.evidence_ref ?? saved?.evidenceRef ?? '',
        lastReviewedBy: saved?.last_reviewed_by ?? saved?.lastReviewedBy ?? null,
        updatedAt: saved?.updated_at ?? saved?.updatedAt ?? null,
      };
    });

    if (filters?.principalReq && filters.principalReq !== 'ALL') {
      const num = Number(filters.principalReq);
      if (!Number.isNaN(num)) {
        items = items.filter((r) => r.principalReq === num);
      }
    }
    if (filters?.status && filters.status !== 'ALL') {
      items = items.filter((r) => r.status === filters.status);
    }
    if (filters?.v4NewOnly) {
      items = items.filter((r) => r.isV4MandatoryNew);
    }
    if (filters?.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter(
        (r) =>
          r.reqNumber.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      );
    }

    return items;
  }

  public updateRequirement(
    tenantId: string,
    actorId: string,
    reqId: string,
    patch: {
      status: PciReqStatus;
      customizedRationale?: string;
      ownerName?: string;
      evidenceRef?: string;
    }
  ): PciRequirementAssessment {
    const tId = assertTenant(tenantId);
    const spec = PCI_REQUIREMENTS.find((r) => r.id === reqId);
    if (!spec) {
      throw new PciValidationError('REQ_NOT_FOUND', `PCI DSS requirement '${reqId}' not found.`, 404);
    }

    const status = assertEnum(
      patch.status,
      [
        'NOT_ASSESSED',
        'IN_PLACE',
        'CUSTOMIZED_APPROACH',
        'COMPENSATING_CONTROL',
        'IN_PROGRESS',
        'NOT_IN_PLACE',
        'NOT_APPLICABLE',
      ] as const,
      'status'
    );

    if (spec.approachSupport === 'DEFINED_ONLY' && status === 'CUSTOMIZED_APPROACH') {
      throw new PciValidationError(
        'CUSTOMIZED_APPROACH_PROHIBITED',
        `PCI DSS v4.0.1 does not permit the Customized Approach for Requirement ${spec.reqNumber} (${spec.title}).`,
        400
      );
    }

    const rationale = assertBoundedString(patch.customizedRationale, 'customizedRationale', 2000, false);
    if ((status === 'CUSTOMIZED_APPROACH' || status === 'COMPENSATING_CONTROL') && rationale.length < 15) {
      throw new PciValidationError(
        'RATIONALE_REQUIRED',
        `PCI DSS v4.0.1 requires a documented Controls Matrix / compensating rationale (>= 15 characters) when selecting ${status}.`,
        400
      );
    }
    if (status === 'NOT_APPLICABLE' && rationale.length < 10) {
      throw new PciValidationError(
        'RATIONALE_REQUIRED',
        `Documented scope exclusion rationale (>= 10 characters) is required when marking Req ${spec.reqNumber} NOT_APPLICABLE.`,
        400
      );
    }

    const ownerName = assertBoundedString(patch.ownerName, 'ownerName', 160, false) || spec.ownerRole;
    const evidenceRef = assertBoundedString(patch.evidenceRef, 'evidenceRef', 255, false);

    assertNoRawCardData([rationale, ownerName, evidenceRef]);

    const now = new Date().toISOString();
    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO pci_requirement_assessments
         (tenant_id, req_id, status, customized_rationale, owner_name, evidence_ref, last_reviewed_by, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(tenant_id, req_id) DO UPDATE SET
           status = excluded.status,
           customized_rationale = excluded.customized_rationale,
           owner_name = excluded.owner_name,
           evidence_ref = excluded.evidence_ref,
           last_reviewed_by = excluded.last_reviewed_by,
           updated_at = excluded.updated_at`
      ).run(tId, reqId, status, rationale, ownerName, evidenceRef, actorId, now);
    } else {
      if (!this.memRequirements.has(tId)) this.memRequirements.set(tId, new Map());
      this.memRequirements.get(tId)!.set(reqId, {
        status,
        customizedRationale: rationale,
        ownerName,
        evidenceRef,
        lastReviewedBy: actorId,
        updatedAt: now,
      });
    }

    this.safeAudit(tId, actorId, 'PCI_REQUIREMENT_UPDATED', reqId, {
      reqNumber: spec.reqNumber,
      status,
    });

    return {
      ...spec,
      status,
      customizedRationale: rationale,
      ownerName,
      evidenceRef,
      lastReviewedBy: actorId,
      updatedAt: now,
    };
  }

  // ── 2. CDE ASSET & SEGMENTATION SCOPE REGISTRY ──────────────────────────────

  public listCdeAssets(tenantId: string): PciCdeAssetRecord[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const rows = db
        .prepare(`SELECT * FROM pci_cde_scope_assets WHERE tenant_id = ? ORDER BY created_at DESC`)
        .all(tId) as any[];
      return rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        assetName: r.asset_name,
        environmentZone: r.environment_zone,
        cardDataTreatment: r.card_data_treatment,
        networkSegmentVlan: r.network_segment_vlan,
        mfaEnforcedReq842: Boolean(r.mfa_enforced_req842),
        encryptionAtRestVerified: Boolean(r.encryption_at_rest_verified),
        segmentationVerified: Boolean(r.segmentation_verified),
        owner: r.owner,
        notes: r.notes,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    }
    return [...(this.memAssets.get(tId) || [])];
  }

  public createCdeAsset(
    tenantId: string,
    actorId: string,
    input: {
      assetName: string;
      environmentZone?: PciCdeAssetRecord['environmentZone'];
      cardDataTreatment?: PciCdeAssetRecord['cardDataTreatment'];
      networkSegmentVlan?: string;
      mfaEnforcedReq842?: boolean;
      encryptionAtRestVerified?: boolean;
      segmentationVerified?: boolean;
      owner?: string;
      notes?: string;
    }
  ): PciCdeAssetRecord {
    const tId = assertTenant(tenantId);
    const assetName = assertBoundedString(input.assetName, 'assetName', 200, true);
    const environmentZone = assertEnum(
      input.environmentZone || 'IN_SCOPE_CDE',
      ['IN_SCOPE_CDE', 'CONNECTED_TO_CDE', 'OUT_OF_SCOPE_SEGMENTED'] as const,
      'environmentZone'
    );
    const cardDataTreatment = assertEnum(
      input.cardDataTreatment || 'TOKENIZED_VAULT',
      ['TOKENIZED_VAULT', 'AES256_ENCRYPTED', 'TRANSIENT_MEMORY_ONLY', 'NO_CHD'] as const,
      'cardDataTreatment'
    );
    const networkSegmentVlan = assertBoundedString(input.networkSegmentVlan, 'networkSegmentVlan', 200, false);
    const owner = assertBoundedString(input.owner, 'owner', 160, false) || actorId;
    const notes = assertBoundedString(input.notes, 'notes', 2000, false);

    assertNoRawCardData([assetName, networkSegmentVlan, owner, notes]);

    const now = new Date().toISOString();
    const record: PciCdeAssetRecord = {
      id: `pcia_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: tId,
      assetName,
      environmentZone,
      cardDataTreatment,
      networkSegmentVlan,
      mfaEnforcedReq842: Boolean(input.mfaEnforcedReq842),
      encryptionAtRestVerified: Boolean(input.encryptionAtRestVerified),
      segmentationVerified: Boolean(input.segmentationVerified),
      owner,
      notes,
      createdAt: now,
      updatedAt: now,
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO pci_cde_scope_assets
         (tenant_id, id, asset_name, environment_zone, card_data_treatment, network_segment_vlan,
          mfa_enforced_req842, encryption_at_rest_verified, segmentation_verified, owner, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        record.tenantId,
        record.id,
        record.assetName,
        record.environmentZone,
        record.cardDataTreatment,
        record.networkSegmentVlan,
        record.mfaEnforcedReq842 ? 1 : 0,
        record.encryptionAtRestVerified ? 1 : 0,
        record.segmentationVerified ? 1 : 0,
        record.owner,
        record.notes,
        record.createdAt,
        record.updatedAt
      );
    } else {
      const list = this.memAssets.get(tId) || [];
      list.unshift(record);
      this.memAssets.set(tId, list);
    }

    this.safeAudit(tId, actorId, 'PCI_CDE_ASSET_CREATED', record.id, {
      assetName: record.assetName,
      environmentZone: record.environmentZone,
    });
    return record;
  }

  public updateCdeAsset(
    tenantId: string,
    actorId: string,
    id: string,
    patch: {
      environmentZone?: PciCdeAssetRecord['environmentZone'];
      cardDataTreatment?: PciCdeAssetRecord['cardDataTreatment'];
      mfaEnforcedReq842?: boolean;
      encryptionAtRestVerified?: boolean;
      segmentationVerified?: boolean;
    }
  ): PciCdeAssetRecord {
    const tId = assertTenant(tenantId);
    const existing = this.listCdeAssets(tId).find((a) => a.id === id);
    if (!existing) {
      throw new PciValidationError('NOT_FOUND', 'PCI CDE scope asset not found for tenant.', 404);
    }

    const environmentZone =
      patch.environmentZone !== undefined
        ? assertEnum(
            patch.environmentZone,
            ['IN_SCOPE_CDE', 'CONNECTED_TO_CDE', 'OUT_OF_SCOPE_SEGMENTED'] as const,
            'environmentZone'
          )
        : existing.environmentZone;

    const cardDataTreatment =
      patch.cardDataTreatment !== undefined
        ? assertEnum(
            patch.cardDataTreatment,
            ['TOKENIZED_VAULT', 'AES256_ENCRYPTED', 'TRANSIENT_MEMORY_ONLY', 'NO_CHD'] as const,
            'cardDataTreatment'
          )
        : existing.cardDataTreatment;

    const updated: PciCdeAssetRecord = {
      ...existing,
      environmentZone,
      cardDataTreatment,
      mfaEnforcedReq842: patch.mfaEnforcedReq842 ?? existing.mfaEnforcedReq842,
      encryptionAtRestVerified: patch.encryptionAtRestVerified ?? existing.encryptionAtRestVerified,
      segmentationVerified: patch.segmentationVerified ?? existing.segmentationVerified,
      updatedAt: new Date().toISOString(),
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `UPDATE pci_cde_scope_assets
         SET environment_zone = ?, card_data_treatment = ?, mfa_enforced_req842 = ?,
             encryption_at_rest_verified = ?, segmentation_verified = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(
        updated.environmentZone,
        updated.cardDataTreatment,
        updated.mfaEnforcedReq842 ? 1 : 0,
        updated.encryptionAtRestVerified ? 1 : 0,
        updated.segmentationVerified ? 1 : 0,
        updated.updatedAt,
        tId,
        id
      );
    } else {
      const list = this.memAssets.get(tId) || [];
      const idx = list.findIndex((a) => a.id === id);
      if (idx >= 0) list[idx] = updated;
    }

    this.safeAudit(tId, actorId, 'PCI_CDE_ASSET_UPDATED', id, {
      environmentZone: updated.environmentZone,
      mfaEnforcedReq842: updated.mfaEnforcedReq842,
    });
    return updated;
  }

  public deleteCdeAsset(tenantId: string, actorId: string, id: string): void {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const result = db
        .prepare(`DELETE FROM pci_cde_scope_assets WHERE tenant_id = ? AND id = ?`)
        .run(tId, id);
      if (!result || result.changes === 0) {
        throw new PciValidationError('NOT_FOUND', 'PCI CDE scope asset not found for tenant.', 404);
      }
    } else {
      const list = this.memAssets.get(tId) || [];
      const next = list.filter((a) => a.id !== id);
      if (next.length === list.length) {
        throw new PciValidationError('NOT_FOUND', 'PCI CDE scope asset not found for tenant.', 404);
      }
      this.memAssets.set(tId, next);
    }
    this.safeAudit(tId, actorId, 'PCI_CDE_ASSET_DELETED', id, {});
  }

  // ── 3. ASV SCANS & PENETRATION TESTING ──────────────────────────────────────

  public listScans(tenantId: string): PciScanRecord[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const rows = db
        .prepare(`SELECT * FROM pci_asv_pentest_scans WHERE tenant_id = ? ORDER BY scan_date DESC, created_at DESC`)
        .all(tId) as any[];
      return rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        scanType: r.scan_type,
        vendorOrQsa: r.vendor_or_qsa,
        scanDate: r.scan_date,
        nextDueDate: r.next_due_date,
        openCvss4PlusVulns: Number(r.open_cvss4_plus_vulns),
        scanResult: r.scan_result,
        attestationRef: r.attestation_ref,
        notes: r.notes,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    }
    return [...(this.memScans.get(tId) || [])];
  }

  public createScan(
    tenantId: string,
    actorId: string,
    input: {
      scanType?: PciScanType;
      vendorOrQsa: string;
      scanDate: string;
      openCvss4PlusVulns?: number;
      scanResult?: PciScanRecord['scanResult'];
      attestationRef?: string;
      notes?: string;
    }
  ): PciScanRecord {
    const tId = assertTenant(tenantId);
    const scanType = assertEnum(
      input.scanType || 'ASV_EXTERNAL',
      ['ASV_EXTERNAL', 'INTERNAL_VULN', 'CDE_PENTEST', 'SEGMENTATION_PENTEST'] as const,
      'scanType'
    );
    const vendorOrQsa = assertBoundedString(input.vendorOrQsa, 'vendorOrQsa', 200, true);
    const scanDate = assertIsoDate(input.scanDate, 'scanDate', true)!;
    const requestedResult = input.scanResult
      ? assertEnum(input.scanResult, ['PASS', 'FAIL', 'REMEDIATING'] as const, 'scanResult')
      : 'PASS';
    const attestationRef = assertBoundedString(input.attestationRef, 'attestationRef', 255, false);
    const notes = assertBoundedString(input.notes, 'notes', 2000, false);

    assertNoRawCardData([vendorOrQsa, attestationRef, notes]);

    const profile = this.getSaqProfile(tId);
    const intervalDays =
      scanType === 'ASV_EXTERNAL' || scanType === 'INTERNAL_VULN'
        ? 90
        : scanType === 'SEGMENTATION_PENTEST' && profile.entityRole === 'SERVICE_PROVIDER'
          ? 180
          : 365;

    const openVulns = Math.max(0, Math.round(Number(input.openCvss4PlusVulns) || 0));
    // PCI SSC ASV rule: unresolved CVSS >= 4.0 blocks PASS status
    const resolvedResult: PciScanRecord['scanResult'] = openVulns > 0 ? 'FAIL' : requestedResult;

    const now = new Date().toISOString();
    const record: PciScanRecord = {
      id: `pcis_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: tId,
      scanType,
      vendorOrQsa,
      scanDate,
      nextDueDate: addDays(scanDate, intervalDays),
      openCvss4PlusVulns: openVulns,
      scanResult: resolvedResult,
      attestationRef,
      notes,
      createdAt: now,
      updatedAt: now,
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO pci_asv_pentest_scans
         (tenant_id, id, scan_type, vendor_or_qsa, scan_date, next_due_date, open_cvss4_plus_vulns,
          scan_result, attestation_ref, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        record.tenantId,
        record.id,
        record.scanType,
        record.vendorOrQsa,
        record.scanDate,
        record.nextDueDate,
        record.openCvss4PlusVulns,
        record.scanResult,
        record.attestationRef,
        record.notes,
        record.createdAt,
        record.updatedAt
      );
    } else {
      const list = this.memScans.get(tId) || [];
      list.unshift(record);
      this.memScans.set(tId, list);
    }

    this.safeAudit(tId, actorId, 'PCI_SCAN_LOGGED', record.id, {
      scanType: record.scanType,
      scanResult: record.scanResult,
      openCvss4PlusVulns: record.openCvss4PlusVulns,
    });
    return record;
  }

  public updateScan(
    tenantId: string,
    actorId: string,
    id: string,
    patch: {
      openCvss4PlusVulns?: number;
      scanResult?: PciScanRecord['scanResult'];
      attestationRef?: string;
    }
  ): PciScanRecord {
    const tId = assertTenant(tenantId);
    const attestationRef =
      patch.attestationRef !== undefined
        ? assertBoundedString(patch.attestationRef, 'attestationRef', 255, false)
        : undefined;
    assertNoRawCardData([attestationRef]);

    const existing = this.listScans(tId).find((s) => s.id === id);
    if (!existing) {
      throw new PciValidationError('NOT_FOUND', 'PCI ASV/Pentest scan record not found for tenant.', 404);
    }

    const requestedResult =
      patch.scanResult !== undefined
        ? assertEnum(patch.scanResult, ['PASS', 'FAIL', 'REMEDIATING'] as const, 'scanResult')
        : existing.scanResult;

    const nextVulns =
      patch.openCvss4PlusVulns !== undefined
        ? Math.max(0, Math.round(Number(patch.openCvss4PlusVulns) || 0))
        : existing.openCvss4PlusVulns;
    const nextResult: PciScanRecord['scanResult'] = nextVulns > 0 ? 'FAIL' : requestedResult;

    const updated: PciScanRecord = {
      ...existing,
      openCvss4PlusVulns: nextVulns,
      scanResult: nextResult,
      attestationRef: attestationRef !== undefined ? attestationRef : existing.attestationRef,
      updatedAt: new Date().toISOString(),
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `UPDATE pci_asv_pentest_scans
         SET open_cvss4_plus_vulns = ?, scan_result = ?, attestation_ref = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(
        updated.openCvss4PlusVulns,
        updated.scanResult,
        updated.attestationRef,
        updated.updatedAt,
        tId,
        id
      );
    } else {
      const list = this.memScans.get(tId) || [];
      const idx = list.findIndex((s) => s.id === id);
      if (idx >= 0) list[idx] = updated;
    }

    this.safeAudit(tId, actorId, 'PCI_SCAN_UPDATED', id, { scanResult: updated.scanResult });
    return updated;
  }

  public deleteScan(tenantId: string, actorId: string, id: string): void {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const result = db
        .prepare(`DELETE FROM pci_asv_pentest_scans WHERE tenant_id = ? AND id = ?`)
        .run(tId, id);
      if (!result || result.changes === 0) {
        throw new PciValidationError('NOT_FOUND', 'PCI ASV/Pentest scan record not found for tenant.', 404);
      }
    } else {
      const list = this.memScans.get(tId) || [];
      const next = list.filter((s) => s.id !== id);
      if (next.length === list.length) {
        throw new PciValidationError('NOT_FOUND', 'PCI ASV/Pentest scan record not found for tenant.', 404);
      }
      this.memScans.set(tId, next);
    }
    this.safeAudit(tId, actorId, 'PCI_SCAN_DELETED', id, {});
  }

  // ── 4. TARGETED RISK ANALYSES (Req 12.3.1 / 12.3.2) ─────────────────────────

  public listTras(tenantId: string): PciTargetedRiskAnalysisRecord[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const rows = db
        .prepare(`SELECT * FROM pci_targeted_risk_analyses WHERE tenant_id = ? ORDER BY created_at DESC`)
        .all(tId) as any[];
      return rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        requirementRef: r.requirement_ref,
        controlActivity: r.control_activity,
        definedFrequency: r.defined_frequency,
        likelihood: Number(r.likelihood),
        impact: Number(r.impact),
        riskScore: Number(r.risk_score),
        riskLevel: r.risk_level,
        justification: r.justification,
        approvedBy: r.approved_by,
        reviewDate: r.review_date,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    }
    return [...(this.memTras.get(tId) || [])];
  }

  public createTra(
    tenantId: string,
    actorId: string,
    input: {
      requirementRef: string;
      controlActivity: string;
      definedFrequency: string;
      likelihood: number;
      impact: number;
      justification?: string;
      approvedBy?: string;
      reviewDate?: string;
    }
  ): PciTargetedRiskAnalysisRecord {
    const tId = assertTenant(tenantId);
    const requirementRef = assertBoundedString(input.requirementRef, 'requirementRef', 64, true);
    const controlActivity = assertBoundedString(input.controlActivity, 'controlActivity', 255, true);
    const definedFrequency = assertBoundedString(input.definedFrequency, 'definedFrequency', 160, true);
    const justification = assertBoundedString(input.justification, 'justification', 2000, false);
    const approvedBy = assertBoundedString(input.approvedBy, 'approvedBy', 160, false) || actorId;
    const reviewDate = assertIsoDate(input.reviewDate, 'reviewDate', false);

    assertNoRawCardData([requirementRef, controlActivity, definedFrequency, justification, approvedBy]);

    const likelihood = Math.min(5, Math.max(1, Math.round(Number(input.likelihood) || 2)));
    const impact = Math.min(5, Math.max(1, Math.round(Number(input.impact) || 3)));
    const riskScore = likelihood * impact;
    const now = new Date().toISOString();

    const record: PciTargetedRiskAnalysisRecord = {
      id: `ptra_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: tId,
      requirementRef,
      controlActivity,
      definedFrequency,
      likelihood,
      impact,
      riskScore,
      riskLevel: computeRiskLevel(riskScore),
      justification,
      approvedBy,
      reviewDate: reviewDate || addDays(now.split('T')[0], 365),
      status: 'APPROVED',
      createdAt: now,
      updatedAt: now,
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO pci_targeted_risk_analyses
         (tenant_id, id, requirement_ref, control_activity, defined_frequency, likelihood, impact,
          risk_score, risk_level, justification, approved_by, review_date, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        record.tenantId,
        record.id,
        record.requirementRef,
        record.controlActivity,
        record.definedFrequency,
        record.likelihood,
        record.impact,
        record.riskScore,
        record.riskLevel,
        record.justification,
        record.approvedBy,
        record.reviewDate,
        record.status,
        record.createdAt,
        record.updatedAt
      );
    } else {
      const list = this.memTras.get(tId) || [];
      list.unshift(record);
      this.memTras.set(tId, list);
    }

    this.safeAudit(tId, actorId, 'PCI_TRA_CREATED', record.id, {
      requirementRef: record.requirementRef,
      riskScore: record.riskScore,
    });
    return record;
  }

  public updateTraStatus(
    tenantId: string,
    actorId: string,
    id: string,
    patch: { status: PciTargetedRiskAnalysisRecord['status'] }
  ): PciTargetedRiskAnalysisRecord {
    const tId = assertTenant(tenantId);
    const status = assertEnum(patch.status, ['DRAFT', 'APPROVED', 'EXPIRED'] as const, 'status');

    const existing = this.listTras(tId).find((t) => t.id === id);
    if (!existing) {
      throw new PciValidationError('NOT_FOUND', 'PCI Targeted Risk Analysis not found for tenant.', 404);
    }

    const updated: PciTargetedRiskAnalysisRecord = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(`UPDATE pci_targeted_risk_analyses SET status = ?, updated_at = ? WHERE tenant_id = ? AND id = ?`).run(
        updated.status,
        updated.updatedAt,
        tId,
        id
      );
    } else {
      const list = this.memTras.get(tId) || [];
      const idx = list.findIndex((t) => t.id === id);
      if (idx >= 0) list[idx] = updated;
    }

    this.safeAudit(tId, actorId, 'PCI_TRA_UPDATED', id, { status: updated.status });
    return updated;
  }

  public deleteTra(tenantId: string, actorId: string, id: string): void {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const result = db
        .prepare(`DELETE FROM pci_targeted_risk_analyses WHERE tenant_id = ? AND id = ?`)
        .run(tId, id);
      if (!result || result.changes === 0) {
        throw new PciValidationError('NOT_FOUND', 'PCI Targeted Risk Analysis not found for tenant.', 404);
      }
    } else {
      const list = this.memTras.get(tId) || [];
      const next = list.filter((t) => t.id !== id);
      if (next.length === list.length) {
        throw new PciValidationError('NOT_FOUND', 'PCI Targeted Risk Analysis not found for tenant.', 404);
      }
      this.memTras.set(tId, next);
    }
    this.safeAudit(tId, actorId, 'PCI_TRA_DELETED', id, {});
  }

  // ── 5. TPSP VENDOR REGISTER & RESPONSIBILITY MATRIX (Req 12.8.1–12.8.5) ────

  public listTpspVendors(tenantId: string): PciTpspVendorRecord[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const rows = db
        .prepare(`SELECT * FROM pci_tpsp_vendors WHERE tenant_id = ? ORDER BY created_at DESC`)
        .all(tId) as any[];
      return rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        vendorName: r.vendor_name,
        serviceScope: r.service_scope,
        epaymentsHandled: Boolean(r.epayments_handled),
        aocStatus: r.aoc_status,
        aocVerifiedDate: r.aoc_verified_date,
        aocExpiryDate: r.aoc_expiry_date,
        req1285MatrixSigned: Boolean(r.req1285_matrix_signed),
        sharedResponsibilities: r.shared_responsibilities,
        owner: r.owner,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    }
    return [...(this.memTpsps.get(tId) || [])];
  }

  public createTpspVendor(
    tenantId: string,
    actorId: string,
    input: {
      vendorName: string;
      serviceScope: string;
      epaymentsHandled?: boolean;
      aocStatus?: PciTpspVendorRecord['aocStatus'];
      aocVerifiedDate?: string | null;
      aocExpiryDate?: string | null;
      req1285MatrixSigned?: boolean;
      sharedResponsibilities?: string;
      owner?: string;
    }
  ): PciTpspVendorRecord {
    const tId = assertTenant(tenantId);
    const vendorName = assertBoundedString(input.vendorName, 'vendorName', 200, true);
    const serviceScope = assertBoundedString(input.serviceScope, 'serviceScope', 255, true);
    const aocStatus = assertEnum(
      input.aocStatus || 'CURRENT',
      ['CURRENT', 'PENDING_RENEWAL', 'EXPIRED', 'MISSING'] as const,
      'aocStatus'
    );
    const aocVerifiedDate = assertIsoDate(input.aocVerifiedDate, 'aocVerifiedDate', false);
    const aocExpiryDate = assertIsoDate(input.aocExpiryDate, 'aocExpiryDate', false);
    const sharedResponsibilities = assertBoundedString(
      input.sharedResponsibilities,
      'sharedResponsibilities',
      2000,
      false
    );
    const owner = assertBoundedString(input.owner, 'owner', 160, false) || actorId;

    assertNoRawCardData([vendorName, serviceScope, sharedResponsibilities, owner]);

    const now = new Date().toISOString();
    const record: PciTpspVendorRecord = {
      id: `ptpsp_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: tId,
      vendorName,
      serviceScope,
      epaymentsHandled: input.epaymentsHandled !== undefined ? Boolean(input.epaymentsHandled) : true,
      aocStatus,
      aocVerifiedDate,
      aocExpiryDate,
      req1285MatrixSigned: Boolean(input.req1285MatrixSigned),
      sharedResponsibilities,
      owner,
      createdAt: now,
      updatedAt: now,
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO pci_tpsp_vendors
         (tenant_id, id, vendor_name, service_scope, epayments_handled, aoc_status,
          aoc_verified_date, aoc_expiry_date, req1285_matrix_signed, shared_responsibilities, owner, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        record.tenantId,
        record.id,
        record.vendorName,
        record.serviceScope,
        record.epaymentsHandled ? 1 : 0,
        record.aocStatus,
        record.aocVerifiedDate,
        record.aocExpiryDate,
        record.req1285MatrixSigned ? 1 : 0,
        record.sharedResponsibilities,
        record.owner,
        record.createdAt,
        record.updatedAt
      );
    } else {
      const list = this.memTpsps.get(tId) || [];
      list.unshift(record);
      this.memTpsps.set(tId, list);
    }

    this.safeAudit(tId, actorId, 'PCI_TPSP_CREATED', record.id, {
      vendorName: record.vendorName,
      aocStatus: record.aocStatus,
    });
    return record;
  }

  public updateTpspVendor(
    tenantId: string,
    actorId: string,
    id: string,
    patch: {
      aocStatus?: PciTpspVendorRecord['aocStatus'];
      req1285MatrixSigned?: boolean;
      aocExpiryDate?: string | null;
    }
  ): PciTpspVendorRecord {
    const tId = assertTenant(tenantId);
    const existing = this.listTpspVendors(tId).find((v) => v.id === id);
    if (!existing) {
      throw new PciValidationError('NOT_FOUND', 'PCI TPSP vendor record not found for tenant.', 404);
    }

    const aocStatus =
      patch.aocStatus !== undefined
        ? assertEnum(patch.aocStatus, ['CURRENT', 'PENDING_RENEWAL', 'EXPIRED', 'MISSING'] as const, 'aocStatus')
        : existing.aocStatus;
    const aocExpiryDate =
      patch.aocExpiryDate !== undefined
        ? assertIsoDate(patch.aocExpiryDate, 'aocExpiryDate', false)
        : existing.aocExpiryDate;

    const updated: PciTpspVendorRecord = {
      ...existing,
      aocStatus,
      aocExpiryDate,
      req1285MatrixSigned: patch.req1285MatrixSigned ?? existing.req1285MatrixSigned,
      updatedAt: new Date().toISOString(),
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `UPDATE pci_tpsp_vendors
         SET aoc_status = ?, aoc_expiry_date = ?, req1285_matrix_signed = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(
        updated.aocStatus,
        updated.aocExpiryDate,
        updated.req1285MatrixSigned ? 1 : 0,
        updated.updatedAt,
        tId,
        id
      );
    } else {
      const list = this.memTpsps.get(tId) || [];
      const idx = list.findIndex((v) => v.id === id);
      if (idx >= 0) list[idx] = updated;
    }

    this.safeAudit(tId, actorId, 'PCI_TPSP_UPDATED', id, {
      aocStatus: updated.aocStatus,
      req1285MatrixSigned: updated.req1285MatrixSigned,
    });
    return updated;
  }

  public deleteTpspVendor(tenantId: string, actorId: string, id: string): void {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const result = db.prepare(`DELETE FROM pci_tpsp_vendors WHERE tenant_id = ? AND id = ?`).run(tId, id);
      if (!result || result.changes === 0) {
        throw new PciValidationError('NOT_FOUND', 'PCI TPSP vendor record not found for tenant.', 404);
      }
    } else {
      const list = this.memTpsps.get(tId) || [];
      const next = list.filter((v) => v.id !== id);
      if (next.length === list.length) {
        throw new PciValidationError('NOT_FOUND', 'PCI TPSP vendor record not found for tenant.', 404);
      }
      this.memTpsps.set(tId, next);
    }
    this.safeAudit(tId, actorId, 'PCI_TPSP_DELETED', id, {});
  }

  // ── 6. PAYMENT PAGE CLIENT-SIDE SCRIPT INVENTORY (Reqs 6.4.3 & 11.6.1) ─────

  public listPaymentScripts(tenantId: string): PciPaymentScriptRecord[] {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const rows = db
        .prepare(`SELECT * FROM pci_payment_scripts WHERE tenant_id = ? ORDER BY created_at DESC`)
        .all(tId) as any[];
      return rows.map((r) => ({
        id: r.id,
        tenantId: r.tenant_id,
        pagePath: r.page_path,
        scriptUrl: r.script_url,
        providerName: r.provider_name,
        businessJustification: r.business_justification,
        integrityMethod: r.integrity_method,
        sriDigestSha384: r.sri_digest_sha384,
        tamperAlertActive: Boolean(r.tamper_alert_active),
        approvalStatus: r.approval_status,
        authorizedBy: r.authorized_by,
        lastVerifiedAt: r.last_verified_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    }
    return [...(this.memScripts.get(tId) || [])];
  }

  public createPaymentScript(
    tenantId: string,
    actorId: string,
    input: {
      pagePath: string;
      scriptUrl: string;
      providerName?: string;
      businessJustification: string;
      integrityMethod?: PciPaymentScriptRecord['integrityMethod'];
      sriDigestSha384?: string;
      tamperAlertActive?: boolean;
      approvalStatus?: PciPaymentScriptRecord['approvalStatus'];
    }
  ): PciPaymentScriptRecord {
    const tId = assertTenant(tenantId);
    const pagePath = assertBoundedString(input.pagePath, 'pagePath', 255, true);
    const rawScriptUrl = assertBoundedString(input.scriptUrl, 'scriptUrl', 500, true);
    const scriptUrl = assertSafeScriptUrl(rawScriptUrl);
    const providerName = assertBoundedString(input.providerName, 'providerName', 160, false);
    const businessJustification = assertBoundedString(
      input.businessJustification,
      'businessJustification',
      2000,
      true
    );
    const integrityMethod = assertEnum(
      input.integrityMethod || 'SRI_HASH',
      ['SRI_HASH', 'CSP_HASH_NONCE', 'SELF_HOSTED', 'PENDING'] as const,
      'integrityMethod'
    );
    const sriDigestSha384 = assertBoundedString(input.sriDigestSha384, 'sriDigestSha384', 255, false);
    const approvalStatus = assertEnum(
      input.approvalStatus || 'AUTHORIZED',
      ['AUTHORIZED', 'PENDING_REVIEW', 'BLOCKED'] as const,
      'approvalStatus'
    );

    assertNoRawCardData([pagePath, scriptUrl, providerName, businessJustification, sriDigestSha384]);

    const now = new Date().toISOString();
    const record: PciPaymentScriptRecord = {
      id: `pscr_${crypto.randomUUID().slice(0, 12)}`,
      tenantId: tId,
      pagePath,
      scriptUrl,
      providerName,
      businessJustification,
      integrityMethod,
      sriDigestSha384,
      tamperAlertActive: Boolean(input.tamperAlertActive),
      approvalStatus,
      authorizedBy: actorId,
      lastVerifiedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO pci_payment_scripts
         (tenant_id, id, page_path, script_url, provider_name, business_justification, integrity_method,
          sri_digest_sha384, tamper_alert_active, approval_status, authorized_by, last_verified_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        record.tenantId,
        record.id,
        record.pagePath,
        record.scriptUrl,
        record.providerName,
        record.businessJustification,
        record.integrityMethod,
        record.sriDigestSha384,
        record.tamperAlertActive ? 1 : 0,
        record.approvalStatus,
        record.authorizedBy,
        record.lastVerifiedAt,
        record.createdAt,
        record.updatedAt
      );
    } else {
      const list = this.memScripts.get(tId) || [];
      list.unshift(record);
      this.memScripts.set(tId, list);
    }

    this.safeAudit(tId, actorId, 'PCI_SCRIPT_REGISTERED', record.id, {
      pagePath: record.pagePath,
      integrityMethod: record.integrityMethod,
      approvalStatus: record.approvalStatus,
    });
    return record;
  }

  public updatePaymentScript(
    tenantId: string,
    actorId: string,
    id: string,
    patch: {
      approvalStatus?: PciPaymentScriptRecord['approvalStatus'];
      integrityMethod?: PciPaymentScriptRecord['integrityMethod'];
      tamperAlertActive?: boolean;
      sriDigestSha384?: string;
    }
  ): PciPaymentScriptRecord {
    const tId = assertTenant(tenantId);
    const existing = this.listPaymentScripts(tId).find((s) => s.id === id);
    if (!existing) {
      throw new PciValidationError('NOT_FOUND', 'PCI payment page script record not found for tenant.', 404);
    }

    const approvalStatus =
      patch.approvalStatus !== undefined
        ? assertEnum(patch.approvalStatus, ['AUTHORIZED', 'PENDING_REVIEW', 'BLOCKED'] as const, 'approvalStatus')
        : existing.approvalStatus;
    const integrityMethod =
      patch.integrityMethod !== undefined
        ? assertEnum(
            patch.integrityMethod,
            ['SRI_HASH', 'CSP_HASH_NONCE', 'SELF_HOSTED', 'PENDING'] as const,
            'integrityMethod'
          )
        : existing.integrityMethod;
    const sriDigestSha384 =
      patch.sriDigestSha384 !== undefined
        ? assertBoundedString(patch.sriDigestSha384, 'sriDigestSha384', 255, false)
        : existing.sriDigestSha384;
    assertNoRawCardData([sriDigestSha384]);

    const now = new Date().toISOString();
    const updated: PciPaymentScriptRecord = {
      ...existing,
      approvalStatus,
      integrityMethod,
      sriDigestSha384,
      tamperAlertActive: patch.tamperAlertActive ?? existing.tamperAlertActive,
      lastVerifiedAt: now,
      updatedAt: now,
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `UPDATE pci_payment_scripts
         SET approval_status = ?, integrity_method = ?, sri_digest_sha384 = ?,
             tamper_alert_active = ?, last_verified_at = ?, updated_at = ?
         WHERE tenant_id = ? AND id = ?`
      ).run(
        updated.approvalStatus,
        updated.integrityMethod,
        updated.sriDigestSha384,
        updated.tamperAlertActive ? 1 : 0,
        updated.lastVerifiedAt,
        updated.updatedAt,
        tId,
        id
      );
    } else {
      const list = this.memScripts.get(tId) || [];
      const idx = list.findIndex((s) => s.id === id);
      if (idx >= 0) list[idx] = updated;
    }

    this.safeAudit(tId, actorId, 'PCI_SCRIPT_UPDATED', id, {
      approvalStatus: updated.approvalStatus,
      integrityMethod: updated.integrityMethod,
    });
    return updated;
  }

  public deletePaymentScript(tenantId: string, actorId: string, id: string): void {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const result = db.prepare(`DELETE FROM pci_payment_scripts WHERE tenant_id = ? AND id = ?`).run(tId, id);
      if (!result || result.changes === 0) {
        throw new PciValidationError('NOT_FOUND', 'PCI payment page script record not found for tenant.', 404);
      }
    } else {
      const list = this.memScripts.get(tId) || [];
      const next = list.filter((s) => s.id !== id);
      if (next.length === list.length) {
        throw new PciValidationError('NOT_FOUND', 'PCI payment page script record not found for tenant.', 404);
      }
      this.memScripts.set(tId, next);
    }
    this.safeAudit(tId, actorId, 'PCI_SCRIPT_DELETED', id, {});
  }

  // ── 7. SAQ / ROC MERCHANT PROFILE ───────────────────────────────────────────

  public getSaqProfile(tenantId: string): PciSaqProfileRecord {
    const tId = assertTenant(tenantId);
    const db = this.getDbOrNull();
    if (db) {
      const row = db.prepare(`SELECT * FROM pci_saq_profiles WHERE tenant_id = ?`).get(tId) as any;
      if (row) {
        return {
          tenantId: row.tenant_id,
          entityRole: row.entity_role,
          merchantLevel: row.merchant_level,
          saqType: row.saq_type,
          acquirerName: row.acquirer_name,
          qsaFirm: row.qsa_firm,
          annualScopeConfirmedDate: row.annual_scope_confirmed_date,
          targetAocDate: row.target_aoc_date,
          updatedAt: row.updated_at,
        };
      }
    } else {
      const mem = this.memSaqProfiles.get(tId);
      if (mem) return mem;
    }

    return {
      tenantId: tId,
      entityRole: 'MERCHANT',
      merchantLevel: 'LEVEL_2',
      saqType: 'SAQ_A_EP',
      acquirerName: '',
      qsaFirm: '',
      annualScopeConfirmedDate: null,
      targetAocDate: null,
      updatedAt: new Date().toISOString(),
    };
  }

  public updateSaqProfile(
    tenantId: string,
    actorId: string,
    patch: Partial<Omit<PciSaqProfileRecord, 'tenantId' | 'updatedAt'>>
  ): PciSaqProfileRecord {
    const tId = assertTenant(tenantId);
    const current = this.getSaqProfile(tId);

    const entityRole =
      patch.entityRole !== undefined
        ? assertEnum(patch.entityRole, ['MERCHANT', 'SERVICE_PROVIDER'] as const, 'entityRole')
        : current.entityRole;
    const merchantLevel =
      patch.merchantLevel !== undefined
        ? assertEnum(patch.merchantLevel, ['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4'] as const, 'merchantLevel')
        : current.merchantLevel;
    const saqType =
      patch.saqType !== undefined
        ? assertEnum(
            patch.saqType,
            [
              'SAQ_A',
              'SAQ_A_EP',
              'SAQ_B',
              'SAQ_C',
              'SAQ_C_VT',
              'SAQ_D_MERCHANT',
              'SAQ_D_SERVICE_PROVIDER',
              'QSA_ROC',
            ] as const,
            'saqType'
          )
        : current.saqType;

    const acquirerName =
      patch.acquirerName !== undefined
        ? assertBoundedString(patch.acquirerName, 'acquirerName', 200, false)
        : current.acquirerName;
    const qsaFirm =
      patch.qsaFirm !== undefined ? assertBoundedString(patch.qsaFirm, 'qsaFirm', 200, false) : current.qsaFirm;
    const annualScopeConfirmedDate =
      patch.annualScopeConfirmedDate !== undefined
        ? assertIsoDate(patch.annualScopeConfirmedDate, 'annualScopeConfirmedDate', false)
        : current.annualScopeConfirmedDate;
    const targetAocDate =
      patch.targetAocDate !== undefined
        ? assertIsoDate(patch.targetAocDate, 'targetAocDate', false)
        : current.targetAocDate;

    assertNoRawCardData([acquirerName, qsaFirm]);

    const next: PciSaqProfileRecord = {
      tenantId: tId,
      entityRole,
      merchantLevel,
      saqType,
      acquirerName,
      qsaFirm,
      annualScopeConfirmedDate,
      targetAocDate,
      updatedAt: new Date().toISOString(),
    };

    const db = this.getDbOrNull();
    if (db) {
      db.prepare(
        `INSERT INTO pci_saq_profiles
         (tenant_id, entity_role, merchant_level, saq_type, acquirer_name, qsa_firm,
          annual_scope_confirmed_date, target_aoc_date, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(tenant_id) DO UPDATE SET
           entity_role = excluded.entity_role,
           merchant_level = excluded.merchant_level,
           saq_type = excluded.saq_type,
           acquirer_name = excluded.acquirer_name,
           qsa_firm = excluded.qsa_firm,
           annual_scope_confirmed_date = excluded.annual_scope_confirmed_date,
           target_aoc_date = excluded.target_aoc_date,
           updated_at = excluded.updated_at`
      ).run(
        next.tenantId,
        next.entityRole,
        next.merchantLevel,
        next.saqType,
        next.acquirerName,
        next.qsaFirm,
        next.annualScopeConfirmedDate,
        next.targetAocDate,
        next.updatedAt
      );
    } else {
      this.memSaqProfiles.set(tId, next);
    }

    this.safeAudit(tId, actorId, 'PCI_SAQ_PROFILE_UPDATED', tId, {
      entityRole: next.entityRole,
      saqType: next.saqType,
      merchantLevel: next.merchantLevel,
    });
    return next;
  }

  // ── 8. AOC READINESS GATES & QSA DOSSIER EXPORT ─────────────────────────────

  public getAocReadiness(tenantId: string): PciAocReadinessResult {
    const tId = assertTenant(tenantId);
    const reqs = this.listRequirements(tId);
    const assets = this.listCdeAssets(tId);
    const scans = this.listScans(tId);
    const tras = this.listTras(tId);
    const tpsps = this.listTpspVendors(tId);
    const scripts = this.listPaymentScripts(tId);
    const profile = this.getSaqProfile(tId);
    const todayIso = new Date().toISOString().split('T')[0];

    const notAssessed = reqs.filter((r) => r.status === 'NOT_ASSESSED').length;
    const gaps = reqs.filter((r) => r.status === 'NOT_IN_PLACE' || r.status === 'IN_PROGRESS').length;
    const inScopeAssets = assets.filter((a) => a.environmentZone !== 'OUT_OF_SCOPE_SEGMENTED');
    const missingMfaAssets = inScopeAssets.filter((a) => !a.mfaEnforcedReq842).length;

    const latestAsv = scans.find((s) => s.scanType === 'ASV_EXTERNAL');
    const asvPass =
      Boolean(latestAsv) &&
      latestAsv!.scanResult === 'PASS' &&
      latestAsv!.openCvss4PlusVulns === 0 &&
      latestAsv!.nextDueDate >= todayIso;

    const latestPentest = scans.find(
      (s) => s.scanType === 'CDE_PENTEST' || s.scanType === 'SEGMENTATION_PENTEST'
    );
    const pentestExemptSaqA = profile.saqType === 'SAQ_A';
    const pentestPass =
      pentestExemptSaqA ||
      (Boolean(latestPentest) &&
        latestPentest!.scanResult === 'PASS' &&
        latestPentest!.nextDueDate >= todayIso);

    const unverifiedScripts = scripts.filter(
      (s) => s.approvalStatus !== 'AUTHORIZED' || s.integrityMethod === 'PENDING' || !s.tamperAlertActive
    ).length;

    const invalidTpsps = tpsps.filter(
      (v) => v.aocStatus === 'EXPIRED' || v.aocStatus === 'MISSING' || !v.req1285MatrixSigned
    ).length;

    const customizedReqs = reqs.filter((r) => r.status === 'CUSTOMIZED_APPROACH').length;
    const approvedTras = tras.filter((t) => t.status === 'APPROVED').length;
    const traGatePass = customizedReqs === 0 || approvedTras >= 1;

    const gates: PciAocGateCheck[] = [
      {
        gateId: 'G1_ALL_REQUIREMENTS_ASSESSED',
        requirementRef: 'Reqs 1–12',
        title: 'All Scoped PCI DSS v4.0.1 Controls Assessed',
        passed: notAssessed === 0,
        detail: notAssessed === 0 ? `All ${reqs.length} controls evaluated.` : `${notAssessed} controls remain NOT_ASSESSED.`,
        remediationAction: 'Complete control testing across all 12 Principal Requirements.',
      },
      {
        gateId: 'G2_ZERO_OPEN_GAPS',
        requirementRef: 'Reqs 1–12',
        title: 'Zero Open Gaps or In-Progress Findings',
        passed: gaps === 0,
        detail: gaps === 0 ? 'Zero unresolved NOT_IN_PLACE or IN_PROGRESS findings.' : `${gaps} requirement gap(s) / open remediation(s).`,
        remediationAction: 'Remediate open gaps and verify evidence references.',
      },
      {
        gateId: 'G3_UNIVERSAL_MFA_842',
        requirementRef: 'Req 8.4.2',
        title: 'Universal MFA Enforced on All CDE Systems',
        passed: missingMfaAssets === 0 && (inScopeAssets.length > 0 || profile.saqType === 'SAQ_A'),
        detail:
          inScopeAssets.length === 0 && profile.saqType !== 'SAQ_A'
            ? 'No CDE systems registered in scope inventory yet.'
            : `${inScopeAssets.length - missingMfaAssets}/${inScopeAssets.length} CDE systems MFA verified.`,
        remediationAction: 'Register all CDE components and verify phishing-resistant MFA (Req 8.4.2 / 8.5.1).',
      },
      {
        gateId: 'G4_ASV_QUARTERLY_1132',
        requirementRef: 'Req 11.3.2',
        title: 'Current Passing Quarterly ASV External Scan',
        passed: asvPass,
        detail: latestAsv
          ? `Latest ASV scan (${latestAsv.scanDate}): ${latestAsv.scanResult}, CVSS>=4.0: ${latestAsv.openCvss4PlusVulns}, due ${latestAsv.nextDueDate}.`
          : 'No quarterly ASV External scan logged.',
        remediationAction: 'Complete passing PCI SSC Approved Scanning Vendor scan with zero CVSS >= 4.0 findings.',
      },
      {
        gateId: 'G5_PENTEST_CURRENT_114',
        requirementRef: 'Reqs 11.4.2 & 11.4.5',
        title: 'Current CDE & Segmentation Penetration Test',
        passed: pentestPass,
        detail: pentestExemptSaqA
          ? 'SAQ A profile active (CDE hosted entirely by validated TPSP).'
          : latestPentest
            ? `Latest pentest (${latestPentest.scanDate}): ${latestPentest.scanResult}, due ${latestPentest.nextDueDate}.`
            : 'No annual CDE or segmentation penetration test logged.',
        remediationAction: 'Execute independent CDE and segmentation penetration test with clean retest.',
      },
      {
        gateId: 'G6_PAYMENT_SCRIPTS_643',
        requirementRef: 'Reqs 6.4.3 & 11.6.1',
        title: 'Payment Page Scripts Authorized, SRI/CSP & Tamper-Monitored',
        passed: unverifiedScripts === 0,
        detail:
          unverifiedScripts === 0
            ? `${scripts.length} payment page script(s) authorized & tamper-monitored.`
            : `${unverifiedScripts} script(s) pending review, missing integrity verification, or missing Req 11.6.1 tamper monitor.`,
        remediationAction: 'Authorize script inventory, apply SRI/CSP hashes, and enable Req 11.6.1 tamper detection.',
      },
      {
        gateId: 'G7_TPSP_AOC_CURRENT_128',
        requirementRef: 'Reqs 12.8.1–12.8.5',
        title: 'Third-Party Service Providers Current AoC & Signed 12.8.5 Matrix',
        passed: invalidTpsps === 0,
        detail:
          invalidTpsps === 0
            ? `${tpsps.length} TPSP vendor(s) hold valid AoC & signed responsibility matrices.`
            : `${invalidTpsps} TPSP vendor(s) have expired/missing AoCs or unsigned Req 12.8.5 matrices.`,
        remediationAction: 'Obtain current processor/host AoCs and sign Req 12.8.5 responsibility matrices.',
      },
      {
        gateId: 'G8_CUSTOMIZED_TRA_1232',
        requirementRef: 'Reqs 12.3.1 & 12.3.2',
        title: 'Targeted Risk Analyses Approved for Customized Approach',
        passed: traGatePass,
        detail:
          customizedReqs === 0
            ? 'No Customized Approach controls claimed (or TRA approved).'
            : traGatePass
              ? `${approvedTras} approved TRA(s) backing ${customizedReqs} Customized Approach control(s).`
              : `${customizedReqs} Customized Approach control(s) lack an APPROVED Appendix D/E TRA.`,
        remediationAction: 'Approve Targeted Risk Analysis justifications in Tab 5 before QSA sign-off.',
      },
    ];

    const passedGatesCount = gates.filter((g) => g.passed).length;

    return {
      tenantId: tId,
      readyForAttestation: passedGatesCount === gates.length,
      passedGatesCount,
      totalGatesCount: gates.length,
      gates,
      evaluatedAt: new Date().toISOString(),
    };
  }

  public exportAocDossier(
    tenantId: string,
    actorId: string,
    format: 'json' | 'csv' = 'json'
  ): { contentType: string; filename: string; sha256: string; body: string } {
    const tId = assertTenant(tenantId);
    const overview = this.getOverview(tId);
    const readiness = this.getAocReadiness(tId);
    const requirements = this.listRequirements(tId);
    const assets = this.listCdeAssets(tId);
    const scans = this.listScans(tId);
    const tpsps = this.listTpspVendors(tId);
    const scripts = this.listPaymentScripts(tId);
    const tras = this.listTras(tId);

    const dateStamp = new Date().toISOString().split('T')[0];

    let body: string;
    let contentType: string;
    let filename: string;

    if (format === 'csv') {
      const headers = [
        'RecordType',
        'Identifier',
        'RequirementOrZone',
        'TitleOrName',
        'Status',
        'OwnerOrVendor',
        'EvidenceOrAttestation',
        'UpdatedAt',
      ];
      const rows: string[][] = [
        ...requirements.map((r) => [
          'REQUIREMENT',
          r.reqNumber,
          `Req ${r.principalReq}`,
          r.title,
          r.status,
          r.ownerName,
          r.evidenceRef || r.customizedRationale,
          r.updatedAt || '',
        ]),
        ...assets.map((a) => [
          'CDE_ASSET',
          a.id,
          a.environmentZone,
          a.assetName,
          `MFA_842=${a.mfaEnforcedReq842};CRYPTO=${a.encryptionAtRestVerified}`,
          a.owner,
          a.networkSegmentVlan,
          a.updatedAt,
        ]),
        ...scans.map((s) => [
          'ASV_PENTEST_SCAN',
          s.id,
          s.scanType,
          s.vendorOrQsa,
          `${s.scanResult} (CVSS>=4:${s.openCvss4PlusVulns})`,
          s.vendorOrQsa,
          s.attestationRef,
          s.scanDate,
        ]),
        ...tpsps.map((v) => [
          'TPSP_VENDOR',
          v.id,
          v.serviceScope,
          v.vendorName,
          `${v.aocStatus} (12.8.5=${v.req1285MatrixSigned})`,
          v.owner,
          v.aocExpiryDate || '',
          v.updatedAt,
        ]),
        ...scripts.map((sc) => [
          'PAYMENT_SCRIPT',
          sc.id,
          sc.pagePath,
          sc.scriptUrl,
          `${sc.approvalStatus} (${sc.integrityMethod})`,
          sc.authorizedBy,
          sc.sriDigestSha384,
          sc.updatedAt,
        ]),
      ];

      body = [headers.join(','), ...rows.map((r) => r.map(sanitizeCsvCell).join(','))].join('\n');
      contentType = 'text/csv; charset=utf-8';
      filename = `skanda-pci-dss-v4-aoc-${dateStamp}.csv`;
    } else {
      const payload = {
        schema: 'skanda.pci_dss.v4_0_1.aoc_dossier',
        exportedAt: new Date().toISOString(),
        exportedBy: actorId,
        tenantId: tId,
        nonCustodialNotice: 'Zero raw PAN / SAD metadata guaranteed via automated Luhn & Track guard.',
        overview,
        readinessGates: readiness,
        requirements,
        cdeAssets: assets,
        scans,
        tpspVendors: tpsps,
        paymentScripts: scripts,
        targetedRiskAnalyses: tras,
      };
      body = JSON.stringify(payload, null, 2);
      contentType = 'application/json; charset=utf-8';
      filename = `skanda-pci-dss-v4-aoc-${dateStamp}.json`;
    }

    const sha256 = crypto.createHash('sha256').update(body, 'utf8').digest('hex');

    this.safeAudit(tId, actorId, 'PCI_AOC_EXPORTED', tId, {
      format,
      sha256,
      readyForAttestation: readiness.readyForAttestation,
      satisfiedCount: overview.satisfiedCount,
    });

    return { contentType, filename, sha256, body };
  }

  public getCrosswalkSummary(tenantId: string) {
    const reqs = this.listRequirements(tenantId);
    const isSat = (s: PciReqStatus) =>
      s === 'IN_PLACE' || s === 'CUSTOMIZED_APPROACH' || s === 'COMPENSATING_CONTROL' || s === 'NOT_APPLICABLE';

    const frameworks = ['iso27001', 'nist80053', 'soc2'] as const;
    return frameworks.map((fw) => {
      const mapped = reqs.filter((r) => (r.crosswalk[fw] || []).length > 0);
      const satisfied = mapped.filter((r) => isSat(r.status));
      const uniqueTargets = new Set(mapped.flatMap((r) => r.crosswalk[fw] || []));
      return {
        framework: fw,
        mappedPciRequirements: mapped.length,
        satisfiedPciRequirements: satisfied.length,
        inheritedTargetControlsCount: uniqueTargets.size,
      };
    });
  }

  public getModuleHealth(tenantId: string) {
    const tId = assertTenant(tenantId);
    const driver = getSqliteDriverInfo();
    const db = this.getDbOrNull();

    return {
      status: db || process.env.NODE_ENV !== 'production' ? 'healthy' : 'unavailable',
      persistenceMode: db ? driver.driver : 'NON_PERSISTENT_DEV_FALLBACK',
      productionFailClosed: process.env.NODE_ENV === 'production',
      tablesVerified: REQUIRED_PCI_TABLES,
      zeroPanGuardActive: true,
      tenantCounts: {
        assessedRequirements: this.listRequirements(tId).filter((r) => r.status !== 'NOT_ASSESSED').length,
        cdeAssets: this.listCdeAssets(tId).length,
        scans: this.listScans(tId).length,
        tpspVendors: this.listTpspVendors(tId).length,
        paymentScripts: this.listPaymentScripts(tId).length,
        targetedRiskAnalyses: this.listTras(tId).length,
      },
      evaluatedAt: new Date().toISOString(),
    };
  }

  // ── 9. LIVE OVERVIEW SUMMARY ────────────────────────────────────────────────

  public getOverview(tenantId: string): PciOverviewSummary {
    const tId = assertTenant(tenantId);
    const reqs = this.listRequirements(tId);
    const assets = this.listCdeAssets(tId);
    const scans = this.listScans(tId);
    const tras = this.listTras(tId);
    const tpsps = this.listTpspVendors(tId);
    const scripts = this.listPaymentScripts(tId);
    const saqProfile = this.getSaqProfile(tId);

    const isSatisfied = (s: PciReqStatus) =>
      s === 'IN_PLACE' || s === 'CUSTOMIZED_APPROACH' || s === 'COMPENSATING_CONTROL' || s === 'NOT_APPLICABLE';

    const satisfiedCount = reqs.filter((r) => isSatisfied(r.status)).length;
    const customizedApproachCount = reqs.filter((r) => r.status === 'CUSTOMIZED_APPROACH').length;
    const inProgressCount = reqs.filter((r) => r.status === 'IN_PROGRESS').length;
    const gapCount = reqs.filter((r) => r.status === 'NOT_IN_PLACE').length;
    const notAssessedCount = reqs.filter((r) => r.status === 'NOT_ASSESSED').length;
    const v4MandatoryNewCount = reqs.filter((r) => r.isV4MandatoryNew).length;

    const overallReadinessPercent =
      reqs.length > 0 ? Math.round(((satisfiedCount + inProgressCount * 0.5) / reqs.length) * 1000) / 10 : 0;

    const principalBreakdown: PciPrincipalReqSummary[] = PCI_PRINCIPAL_REQUIREMENTS.map((p) => {
      const sub = reqs.filter((r) => r.principalReq === p.req);
      const sat = sub.filter((r) => isSatisfied(r.status)).length;
      const inProg = sub.filter((r) => r.status === 'IN_PROGRESS').length;
      const gap = sub.filter((r) => r.status === 'NOT_IN_PLACE').length;
      const na = sub.filter((r) => r.status === 'NOT_ASSESSED').length;
      const pct = sub.length > 0 ? Math.round(((sat + inProg * 0.5) / sub.length) * 1000) / 10 : 0;
      return {
        req: p.req,
        title: p.title,
        goal: p.goal,
        totalReqs: sub.length,
        satisfiedReqs: sat,
        inProgressReqs: inProg,
        gapReqs: gap,
        notAssessedReqs: na,
        readinessPercent: pct,
      };
    });

    const inScopeCde = assets.filter((a) => a.environmentZone !== 'OUT_OF_SCOPE_SEGMENTED');
    const cdeMfaCoveredCount = inScopeCde.filter((a) => a.mfaEnforcedReq842).length;
    const latestAsv = scans.find((s) => s.scanType === 'ASV_EXTERNAL');
    const failingScansCount = scans.filter((s) => s.scanResult === 'FAIL').length;
    const approvedTraCount = tras.filter((t) => t.status === 'APPROVED').length;
    const tpspCurrentCount = tpsps.filter((v) => v.aocStatus === 'CURRENT' && v.req1285MatrixSigned).length;
    const authorizedScriptsCount = scripts.filter(
      (s) => s.approvalStatus === 'AUTHORIZED' && s.integrityMethod !== 'PENDING'
    ).length;

    const readiness = this.getAocReadiness(tId);

    return {
      tenantId: tId,
      standardVersion: 'PCI DSS v4.0.1',
      totalRequirements: reqs.length,
      v4MandatoryNewCount,
      satisfiedCount,
      customizedApproachCount,
      inProgressCount,
      gapCount,
      notAssessedCount,
      overallReadinessPercent,
      principalBreakdown,
      cdeInScopeAssets: inScopeCde.length,
      cdeMfaCoveredCount,
      latestAsvStatus: latestAsv ? latestAsv.scanResult : 'NONE',
      failingScansCount,
      approvedTraCount,
      totalTraCount: tras.length,
      tpspCurrentCount,
      tpspTotalCount: tpsps.length,
      authorizedScriptsCount,
      totalScriptsCount: scripts.length,
      aocReady: readiness.readyForAttestation,
      saqProfile,
      evaluatedAt: new Date().toISOString(),
    };
  }
}

export const pciDssComplianceService = PciDssComplianceService.getInstance();
