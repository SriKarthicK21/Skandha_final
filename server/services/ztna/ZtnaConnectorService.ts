// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: CONNECTOR & GATEWAY MANAGEMENT
// Path: server/services/ztna/ZtnaConnectorService.ts
//
// Manages lightweight outbound-only connector agents, mTLS certificates,
// heartbeat tracking, and connector group high availability.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ZtnaConnector } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';

export interface ConnectorEnrollmentRequest {
  name: string;
  deploymentLocation: string;
  hostPlatform: 'LINUX_CONTAINER' | 'KUBERNETES_DAEMONSET' | 'WINDOWS_SERVER';
  outboundIpAddress: string;
}

export interface ConnectorHeartbeatPayload {
  connectorId: string;
  activeWorkloadCount: number;
  cpuUtilizationPercent: number;
  memoryUtilizationPercent: number;
  p95LatencyMs: number;
}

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

  public enrollConnector(tenantId: string, req: ConnectorEnrollmentRequest, actorEmail: string): {
    connector: ZtnaConnector;
    enrollmentToken: string;
    mtlsCertConfig: {
      clientCertThumbprint: string;
      validUntil: string;
    };
  } {
    const thumbprint = crypto.randomBytes(20).toString('hex').toUpperCase();
    const certExpiresAt = new Date(Date.now() + 365 * 86400000).toISOString();
    const token = `skanda-ztna-token-${crypto.randomBytes(24).toString('base64url')}`;

    const connector = ztnaRepository.createConnector(tenantId, {
      name: req.name,
      deploymentLocation: req.deploymentLocation,
      hostPlatform: req.hostPlatform,
      outboundIpAddress: req.outboundIpAddress,
      isMutualTlsActive: true,
      certificateThumbprint: thumbprint,
      certificateExpiresAt: certExpiresAt,
      status: 'ONLINE',
      enrolledBy: actorEmail,
    });

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_CONNECTOR_ENROLLED',
      entityType: 'ZTNA_CONNECTOR',
      entityId: connector.id,
      actor: actorEmail,
      details: {
        name: req.name,
        deploymentLocation: req.deploymentLocation,
        thumbprint,
      },
    });

    return {
      connector,
      enrollmentToken: token,
      mtlsCertConfig: {
        clientCertThumbprint: thumbprint,
        validUntil: certExpiresAt,
      },
    };
  }

  public processHeartbeat(tenantId: string, heartbeat: ConnectorHeartbeatPayload): {
    status: ZtnaConnector['status'];
    acknowledgedAt: string;
  } {
    const connector = ztnaRepository.getConnectorById(tenantId, heartbeat.connectorId);
    if (!connector) {
      throw new Error(`Connector ${heartbeat.connectorId} not found in tenant ${tenantId}`);
    }

    const now = new Date().toISOString();
    let status: ZtnaConnector['status'] = 'ONLINE';

    if (heartbeat.cpuUtilizationPercent > 90 || heartbeat.memoryUtilizationPercent > 90) {
      status = 'DEGRADED';
    }

    return {
      status,
      acknowledgedAt: now,
    };
  }
}

export const ztnaConnectorService = ZtnaConnectorService.getInstance();
