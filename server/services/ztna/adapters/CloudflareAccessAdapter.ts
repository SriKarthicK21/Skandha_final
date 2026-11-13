// ============================================================================
// SKANDA ZTNA ADAPTER: Cloudflare Zero Trust Access
// Path: server/services/ztna/adapters/CloudflareAccessAdapter.ts
//
// STATUS: NOT IMPLEMENTED (see UnimplementedProviderAdapter and ZTNA-003).
// No provider API is called. All capabilities are flagged off and UNVERIFIED.
// Reference documentation (not a verification claim): https://developers.cloudflare.com/cloudflare-one/
// ============================================================================

import { UnimplementedProviderAdapter } from './UnimplementedProviderAdapter.js';
import { ZtnaProviderType } from '../../../../src/types/ztnaTypes.js';

export class CloudflareAccessAdapter extends UnimplementedProviderAdapter {
  public readonly providerType: ZtnaProviderType = 'CLOUDFLARE_ZERO_TRUST';
  protected readonly displayName = 'Cloudflare Zero Trust Access';
  protected readonly referenceDocumentationUrl = 'https://developers.cloudflare.com/cloudflare-one/';
}

export const cloudflareAccessAdapter = new CloudflareAccessAdapter();
