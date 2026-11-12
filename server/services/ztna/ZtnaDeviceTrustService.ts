// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: DEVICE TRUST INTELLIGENCE SERVICE
// Path: server/services/ztna/ZtnaDeviceTrustService.ts
//
// Continuous evaluation of device posture, telemetry freshness TTL,
// and deterministic classification according to NIST SP 800-207.
// ============================================================================

import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { DevicePostureRecord, DevicePostureStatus } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';

export interface DeviceTelemetryPayload {
  deviceId: string;
  userId?: string;
  hardwareSerial?: string;
  deviceHostname: string;
  osName: 'MACOS' | 'WINDOWS' | 'LINUX' | 'IOS' | 'ANDROID';
  osVersion: string;
  deviceType: 'CORPORATE_MANAGED' | 'BYOD' | 'THIRD_PARTY_CONTRACTOR';
  telemetrySource: 'MICROSOFT_INTUNE' | 'DEFENDER_FOR_ENDPOINT' | 'CROWDSTRIKE_FALCON' | 'AIRWATCH_WORKSPACE_ONE';
  isEncrypted: boolean;
  endpointProtectionActive: boolean;
  edrAgentVersion: string;
  edrDefinitionFresh: boolean;
  patchLevelDaysOld: number;
  jailbrokenOrRooted: boolean;
  freshnessTtlSeconds?: number;
}

export class ZtnaDeviceTrustService {
  private static instance: ZtnaDeviceTrustService;

  private constructor() {}

  public static getInstance(): ZtnaDeviceTrustService {
    if (!ZtnaDeviceTrustService.instance) {
      ZtnaDeviceTrustService.instance = new ZtnaDeviceTrustService();
    }
    return ZtnaDeviceTrustService.instance;
  }

  public getDevices(tenantId: string): DevicePostureRecord[] {
    const devices = ztnaRepository.getDevicePostures(tenantId);
    return devices.map(d => this.reevaluateFreshness(d));
  }

  public getDeviceByDeviceId(tenantId: string, deviceId: string): DevicePostureRecord | null {
    const device = ztnaRepository.getDevicePostureByDeviceId(tenantId, deviceId);
    if (!device) return null;
    return this.reevaluateFreshness(device);
  }

  public ingestDeviceTelemetry(tenantId: string, telemetry: DeviceTelemetryPayload): DevicePostureRecord {
    const now = new Date().toISOString();
    const failedConditions: string[] = [];

    // Deterministic posture evaluation rules (No middle ground)
    if (!telemetry.isEncrypted) {
      failedConditions.push('Disk encryption (BitLocker/FileVault) is disabled');
    }
    if (!telemetry.endpointProtectionActive) {
      failedConditions.push('EDR/Endpoint protection agent is inactive or tampered');
    }
    if (!telemetry.edrDefinitionFresh) {
      failedConditions.push('Antivirus / EDR definition signatures are outdated');
    }
    if (telemetry.jailbrokenOrRooted) {
      failedConditions.push('Device exhibits jailbreak, root compromise or integrity violation');
    }
    if (telemetry.patchLevelDaysOld > 30) {
      failedConditions.push(`OS patch level is ${telemetry.patchLevelDaysOld} days behind policy threshold (max 30 days)`);
    }

    let postureStatus: DevicePostureStatus = 'COMPLIANT';
    if (telemetry.jailbrokenOrRooted) {
      postureStatus = 'QUARANTINED';
    } else if (failedConditions.length > 0) {
      postureStatus = 'NON_COMPLIANT';
    }

    const record: DevicePostureRecord = {
      id: `dev-posture-${tenantId}-${telemetry.deviceId}`,
      tenantId,
      deviceId: telemetry.deviceId,
      hardwareSerial: telemetry.hardwareSerial || 'SN-UNKNOWN',
      userId: telemetry.userId || 'usr-unassigned',
      deviceHostname: telemetry.deviceHostname,
      osName: telemetry.osName,
      osVersion: telemetry.osVersion,
      deviceType: telemetry.deviceType,
      telemetrySource: telemetry.telemetrySource,
      sourceAttestationTimestamp: now,
      freshnessTtlSeconds: telemetry.freshnessTtlSeconds || 3600,
      isStale: false,
      isEncrypted: telemetry.isEncrypted,
      endpointProtectionActive: telemetry.endpointProtectionActive,
      edrAgentVersion: telemetry.edrAgentVersion,
      edrDefinitionFresh: telemetry.edrDefinitionFresh,
      patchLevelDaysOld: telemetry.patchLevelDaysOld,
      jailbrokenOrRooted: telemetry.jailbrokenOrRooted,
      postureStatus,
      failedConditions,
      createdAt: now,
      updatedAt: now,
    };

    const saved = ztnaRepository.upsertDevicePosture(tenantId, record);

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'DEVICE_POSTURE_INGESTED',
      entityType: 'ZTNA_DEVICE',
      entityId: saved.deviceId,
      actor: `mdm:${telemetry.telemetrySource.toLowerCase()}`,
      details: {
        hostname: saved.deviceHostname,
        status: saved.postureStatus,
        failedConditionsCount: failedConditions.length,
      },
    });

    return saved;
  }

  public reevaluateFreshness(device: DevicePostureRecord): DevicePostureRecord {
    const lastAttestedTime = new Date(device.sourceAttestationTimestamp).getTime();
    const now = Date.now();
    const ageSeconds = Math.floor((now - lastAttestedTime) / 1000);

    if (ageSeconds > device.freshnessTtlSeconds) {
      return {
        ...device,
        isStale: true,
        postureStatus: 'STALE_TELEMETRY',
        failedConditions: [...device.failedConditions, `Telemetry is stale (${Math.floor(ageSeconds / 60)}m old, TTL ${Math.floor(device.freshnessTtlSeconds / 60)}m)`],
      };
    }
    return device;
  }
}

export const ztnaDeviceTrustService = ZtnaDeviceTrustService.getInstance();
