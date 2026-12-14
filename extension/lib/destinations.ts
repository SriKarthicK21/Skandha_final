// ============================================================================
// SKANDA AI GUARDIAN — DESTINATIONS COMPATIBILITY WRAPPER
// Path: extension/lib/destinations.ts
//
// Delegates to single source of truth: lib/registry/platforms.ts
// ============================================================================

import { PLATFORM_REGISTRY, identifyPlatform, type PlatformEntry } from './registry/platforms';

export interface Destination {
  readonly name: string;
  readonly provider: string;
  readonly domain: string;
  readonly category: string;
}

export const DESTINATIONS: readonly Destination[] = PLATFORM_REGISTRY.map(p => ({
  name: p.displayName,
  provider: p.provider,
  domain: new URL(p.hostPatterns[0].replace(/\/\*$/, '')).hostname.replace(/^www\./, ''),
  category: 'assistant'
}));

export function identifyDestination(host: string): Destination | null {
  const platform = identifyPlatform(host);
  if (!platform) return null;
  return {
    name: platform.displayName,
    provider: platform.provider,
    domain: new URL(platform.hostPatterns[0].replace(/\/\*$/, '')).hostname.replace(/^www\./, ''),
    category: 'assistant'
  };
}
