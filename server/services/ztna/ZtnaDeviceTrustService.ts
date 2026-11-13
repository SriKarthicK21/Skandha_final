// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: DEVICE TRUST SERVICE
// Path: server/services/ztna/ZtnaDeviceTrustService.ts
//
// Deterministic device posture evaluation with freshness TTL.
// Hardening (ZTNA-010 / TH-S-02):
//  - every posture attribute is mandatory; nothing defaults to "healthy";
//  - posture submitted through the admin API is labelled MANUAL_API_SUBMISSION
//    with the submitting actor (it is not an MDM/EDR attestation);
//  - a device must be bound to a user to be usable for access decisions.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { DevicePostureRecord, DevicePostureStatus } from '../../../src/types/ztnaTypes.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { ZtnaActor } from './ZtnaErrors.js';
import { reqString, reqBool, reqInt, reqEnum, optString } from './ZtnaValidation.js';

export const MAX_PATCH_AGE_DAYS = 30;
const OS_NAMES = ['MACOS', 'WINDOWS', 'LINUX', 'IOS', 'ANDROID'] as const;
const DEVICE_TYPES = ['CORPORATE_MANAGED', 'BYOD', 'THIRD_PARTY_CONTRACTOR'] as const;
const SOURCES = ['MICROSOFT_INTUNE', 'DEFENDER_FOR_ENDPOINT', 'CROWDSTRIKE_FALCON', 'AIRWATCH_WORKSPACE_ONE'] as const;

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
    return ztnaRepository.getDevicePostures(tenantId).map(d => this.reevaluateFreshness(d));
  }

  public getDeviceByDeviceId(tenantId: string, deviceId: string): DevicePostureRecord | null {
    const device = ztnaRepository.getDevicePostureByDeviceId(tenantId, deviceId);
    return device ? this.reevaluateFreshness(device) : null;
  }

  /** Pure, deterministic posture classification. */
  public classify(t: { isEncrypted: boolean; endpointProtectionActive: boolean; edrDefinitionFresh: boolean; jailbrokenOrRooted: boolean; patchLevelDaysOld: number }): { status: DevicePostureStatus; failed: string[] } {
    const failed: string[] = [];
    if (!t.isEncrypted) failed.push('Disk encryption is disabled');
    if (!t.endpointProtectionActive) failed.push('EDR / endpoint protection is not active');
    if (!t.edrDefinitionFresh) failed.push('EDR definitions are outdated');
    if (t.jailbrokenOrRooted) failed.push('Device integrity violation (jailbreak / root)');
    if (t.patchLevelDaysOld > MAX_PATCH_AGE_DAYS) failed.push(`OS patch level is ${t.patchLevelDaysOld} days old (max ${MAX_PATCH_AGE_DAYS})`);
    const status: DevicePostureStatus = t.jailbrokenOrRooted ? 'QUARANTINED' : failed.length ? 'NON_COMPLIANT' : 'COMPLIANT';
    return { status, failed };
  }

  /**
   * Ingests a posture snapshot. `recordSource` is MANUAL_API_SUBMISSION for the admin
   * route; MDM/EDR integrations (P0 item 3) will pass MDM_EDR_INTEGRATION.
   */
  public ingestDeviceTelemetry(
    tenantId: string,
    body: any,
    actor: ZtnaActor,
    recordSource: DevicePostureRecord['recordSource'] = 'MANUAL_API_SUBMISSION'
  ): DevicePostureRecord {
    const t = {
      deviceId: reqString(body, 'deviceId', { max: 200 }),
      userId: reqString(body, 'userId', { max: 200 }),
      deviceHostname: reqString(body, 'deviceHostname', { max: 255 }),
      osName: reqEnum(body, 'osName', OS_NAMES),
      osVersion: reqString(body, 'osVersion', { max: 100 }),
      deviceType: reqEnum(body, 'deviceType', DEVICE_TYPES),
      telemetrySource: reqEnum(body, 'telemetrySource', SOURCES),
      isEncrypted: reqBool(body, 'isEncrypted'),
      endpointProtectionActive: reqBool(body, 'endpointProtectionActive'),
      edrDefinitionFresh: reqBool(body, 'edrDefinitionFresh'),
      jailbrokenOrRooted: reqBool(body, 'jailbrokenOrRooted'),
      patchLevelDaysOld: reqInt(body, 'patchLevelDaysOld', 0, 3650),
      freshnessTtlSeconds: body?.freshnessTtlSeconds === undefined ? 3600 : reqInt(body, 'freshnessTtlSeconds', 60, 86400),
    };
    const { status, failed } = this.classify(t);
    const now = new Date().toISOString();
    const record: DevicePostureRecord = {
      id: `dev-${crypto.randomUUID()}`,
      tenantId,
      deviceId: t.deviceId,
      hardwareSerial: optString(body, 'hardwareSerial', 100) || '',
      userId: t.userId,
      deviceHostname: t.deviceHostname,
      osName: t.osName,
      osVersion: t.osVersion,
      deviceType: t.deviceType,
      telemetrySource: t.telemetrySource,
      sourceAttestationTimestamp: now,
      freshnessTtlSeconds: t.freshnessTtlSeconds,
      isStale: false,
      isEncrypted: t.isEncrypted,
      endpointProtectionActive: t.endpointProtectionActive,
      edrAgentVersion: optString(body, 'edrAgentVersion', 50) || null,
      edrDefinitionFresh: t.edrDefinitionFresh,
      patchLevelDaysOld: t.patchLevelDaysOld,
      jailbrokenOrRooted: t.jailbrokenOrRooted,
      postureStatus: status,
      failedConditions: failed,
      recordSource,
      submittedBy: actor.email,
      createdAt: now,
      updatedAt: now,
    };
    const saved = ztnaRepository.upsertDevicePosture(tenantId, record);

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_DEVICE_POSTURE_INGESTED',
      entity: 'ZTNA_DEVICE',
      entityId: saved.deviceId,
      actor: actor.email,
      actorRole: recordSource === 'MDM_EDR_INTEGRATION' ? 'SYSTEM_SERVICE' : 'ZTNA_POLICY_ADMIN',
      newState: { status: saved.postureStatus, failedConditions: failed.length, recordSource, telemetrySource: saved.telemetrySource },
    });
    return saved;
  }

  public reevaluateFreshness(device: DevicePostureRecord): DevicePostureRecord {
    const attested = new Date(device.sourceAttestationTimestamp).getTime();
    const ageSeconds = Math.floor((Date.now() - attested) / 1000);
    if (!Number.isFinite(ageSeconds) || ageSeconds > device.freshnessTtlSeconds) {
      return {
        ...device,
        isStale: true,
        // Quarantine is never relaxed to "stale".
        postureStatus: device.postureStatus === 'QUARANTINED' ? 'QUARANTINED' : 'STALE_TELEMETRY',
        failedConditions: [...device.failedConditions, `Telemetry is stale (${Number.isFinite(ageSeconds) ? Math.floor(ageSeconds / 60) + 'm' : 'unknown age'} old, TTL ${Math.floor(device.freshnessTtlSeconds / 60)}m)`],
      };
    }
    return device;
  }
}

export const ztnaDeviceTrustService = ZtnaDeviceTrustService.getInstance();
