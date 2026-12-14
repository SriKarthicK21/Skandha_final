import { TokenUsage } from './types.js';

export interface UsageRecord {
  id: string;
  correlationId: string;
  tenantId: string;
  userId: string;
  providerId: string;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cachedTokens?: number;
  durationMs: number;
  costUsd: number | null;
  status: 'RECORDED' | 'RESERVED_UNVERIFIED';
  timestamp: string;
}

export class UsageAndCostLedger {
  private static instance: UsageAndCostLedger;
  private records: UsageRecord[] = [];
  private activeReservations: Map<string, { tenantId: string; reservedTokens: number; reservedCostUsd: number }> = new Map();

  private constructor() {}

  public static getInstance(): UsageAndCostLedger {
    if (!UsageAndCostLedger.instance) {
      UsageAndCostLedger.instance = new UsageAndCostLedger();
    }
    return UsageAndCostLedger.instance;
  }

  /**
   * Reserves an estimated budget hold prior to calling the model.
   */
  public reserveBudget(
    correlationId: string,
    tenantId: string,
    estimatedTokens: number,
    estimatedCostUsd: number
  ): void {
    this.activeReservations.set(correlationId, {
      tenantId,
      reservedTokens: estimatedTokens,
      reservedCostUsd: estimatedCostUsd,
    });
  }

  /**
   * Reconciles reservation with actual provider-reported usage.
   */
  public recordUsage(params: {
    correlationId: string;
    tenantId: string;
    userId: string;
    providerId: string;
    modelId: string;
    usage: TokenUsage;
    durationMs: number;
    costUsd: number | null;
  }): UsageRecord {
    const { correlationId, tenantId, userId, providerId, modelId, usage, durationMs, costUsd } = params;

    const reservation = this.activeReservations.get(correlationId);
    this.activeReservations.delete(correlationId);

    const record: UsageRecord = {
      id: `usage-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      correlationId,
      tenantId,
      userId,
      providerId,
      modelId,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.totalTokens,
      cachedTokens: usage.cachedTokens,
      durationMs,
      costUsd,
      status: usage.isUnavailable ? 'RESERVED_UNVERIFIED' : 'RECORDED',
      timestamp: new Date().toISOString(),
    };

    this.records.push(record);
    return record;
  }

  public getRecordsForTenant(tenantId: string): UsageRecord[] {
    return this.records.filter(r => r.tenantId === tenantId);
  }

  public getTotalTokensForTenant(tenantId: string): number {
    return this.records
      .filter(r => r.tenantId === tenantId)
      .reduce((sum, r) => sum + r.totalTokens, 0);
  }

  public getTotalCostForTenant(tenantId: string): number {
    return this.records
      .filter(r => r.tenantId === tenantId)
      .reduce((sum, r) => sum + (r.costUsd || 0), 0);
  }

  public clear(): void {
    this.records = [];
    this.activeReservations.clear();
  }
}
