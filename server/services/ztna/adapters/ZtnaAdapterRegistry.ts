// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: PROVIDER ADAPTER REGISTRY
// Path: server/services/ztna/adapters/ZtnaAdapterRegistry.ts
// ============================================================================

import { IZtnaProviderAdapter } from './IZtnaProviderAdapter.js';
import { entraPrivateAccessAdapter } from './EntraPrivateAccessAdapter.js';
import { cloudflareAccessAdapter } from './CloudflareAccessAdapter.js';
import { zscalerZpaAdapter } from './ZscalerZpaAdapter.js';
import { prismaAccessAdapter } from './PrismaAccessAdapter.js';
import { twingateAdapter } from './TwingateAdapter.js';
import { ZtnaProviderType, ZtnaProviderCapabilityManifest } from '../../../../src/types/ztnaTypes.js';

export class ZtnaAdapterRegistry {
  private static instance: ZtnaAdapterRegistry;
  private adapters: Map<ZtnaProviderType, IZtnaProviderAdapter> = new Map();

  private constructor() {
    this.register(entraPrivateAccessAdapter);
    this.register(cloudflareAccessAdapter);
    this.register(zscalerZpaAdapter);
    this.register(prismaAccessAdapter);
    this.register(twingateAdapter);
  }

  public static getInstance(): ZtnaAdapterRegistry {
    if (!ZtnaAdapterRegistry.instance) {
      ZtnaAdapterRegistry.instance = new ZtnaAdapterRegistry();
    }
    return ZtnaAdapterRegistry.instance;
  }

  public register(adapter: IZtnaProviderAdapter): void {
    this.adapters.set(adapter.providerType, adapter);
  }

  public getAdapter(type: ZtnaProviderType): IZtnaProviderAdapter | undefined {
    return this.adapters.get(type);
  }

  public getAllCapabilityManifests(): ZtnaProviderCapabilityManifest[] {
    return Array.from(this.adapters.values()).map(a => a.getCapabilityManifest());
  }
}

export const ztnaAdapterRegistry = ZtnaAdapterRegistry.getInstance();
