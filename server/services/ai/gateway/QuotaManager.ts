import { SkandaAIError } from './types.js';

export interface TenantQuotaConfig {
  dailyRequestLimit: number;
  dailyTokenLimit: number;
  monthlyTokenLimit: number;
  perRequestTokenLimit: number;
}

export interface QuotaUsageState {
  requestsToday: number;
  tokensToday: number;
  tokensThisMonth: number;
  windowDateUtc: string; // YYYY-MM-DD
}

export class QuotaManager {
  private static instance: QuotaManager;
  private tenantConfigs: Map<string, TenantQuotaConfig> = new Map();
  private tenantStates: Map<string, QuotaUsageState> = new Map();
  private isStoreAvailable: boolean = true;

  // Default configuration per Decision SI-D06 recommendation
  private defaultConfig: TenantQuotaConfig = {
    dailyRequestLimit: 2000, // Enterprise default
    dailyTokenLimit: 10_000_000,
    monthlyTokenLimit: 200_000_000,
    perRequestTokenLimit: 32_000,
  };

  private constructor() {}

  public static getInstance(): QuotaManager {
    if (!QuotaManager.instance) {
      QuotaManager.instance = new QuotaManager();
    }
    return QuotaManager.instance;
  }

  public setStoreAvailability(available: boolean): void {
    this.isStoreAvailable = available;
  }

  public setTenantConfig(tenantId: string, config: Partial<TenantQuotaConfig>): void {
    const existing = this.tenantConfigs.get(tenantId) || { ...this.defaultConfig };
    this.tenantConfigs.set(tenantId, { ...existing, ...config });
  }

  public getTenantConfig(tenantId: string): TenantQuotaConfig {
    return this.tenantConfigs.get(tenantId) || { ...this.defaultConfig };
  }

  private getTodayUtc(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private getState(tenantId: string): QuotaUsageState {
    const today = this.getTodayUtc();
    let state = this.tenantStates.get(tenantId);

    if (!state || state.windowDateUtc !== today) {
      state = {
        requestsToday: 0,
        tokensToday: 0,
        tokensThisMonth: state ? (state.windowDateUtc.slice(0, 7) === today.slice(0, 7) ? state.tokensThisMonth : 0) : 0,
        windowDateUtc: today,
      };
      this.tenantStates.set(tenantId, state);
    }

    return state;
  }

  /**
   * Evaluates quota and atomically reserves tokens prior to invocation.
   * Throws HTTP 429 QUOTA_EXCEEDED if limits are breached.
   */
  public checkAndReserve(tenantId: string, estimatedTokens: number): void {
    if (!this.isStoreAvailable) {
      // Fail closed if quota store is unavailable
      throw new SkandaAIError(
        'Quota service unavailable. Failing closed to protect platform resources.',
        'QUOTA_EXCEEDED',
        429,
        true
      );
    }

    const config = this.getTenantConfig(tenantId);
    const state = this.getState(tenantId);

    // 1. Check Per-Request Token Limit
    if (estimatedTokens > config.perRequestTokenLimit) {
      throw new SkandaAIError(
        `Request token budget (${estimatedTokens}) exceeds per-request limit of ${config.perRequestTokenLimit}`,
        'INVALID_REQUEST',
        400
      );
    }

    // 2. Check Daily Request Limit
    if (state.requestsToday + 1 > config.dailyRequestLimit) {
      const secondsUntilMidnightUtc = this.getSecondsUntilMidnightUtc();
      throw new SkandaAIError(
        `Tenant daily request quota exceeded (${state.requestsToday}/${config.dailyRequestLimit})`,
        'QUOTA_EXCEEDED',
        429,
        true,
        undefined,
        secondsUntilMidnightUtc
      );
    }

    // 3. Check Daily Token Limit
    if (state.tokensToday + estimatedTokens > config.dailyTokenLimit) {
      const secondsUntilMidnightUtc = this.getSecondsUntilMidnightUtc();
      throw new SkandaAIError(
        `Tenant daily token quota exceeded (${state.tokensToday + estimatedTokens}/${config.dailyTokenLimit})`,
        'QUOTA_EXCEEDED',
        429,
        true,
        undefined,
        secondsUntilMidnightUtc
      );
    }

    // 4. Atomically reserve
    state.requestsToday += 1;
    state.tokensToday += estimatedTokens;
    state.tokensThisMonth += estimatedTokens;
  }

  /**
   * Reconciles reserved token budget with actual provider consumption.
   */
  public reconcile(tenantId: string, estimatedTokens: number, actualTokens: number): void {
    if (!this.isStoreAvailable) return;

    const state = this.getState(tenantId);
    const diff = actualTokens - estimatedTokens;
    state.tokensToday = Math.max(0, state.tokensToday + diff);
    state.tokensThisMonth = Math.max(0, state.tokensThisMonth + diff);
  }

  private getSecondsUntilMidnightUtc(): number {
    const now = new Date();
    const midnight = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
    return Math.max(1, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  }

  public resetTenant(tenantId: string): void {
    this.tenantStates.delete(tenantId);
  }

  public clear(): void {
    this.tenantStates.clear();
    this.tenantConfigs.clear();
    this.isStoreAvailable = true;
  }
}
