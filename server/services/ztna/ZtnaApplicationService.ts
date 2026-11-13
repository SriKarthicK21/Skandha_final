// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: PRIVATE APPLICATION REGISTRY SERVICE
// Path: server/services/ztna/ZtnaApplicationService.ts
//
// Validated registration of protected resources. No invented owners, hosts or
// health results (ZTNA-010). SKANDA core never probes private networks; health
// is NOT_CONNECTED until a connector or provider reports it.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ZtnaApplication } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { ZtnaError, ZtnaActor } from './ZtnaErrors.js';
import { reqString, reqInt, reqEnum, optString, optEnum, stringArray } from './ZtnaValidation.js';

const PROTOCOLS = ['HTTPS', 'HTTP', 'TCP', 'SSH', 'RDP', 'TLS'] as const;
const SENSITIVITY = ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED', 'HIGHLY_SENSITIVE', 'CRITICAL'] as const;
const CLASSIFICATION = ['PUBLIC', 'BUSINESS', 'PII', 'FINANCIAL', 'HEALTH_PHI', 'INTELLECTUAL_PROPERTY', 'RESTRICTED', 'UNCLASSIFIED'] as const;
const ENVIRONMENTS = ['PRODUCTION', 'STAGING', 'DEVELOPMENT', 'DISASTER_RECOVERY'] as const;
const RESOURCE_TYPES = ['INTERNAL_WEB_APP', 'ENTERPRISE_ERP_SAP', 'CRM_DATABASE', 'INTERNAL_REST_API', 'SQL_DATABASE', 'SSH_BASTION', 'RDP_HOST', 'KUBERNETES_WORKLOAD', 'CLOUD_VPC_ENDPOINT'] as const;
const ASSURANCE = ['STANDARD', 'MFA_REQUIRED', 'FIDO2_PASSKEY', 'HARDWARE_TOKEN'] as const;

export class ZtnaApplicationService {
  private static instance: ZtnaApplicationService;

  private constructor() {}

  public static getInstance(): ZtnaApplicationService {
    if (!ZtnaApplicationService.instance) {
      ZtnaApplicationService.instance = new ZtnaApplicationService();
    }
    return ZtnaApplicationService.instance;
  }

  public getApplications(tenantId: string): ZtnaApplication[] {
    return ztnaRepository.getApplications(tenantId);
  }

  public getApplication(tenantId: string, appId: string): ZtnaApplication | null {
    return ztnaRepository.getApplicationById(tenantId, appId);
  }

  public registerApplication(tenantId: string, body: any, actor: ZtnaActor): ZtnaApplication {
    const now = new Date().toISOString();
    const app: ZtnaApplication = {
      id: `app-${crypto.randomUUID()}`,
      tenantId,
      assetId: optString(body, 'assetId', 200),
      name: reqString(body, 'name', { min: 2, max: 200 }),
      description: optString(body, 'description', 2000) || '',
      resourceType: optEnum(body, 'resourceType', RESOURCE_TYPES, 'INTERNAL_WEB_APP'),
      environment: reqEnum(body, 'environment', ENVIRONMENTS),
      internalHostOrIp: reqString(body, 'internalHostOrIp', { max: 255 }),
      // Wildcard / missing ports are rejected for every resource.
      internalPort: reqInt(body, 'internalPort', 1, 65535),
      protocol: reqEnum(body, 'protocol', PROTOCOLS),
      externalAliasUrl: optString(body, 'externalAliasUrl', 255),
      sensitivity: reqEnum(body, 'sensitivity', SENSITIVITY),
      dataClassification: reqEnum(body, 'dataClassification', CLASSIFICATION),
      businessOwner: reqString(body, 'businessOwner', { max: 200 }),
      technicalOwner: reqString(body, 'technicalOwner', { max: 200 }),
      department: optString(body, 'department', 200) || 'UNASSIGNED',
      providerConnectionId: optString(body, 'providerConnectionId', 200) || '',
      assignedConnectorIds: stringArray(body, 'assignedConnectorIds', 50),
      requiredIdentityAssurance: optEnum(body, 'requiredIdentityAssurance', ASSURANCE, 'MFA_REQUIRED'),
      requiredDevicePostureProfileId: optString(body, 'requiredDevicePostureProfileId', 200) || 'UNSPECIFIED',
      approvedGroupIds: stringArray(body, 'approvedGroupIds'),
      // Registration does not make an application protected; enforcement must be verified at the provider.
      enforcementStatus: 'UNVERIFIED',
      lastHealthCheckAt: null,
      healthCheckResult: 'NOT_CONNECTED',
      createdAt: now,
      updatedAt: now,
    };
    if (app.externalAliasUrl && ztnaRepository.getApplications(tenantId).some(a => a.externalAliasUrl === app.externalAliasUrl)) {
      throw new ZtnaError('CONFLICT', 'An application with this external alias already exists');
    }
    const saved = ztnaRepository.createApplication(tenantId, app);
    enterpriseAuditService.recordAuditLog({
      tenantId, action: 'ZTNA_APPLICATION_REGISTERED', entity: 'ZTNA_APPLICATION', entityId: saved.id,
      actor: actor.email, actorRole: 'ZTNA_POLICY_ADMIN',
      newState: { name: saved.name, protocol: saved.protocol, port: saved.internalPort, sensitivity: saved.sensitivity },
    });
    return saved;
  }

  /**
   * Reports application reachability. SKANDA core services never probe private
   * networks; until a connector / provider health feed exists the result is
   * NOT_CONNECTED (no fabricated latency).
   */
  public checkApplicationHealth(tenantId: string, appId: string): { appId: string; healthStatus: ZtnaApplication['healthCheckResult']; latencyMs: number | null; checkedAt: string; note: string } {
    const app = this.getApplication(tenantId, appId);
    if (!app) throw new ZtnaError('NOT_FOUND', 'Application not found');
    return {
      appId,
      healthStatus: 'NOT_CONNECTED',
      latencyMs: null,
      checkedAt: new Date().toISOString(),
      note: 'No connector or provider health telemetry is connected for this application.',
    };
  }
}

export const ztnaApplicationService = ZtnaApplicationService.getInstance();
