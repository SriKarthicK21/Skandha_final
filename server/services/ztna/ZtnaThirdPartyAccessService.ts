// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: JIT / THIRD-PARTY ACCESS SERVICE
// Path: server/services/ztna/ZtnaThirdPartyAccessService.ts
//
// ZTNA-009 — enforced state machine with separation of duties:
//   PENDING_SPONSOR_APPROVAL → (sponsor) → PENDING_SECURITY_APPROVAL → (security) → APPROVED
//   any pending state → REJECTED;  APPROVED → EXPIRED (scheduler, at expiresAt)
//  - the applicant is ALWAYS the authenticated caller (never taken from the body);
//  - applicant ≠ sponsor ≠ security approver (by user ID, then e-mail);
//  - a designated sponsor is the only identity that can sponsor-approve;
//  - duration 1–8 h; validity starts at final approval, not at request time;
//  - provider-side provisioning is not implemented, so APPROVED is reported with
//    providerSyncStatus NOT_PROVISIONED_UNSUPPORTED (never PROVISIONED);
//  - expiry revokes only the applicant's sessions on the granted application,
//    through verified enforcement.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ZtnaAccessRequest } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { ztnaSessionService } from './ZtnaSessionService.js';
import { ZtnaError, ZtnaActor, sameActor } from './ZtnaErrors.js';
import { reqString, reqInt, optString, optEnum } from './ZtnaValidation.js';

export const JIT_MAX_DURATION_HOURS = 8;
const APPLICANT_TYPES = ['EMPLOYEE', 'CONTRACTOR', 'VENDOR', 'AUDITOR'] as const;

export class ZtnaThirdPartyAccessService {
  private static instance: ZtnaThirdPartyAccessService;

  private constructor() {}

  public static getInstance(): ZtnaThirdPartyAccessService {
    if (!ZtnaThirdPartyAccessService.instance) {
      ZtnaThirdPartyAccessService.instance = new ZtnaThirdPartyAccessService();
    }
    return ZtnaThirdPartyAccessService.instance;
  }

  public getRequests(tenantId: string): ZtnaAccessRequest[] {
    return ztnaRepository.getAccessRequests(tenantId);
  }

  private load(tenantId: string, requestId: string): ZtnaAccessRequest {
    const r = ztnaRepository.getAccessRequestById(tenantId, requestId);
    if (!r) throw new ZtnaError('NOT_FOUND', 'Access request not found');
    return r;
  }

  private audit(tenantId: string, action: string, req: ZtnaAccessRequest, actor: string, extra?: Record<string, unknown>) {
    enterpriseAuditService.recordAuditLog({
      tenantId, action, entity: 'ZTNA_ACCESS_REQUEST', entityId: req.id, actor, actorRole: actor.startsWith('system:') ? 'SYSTEM_SERVICE' : 'ZTNA_USER',
      newState: { status: req.status, applicant: req.applicantUserId, application: req.targetApplicationId, ...extra },
    });
  }

