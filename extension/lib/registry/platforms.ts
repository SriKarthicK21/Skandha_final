// ============================================================================
// SKANDA AI GUARDIAN — TYPED PLATFORM REGISTRY
// Path: extension/lib/registry/platforms.ts
//
// Single source of truth for supported AI platforms, host pattern scoping,
// adapter mapping, and capability declarations. In accordance with WS-1,
// manifest permissions and content script matches are generated strictly from
// this registry.
// ============================================================================

export type PlatformTier = 'BASELINE' | 'OPTIONAL';

export interface PlatformEntry {
  readonly id: string;
  readonly displayName: string;
  readonly provider: string;
  readonly tier: PlatformTier;
  readonly hostPatterns: readonly string[];
  readonly adapterId: string;
  readonly supportedCapabilities: readonly [
    'prompt_interception',
    'button_submit',
    'keyboard_submit',
    'paste',
    'redact'
  ];
  readonly notes: string;
  readonly verificationDate: string; // ISO 8601 date
}

export const PLATFORM_REGISTRY: readonly PlatformEntry[] = [
  {
    id: 'chatgpt',
    displayName: 'ChatGPT',
    provider: 'OpenAI',
    tier: 'BASELINE',
    hostPatterns: ['https://chatgpt.com/*', 'https://chat.openai.com/*'],
    adapterId: 'chatgpt-adapter',
    supportedCapabilities: ['prompt_interception', 'button_submit', 'keyboard_submit', 'paste', 'redact'],
    notes: 'Consumer and enterprise web chat interface for ChatGPT.',
    verificationDate: '2026-11-20'
  },
  {
    id: 'claude',
    displayName: 'Claude',
    provider: 'Anthropic',
    tier: 'BASELINE',
    hostPatterns: ['https://claude.ai/*'],
    adapterId: 'claude-adapter',
    supportedCapabilities: ['prompt_interception', 'button_submit', 'keyboard_submit', 'paste', 'redact'],
    notes: 'Web interface for Claude chat and artifacts.',
    verificationDate: '2026-11-20'
  },
  {
    id: 'gemini',
    displayName: 'Google Gemini',
    provider: 'Google',
    tier: 'BASELINE',
    hostPatterns: ['https://gemini.google.com/*'],
    adapterId: 'gemini-adapter',
    supportedCapabilities: ['prompt_interception', 'button_submit', 'keyboard_submit', 'paste', 'redact'],
    notes: 'Google Gemini conversational AI web interface.',
    verificationDate: '2026-11-20'
  },
  {
    id: 'copilot',
    displayName: 'Microsoft Copilot',
    provider: 'Microsoft',
    tier: 'BASELINE',
    hostPatterns: ['https://copilot.microsoft.com/*'],
    adapterId: 'copilot-adapter',
    supportedCapabilities: ['prompt_interception', 'button_submit', 'keyboard_submit', 'paste', 'redact'],
    notes: 'Provisional Decision DEC-EXT-11: Scoped strictly to consumer web chat. Unreachable surfaces: M365 Copilot embedded Office apps, Edge sidebar.',
    verificationDate: '2026-11-20'
  },
  {
    id: 'perplexity',
    displayName: 'Perplexity AI',
    provider: 'Perplexity AI',
    tier: 'BASELINE',
    hostPatterns: ['https://www.perplexity.ai/*', 'https://perplexity.ai/*'],
    adapterId: 'perplexity-adapter',
    supportedCapabilities: ['prompt_interception', 'button_submit', 'keyboard_submit', 'paste', 'redact'],
    notes: 'Conversational AI search engine.',
    verificationDate: '2026-11-20'
  },
  {
    id: 'deepseek',
    displayName: 'DeepSeek',
    provider: 'DeepSeek',
    tier: 'OPTIONAL',
    hostPatterns: ['https://chat.deepseek.com/*'],
    adapterId: 'deepseek-adapter',
    supportedCapabilities: ['prompt_interception', 'button_submit', 'keyboard_submit', 'paste', 'redact'],
    notes: 'Optional tier: Activated only upon explicit administrator or user consent.',
    verificationDate: '2026-11-20'
  }
] as const;

/**
 * Single backend origin authorized for background service worker telemetry and enrollment.
 * Content scripts NEVER match this origin.
 */
export const BACKEND_API_ORIGIN = 'https://api.skanda.io/*';

/**
 * Returns host patterns for BASELINE platforms (enforced in production manifest).
 */
export function getBaselineHostPatterns(): string[] {
  return PLATFORM_REGISTRY
    .filter(p => p.tier === 'BASELINE')
    .flatMap(p => [...p.hostPatterns]);
}

/**
 * Returns host patterns for OPTIONAL platforms (requested via optional_host_permissions).
 */
export function getOptionalHostPatterns(): string[] {
  return PLATFORM_REGISTRY
    .filter(p => p.tier === 'OPTIONAL')
    .flatMap(p => [...p.hostPatterns]);
}

/**
 * Identifies a registered platform from a hostname or URL.
 * Returns null if the origin is unregistered.
 */
export function identifyPlatform(urlOrHost: string): PlatformEntry | null {
  try {
    let hostname = urlOrHost.toLowerCase().trim();
    if (hostname.includes('://')) {
      hostname = new URL(hostname).hostname;
    }
    hostname = hostname.replace(/^www\./, '');

    for (const entry of PLATFORM_REGISTRY) {
      for (const pattern of entry.hostPatterns) {
        const patternHost = new URL(pattern.replace(/\/\*$/, '')).hostname.replace(/^www\./, '');
        if (hostname === patternHost || hostname.endsWith('.' + patternHost)) {
          return entry;
        }
      }
    }
  } catch {
    // Malformed input fails closed as null
  }
  return null;
}
