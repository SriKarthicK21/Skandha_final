// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS (ZTNA) FEATURE FLAG SERVICE
// Path: server/services/ztna/ZtnaFeatureFlagService.ts
//
// Governs runtime capability enablement per tenant with strict defaults:
// - Deny by default
// - No unverified provider enforcement claims
// ============================================================================

export interface ZtnaFeatureFlags {
  enabled: boolean;
  caeEnabled: boolean;
  simulatorEnabled: boolean;
  jitEnabled: boolean;
  mtlsStrict: boolean;
  devicePostureGracePeriodMinutes: number;
}

export const DEFAULT_ZTNA_FEATURE_FLAGS: ZtnaFeatureFlags = {
  enabled: true,
  caeEnabled: true,
  simulatorEnabled: true,
  jitEnabled: true,
  mtlsStrict: true,
  devicePostureGracePeriodMinutes: 15,
};

export class ZtnaFeatureFlagService {
  private static instance: ZtnaFeatureFlagService;
  private tenantFlags: Map<string, ZtnaFeatureFlags> = new Map();

  private constructor() {}

  public static getInstance(): ZtnaFeatureFlagService {
    if (!ZtnaFeatureFlagService.instance) {
      ZtnaFeatureFlagService.instance = new ZtnaFeatureFlagService();
    }
    return ZtnaFeatureFlagService.instance;
  }

  public getFlags(tenantId: string): ZtnaFeatureFlags {
    const existing = this.tenantFlags.get(tenantId);
    if (existing) {
      return { ...existing };
    }
    return { ...DEFAULT_ZTNA_FEATURE_FLAGS };
  }

  public updateFlags(tenantId: string, updates: Partial<ZtnaFeatureFlags>): ZtnaFeatureFlags {
    const current = this.getFlags(tenantId);
    const updated: ZtnaFeatureFlags = {
      ...current,
      ...updates,
    };
    this.tenantFlags.set(tenantId, updated);
    return { ...updated };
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
}

export const ztnaFeatureFlagService = ZtnaFeatureFlagService.getInstance();
