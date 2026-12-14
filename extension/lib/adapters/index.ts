// ============================================================================
// SKANDA AI GUARDIAN — ADAPTER REGISTRY & RESOLVER
// Path: extension/lib/adapters/index.ts
// ============================================================================

import type { PlatformAdapter } from './types';
import { ChatGPTAdapter } from './chatgpt';
import { ClaudeAdapter } from './claude';
import { GeminiAdapter } from './gemini';
import { CopilotAdapter } from './copilot';
import { PerplexityAdapter } from './perplexity';

export * from './types';
export * from './chatgpt';
export * from './claude';
export * from './gemini';
export * from './copilot';
export * from './perplexity';
export { PLATFORM_REGISTRY } from '../registry/platforms';

const ADAPTER_MAP = new Map<string, PlatformAdapter>([
  ['chatgpt', new ChatGPTAdapter()],
  ['claude', new ClaudeAdapter()],
  ['gemini', new GeminiAdapter()],
  ['copilot', new CopilotAdapter()],
  ['perplexity', new PerplexityAdapter()]
]);

export function getAdapterForPlatform(platformId: string): PlatformAdapter | null {
  return ADAPTER_MAP.get(platformId) ?? null;
}
