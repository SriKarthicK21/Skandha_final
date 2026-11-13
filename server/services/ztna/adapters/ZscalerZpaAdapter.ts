// ============================================================================
// SKANDA ZTNA ADAPTER: Zscaler Private Access (ZPA)
// Path: server/services/ztna/adapters/ZscalerZpaAdapter.ts
//
// STATUS: NOT IMPLEMENTED (see UnimplementedProviderAdapter and ZTNA-003).
// No provider API is called. All capabilities are flagged off and UNVERIFIED.
// Reference documentation (not a verification claim): https://help.zscaler.com/zpa
// ============================================================================

import { UnimplementedProviderAdapter } from './UnimplementedProviderAdapter.js';
import { ZtnaProviderType } from '../../../../src/types/ztnaTypes.js';

export class ZscalerZpaAdapter extends UnimplementedProviderAdapter {
  public readonly providerType: ZtnaProviderType = 'ZSCALER_ZPA';
  protected readonly displayName = 'Zscaler Private Access (ZPA)';
  protected readonly referenceDocumentationUrl = 'https://help.zscaler.com/zpa';
}

export const zscalerZpaAdapter = new ZscalerZpaAdapter();
