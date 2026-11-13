// ============================================================================
// SKANDA ZTNA ADAPTER: Palo Alto Networks Prisma Access
// Path: server/services/ztna/adapters/PrismaAccessAdapter.ts
//
// STATUS: NOT IMPLEMENTED (see UnimplementedProviderAdapter and ZTNA-003).
// No provider API is called. All capabilities are flagged off and UNVERIFIED.
// Reference documentation (not a verification claim): https://pan.dev/
// ============================================================================

import { UnimplementedProviderAdapter } from './UnimplementedProviderAdapter.js';
import { ZtnaProviderType } from '../../../../src/types/ztnaTypes.js';

export class PrismaAccessAdapter extends UnimplementedProviderAdapter {
  public readonly providerType: ZtnaProviderType = 'PALO_ALTO_PRISMA_ACCESS';
  protected readonly displayName = 'Palo Alto Networks Prisma Access';
  protected readonly referenceDocumentationUrl = 'https://pan.dev/';
}

export const prismaAccessAdapter = new PrismaAccessAdapter();
