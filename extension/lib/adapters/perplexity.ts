// ============================================================================
// SKANDA AI GUARDIAN — PERPLEXITY ADAPTER
// Path: extension/lib/adapters/perplexity.ts
// ============================================================================

import type { PlatformAdapter, AdapterHealthCheck } from './types';

export class PerplexityAdapter implements PlatformAdapter {
  readonly platformId = 'perplexity';
  readonly displayName = 'Perplexity AI';

  locatePromptInput(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('textarea[placeholder*="Ask"]') ||
      root.querySelector<HTMLElement>('textarea[placeholder*="anything"]') ||
      root.querySelector<HTMLElement>('div[contenteditable="true"]') ||
      root.querySelector<HTMLElement>('textarea')
    );
  }

  locateSubmitButton(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('button[aria-label="Submit"]') ||
      root.querySelector<HTMLElement>('button:has(svg[data-icon="arrow-right"])') ||
      root.querySelector<HTMLElement>('button[type="submit"]')
    );
  }

  extractPromptText(input: HTMLElement): string {
    if (typeof HTMLTextAreaElement !== 'undefined' && input instanceof HTMLTextAreaElement) {
      return input.value;
    }
    if ('value' in input && typeof (input as any).value === 'string') {
      return (input as any).value;
    }
    return input.innerText || input.textContent || '';
  }

  writeBackText(input: HTMLElement, text: string): boolean {
    try {
      if (typeof HTMLTextAreaElement !== 'undefined' && input instanceof HTMLTextAreaElement) {
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return input.value === text;
      }
      if ('value' in input) {
        (input as any).value = text;
        return (input as any).value === text;
      }
      input.innerText = text;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      return (input.innerText || input.textContent || '').trim() === text.trim();
    } catch {
      return false;
    }
  }

  checkHealth(root: Document | Element = document): AdapterHealthCheck {
    const input = this.locatePromptInput(root);
    const submit = this.locateSubmitButton(root);
    const healthy = Boolean(input);
    return {
      healthy,
      inputFound: Boolean(input),
      submitButtonFound: Boolean(submit),
      reason: healthy ? undefined : 'Perplexity AI prompt textarea not found',
      diagnosticCode: healthy ? undefined : 'ADAPTER_PERPLEXITY_SELECTOR_UNRESOLVED'
    };
  }
}
