// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: CONNECTOR & GATEWAY MANAGEMENT
// Path: server/services/ztna/ZtnaConnectorService.ts
//
// Connector enrollment issues a one-time token (only its SHA-256 hash is stored)
// and the connector stays PENDING_ENROLLMENT until it reports a heartbeat. No
// fabricated certificate, IP or utilisation values (ZTNA-010).
// NOTE: the hardened connector agent itself, mTLS issuance and heartbeat
// authentication are not implemented in this repository (see production-readiness).
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ZtnaConnector } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { ZtnaActor } from './ZtnaErrors.js';
import { reqString, reqEnum, optString } from './ZtnaValidation.js';

const PLATFORMS = ['LINUX_CONTAINER', 'KUBERNETES_DAEMONSET', 'WINDOWS_SERVER'] as const;

export class ZtnaConnectorService {
  private static instance: ZtnaConnectorService;

  private constructor() {}

  public static getInstance(): ZtnaConnectorService {
    if (!ZtnaConnectorService.instance) {
      ZtnaConnectorService.instance = new ZtnaConnectorService();
    }
    return ZtnaConnectorService.instance;
  }

  public getConnectors(tenantId: string): ZtnaConnector[] {
    return ztnaRepository.getConnectors(tenantId);
  }

  /** Returns the one-time enrollment token exactly once; it is never stored or logged. */
  public enrollConnector(tenantId: string, body: any, actor: ZtnaActor): { connector: ZtnaConnector; enrollmentToken: string; enrollmentTokenExpiresAt: string } {
    const now = new Date();
    const token = `skztna_${crypto.randomBytes(32).toString('base64url')}`;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const connector: ZtnaConnector = {
      id: `conn-${crypto.randomUUID()}`,
      tenantId,
      providerConnectionId: optString(body, 'providerConnectionId', 200) || '',
      name: reqString(body, 'name', { min: 2, max: 200 }),
      version: 'UNKNOWN',
      deploymentLocation: reqString(body, 'deploymentLocation', { max: 200 }),
      hostPlatform: reqEnum(body, 'hostPlatform', PLATFORMS),
      status: 'PENDING_ENROLLMENT',
      outboundIpAddress: null,
      isMutualTlsActive: false,
      certificateThumbprint: null,
      certificateExpiresAt: null,
      lastHeartbeatAt: null,
      activeWorkloadCount: 0,
      cpuUtilizationPercent: null,
      memoryUtilizationPercent: null,
      enrolledBy: actor.email,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    const saved = ztnaRepository.createConnector(tenantId, connector, tokenHash);
    enterpriseAuditService.recordAuditLog({
      tenantId, action: 'ZTNA_CONNECTOR_ENROLLMENT_ISSUED', entity: 'ZTNA_CONNECTOR', entityId: saved.id,
      actor: actor.email, actorRole: 'ZTNA_CONNECTOR_ADMIN',
      newState: { name: saved.name, hostPlatform: saved.hostPlatform, status: saved.status },
    });
    return { connector: saved, enrollmentToken: token, enrollmentTokenExpiresAt: new Date(now.getTime() + 24 * 3600 * 1000).toISOString() };
  }
}

export const ztnaConnectorService = ZtnaConnectorService.getInstance();
