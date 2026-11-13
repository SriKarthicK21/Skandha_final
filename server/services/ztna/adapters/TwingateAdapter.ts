// ============================================================================
// SKANDA ZTNA ADAPTER: Twingate
// Path: server/services/ztna/adapters/TwingateAdapter.ts
//
// STATUS: NOT IMPLEMENTED (see UnimplementedProviderAdapter and ZTNA-003).
// No provider API is called. All capabilities are flagged off and UNVERIFIED.
// Reference documentation (not a verification claim): https://www.twingate.com/docs/
// ============================================================================

import { UnimplementedProviderAdapter } from './UnimplementedProviderAdapter.js';
import { ZtnaProviderType } from '../../../../src/types/ztnaTypes.js';

export class TwingateAdapter extends UnimplementedProviderAdapter {
  public readonly providerType: ZtnaProviderType = 'TWINGATE';
  protected readonly displayName = 'Twingate';
  protected readonly referenceDocumentationUrl = 'https://www.twingate.com/docs/';
}

export const twingateAdapter = new TwingateAdapter();
