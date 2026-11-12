// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: THIRD-PARTY & JIT ACCESS SERVICE
// Path: server/services/ztna/ZtnaThirdPartyAccessService.ts
//
// Self-service vendor access requests, dual sponsor/security approvals,
// time-boxed JIT grants, and automated provider deprovisioning on expiry.
// ============================================================================

import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ZtnaAccessRequest } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { ztnaSessionService } from './ZtnaSessionService.js';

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

  public submitRequest(tenantId: string, reqData: Partial<ZtnaAccessRequest>): ZtnaAccessRequest {
    const request = ztnaRepository.createAccessRequest(tenantId, {
      ...reqData,
      status: 'PENDING_SPONSOR_APPROVAL',
    });

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_JIT_ACCESS_REQUESTED',
      entityType: 'ZTNA_ACCESS_REQUEST',
      entityId: request.id,
      actor: request.applicantEmail,
      details: {
        applicant: request.applicantEmail,
        targetApp: request.targetApplicationId,
        durationHours: request.requestedDurationHours,
        justification: request.justification,
      },
    });

    return request;
  }

  public approveBySponsor(tenantId: string, requestId: string, sponsorEmail: string): ZtnaAccessRequest {
    const existing = ztnaRepository.getAccessRequests(tenantId).find(r => r.id === requestId);
    if (!existing) {
      throw new Error(`Request ${requestId} not found`);
    }

    // Separation of Duties: Requester cannot approve their own request
    if (existing.applicantEmail.toLowerCase() === sponsorEmail.toLowerCase()) {
      throw new Error('Separation of duties violation: Requester cannot approve their own access request as sponsor');
    }

    const updated = ztnaRepository.updateAccessRequestStatus(
      tenantId,
      requestId,
      'PENDING_SECURITY_APPROVAL' as any,
      sponsorEmail
    );
    if (!updated) {
      throw new Error(`Request ${requestId} not found`);
    }

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_JIT_SPONSOR_APPROVED',
      entityType: 'ZTNA_ACCESS_REQUEST',
      entityId: requestId,
      actor: sponsorEmail,
      details: { requestId },
    });

    return updated;
  }

  public approveBySecurity(tenantId: string, requestId: string, cisoEmail: string): ZtnaAccessRequest {
    const existing = ztnaRepository.getAccessRequests(tenantId).find(r => r.id === requestId);
    if (!existing) {
      throw new Error(`Request ${requestId} not found`);
    }

    // Separation of Duties: Requester cannot approve their own request
    if (existing.applicantEmail.toLowerCase() === cisoEmail.toLowerCase()) {
      throw new Error('Separation of duties violation: Requester cannot approve their own access request as security approver');
    }

    // Separation of Duties: Sponsor cannot also be the sole security approver (dual custody required)
    const priorSponsor = existing.approvedBy || existing.sponsorEmail;
    if (priorSponsor && priorSponsor.toLowerCase() === cisoEmail.toLowerCase()) {
      throw new Error('Separation of duties violation: Sponsor cannot also act as the second security approver (dual-custody separation required)');
    }

    const updated = ztnaRepository.updateAccessRequestStatus(
      tenantId,
      requestId,
      'APPROVED',
      cisoEmail
    );
    if (!updated) {
      throw new Error(`Request ${requestId} not found`);
    }

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_JIT_SECURITY_APPROVED',
      entityType: 'ZTNA_ACCESS_REQUEST',
      entityId: requestId,
      actor: cisoEmail,
      details: {
        requestId,
        finalStatus: 'APPROVED',
      },
    });

    return updated;
  }

  public rejectRequest(tenantId: string, requestId: string, actorEmail: string, reason: string): ZtnaAccessRequest {
    const updated = ztnaRepository.updateAccessRequestStatus(
      tenantId,
      requestId,
      'REJECTED',
      actorEmail,
      reason
    );
    if (!updated) {
      throw new Error(`Request ${requestId} not found`);
    }

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_JIT_REQUEST_REJECTED',
      entityType: 'ZTNA_ACCESS_REQUEST',
      entityId: requestId,
      actor: actorEmail,
      details: { reason },
    });

    return updated;
  }

  public async revokeExpiredGrants(tenantId: string): Promise<number> {
    const requests = ztnaRepository.getAccessRequests(tenantId).filter(r => r.status === 'PROVISIONED' || r.status === 'APPROVED');
    let revoked = 0;

    for (const req of requests) {
      const requestedTime = new Date(req.requestedAt).getTime();
      const expiryTime = requestedTime + req.requestedDurationHours * 3600000;
      if (Date.now() > expiryTime) {
        ztnaRepository.updateAccessRequestStatus(tenantId, req.id, 'EXPIRED');
        // Revoke any active sessions created under this applicant
        await ztnaSessionService.emergencyDisconnect(
          tenantId,
          { userId: req.applicantUserId },
          'JIT access validity window expired',
          'system:jit_scheduler'
        );
        revoked++;
      }
    }

    return revoked;
  }
}

export const ztnaThirdPartyAccessService = ZtnaThirdPartyAccessService.getInstance();
