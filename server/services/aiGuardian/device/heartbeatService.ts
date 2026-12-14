// ============================================================================
// SKANDA AI GUARDIAN — DEVICE HEARTBEAT SERVICE (TIER 1)
// Path: server/services/aiGuardian/device/heartbeatService.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-8:
// 1. Authenticated periodic device heartbeat
// 2. Write coalescing: database write at most once per 5 minutes per device
// 3. Server-authoritative directive response (serverStatus, minimumClientVersion)
// 4. Zero trust in client-asserted identity or privilege
// ============================================================================

import type { DeviceRegistryRecord } from './types.js';

export interface HeartbeatPayload {
  clientVersion: string;
  acknowledgedPolicyVersion?: string;
}

export interface HeartbeatResponse {
  success: boolean;
  serverStatus: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  minimumClientVersion: string;
  nextHeartbeatIntervalSeconds: number;
}

// In-memory write coalescing cache: deviceId -> lastDbWriteTimestamp (ms)
const lastDbWriteCache = new Map<string, number>();

export const WRITE_COALESCE_INTERVAL_MS = 300 * 1000; // 5 minutes
export const MINIMUM_CLIENT_VERSION = '0.1.0';
export const NEXT_HEARTBEAT_INTERVAL_SECONDS = 300; // 5 minutes

export class DeviceHeartbeatService {
  /**
   * Resets write coalescing cache (for test isolation).
   */
  public static resetCoalesceCache(): void {
    lastDbWriteCache.clear();
  }

  /**
   * Processes device heartbeat with write coalescing.
   */
  public static processHeartbeat(
    db: any,
    deviceId: string,
    tenantId: string,
    payload: HeartbeatPayload
  ): HeartbeatResponse {
    // 1. Query device record
    const device = db.prepare(
      'SELECT id, tenant_id, status FROM aig_device_registry WHERE id = ? AND tenant_id = ?'
    ).get(deviceId, tenantId) as DeviceRegistryRecord | undefined;

    if (!device) {
      return {
        success: false,
        serverStatus: 'REVOKED',
        minimumClientVersion: MINIMUM_CLIENT_VERSION,
        nextHeartbeatIntervalSeconds: NEXT_HEARTBEAT_INTERVAL_SECONDS
      };
    }

    if (device.status !== 'ACTIVE') {
      return {
        success: false,
        serverStatus: device.status as any,
        minimumClientVersion: MINIMUM_CLIENT_VERSION,
        nextHeartbeatIntervalSeconds: NEXT_HEARTBEAT_INTERVAL_SECONDS
      };
    }

    // 2. Write coalescing check
    const nowMs = Date.now();
    const lastWrite = lastDbWriteCache.get(deviceId) || 0;

    if (nowMs - lastWrite >= WRITE_COALESCE_INTERVAL_MS) {
      const nowIso = new Date(nowMs).toISOString();
      db.prepare(`
        UPDATE aig_device_registry
        SET last_heartbeat = ?, acknowledged_policy_version = ?, updated_at = ?
        WHERE id = ?
      `).run(nowIso, payload.acknowledgedPolicyVersion || null, nowIso, deviceId);

      lastDbWriteCache.set(deviceId, nowMs);
    }

    return {
      success: true,
      serverStatus: 'ACTIVE',
      minimumClientVersion: MINIMUM_CLIENT_VERSION,
      nextHeartbeatIntervalSeconds: NEXT_HEARTBEAT_INTERVAL_SECONDS
    };
  }
}
