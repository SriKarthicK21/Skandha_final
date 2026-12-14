// ============================================================================
// SKANDA AI GUARDIAN — GOOGLE GEMINI ADAPTER
// Path: extension/lib/adapters/gemini.ts
// ============================================================================

import type { PlatformAdapter, AdapterHealthCheck } from './types';

export class GeminiAdapter implements PlatformAdapter {
  readonly platformId = 'gemini';
  readonly displayName = 'Google Gemini';

  locatePromptInput(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('rich-textarea div[contenteditable="true"]') ||
      root.querySelector<HTMLElement>('div[contenteditable="true"][aria-label*="prompt"]') ||
      root.querySelector<HTMLElement>('textarea[aria-label*="prompt"]') ||
      root.querySelector<HTMLElement>('div[contenteditable="true"]')
    );
  }

  locateSubmitButton(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('button[aria-label*="Send"]') ||
      root.querySelector<HTMLElement>('button.send-button') ||
      root.querySelector<HTMLElement>('button[mat-icon-button][aria-label*="Submit"]')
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
      reason: healthy ? undefined : 'Gemini rich-textarea prompt input not found',
      diagnosticCode: healthy ? undefined : 'ADAPTER_GEMINI_SELECTOR_UNRESOLVED'
    };
  }
}
