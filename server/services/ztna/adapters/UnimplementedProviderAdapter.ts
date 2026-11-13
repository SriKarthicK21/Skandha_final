// ============================================================================
// SKANDA ZTNA — Base class for provider adapters that are NOT implemented.
// Path: server/services/ztna/adapters/UnimplementedProviderAdapter.ts
//
// Defect ZTNA-003: the previous adapters never called a provider API yet
// returned ENFORCEMENT_CONFIRMED, testConnection success, fabricated application
// inventory and confirmed policy pushes. Until a real, documented integration is
// built and verified against a sandbox (Tier P0 item 3), every adapter:
//   - declares verificationStatus NOT_IMPLEMENTED and every capability false,
//   - lists no API scopes (nothing has been verified),
//   - returns ENFORCEMENT_UNSUPPORTED for enforcement and never CONFIRMED,
//   - throws PROVIDER_NOT_IMPLEMENTED for reads instead of returning invented data.
// ============================================================================

import { IZtnaProviderAdapter, ProviderConnectionConfig, SessionRevocationResult } from './IZtnaProviderAdapter.js';
import { ZtnaError } from '../ZtnaErrors.js';
import {
  ZtnaProviderType,
  ZtnaProviderCapabilityManifest,
  ZtnaApplication,
  ZtnaSession,
  ZtnaEnforcementStatus,
} from '../../../../src/types/ztnaTypes.js';

export abstract class UnimplementedProviderAdapter implements IZtnaProviderAdapter {
  public abstract readonly providerType: ZtnaProviderType;
  protected abstract readonly displayName: string;
  /** Vendor documentation entry point, recorded for the future implementation. Not a verification claim. */
  protected abstract readonly referenceDocumentationUrl: string;

  protected get notImplementedMessage(): string {
    return `${this.displayName} adapter is not implemented in SKANDA; no provider API call was made. Decision NOT enforced.`;
  }

  public getCapabilityManifest(): ZtnaProviderCapabilityManifest {
    return {
      provider: this.providerType,
      providerDisplayName: this.displayName,
      documentationUrl: this.referenceDocumentationUrl,
      verifiedAt: '',
      verificationStatus: 'NOT_IMPLEMENTED',
      implementationStatus: 'NOT_IMPLEMENTED',
      verificationNotes:
        'No SKANDA implementation exists for this provider. All capabilities are flagged off and UNVERIFIED. ' +
        'The documentation URL is a reference for future work, not evidence of a verified integration.',
      capabilities: {
        userGroupSync: false,
        appInventorySync: false,
        policyPushSupported: false,
        sessionVisibility: false,
        sessionRevocationSupported: false,
        realtimeEventStreaming: false,
        continuousAccessEvaluation: false,
        jitAccountProvisioning: false,
        connectorHealthTelemetry: false,
      },
      supportedAuthMethods: [],
      requiredApiScopes: [],
    };
  }

  public async testConnection(_config: ProviderConnectionConfig): Promise<{ success: boolean; latencyMs: number; errorMessage?: string; details?: any }> {
    return { success: false, latencyMs: 0, errorMessage: this.notImplementedMessage, details: { implementationStatus: 'NOT_IMPLEMENTED' } };
  }

  public async syncApplicationInventory(_config: ProviderConnectionConfig): Promise<Partial<ZtnaApplication>[]> {
    throw new ZtnaError('PROVIDER_NOT_IMPLEMENTED', this.notImplementedMessage);
  }

  public async getActiveSessions(_config: ProviderConnectionConfig): Promise<Partial<ZtnaSession>[]> {
    throw new ZtnaError('PROVIDER_NOT_IMPLEMENTED', this.notImplementedMessage);
  }

  public async revokeSession(_config: ProviderConnectionConfig, providerSessionId: string, reason: string): Promise<SessionRevocationResult> {
    return {
      sessionId: '',
      providerSessionId,
      status: 'ENFORCEMENT_UNSUPPORTED' as ZtnaEnforcementStatus,
      errorMessage: this.notImplementedMessage,
      details: { reason, implementationStatus: 'NOT_IMPLEMENTED' },
    };
  }

  public async pushPolicy(_config: ProviderConnectionConfig, _policyPayload: any): Promise<{ status: ZtnaEnforcementStatus; externalPolicyId?: string; appliedAt: string }> {
    return { status: 'ENFORCEMENT_UNSUPPORTED', appliedAt: '' };
  }

  public async confirmSessionRevocation(_config: ProviderConnectionConfig, _providerSessionId: string): Promise<{ result: 'CONFIRMED' | 'NOT_YET_CONFIRMED' | 'UNSUPPORTED'; observedAt: string }> {
    return { result: 'UNSUPPORTED', observedAt: new Date().toISOString() };
  }
}
