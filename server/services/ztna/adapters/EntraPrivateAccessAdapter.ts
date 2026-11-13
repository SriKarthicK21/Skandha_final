// ============================================================================
// SKANDA ZTNA ADAPTER: Microsoft Entra Private Access
// Path: server/services/ztna/adapters/EntraPrivateAccessAdapter.ts
//
// STATUS: NOT IMPLEMENTED (see UnimplementedProviderAdapter and ZTNA-003).
// No provider API is called. All capabilities are flagged off and UNVERIFIED.
// Reference documentation (not a verification claim): https://learn.microsoft.com/en-us/entra/global-secure-access/
// ============================================================================

import { UnimplementedProviderAdapter } from './UnimplementedProviderAdapter.js';
import { ZtnaProviderType } from '../../../../src/types/ztnaTypes.js';

export class EntraPrivateAccessAdapter extends UnimplementedProviderAdapter {
  public readonly providerType: ZtnaProviderType = 'MICROSOFT_ENTRA_PRIVATE_ACCESS';
  protected readonly displayName = 'Microsoft Entra Private Access';
  protected readonly referenceDocumentationUrl = 'https://learn.microsoft.com/en-us/entra/global-secure-access/';
}

export const entraPrivateAccessAdapter = new EntraPrivateAccessAdapter();