  public submitRequest(tenantId: string, body: any, applicant: ZtnaActor): ZtnaAccessRequest {
    const targetApplicationId = reqString(body, 'targetApplicationId', { max: 200 });
    const app = ztnaRepository.getApplicationById(tenantId, targetApplicationId);
    if (!app) throw new ZtnaError('VALIDATION_ERROR', 'targetApplicationId is not a registered application in this tenant');
    const durationHours = reqInt(body, 'requestedDurationHours', 1, JIT_MAX_DURATION_HOURS);
    const justification = reqString(body, 'justification', { min: 10, max: 2000 });
    const sponsorUserId = optString(body, 'sponsorUserId', 200);
    const sponsorEmail = optString(body, 'sponsorEmail', 320);
    if (sameActor({ userId: sponsorUserId, email: sponsorEmail }, applicant)) {
      throw new ZtnaError('SOD_VIOLATION', 'An applicant cannot designate themselves as sponsor');
    }
    const now = new Date().toISOString();
    const request: ZtnaAccessRequest = {
      id: `req-${crypto.randomUUID()}`,
      tenantId,
      requestNumber: `ZT-REQ-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
      applicantUserId: applicant.userId,
      applicantEmail: applicant.email,
      applicantType: optEnum(body, 'applicantType', APPLICANT_TYPES, 'EMPLOYEE'),
      sponsorUserId: sponsorUserId || null,
      sponsorEmail: sponsorEmail || null,
      targetApplicationId,
      targetApplicationName: app.name,
      justification,
      requestedDurationHours: durationHours,
      devicePostureRequired: true,
      status: 'PENDING_SPONSOR_APPROVAL',
      requestedAt: now,
      providerSyncStatus: 'NOT_PROVISIONED_UNSUPPORTED',
      createdAt: now,
      updatedAt: now,
    };
    const saved = ztnaRepository.insertAccessRequest(tenantId, request);
    this.audit(tenantId, 'ZTNA_JIT_ACCESS_REQUESTED', saved, applicant.email, { durationHours });
    return saved;
  }

  public approveBySponsor(tenantId: string, requestId: string, sponsor: ZtnaActor): ZtnaAccessRequest {
    const r = this.load(tenantId, requestId);
    if (r.status !== 'PENDING_SPONSOR_APPROVAL') throw new ZtnaError('INVALID_STATE', `Request is ${r.status}; sponsor approval is not possible`);
    if (sameActor({ userId: r.applicantUserId, email: r.applicantEmail }, sponsor)) {
      throw new ZtnaError('SOD_VIOLATION', 'Separation of duties: the applicant cannot sponsor their own request');
    }
    if ((r.sponsorUserId || r.sponsorEmail) && !sameActor({ userId: r.sponsorUserId, email: r.sponsorEmail }, sponsor)) {
      throw new ZtnaError('SOD_VIOLATION', 'Only the designated sponsor can approve this request');
    }
    const updated = ztnaRepository.saveAccessRequest(tenantId, {
      ...r, status: 'PENDING_SECURITY_APPROVAL', sponsorApprovedBy: sponsor.userId, sponsorApprovedAt: new Date().toISOString(),
      sponsorEmail: r.sponsorEmail || sponsor.email, sponsorUserId: r.sponsorUserId || sponsor.userId,
    });
    this.audit(tenantId, 'ZTNA_JIT_SPONSOR_APPROVED', updated, sponsor.email);
    return updated;
  }

  public approveBySecurity(tenantId: string, requestId: string, approver: ZtnaActor): ZtnaAccessRequest {
    const r = this.load(tenantId, requestId);
    if (r.status !== 'PENDING_SECURITY_APPROVAL') throw new ZtnaError('INVALID_STATE', `Request is ${r.status}; security approval requires prior sponsor approval`);
    if (sameActor({ userId: r.applicantUserId, email: r.applicantEmail }, approver)) {
      throw new ZtnaError('SOD_VIOLATION', 'Separation of duties: the applicant cannot approve their own request');
    }
    if (sameActor({ userId: r.sponsorApprovedBy, email: r.sponsorEmail }, approver)) {
      throw new ZtnaError('SOD_VIOLATION', 'Separation of duties: the sponsor cannot also give the security approval');
    }
    const now = new Date();
    const updated = ztnaRepository.saveAccessRequest(tenantId, {
      ...r,
      status: 'APPROVED',
      securityApprovedBy: approver.userId,
      securityApprovedAt: now.toISOString(),
      approvedBy: approver.userId,
      approvedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + r.requestedDurationHours * 3600 * 1000).toISOString(),
      providerSyncStatus: 'NOT_PROVISIONED_UNSUPPORTED',
    });
    this.audit(tenantId, 'ZTNA_JIT_SECURITY_APPROVED', updated, approver.email, { expiresAt: updated.expiresAt, providerSyncStatus: updated.providerSyncStatus });
    return updated;
  }

  public rejectRequest(tenantId: string, requestId: string, actor: ZtnaActor, reason: unknown): ZtnaAccessRequest {
    const r = this.load(tenantId, requestId);
    if (r.status !== 'PENDING_SPONSOR_APPROVAL' && r.status !== 'PENDING_SECURITY_APPROVAL') {
      throw new ZtnaError('INVALID_STATE', `Request is ${r.status}; it can no longer be rejected`);
    }
    if (sameActor({ userId: r.applicantUserId, email: r.applicantEmail }, actor)) {
      throw new ZtnaError('SOD_VIOLATION', 'Applicants cannot act as approvers on their own request');
    }
    const why = typeof reason === 'string' && reason.trim().length >= 5 ? reason.trim().slice(0, 1000) : null;
    if (!why) throw new ZtnaError('VALIDATION_ERROR', 'A rejection reason (min 5 characters) is required');
    const updated = ztnaRepository.saveAccessRequest(tenantId, { ...r, status: 'REJECTED', rejectedBy: actor.userId, rejectionReason: why });
    this.audit(tenantId, 'ZTNA_JIT_REQUEST_REJECTED', updated, actor.email, { reason: why });
    return updated;
  }

  /** Expires approved grants at expiresAt and requests revocation of the grant's sessions. */
  public async revokeExpiredGrants(tenantId: string, nowMs: number = Date.now()): Promise<number> {
    let expired = 0;
    for (const r of ztnaRepository.getAccessRequests(tenantId)) {
      if ((r.status !== 'APPROVED' && r.status !== 'PROVISIONED') || !r.expiresAt) continue;
      if (new Date(r.expiresAt).getTime() > nowMs) continue;
      const updated = ztnaRepository.saveAccessRequest(tenantId, { ...r, status: 'EXPIRED' });
      const sessions = ztnaRepository.getSessions(tenantId, { userId: r.applicantUserId, applicationId: r.targetApplicationId });
      const enforcement = await ztnaSessionService.enforceOnSessions(tenantId, sessions, 'DEPROVISION_JIT_ACCESS', `JIT grant ${r.requestNumber} expired`, 'system:jit_scheduler');
      this.audit(tenantId, 'ZTNA_JIT_GRANT_EXPIRED', updated, 'system:jit_scheduler', { enforcement: { ...enforcement, results: undefined } });
      expired++;
    }
    return expired;
  }
}

export const ztnaThirdPartyAccessService = ZtnaThirdPartyAccessService.getInstance();
