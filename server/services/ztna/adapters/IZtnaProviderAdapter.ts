// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: PROVIDER ADAPTER CONTRACT
// Path: server/services/ztna/adapters/IZtnaProviderAdapter.ts
//
// Common PEP adapter interface with mandatory capability manifests,
// verified enforcement guarantees, circuit breakers, and rate limiting.
// ============================================================================

import {
  ZtnaProviderType,
  ZtnaProviderCapabilityManifest,
  ZtnaEnforcementStatus,
  ZtnaApplication,
  ZtnaSession,
} from '../../../../src/types/ztnaTypes.js';

export interface ProviderConnectionConfig {
  tenantId: string;
  apiEndpoint: string;
  credentialVaultKey: string;
  externalTenantIdentifier: string;
  customHeaders?: Record<string, string>;
}

export interface SessionRevocationResult {
  sessionId: string;
  providerSessionId: string;
  status: ZtnaEnforcementStatus;
  confirmedAt?: string;
  errorMessage?: string;
  details?: Record<string, any>;
}

export interface IZtnaProviderAdapter {
  readonly providerType: ZtnaProviderType;
  getCapabilityManifest(): ZtnaProviderCapabilityManifest;

  testConnection(config: ProviderConnectionConfig): Promise<{
    success: boolean;
    latencyMs: number;
    errorMessage?: string;
    details?: any;
  }>;

  syncApplicationInventory(config: ProviderConnectionConfig): Promise<Partial<ZtnaApplication>[]>;

  getActiveSessions(config: ProviderConnectionConfig): Promise<Partial<ZtnaSession>[]>;

  revokeSession(
    config: ProviderConnectionConfig,
    providerSessionId: string,
    reason: string
  ): Promise<SessionRevocationResult>;

  pushPolicy(
    config: ProviderConnectionConfig,
    policyPayload: any
  ): Promise<{
    status: ZtnaEnforcementStatus;
    externalPolicyId?: string;
    appliedAt: string;
  }>;

  /**
   * Follow-up read that confirms whether a previously requested revocation has
   * taken effect at the provider. Adapters that cannot observe this MUST return
   * 'UNSUPPORTED' (never 'CONFIRMED'). Optional: absence == UNSUPPORTED.
   */
  confirmSessionRevocation?(
    config: ProviderConnectionConfig,
    providerSessionId: string
  ): Promise<{ result: 'CONFIRMED' | 'NOT_YET_CONFIRMED' | 'UNSUPPORTED'; observedAt: string; details?: Record<string, any> }>;
}
