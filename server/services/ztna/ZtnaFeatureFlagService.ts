// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS (ZTNA) FEATURE FLAG SERVICE
// Path: server/services/ztna/ZtnaFeatureFlagService.ts
//
// - Deny by default: every ZTNA capability is OFF for a tenant until an
//   authorised administrator enables it (ZTNA-014).
// - Flags are persisted per tenant (ztna_feature_flags) and survive restarts.
// - Updates are validated (known keys and types only) and audited with the
//   previous and new state.
// ============================================================================

import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { ZtnaError, ZtnaActor } from './ZtnaErrors.js';

export interface ZtnaFeatureFlags {
  enabled: boolean;
  caeEnabled: boolean;
  simulatorEnabled: boolean;
  jitEnabled: boolean;
  mtlsStrict: boolean;
  devicePostureGracePeriodMinutes: number;
}

export const DEFAULT_ZTNA_FEATURE_FLAGS: Readonly<ZtnaFeatureFlags> = Object.freeze({
  enabled: false,
  caeEnabled: false,
  simulatorEnabled: false,
  jitEnabled: false,
  mtlsStrict: true,
  devicePostureGracePeriodMinutes: 0,
});

const BOOLEAN_KEYS: Array<keyof ZtnaFeatureFlags> = ['enabled', 'caeEnabled', 'simulatorEnabled', 'jitEnabled', 'mtlsStrict'];

export class ZtnaFeatureFlagService {
  private static instance: ZtnaFeatureFlagService;
  /** Short TTL so several processes sharing one database converge quickly on flag changes. */
  private cache: Map<string, { flags: ZtnaFeatureFlags; expires: number }> = new Map();
  private static readonly CACHE_TTL_MS = 5000;

  private constructor() {}

  public static getInstance(): ZtnaFeatureFlagService {
    if (!ZtnaFeatureFlagService.instance) {
      ZtnaFeatureFlagService.instance = new ZtnaFeatureFlagService();
    }
    return ZtnaFeatureFlagService.instance;
  }

  public getFlags(tenantId: string): ZtnaFeatureFlags {
    const cached = this.cache.get(tenantId);
    if (cached && cached.expires > Date.now()) return { ...cached.flags };
    const row = ztnaRepository.getFeatureFlagsRow(tenantId);
    const flags = this.sanitize({ ...DEFAULT_ZTNA_FEATURE_FLAGS, ...(row?.flags || {}) });
    this.cache.set(tenantId, { flags, expires: Date.now() + ZtnaFeatureFlagService.CACHE_TTL_MS });
    return { ...flags };
  }

  /** Validates, persists and audits a flag change. Unknown keys or wrong types are rejected. */
  public updateFlags(tenantId: string, updates: unknown, actor: ZtnaActor): ZtnaFeatureFlags {
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      throw new ZtnaError('VALIDATION_ERROR', 'Flag update must be a JSON object');
    }
    const input = updates as Record<string, unknown>;
    const allowed = new Set<string>([...BOOLEAN_KEYS, 'devicePostureGracePeriodMinutes']);
    for (const key of Object.keys(input)) {
      if (!allowed.has(key)) throw new ZtnaError('VALIDATION_ERROR', `Unknown feature flag '${key}'`);
    }
    for (const key of BOOLEAN_KEYS) {
      if (key in input && typeof input[key] !== 'boolean') {
        throw new ZtnaError('VALIDATION_ERROR', `Feature flag '${key}' must be a boolean`);
      }
    }
    if ('devicePostureGracePeriodMinutes' in input) {
      const v = input.devicePostureGracePeriodMinutes;
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 1440) {
        throw new ZtnaError('VALIDATION_ERROR', 'devicePostureGracePeriodMinutes must be an integer between 0 and 1440');
      }
    }
    const previous = this.getFlags(tenantId);
    const next = this.sanitize({ ...previous, ...(input as Partial<ZtnaFeatureFlags>) });
    ztnaRepository.saveFeatureFlagsRow(tenantId, next as unknown as Record<string, unknown>, actor.userId);
    this.cache.set(tenantId, { flags: next, expires: Date.now() + ZtnaFeatureFlagService.CACHE_TTL_MS });

    enterpriseAuditService.recordAuditLog({
      tenantId,
      action: 'ZTNA_FEATURE_FLAGS_UPDATED',
      entity: 'ZTNA_FEATURE_FLAGS',
      entityId: tenantId,
      actor: actor.email,
      actorRole: 'ZTNA_INTEGRATION_ADMIN',
      previousState: previous,
      newState: next,
    });
    return { ...next };
  }

  /** Test/maintenance hook: drop the in-memory cache so the next read hits the database. */
  public clearCache(): void {
    this.cache.clear();
  }

  public isZtnaEnabled(tenantId: string): boolean {
    return this.getFlags(tenantId).enabled;
  }

  public isCaeEnabled(tenantId: string): boolean {
    const flags = this.getFlags(tenantId);
    return flags.enabled && flags.caeEnabled;
  }

  public isSimulatorEnabled(tenantId: string): boolean {
    const flags = this.getFlags(tenantId);
    return flags.enabled && flags.simulatorEnabled;
  }

  public isJitEnabled(tenantId: string): boolean {
    const flags = this.getFlags(tenantId);
    return flags.enabled && flags.jitEnabled;
  }

  private sanitize(raw: Record<string, unknown>): ZtnaFeatureFlags {
    const out: ZtnaFeatureFlags = { ...DEFAULT_ZTNA_FEATURE_FLAGS };
    for (const key of BOOLEAN_KEYS) {
      if (typeof raw[key] === 'boolean') (out as any)[key] = raw[key];
    }
    const g = raw.devicePostureGracePeriodMinutes;
    if (typeof g === 'number' && Number.isInteger(g) && g >= 0 && g <= 1440) out.devicePostureGracePeriodMinutes = g;
    return out;
  }
}

export const ztnaFeatureFlagService = ZtnaFeatureFlagService.getInstance();
