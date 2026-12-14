import { ProviderHealthReport, ProviderStatus } from './types.js';
import { AIProvider } from '../providers/AIProvider.js';

export class ProviderHealthService {
  private providers: Map<string, AIProvider> = new Map();

  constructor(providers?: Map<string, AIProvider>) {
    if (providers) {
      this.providers = providers;
    }
  }

  public registerProvider(provider: AIProvider): void {
    this.providers.set(provider.providerId, provider);
  }

  /**
   * Evaluates non-intrusive health checks across all registered providers.
   * Zero customer content is transmitted.
   */
  public async getOverallHealth(): Promise<Record<string, ProviderHealthReport>> {
    const reports: Record<string, ProviderHealthReport> = {};

    for (const [providerId, provider] of Array.from(this.providers.entries())) {
      try {
        reports[providerId] = await provider.checkHealth();
      } catch (err: any) {
        reports[providerId] = {
          providerId,
          status: 'UNAVAILABLE',
          checkedAt: new Date().toISOString(),
          mode: 'Mode P',
          details: `Health check evaluation threw error: ${err.message}`,
        };
      }
    }

    return reports;
  }
}
